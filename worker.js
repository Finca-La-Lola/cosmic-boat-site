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

async function commit(env, body, who) {
  const { call, branch } = gh(env);
  const files = Array.isArray(body.files) ? body.files : [];
  if (!files.length && !body.data) return out({ error: 'Nothing to save.' }, 400);
  if (files.length > 40) return out({ error: 'Too many files in one go (limit 40).' }, 400);
  let dataText = null;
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
    if (body.baseSha && cur.sha !== body.baseSha) return out({ error: 'conflict', message: 'Someone else has published changes since you opened this page. Reload to see them, then redo your change.' }, 409);
  }
  const tree = [];
  for (const f of files) {
    if (f.delete) { tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null }); continue; }
    const blob = await call('/git/blobs', 'POST', { content: f.content, encoding: 'base64' });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  if (dataText !== null) {
    const blob = await call('/git/blobs', 'POST', { content: dataText, encoding: 'utf-8' });
    tree.push({ path: 'data/data.json', mode: '100644', type: 'blob', sha: blob.sha });
  }
  const newTree = await call('/git/trees', 'POST', { base_tree: head.tree.sha, tree });
  const msg = ('Admin: ' + String(body.message || 'Update').slice(0, 200)) + `\n\nPublished by ${who}`;
  const c = await call('/git/commits', 'POST', { message: msg, tree: newTree.sha, parents: [headSha] });
  try { await call(`/git/refs/heads/${branch}`, 'PATCH', { sha: c.sha, force: false }); }
  catch (e) { if (e.status === 422 || e.status === 409) return out({ error: 'conflict', message: 'The site changed while saving. Reload and try again.' }, 409); throw e; }
  const nd = dataText !== null ? (await call(`/contents/data/data.json?ref=${c.sha}`)).sha : null;
  return out({ ok: true, commit: c.sha, sha: nd });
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
    if (route === 'commit' && request.method === 'POST') return await commit(env, await request.json(), a.email);
    return out({ error: 'not found' }, 404);
  } catch (e) {
    return out({ error: 'Something went wrong talking to GitHub: ' + (e.message || e) }, 502);
  }
}

export default {
  async fetch(request, env) {
    const p = new URL(request.url).pathname;
    if (p === '/api' || p.startsWith('/api/')) return handle(request, env);
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });
  }
};
