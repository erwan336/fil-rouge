/* =====================================================================
   PAGE D'ACCUEIL « APPLICATION » (portail)
   - onglets en bas : Accueil · Jeux · Carte · Lignes · Compte
   - recherche « Où allez-vous ? » → itinéraire (js/sotra.js)
   - raccourcis : bus, itinéraire, vie quotidienne, pharmacies, santé…
   - prochains départs (bus simulés)
   - connexion Google / Facebook avec Firebase, active dès que
     CONFIG.firebase est rempli dans js/config.js
   ===================================================================== */
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const st = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* rien */ } } };
  const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
  const IC = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.3-3.6 4.2-5.4 7.5-5.4s6.2 1.8 7.5 5.4"/>',
    home: '<path d="M4 11 12 4l8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z"/>',
    map: '<path d="m9 4-5 2v14l5-2 6 2 5-2V4l-5 2z"/><path d="M9 4v14M15 6v14"/>',
    bus: '<rect x="5" y="3.5" width="14" height="14" rx="3"/><path d="M5 10.5h14M8.5 17.5v2.5M15.5 17.5v2.5"/><circle cx="8.5" cy="14" r=".6" fill="currentColor"/><circle cx="15.5" cy="14" r=".6" fill="currentColor"/>',
    minibus: '<path d="M3 16V8.5A2.5 2.5 0 0 1 5.5 6h10l5 5v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 11h17M8 6v5M13 6v5"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="16.5" cy="17.5" r="1.6"/>',
    game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.5" r=".9" fill="currentColor"/><circle cx="17.5" cy="13.8" r=".9" fill="currentColor"/>',
    route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16"/>',
    pin: '<path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    cross: '<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z"/>',
    health: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/><path d="M12 10.5v5M9.5 13h5"/>',
    basket: '<path d="M4 10h16l-1.6 9a1 1 0 0 1-1 .8H6.6a1 1 0 0 1-1-.8z"/><path d="m8.5 10 3.5-6 3.5 6M10 14v3M14 14v3"/>',
    boat: '<path d="M3 15.5h18l-2.4 3.6a1 1 0 0 1-.8.4H6.2a1 1 0 0 1-.8-.4z"/><path d="M6 15.5V11h12v4.5M9 11V7.5h6V11"/><path d="M2.5 21c1.6 0 1.6-.8 3.2-.8"/>',
    station: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6M4 20h16"/>',
    school: '<path d="m2.5 9 9.5-5 9.5 5-9.5 5z"/><path d="M6.5 11v5c1.5 1.6 3.4 2.4 5.5 2.4s4-.8 5.5-2.4v-5"/>',
    live: '<path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M6 6a8.5 8.5 0 0 0 0 12M18 6a8.5 8.5 0 0 1 0 12"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
    chev: '<path d="m9 5 7 7-7 7"/>',
    locate: '<path d="m20.5 3.5-17 7.4 7.3 2 2 7.3z"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    out: '<path d="M14 4h4.5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H14M10 16l-4-4 4-4M6 12h9"/>'
  };
  const ic = (k, extra) => svg(IC[k], extra);
  const GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const FB = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1877F2"/><path fill="#fff" d="M13.4 21v-6.9h2.3l.4-2.7h-2.7V9.7c0-.8.2-1.3 1.3-1.3h1.4V6c-.2 0-1.1-.1-2.1-.1-2.1 0-3.5 1.3-3.5 3.6v2h-2.3v2.7h2.3V21z"/></svg>';

  const QUICK = [
    { k: 'bus', label: 'Bus SOTRA', c: '#f07b1d', go: () => AQ_SOTRA.open() },
    { k: 'route', label: 'Itinéraire', c: '#1673e6', go: () => AQ_SOTRA.open('') },
    { k: 'pin', label: 'Vie quotidienne', c: '#a8612b', go: () => AQ_VILLE() },
    { k: 'cross', label: 'Pharmacies', c: '#1f9d55', go: () => AQ_VILLE('pharmacie') },
    { k: 'health', label: 'Santé', c: '#d63c2e', go: () => AQ_VILLE('sante') },
    { k: 'basket', label: 'Marchés', c: '#e08a1e', go: () => AQ_VILLE('marche') },
    { k: 'school', label: 'Écoles', c: '#2a7fc0', go: () => AQ_VILLE('ecole') },
    { k: 'boat', label: 'Bateaux-bus', c: '#0f8fb8', go: () => AQ_VILLE('port') }
  ];
  const GAMES = [
    { m: 'find', t: 'Trouve la commune', s: "Un nom s'affiche : touche la bonne commune.", c: '#f07b1d' },
    { m: 'race', t: "Grand Prix d'Abidjan", s: 'Course de karts sur deux circuits, dans les vraies rues.', c: '#d63c2e' },
    { m: 'sky', t: 'Survol en avion', s: "Décolle de l'aéroport, devine le quartier survolé.", c: '#1673e6' },
    { m: 'mission', t: 'Missions', s: "Retrouve un lieu célèbre à l'aide des pistes.", c: '#1f9d55' },
    { m: 'explore', t: 'Explorer', s: 'Carte libre, fiches et mesures de distance.', c: '#a8612b' }
  ];
  const PINS = [['Yopougon', 24, 67], ['Plateau', 46, 47], ['Cocody', 66, 12], ['Adjamé', 44, 20], ['Marcory', 60, 46], ['Port-Bouët', 86, 68], ['Koumassi', 82, 52]];

  const el = document.createElement('section'); el.className = 'pt'; el.id = 'portail';
  el.innerHTML = `
  <div class="pt-app">
    <header class="pt-head">
      <div><p class="pt-kick">À la découverte d'<b>Abidjan</b></p><h1 id="ptTitle">Accueil</h1><p class="pt-hello" id="ptHello">Akwaba !</p></div>
      <button class="pt-round" id="ptAv" aria-label="Mon compte">${ic('user')}</button>
    </header>

    <div class="pt-tab" data-tab="home">
      <div class="pt-col">
        <form class="pt-search" id="ptSearch" role="search"><span>${ic('search')}</span><input id="ptQ" type="search" placeholder="Où allez-vous ?" autocomplete="off" aria-label="Où allez-vous ?"><button type="submit" aria-label="Chercher l'itinéraire">${ic('chev')}</button></form>
        <button class="pt-map" id="ptMap" aria-label="Ouvrir la carte">
          <img src="img/apercu.jpg" alt="Carte d'Abidjan avec les lignes de bus" loading="eager">
          ${PINS.map(([n, x, y]) => `<span class="pt-pin" style="left:${x}%;top:${y}%"><i>${ic('bus')}</i></span>`).join('')}
          <span class="pt-me" style="left:52%;top:58%"></span>
          <span class="pt-loc">${ic('locate')}</span>
        </button>
      </div>
      <div class="pt-col">
        <h2>Raccourcis</h2>
        <div class="pt-quick">${QUICK.map((q, i) => `<button data-q="${i}"><i style="--c:${q.c}">${ic(q.k)}</i><span>${q.label}</span></button>`).join('')}</div>
        <div class="pt-h2"><h2>Prochains départs</h2><button id="ptAll">Tout voir ${ic('chev')}</button></div>
        <ul class="pt-deps" id="ptDeps"><li class="pt-empty">Chargement des lignes…</li></ul>
        <p class="pt-note">Départs simulés d'après les vraies lignes : pas encore de position réelle des bus.</p>
      </div>
    </div>

    <div class="pt-tab" data-tab="jeux" hidden>
      <h2>Nos jeux</h2>
      <ul class="pt-games">${GAMES.map(g => `<li><button data-m="${g.m}"><i style="--c:${g.c}">${ic(g.m === 'race' ? 'route' : g.m === 'explore' ? 'map' : g.m === 'mission' ? 'star' : g.m === 'sky' ? 'locate' : 'pin')}</i><span><b>${g.t}</b><small>${g.s}</small><em data-best="${g.m}"></em></span>${ic('chev')}</button></li>`).join('')}</ul>
    </div>

    <div class="pt-tab" data-tab="compte" hidden>
      <div class="pt-acc" id="ptAcc"></div>
    </div>

    <nav class="pt-nav" aria-label="Navigation">
      <button data-nav="home" class="on">${ic('home')}<span>Accueil</span></button>
      <button data-nav="jeux">${ic('game')}<span>Jeux</span></button>
      <button data-nav="carte">${ic('map')}<span>Carte</span></button>
      <button data-nav="lignes">${ic('bus')}<span>Lignes</span></button>
      <button data-nav="compte">${ic('user')}<span>Compte</span></button>
    </nav>
  </div>`;
  document.body.appendChild(el);
  const $p = s => el.querySelector(s);

  /* ---------- ouvrir / fermer ---------- */
  const whenMap = f => { if (typeof mapReady !== 'undefined' && mapReady) f(); else map.once('load', () => setTimeout(f, 150)); };
  function hide(then) { el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 260); document.body.classList.remove('pt-on'); if (then) whenMap(then); }
  function show() { el.hidden = false; document.body.classList.add('pt-on'); tab('home'); deps(); }
  window.AQ_PORTAIL = { show, hide };
  const brand = document.getElementById('homeBtn'); if (brand) brand.addEventListener('click', () => setTimeout(show, 50));

  function tab(t) {
    el.querySelectorAll('.pt-tab').forEach(x => { x.hidden = x.dataset.tab !== t; });
    el.querySelectorAll('.pt-nav button').forEach(b => b.classList.toggle('on', b.dataset.nav === t));
    $p('#ptTitle').textContent = t === 'jeux' ? 'Jeux' : t === 'compte' ? 'Compte' : 'Accueil';
    if (t === 'jeux') el.querySelectorAll('[data-best]').forEach(e => { const b = +st.get('aq-best-' + (typeof CITY !== 'undefined' ? CITY.best : '') + e.dataset.best) || 0; e.textContent = b ? `Record : ${b} pt` : ''; });
    if (t === 'compte') paintAcc();
    el.scrollTop = 0;
  }
  el.querySelector('.pt-nav').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    const n = b.dataset.nav;
    if (n === 'carte') hide(); else if (n === 'lignes') hide(() => AQ_SOTRA.open()); else tab(n); });
  $p('#ptAv').onclick = () => tab('compte');
  $p('#ptMap').onclick = () => hide();
  $p('#ptAll').onclick = () => hide(() => AQ_SOTRA.open());
  $p('#ptSearch').onsubmit = e => { e.preventDefault(); const q = $p('#ptQ').value.trim(); hide(() => AQ_SOTRA.open(q)); };
  el.querySelector('.pt-quick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) hide(QUICK[+b.dataset.q].go); });
  el.querySelector('.pt-games').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    hide(() => { const m = document.querySelector(`.mode[data-mode=${b.dataset.m}]`); if (m) m.click(); }); });

  /* ---------- prochains départs (simulés à partir des vraies lignes) ---------- */
  let lines = null;
  async function deps() {
    const box = $p('#ptDeps');
    if (!lines) { try { lines = await AQ_SOTRA.lines(); } catch (e) { box.innerHTML = '<li class="pt-empty">Lignes indisponibles pour le moment.</li>'; return; } }
    const now = Date.now() / 60000, slot = Math.floor(now / 10);
    const pick = [0, 1, 2].map(k => (slot * 7 + k * 37) % lines.length);
    const wait = (i, per) => Math.max(1, Math.round(per - ((now + i * 3.7) % per)));
    const rows = pick.map((li, k) => ({ li, ref: lines[li].ref || '?', to: (lines[li].name || '').split(/\s*(?:→|=>|->|-)\s*/).pop() || 'Abidjan', m: wait(li, 12 + k * 3), c: ['#f07b1d', '#1673e6', '#7a4fc9'][k] }));

    const g = { gbaka: true, ref: 'Gbaka', to: 'Adjamé – Yopougon', m: wait(5, 9), c: '#1f9d55' };
    rows.push(g); rows.sort((a, b) => a.m - b.m);
    box.innerHTML = rows.map(r => `<li><button ${r.gbaka ? 'data-g="1"' : `data-l="${r.li}"`}><span class="pt-ty">${ic(r.gbaka ? 'minibus' : 'bus')}</span>
      <span class="pt-ref" style="--c:${r.c}">${esc(r.ref)}</span><span class="pt-to"><b>${r.gbaka ? 'Gbaka' : 'Bus'}</b><small>${esc(r.to)}</small></span>
      <span class="pt-min">${r.m} min ${ic('live')}</span></button></li>`).join('');
  }
  $p('#ptDeps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.l != null) hide(() => AQ_SOTRA.line(+b.dataset.l)); else hide(() => AQ_VILLE('gare')); });
  setInterval(() => { if (!el.hidden) deps(); }, 30000);

  /* ---------- compte : Google / Facebook (Firebase) ou invité ---------- */
  const FBC = typeof CONFIG !== 'undefined' && CONFIG.firebase && CONFIG.firebase.apiKey ? CONFIG.firebase : null;
  let user = null, auth = null, busy = false;
  const guest = () => st.get('aq-pseudo') || '';
  function hello() {
    const n = user ? (user.displayName || '').split(' ')[0] : guest();
    $p('#ptHello').textContent = n ? `Akwaba, ${n} !` : 'Akwaba !';
    $p('#ptAv').innerHTML = user && user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : n ? `<b>${esc(n[0].toUpperCase())}</b>` : ic('user');
  }
  function loadScript(src) { return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  async function fbInit() {
    if (auth || !FBC) return auth;
    const v = 'https://www.gstatic.com/firebasejs/10.12.2/';
    await loadScript(v + 'firebase-app-compat.js'); await loadScript(v + 'firebase-auth-compat.js');
    firebase.initializeApp(FBC); auth = firebase.auth(); auth.languageCode = 'fr';
    auth.onAuthStateChanged(u => { user = u; hello(); if (!el.querySelector('[data-tab=compte]').hidden) paintAcc(); });
    auth.getRedirectResult().catch(() => { /* rien */ });
    return auth;
  }
  async function signIn(kind) {
    const msg = $p('#ptMsg');
    if (!FBC) { msg.textContent = `La connexion ${kind === 'google' ? 'Google' : 'Facebook'} sera active dès que le site sera relié à Firebase. En attendant, continuez sans compte.`; return; }
    if (busy) return; busy = true; msg.textContent = 'Connexion…';
    try {
      await fbInit();
      const p = kind === 'google' ? new firebase.auth.GoogleAuthProvider() : new firebase.auth.FacebookAuthProvider();
      try { await auth.signInWithPopup(p); } catch (e) { if (/popup/.test(e.code || '')) await auth.signInWithRedirect(p); else throw e; }
      msg.textContent = '';
    } catch (e) { msg.textContent = /closed|cancel/.test(e.code || '') ? 'Connexion annulée.' : 'Connexion impossible pour le moment.'; }
    busy = false;
  }
  function paintAcc() {
    const box = $p('#ptAcc');
    if (user) {
      box.innerHTML = `<div class="pt-me-card">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<b>${esc((user.displayName || '?')[0])}</b>`}
        <div><h2>${esc(user.displayName || 'Mon compte')}</h2><p>Connecté avec ${esc((user.providerData[0] || {}).providerId === 'facebook.com' ? 'Facebook' : 'Google')}</p></div></div>
        <button class="pt-btn pt-quiet" id="ptOut">${ic('out')}Se déconnecter</button>`;
      $p('#ptOut').onclick = () => auth && auth.signOut();
      return;
    }
    const g = guest();
    box.innerHTML = `<div class="pt-login">
      <span class="pt-logo">${ic('pin')}</span>
      <h2>${g ? `Bonjour ${esc(g)}` : 'Bienvenue'}</h2>
      <p>Connectez-vous pour retrouver vos trajets et vos records sur tous vos appareils.</p>
      <button class="pt-btn pt-g" data-p="google">${GOOGLE}Continuer avec Google</button>
      <button class="pt-btn pt-f" data-p="facebook">${FB}Continuer avec Facebook</button>
      <p class="pt-msg" id="ptMsg" role="status"></p>
      <div class="pt-or"><span>ou</span></div>
      <form id="ptGuest" class="pt-guest"><input id="ptName" maxlength="24" placeholder="Votre prénom" value="${esc(g)}" aria-label="Votre prénom"><button class="pt-btn pt-quiet" type="submit">Continuer sans compte</button></form>
      <p class="pt-legal">Le site ne voit jamais votre mot de passe : la connexion se fait directement chez Google ou Facebook.</p></div>`;
    box.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => signIn(b.dataset.p); });
    $p('#ptGuest').onsubmit = e => { e.preventDefault(); st.set('aq-pseudo', $p('#ptName').value.trim()); hello(); tab('home'); };
  }
  if (FBC) fbInit().catch(() => { /* hors ligne */ });

  /* ---------- démarrage : la page d'accueil s'ouvre en premier (sauf lien direct #carte) ---------- */
  hello();
  if (location.hash === '#carte') el.hidden = true; else show();
})();
