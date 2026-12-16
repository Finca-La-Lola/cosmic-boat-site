// Cosmic Boat admin API (Cloudflare Worker, runs only for /api/*; everything else is static files).
// Every request must carry a valid Cloudflare Access login for an allowed email.
// Changes are committed to GitHub; Cloudflare Pages then rebuilds the live site.

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const out = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: JSON_HEADERS });
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const dec = s => JSON.parse(new TextDecoder().decode(b64u(s)));

let certCache = { at: 0, keys: null, team: '' };

async function verifyAccess(request, env) {
  const team = (env.CF_ACCESS_TEAM_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const aud = env.CF_ACCESS_AUD;
  const missing = ['GITHUB_TOKEN', 'CF_ACCESS_TEAM_DOMAIN', 'CF_ACCESS_AUD'].filter(k => !env[k]);
  if (missing.length) return { error: 'not_configured', missing };
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt) return { error: 'unauthorized' };
  const parts = jwt.split('.');
  if (parts.length !== 3) return { error: 'unauthorized' };
  let header, payload;
  try { header = dec(parts[0]); payload = dec(parts[1]); } catch { return { error: 'unauthorized' }; }
  if (header.alg !== 'RS256') return { error: 'unauthorized' };
  if (!certCache.keys || certCache.team !== team || Date.now() - certCache.at > 3600e3) {
    const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
    if (!r.ok) return { error: 'unauthorized' };
    certCache = { at: Date.now(), keys: (await r.json()).keys || [], team };
  }
  const jwk = certCache.keys.find(k => k.kid === header.kid);
  if (!jwk) return { error: 'unauthorized' };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!ok) return { error: 'unauthorized' };
  const now = Math.floor(Date.now() / 1000);
  const audOk = Array.isArray(payload.aud) ? payload.aud.includes(aud) : payload.aud === aud;
  if (!audOk || payload.iss !== 'https://' + team || !payload.exp || payload.exp < now) return { error: 'unauthorized' };
  const email = String(payload.email || '').toLowerCase();
  const allowed = String(env.ALLOWED_EMAILS || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
  if (allowed.length && !allowed.includes(email)) return { error: 'forbidden', email };
  return { email };
}

function gh(env) {
  const repo = env.GITHUB_REPO || 'Finca-La-Lola/cosmic-boat-site';
  const branch = env.GITHUB_BRANCH || 'main';
  const base = `https://api.github.com/repos/${repo}`;
  const headers = { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'cosmic-boat-admin', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json' };
  const call = async (path, method = 'GET', body) => {
    const r = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    if (!r.ok) { const e = new Error((json && json.message) || ('GitHub ' + r.status)); e.status = r.status; throw e; }
    return json;
  };
  return { call, branch };
}

const PATH_OK = /^(data\/data\.json|img\/(members|photos|music)\/(t\/)?[a-z0-9][a-z0-9._-]*\.webp)$/;
const MAX_FILE = 6 * 1024 * 1024;

async function getData(env) {
  const { call, branch } = gh(env);
  const f = await call(`/contents/data/data.json?ref=${branch}`);
  const text = new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\n/g, '')), c => c.charCodeAt(0)));
  return { data: JSON.parse(text), sha: f.sha };
}

// Three-way merge of the site data: keep each side's changes; give up only if both changed the same thing.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function merge3(base, theirs, mine) {
  const out = {}; const keys = new Set([...Object.keys(base), ...Object.keys(theirs), ...Object.keys(mine)]);
  for (const k of keys) {
    const b = base[k], t = theirs[k], m = mine[k];
    if (same(m, b)) { if (t !== undefined) out[k] = t; continue; }
    if (same(t, b) || same(t, m)) { if (m !== undefined) out[k] = m; continue; }
    const obj = v => v && typeof v === 'object' && !Array.isArray(v);
    if (obj(b) && obj(t) && obj(m)) {
      const o = {}; const ks = new Set([...Object.keys(b), ...Object.keys(t), ...Object.keys(m)]);
      for (const s of ks) {
        if (same(m[s], b[s])) { if (t[s] !== undefined) o[s] = t[s]; }
        else if (same(t[s], b[s]) || same(t[s], m[s])) { if (m[s] !== undefined) o[s] = m[s]; }
        else return null;
      }
      out[k] = o; continue;
    }
    return null;
  }
  return out;
}

async function commit(env, body, who) {
  const { call, branch } = gh(env);
  const files = Array.isArray(body.files) ? body.files : [];
  if (!files.length && !body.data) return out({ error: 'Nothing to save.' }, 400);
  if (files.length > 40) return out({ error: 'Too many files in one go (limit 40).' }, 400);
  let dataText = null, mergedData = null;
  if (body.data) {
    const d = body.data;
    if (!d || !Array.isArray(d.members) || !Array.isArray(d.gigs) || !Array.isArray(d.gallery) || d.members.length < 1) return out({ error: 'That data does not look right, so nothing was saved.' }, 400);
    dataText = JSON.stringify(d, null, 1);
    if (dataText.length > 1.5e6) return out({ error: 'Data file too large.' }, 400);
  }
  for (const f of files) {
    if (!PATH_OK.test(f.path || '') || f.path === 'data/data.json') return out({ error: 'File not allowed: ' + f.path }, 400);
    if (!f.delete && (typeof f.content !== 'string' || f.content.length > MAX_FILE * 1.4)) return out({ error: 'File too large: ' + f.path }, 400);
  }
  const ref = await call(`/git/ref/heads/${branch}`);
  const headSha = ref.object.sha;
  const head = await call(`/git/commits/${headSha}`);
  if (dataText !== null) {
    const cur = await call(`/contents/data/data.json?ref=${headSha}`);
    if (body.baseSha && cur.sha !== body.baseSha) {
      let merged = null;
      try {
        const dec = b => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(b).replace(/\n/g, '')), c => c.charCodeAt(0))));
        const base = dec((await call(`/git/blobs/${body.baseSha}`)).content), theirs = dec(cur.content);
        merged = merge3(base, theirs, body.data);
      } catch (e) { merged = null; }
      if (!merged || !Array.isArray(merged.members) || !Array.isArray(merged.gigs) || !Array.isArray(merged.gallery)) return out({ error: 'conflict', message: 'Someone else has published changes since you opened this page. Reload to see them, then redo your change.' }, 409);
      mergedData = merged; dataText = JSON.stringify(merged, null, 1);
    }
  }
  let have = null;
  if (files.some(f => f.delete)) { const full = await call(`/git/trees/${head.tree.sha}?recursive=1`); have = new Set((full.tree || []).map(x => x.path)); }
  const tree = [];
  for (const f of files) {
    if (f.delete && have && !have.has(f.path)) continue; // already gone: GitHub rejects deleting a missing file
    if (f.delete) { tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null }); continue; }
    const blob = await call('/git/blobs', 'POST', { content: f.content, encoding: 'base64' });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  if (dataText !== null) {
    const blob = await call('/git/blobs', 'POST', { content: dataText, encoding: 'utf-8' });
    tree.push({ path: 'data/data.json', mode: '100644', type: 'blob', sha: blob.sha });
  }
  if (!tree.length) return out({ ok: true, commit: headSha, sha: body.baseSha || null });
  const newTree = await call('/git/trees', 'POST', { base_tree: head.tree.sha, tree });
  const msg = ('Admin: ' + String(body.message || 'Update').slice(0, 200)) + `\n\nPublished by ${who}`;
  const c = await call('/git/commits', 'POST', { message: msg, tree: newTree.sha, parents: [headSha] });
  try { await call(`/git/refs/heads/${branch}`, 'PATCH', { sha: c.sha, force: false }); }
  catch (e) { if (e.status === 422 || e.status === 409) return out({ error: 'conflict', message: 'The site changed while saving. Reload and try again.' }, 409); throw e; }
  const nd = dataText !== null ? (await call(`/contents/data/data.json?ref=${c.sha}`)).sha : null;
  return out({ ok: true, commit: c.sha, sha: nd, ...(mergedData ? { data: mergedData } : {}) });
}

/* ---------- visitor counts and enquiries (Cloudflare KV, binding CB) ---------- */
const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|curl|wget|python|facebookexternal|whatsapp|telegram/i;
const dayKey = (d = new Date()) => 'day:' + d.toISOString().slice(0, 10);

/* ---------- calendar feed ---------- */
const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsFold = l => { const out = []; while (l.length > 72) { out.push(l.slice(0, 72)); l = ' ' + l.slice(72); } out.push(l); return out.join('\r\n'); };
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
function icsEvent(e) {
  const d8 = x => x.replace(/-/g, ''), p2 = n => String(n).padStart(2, '0'), multi = e.end && e.end > e.start;
  const L = ['BEGIN:VEVENT', 'UID:' + e.uid + '@thecosmicboat.com', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, '')];
  if (e.time && !multi) { const [h, m] = e.time.split(':').map(Number), eh = h + 2; L.push('DTSTART:' + d8(e.start) + 'T' + p2(h) + p2(m) + '00', 'DTEND:' + d8(eh >= 24 ? addDays(e.start, 1) : e.start) + 'T' + p2(eh % 24) + p2(m) + '00'); }
  else L.push('DTSTART;VALUE=DATE:' + d8(e.start), 'DTEND;VALUE=DATE:' + d8(addDays(multi ? e.end : e.start, 1)));
  L.push('SUMMARY:' + icsEsc(e.title)); if (e.where) L.push('LOCATION:' + icsEsc(e.where));
  L.push('DESCRIPTION:' + icsEsc([e.desc && e.desc.slice(0, 300), e.time && multi ? e.time : '', e.url].filter(Boolean).join('\n\n')), 'URL:' + e.url, 'END:VEVENT');
  return L.map(icsFold).join('\r\n');
}
async function calendarFeed(request, env) {
  const SITE = 'https://www.thecosmicboat.com', today = new Date().toISOString().slice(0, 10);
  let D = {}; try { D = await (await env.ASSETS.fetch(new Request(new URL('/data/data.json', request.url)))).json(); } catch (e) {}
  const dn = D.dance || {}, gs = (D.gigs || []).filter(g => g.status === 'upcoming' && g.date && !g.draft && String(g.date) >= today);
  const dance = g => /cosmic dance/i.test(g.title || '');
  const evs = gs.map(g => ({ uid: g.id, title: g.title, start: g.date, end: g.end_date, time: g.time, where: [g.venue, g.place].filter(Boolean).join(', ') || (dance(g) ? dn.address || dn.location : ''), desc: g.description_en, url: SITE + (dance(g) ? '/dance' : '/gigs') }));
  if (!gs.some(dance) && dn.date && String(dn.end_date || dn.date) >= today) evs.push({ uid: 'cosmic-dance-' + dn.year, title: 'The Cosmic Dance', start: dn.date, end: dn.end_date, where: dn.address || dn.location, desc: '', url: SITE + '/dance' });
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Cosmic Boat//Website//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:The Cosmic Boat', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H', ...evs.map(icsEvent), 'END:VCALENDAR'].join('\r\n') + '\r\n';
  return new Response(body, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
async function recordHit(request, env) {
  if (!env.CB) return new Response(null, { status: 204 });
  const ua = request.headers.get('user-agent') || '';
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  let b = {}; try { b = await request.json(); } catch (e) {}
  const page = String(b.p || 'home').replace(/[^a-z]/g, '').slice(0, 20) || 'home';
  const ref = String(b.r || '').replace(/^www\./, '').slice(0, 60).replace(/[^a-z0-9.\-]/gi, '');
  const country = (request.cf && request.cf.country) || '??';
  const k = dayKey(); let d = {}; try { d = (await env.CB.get(k, 'json')) || {}; } catch (e) {}
  d.views = (d.views || 0) + 1; d.pages = d.pages || {}; d.pages[page] = (d.pages[page] || 0) + 1;
  if (b.n) { d.visits = (d.visits || 0) + 1; d.countries = d.countries || {}; d.countries[country] = (d.countries[country] || 0) + 1; if (ref) { d.refs = d.refs || {}; d.refs[ref] = (d.refs[ref] || 0) + 1; } }
  await env.CB.put(k, JSON.stringify(d), { expirationTtl: 60 * 60 * 24 * 400 });
  return new Response(null, { status: 204 });
}
async function recordEnquiry(request, env) {
  const url = new URL(request.url), origin = request.headers.get('origin');
  if (!env.CB) return out({ ok: false, stored: false });
  if (origin && new URL(origin).host !== url.host) return out({ error: 'bad origin' }, 403);
  let b; try { b = await request.json(); } catch (e) { return out({ error: 'bad request' }, 400); }
  const f = (v, n) => String(v || '').slice(0, n).trim();
  if (b.botcheck) return out({ ok: true });
  const e = { kind: b.kind === 'book' ? 'book' : 'hello', name: f(b.name, 120), email: f(b.email, 160), type: f(b.type, 80), date: f(b.date, 80), place: f(b.place, 200), msg: f(b.msg, 5000), at: new Date().toISOString(), status: 'new' };
  if (!e.name || !/.+@.+/.test(e.email) || !e.msg) return out({ error: 'missing' }, 400);
  const id = 'enq:' + e.at + ':' + Math.random().toString(36).slice(2, 7);
  await env.CB.put(id, JSON.stringify(e), { expirationTtl: 60 * 60 * 24 * 800 });
  return out({ ok: true });
}
async function getStats(env, days) {
  if (!env.CB) return { enabled: false };
  const keys = []; for (let i = days - 1; i >= 0; i--) keys.push(dayKey(new Date(Date.now() - i * 864e5)));
  const rows = await Promise.all(keys.map(async k => ({ date: k.slice(4), ...((await env.CB.get(k, 'json')) || {}) })));
  return { enabled: true, days: rows };
}
async function listEnquiries(env) {
  if (!env.CB) return { enabled: false, items: [] };
  const l = await env.CB.list({ prefix: 'enq:', limit: 300 });
  const items = await Promise.all(l.keys.map(async k => ({ id: k.name, ...((await env.CB.get(k.name, 'json')) || {}) })));
  return { enabled: true, items: items.sort((a, b) => String(b.at).localeCompare(String(a.at))) };
}
async function updateEnquiry(env, b) {
  if (!env.CB || !/^enq:/.test(b.id || '')) return { ok: false };
  if (b.delete) { await env.CB.delete(b.id); return { ok: true }; }
  const cur = await env.CB.get(b.id, 'json'); if (!cur) return { ok: false };
  cur.status = ['new', 'read', 'done'].includes(b.status) ? b.status : cur.status;
  await env.CB.put(b.id, JSON.stringify(cur), { expirationTtl: 60 * 60 * 24 * 800 });
  return { ok: true };
}

async function handle(request, env) {
  try {
    const url = new URL(request.url);
    const route = url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
    const a = await verifyAccess(request, env);
    if (a.error === 'not_configured') return out({ error: 'not_configured', missing: a.missing }, 503);
    if (a.error === 'unauthorized') return out({ error: 'unauthorized' }, 401);
    if (a.error === 'forbidden') return out({ error: 'forbidden' }, 403);
    if (request.method !== 'GET') {
      const origin = request.headers.get('origin');
      if (origin && new URL(origin).host !== url.host) return out({ error: 'bad origin' }, 403);
      if (request.headers.get('x-admin') !== '1') return out({ error: 'bad request' }, 400);
    }
    if (route === 'me' && request.method === 'GET') return out({ email: a.email });
    if (route === 'data' && request.method === 'GET') return out(await getData(env));
    if (route === 'log' && request.method === 'GET') {
      const { call, branch } = gh(env);
      const l = await call(`/commits?sha=${branch}&per_page=8`);
      return out({ log: l.map(x => ({ message: x.commit.message.split('\n')[0], date: x.commit.author.date, admin: x.commit.message.startsWith('Admin:') })) });
    }
    if (route === 'stats' && request.method === 'GET') return out(await getStats(env, Math.min(90, Number(url.searchParams.get('days')) || 30)));
    if (route === 'enquiries' && request.method === 'GET') return out(await listEnquiries(env));
    if (route === 'enquiries' && request.method === 'POST') return out(await updateEnquiry(env, await request.json()));
    if (route === 'commit' && request.method === 'POST') return await commit(env, await request.json(), a.email);
    return out({ error: 'not found' }, 404);
  } catch (e) {
    return out({ error: 'Something went wrong talking to GitHub: ' + (e.message || e) }, 502);
  }
}

const SITE = 'https://www.thecosmicboat.com';
const PAGES = { '': 'home', collective: 'collective', music: 'music', gigs: 'gigs', gallery: 'gallery', dance: 'dance', contact: 'contact', press: 'press', privacy: 'privacy', legal: 'legal' };
const TITLE = { home: 'The Cosmic Boat · Music, dance and voyages from Málaga', collective: 'The Collective', music: 'Our Music', gigs: 'Gigs', gallery: 'Gallery', dance: 'The Cosmic Dance', contact: 'Contact', press: 'Press kit', privacy: 'Privacy', legal: 'Legal notice' };
const DESC_KEY = { home: 'home-tag', collective: 'collective-intro-text', music: 'music-intro-text', gigs: 'gigs-intro-text', gallery: 'gallery-intro-text', dance: 'dance-tag', contact: 'contact-intro-text', press: 'contact-intro-text' };
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

async function page(request, env, name, path) {
  const url = new URL(request.url);
  const shell = await env.ASSETS.fetch(new Request(new URL('/', url)));
  let D = null;
  try { const r = await env.ASSETS.fetch(new Request(new URL('/data/data.json', url))); if (r.ok) D = await r.json(); } catch (e) {}
  const T = k => (D && D.text && D.text[k] && D.text[k].en) || '';
  const title = name === 'home' ? TITLE.home : (TITLE[name] + ' · The Cosmic Boat');
  const promo = name === 'press' && D && D.settings && D.settings.promo_bio_en;
  const desc = promo ? clip(promo, 175) : clip(T(DESC_KEY[name]) || T('home-tag') || 'An international, nomadic music collective based in Málaga.', 175);
  const canon = SITE + (path === '/' ? '/' : path);
  const ld = [];
  if (name === 'home') ld.push({ '@context': 'https://schema.org', '@type': 'MusicGroup', name: 'The Cosmic Boat', url: SITE + '/', description: desc, foundingDate: '2017', foundingLocation: 'Málaga, Spain', image: SITE + '/img/og.jpg', sameAs: D && D.settings && D.settings.instagram ? ['https://instagram.com/' + D.settings.instagram] : [] });
  if (name === 'gigs' && D) (D.gigs || []).filter(g => g.status === 'upcoming' && g.date && !g.draft).forEach(g => ld.push({ '@context': 'https://schema.org', '@type': 'MusicEvent', name: g.title, startDate: g.date, location: { '@type': 'Place', name: g.venue || g.place || 'TBC', address: g.place || '' }, performer: { '@type': 'MusicGroup', name: 'The Cosmic Boat' }, eventStatus: 'https://schema.org/EventScheduled' }));
  const HERO = { home: 'home-hero', collective: 'collective-hero', gigs: 'gigs-hero', gallery: 'gallery-hero', contact: 'gigs-hero', press: 'gallery-hero', music: 'music-hero' };
  const heroImg = (D && D.heroes && D.heroes[name]) || (name === 'dance' ? D && D.dance && D.dance.photo : HERO[name]);
  const pre = heroImg ? `<link rel="preload" as="image" href="/img/photos/${attr(heroImg)}.webp" fetchpriority="high">` : '';
  const head = pre + `<meta name="description" content="${attr(desc)}"><link rel="canonical" href="${attr(canon)}">`
    + `<meta property="og:type" content="website"><meta property="og:site_name" content="The Cosmic Boat"><meta property="og:title" content="${attr(title)}"><meta property="og:description" content="${attr(desc)}"><meta property="og:url" content="${attr(canon)}"><meta property="og:image" content="${SITE}/img/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`
    + `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${attr(title)}"><meta name="twitter:description" content="${attr(desc)}"><meta name="twitter:image" content="${SITE}/img/og.jpg">`
    + ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('');
  const out = new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title); } })
    .on('meta[name="description"], meta[name="claude:search"]', { element(e) { e.remove(); } })
    .on('head', { element(e) { e.append(head, { html: true }); } })
    .transform(shell);
  const h = new Headers(out.headers); h.set('Cache-Control', 'public, max-age=300'); h.delete('etag');
  return new Response(out.body, { status: 200, headers: h });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), p = url.pathname;
    if (p === '/api' || p.startsWith('/api/')) return handle(request, env);
    if (p === '/calendar.ics' && request.method === 'GET') return calendarFeed(request, env);
    if (p === '/hit' && request.method === 'POST') return recordHit(request, env);
    if (p === '/enquiry' && request.method === 'POST') return recordEnquiry(request, env);
    if (/^\/book\/?$/.test(p)) return Response.redirect(url.origin + '/contact#book', 301);
    const key = p.replace(/^\/+|\/+$/g, '');
    if ((request.method === 'GET' || request.method === 'HEAD') && Object.prototype.hasOwnProperty.call(PAGES, key) && env.ASSETS) return page(request, env, PAGES[key], key ? '/' + key : '/');
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });
  }
};
