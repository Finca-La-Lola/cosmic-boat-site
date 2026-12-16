'use strict';
/* The Cosmic Boat Studio: edits data/data.json and photos, then publishes in one commit. */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
const stamp = () => Date.now().toString(36);
const today = () => new Date().toISOString().slice(0, 10);

const S = { data: null, sha: null, tab: 'overview', me: '', log: [], pending: new Set(), deletes: new Set(), files: new Map(), activity: null, publishing: false, msg: '' };

/* ---------- api ---------- */
async function api(path, body) {
  const opt = body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin': '1' }, body: JSON.stringify(body) } : {};
  const r = await fetch('/api/' + path, opt);
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok) { const e = new Error((j && (j.message || j.error)) || ('Error ' + r.status)); e.status = r.status; e.code = j && j.error; e.missing = j && j.missing; throw e; }
  return j;
}
function toast(t, err) { const el = $('#toast'); el.textContent = t; el.className = 'on' + (err ? ' err' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => el.className = '', err ? 6000 : 2600); }

/* ---------- images ---------- */
async function toWebp(file, max, q) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { bmp = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
  const w0 = bmp.width || bmp.naturalWidth, h0 = bmp.height || bmp.naturalHeight, k = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let b = await new Promise(r => c.toBlob(r, 'image/webp', q));
  if (!b || b.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
  return b;
}
const b64 = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(blob); });
function stage(path, blob) { const old = S.files.get(path); if (old) URL.revokeObjectURL(old.url); S.files.set(path, { blob, url: URL.createObjectURL(blob) }); S.pending.add(path); S.deletes.delete(path); }
function unstage(path) { if (S.pending.has(path)) { S.pending.delete(path); S.files.delete(path); } else S.deletes.add(path); }
const src = path => (S.files.get(path) || {}).url || '/' + path;
const changed = what => { S.log.unshift(what); S.msg = ''; renderNav(); };

/* ---------- helpers ---------- */
const sortBy = (a, k) => [...a].sort((x, y) => (x[k] ?? 999) - (y[k] ?? 999));
const ytId = s => { const m = String(s).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || String(s).trim().match(/^([\w-]{11})$/); return m ? m[1] : ''; };
const chip = (t, c) => `<span class="chip c-${c}">${esc(t)}</span>`;
const hasEsFr = o => ['es', 'fr'].every(l => Object.keys(o).some(k => k.endsWith('_' + l) && o[k]));
const dateRange = (d, e, loc) => new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric' }).formatRange(new Date(d + 'T12:00:00'), new Date(e + 'T12:00:00')).replace(/(?<!\d)(\d{1,2})\s*–\s*(\d{1,2})(?!\d)/, '$1–$2');
const dateLong = (d, loc) => new Date(d + 'T12:00:00').toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
function resequence(list, item, pos) { // put item at position pos (1-based) and renumber `order`
  const arr = sortBy(list.filter(x => x !== item), 'order'); const i = Math.max(0, Math.min(arr.length, (parseInt(pos, 10) || arr.length + 1) - 1));
  arr.splice(i, 0, item); arr.forEach((x, n) => x.order = n + 1); list.length = 0; arr.forEach(x => list.push(x));
}
function bindDrop(el, cb) {
  ['dragenter', 'dragover'].forEach(e => el.addEventListener(e, ev => { ev.preventDefault(); el.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(e => el.addEventListener(e, ev => { ev.preventDefault(); el.classList.remove('over'); }));
  el.addEventListener('drop', ev => { const f = [...(ev.dataTransfer.files || [])].filter(x => x.type.startsWith('image/')); if (f.length) cb(f); });
}
function pickFiles(multi, cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = multi; i.onchange = () => { const f = [...i.files]; if (f.length) cb(f); }; i.click(); }

/* ---------- dialog ---------- */
let photoBusy = Promise.resolve();
const dlg = $('#dlg');
function openDlg(html) { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); const f = $('input[type=text]', dlg); if (f) f.focus(); }
const closeDlg = () => dlg.open && dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });
function photoPicker(id, label, current, size) { // returns html; wiring done via wirePhoto
  return `<div class="full"><div class="drop" id="${id}" tabindex="0" role="button">${current ? `<img class="prev" id="${id}-img" alt="" src="${esc(current)}">` : ''}<b>${esc(label)}</b>Drop a photo here or click to choose one. It is resized for you.</div></div>`;
}
function wirePhoto(id, max, q, onBlob) {
  const el = $('#' + id); if (!el) return;
  const take = f => { photoBusy = run(f); return photoBusy; };
  const run = async f => {
    try { const b = await toWebp(f[0], max, q); onBlob(b); let im = $('#' + id + '-img'); if (!im) { im = document.createElement('img'); im.id = id + '-img'; im.className = 'prev'; im.alt = ''; el.prepend(im); } im.src = URL.createObjectURL(b); }
    catch { toast('That file could not be read as a picture.', true); }
  };
  el.onclick = () => pickFiles(false, take); el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickFiles(false, take); } };
  bindDrop(el, take);
}

/* ---------- nav ---------- */
function counts() { const d = S.data; return { members: d.members.length, music: d.music.length, gigs: d.gigs.length, gallery: new Set(d.gallery.map(r => r.group)).size }; }
function renderNav() {
  if (!S.data) return;
  const c = counts(), n = S.log.length;
  const items = [['overview', 'Overview', n ? n : '', n], ['pages', 'Pages', ''], ['members', 'Members', c.members], ['music', 'Music', c.music], ['gigs', 'Gigs', c.gigs], ['enquiries', 'Enquiries', unread() || '', unread()], ['gallery', 'Gallery', c.gallery + ' sets'], ['settings', 'Contact details', '']];
  $('#nav').innerHTML = items.map(([k, l, b, hot]) => `<button data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}><span>${l}</span>${b !== '' ? `<span class="n ${hot ? 'hot' : ''}">${esc(b)}</span>` : ''}</button>`).join('');
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]'); if (t) { S.tab = t.dataset.tab; render(); $('#main').focus(); return; }
  const a = e.target.closest('[data-act]'); if (a && ACT[a.dataset.act]) ACT[a.dataset.act](a.dataset, e);
});
window.addEventListener('beforeunload', e => { if (S.log.length) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- views ---------- */
function render() {
  renderNav();
  const v = { overview: vOverview, pages: vPages, members: vMembers, music: vMusic, gigs: vGigs, enquiries: vEnquiries, gallery: vGallery, settings: vSettings }[S.tab];
  $('#main').innerHTML = v(); $('#main').classList.toggle('ov', S.tab === 'overview');
  if (S.tab === 'gallery') wireGallery();
  if (S.tab === 'overview' && !S.activity) loadActivity();
}
async function loadExtra() {
  try { S.stats = await api('stats?days=30'); } catch { S.stats = { enabled: false }; }
  try { S.enq = await api('enquiries'); } catch { S.enq = { enabled: false, items: [] }; }
  render();
}
const unread = k => ((S.enq && S.enq.items) || []).filter(x => x.status === 'new' && (!k || x.kind === k)).length;
async function loadActivity() { try { S.activity = (await api('log')).log; } catch { S.activity = []; } if (S.tab === 'overview') { const el = $('#activity'); if (el) el.innerHTML = activityHtml(); } }
const activityHtml = () => (S.activity || []).map(l => `<div class="log">${esc(l.message.replace(/^Admin: /, ''))}<small>${esc(new Date(l.date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }))}${l.admin ? '' : ' · site update by Claude'}</small></div>`).join('') || '<div class="log muted">Nothing yet.</div>';

function todos() {
  const d = S.data, t = [];
  const noPhoto = d.members.filter(m => (!m.photo || m.photo === 'BAD') && m.name && m.name !== '???' && !m.draft);
  noPhoto.forEach(m => t.push([m.name, 'Needs a photo', 'members']));
  d.members.filter(m => !m.bio_en && m.name && m.name !== '???').forEach(m => t.push([m.name, 'Needs a bio', 'members']));
  d.members.filter(m => m.name === '???').forEach(() => t.push(['An unnamed member', 'Needs a name, photo and bio', 'members']));
  d.music.filter(m => !m.cover && !m.cover_url).forEach(m => t.push([m.title, 'Needs a cover image', 'music']));
  d.music.filter(m => !m.spotify && !m.youtube && !m.bandcamp && !(m.links || []).length).forEach(m => t.push([m.title, 'Needs a listening link', 'music']));
  const groups = [...new Set(d.gallery.map(r => r.group))];
  groups.filter(g => !d.gigs.some(x => x.gallery === g) && !((d.gallery_sets || {})[g] || {}).title).forEach(g => t.push(['Gallery set ' + g, 'Choose which gig this is', 'gallery']));
  d.gigs.filter(g => g.status === 'upcoming' && g.date && g.date < today()).forEach(g => t.push([g.title, 'This date has passed. Change it to a past gig', 'gigs']));
  return t;
}
const TT = [['members', 'Members'], ['music', 'Songs'], ['gigs', 'Gigs'], ['gallery', 'Gallery']];
function todoPanel(td) {
  if (!td.length) return '<div class="todo ok"><i></i><div><b>All tidy</b><small>Nothing is missing right now.</small></div></div>';
  const n = k => td.filter(x => x[2] === k).length;
  if (!S.ttab || !n(S.ttab)) S.ttab = (TT.find(([k]) => n(k)) || TT[0])[0];
  return `<div class="ttabs" role="tablist">${TT.filter(([k]) => n(k)).map(([k, l]) => `<button type="button" role="tab" data-act="ttab" data-k="${k}" aria-selected="${k === S.ttab}">${l} <span>${n(k)}</span></button>`).join('')}</div>`
    + td.filter(x => x[2] === S.ttab).map(x => `<div class="todo"><i></i><div style="flex:1;min-width:0"><b>${esc(x[0])}</b><small>${esc(x[1])}</small></div><button class="btn ghost" data-tab="${x[2]}" style="padding:6px 16px;min-height:36px">Open</button></div>`).join('');
}
const sum = (rows, k) => rows.reduce((n, r) => n + (r[k] || 0), 0);
function topOf(rows, k, n = 4) { const m = {}; rows.forEach(r => Object.entries(r[k] || {}).forEach(([x, v]) => m[x] = (m[x] || 0) + v)); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n); }
function spark(rows) {
  const v = rows.map(r => r.visits || 0), mx = Math.max(1, ...v), w = 300, h = 54;
  const pts = v.map((y, i) => [(i / Math.max(1, v.length - 1)) * w, h - 4 - (y / mx) * (h - 10)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="spark"><path d="${d} L${w} ${h} L0 ${h}Z" fill="rgba(227,183,91,.14)"/><path d="${d}" fill="none" stroke="#E3B75B" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
function nextGig() {
  const up = S.data.gigs.filter(g => g.status === 'upcoming' && !g.draft && g.date && g.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!up) return null; const days = Math.round((new Date(up.date) - new Date(today())) / 864e5);
  return { g: up, days };
}
function statsHead() {
  const st = S.stats, rows = (st && st.days) || [], last7 = rows.slice(-7), prev7 = rows.slice(-14, -7), ng = nextGig();
  const v7 = sum(last7, 'visits'), p7 = sum(prev7, 'visits'), delta = p7 ? Math.round((v7 - p7) / p7 * 100) : null;
  const card = (b, s, extra = '') => `<div class="stat"><b>${b}</b><span>${s}</span>${extra}</div>`;
  const off = !st ? card('…', 'Loading visitor counts') : st.enabled ? '' : '<div class="stat" style="grid-column:span 2"><span>Visitor counts need the Cloudflare KV store. They switch on by themselves after the next deploy.</span></div>';
  return `<div class="stats">${st && st.enabled ? card(v7, 'Visits, last 7 days', delta === null ? '' : `<small class="${delta >= 0 ? 'up' : 'dn'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% on the week before</small>`) + card(sum(last7, 'views'), 'Page views, last 7 days') : off}
    ${card(unread('book'), 'New gig enquiries', unread('book') ? '<button class="lnk" data-tab="enquiries">Open</button>' : '')}${card(unread('hello'), 'New messages', unread('hello') ? '<button class="lnk" data-tab="enquiries">Open</button>' : '')}
    ${ng ? card(ng.days === 0 ? 'Today' : ng.days + ' day' + (ng.days > 1 ? 's' : ''), 'Until ' + esc(ng.g.title), `<small>${esc(ng.g.date_text_en || ng.g.date)}</small>`) : card('None', 'Upcoming gigs listed', '<button class="lnk" data-tab="gigs">Add one</button>')}</div>
  ${st && st.enabled && rows.length ? `<div class="statrow"><div class="panel"><h2 style="font-size:20px;margin-bottom:4px">Visits, last 30 days</h2>${spark(rows)}<div class="muted" style="font-size:12px">${sum(rows, 'visits')} visits · ${sum(rows, 'views')} page views</div></div>
    <div class="panel"><h2 style="font-size:20px;margin-bottom:6px">Most visited</h2>${topOf(rows, 'pages').map(([k, n]) => `<div class="mini"><span>${esc(k)}</span><b>${n}</b></div>`).join('') || '<span class="muted">Nothing yet</span>'}</div>
    <div class="panel"><h2 style="font-size:20px;margin-bottom:6px">Where from</h2>${topOf(rows, 'countries').map(([k, n]) => `<div class="mini"><span>${esc(k)}</span><b>${n}</b></div>`).join('') || '<span class="muted">Nothing yet</span>'}${topOf(rows, 'refs', 3).map(([k, n]) => `<div class="mini"><span>${esc(k)}</span><b>${n}</b></div>`).join('')}</div></div>` : ''}`;
}
function vEnquiries() {
  const e = S.enq; if (!e) return '<div class="head"><div><h1>Enquiries</h1></div></div><p class="muted">Loading…</p>';
  if (!e.enabled) return '<div class="head"><div><h1>Enquiries</h1></div></div><div class="panel"><p>Messages from the website forms will be kept here once the Cloudflare KV store is switched on (it happens by itself after the next deploy). Until then they only arrive by email.</p></div>';
  S.etab = S.etab || 'book';
  const items = e.items.filter(x => x.kind === S.etab), nb = unread('book'), nh = unread('hello');
  const fmt = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `<div class="head"><div><h1>Enquiries</h1><p>Everything sent through the forms on the Contact page. Each one also arrives by email.</p></div></div>
  <div class="ttabs"><button type="button" role="tab" data-act="etab" data-k="book" aria-selected="${S.etab === 'book'}">Gig enquiries ${nb ? `<span>${nb}</span>` : ''}</button><button type="button" role="tab" data-act="etab" data-k="hello" aria-selected="${S.etab === 'hello'}">Messages ${nh ? `<span>${nh}</span>` : ''}</button></div>
  <div class="list">${items.map(x => `<button class="item" data-act="openEnq" data-id="${esc(x.id)}"><div class="d">${esc(fmt(x.at))}</div><div class="t"><b>${esc(x.name)}${x.status === 'new' ? ' ' + chip('New', 'new') : x.status === 'done' ? ' ' + chip('Done', 'live') : ''}</b><span>${esc(x.kind === 'book' ? [x.type, x.date, x.place].filter(Boolean).join(' · ') : x.msg.slice(0, 90))}</span></div></button>`).join('') || '<p class="muted">Nothing here yet.</p>'}</div>`;
}
function enqDlg(id) {
  const x = S.enq.items.find(i => i.id === id); if (!x) return;
  if (x.status === 'new') { x.status = 'read'; api('enquiries', { id, status: 'read' }).catch(() => {}); renderNav(); }
  const subj = encodeURIComponent('Re: ' + (x.kind === 'book' ? 'your booking enquiry' : 'your message to The Cosmic Boat'));
  openDlg(`<button class="close" type="button" data-act="close" aria-label="Close">×</button><h2>${esc(x.name)}</h2>
  <p class="muted" style="margin:0 0 14px">${esc(new Date(x.at).toLocaleString('en-GB'))} · <a class="link" href="mailto:${esc(x.email)}">${esc(x.email)}</a></p>
  ${x.kind === 'book' ? `<p><b>${esc(x.type)}</b>${x.date ? ' · ' + esc(x.date) : ''}${x.place ? ' · ' + esc(x.place) : ''}</p>` : ''}
  <p style="white-space:pre-wrap">${esc(x.msg)}</p>
  <div class="actions"><button class="btn danger" type="button" data-act="enqDel" data-id="${esc(id)}">Delete</button><span class="sp"></span><button class="btn ghost" type="button" data-act="enqDone" data-id="${esc(id)}">${x.status === 'done' ? 'Mark as not done' : 'Mark as done'}</button><a class="btn" href="mailto:${esc(x.email)}?subject=${subj}">Reply by email</a></div>`);
}

function vOverview() {
  const d = S.data, c = counts(), photos = d.gallery.length, n = S.log.length, td = todos();
  const waiting = [...d.members, ...d.music, ...d.gigs].filter(x => x.todo === 'tidy').length + Object.values(d.text || {}).filter(x => x && x.todo).length + ((d.home && d.home.sections) || []).filter(x => x.todo).length;
  return `<div class="head"><div><h1>Good to see you${S.me ? ', ' + esc(S.me.split('@')[0].replace(/^./, c => c.toUpperCase())) : ''}</h1><p>Here is what is waiting on the boat today.</p></div><a class="btn ghost" href="/admin/guide.html" target="_blank" rel="noopener">How to use the Studio</a></div>
  ${statsHead()}
  <div class="row ovrow"><section class="panel scr"><h2>Needs your attention</h2>${todoPanel(td)}</section>
  <section class="panel scr"><h2>Publish to the live site</h2>
   <p class="muted" style="margin:0 0 6px">${n ? `<b style="color:var(--cream)">${n} change${n > 1 ? 's are' : ' is'} ready.</b> Publishing updates thecosmicboat.com in about a minute.` : (S.msg || 'Nothing waiting. Make a change and it will show up here.')}</p>
   ${n ? `<ul style="margin:8px 0 14px;padding-left:20px;font-size:14px">${S.log.slice(0, 6).map(l => `<li>${esc(l)}</li>`).join('')}${n > 6 ? `<li>…and ${n - 6} more</li>` : ''}</ul>` : ''}
   <button class="btn" data-act="publish" ${n && !S.publishing ? '' : 'disabled'}>${S.publishing ? 'Publishing…' : n ? `Publish ${n} change${n > 1 ? 's' : ''}` : 'Nothing to publish'}</button>
   <div class="bar" id="bar" ${S.publishing ? '' : 'hidden'}><i id="barfill"></i></div>
   ${waiting ? `<p class="muted" style="font-size:14px;margin:16px 0 0"><b style="color:var(--gold)">${waiting}</b> ${waiting > 1 ? 'entries are' : 'entry is'} waiting for Claude to tidy the wording and add Spanish and French. Until then the site shows the English version. Open Claude and say <code>process the new entries</code>.</p>` : ''}
   <div class="kicker">Recent activity</div><div id="activity">${S.activity ? activityHtml() : '<div class="log muted">Loading…</div>'}</div></section></div>`;
}


/* pages */
const PAGE_DEFS = [
  { k: 'home', name: 'Home', hero: 'home-hero', f: [['home-title', 'Page title', 0], ['home-tag', 'Line under the title', 0], ['home-book-heading', 'Booking banner: heading', 0], ['home-book-text', 'Booking banner: text', 1], ['home-book-button', 'Booking banner: button wording', 0]] },
  { k: 'collective', name: 'The Collective', hero: 'collective-hero', f: [['collective-title', 'Page title', 0], ['collective-intro-text', 'Intro text', 1]] },
  { k: 'music', name: 'Our Music', hero: 'music-hero', f: [['music-title', 'Page title', 0], ['music-intro-text', 'Intro text (a new line starts a new paragraph)', 1], ['music-releases-heading', 'Releases: heading', 0], ['music-videos-heading', 'Videos: heading', 0], ['music-videos-text', 'Videos: text', 1]] },
  { k: 'gigs', name: 'Gigs', hero: 'gigs-hero', f: [['gigs-title', 'Page title', 0], ['gigs-intro-text', 'Intro text', 1], ['gigs-upcoming-heading', 'Upcoming: heading', 0], ['gigs-upcoming-empty', 'Upcoming: message when there are no dates', 1], ['gigs-dance-text', 'The Cosmic Dance card: text', 1], ['gigs-past-heading', 'Past gigs: heading', 0], ['gigs-past-hint', 'Past gigs: hint under the heading', 1]] },
  { k: 'gallery', name: 'Gallery', hero: 'gallery-hero', f: [['gallery-title', 'Page title', 0], ['gallery-intro-text', 'Intro text', 1], ['gallery-best-heading', 'Favourites: heading', 0], ['gallery-places-heading', 'Places: heading', 0]] },
  { k: 'dance', name: 'The Cosmic Dance', hero: null, f: [['dance-title', 'Page title', 0], ['dance-tag', 'Line under the title', 0], ['dance-intro', 'Intro text', 1], ['home-dance-heading', 'Home and Gigs card: heading', 0], ['home-dance-text', 'Home and Gigs card: text', 1], ['home-dance-button', 'Home and Gigs card: button wording', 0], ['dance-landings-heading', 'Ways to join: heading', 0], ['dance-landings-text', 'Ways to join: text', 1], ['dance-programme', 'Programme: message', 1], ['dance-tickets-heading', 'Tickets: heading', 0], ['dance-tickets-text', 'Tickets: text', 1], ['dance-ticket-button', 'Tickets: button wording', 0], ['dance-gallery-heading', 'Photos: heading', 0], ['dance-contact-heading', 'Contact: heading', 0], ['dance-contact-text', 'Contact: text', 1]] },
  { k: 'contact', name: 'Contact', hero: 'gigs-hero', f: [['contact-title', 'Page title', 0], ['contact-intro-text', 'Intro text', 1], ['book-form-heading', 'Booking form: heading', 0], ['book-intro-text', 'Booking form: intro text', 1], ['book-side-heading', 'Booking form: side heading', 0]] }
];
const heroOf = pd => (S.data.heroes || {})[pd.k] || pd.hero || S.data.dance.photo;
const txt = k => ((S.data.text || {})[k] || {}).en || '';
function vPages() {
  const secs = homeSecs();
  return `<div class="head"><div><h1>Pages</h1><p>Change each page's title, intro text and top picture. Click a page to edit it.</p></div></div>
  <div class="grid">${PAGE_DEFS.map(pd => `<button class="card" data-act="editPage" data-k="${pd.k}"><div class="ph"><img loading="lazy" alt="" src="${esc(src('img/photos/' + heroOf(pd) + '.webp'))}"></div>
    <div class="bd"><div class="nm">${esc(pd.name)}</div><div class="rl">${esc(txt(pd.f[0][0]))}</div>${pd.f.some(x => (S.data.text[x[0]] || {}).todo) ? chip('Needs tidy', 'gold') : chip('Live', 'live')}</div></button>`).join('')}</div>
  <h2 style="margin-top:40px">Sections on the Home page</h2>
  <p class="muted" style="margin:0 0 16px">Switch sections on or off, change their order, and edit their wording. The booking banner always stays at the bottom.</p>
  <div class="list">${secs.map((x, i) => { const m = HOME_TYPES[x.type]; return `<div class="item" style="cursor:default"><div class="t"><b>${esc(m[0])}</b><span>${esc(m[1])}</span></div>
    <label class="chk" style="margin:0"><input type="checkbox" data-act="secShow" data-i="${i}" ${x.show !== false ? 'checked' : ''}> Show on Home</label>
    <button class="btn ghost" type="button" data-act="secUp" data-i="${i}" aria-label="Move up" ${i === 0 ? 'disabled' : ''} style="padding:8px 16px">▲</button>
    <button class="btn ghost" type="button" data-act="secDown" data-i="${i}" aria-label="Move down" ${i === secs.length - 1 ? 'disabled' : ''} style="padding:8px 16px">▼</button>
    <button class="btn ghost" type="button" data-act="secEdit" data-i="${i}">Edit wording</button>${x.todo ? chip('Needs tidy', 'gold') : ''}</div>`; }).join('')}</div>`;
}
const HOME_TYPES = {
  welcome: ['Welcome', 'The first section: a welcome and the introduction video.', 'home-welcome-heading', 'home-welcome-text', ''],
  collective: ['The Collective', 'The big group photo, with a button to the Collective page.', 'home-collective-heading', 'home-collective-text', 'home-collective-button'],
  music: ['Our Music', 'Three release covers, with a button to the Music page.', 'home-music-heading', 'home-music-text', 'home-music-button'],
  voyages: ['Upcoming Gigs', 'Your next gigs and The Cosmic Dance.', 'home-voyages-heading', '', ''],
  gallery: ['Gallery', 'Four favourite photos, with a button to the Gallery page.', 'home-gallery-heading', 'home-gallery-text', 'home-gallery-button'],
  videos: ['Videos', 'Three videos, with a button to the Music page.', 'home-videos-heading', 'home-videos-text', 'home-videos-button']
};
function homeSecs() {
  const d = S.data; d.home = d.home || {}; d.home.sections = d.home.sections || [];
  Object.keys(HOME_TYPES).forEach((t, i) => { if (!d.home.sections.some(x => x.type === t)) d.home.sections.push({ type: t, show: i < 4 }); });
  return d.home.sections;
}
function pageDlg(k) {
  const pd = PAGE_DEFS.find(x => x.k === k); let blob = null, pick = null;
  const cur = heroOf(pd), photos = [...new Set(S.data.gallery.map(r => r.photo))].slice(0, 80);
  openDlg(`<button class="close" type="button" data-act="close" aria-label="Close">×</button><h2>${esc(pd.name)} page</h2>
  <form id="f"><div class="fg">${pd.f.map(([key, label, area], n) => `<label class="full">${esc(label)}${area ? `<textarea name="f${n}" rows="4">${esc(txt(key))}</textarea>` : `<input type="text" name="f${n}" value="${esc(txt(key))}">`}</label>`).join('')}
  <div class="full"><p style="margin:0 0 6px;font-size:13px;color:var(--mist)">Top picture</p>${photoPicker('hp', 'Upload a new picture', src('img/photos/' + cur + '.webp'))}
  <p class="hint" style="margin:10px 0 6px">Or choose one of your gallery photos:</p>
  <div class="tiles" id="hpick" style="max-height:220px;overflow:auto;grid-template-columns:repeat(auto-fill,minmax(78px,1fr))">${photos.map(n => `<button type="button" class="tile" data-n="${esc(n)}" style="padding:0;cursor:pointer" aria-label="Use this photo"><img loading="lazy" alt="" src="${esc(src('img/photos/t/' + n + '.webp'))}"></button>`).join('')}</div>
  ${(S.data.heroes || {})[k] ? '<label class="chk"><input type="checkbox" name="reset"> Go back to the original picture</label>' : ''}</div></div>
  <p class="hint">After you change wording, Claude adds the Spanish and French when you ask. Until then those languages show the English.</p>
  <div class="actions"><span class="sp"></span><button class="btn ghost" type="button" data-act="close">Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
  wirePhoto('hp', 1800, .7, b => { blob = b; pick = null; document.querySelectorAll('#hpick .tile').forEach(x => x.classList.remove('top')); });
  $('#hpick').onclick = e => { const b = e.target.closest('.tile'); if (!b) return; pick = b.dataset.n; blob = null; document.querySelectorAll('#hpick .tile').forEach(x => x.classList.toggle('top', x === b)); let im = $('#hp-img'); if (!im) { im = document.createElement('img'); im.id = 'hp-img'; im.className = 'prev'; im.alt = ''; $('#hp').prepend(im); } im.src = '/img/photos/t/' + pick + '.webp'; };
  $('#f').onsubmit = async e => {
    e.preventDefault(); await photoBusy; const f = new FormData(e.target); let n = 0;
    pd.f.forEach(([key], idx) => { const v = f.get('f' + idx).trim(); if (v !== txt(key)) { S.data.text[key] = { en: v, todo: true }; n++; } });
    S.data.heroes = S.data.heroes || {};
    if (blob) { const nm = 'hero-' + k + '-' + stamp(); stage('img/photos/' + nm + '.webp', blob); S.data.heroes[k] = nm; n++; }
    else if (pick) { S.data.heroes[k] = pick; n++; }
    else if (f.get('reset')) { delete S.data.heroes[k]; n++; }
    if (n) changed('Updated the ' + pd.name + ' page'); closeDlg(); render();
  };
}
function secDlg(i) {
  const sec = homeSecs()[i], m = HOME_TYPES[sec.type], keys = { heading: m[2], text: m[3], button: m[4] };
  const val = f => sec[f + '_en'] ?? txt(keys[f]);
  openDlg(`<button class="close" type="button" data-act="close" aria-label="Close">×</button><h2>${esc(m[0])} section</h2><form id="f"><div class="fg">
  <label class="full">Heading<input type="text" name="heading" value="${esc(val('heading'))}"></label>
  ${keys.text ? `<label class="full">Text<textarea name="text" rows="5">${esc(val('text'))}</textarea></label>` : ''}
  ${keys.button ? `<label class="full">Button wording<input type="text" name="button" value="${esc(val('button'))}"></label>` : ''}</div>
  <div class="actions"><span class="sp"></span><button class="btn ghost" type="button" data-act="close">Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
  $('#f').onsubmit = async e => {
    e.preventDefault(); await photoBusy; const f = new FormData(e.target); let n = 0;
    Object.entries(keys).forEach(([fld, k]) => { if (!k || f.get(fld) === null) return; const v = f.get(fld).trim(); if (v !== val(fld)) { sec[fld + '_en'] = v; delete sec[fld + '_es']; delete sec[fld + '_fr']; sec.todo = true; n++; } });
    if (n) changed('Updated the ' + m[0] + ' section on Home'); closeDlg(); render();
  };
}

/* members */
function vMembers() {
  const ms = S.data.members.map((m, i) => ({ m, i })).sort((a, b) => (a.m.order ?? 999) - (b.m.order ?? 999));
  return `<div class="head"><div><h1>Members</h1><p>${ms.length} people aboard. Click a card to edit, or add someone new.</p></div><button class="btn" data-act="newMember">+ Add a member</button></div>
  <div class="grid">${ms.map(({ m, i }) => { const ph = m.photo && m.photo !== 'BAD'; const nm = m.name && m.name !== '???' ? m.name : 'Unnamed member';
    return `<button class="card" data-act="editMember" data-i="${i}"><div class="ph">${ph ? `<img loading="lazy" alt="" src="${esc(src('img/members/' + m.photo + '.webp'))}">` : `<em>${esc(nm.split(' ').map(w => w[0]).slice(0, 2).join(''))}</em><small>No photo yet</small>`}</div>
    <div class="bd"><div class="nm">${esc(nm)}</div><div class="rl">${esc(String(m.role_en || '').split('|').map(x => x.trim()).filter(Boolean).join(' · '))}</div>${m.draft ? chip('Draft, hidden', 'draft') : !m.bio_en || !ph ? chip('Incomplete', 'new') : chip('Live', 'live')}${m.todo ? chip('Needs tidy', 'gold') : ''}</div></button>`; }).join('')}</div>`;
}
function memberDlg(i) {
  const m = i === '' ? {} : S.data.members[i], n = S.data.members.length;
  let blob = null;
  openDlg(`<button class="close" type="button" data-act="close" aria-label="Close">×</button><h2>${i === '' ? 'New member' : esc(m.name || 'Member')}</h2>
  <form id="f"><div class="fg">
  <label>Name<input type="text" name="name" required value="${esc(m.name)}"></label>
  <label>Position on the page<input type="number" name="pos" min="1" max="${n + 1}" value="${m.order || n + 1}"><span class="hint">1 is first</span></label>
  <label class="full">What they play or do<input type="text" name="role" value="${esc(m.role_en)}" placeholder="Guitar | Bass | Flute"><span class="hint">Separate with the | symbol</span></label>
  <label class="full">Bio: paste anything, any length, any language<textarea name="bio" rows="6">${esc(m.bio_en)}</textarea><span class="hint">Claude will tidy it to our usual style and add Spanish and French when you ask.</span></label>
  <label>Country<input type="text" name="country" value="${esc(m.country)}"></label>
  <label>Instagram (no @)<input type="text" name="instagram" value="${esc(m.instagram)}"></label>
  <label class="full">Website<input type="url" name="website" value="${esc(m.website)}" placeholder="https://"></label>
  ${photoPicker('mp', 'Photo', m.photo && m.photo !== 'BAD' ? src('img/members/' + m.photo + '.webp') : '')}
  <label class="chk full"><input type="checkbox" name="draft" ${m.draft ? 'checked' : ''}> Keep hidden from the site for now (draft)</label></div>
  <div class="actions">${i !== '' ? '<button class="btn danger" type="button" data-act="delMember" data-i="' + i + '">Remove member</button>' : ''}<span class="sp"></span><button class="btn ghost" type="button" data-act="close">Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
  wirePhoto('mp', 1200, .8, b => blob = b);
  $('#f').onsubmit = async e => {
    e.preventDefault(); await photoBusy; const f = new FormData(e.target), isNew = i === '';
    const o = isNew ? { order: 0, active: null, name: '', role_en: '', bio_en: '', country: null, photo: null, instagram: null, website: null, featured: null } : m;
    const before = JSON.stringify([o.name, o.role_en, o.bio_en]);
    o.name = f.get('name').trim(); o.role_en = f.get('role').trim(); o.bio_en = f.get('bio').trim() || null;
    ['country', 'instagram', 'website'].forEach(k => o[k] = f.get(k).trim() || null);
    o.draft = f.get('draft') ? true : undefined; if (!o.draft) delete o.draft;
    if (before !== JSON.stringify([o.name, o.role_en, o.bio_en])) o.todo = 'tidy';
    if (blob) { const p = 'member-' + slug(o.name) + '-' + stamp(); stage('img/members/' + p + '.webp', blob); o.photo = p; }
    if (isNew) S.data.members.push(o);
    resequence(S.data.members, o, f.get('pos'));
    changed((isNew ? 'Added member ' : 'Updated member ') + o.name); closeDlg(); render();
  };
}

/* music */
function vMusic() {
  const ms = S.data.music.map((m, i) => ({ m, i })).sort((a, b) => (a.m.order ?? 999) - (b.m.order ?? 999));
  return `<div class="head"><div><h1>Music</h1><p>Albums, EPs and singles. The first three with a cover also appear on the Home page.</p></div><button class="btn" data-act="newMusic">+ Add a release</button></div>
  <div class="grid">${ms.map(({ m, i }) => `<button class="card" data-act="editMusic" data-i="${i}"><div class="ph sq">${m.cover || m.cover_url ? `<img loading="lazy" alt="" referrerpolicy="no-referrer" src="${esc(m.cover ? src('img/music/' + m.cover + '.webp') : m.cover_url)}">` : `<em>♪</em><small>No cover yet</small>`}</div>
    <div class="bd"><div class="nm">${esc(m.title)}</div><div class="rl">${esc(m.year)} · ${esc(m.format_en)}</div>${m.draft ? chip('Draft, hidden', 'draft') : chip('Live', 'live')}${m.spotify || m.youtube || m.bandcamp || (m.links || []).length ? chip('Link added', 'live') : chip('No link yet', 'new')}${m.todo ? chip('Needs tidy', 'gold') : ''}</div></button>`).join('')}</div>`;
}
function musicDlg(i) {
  const m = i === '' ? {} : S.data.music[i], n = S.data.music.length;
  let blob = null;
  openDlg(`<button class="close" type="button" data-act="close" aria-label="Close">×</button><h2>${i === '' ? 'New release' : esc(m.title)}</h2>
  <form id="f"><div class="fg">
  <label>Name<input type="text" name="title" required value="${esc(m.title)}"></label>
  <label>Year<input type="text" name="year" value="${esc(m.year)}" placeholder="2024 or 2020–2025"></label>
  <label class="full">Tag line: what it is and its style<input type="text" name="format" value="${esc(m.format_en)}" placeholder="Trip-Hop Fusion Album"></label>
  <label class="full">Description<textarea name="desc" rows="4">${esc(m.description_en)}</textarea><span class="hint">Written as "we" and "our". Claude will tidy it and add Spanish and French when you ask.</span></label>
  <label class="full">Spotify link<input type="url" name="spotify" value="${esc(m.spotify)}" placeholder="https://open.spotify.com/…"></label>
  <label class="full">YouTube link<input type="url" name="youtube" value="${esc(m.youtube)}" placeholder="https://"></label>
  <label class="full">Bandcamp link<input type="url" name="bandcamp" value="${esc(m.bandcamp)}" placeholder="https://"></label>
  <label>Type<select name="type">${[['album', 'Album or EP'], ['single', 'Single'], ['other', 'Other (show, live, collaboration…)']].map(([k, l]) => `<option value="${k}" ${(m.type || 'album') === k ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="hint">Groups releases on the Music page.</span></label>
  <label class="full">Main link: the one we show first<select name="main"><option value="">Automatic (Spotify, then YouTube, then Bandcamp)</option>${[['spotify', 'Spotify'], ['youtube', 'YouTube'], ['bandcamp', 'Bandcamp'], ['x0', 'The first of the More links below']].map(([k, l]) => `<option value="${k}" ${m.main === k ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="hint">Used on the Home cards and as the first button on the Music page.</span></label>
  <label class="full">More links, one per line: Name | link<textarea name="links" rows="3" placeholder="Summer (Bandcamp) | https://…">${esc((m.links || []).map(l => l.label + ' | ' + l.url).join('\n'))}</textarea><span class="hint">For an album with several parts, or a single on another service.</span></label>
  <label class="full">Tracks, one per line: Title | length<textarea name="tracks" rows="5" placeholder="Aguamarina | 8:52">${esc((m.tracks || []).map(x => x.title + ' | ' + (x.duration || '')).join('\n'))}</textarea><span class="hint">Shown as a tracklist on the Music page.</span></label>
  <label class="full">Credits<textarea name="credits" rows="3">${esc(m.credits)}</textarea></label>
  <label>Position on the page<input type="number" name="pos" min="1" max="${n + 1}" value="${m.order || n + 1}"></label>
  ${photoPicker('mc', 'Cover image (square works best)', m.cover ? src('img/music/' + m.cover + '.webp') : (m.cover_url || ''))}
  <label class="chk full"><input type="checkbox" name="draft" ${m.draft ? 'checked' : ''}> Keep hidden from the site for now (draft)</label></div>
  <div class="actions">${i !== '' ? '<button class="btn danger" type="button" data-act="delMusic" data-i="' + i + '">Remove release</button>' : ''}<span class="sp"></span><button class="btn ghost" type="button" data-act="close">Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
  wirePhoto('mc', 1200, .8, b => blob = b);
  $('#f').onsubmit = async e => {
    e.preventDefault(); await photoBusy; const f = new FormData(e.target), isNew = i === '';
    const o = isNew ? { order: 0, title: '', year: '', format_en: '', description_en: '', cover: null, spotify: null, youtube: null, bandcamp: null, featured: null } : m;
    const before = JSON.stringify([o.title, o.format_en, o.description_en]);
    o.title = f.get('title').trim(); o.year = f.get('year').trim(); o.format_en = f.get('format').trim(); o.description_en = f.get('desc').trim();
    ['spotify', 'youtube', 'bandcamp'].forEach(k => o[k] = f.get(k).trim() || null);
    const lines = k => f.get(k).split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.lastIndexOf('|'); return i < 0 ? { a: l, b: '' } : { a: l.slice(0, i).trim(), b: l.slice(i + 1).trim() }; });
    const ls = lines('links').map(x => ({ label: x.a, url: x.b })).filter(x => /^https?:\/\//.test(x.url)); if (ls.length) o.links = ls; else delete o.links;
    const ts = lines('tracks').map(x => ({ title: x.a, duration: x.b })); if (ts.length) o.tracks = ts; else delete o.tracks;
    o.type = f.get('type') || 'album';
    if (f.get('main')) o.main = f.get('main'); else delete o.main;
    const cr = f.get('credits').trim(); if (cr) o.credits = cr; else delete o.credits;
    o.draft = f.get('draft') ? true : undefined; if (!o.draft) delete o.draft;
    if (before !== JSON.stringify([o.title, o.format_en, o.description_en])) o.todo = 'tidy';
    if (blob) { const p = slug(o.title) + '-' + stamp(); stage('img/music/' + p + '.webp', blob); o.cover = p; delete o.cover_url; }
    if (isNew) S.data.music.push(o);
    resequence(S.data.music, o, f.get('pos'));
    changed((isNew ? 'Added release ' : 'Updated release ') + o.title); closeDlg(); render();
  };
}

/* gigs */
function vGigs() {
  const g = S.data.gigs, up = g.filter(x => x.status === 'upcoming').sort((a, b) => String(a.date).localeCompare(String(b.date))), past = g.filter(x => x.status !== 'upcoming').sort((a, b) => (b.sort ?? 0) - (a.sort ?? 0));
  const row = x => { const i = g.indexOf(x), ph = x.gallery ? S.data.gallery.filter(r => r.group === x.gallery).length : 0, vids = (x.videos || []).length;
    return `<button class="item" data-act="editGig" data-i="${i}"><div class="d">${esc(x.date_text_en || x.date_text || x.year || '')}</div><div class="t"><b>${esc(x.title)}</b><span>${esc([x.venue, x.place].filter(Boolean).join(', '))}</span></div>
    <div class="x">${ph ? ph + ' photos' : 'No photos yet'}${vids ? ' · ' + vids + ' video' + (vids > 1 ? 's' : '') : ''}</div><div>${x.draft ? chip('Draft', 'draft') : x.status === 'upcoming' ? (x.date && x.date < today() ? chip('Date passed', 'new') : chip('Upcoming', 'up')) : chip('Past', 'draft')}${x.todo ? chip('Needs tidy', 'gold') : ''}</div></button>`; };
  return `<div class="head"><div><h1>Gigs and voyages</h1><p>Upcoming first, then the voyages behind us. Each one can have photos and videos.</p></div><button class="btn" data-act="newGig">+ Add a gig</button></div>
  <div class="list">${up.map(row).join('')}${past.map(row).join('')}</div>`;
}
function gigDlg(i) {
  const g = i === '' ? { status: 'upcoming' } : S.data.gigs[i]; let blob = null;
  const vids = (g.videos || []).map(v => `https://youtu.be/${v.id} | ${v.title || ''}`).join('\n');
  openDlg(`<button class="close" type="button" data-act="close" aria-label="Close">×</button><h2>${i === '' ? 'New gig' : esc(g.title)}</h2>
  <form id="f"><div class="fg">
  <label>Name<input type="text" name="title" required value="${esc(g.title)}"></label>
  <label>Is it<select name="status"><option value="upcoming" ${g.status === 'upcoming' ? 'selected' : ''}>Upcoming</option><option value="past" ${g.status !== 'upcoming' ? 'selected' : ''}>Past</option></select></label>
  <label>Date<input type="date" name="date" value="${esc(g.date || '')}"></label>
  <label>Last day, for multi-day events<input type="date" name="end" value="${esc(g.end_date || '')}"></label>
  <label>Start time<input type="time" name="time" value="${esc(g.time || '')}"></label>
  <label>Venue<input type="text" name="venue" value="${esc(g.venue)}"></label>
  <label>Town and country<input type="text" name="place" value="${esc(g.place)}" placeholder="Pizarra, Málaga"></label>
  <label>Year, only if there is no exact date<input type="text" name="year" value="${esc(g.date ? '' : g.year)}" placeholder="2025 or 2025–26"></label>
  <label>Festival dates, if part of one<input type="text" name="fd" value="${esc(g.festival_dates)}"></label>
  <label class="full">Who is playing<input type="text" name="lineup" value="${esc(g.lineup)}"></label>
  <label class="full">Description<textarea name="desc" rows="3">${esc(g.description_en)}</textarea><span class="hint">Claude will tidy it and add Spanish and French when you ask.</span></label>
  <label class="full">Ticket link<input type="url" name="ticket" value="${esc(g.ticket_link)}" placeholder="https://"></label>
  <label class="full">Videos, one per line: YouTube link | title<textarea name="vids" rows="3" placeholder="https://youtu.be/… | Our first night">${esc(vids)}</textarea></label>
  ${photoPicker('gp', 'Poster (optional)', g.poster ? src('img/photos/' + g.poster + '.webp') : '')}
  <label class="full">Show on the planet timeline<select name="timeline">${[['', 'Automatic: only when it has a story and photos'], ['show', 'Always show'], ['hide', 'Never show']].map(([k, l]) => `<option value="${k}" ${(g.timeline || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="hint">The timeline on the Gigs page is the long scroll of past gigs.</span></label>
  <label class="chk full"><input type="checkbox" name="draft" ${g.draft ? 'checked' : ''}> Keep hidden from the site for now (draft)</label></div>
  <p class="hint">Photos for this gig are added in the Gallery section.</p>
  <div class="actions">${i !== '' ? '<button class="btn danger" type="button" data-act="delGig" data-i="' + i + '">Remove gig</button>' : ''}<span class="sp"></span><button class="btn ghost" type="button" data-act="close">Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
  wirePhoto('gp', 1000, .8, b => blob = b);
  $('#f').onsubmit = async e => {
    e.preventDefault(); await photoBusy; const f = new FormData(e.target), isNew = i === '';
    const o = isNew ? { id: '', sort: 0, year: '', title: '', place: '', venue: '', description_en: '' } : g;
    const before = JSON.stringify([o.title, o.description_en]);
    o.title = f.get('title').trim(); o.status = f.get('status'); o.venue = f.get('venue').trim(); o.place = f.get('place').trim();
    o.description_en = f.get('desc').trim(); o.lineup = f.get('lineup').trim() || undefined; o.festival_dates = f.get('fd').trim() || undefined;
    o.ticket_link = f.get('ticket').trim() || undefined; o.time = f.get('time') || undefined;
    const d = f.get('date');
    if (d) { const e2 = f.get('end'), rg = e2 && e2 > d; o.date = d; o.year = Number(d.slice(0, 4)); if (rg) o.end_date = e2; else delete o.end_date; const dt = l => rg ? dateRange(d, e2, l) : dateLong(d, l); o.date_text_en = o.date_text = dt('en-GB'); o.date_text_es = dt('es-ES'); o.date_text_fr = dt('fr-FR'); }
    else { delete o.date; delete o.date_text; delete o.date_text_en; delete o.date_text_es; delete o.date_text_fr; o.year = f.get('year').trim(); }
    if (isNew) o.id = slug(o.title) + '-' + (o.year || stamp());
    o.sort = o.status === 'upcoming' ? 0 : (parseInt(o.year, 10) || 2000) + (d ? (new Date(d) - new Date(d.slice(0, 4) + '-01-01')) / 864e5 / 400 : .5);
    o.videos = f.get('vids').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [u, ...t] = l.split('|'); return { id: ytId(u), title: t.join('|').trim() }; }).filter(v => v.id);
    if (!o.videos.length) delete o.videos;
    { const tl = f.get('timeline'); if (tl) o.timeline = tl; else delete o.timeline; }
    o.draft = f.get('draft') ? true : undefined; if (!o.draft) delete o.draft;
    if (before !== JSON.stringify([o.title, o.description_en])) o.todo = 'tidy';
    if (blob) { const p = slug(o.title) + '-poster-' + stamp(); stage('img/photos/' + p + '.webp', blob); o.poster = p; }
    Object.keys(o).forEach(k => o[k] === undefined && delete o[k]);
    if (isNew) S.data.gigs.push(o);
    changed((isNew ? 'Added gig ' : 'Updated gig ') + o.title); closeDlg(); render();
  };
}

/* gallery */
function setsList() { const d = S.data; return [...new Set(d.gallery.map(r => r.group))].sort((a, b) => a - b); }
function vGallery() {
  const d = S.data, sets = setsList(), gsets = d.gallery_sets || {};
  return `<div class="head"><div><h1>Gallery</h1><p>Drop photos onto a set, link the set to a gig or name it, and star the photos you want at the top of the Gallery page. You can star as many as you like.</p></div><button class="btn" data-act="newSet">+ New photo set</button></div>
  ${sets.map(g => { const rows = sortBy(d.gallery.filter(r => r.group === g), 'order'), gig = d.gigs.find(x => x.gallery === g);
    return `<section class="set" data-set="${g}"><div class="sh"><b>${esc(gig ? gig.title + (gig.year ? ', ' + gig.year : '') : ((gsets[g] || {}).title ? gsets[g].title + (gsets[g].year ? ', ' + gsets[g].year : '') : 'Set ' + g + ': venue to confirm'))}</b>
    <label style="margin:0">Which gig was this?<select data-act="linkSet" data-g="${g}"><option value="">Not linked yet</option>${d.gigs.map((x, i) => `<option value="${i}" ${x === gig ? 'selected' : ''}>${esc(x.title)} (${esc(x.year)})</option>`).join('')}</select></label>
    ${gig ? '' : `<div class="free"><label style="margin:0">Or name it yourself (not a gig)<input type="text" data-act="setTitle" data-g="${g}" value="${esc((gsets[g] || {}).title)}" placeholder="Rehearsal in the garden"></label><label style="margin:0">Year<input type="text" data-act="setYear" data-g="${g}" value="${esc((gsets[g] || {}).year)}" placeholder="2025" style="width:90px"></label></div>`}</div>
    <div class="tiles">${rows.map(r => `<div class="tile ${r.top_pick === 'yes' ? 'top' : ''}"><img loading="lazy" alt="" src="${esc(src('img/photos/t/' + r.photo + '.webp'))}"><button class="star" data-act="star" data-p="${esc(r.photo)}" aria-label="${r.top_pick === 'yes' ? 'Top pick' : 'Make top pick'}">${r.top_pick === 'yes' ? '★' : '☆'}</button><button class="del" data-act="delPhoto" data-p="${esc(r.photo)}" aria-label="Remove photo">×</button><button class="alt ${r.alt ? 'has' : ''}" data-act="altPhoto" data-p="${esc(r.photo)}" aria-label="Describe photo" title="Describe this photo for screen readers and Google">Alt</button></div>`).join('')}
    <button class="add" data-act="addPhotos" data-g="${g}">+ Add photos</button></div></section>`; }).join('') || '<p class="muted">No photo sets yet.</p>'}`;
}
function wireGallery() { document.querySelectorAll('.set').forEach(el => bindDrop(el, f => addPhotos(Number(el.dataset.set), f))); }
async function addPhotos(g, files) {
  toast('Resizing ' + files.length + ' photo' + (files.length > 1 ? 's' : '') + '…');
  const gig = S.data.gigs.find(x => x.gallery === g), base = gig ? slug(gig.title) : 'set-' + g;
  let max = Math.max(0, ...S.data.gallery.filter(r => r.group === g).map(r => r.order || 0)), added = 0;
  const has = S.data.gallery.some(r => r.group === g && r.top_pick === 'yes');
  for (const f of files) {
    try {
      const name = base + '-' + stamp() + (added || '');
      stage('img/photos/' + name + '.webp', await toWebp(f, 1600, .75)); stage('img/photos/t/' + name + '.webp', await toWebp(f, 700, .72));
      S.data.gallery.push({ photo: name, group: g, place: '', year: '', top_pick: !has && !added ? 'yes' : '', order: ++max }); added++;
    } catch { toast('Skipped a file that is not a picture.', true); }
  }
  if (added) { changed('Added ' + added + ' photo' + (added > 1 ? 's' : '') + ' to ' + (gig ? gig.title : 'set ' + g)); toast(added + ' added'); }
  render();
}
function newSetDlg() {
  openDlg(`<button class="close" type="button" data-act="close" aria-label="Close">×</button><h2>New photo set</h2><form id="f"><label>Which gig were these from?<select name="gig"><option value="">I will choose or name it later</option>${S.data.gigs.map((x, i) => `<option value="${i}">${esc(x.title)} (${esc(x.year)})</option>`).join('')}</select></label>
  <div class="drop" id="ns" tabindex="0" role="button"><b>Drop photos here</b>or click to choose them. Any size or format.</div><div class="actions"><span class="sp"></span><button class="btn ghost" type="button" data-act="close">Cancel</button></div></form>`);
  const go = files => { const sel = $('#f select').value, d = S.data; let g;
    if (sel !== '' && d.gigs[sel].gallery) g = d.gigs[sel].gallery; else { g = Math.max(0, ...setsList()) + 1; if (sel !== '') d.gigs[sel].gallery = g; }
    closeDlg(); S.tab = 'gallery'; addPhotos(g, files); };
  $('#ns').onclick = () => pickFiles(true, go); bindDrop($('#ns'), go);
}

/* contact details */
function vSettings() {
  const s = S.data.settings, dn = S.data.dance, v = k => esc(s[k]);
  return `<div class="head"><div><h1>Contact details</h1><p>Used on the Book, Music and Privacy pages and in the footer.</p></div></div>
  <form id="sf" class="panel" style="max-width:680px"><h2>Contact</h2><label>Booking email<input type="email" name="booking_email" value="${v('booking_email')}"></label>
  <label>Instagram (no @)<input type="text" name="instagram" value="${v('instagram')}"></label>
  <label>Phone<input type="text" name="phone" value="${v('phone')}"></label>
  <label>Spotify artist or playlist link<input type="url" name="spotify" value="${v('spotify')}" placeholder="https://open.spotify.com/artist/…"><span class="hint">Shows as a "Listen on Spotify" button on the Music page and is the fallback link for releases.</span></label>
  <label>The Cosmic Dance ticket link<input type="url" name="cosmic_dance_booking_url" value="${esc(s.cosmic_dance_booking_url || dn.booking_link)}"></label>
  <h2 style="margin-top:26px">Booking form</h2>
  <label>Web3Forms access key<input type="text" name="web3forms_key" value="${v('web3forms_key')}" autocomplete="off"><span class="hint">Free at web3forms.com: enter the booking email there and they send you a key. Until a key is here, the form opens the visitor's email app instead.</span></label>
  <h2 style="margin-top:26px">For promoters (Book page)</h2>
  <label>Short bio<textarea name="promo_bio_en" rows="3">${v('promo_bio_en')}</textarea></label>
  <label>Key facts, one per line<textarea name="promo_facts_en" rows="4" placeholder="50+ artists from around the world&#10;Based in Málaga, touring since 2017">${v('promo_facts_en')}</textarea></label>
  <label>Press kit link (Drive, Dropbox…)<input type="url" name="press_kit_url" value="${v('press_kit_url')}"></label>
  <label>Logo download link (optional, add it when the new logo is ready)<input type="url" name="press_logo_url" value="${v('press_logo_url')}"></label>
  <h2 style="margin-top:26px">Visitor counts</h2>
  <label>Cloudflare Web Analytics token<input type="text" name="analytics_token" value="${v('analytics_token')}" autocomplete="off"><span class="hint">Optional. Cloudflare dashboard, Web Analytics, add the site, copy the token. No cookies.</span></label>
  <h2 style="margin-top:26px">Legal details</h2>
  <p class="muted" style="margin:0 0 8px;font-size:14px">When the name is filled, "Legal notice" and "Privacy" links appear in the footer. Ask Sandy to check the wording.</p>
  <label>Name of the person or company running the site<input type="text" name="legal_name" value="${v('legal_name')}"></label>
  <label>Tax or company ID (NIF / CIF)<input type="text" name="legal_id" value="${v('legal_id')}"></label>
  <label>Address<input type="text" name="legal_address" value="${v('legal_address')}"></label>
  <div class="actions"><button class="btn" type="submit">Save</button></div></form>`;
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'sf') return; e.preventDefault(); const f = new FormData(e.target), s = S.data.settings;
  ['booking_email', 'instagram', 'phone', 'spotify', 'cosmic_dance_booking_url', 'web3forms_key', 'promo_bio_en', 'promo_facts_en', 'press_kit_url', 'press_logo_url', 'analytics_token', 'legal_name', 'legal_id', 'legal_address'].forEach(k => { let v = (f.get(k) || '').trim(); if (k === 'instagram') v = v.replace(/^@/, ''); s[k] = v || null; });
  changed('Updated contact details'); toast('Saved. Publish when ready.'); render();
});

/* ---------- actions ---------- */
const ACT = {
  close: closeDlg, etab: d => { S.etab = d.k; render(); }, openEnq: d => enqDlg(d.id),
  enqDone: async d => { const x = S.enq.items.find(i => i.id === d.id); x.status = x.status === 'done' ? 'read' : 'done'; closeDlg(); render(); try { await api('enquiries', { id: d.id, status: x.status }); } catch { toast('Could not update', true); } },
  enqDel: async d => { if (!confirm('Delete this message for good?')) return; S.enq.items = S.enq.items.filter(i => i.id !== d.id); closeDlg(); render(); try { await api('enquiries', { id: d.id, delete: true }); } catch { toast('Could not delete', true); } }, ttab: d => { S.ttab = d.k; render(); },
  editPage: d => pageDlg(d.k), secEdit: d => secDlg(Number(d.i)),
  secShow: (d, e) => { const x = homeSecs()[d.i]; x.show = e.target.checked; changed((x.show ? 'Showed ' : 'Hid ') + HOME_TYPES[x.type][0] + ' on Home'); render(); },
  secUp: d => moveSec(Number(d.i), -1), secDown: d => moveSec(Number(d.i), 1),
  newMember: () => memberDlg(''), editMember: d => memberDlg(d.i),
  delMember: d => { const m = S.data.members[d.i]; if (!confirm('Remove ' + (m.name || 'this member') + ' from the site?')) return; S.data.members.splice(d.i, 1); changed('Removed member ' + m.name); closeDlg(); render(); },
  newMusic: () => musicDlg(''), editMusic: d => musicDlg(d.i),
  delMusic: d => { const m = S.data.music[d.i]; if (!confirm('Remove ' + m.title + ' from the site?')) return; S.data.music.splice(d.i, 1); changed('Removed release ' + m.title); closeDlg(); render(); },
  newGig: () => gigDlg(''), editGig: d => gigDlg(d.i),
  delGig: d => { const g = S.data.gigs[d.i]; if (!confirm('Remove ' + g.title + '? Its photos stay in the gallery as an unlinked set.')) return; S.data.gigs.splice(d.i, 1); changed('Removed gig ' + g.title); closeDlg(); render(); },
  newSet: newSetDlg,
  addPhotos: d => pickFiles(true, f => addPhotos(Number(d.g), f)),
  altPhoto: d => { const r = S.data.gallery.find(x => x.photo === d.p); if (!r) return;
    openDlg(`<button class="close" type="button" data-act="close" aria-label="Close">×</button><h2>Describe this photo</h2><p class="muted">Optional. One short sentence saying what is in the picture, for people using screen readers and for Google. If you leave it empty, we write one from the set name.</p><img src="${esc(src('img/photos/t/' + r.photo + '.webp'))}" alt="" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px;margin-bottom:12px"><form id="f"><label>Description<input type="text" name="alt" maxlength="140" value="${esc(r.alt)}" placeholder="Sandy singing by the fire as dancers circle around her"></label><div class="actions"><span class="sp"></span><button class="btn ghost" type="button" data-act="close">Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
    $('#f').onsubmit = e => { e.preventDefault(); r.alt = new FormData(e.target).get('alt').trim(); closeDlg(); changed('Described a photo'); render(); }; },
  star: d => { const r = S.data.gallery.find(x => x.photo === d.p); r.top_pick = r.top_pick === 'yes' ? '' : 'yes'; changed((r.top_pick === 'yes' ? 'Added to' : 'Removed from') + ' the top of the Gallery page: a photo in set ' + r.group); render(); },
  delPhoto: d => { if (!confirm('Remove this photo from the gallery?')) return; const k = S.data.gallery.findIndex(x => x.photo === d.p), r = S.data.gallery[k];
    S.data.gallery.splice(k, 1); unstage('img/photos/' + r.photo + '.webp'); unstage('img/photos/t/' + r.photo + '.webp');
    changed('Removed a photo from set ' + r.group); render(); },
  publish
};
document.addEventListener('change', e => {
  const fi = e.target.closest('input[data-act=setTitle],input[data-act=setYear]');
  if (fi) { const d = S.data, g = fi.dataset.g; d.gallery_sets = d.gallery_sets || {}; const o = d.gallery_sets[g] = d.gallery_sets[g] || {}; o[fi.dataset.act === 'setTitle' ? 'title' : 'year'] = fi.value.trim(); if (!o.title && !o.year) delete d.gallery_sets[g]; changed('Named photo set ' + g + (o.title ? ': ' + o.title : '')); render(); return; }
  const s = e.target.closest('select[data-act=linkSet]'); if (!s) return; const g = Number(s.dataset.g), d = S.data;
  d.gigs.forEach(x => { if (x.gallery === g) delete x.gallery; });
  if (s.value !== '') { const gig = d.gigs[s.value]; if (gig.gallery && gig.gallery !== g) { d.gallery.filter(r => r.group === g).forEach(r => r.group = gig.gallery); } else gig.gallery = g; }
  changed('Linked photo set ' + g + (s.value !== '' ? ' to ' + d.gigs[s.value].title : ' to no gig')); render();
});

function moveSec(i, dir) { const a = homeSecs(), j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; changed('Reordered the Home sections'); render(); }

async function publish() {
  if (S.publishing || !S.log.length) return;
  S.publishing = true; render();
  const bar = p => { const el = $('#barfill'); if (el) el.style.width = p + '%'; };
  try {
    const files = []; for (const p of S.pending) files.push({ path: p, content: await b64(S.files.get(p).blob) }); for (const p of S.deletes) files.push({ path: p, delete: true });
    const message = S.log.slice(0, 3).join('; ') + (S.log.length > 3 ? ` (+${S.log.length - 3} more)` : '');
    const chunks = []; for (let i = 0; i < files.length; i += 24) chunks.push(files.slice(i, i + 24));
    for (let i = 0; i < chunks.length; i++) { bar(Math.round(i / (chunks.length + 1) * 100)); await api('commit', { files: chunks[i], message: 'Photos: ' + message }); }
    bar(90);
    const r = await api('commit', { files: [], data: S.data, baseSha: S.sha, message });
    S.sha = r.sha; if (r.data) S.data = r.data; S.pending.clear(); S.deletes.clear(); S.log = []; S.activity = null;
    S.msg = 'Published. thecosmicboat.com will show the changes in about a minute.'; toast('Published!');
  } catch (e) {
    toast(e.code === 'conflict' ? e.message : 'Could not publish: ' + e.message, true);
  }
  S.publishing = false; render();
}

/* ---------- start ---------- */
function setup(code, err) {
  $('#nav').innerHTML = '';
  const forbidden = code === 'forbidden' || code === 'unauthorized';
  $('#main').innerHTML = forbidden
    ? `<h1>You are not on the guest list</h1><p class="muted">This email address has not been given access. Ask the site owner to add it in Cloudflare Access.</p>`
    : `<div class="setup"><h1>Almost there</h1><p class="muted">The Studio is built, but it needs three one-off settings before it can publish. They are in Cloudflare, and the full steps are in <code>admin/SETUP.md</code> in the site repository.</p>
    <div class="panel"><ol><li>Create a GitHub access token for this repository (Contents: read and write).</li><li>Add it to Cloudflare Pages as the secret <code>GITHUB_TOKEN</code>.</li><li>Protect <code>/admin</code> and <code>/api</code> with Cloudflare Access, then add <code>CF_ACCESS_TEAM_DOMAIN</code>, <code>CF_ACCESS_AUD</code> and <code>ALLOWED_EMAILS</code>.</li></ol></div></div>`;
  const why = !err ? '' : err.missing && err.missing.length ? 'Still missing in Cloudflare: ' + err.missing.join(', ') + '.' : 'The Studio reported: ' + err.message + (err.status ? ' (code ' + err.status + ')' : '');
  if (why && !forbidden) $('#main').insertAdjacentHTML('beforeend', '<p class="panel" style="margin-top:18px"><b>' + esc(why) + '</b></p>');
  $('#who').textContent = 'Not signed in';
}
(async () => {
  try {
    S.me = (await api('me')).email; $('#who').textContent = 'Signed in as ' + S.me + '. Changes stay here until you press Publish.';
    const r = await api('data'); S.data = r.data; S.sha = r.sha; render(); loadExtra();
  } catch (e) { setup(e.code, e); }
})();
