(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let D, lang = 'en', view = 'home', vmFocus = null;
try { lang = localStorage.getItem('cb-lang') || ''; } catch (e) {}
if (!['en', 'es', 'fr'].includes(lang)) { const nl = (navigator.language || 'en').slice(0, 2).toLowerCase(); lang = ['es', 'fr'].includes(nl) ? nl : 'en'; }

const UI = {
  en: { home:'Home', collective:'The Collective', music:'Music', gigs:'Gigs', gallery:'Gallery', dance:'The Cosmic Dance', book:'Book', contact:'Contact',
        gigsLink:'See our past and upcoming gigs', skipBook:'Skip to booking', prev:'Previous photos', next:'More photos', allGigs:'All Gigs', addCal:'Add to calendar', subCal:'Subscribe to all our dates', liveAt:'The Cosmic Boat live at {x}', livePh:'The Cosmic Boat performing live', danceAlt:'The Cosmic Dance at Finca La Lola', groupAlt:'The Cosmic Boat collective together', press:'Press kit', pBio:'Short bio', pFacts:'Key facts', pPhotos:'Press photos', pPhotosN:'Tap a photo to download it in full size. Please credit The Cosmic Boat.', pFull:'Download the full press kit', pLogo:'Download the logo', pCon:'Press and booking contact', pBack:'Back to contact', back2:'Contact', type_single:'Singles', type_album:'Albums', type_other:'Other', spotifyBtn:'Listen on Spotify', sending:'Sending…', fillIn:'Please add your name, a valid email and a message.', failMsg:'Sorry, that did not go through. Please email us directly.', privacy:'Privacy', legal:'Legal notice', promo:'For promoters', pressKit:'Press kit', tracklist:'Tracklist', back:'Back to home', soon:'Built in the next round', madeWith:'Design mockup',
        video:'What is The Cosmic Boat?', soonBio:'Bio coming soon', tbc:'Venue to confirm', lineup:'Lineup', photosSoon:'More photos coming soon.',
        storySoon:'The story of this stop is coming soon.', close:'Close', follow:'Follow us on Instagram', bookUs:'Book us', watch:'Watch video',
        fName:'Your name', fEmail:'Email', fType:'Type of event', fDate:'Date', fPlace:'Where', fMsg:'Tell us more', send:'Send message',
        okMsg:'Thank you. Your message is on its way to Sandy and we will reply soon.', or:'Or email us directly',
        types:['Festival','Private party or wedding','Venue or concert','Residency or workshop','Something else'], stop:'stop', of:'of', ticket:'Get your ticket', more:'Find out more', planets:['Song','Dance','Workshops','Art','Play'], lastPh:'Photo from the last voyage', whereLbl:'Where', whenLbl:'When' },
  es: { home:'Inicio', collective:'El Colectivo', music:'Música', gigs:'Conciertos', gallery:'Galería', dance:'The Cosmic Dance', book:'Contacto', contact:'Contacto',
        gigsLink:'Ver conciertos pasados y próximos', skipBook:'Ir a contacto', prev:'Fotos anteriores', next:'Más fotos', allGigs:'Todos los conciertos', addCal:'Añadir al calendario', subCal:'Suscribirte a todas nuestras fechas', liveAt:'The Cosmic Boat en directo en {x}', livePh:'The Cosmic Boat actuando en directo', danceAlt:'The Cosmic Dance en Finca La Lola', groupAlt:'El colectivo The Cosmic Boat junto', press:'Dosier de prensa', pBio:'Biografía breve', pFacts:'Datos clave', pPhotos:'Fotos de prensa', pPhotosN:'Toca una foto para descargarla en tamaño completo. Por favor, cita a The Cosmic Boat.', pFull:'Descargar el dosier de prensa completo', pLogo:'Descargar el logotipo', pCon:'Contacto de prensa y contratación', pBack:'Volver a contacto', back2:'Contacto', type_single:'Sencillos', type_album:'Álbumes', type_other:'Otros', spotifyBtn:'Escúchanos en Spotify', sending:'Enviando…', fillIn:'Añade tu nombre, un correo válido y un mensaje.', failMsg:'Lo sentimos, no se envió. Escríbenos directamente por correo.', privacy:'Privacidad', legal:'Aviso legal', promo:'Para promotores', pressKit:'Dosier de prensa', tracklist:'Lista de temas', back:'Volver al inicio', soon:'Se construye en la siguiente fase', madeWith:'Maqueta de diseño',
        video:'¿Qué es The Cosmic Boat?', soonBio:'Biografía próximamente', tbc:'Lugar por confirmar', lineup:'Músicos', photosSoon:'Más fotos próximamente.',
        storySoon:'La historia de esta parada llegará pronto.', close:'Cerrar', follow:'Síguenos en Instagram', bookUs:'Contrátanos', watch:'Ver vídeo',
        fName:'Tu nombre', fEmail:'Correo', fType:'Tipo de evento', fDate:'Fecha', fPlace:'Dónde', fMsg:'Cuéntanos más', send:'Enviar mensaje',
        okMsg:'Gracias. Tu mensaje va de camino a Sandy y responderemos pronto.', or:'O escríbenos directamente',
        types:['Festival','Fiesta privada o boda','Sala o concierto','Residencia o taller','Otra cosa'], stop:'parada', of:'de', ticket:'Consigue tu entrada', more:'Descubre más', planets:['Canto','Danza','Talleres','Arte','Juego'], lastPh:'Foto del último viaje', whereLbl:'Dónde', whenLbl:'Cuándo' },
  fr: { home:'Accueil', collective:'Le Collectif', music:'Musique', gigs:'Concerts', gallery:'Galerie', dance:'The Cosmic Dance', book:'Contact', contact:'Contact',
        gigsLink:'Voir nos concerts passés et à venir', skipBook:'Aller à la réservation', prev:'Photos précédentes', next:'Plus de photos', allGigs:'Tous les concerts', addCal:'Ajouter au calendrier', subCal:'S’abonner à toutes nos dates', liveAt:'The Cosmic Boat en concert à {x}', livePh:'The Cosmic Boat en concert', danceAlt:'The Cosmic Dance à Finca La Lola', groupAlt:'Le collectif The Cosmic Boat réuni', press:'Dossier de presse', pBio:'Courte biographie', pFacts:'Points clés', pPhotos:'Photos de presse', pPhotosN:'Touchez une photo pour la télécharger en taille réelle. Merci de citer The Cosmic Boat.', pFull:'Télécharger le dossier de presse complet', pLogo:'Télécharger le logo', pCon:'Contact presse et réservations', pBack:'Retour au contact', back2:'Contact', type_single:'Singles', type_album:'Albums', type_other:'Autres', spotifyBtn:'Écouter sur Spotify', sending:'Envoi…', fillIn:'Ajoutez votre nom, un e-mail valide et un message.', failMsg:"Désolé, l'envoi a échoué. Écrivez-nous directement par e-mail.", privacy:'Confidentialité', legal:'Mentions légales', promo:'Pour les organisateurs', pressKit:'Dossier de presse', tracklist:'Liste des titres', back:"Retour à l'accueil", soon:'Construit à la prochaine étape', madeWith:'Maquette',
        video:"Qu'est-ce que The Cosmic Boat ?", soonBio:'Biographie à venir', tbc:'Lieu à confirmer', lineup:'Musiciens', photosSoon:'Plus de photos bientôt.',
        storySoon:"L'histoire de cette escale arrive bientôt.", close:'Fermer', follow:'Suivez-nous sur Instagram', bookUs:'Nous réserver', watch:'Voir la vidéo',
        fName:'Votre nom', fEmail:'E-mail', fType:"Type d'événement", fDate:'Date', fPlace:'Où', fMsg:'Dites-nous en plus', send:'Envoyer',
        okMsg:"Merci. Votre message part chez Sandy et nous répondrons bientôt.", or:'Ou écrivez-nous directement',
        types:['Festival','Fête privée ou mariage','Salle ou concert','Résidence ou atelier','Autre chose'], stop:'escale', of:'sur', ticket:'Prenez votre billet', more:'En savoir plus', planets:['Chant','Danse','Ateliers','Art','Jeu'], lastPh:'Photo du dernier voyage', whereLbl:'Où', whenLbl:'Quand' }
};
const u = k => UI[lang][k] ?? UI.en[k];
const t = k => { const x = D.text[k]; if (!x) return ''; return (lang !== 'en' && x[lang]) ? x[lang] : x.en; };
const pick = (o, k) => (lang !== 'en' && o[k + '_' + lang]) ? o[k + '_' + lang] : (o[k + '_en'] || '');
const paras = s => String(s || '').split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
const roleFmt = s => esc(String(s || '').split('|').map(x => x.trim()).filter(Boolean).join(' · '));
const img = (p, alt = '') => `<img src="img/${p}.webp" alt="${esc(alt)}" loading="lazy" decoding="async">`;
const CH = {
  home:       { en:['Home','About us','The Collective','Our Music','Upcoming Gigs','Book us','Gallery','Videos'], es:['Inicio','Sobre nosotros','El Colectivo','Nuestra música','Próximos conciertos','Contrátanos','Galería','Vídeos'], fr:['Accueil','À propos','Le Collectif','Notre musique','Concerts à venir','Nous réserver','Galerie','Vidéos'] },
  collective: { en:['The Collective','Who we are','The crew','Book us'], es:['El Colectivo','Quiénes somos','La tripulación','Contrátanos'], fr:['Le Collectif','Qui nous sommes',"L'équipage",'Nous réserver'] },
  music:      { en:['Our Music','Releases','Videos','Book us'], es:['Música','Lanzamientos','Vídeos','Contrátanos'], fr:['Musique','Sorties','Vidéos','Nous réserver'] },
  gigs:       { en:['Gigs','Upcoming gigs','Past gigs','Book us'], es:['Conciertos','Próximos conciertos','Conciertos pasados','Contrátanos'], fr:['Concerts','Concerts à venir','Concerts passés','Nous réserver'] },
  gallery:    { en:['Gallery','Favourites','Photo sets','Book us'], es:['Galería','Favoritas','Álbumes de fotos','Contrátanos'], fr:['Galerie','Favorites','Albums photo','Nous réserver'] },
  contact:    { en:['Contact','Get in touch','Say hello','Book us'], es:['Contacto','Ponte en contacto','Saluda','Contrátanos'], fr:['Contact','Prenez contact','Dites bonjour','Nous réserver'] },
  press:      { en:['Press kit','Bio','Photos','Contact'], es:['Dosier de prensa','Biografía','Fotos','Contacto'], fr:['Dossier de presse','Biographie','Photos','Contact'] },
  dance:      { en:['The Cosmic Dance','About the day','What to expect','The last voyage','Location'], es:['The Cosmic Dance','Sobre el día','Qué esperar','El último viaje','Ubicación'], fr:['The Cosmic Dance','À propos du jour','À quoi s’attendre','Le dernier voyage','Lieu'] }
};
const ch = (v, i) => (CH[v][lang] || CH[v].en)[i];
const PAGES = ['home','collective','music','gigs','gallery','dance','contact','press','privacy','legal'];
const NAV = [['collective'], ['music'], ['gigs', ['gigs', 'dance']], ['gallery'], ['contact']];
const STUB = {};
const WAVES = '<div class="waves" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
const SILH = '<svg viewBox="0 0 60 60" fill="none" aria-hidden="true"><circle cx="30" cy="22" r="10" fill="#E3B75B" fill-opacity=".55"/><path d="M8 56c2-14 12-20 22-20s20 6 22 20Z" fill="#E3B75B" fill-opacity=".4"/></svg>';
const BOAT_IN = '<path d="M45.5 19V43" stroke="#A87A22" stroke-width="1.3"/><path d="M46.5 21C52 25 53 34 48.5 41.5L46.5 41Z" fill="#DDBF76" stroke="#B8862B" stroke-width=".6"/><path d="M32 7V46" stroke="#B8862B" stroke-width="1.7"/><path d="M33 15.5C42.5 19 45.5 31 38 43.5L33 43Z" fill="#EDD38F" stroke="#B8862B" stroke-width=".7"/><path d="M33.5 26C38 27 41 30 41.6 34" stroke="#D2A24A" stroke-width=".6"/><path d="M31 12.5C16 16 10.5 31 17.5 43.5L19.6 41.8L22 43.6L24.6 42L27 43.7L29 42.2L31 43.6Z" fill="#F7E6B4" stroke="#B8862B" stroke-width=".8"/><path d="M30.5 21C22 21 16 25 13.6 30.4M30.5 30C22.5 30 17 34 15 39" stroke="#D2A24A" stroke-width=".6"/><g transform="translate(21.2 31.8) scale(.62)" stroke="#C9533C" stroke-width="1.5" fill="none"><path d="M0 -9Q1.6 -3.4 8.6 -2.8Q3.7 1 5.3 7.4Q0 4 -5.3 7.4Q-3.7 1 -8.6 -2.8Q-1.6 -3.4 0 -9Z"/><path d="M-.3 -.2C1 -1.2 2.3 .1 1.6 1.3C.8 2.7 -1.8 2.4 -2.1 .3C-2.4 -2 .4 -3.1 2.2 -1.9" stroke-width="1.15"/><g fill="#C9533C" stroke="none"><circle cx="0" cy="-9.6" r="1.1"/><circle cx="9.2" cy="-3" r="1.1"/><circle cx="-9.2" cy="-3" r="1.1"/><circle cx="5.7" cy="8" r="1.1"/><circle cx="-5.7" cy="8" r="1.1"/></g></g><path d="M32 7L43.2 8.9L39.6 11L43.2 13.2L32 12.6Z" fill="#E3B75B" stroke="#B8862B" stroke-width=".5"/><path d="M8 43L1.6 33.6" stroke="#B8862B" stroke-width="1.6"/><path d="M7 43C9 54 20 58.5 33 58.5C47 58.5 56 53 59.2 40.5C51 46 39 47.6 29 47.6C20 47.6 12 46 7 43Z" fill="#D9A441" stroke="#7A5314" stroke-width=".9"/><path d="M59.2 40.5L61 35.5L56.5 37.5L57.5 42" fill="#A87A22" stroke="#7A5314" stroke-width=".7"/><path d="M10.5 50.5C21 54 40 54 55 47.5M15 55C25 57.4 40 56.8 50 52.4" stroke="#7A5314" stroke-width=".5" opacity=".55"/><circle cx="22" cy="51.2" r="2.3" fill="#FFF3CC" stroke="#7A5314" stroke-width=".7"/><circle cx="31" cy="52.7" r="2.3" fill="#FFF3CC" stroke="#7A5314" stroke-width=".7"/><circle cx="40.5" cy="51.6" r="2.3" fill="#FFF3CC" stroke="#7A5314" stroke-width=".7"/><path d="M11.5 48.6c1.6-2.4 4.6-1.4 3.6.8-.9 1.8-3.1.9-2.5-.5" fill="none" stroke="#FFF0C0" stroke-width="1.2"/><path d="M2.5 58.8C6 54.4 11 56.6 16 57.6S29 61.6 36 58.6S50 54 56 57S61 58 61.6 58.8C60.5 62.6 50 63.6 32 63.6S4 62.6 2.5 58.8Z" fill="#D9A84A"/><path d="M2.5 58.8C6 54.4 11 56.6 16 57.6S29 61.6 36 58.6S50 54 56 57S61 58 61.6 58.8" fill="none" stroke="#FFF3CF" stroke-width="1.3"/><path d="M6 61c3-2 6 0 9-1.5M40 61c3-2 6 0 9-1.5" stroke="#F3D58A" stroke-width=".8" fill="none"/><path class="sp" d="M32 1.2l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9Z" fill="#fff" stroke="none"/><circle class="sp s2" cx="8" cy="20" r="1.1" fill="#F3D58A" stroke="none"/><circle class="sp s4" cx="55" cy="14" r="1" fill="#F3D58A" stroke="none"/>';
const BOAT = `<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round">${BOAT_IN}</svg>`;
/* round emblem (navy night circle behind the boat), used as the logo mark */
const MARK = `<svg viewBox="-4 -2 72 68" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="33" r="29" fill="#1E1B58" stroke="#E3B75B" stroke-width="1.1"/><path d="M8 24l5-4 6 2M47 16l5 5 5-2" stroke="#9DB5FF" stroke-width=".5" opacity=".7"/><circle cx="8" cy="24" r=".9" fill="#fff"/><circle cx="13" cy="20" r=".9" fill="#fff"/><circle cx="52" cy="21" r="1" fill="#fff"/><circle cx="57" cy="19" r=".8" fill="#fff"/><circle cx="6" cy="40" r="2.2" fill="#F3D58A" opacity=".35"/><circle cx="58" cy="36" r="2.6" fill="none" stroke="#F3D58A" stroke-width=".8"/><ellipse cx="58" cy="36" rx="4.6" ry="1.1" stroke="#F3D58A" stroke-width=".7"/>${BOAT_IN}</svg>`;
const ytId = s => { const m = String(s || '').match(/(?:v=|youtu\.be\/)([\w-]{11})/); return m ? m[1] : ''; };
const LB = {};

function vfacade(id, title, i = 0, date = '') {
  const h = [255, 265, 285, 215, 330, 240][i % 6];
  return `<button class="vcard" data-vid="${id}" data-title="${esc(title)}" aria-label="${esc(u('watch'))}: ${esc(title)}"><span class="vth" style="background:radial-gradient(circle at ${25 + (i * 17) % 50}% 30%,hsl(${h} 55% 30%),#0A0E2A)"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()"><span class="pl"></span></span><span class="vtitle">${esc(title)}</span>${date ? `<span class="vdate">${esc(date)}</span>` : ''}</button>`;
}
function openVid(id, title) {
  const m = $('#vm'); vmFocus = document.activeElement;
  $('.vbox', m).innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="${esc(title || 'Video')}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  $('.vlink', m).href = `https://www.youtube.com/watch?v=${id}`;
  m.classList.add('open'); document.documentElement.style.overflow = 'hidden'; $('.xbtn', m).focus();
}
function closeVid() {
  const m = $('#vm'); if (!m.classList.contains('open')) return;
  m.classList.remove('open'); $('.vbox', m).innerHTML = '';
  if (!$('#gm').classList.contains('open') && !lbState) document.documentElement.style.overflow = '';
  if (vmFocus && vmFocus.focus) vmFocus.focus();
}

/* ---------- shared blocks ---------- */
function hero(imgName, title, tag, sub, chapter, extra = '', pos = 'center 35%') {
  if (D.heroes && D.heroes[view]) imgName = D.heroes[view];
  return `<header class="hero ${sub ? 'sub' : ''}" data-chapter="${esc(chapter)}">
    <div class="pw" data-par=".12"><div class="bg" style="background-image:url('img/photos/${imgName}.webp');background-position:${pos}"></div></div>
    <div class="wrap in"><h1 class="rv">${esc(title)}</h1>${tag ? `<p class="tag rv d1">${esc(tag)}</p>` : ''}${extra}</div>
    ${sub ? '' : '<span class="cue" aria-hidden="true"></span>'}${WAVES}</header>`;
}
function booking(chapter) {
  const email = D.settings.booking_email;
  return `<section class="book" data-chapter="${esc(chapter)}">
    <div class="bg" data-par=".08" style="background-image:url('img/photos/gigs-hero.webp')"></div>
    <div class="wrap in"><div class="rv">
      <h2>${esc(t('home-book-heading'))}</h2><p>${esc(t('home-book-text'))}</p>
      <a class="btn" href="/contact#book">${esc(t('home-book-button'))} →</a>
      ${email ? `<span class="email">${esc(email)}</span>` : ''}
      <p class="sub"><a class="link" href="/gigs">${esc(u('gigsLink'))} →</a></p>
    </div></div>${WAVES}</section>`;
}

/* ---------- home ---------- */
const coverUrl = m => m.cover ? `img/music/${m.cover}.webp` : (m.cover_url || '');
const coverImg = (m, alt = '') => { const c = coverUrl(m); return c ? `<img src="${esc(c)}" alt="${esc(alt)}" loading="lazy" decoding="async"${m.cover ? '' : ' referrerpolicy="no-referrer"'}>` : ''; };
const relLinks = m => {
  const all = [['spotify', 'Spotify'], ['youtube', 'YouTube'], ['bandcamp', 'Bandcamp']].filter(([k]) => m[k]).map(([k, n]) => ({ key: k, label: n, url: m[k] }))
    .concat((m.links || []).filter(l => l.url).map((l, i) => ({ key: 'x' + i, label: l.label || 'Listen', url: l.url })));
  const i = all.findIndex(l => l.key === m.main); if (i > 0) all.unshift(all.splice(i, 1)[0]);
  return all;
};
const mainLink = m => (relLinks(m)[0] || {}).url || (D.settings && D.settings.spotify) || '';
function featuredMusic() {
  return D.music.filter(m => coverUrl(m)).slice(0, 3).map((m, i) => {
    const link = mainLink(m), ext = link ? ' target="_blank" rel="noopener"' : '';
    return `<a class="card rv d${i}" href="${esc(link || '/music')}"${ext}><div class="cv">${coverImg(m, m.title)}</div>
      <div><p class="meta">${esc(m.year)} · ${esc(pick(m, 'format'))}</p><h3>${esc(m.title)}</h3><p>${esc(pick(m, 'description'))}</p></div></a>`;
  }).join('');
}
const HOME_DEFAULT = ['welcome', 'collective', 'music', 'voyages', 'gallery', 'videos'].map((type, i) => ({ type, show: i < 4 }));
const HOME_KEYS = { welcome: ['home-welcome-heading', 'home-welcome-text', ''], collective: ['home-collective-heading', 'home-collective-text', 'home-collective-button'], music: ['home-music-heading', 'home-music-text', 'home-music-button'], voyages: ['home-voyages-heading', '', ''], gallery: ['home-gallery-heading', 'home-gallery-text', 'home-gallery-button'], videos: ['home-videos-heading', 'home-videos-text', 'home-videos-button'] };
const HOME_EB = { welcome: 1, collective: 2, music: 3, voyages: 4, gallery: 6, videos: 7 };
const stx = (sec, f, type) => { const k = (HOME_KEYS[type] || [])[['heading', 'text', 'button'].indexOf(f)]; return sec['' + f + '_' + lang] ?? sec[f + '_en'] ?? (k ? t(k) : ''); };
function homeSections() {
  const saved = (D.home && D.home.sections) || [], out = [...saved];
  HOME_DEFAULT.forEach(d => { if (!out.some(x => x.type === d.type)) out.push(d); });
  return out.filter(x => HOME_KEYS[x.type]);
}
function homeBlock(sec) {
  const ty = sec.type, eb = esc(ch('home', HOME_EB[ty])), h = esc(stx(sec, 'heading', ty)), tx = stx(sec, 'text', ty), bt = stx(sec, 'button', ty);
  if (ty === 'welcome') return `<section class="welcome" data-chapter="${eb}"><div class="wrap split">
    <div class="rv"><p class="eyebrow">${eb}</p><h2>${h}</h2>${paras(tx)}</div>
    <a class="video rv d1" data-vid="YdJVIOx8LCI" data-title="What is The Cosmic Boat?" href="https://www.youtube.com/watch?v=YdJVIOx8LCI" target="_blank" rel="noopener" aria-label="${esc(u('video'))}">
      ${img('photos/collective-hero', '')}<span class="play"></span><span class="cap">${esc(u('video'))}</span></a>
  </div></section>`;
  if (ty === 'collective') return `<section class="band" data-chapter="${eb}"><div class="wrap">
    <div class="photo rv"><img src="img/photos/collective-group.webp" alt="${esc(u('groupAlt'))}" loading="lazy" decoding="async"></div>
    <div class="txt rv"><p class="eyebrow">${eb}</p><h2>${h}</h2>
      <p class="lead">${esc(tx)}</p><a class="btn" href="/collective">${esc(bt)} →</a></div>
  </div></section>`;
  if (ty === 'music') return `<section class="music" data-chapter="${eb}"><div class="wrap">
    <div class="rv"><p class="eyebrow">${eb}</p><h2>${h}</h2><p class="lead" style="margin-top:14px">${esc(tx)}</p></div>
    <div class="cards">${featuredMusic()}</div>
    <div class="center rv"><a class="btn ghost" href="/music">${esc(bt)} →</a></div>
  </div></section>`;
  if (ty === 'voyages') return danceTeaser(sec);
  if (ty === 'gallery') {
    const best = galleryGroups().map(g => ({ g, r: g.rs.find(r => r.top_pick === 'yes') || g.rs[0] })).filter(x => x.r).slice(0, 4);
    if (!best.length) return '';
    LB.hbest = best.map(x => ({ src: `img/photos/${x.r.photo}.webp`, cap: [x.g.place, x.g.year].filter(Boolean).join(' · ') }));
    return `<section class="gsum" data-chapter="${eb}"><div class="wrap">
    <div class="rv"><p class="eyebrow">${eb}</p><h2>${h}</h2>${tx ? `<p class="lead" style="margin-top:14px">${esc(tx)}</p>` : ''}</div>
    <div class="gstrip">${best.map((x, i) => phBtn('hbest', i, x.r.photo, LB.hbest[i].cap, 'rv d' + (i % 3), liveAlt(x.g.place, x.g.year, x.r))).join('')}</div>
    <div class="center rv"><a class="btn ghost" href="/gallery">${esc(bt)} →</a></div></div></section>`;
  }
  if (ty === 'videos') {
    const vids = D.videos.filter(v => ytId(v.youtube_url) && v.type !== 'interview').slice(0, 3);
    if (!vids.length) return '';
    return `<section class="vsum" data-chapter="${eb}"><div class="wrap">
    <div class="rv"><p class="eyebrow">${eb}</p><h2>${h}</h2>${tx ? `<p class="lead" style="margin-top:14px">${esc(tx)}</p>` : ''}</div>
    <div class="vgrid">${vids.map((v, i) => `<div class="rv d${i % 3}">${vfacade(ytId(v.youtube_url), v.title, i, v.date || '')}</div>`).join('')}</div>
    <div class="center rv"><a class="btn ghost" href="/music">${esc(bt)} →</a></div></div></section>`;
  }
  return '';
}
function viewHome() {
  return `${hero('home-hero', t('home-title'), t('home-tag'), false, ch('home', 0))}
  ${homeSections().filter(x => x.show !== false).map(homeBlock).join('')}
  ${booking(ch('home', 5))}`;
}

/* ---------- collective ---------- */
function memberCard(m) {
  const bio = pick(m, 'bio'), hasPhoto = m.photo && m.photo !== 'BAD';
  const ig = m.instagram ? `<a class="link ig" href="https://instagram.com/${encodeURIComponent(m.instagram)}" target="_blank" rel="noopener">@${esc(m.instagram)}</a>` : '';
  const web = m.website ? `<a class="link ig" href="${esc(m.website)}" target="_blank" rel="noopener">${esc(m.website.replace(/^https?:\/\//, ''))}</a>` : '';
  return `<article class="member rv"><span class="star" aria-hidden="true"></span>
    <div class="ph ${hasPhoto ? '' : 'empty'}">${hasPhoto ? img('members/' + m.photo, m.name) : SILH}</div>
    <h3>${esc(m.name)}</h3>${(m.role_en || m.role_es) ? `<p class="role">${roleFmt(pick(m, 'role'))}</p>` : ''}
    ${bio ? `<p class="bio">${esc(bio)}</p>` : `<p class="bio" style="opacity:.55">${esc(u('soonBio'))}</p>`}
    <p style="margin:0;display:flex;gap:16px;flex-wrap:wrap">${ig}${web}</p></article>`;
}
function viewCollective() {
  const ms = D.members.filter(m => m.name && m.name !== '???' && String(m.active || '').toLowerCase() !== 'no')
    .map((m, i) => ({ m, i })).sort((a, b) => ((a.m.order ?? 999) - (b.m.order ?? 999)) || (a.i - b.i)).map(x => x.m);
  return `${hero('collective-hero', t('collective-title'), '', true, ch('collective', 0), '', 'center top')}
  <section class="intro" data-chapter="${esc(ch('collective', 1))}"><div class="wrap"><div class="rv"><p class="eyebrow">${esc(ch('collective', 1))}</p>
    <p class="lead">${esc(t('collective-intro-text'))}</p></div></div></section>
  <section class="crew" data-chapter="${esc(ch('collective', 2))}"><div class="wrap">
    <div class="grid" id="grid"><svg id="constel" aria-hidden="true"><path class="base"/><path class="draw"/></svg>${ms.map(memberCard).join('')}</div>
  </div></section>
  ${booking(ch('collective', 3))}`;
}

/* ---------- music ---------- */
const ART = [['#2A2475','#0A0E2A','#E3B75B'], ['#5B2A6E','#150A2A','#E8836B'], ['#0F4C6B','#071428','#9FB4FF'], ['#6E3A1A','#1A0B10','#F3D58A']];
function artCover(m, i) {
  const a = ART[i % ART.length];
  return `<div class="art" style="background:radial-gradient(circle at ${30 + (i * 19) % 40}% 28%,${a[0]},${a[1]} 72%)">
    <i style="width:38%;aspect-ratio:1;left:${8 + (i * 13) % 30}%;top:10%;background:radial-gradient(circle at 35% 30%,${a[2]},transparent 70%);opacity:.55"></i>
    <i style="width:16%;aspect-ratio:1;right:12%;bottom:14%;background:radial-gradient(circle at 35% 30%,#F3EBDD,transparent 70%);opacity:.5"></i>
    <b>${esc(m.title)}</b></div>`;
}
function viewMusic() {
  const rel = [...D.music].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const vids = D.videos.filter(v => ytId(v.youtube_url) && v.type !== 'interview');
  const ps = String(t('music-intro-text')).split(/\n+/).filter(Boolean);
  return `${hero('music-hero', t('music-title'), '', true, ch('music', 0))}
  <section class="intro" data-chapter="${esc(ch('music', 1))}"><div class="wrap">
    <div class="rv"><p class="eyebrow">${esc(ch('music', 1))}</p><p class="lead">${esc(ps[0] || '')}</p>${ps[1] ? `<p class="muted">${esc(ps.slice(1).join(' '))}</p>` : ''}${D.settings.spotify ? `<p style="margin-top:22px"><a class="btn" href="${esc(D.settings.spotify)}" target="_blank" rel="noopener">${esc(u('spotifyBtn'))} →</a></p>` : ''}</div>
    ${['single', 'album', 'other'].map(ty => { const grp = rel.filter(m => (m.type || 'album') === ty); return grp.length ? `<div class="rgrp"><p class="eyebrow rv">${esc(u('type_' + ty))}</p><div class="rgrid">${grp.map((m, i) => {
      const own = vids.find(v => v.title.toLowerCase() === String(m.title).trim().toLowerCase());
      const chips = relLinks(m).map((l, j) => `<a class="chip${j === 0 && relLinks(m).length > 1 ? ' main' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')
        + (own && !m.youtube ? `<a class="chip" data-vid="${ytId(own.youtube_url)}" data-title="${esc(own.title)}" href="${esc(own.youtube_url)}" target="_blank" rel="noopener">${esc(u('watch'))}</a>` : '');
      return `<article class="rel"><div class="cvw rv">${coverUrl(m) ? coverImg(m, m.title) : artCover(m, i)}</div>
        <div class="rv d1"><p class="meta">${esc(m.year)} · ${esc(pick(m, 'format'))}</p><h3>${esc(m.title)}</h3><p class="d">${esc(pick(m, 'description'))}</p>${chips ? `<div class="chips">${chips}</div>` : ''}${(m.tracks || []).length ? `<details class="tl"><summary>${esc(u('tracklist'))} · ${m.tracks.length}</summary><ol>${m.tracks.map(x => `<li><span>${esc(x.title)}</span><i>${esc(x.duration || '')}</i></li>`).join('')}</ol></details>` : ''}</div></article>`;
    }).join('')}</div></div>` : ''; }).join('')}
  </div></section>
  <section data-chapter="${esc(ch('music', 2))}" style="padding-top:20px"><div class="wrap">
    <div class="rv"><p class="eyebrow">${esc(ch('music', 2))}</p><h2>${esc(t('music-videos-heading'))}</h2><p class="muted" style="margin-top:12px">${esc(t('music-videos-text'))}</p></div>
    <div class="vgrid">${vids.map((v, i) => `<div class="rv d${i % 3}">${vfacade(ytId(v.youtube_url), v.title, i, v.date || '')}</div>`).join('')}</div>
  </div></section>
  ${booking(ch('music', 3))}`;
}

/* ---------- gallery ---------- */
function galleryGroups() {
  const rows = [...D.gallery].sort((a, b) => a.order - b.order), map = new Map();
  rows.forEach(r => { if (!map.has(r.group)) map.set(r.group, []); map.get(r.group).push(r); });
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([g, rs]) => { const gig = D.gigs.find(x => x.gallery === g), gs = (D.gallery_sets || {})[g] || {}; return { g, rs, place: gig ? (gig.gallery_caption || [gig.title, gig.place].filter(Boolean).join(', ')) : (gs.title || ''), year: gig ? gig.year : (gs.year || '') }; });
}
const liveAlt = (place, year, r) => (r && r.alt) || (place ? u('liveAt').replace('{x}', [place, year].filter(Boolean).join(', ')) : u('livePh'));
const phBtn = (set, i, f, cap, x = '', alt) => `<button class="ph-btn ${x}" data-set="${esc(set)}" data-i="${i}" aria-label="${esc(alt || cap || 'Photo')}">${img('photos/t/' + f, alt || cap)}</button>`;
function viewGallery() {
  const groups = galleryGroups();
  let best = groups.flatMap(g => g.rs.filter(r => r.top_pick === 'yes').map(r => ({ r, g })));
  if (!best.length) best = groups.map(g => ({ r: g.rs[0], g })).filter(x => x.r);
  const cap = g => [g.place, g.year].filter(Boolean).join(' · ');
  LB.best = best.map(x => ({ src: `img/photos/${x.r.photo}.webp`, cap: cap(x.g) }));
  const places = groups.map(g => {
    const set = 'g' + g.g, title = g.place || '';
    const rs = [...g.rs].sort((a, b) => (b.top_pick === 'yes') - (a.top_pick === 'yes'));
    LB[set] = rs.map(r => ({ src: `img/photos/${r.photo}.webp`, cap: title }));
    const many = rs.length > 3, head = title || g.year ? `<div class="head"><h3>${esc(title)}</h3><span class="yr">${esc(g.year || '')}</span></div>` : '';
    return `<div class="place rv">${head}
      <div class="strip-wrap">${many ? `<button class="sarr l" type="button" data-scroll="-1" aria-label="${esc(u('prev'))}">‹</button><button class="sarr r" type="button" data-scroll="1" aria-label="${esc(u('next'))}">›</button>` : ''}
      <div class="strip ${rs.length < 3 ? 'few' : ''}">${rs.map((r, i) => phBtn(set, i, r.photo, title, '', liveAlt(title, g.year, r))).join('')}</div></div></div>`;
  }).join('');
  return `${hero('gallery-hero', t('gallery-title'), '', true, ch('gallery', 0))}
  <section class="intro" data-chapter="${esc(ch('gallery', 1))}"><div class="wrap"><div class="rv"><p class="eyebrow">${esc(ch('gallery', 1))}</p>
    <p class="lead">${esc(t('gallery-intro-text'))}</p></div>
    <div class="best ${best.length > 5 ? 'many' : ''}">${best.map((x, i) => phBtn('best', i, x.r.photo, LB.best[i].cap, 'rv', liveAlt(x.g.place, x.g.year, x.r))).join('')}</div></div></section>
  <section data-chapter="${esc(ch('gallery', 2))}" style="padding-top:30px"><div class="wrap">
    <div class="rv"><p class="eyebrow">${esc(ch('gallery', 2))}</p><h2>${esc(t('gallery-places-heading'))}</h2></div>${places}</div></section>
  ${booking(ch('gallery', 3))}`;
}

/* ---------- gigs + voyage ---------- */
const PAL = [['#F3D58A','#8A5A1A'], ['#F0A08A','#6F2A2A'], ['#8FA0FF','#262C78'], ['#7FD6CC','#12495A'], ['#E59BBA','#4A1A3A'], ['#CBB8FF','#3A2A6A'], ['#F6C57A','#7A3A1A']];
const SIZE = [.85, 1, .8, 1.1, .9, 1.05, .78, .95];
let voy = null;
function gigPhotos(g) { return g.gallery ? galleryGroups().find(x => x.g === g.gallery) : null; }
function upcomingHtml() {
  return upcomingItems().map((c, i) => `<article class="upc rv">${c.img ? `<a href="${esc(c.href)}" class="uimg"><img src="${esc(c.img)}" alt="${esc(c.title)}" loading="lazy" style="object-position:${c.pos}"></a>` : ''}<div class="ut"><p class="eyebrow">${esc(c.date)}</p><h3>${esc(c.title)}</h3><p class="where">${esc(c.where)}</p><p>${esc(c.long || c.desc || '')}</p><div class="chips">${c.href === '/dance' ? `<a class="btn" href="/dance">${esc(u('more'))} →</a>${c.ticket ? `<a class="btn ghost" href="${esc(c.ticket)}" target="_blank" rel="noopener">${esc(u('ticket'))}</a>` : ''}` : ''}${calBtn(c, i)}</div></div></article>`).join('');
}
const onTimeline = g => g.timeline === 'show' || (g.timeline !== 'hide' && !!pick(g, 'description') && !!gigPhotos(g));
function viewGigs() {
  const past = [...D.gigs].filter(g => g.status !== 'upcoming' && onTimeline(g)).sort((a, b) => a.sort - b.sort);
  voy = { past };
  const stops = past.map((g, i) => {
    const pal = PAL[i % PAL.length], ph = gigPhotos(g), a = ph && (ph.rs.find(r => r.top_pick === 'yes') || ph.rs[0]);
    const orb = a ? img('photos/' + a.photo, g.title) : '';
    const bg = a ? '' : `background:radial-gradient(circle at 35% 30%,${pal[0]},${pal[1]} 75%),repeating-linear-gradient(${20 + i * 11}deg,rgba(255,255,255,.07) 0 6px,transparent 6px 18px);background-blend-mode:overlay`;
    return `<div class="stop" data-i="${i}"><button class="planet" data-gig="${g.id}" style="--ps:calc(min(21vh,190px) * ${SIZE[i % SIZE.length]})" aria-label="${esc(g.title + ' ' + g.year)}">
      <span class="orb" style="${bg}">${orb}</span>${i % 3 === 1 ? '<span class="ring"></span>' : ''}</button>
      <h3>${esc(g.title)}</h3><p class="m">${esc([g.venue, g.year].filter(Boolean).join(' · '))}</p>${pick(g, 'description') ? `<p class="t">${esc(pick(g, 'description'))}</p>` : ''}</div>`;
  }).join('');
  return `${hero('gigs-hero', t('gigs-title'), '', true, ch('gigs', 0))}
  <section class="intro" data-chapter="${esc(ch('gigs', 1))}"><div class="wrap"><div class="rv"><p class="eyebrow">${esc(ch('gigs', 1))}</p>
    <p class="lead" style="margin-bottom:30px">${esc(t('gigs-intro-text'))}</p></div>${upcomingHtml()}<p class="subcal rv"><a class="link" href="webcal://${location.host}/calendar.ics">${esc(u('subCal'))} →</a></p></div></section>
  <section class="voyage ${reduce ? 'native' : ''}" id="voyage" data-chapter="${esc(ch('gigs', 2))}"><div class="sticky">
    <div class="layer f"></div><div class="layer m"></div>
    <div class="hud"><p class="eyebrow">${esc(ch('gigs', 2))}</p><h2>${esc(t('gigs-past-heading'))}</h2><p class="hint">${esc(t('gigs-past-hint'))}</p></div>
    <div class="track"><svg class="trail" aria-hidden="true"><path class="base"/><path class="wk"/></svg>${stops}<div class="boat2">${BOAT}</div></div>
    <div class="count" aria-live="polite"></div>
    <button class="btn ghost skipbook" type="button" data-skip=".book">${esc(u('skipBook'))} ↓</button></div></section>
  ${booking(ch('gigs', 3))}`;
}
function layoutVoyage() {
  const sec = $('#voyage'); if (!sec || !voy) return;
  const vw = innerWidth, vh = innerHeight, N = voy.past.length;
  const gap = clamp(vw * .3, 300, 440), x0 = Math.max(vw * .32, 150), trackW = x0 + (N - 1) * gap + vw * .62, travel = Math.max(1, trackW - vw);
  const track = $('.track', sec), stops = $$('.stop', sec);
  track.style.width = trackW + 'px';
  voy.stopX = stops.map((s, i) => { const x = x0 + i * gap; s.style.left = (x - s.offsetWidth / 2) + 'px'; s.style.top = (i % 2 ? 9 : 55) + 'vh'; return x; });
  const amp = vh * .025, yAt = x => vh * .5 + amp * Math.sin(x / 160);
  let d = ''; for (let x = 0; x <= trackW; x += 14) d += (x ? 'L' : 'M') + x + ' ' + yAt(x).toFixed(1) + ' ';
  const svg = $('.trail', sec); svg.setAttribute('viewBox', `0 0 ${trackW} ${vh}`); svg.style.width = trackW + 'px';
  const base = $('.base', svg), wk = $('.wk', svg); base.setAttribute('d', d); wk.setAttribute('d', d);
  const len = wk.getTotalLength(); wk.style.strokeDasharray = len;
  if (!reduce) sec.style.height = (travel + vh) + 'px';
  Object.assign(voy, { sec, vw, vh, N, trackW, travel, yAt, len, wk, track, stops, top: sec.getBoundingClientRect().top + scrollY, boat: $('.boat2', sec), lf: $('.layer.f', sec), lm: $('.layer.m', sec), hud: $('.hud', sec), count: $('.count', sec), last: -1 });
}
function updateVoyage() {
  if (!voy || !voy.sec || reduce) return;
  const p = clamp((scrollY - voy.top) / voy.travel, 0, 1);
  const bx = voy.vw * .08 + p * (voy.trackW - voy.vw * .26), by = voy.yAt(bx), by2 = voy.yAt(bx + 20);
  const tx = clamp(bx - voy.vw * .3, 0, voy.travel);
  voy.track.style.transform = `translate3d(${-tx}px,0,0)`;
  voy.lf.style.transform = `translate3d(${-tx * .25}px,0,0)`; voy.lm.style.transform = `translate3d(${-tx * .5}px,0,0)`;
  voy.boat.style.transform = `translate3d(${bx}px,${by}px,0) rotate(${Math.atan2(by2 - by, 20) * 40}deg)`;
  voy.wk.style.strokeDashoffset = voy.len * (1 - bx / voy.trackW);
  voy.hud.style.opacity = clamp(1 - p * 14, 0, 1);
  let n = -1; voy.stopX.forEach((x, i) => { const v = bx > x - 30; voy.stops[i].classList.toggle('visited', v); if (v) n = i; });
  if (n !== voy.last) { voy.last = n; voy.count.textContent = n < 0 ? '' : `${n + 1} ${u('of')} ${voy.N} · ${voy.past[n].title}`; }
}

/* ---------- book ---------- */
function viewPress() {
  const S = D.settings, facts = (S['promo_facts_' + lang] ?? S.promo_facts_en ?? '').split(/\n+/).filter(Boolean), bio = S['promo_bio_' + lang] || S.promo_bio_en || t('home-tag');
  const groups = galleryGroups(), best = groups.flatMap(g => g.rs.filter(r => r.top_pick === 'yes').map(r => ({ r, g }))).slice(0, 12);
  const btn = (h, l, cls = 'ghost') => `<a class="btn ${cls}" href="${esc(h)}" target="_blank" rel="noopener">${esc(l)} →</a>`;
  const kit = [S.press_kit_url && btn(S.press_kit_url, u('pFull'), ''), S.press_logo_url && btn(S.press_logo_url, u('pLogo')), S.spotify && btn(S.spotify, 'Spotify'), S.instagram && btn('https://instagram.com/' + encodeURIComponent(S.instagram), 'Instagram')].filter(Boolean).join('');
  const photos = best.length ? `<section class="intro" data-chapter="${esc(ch('press', 2))}"><div class="wrap"><div class="rv"><p class="eyebrow">${esc(u('pPhotos'))}</p><p class="muted">${esc(u('pPhotosN'))}</p></div>
    <div class="pgrid">${best.map((x, i) => `<a class="pdl rv" href="img/photos/${esc(x.r.photo)}.webp" download="the-cosmic-boat-${i + 1}.webp">${img('photos/t/' + x.r.photo, liveAlt(x.g.place, x.g.year, x.r))}<span>↓</span></a>`).join('')}</div></div></section>` : '';
  return `${hero('gallery-hero', u('press'), '', true, ch('press', 0))}
  <section class="intro" data-chapter="${esc(ch('press', 1))}"><div class="wrap"><div class="rv"><p class="eyebrow">${esc(u('pBio'))}</p><p class="lead">${esc(bio)}</p>
    ${facts.length ? `<ul class="facts">${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}${kit ? `<div class="chips" style="margin-top:26px">${kit}</div>` : ''}</div></div></section>
  ${photos}
  <section class="intro" data-chapter="${esc(ch('press', 3))}"><div class="wrap"><div class="rv"><p class="eyebrow">${esc(u('pCon'))}</p>${S.booking_email ? `<p class="lead" style="margin:0 0 22px"><a class="link" href="mailto:${esc(S.booking_email)}">${esc(S.booking_email)}</a></p>` : ''}<a class="btn ghost" href="/contact">${esc(u('back2'))} →</a></div></div></section>`;
}
function promoBlock() {
  const S = D.settings, facts = (S['promo_facts_' + lang] ?? S.promo_facts_en ?? '').split(/\n+/).filter(Boolean), bio = S['promo_bio_' + lang] ?? S.promo_bio_en ?? '';
  
  return `<div class="promo rv"><h3>${esc(u('promo'))}</h3>${bio ? `<p>${esc(bio)}</p>` : ''}${facts.length ? `<ul>${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}${`<p><a class="btn ghost" href="/press">${esc(u('pressKit'))} →</a></p>`}</div>`;
}
const fld = (id, name, label, extra = '') => `<div><label for="${id}">${esc(label)}</label><input id="${id}" name="${name}" ${extra}></div>`;
function viewContact() {
  const email = D.settings.booking_email, ig = D.settings.instagram;
  return `${hero('gigs-hero', t('contact-title'), '', true, ch('contact', 0))}
  <section class="intro" data-chapter="${esc(ch('contact', 1))}"><div class="wrap">
    <div class="rv"><p class="eyebrow">${esc(ch('contact', 1))}</p><p class="lead" style="margin-bottom:34px">${esc(t('contact-intro-text'))}</p></div>
    <div class="bk"><form class="bf cf rv" id="hform" data-kind="hello" novalidate>
      ${fld('h1', 'name', u('fName'), 'autocomplete="name"')}${fld('h2', 'email', u('fEmail'), 'type="email" autocomplete="email"')}
      <div class="full"><label for="h3">${esc(u('fMsg'))}</label><textarea id="h3" name="msg"></textarea></div>
      <input name="botcheck" type="checkbox" tabindex="-1" autocomplete="off" style="display:none"><div class="full"><button class="btn" type="submit">${esc(u('send'))} →</button></div>
      <div class="full ok" role="status">${esc(u('okMsg'))}</div></form>
    <aside class="side rv d1">
      ${email ? `<div class="row"><small>${esc(u('or'))}</small><a class="link" href="mailto:${esc(email)}">${esc(email)}</a></div>` : ''}
      ${ig ? `<div class="row"><small>Instagram</small><a class="link" href="https://instagram.com/${encodeURIComponent(ig)}" target="_blank" rel="noopener">@${esc(ig)}</a></div>` : ''}
    </aside></div></div></section>
  <section class="intro" id="book" data-chapter="${esc(ch('contact', 3))}" style="padding-top:20px"><div class="wrap"><div class="boxed">
    <div class="rv"><p class="eyebrow">${esc(ch('contact', 3))}</p><h2 style="margin-bottom:14px">${esc(t('book-form-heading'))}</h2><p class="lead" style="margin-bottom:34px">${esc(t('book-intro-text'))}</p></div>
    ${promoBlock()}
    <div class="bk"><form class="bf cf rv" id="bform" data-kind="book" novalidate>
      ${fld('f1', 'name', u('fName'), 'autocomplete="name"')}${fld('f2', 'email', u('fEmail'), 'type="email" autocomplete="email"')}
      <div><label for="f3">${esc(u('fType'))}</label><select id="f3" name="type">${u('types').map(x => `<option>${esc(x)}</option>`).join('')}</select></div>
      ${fld('f4', 'date', u('fDate'), 'placeholder="2027"')}
      <div class="full"><label for="f5">${esc(u('fPlace'))}</label><input id="f5" name="where"></div>
      <div class="full"><label for="f6">${esc(u('fMsg'))}</label><textarea id="f6" name="msg"></textarea></div>
      <input name="botcheck" type="checkbox" tabindex="-1" autocomplete="off" style="display:none"><div class="full"><button class="btn" type="submit">${esc(u('send'))} →</button></div>
      <div class="full ok" role="status">${esc(u('okMsg'))}</div></form>
    <aside class="side rv d1"><h3>${esc(t('book-side-heading'))}</h3>
      <div class="chips">${['Spain','France','Morocco','Greece','Italy','Taiwan','Monaco'].map(c => `<span class="chip">${c}</span>`).join('')}</div>
    </aside></div></div></div></section>`;
}
const ticketUrl = () => D.settings.cosmic_dance_booking_url || D.dance.booking_link || '/dance';
const isDanceGig = g => /cosmic dance/i.test(g.title || '');
/* ---------- calendar (.ics) ---------- */
const SITE = 'https://www.thecosmicboat.com';
const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsFold = l => { const out = []; while (l.length > 72) { out.push(l.slice(0, 72)); l = ' ' + l.slice(72); } out.push(l); return out.join('\r\n'); };
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
function icsEvent(e) {
  const L = ['BEGIN:VEVENT', 'UID:' + e.uid + '@thecosmicboat.com', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, '')], d8 = x => x.replace(/-/g, '');
  const multi = e.end && e.end > e.start;
  if (e.time && !multi) {
    const [h, m] = e.time.split(':').map(Number), eh = h + 2, endDay = eh >= 24 ? addDays(e.start, 1) : e.start, p2 = n => String(n).padStart(2, '0');
    L.push('DTSTART:' + d8(e.start) + 'T' + p2(h) + p2(m) + '00', 'DTEND:' + d8(endDay) + 'T' + p2(eh % 24) + p2(m) + '00');
  } else L.push('DTSTART;VALUE=DATE:' + d8(e.start), 'DTEND;VALUE=DATE:' + d8(addDays(multi ? e.end : e.start, 1)));
  L.push('SUMMARY:' + icsEsc(e.title));
  if (e.where) L.push('LOCATION:' + icsEsc(e.where));
  const desc = [e.desc && e.desc.slice(0, 300), e.time && multi ? e.time : '', e.url].filter(Boolean).join('\n\n'); L.push('DESCRIPTION:' + icsEsc(desc), 'URL:' + e.url, 'END:VEVENT');
  return L.map(icsFold).join('\r\n');
}
const icsFile = evs => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Cosmic Boat//Website//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:The Cosmic Boat', ...evs.map(icsEvent), 'END:VCALENDAR'].join('\r\n') + '\r\n';
function downloadIcs(ev) {
  const url = URL.createObjectURL(new Blob([icsFile([ev])], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = (ev.uid || 'event') + '.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const calBtn = (c, k) => c.ev && c.ev.start ? `<button class="btn ghost" type="button" data-cal="${k}">+ ${esc(u('addCal'))}</button>` : '';
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cal]'); if (!b) return;
  const items = upcomingItems(), it = b.dataset.cal === 'dance' ? items.find(x => x.href === '/dance') : items[+b.dataset.cal];
  if (it && it.ev) downloadIcs(it.ev);
});
const upcomingItems = () => {
  const today = new Date().toISOString().slice(0, 10), dn = D.dance;
  const gs = D.gigs.filter(g => g.date && String(g.date) >= today && g.status === 'upcoming').sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const items = gs.map(g => {
    const dance = isDanceGig(g), desc = pick(g, 'description');
    return { date: pick(g, 'date_text') || g.date, title: g.title, where: [g.venue, g.place].filter(Boolean).join(', ') || (dance ? dn.location : ''),
      img: g.poster ? `img/photos/${g.poster}.webp` : (dance ? `img/photos/${dn.card_photo || dn.photo || 'gallery-hero'}.webp` : ''), pos: dance && !g.poster ? 'center 40%' : 'center 6%',
      desc: dance ? (desc || t('home-dance-text')) : [desc, g.lineup ? u('lineup') + ': ' + g.lineup : ''].filter(Boolean).join(' '),
      long: dance ? (desc || t('gigs-dance-text')) : '', href: dance ? '/dance' : '/gigs', cta: u('more'), ticket: g.ticket_link || (dance ? ticketUrl() : ''),
      ev: { uid: g.id, title: g.title, start: g.date, end: g.end_date, time: g.time, where: [g.venue, g.place].filter(Boolean).join(', ') || (dance ? dn.address || dn.location : ''), desc: g.description_en || '', url: SITE + (dance ? '/dance' : '/gigs') } };
  });
  if (!gs.some(isDanceGig)) items.push({ date: pick(dn, 'dates'), title: t('home-dance-heading'), where: dn.location, img: `img/photos/${dn.card_photo || dn.photo || 'gallery-hero'}.webp`, pos: 'center 40%', desc: t('home-dance-text'), long: t('gigs-dance-text'), href: '/dance', cta: u('more'), ticket: ticketUrl(),
    ev: dn.date ? { uid: 'cosmic-dance-' + dn.year, title: 'The Cosmic Dance', start: dn.date, end: dn.end_date, where: dn.address || dn.location, desc: t('home-dance-text'), url: SITE + '/dance' } : null });
  return items;
};
function danceTeaser(sec = {}) {
  const cards = upcomingItems().map((c, i) => `<article class="vc rv d${i}"><a class="vimg" href="${esc(c.href)}" tabindex="-1" aria-hidden="true"><img src="${esc(c.img)}" alt="" loading="lazy" decoding="async" style="object-position:${c.pos}"></a>
    <div class="vt"><p class="dd">${esc(c.date)}</p><h3>${esc(c.title)}</h3><p class="where">${esc(c.where)}</p><p class="d">${esc(c.desc || '')}</p>
    <div class="chips"><a class="btn" href="${esc(c.href)}">${esc(c.cta)} →</a>${c.ticket && c.href === '/dance' ? `<a class="btn ghost" href="${esc(c.ticket)}" target="_blank" rel="noopener">${esc(u('ticket'))}</a>` : ''}${calBtn(c, i)}</div></div></article>`).join('');
  return `<section class="voyages" data-chapter="${esc(ch('home', 4))}"><div class="wrap"><div class="rv"><p class="eyebrow">${esc(ch('home', 4))}</p><h2>${esc(stx(sec, 'heading', 'voyages'))}</h2></div><div class="vcs">${cards}</div></div></section>`;
}
function viewDance() {
  const dn = D.dance, pics = dn.photos || [];
  if (pics.length) LB.dance = pics.map(f => ({ src: `img/photos/${f}.webp`, cap: u('lastPh') }));
  const tiles = pics.length ? pics.map((f, i) => phBtn('dance', i, f, u('lastPh'), 'rv', u('danceAlt'))).join('')
    : Array.from({ length: 6 }, (_, i) => `<div class="dtile rv" style="--h:${[255, 265, 285, 215, 330, 240][i]}"><span>${esc(u('lastPh'))}</span></div>`).join('');
  const orbs = (dn.planets || []).map((pl, i) => `<div class="pz ${i % 2 ? 'alt' : ''}"><div class="pimg rv"><span class="ring" style="--c:${PAL[i][0]}"></span><div class="disc" style="background:radial-gradient(circle at 35% 30%,${PAL[i][0]},${PAL[i][1]} 75%)"><img data-par=".05" src="img/photos/t/${esc(pl.photo)}.webp" alt="${esc(pick(pl, 'title'))}" loading="lazy" onerror="this.remove()"></div></div><div class="ptxt rv d1"><h3>${esc(pick(pl, 'title'))}</h3><p>${esc(pick(pl, 'text'))}</p></div></div>`).join('');
  const chips = `<p class="dchips rv d1"><span class="chip">${esc(pick(dn, 'dates'))}</span><span class="chip">${esc(dn.location)}</span></p><div class="chips rv d2" style="margin-top:22px"><a class="btn" href="${esc(ticketUrl())}" target="_blank" rel="noopener">${esc(u('ticket'))}</a>${calBtn(upcomingItems().find(x => x.href === '/dance') || {}, 'dance')}</div>`;
  return `${hero(dn.photo || 'gallery-hero', t('dance-title'), t('dance-tag'), false, ch('dance', 0), chips)}
  <section class="intro" data-chapter="${esc(ch('dance', 1))}"><div class="wrap"><div class="rv"><p class="eyebrow">${esc(ch('dance', 1))}</p>
    <p class="lead">${esc(t('dance-intro'))}</p></div></div></section>
  <section data-chapter="${esc(ch('dance', 2))}" style="padding-top:30px"><div class="wrap">
    <div class="rv"><h2>${esc(t('dance-landings-heading'))}</h2><p class="muted" style="max-width:60ch;margin-top:14px">${esc(t('dance-landings-text'))}</p></div>
    </div><div class="wrap dps">${orbs}</div><div class="wrap"><p class="muted rv" style="text-align:center;margin:6px 0 0">${esc(t('dance-programme'))}</p></div></section>
  <section class="tix"><div class="wrap"><div class="tbox rv"><p class="eyebrow">${esc(pick(dn, 'dates'))}</p><h2>${esc(t('dance-tickets-heading'))}</h2><p class="lead" style="margin:10px 0 24px">${esc(t('dance-tickets-text'))}</p>
    <a class="btn" href="${esc(ticketUrl())}" target="_blank" rel="noopener">${esc(t('dance-ticket-button'))} →</a></div></div></section>
  <section data-chapter="${esc(ch('dance', 3))}" style="padding-top:30px"><div class="wrap">
    <div class="rv"><p class="eyebrow">${esc(ch('dance', 3))}</p><h2>${esc(t('dance-gallery-heading'))}</h2></div><div class="dgal">${tiles}</div></div></section>
  <section data-chapter="${esc(ch('dance', 4))}"><div class="wrap"><div class="bk">
    <div class="rv"><p class="eyebrow">${esc(ch('dance', 4))}</p><h2>${esc(dn.location)}</h2><p class="muted" style="margin-top:14px;max-width:44ch">${esc(dn.address)}</p></div>
    <aside class="side rv d1"><h3>${esc(t('dance-contact-text'))}</h3>
      <div class="row"><small>Email</small><a class="link" href="mailto:${esc(dn.email)}">${esc(dn.email)}</a></div>
      <div class="row"><small>${esc(u('whenLbl'))}</small>${esc(pick(dn, 'dates'))}</div>
      ${dn.phone ? `<div class="row"><small>Phone</small>${esc(dn.phone)}</div>` : ''}</aside></div></div></section>`;
}
function viewStub(p) {
  const s = STUB[p];
  return `${hero(s.img, u(p), '', true, ch(p, 0))}
  <section class="stub" data-chapter="${esc(ch(p, 1))}"><div class="wrap"><div class="box rv"><p class="eyebrow">${esc(u('soon'))}</p>
    <p class="lead" style="margin:0 0 20px">${esc(s[lang] || s.en)}</p><a class="btn ghost" href="/">← ${esc(u('back'))}</a></div></div></section>`;
}
const LEGAL = {
  privacy: { en: ['Privacy', ['This website does not use advertising cookies and does not track you across the web.', 'If you use the booking form, we receive the name, email and message you write, only to reply to you. The form is delivered through Web3Forms. We keep your message only as long as needed to answer it.', 'Photos and videos may load from YouTube (in privacy-enhanced mode, only when you press play), Bandcamp and Spotify. Those services have their own privacy policies.', 'We may count visits with Cloudflare Web Analytics, which does not use cookies or personal profiles.', 'You can ask us to see, correct or delete your data at any time by writing to {email}.']],
    es: ['Privacidad', ['Esta web no usa cookies publicitarias ni te sigue por internet.', 'Si usas el formulario de contacto, recibimos el nombre, el correo y el mensaje que escribes, solo para responderte. El formulario se envía mediante Web3Forms. Guardamos tu mensaje solo el tiempo necesario para contestarlo.', 'Algunas imágenes y vídeos pueden cargarse desde YouTube (en modo de privacidad mejorada, solo al pulsar reproducir), Bandcamp y Spotify. Esos servicios tienen sus propias políticas.', 'Podemos contar visitas con Cloudflare Web Analytics, que no usa cookies ni perfiles personales.', 'Puedes pedirnos ver, corregir o borrar tus datos en cualquier momento escribiendo a {email}.']],
    fr: ['Confidentialité', ["Ce site n'utilise pas de cookies publicitaires et ne vous suit pas sur le web.", "Si vous utilisez le formulaire, nous recevons le nom, l'e-mail et le message que vous écrivez, uniquement pour vous répondre. Le formulaire passe par Web3Forms. Nous conservons votre message le temps nécessaire pour répondre.", "Des images et vidéos peuvent venir de YouTube (en mode confidentialité renforcée, seulement quand vous lancez la lecture), Bandcamp et Spotify. Ces services ont leurs propres politiques.", "Nous pouvons compter les visites avec Cloudflare Web Analytics, sans cookies ni profils personnels.", "Vous pouvez demander à voir, corriger ou supprimer vos données à tout moment en écrivant à {email}."]] },
  legal: { en: ['Legal notice', []], es: ['Aviso legal', []], fr: ['Mentions légales', []] }
};
function viewLegal(kind) {
  const S = D.settings, L = LEGAL[kind][lang] || LEGAL[kind].en, mail = S.booking_email || '';
  let body;
  if (kind === 'legal') body = [['Name', S.legal_name], ['ID', S.legal_id], ['Address', S.legal_address], ['Email', mail]].filter(r => r[1]).map(r => `<p><b>${esc(r[0])}:</b> ${esc(r[1])}</p>`).join('');
  else body = L[1].map(p => `<p>${esc(p.replace('{email}', mail))}</p>`).join('');
  return `<section class="intro" style="padding-top:140px"><div class="wrap"><div class="rv"><h1 style="font-size:clamp(2.4rem,6vw,4rem);margin-bottom:24px">${esc(L[0])}</h1>${body}</div></div></section>`;
}
function footer() {
  const ig = D.settings.instagram ? `<a class="link" href="https://instagram.com/${encodeURIComponent(D.settings.instagram)}" target="_blank" rel="noopener">@${esc(D.settings.instagram)}</a>` : '';
  const lg = [`<a class="link" href="/press">${esc(u('press'))}</a>`, D.settings.legal_name ? `<a class="link" href="/legal">${esc(u('legal'))}</a>` : '', `<a class="link" href="/privacy">${esc(u('privacy'))}</a>`].filter(Boolean).join(' · ');
  return `<footer><div class="wrap row"><a class="logo" href="/"><span class="lm">${MARK}</span>The <span>Cosmic Boat</span></a><div>${ig}${ig && lg ? ' · ' : ''}${lg}</div><small>© 2026 The Cosmic Boat · Málaga</small></div></footer>`;
}
function nav() {
  const a = (p, sub) => `<a href="/${p}" class="${p === view || (sub && sub.includes(view)) ? 'on' : ''}">${esc(u(p))}</a>`;
  { const lg = document.querySelector('nav.top .logo'); if (lg && !lg.querySelector('.lm')) lg.insertAdjacentHTML('afterbegin', `<span class="lm">${MARK}</span>`); }
  $('#links').innerHTML = NAV.map(([p, sub]) => sub ? `<li class="has-sub">${a(p, sub)}<ul class="sub">${sub.map(x => `<li>${x === p ? `<a href="/${x}" class="${view === x ? 'on' : ''}">${esc(u('allGigs'))}</a>` : a(x)}</li>`).join('')}</ul></li>` : `<li>${a(p)}</li>`).join('');
  $$('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
  document.documentElement.lang = lang;
}

/* ---------- overlays ---------- */
let lbState = null, gmFocus = null;
function openLb(set, i) {
  const items = LB[set]; if (!items) return; lbState = { items, i };
  showLb(); $('#lb').classList.add('open'); document.documentElement.style.overflow = 'hidden'; $('#lb .xbtn').focus();
}
function showLb() {
  const it = lbState.items[lbState.i], im = $('#lb img'); im.src = it.src; im.alt = it.alt || it.cap || u('livePh');
  $('#lb figcaption').textContent = it.cap || '';
  $$('#lb .arrow').forEach(a => a.style.display = lbState.items.length > 1 ? '' : 'none');
}
function lbStep(d) { if (!lbState) return; lbState.i = (lbState.i + d + lbState.items.length) % lbState.items.length; showLb(); }
function setMenu(o) { $('#links').classList.toggle('open', o); document.querySelector('nav.top').classList.toggle('menu-open', o); $('#burger').setAttribute('aria-expanded', o); $('#burger').textContent = o ? '✕' : '☰'; document.documentElement.style.overflow = o ? 'hidden' : ''; }
function closeLb() { $('#lb').classList.remove('open'); lbState = null; if (!$('#gm').classList.contains('open')) document.documentElement.style.overflow = ''; }
function openGig(id) {
  const g = D.gigs.find(x => x.id === id); if (!g) return;
  gmFocus = document.activeElement;
  const ph = gigPhotos(g);
  let pics = '';
  if (ph) { const rs = [...ph.rs].sort((a, b) => (b.top_pick === 'yes') - (a.top_pick === 'yes')); const set = 'gig-' + id;
    LB[set] = rs.map(r => ({ src: `img/photos/${r.photo}.webp`, cap: ph.place || g.title }));
    pics = `<div class="pics">${rs.slice(0, 3).map((r, i) => phBtn(set, i, r.photo, g.title, '', liveAlt(g.title, g.year, r))).join('')}</div>`; }
  else pics = `<p class="soon">${esc(u('photosSoon'))}</p>`;
  const vids = (g.videos || []).map((v, i) => vfacade(v.id, v.title, i, v.date || '')).join('');
  $('#gm .box').innerHTML = `<p class="m">${esc([pick(g, 'date_text') || g.year, g.venue].filter(Boolean).join(' · '))}</p><h3>${esc(g.title)}</h3><p class="muted" style="margin:0 0 14px">${esc(g.place)}</p>
    ${pick(g, 'description') ? `<p>${esc(pick(g, 'description'))}</p>` : `<p class="muted">${esc(u('storySoon'))}</p>`}
    ${g.lineup ? `<p class="lineup"><b>${esc(u('lineup'))}:</b> ${esc(g.lineup)}</p>` : ''}${pics}${vids ? `<div class="vids">${vids}</div>` : ''}`;
  $('#gm').classList.add('open'); $('#gm .box').scrollTop = 0; document.documentElement.style.overflow = 'hidden'; $('#gm .xbtn').focus();
}
function closeGm() { $('#gm').classList.remove('open'); document.documentElement.style.overflow = ''; if (gmFocus && gmFocus.focus) gmFocus.focus(); }

/* ---------- render ---------- */
function render(keepScroll) {
  const y = scrollY; voy = null; Object.keys(LB).forEach(k => delete LB[k]);
  const v = { privacy: () => viewLegal('privacy'), legal: () => viewLegal('legal'), home: viewHome, collective: viewCollective, music: viewMusic, gigs: viewGigs, gallery: viewGallery, contact: viewContact, press: viewPress, dance: viewDance }[view];
  $('#app').innerHTML = (v ? v() : viewStub(view)) + footer();
  nav(); scrollTo({ top: keepScroll ? y : 0, behavior: 'instant' });
  try { const first = !sessionStorage.getItem('cb-s'); sessionStorage.setItem('cb-s', '1'); const ref = first && document.referrer ? new URL(document.referrer).hostname : ''; navigator.sendBeacon('/hit', new Blob([JSON.stringify({ p: view, n: first ? 1 : 0, r: ref && ref !== location.hostname ? ref : '' })], { type: 'application/json' })); } catch (e) {}
  document.title = view === 'home' ? 'The Cosmic Boat · Music, dance and voyages from Málaga' : (u(view) || view) + ' · The Cosmic Boat';
  $$('form.cf').forEach(bf => bf.addEventListener('submit', async e => {
    e.preventDefault(); const kind = bf.dataset.kind, ok = $('.ok', bf), btn = $('button[type=submit]', bf), f = Object.fromEntries(new FormData(bf));
    const subject = kind === 'book' ? 'Booking enquiry: ' + f.type : 'Message from the website';
    if (!f.name || !/.+@.+/.test(f.email || '') || !f.msg) { ok.textContent = u('fillIn'); ok.classList.add('show'); return; }
    const key = D.settings.web3forms_key, to = D.settings.booking_email;
    if (!key) { const body = `${f.msg}\n\n${f.name} · ${f.email}` + (kind === 'book' ? `\n${f.type} · ${f.date || ''} · ${f.where || ''}` : ''); location.href = `mailto:${to || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; return; }
    btn.disabled = true; const old = btn.textContent; btn.textContent = u('sending');
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: key, subject, from_name: 'The Cosmic Boat website', name: f.name, email: f.email, type: f.type, date: f.date, place: f.where, message: f.msg, botcheck: f.botcheck || '' }) });
      const j = await r.json(); if (!j.success) throw 0; ok.textContent = u('okMsg');
      fetch('/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, name: f.name, email: f.email, type: f.type, date: f.date, place: f.where, msg: f.msg }) }).catch(() => {}); bf.reset();
    } catch (x) { ok.textContent = u('failMsg'); }
    ok.classList.add('show'); btn.disabled = false; btn.textContent = old;
  }));
  $$('.eyebrow').forEach(e => { const h = e.parentElement && e.parentElement.querySelector('h1,h2'); if (h && h.textContent.trim().toLowerCase() === e.textContent.trim().toLowerCase()) e.remove(); });
  layoutVoyage(); prepReveal(); buildRail(); buildConstellation(); lastY = -1;
  $$('#app img').forEach(i => i.addEventListener('load', () => { buildRail(); buildConstellation(); }, { once: true }));
}
function route() {
  let h = location.pathname.replace(/^\/+|\/+$/g, '');
  const lh = location.hash.slice(1);
  if (!h && PAGES.includes(lh) && lh !== 'home') { h = lh; history.replaceState(null, '', '/' + lh); }
  if (h === 'book') { h = 'contact'; history.replaceState(null, '', '/contact#book'); }
  else if (!h && lh === 'book') { h = 'contact'; history.replaceState(null, '', '/contact#book'); }
  view = PAGES.includes(h) ? h : 'home';
  setMenu(false); render(false);
}
let io;
function prepReveal() {
  if (io) io.disconnect(); if (reduce) return;
  io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('pre'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.rv').forEach(el => { if (el.closest('.voyage')) return; if (el.getBoundingClientRect().top > innerHeight * .9) { el.classList.add('pre'); io.observe(el); } });
}

/* ---------- journey rail ---------- */
let rail = { len: 0, chapters: [], wk: null, boat: null };
const ORB = [
  '<ellipse class="ring" rx="14" ry="4" transform="rotate(-20)"/><circle r="7" fill="url(#pl0)"/><path d="M-6 -2 Q0 -4 6 -2 M-6.4 2 Q0 0 6.4 2" stroke="rgba(120,70,10,.45)" stroke-width="1.1" fill="none"/><path class="ringf" d="M-14 1.5 A14 4 0 0 0 14 -1.5" transform="rotate(-20) translate(0 1.6)"/>',
  '<path d="M3 -8 A8 8 0 1 0 3 8 A11 11 0 0 1 3 -8Z" fill="#F3EBDD"/><circle cx="7" cy="-6" r="1" fill="#F3EBDD"/><circle cx="9" cy="2" r=".7" fill="#C7A8FF"/>',
  '<path d="M0 -11 L2.2 -2.2 L11 0 L2.2 2.2 L0 11 L-2.2 2.2 L-11 0 L-2.2 -2.2Z" fill="#FFF3CF"/><circle r="2.2" fill="#fff"/>',
  '<g fill="none" stroke-linecap="round"><path d="M0 0 C1 -5 8 -5 9 1 C10 8 1 11 -5 7" stroke="#C7A8FF" stroke-width="2"/><path d="M0 0 C-1 5 -8 5 -9 -1 C-10 -8 -1 -11 5 -7" stroke="#8FB8FF" stroke-width="2"/></g><circle r="2.4" fill="#fff"/>',
  '<path d="M0 -9 L7 -3 L4.5 7 L-4.5 7 L-7 -3Z" fill="url(#pl4)"/><path d="M0 -9 L-2.5 7 M0 -9 L2.5 7 M-7 -3 L7 -3 M-2.5 7 L-7 -3 M2.5 7 L7 -3" stroke="rgba(255,255,255,.55)" stroke-width=".9" fill="none"/>',
  '<circle r="6.4" fill="url(#pl2)"/><ellipse rx="11" ry="3" class="ring" transform="rotate(25)" stroke-dasharray="1.5 3"/><circle cx="9" cy="-6" r="2" fill="#9FE3C0"/><circle cx="-8" cy="6" r="1.3" fill="#F7D58A"/>'
];
const PL = [['#F7D58A', '#B9822E'], ['#8FD3F4', '#2D5FA8'], ['#F4A08A', '#A8432F'], ['#C7A8FF', '#5B3CB0'], ['#9FE3C0', '#2E7F6B']];
function buildRail() {
  const box = $('#rail'); if (!box || getComputedStyle(box).display === 'none') return;
  const H = box.clientHeight; let d = '';
  for (let y = 0; y <= H; y += 5) d += (y ? 'L' : 'M') + (22 + 9 * Math.sin(y / 34) + 4 * Math.sin(y / 13 + 1)).toFixed(1) + ' ' + y + ' ';
  let deco = ''; for (let y = 60; y < H - 20; y += 78) { const x = (y / 78 | 0) % 2 ? 4 : 36; deco += `<path class="wv" d="M${x} ${y - 3} V${y + 3} M${x - 3} ${y} H${x + 3}"/>`; }
  const compass = `<g class="cmp" transform="translate(22 -26)"><circle r="12"/><path d="M0 -11 L2.4 0 L0 11 L-2.4 0Z M-11 0 L0 -2.4 L11 0 L0 2.4Z"/><text y="-15" text-anchor="middle">N</text></g>`;
  const end = `<g class="xend" transform="translate(${(22 + 9 * Math.sin(H / 34) + 4 * Math.sin(H / 13 + 1)).toFixed(1)} ${H + 16})"><path d="M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6Z"/></g>`;
  box.innerHTML = `<svg viewBox="0 0 44 ${H}" aria-hidden="true"><defs><linearGradient id="tail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop offset="0" stop-color="#8FB8FF" stop-opacity=".25"/><stop offset=".5" stop-color="#C7A8FF" stop-opacity=".7"/><stop offset="1" stop-color="#E3B75B"/></linearGradient><filter id="glow" x="-80%" y="-5%" width="260%" height="110%"><feGaussianBlur stdDeviation="3"/></filter>${PL.map((c, i) => `<radialGradient id="pl${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></radialGradient>`).join("")}</defs>${deco}${compass}<path class="trk" d="${d}"/><path class="wkg" d="${d}" filter="url(#glow)"/><path class="wk" d="${d}"/>${end}<g id="stops"></g></svg><div id="boat">${BOAT}</div><div id="sail">${BOAT}</div>`;
  const wk = $('.wk', box); rail.wk = wk; rail.wkg = $('.wkg', box); rail.wkg.style.strokeDasharray = wk.getTotalLength(); rail.len = wk.getTotalLength(); rail.boat = $('#boat', box); rail.sail = $('#sail', box); wk.style.strokeDasharray = rail.len;
  const docH = document.documentElement.scrollHeight - innerHeight, g = $('#stops', box);
  rail.chapters = $$('[data-chapter]').map(el => ({ name: el.dataset.chapter, top: el.getBoundingClientRect().top + scrollY }));
  rail.chapters.forEach(c => {
    c.p = clamp(c.top / Math.max(1, docH), 0, 1); const pt = wk.getPointAtLength(c.p * rail.len);
    const ci = document.createElementNS('http://www.w3.org/2000/svg', 'g'); ci.setAttribute('class', 'stop'); ci.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
    const k = rail.chapters.indexOf(c) % 6;
    ci.innerHTML = `<circle class="pglow" r="13"/><g class="pbody">${ORB[k]}</g>`;
    ci.addEventListener('click', () => scrollTo({ top: Math.max(0, c.top - 60), behavior: reduce ? 'instant' : 'smooth' }));
    g.appendChild(ci); c.dot = ci;
    const lb = document.createElement('div'); lb.className = 'lbl'; lb.style.top = (pt.y - 12) + 'px'; lb.textContent = c.name; box.appendChild(lb); c.lbl = lb;
  });
  lastY = -1;
}
function updateRail(p) {
  if (!rail.wk || !rail.chapters.length) return;
  const pt = rail.wk.getPointAtLength(p * rail.len);
  rail.wk.style.strokeDashoffset = rail.len * (1 - p); rail.wkg.style.strokeDashoffset = rail.len * (1 - p);
  rail.boat.style.transform = `translate(${pt.x}px,${pt.y}px)`;
  const hero = $('.hero'), box = $('#rail');
  if (rail.sail) {
    if (!hero || reduce || view !== 'home') { rail.sail.style.display = 'none'; rail.boat.style.opacity = 1; }
    else {
      const br = box.getBoundingClientRect(), W0 = hero.offsetTop + hero.offsetHeight - 34, D = W0 - (br.top + 12), e = D > 0 ? clamp(scrollY / D, 0, 1) : 1;
      if (e >= 1) { rail.sail.style.display = 'none'; rail.boat.style.opacity = 1; }
      else {
        const x0 = innerWidth * .06 - br.left, wy = W0 - scrollY - br.top, bob = Math.sin(performance.now() / 700) * 5 * (1 - e), k = e * e * (3 - 2 * e);
        const x = x0 + (pt.x - x0) * e, y = wy + (pt.y - wy) * e ** 6 + bob;
        rail.sail.style.display = 'block'; rail.boat.style.opacity = 0; rail.sail.style.transform = `translate(${x}px,${y}px) rotate(${Math.sin(performance.now() / 900) * 4 * (1 - e)}deg)`;
      }
    }
  }
  let act = 0; const mark = scrollY + innerHeight * .45;
  rail.chapters.forEach((c, i) => { if (c.top <= mark) act = i; });
  rail.chapters.forEach((c, i) => { if (!c.dot) return; c.dot.classList.toggle('on', i <= act); c.lbl.classList.toggle('on', i === act); });
}

/* ---------- constellation ---------- */
let con = null;
function buildConstellation() {
  const grid = $('#grid'); if (!grid) { con = null; return; }
  const gr = grid.getBoundingClientRect();
  const cards = $$('.member .ph', grid).map(el => { const r = el.getBoundingClientRect(); return { x: r.left - gr.left + r.width / 2, y: r.top - gr.top + r.height / 2 }; });
  if (cards.length < 2) return;
  const rows = []; cards.forEach(c => { let r = rows.find(r => Math.abs(r[0].y - c.y) < 40); r ? r.push(c) : rows.push([c]); });
  const seq = []; rows.forEach((r, i) => { r.sort((a, b) => a.x - b.x); (i % 2 ? r.reverse() : r).forEach(c => seq.push(c)); });
  let d = `M${seq[0].x} ${seq[0].y}`;
  for (let i = 1; i < seq.length; i++) { const a = seq[i - 1], b = seq[i]; d += ` Q${(a.x + b.x) / 2 + (i % 2 ? 30 : -30)} ${(a.y + b.y) / 2} ${b.x} ${b.y}`; }
  const svg = $('#constel'); svg.setAttribute('viewBox', `0 0 ${gr.width} ${gr.height}`);
  const base = $('.base', svg), dr = $('.draw', svg); base.setAttribute('d', d); dr.setAttribute('d', d);
  base.style.cssText = 'stroke-dasharray:3 9;stroke-opacity:.3';
  const len = dr.getTotalLength(); dr.style.strokeDasharray = len; dr.style.strokeDashoffset = len;
  con = { grid, dr, len };
}

/* ---------- cosmic sky ---------- */
const cv = $('#sky'), cx = cv.getContext('2d');
let stars = [], W = 0, Hh = 0, shoots = [], nextShoot = 2500, neb, river, swirl, worm, aur;
const KEYS = [[0, '#02040E', '#050819'], [.35, '#030813', '#050F26'], [.7, '#03050F', '#080C24'], [1, '#070918', '#1C1236']];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
function skyCols(p) {
  let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const A = KEYS[i], B = KEYS[i + 1], f = clamp((p - A[0]) / (B[0] - A[0]), 0, 1);
  return [mix(hex(A[1]), hex(B[1]), f), mix(hex(A[2]), hex(B[2]), f)];
}
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function mkNebula(w, h) {
  const c = mk(w, h), x = c.getContext('2d');
  [[.18, .28, .55, '52,40,150', .11], [.82, .18, .5, '110,50,140', .12], [.5, .85, .62, '18,86,120', .09], [.08, .9, .4, '227,183,91', .04], [.92, .72, .46, '70,36,140', .09], [.3, .6, .42, '20,120,130', .07], [.75, .5, .4, '170,60,120', .07], [.55, .45, .35, '30,50,130', .05]].forEach(([bx, by, r, col, a]) => {
    const g = x.createRadialGradient(bx * w, by * h, 0, bx * w, by * h, r * Math.max(w, h));
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  return c;
}
function mkRiver(w, h) {
  const c = mk(w, h), x = c.getContext('2d'), m = Math.min(w, h);
  const P = [[-.05 * w, .92 * h], [.32 * w, .5 * h], [.62 * w, .98 * h], [1.05 * w, .12 * h]];
  const bez = t => { const u1 = 1 - t; return [0, 1].map(k => u1 ** 3 * P[0][k] + 3 * u1 * u1 * t * P[1][k] + 3 * u1 * t * t * P[2][k] + t ** 3 * P[3][k]); };
  x.save(); x.filter = 'blur(38px)'; x.strokeStyle = 'rgba(110,100,230,.1)'; x.lineWidth = m * .16; x.lineCap = 'round'; x.beginPath();
  for (let t = 0; t <= 1; t += .02) { const [px, py] = bez(t); t ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); x.restore();
  const cols = ['#F3EBDD', '#F3EBDD', '#F3EBDD', '#9FB4FF', '#9FB4FF', '#E3B75B', '#C7A8FF'];
  for (let i = 0; i < 2600; i++) {
    const t = Math.random(), [px, py] = bez(t), t2 = clamp(t + .01, 0, 1), [qx, qy] = bez(t2);
    let nx = -(qy - py), ny = qx - px; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const g = (Math.random() + Math.random() + Math.random() - 1.5) * 2, off = g * m * .11 * (.7 + .5 * Math.sin(t * 9));
    x.globalAlpha = clamp(.7 - Math.abs(g) * .45, .08, .8) * (.4 + Math.random() * .6); x.fillStyle = cols[(Math.random() * cols.length) | 0];
    x.beginPath(); x.arc(px + nx * off, py + ny * off, .3 + Math.random() ** 3 * 1.2, 0, 6.283); x.fill();
  }
  return c;
}
function mkSwirl(s) {
  const c = mk(s, s), x = c.getContext('2d'), R = s / 2;
  const core = x.createRadialGradient(R, R, 0, R, R, R * .32); core.addColorStop(0, 'rgba(255,225,160,.55)'); core.addColorStop(1, 'rgba(255,225,160,0)'); x.fillStyle = core; x.fillRect(0, 0, s, s);
  for (let a = 0; a < 3; a++) for (let i = 0; i < 700; i++) {
    const t = Math.random(), r = R * (.06 + .92 * t ** 1.05), th = a * 2.094 + 5.4 * t + (Math.random() - .5) * (.35 + .5 * t), j = r * .06;
    const px = R + Math.cos(th) * r + (Math.random() - .5) * j, py = R + Math.sin(th) * r + (Math.random() - .5) * j;
    x.globalAlpha = (1 - t) * .7 * Math.random() + .04; x.fillStyle = t < .3 ? '#F6D58A' : t < .6 ? '#C7A8FF' : '#8FA0FF';
    x.beginPath(); x.arc(px, py, .4 + Math.random() * 1.1, 0, 6.283); x.fill();
  }
  return c;
}
function mkWorm(s) {
  const c = mk(s, s), x = c.getContext('2d'), R = s / 2;
  const halo = x.createRadialGradient(R, R, R * .1, R, R, R); halo.addColorStop(0, 'rgba(120,200,255,.0)'); halo.addColorStop(.35, 'rgba(110,90,230,.22)'); halo.addColorStop(.7, 'rgba(70,40,140,.1)'); halo.addColorStop(1, 'rgba(70,40,140,0)');
  x.fillStyle = halo; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 16; i++) {
    const k = i / 15, r = R * (.12 + .82 * k ** 1.25); x.beginPath(); x.ellipse(R, R, r, r * (.34 + .1 * k), 0, 0, 6.283);
    x.lineWidth = .8 + (1 - k) * 2.2; x.strokeStyle = `rgba(${k < .4 ? '160,225,255' : k < .7 ? '170,140,255' : '227,183,91'},${.5 * (1 - k) + .06})`; x.stroke();
  }
  for (let i = 0; i < 900; i++) {
    const t = Math.random(), th = 7 * t + Math.floor(Math.random() * 4) * 1.571, r = R * (.9 - .78 * t), px = R + Math.cos(th) * r, py = R + Math.sin(th) * r * .38;
    x.globalAlpha = .15 + .6 * t * Math.random(); x.fillStyle = t > .6 ? '#BFE9FF' : '#C7A8FF'; x.beginPath(); x.arc(px, py, .4 + Math.random() * 1.1, 0, 6.283); x.fill();
  }
  x.globalAlpha = 1; const core = x.createRadialGradient(R, R, 0, R, R, R * .2); core.addColorStop(0, 'rgba(2,3,12,1)'); core.addColorStop(.55, 'rgba(2,3,12,.9)'); core.addColorStop(1, 'rgba(160,225,255,.0)'); x.fillStyle = core; x.beginPath(); x.ellipse(R, R, R * .2, R * .09, 0, 0, 6.283); x.fill();
  const rim = x.createRadialGradient(R, R, R * .03, R, R, R * .16); rim.addColorStop(0, 'rgba(255,255,255,.0)'); rim.addColorStop(.7, 'rgba(190,235,255,.55)'); rim.addColorStop(1, 'rgba(190,235,255,0)'); x.fillStyle = rim; x.beginPath(); x.ellipse(R, R, R * .16, R * .07, 0, 0, 6.283); x.fill();
  return c;
}
function mkAurora(w, h) {
  const c = mk(w, h), x = c.getContext('2d');
  [['64,224,200', .55, 0], ['150,110,255', .5, 2.1], ['240,120,170', .38, 4.2]].forEach(([col, base, ph], bi) => {
    for (let i = 0; i <= w; i += 2) {
      const t = i / w, y = h * (base - .22 * bi * .35) + Math.sin(t * 5 + ph) * h * .09 + Math.sin(t * 11 + ph * 2) * h * .03, len = h * (.22 + .12 * Math.sin(t * 7 + ph));
      const g = x.createLinearGradient(0, y - len, 0, y + 12); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.75, `rgba(${col},.1)`); g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g; x.fillRect(i, y - len, 2.6, len + 12);
    }
  });
  return c;
}
const CONS = [[[.12, .18], [.2, .1], [.3, .16], [.36, .3], [.27, .38]], [[.7, .06], [.78, .14], [.86, .1], [.92, .22]], [[.58, .72], [.66, .66], [.74, .74], [.8, .86], [.68, .9]]];
const SPARK = [['#8FE9FF', .2, .5], ['#FFD7A0', .76, .3], ['#F7A6C8', .44, .8], ['#C7A8FF', .9, .62], ['#FFF3CF', .08, .7], ['#8FE9FF', .62, .12], ['#FFD7A0', .34, .92], ['#F7A6C8', .96, .1]];
function sizeSky() {
  const dpr = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; Hh = innerHeight;
  cv.width = W * dpr; cv.height = Hh * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  stars = Array.from({ length: Math.min(190, Math.round(W * Hh / 8500)) }, () => ({ x: Math.random() * W, y: Math.random() * Hh, r: .4 + Math.random() * 1.3, ph: Math.random() * 6.28, sp: .6 + Math.random() * 1.6, ly: .02 + Math.random() * .12, gold: Math.random() < .12 }));
  neb = mkNebula(Math.round(W * .6), Math.round(Hh * .6)); river = mkRiver(Math.round(W * 1.5), Math.round(Hh * 1.4)); swirl = mkSwirl(380); aur = mkAurora(Math.round(W * 1.4), Math.round(Hh * .9));
}
function drawSky(ts, p) {
  const [c1, c2] = skyCols(p), g = cx.createLinearGradient(0, 0, 0, Hh);
  g.addColorStop(0, `rgb(${c1})`); g.addColorStop(1, `rgb(${c2})`); cx.fillStyle = g; cx.fillRect(0, 0, W, Hh);
  const T = reduce ? 0 : ts / 1000;
  cx.globalAlpha = .95; cx.drawImage(neb, -W * .15 + Math.sin(T / 23) * 30, -Hh * .15 - Math.min(scrollY * .03, Hh * .12) + Math.cos(T / 29) * 24, W * 1.3, Hh * 1.3);
  cx.globalAlpha = .9; cx.drawImage(river, -W * .2 + Math.sin(T / 37) * 22, -Hh * .12 - Math.min(scrollY * .05, Hh * .5) + Math.cos(T / 41) * 14);
  cx.save(); cx.globalCompositeOperation = 'screen'; cx.globalAlpha = .55 + .2 * Math.sin(T / 6); cx.drawImage(aur, -W * .2 + Math.sin(T / 31) * 50, Hh * .08 - Math.min(scrollY * .04, Hh * .3) + Math.sin(T / 9) * 12); cx.globalAlpha = .3; cx.drawImage(aur, -W * .1 - Math.sin(T / 27) * 60, Hh * .35 - Math.min(scrollY * .06, Hh * .4)); cx.restore();
  [[.82, .27, .62, 1, .0000003, 0], [.14, .76, .46, -1, .0000004, 2], [.5, .08, .3, -1, .0000005, 4], [.93, .9, .34, 1, .0000004, 1]].forEach(([fx, fy, sc, dir, sp, ph]) => {
    const s = Math.min(W, Hh) * sc * (W < 700 ? 1.1 : 1), x = W * fx + Math.sin(T / 11 + ph) * 18, y = Hh * fy + Math.sin(scrollY / 800 + ph) * 50 + Math.cos(T / 13 + ph) * 12;
    cx.save(); cx.translate(x, y); cx.rotate(dir * ts * sp * 60 + ph); cx.globalAlpha = .3; cx.drawImage(swirl, -s / 2, -s / 2, s, s); cx.restore();
  });
  cx.lineWidth = .8; CONS.forEach((pts, ci) => {
    const oy = -((scrollY * (.025 + ci * .01)) % (Hh * 1.2)); cx.strokeStyle = 'rgba(190,215,255,.16)'; cx.beginPath();
    pts.forEach(([fx, fy], i) => { const px = W * fx, py = ((Hh * fy + oy) % Hh + Hh) % Hh; i ? cx.lineTo(px, py) : cx.moveTo(px, py); }); cx.stroke();
    pts.forEach(([fx, fy], i) => { const px = W * fx, py = ((Hh * fy + oy) % Hh + Hh) % Hh; cx.globalAlpha = .5 + .4 * Math.sin(T * 1.3 + i + ci); cx.fillStyle = '#DDEBFF'; cx.beginPath(); cx.arc(px, py, 1.9, 0, 6.283); cx.fill(); });
  });
  SPARK.forEach(([col, fx, fy], i) => {
    const px = W * fx, py = (((Hh * fy - scrollY * .05) % Hh) + Hh) % Hh, pu = .5 + .5 * Math.sin(T * 1.1 + i * 1.7), L = 8 + 8 * pu, k = L * .1;
    const gg = cx.createRadialGradient(px, py, 0, px, py, L * 1.6); gg.addColorStop(0, col); gg.addColorStop(1, 'rgba(255,255,255,0)'); cx.globalAlpha = .2 * pu + .08; cx.fillStyle = gg; cx.beginPath(); cx.arc(px, py, L * 1.6, 0, 6.283); cx.fill();
    const star = (l, kk) => { cx.beginPath(); cx.moveTo(px, py - l); cx.quadraticCurveTo(px + kk, py - kk, px + l, py); cx.quadraticCurveTo(px + kk, py + kk, px, py + l); cx.quadraticCurveTo(px - kk, py + kk, px - l, py); cx.quadraticCurveTo(px - kk, py - kk, px, py - l); cx.fill(); };
    cx.globalAlpha = .4 + .55 * pu; cx.fillStyle = col; star(L, k); star(L * .5, k * .5 * 0 + .2);
    cx.save(); cx.translate(px, py); cx.rotate(.785); cx.translate(-px, -py); cx.globalAlpha = (.4 + .55 * pu) * .6; star(L * .55, .6); cx.restore();
    cx.globalAlpha = .6 + .4 * pu; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(px, py, 1.5 + pu, 0, 6.283); cx.fill();
  });
  cx.lineWidth = 1;
  for (const s of stars) {
    const y = (((s.y - scrollY * s.ly) % Hh) + Hh) % Hh, a = reduce ? .7 : .35 + .55 * (.5 + .5 * Math.sin(T * s.sp + s.ph));
    cx.globalAlpha = a; cx.fillStyle = s.gold ? '#E3B75B' : '#F3EBDD'; cx.beginPath(); cx.arc(s.x, y, s.r, 0, 6.283); cx.fill();
  }
  cx.globalAlpha = 1; if (reduce) return;
  if (ts > nextShoot) { shoots.push({ x: Math.random() * W * .8 + W * .15, y: Math.random() * Hh * .4, t: ts, sp: 240 + Math.random() * 160 }); nextShoot = ts + 4500 + Math.random() * 5000; }
  shoots = shoots.filter(s => {
    const k = (ts - s.t) / 1000; if (k > 1.1) return false;
    const x = s.x - k * s.sp, y = s.y + k * s.sp * .5, gg = cx.createLinearGradient(x, y, x + 130, y - 65), a = 1 - k / 1.1;
    gg.addColorStop(0, `rgba(255,248,230,${a})`); gg.addColorStop(1, 'rgba(243,235,221,0)');
    cx.strokeStyle = gg; cx.lineWidth = 1.8; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + 130, y - 65); cx.stroke();
    cx.fillStyle = `rgba(255,248,230,${a})`; cx.beginPath(); cx.arc(x, y, 2, 0, 6.283); cx.fill(); return true;
  });
}

/* ---------- frame loop ---------- */
let lastY = -1, lastW = 0, lastSky = 0, lastSkyY = -1;
function frame(ts) {
  if (document.hidden) { requestAnimationFrame(frame); return; }
  const docH = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = clamp(scrollY / docH, 0, 1);
  if (scrollY !== lastSkyY || ts - lastSky > 33) { drawSky(ts, p); lastSky = ts; lastSkyY = scrollY; }
  if (scrollY !== lastY || innerWidth !== lastW) {
    lastY = scrollY; lastW = innerWidth;
    $('nav.top').classList.toggle('solid', scrollY > 40); $('#pbar').style.width = (p * 100) + '%';
    updateRail(p); updateVoyage();
    if (!reduce) $$('[data-par]').forEach(el => {
      const par = el.parentElement.getBoundingClientRect(); if (par.bottom < -300 || par.top > innerHeight + 300) return;
      const off = par.top + par.height / 2 - innerHeight / 2; el.style.transform = `translate3d(0,${(-off * parseFloat(el.dataset.par)).toFixed(1)}px,0)`;
    });
    if (con) { const r = con.grid.getBoundingClientRect(), k = clamp((innerHeight * .75 - r.top) / (r.height + innerHeight * .2), 0, 1); con.dr.style.strokeDashoffset = con.len * (1 - k); }
  }
  requestAnimationFrame(frame);
}

/* ---------- boot ---------- */
function boot() {
  document.body.insertAdjacentHTML('beforeend', `<div class="vm" id="vm" role="dialog" aria-modal="true" aria-label="Video"><button class="xbtn" aria-label="Close">×</button><div class="vbox"></div><a class="vlink" target="_blank" rel="noopener">Watch on YouTube →</a></div>`);
  document.body.insertAdjacentHTML('beforeend', `<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Photo viewer"><button class="xbtn" aria-label="Close">×</button><button class="arrow l" aria-label="Previous">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="arrow r" aria-label="Next">›</button></div><div class="gm" id="gm" role="dialog" aria-modal="true" aria-label="Gig details"><button class="xbtn" aria-label="Close">×</button><div class="box"></div></div>`);
  $('#vm .xbtn').addEventListener('click', closeVid); $('#vm').addEventListener('click', e => { if (e.target.id === 'vm') closeVid(); });
  $('#lb .xbtn').addEventListener('click', closeLb); $('#gm .xbtn').addEventListener('click', closeGm);
  $('#lb .l').addEventListener('click', () => lbStep(-1)); $('#lb .r').addEventListener('click', () => lbStep(1));
  $('#lb').addEventListener('click', e => { if (e.target.id === 'lb' || e.target.tagName === 'FIGURE') closeLb(); });
  $('#gm').addEventListener('click', e => { if (e.target.id === 'gm') closeGm(); });
  let sx = 0; $('#lb').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  $('#lb').addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) lbStep(dx < 0 ? 1 : -1); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if ($('#links').classList.contains('open')) setMenu(false); if ($('#vm').classList.contains('open')) closeVid(); else if (lbState) closeLb(); else if ($('#gm').classList.contains('open')) closeGm(); }
    else if (lbState && e.key === 'ArrowRight') lbStep(1); else if (lbState && e.key === 'ArrowLeft') lbStep(-1);
  });
  document.addEventListener('click', e => {
    const sa = e.target.closest('.sarr'); if (sa) { const st = $('.strip', sa.parentElement); st.scrollBy({ left: +sa.dataset.scroll * st.clientWidth * .92, behavior: reduce ? 'instant' : 'smooth' }); return; }
    const pb = e.target.closest('.ph-btn[data-set]'); if (pb) { openLb(pb.dataset.set, +pb.dataset.i); return; }
    const pl = e.target.closest('[data-gig]'); if (pl) { openGig(pl.dataset.gig); return; }
    const v = e.target.closest('[data-vid]'); if (v) { e.preventDefault(); openVid(v.dataset.vid, v.dataset.title); return; }
  });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { sizeSky(); layoutVoyage(); buildRail(); buildConstellation(); lastY = -1; }, 200); });
  addEventListener('popstate', route);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="/"]'); if (!a || a.target || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const url = new URL(a.href, location.origin); if (url.origin !== location.origin) return;
    const p = url.pathname.replace(/^\/+|\/+$/g, ''); if (p && !PAGES.includes(p)) return;
    e.preventDefault(); if (url.pathname !== location.pathname) history.pushState(null, '', url.pathname + url.hash); route(); if (url.hash) { const el = $(url.hash); if (el) setTimeout(() => el.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' }), 60); } return;
  });
  $('#lang').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; lang = b.dataset.l; try { localStorage.setItem('cb-lang', lang); } catch (x) {} render(true); });
  $('#burger').addEventListener('click', () => setMenu(!$('#links').classList.contains('open')));
  document.addEventListener('click', e => { const k = e.target.closest('[data-skip]'); if (!k) return; const el = $(k.dataset.skip); if (el) el.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' }); });
fetch('data/data.json').then(r => r.json()).then(d => { if (d.settings && d.settings.analytics_token) { const a = document.createElement('script'); a.defer = true; a.src = 'https://static.cloudflareinsights.com/beacon.min.js'; a.dataset.cfBeacon = JSON.stringify({ token: d.settings.analytics_token }); document.head.appendChild(a); } ['members', 'music', 'gigs'].forEach(k => d[k] = (d[k] || []).filter(x => !x.draft)); D = d; sizeSky(); route(); requestAnimationFrame(frame); });
}
boot();
})();
