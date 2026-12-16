/* =====================================================================
   PAGE D'ACCUEIL « APPLICATION » (portail)
   - pleine page sur ordinateur : barre du haut avec onglets illustrés,
     grande recherche, rangées de cartes (communes, jeux), départs ;
   - sur téléphone : même contenu en colonne, barre d'onglets en bas ;
   - icônes illustrées originales (dessinées pour le site) ;
   - connexion Google / Facebook avec Firebase, active dès que
     CONFIG.firebase est rempli dans js/config.js
   ===================================================================== */
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const st = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* rien */ } } };
  const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const L = { search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', chev: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m15 5-7 7 7 7"/>',
    live: '<path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>', locate: '<path d="m20.5 3.5-17 7.4 7.3 2 2 7.3z"/>',
    out: '<path d="M14 4h4.5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H14M10 16l-4-4 4-4M6 12h9"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>' };

  /* ---------- icônes illustrées (dégradés partagés, ombre douce) ---------- */
  const G = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${G('pgO', '#ffb35e', '#e5600b')}${G('pgG', '#63d690', '#178443')}${G('pgB', '#74b8ff', '#1559d1')}${G('pgR', '#ff7d6d', '#cc2a20')}
    ${G('pgY', '#ffe680', '#eea316')}${G('pgS', '#effaff', '#93c9ef')}${G('pgW', '#ffffff', '#d9e1ea')}${G('pgK', '#56626e', '#1b242d')}
    ${G('pgP', '#b9a2ff', '#6546cf')}${G('pgN', '#e8ae72', '#94531f')}${G('pgT', '#86e0f4', '#168cb6')}${G('pgL', '#b9e38a', '#4d9b2f')}</defs></svg>`;
  const SH = '<ellipse cx="32" cy="58" rx="19" ry="3.6" fill="#3b2a18" opacity=".16"/>';
  const HI = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" opacity=".38"/>`;
  const ILL = {
    bus: `${SH}<rect x="13" y="9" width="38" height="41" rx="9" fill="url(#pgO)"/>${HI(16, 11, 32, 5, 2.5)}<rect x="17" y="19" width="30" height="15" rx="3.5" fill="url(#pgS)"/><path d="M19 22l7 10M30 21l6 11" stroke="#fff" stroke-width="2" opacity=".7"/><circle cx="21" cy="42" r="3.2" fill="#fff4b8"/><circle cx="43" cy="42" r="3.2" fill="#fff4b8"/><rect x="27" y="40.5" width="10" height="3" rx="1.5" fill="#8a3a07" opacity=".45"/><rect x="16" y="48" width="8" height="8" rx="2.5" fill="url(#pgK)"/><rect x="40" y="48" width="8" height="8" rx="2.5" fill="url(#pgK)"/><rect x="9" y="20" width="4" height="8" rx="2" fill="url(#pgK)"/><rect x="51" y="20" width="4" height="8" rx="2" fill="url(#pgK)"/>`,
    gbaka: `${SH}<path d="M6 44V25a7 7 0 0 1 7-7h29l14 13v13a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="url(#pgG)"/>${HI(10, 20, 30, 3, 1.5)}<path d="M11 24h9v9h-9zM23 24h9v9h-9zM35 24h7l8 9H35z" fill="url(#pgS)"/><rect x="6" y="37" width="50" height="3" fill="#fff" opacity=".55"/><circle cx="17" cy="48" r="6" fill="url(#pgK)"/><circle cx="17" cy="48" r="2.2" fill="#c9d2da"/><circle cx="45" cy="48" r="6" fill="url(#pgK)"/><circle cx="45" cy="48" r="2.2" fill="#c9d2da"/><rect x="52" y="38" width="4" height="3" rx="1" fill="#fff4b8"/>`,
    route: `${SH}<path d="M8 14l16-5 16 5 16-5v39l-16 5-16-5-16 5z" fill="url(#pgW)"/><path d="M24 9v39l16 5V14z" fill="#c8d3de"/><path d="M14 44c6-2 4-12 12-14s12 4 18-6" fill="none" stroke="#e5600b" stroke-width="3" stroke-dasharray="4 3" stroke-linecap="round"/><path d="M46 8a7 7 0 0 1 7 7c0 5-7 12-7 12s-7-7-7-12a7 7 0 0 1 7-7z" fill="url(#pgR)"/><circle cx="46" cy="15" r="2.6" fill="#fff"/><circle cx="14" cy="44" r="3" fill="#1559d1"/>`,
    vie: `${SH}<path d="M32 5c11 0 19 8 19 18.5C51 37 32 55 32 55S13 37 13 23.5C13 13 21 5 32 5z" fill="url(#pgR)"/>${HI(20, 9, 12, 5, 2.5)}<path d="M22 25l10-8 10 8v11H22z" fill="#fff"/><rect x="29" y="29" width="6" height="7" rx="1" fill="#cc2a20"/><path d="M20 26l12-10 12 10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    pharma: `${SH}<path d="M26 10h14v14h14v14H40v14H26V38H12V24h14z" fill="#0f6b34" transform="translate(3 3)"/><path d="M24 8h14v14h14v14H38v14H24V36H10V22h14z" fill="url(#pgG)"/>${HI(26, 10, 10, 4, 2)}<path d="M28 24v10M23 29h10" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`,
    sante: `${SH}<rect x="12" y="18" width="40" height="36" rx="3" fill="url(#pgW)"/><rect x="22" y="8" width="20" height="14" rx="3" fill="url(#pgW)"/><path d="M29.5 10.5h5v3.5H38v5h-3.5v3.5h-5V19H26v-5h3.5z" fill="url(#pgR)"/>${[17, 27, 37].map(x => `<rect x="${x}" y="27" width="7" height="6" rx="1.3" fill="url(#pgS)"/><rect x="${x}" y="37" width="7" height="6" rx="1.3" fill="url(#pgS)"/>`).join('')}<rect x="27" y="45" width="10" height="9" rx="1.5" fill="url(#pgB)"/><rect x="12" y="18" width="40" height="4" fill="#cc2a20" opacity=".8"/>`,
    marche: `${SH}<circle cx="23" cy="24" r="8" fill="url(#pgO)"/><circle cx="35" cy="21" r="8" fill="url(#pgR)"/><circle cx="43" cy="27" r="7" fill="url(#pgL)"/><path d="M35 13c1-3 4-4 6-3" stroke="#178443" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M8 29h48l-5 22a4 4 0 0 1-4 3H17a4 4 0 0 1-4-3z" fill="url(#pgN)"/><path d="M8 29h48v5H8z" fill="#b8702f"/><path d="M20 37l2 12M32 37v12M44 37l-2 12" stroke="#fff" stroke-width="2.2" opacity=".45" stroke-linecap="round"/>`,
    ecole: `${SH}<rect x="12" y="38" width="40" height="8" rx="2" fill="url(#pgB)"/><rect x="15" y="46" width="36" height="8" rx="2" fill="url(#pgR)"/><rect x="12" y="38" width="40" height="2.5" fill="#fff" opacity=".4"/><path d="M32 8l26 11-26 11L6 19z" fill="url(#pgK)"/><path d="M18 24v8c4 4 9 5 14 5s10-1 14-5v-8l-14 6z" fill="#2c3742"/><path d="M52 21v12" stroke="url(#pgY)" stroke-width="2.6" stroke-linecap="round"/><circle cx="52" cy="35" r="3" fill="url(#pgY)"/>${HI(22, 12, 14, 3, 1.5)}`,
    bateau: `${SH}<rect x="22" y="14" width="18" height="12" rx="2.5" fill="url(#pgW)"/><rect x="25" y="17" width="5" height="5" rx="1" fill="url(#pgS)"/><rect x="32" y="17" width="5" height="5" rx="1" fill="url(#pgS)"/><rect x="28" y="8" width="4" height="7" fill="url(#pgO)"/><path d="M8 27h48l-7 15H15z" fill="url(#pgW)"/><path d="M10 31h44l-2 4H12z" fill="url(#pgB)"/><path d="M4 47c5 0 5-3 10-3s5 3 10 3 5-3 10-3 5 3 10 3 5-3 10-3 5 3 6 3v8H4z" fill="url(#pgT)"/>`,
    home: `${SH}<path d="M14 30h36v24H14z" fill="url(#pgW)"/><path d="M8 32L32 10l24 22" fill="url(#pgO)"/><path d="M8 32L32 10l24 22" fill="none" stroke="#c4510a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><rect x="27" y="39" width="10" height="15" rx="2" fill="url(#pgN)"/><rect x="17" y="36" width="7" height="7" rx="1.2" fill="url(#pgS)"/><rect x="40" y="36" width="7" height="7" rx="1.2" fill="url(#pgS)"/><rect x="42" y="14" width="5" height="9" fill="#a8612b"/>`,
    jeux: `${SH}<path d="M18 18h28c8 0 12 7 13 17s-2 15-7 15c-4 0-6-4-9-8H21c-3 4-5 8-9 8-5 0-8-5-7-15s5-17 13-17z" fill="url(#pgP)"/>${HI(20, 20, 24, 4, 2)}<path d="M19 27v10M14 32h10" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><circle cx="42" cy="29" r="3" fill="url(#pgY)"/><circle cx="48" cy="35" r="3" fill="url(#pgG)"/><circle cx="36" cy="35" r="3" fill="url(#pgR)"/><circle cx="42" cy="41" r="3" fill="url(#pgB)"/>`,
    carte: `${SH}<circle cx="32" cy="30" r="22" fill="url(#pgT)"/><path d="M18 18c5-3 9 0 12 3s-2 7 2 9 4 8-1 11-9-2-11-6-6-4-6-9 1-6 4-8zM40 12c4 1 9 5 10 10s-4 2-6 6-5-1-6-5 0-10 2-11z" fill="url(#pgL)"/><ellipse cx="25" cy="17" rx="7" ry="3" fill="#fff" opacity=".35" transform="rotate(-25 25 17)"/>`,
    lignes: `${SH}<rect x="8" y="12" width="48" height="38" rx="6" fill="url(#pgW)"/><path d="M14 40c8 0 8-18 18-18s10 14 18 14" fill="none" stroke="#e5600b" stroke-width="3.4" stroke-linecap="round"/><path d="M14 22c10 0 14 18 36 18" fill="none" stroke="#1559d1" stroke-width="3.4" stroke-linecap="round"/>${[[14, 40], [32, 22], [50, 36], [14, 22], [50, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#fff" stroke="#1b242d" stroke-width="2"/>`).join('')}`,
    compte: `${SH}<circle cx="32" cy="30" r="22" fill="url(#pgB)"/><circle cx="32" cy="25" r="8" fill="#fff"/><path d="M17 45c3-7 9-10 15-10s12 3 15 10a22 22 0 0 1-30 0z" fill="#fff"/>${HI(20, 12, 14, 4, 2)}`,
    find: `${SH}<path d="M8 16l14-5 14 5 14-5v34l-14 5-14-5-14 5z" fill="url(#pgL)"/><path d="M22 11v34l14 5V16z" fill="#7fbf55"/><circle cx="36" cy="28" r="11" fill="url(#pgS)" stroke="url(#pgK)" stroke-width="4"/><path d="M44 36l9 9" stroke="url(#pgO)" stroke-width="6" stroke-linecap="round"/>${HI(30, 21, 8, 3, 1.5)}`,
    race: `${SH}<path d="M14 8v48" stroke="url(#pgK)" stroke-width="4" stroke-linecap="round"/><path d="M16 10h34l-6 10 6 10H16z" fill="#fff"/>${[0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(c => (r + c) % 2 ? '' : `<rect x="${16 + c * 6.8}" y="${10 + r * 5}" width="6.8" height="5" fill="#1b242d"/>`).join('')).join('')}<path d="M16 10h34l-6 10 6 10H16" fill="none" stroke="#1b242d" stroke-width="1.6"/><rect x="26" y="38" width="28" height="10" rx="4" fill="url(#pgR)"/><circle cx="31" cy="50" r="4" fill="url(#pgK)"/><circle cx="49" cy="50" r="4" fill="url(#pgK)"/><circle cx="40" cy="36" r="4.5" fill="url(#pgY)"/>`,
    sky: `${SH}<path d="M54 12c2 2 0 6-3 9l-8 8 4 20-4 4-9-15-8 8 1 7-3 3-4-8-8-4 3-3 7 1 8-8-15-9 4-4 20 4 8-8c3-3 7-5 9-3z" fill="url(#pgW)"/><path d="M54 12c2 2 0 6-3 9l-8 8-5-5 8-8c3-3 6-6 8-4z" fill="url(#pgB)"/><path d="M43 29l4 20-4 4-4-7zM35 21l-20-4-4 4 7 4z" fill="#c8d3de"/>`,
    mission: `${SH}<path d="M10 28h44v22a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="url(#pgN)"/><path d="M10 28c0-9 8-16 22-16s22 7 22 16z" fill="#b8702f"/><rect x="10" y="27" width="44" height="5" fill="url(#pgY)"/><rect x="28" y="30" width="8" height="10" rx="2" fill="url(#pgY)"/><circle cx="32" cy="35" r="1.6" fill="#7a3d10"/><path d="M46 8l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="url(#pgY)"/>`,
    explore: `${SH}<circle cx="32" cy="30" r="23" fill="url(#pgN)"/><circle cx="32" cy="30" r="18" fill="url(#pgW)"/><path d="M32 14l5 16H27z" fill="url(#pgR)"/><path d="M32 46l-5-16h10z" fill="#9aa7b4"/><circle cx="32" cy="30" r="3" fill="#1b242d"/><path d="M32 13v3M32 44v3M15 30h3M46 30h3" stroke="#1b242d" stroke-width="2" stroke-linecap="round"/>`
  };
  const PNG = ['bus', 'route', 'pharma', 'sante', 'marche', 'bateau', 'ecole', 'home', 'jeux', 'carte', 'find', 'sky', 'mission', 'race'];   // icônes fournies (Icons8) : bus, itinéraire, pharmacie, hôpital, marché, bateau, école
  const ill = k => PNG.includes(k) ? `<img class="ill" src="img/${k}-96.png" alt="" width="96" height="96">`
    : `<svg class="ill" viewBox="0 0 64 64" aria-hidden="true">${ILL[k]}</svg>`;

  const QUICK = [
    { k: 'bus', label: 'Transports', sub: 'Bus, gbaka, bateaux', go: () => AQ_SOTRA.open() },
    { k: 'route', label: 'Itinéraire', sub: 'Bus, gbaka, taxi', go: () => AQ_SOTRA.open('') },
    { k: 'gbaka', label: 'Gbaka', sub: 'Gares routières', go: () => AQ_VILLE('gare') },
    { k: 'vie', label: 'Vie quotidienne', sub: 'Tous les services', go: () => AQ_VILLE('aucun') },
    { k: 'pharma', label: 'Pharmacies', sub: 'Près de chez vous', near: ['pharmacie'], go: () => AQ_VILLE('pharmacie') },
    { k: 'sante', label: 'Santé', sub: 'Hôpitaux, cliniques', near: ['sante'], go: () => AQ_VILLE('sante') },
    { k: 'marche', label: 'Marchés', sub: 'Grands marchés', near: ['marche'], go: () => AQ_VILLE('marche') },
    { k: 'ecole', label: 'Écoles', sub: 'Écoles, universités', near: ['ecole', 'univ'], go: () => AQ_VILLE('ecole') },
    { k: 'bateau', label: 'Bateaux-bus', sub: 'Sur la lagune', go: () => AQ_VILLE('port') }
  ];
  const AU = (typeof CONFIG !== 'undefined' && CONFIG.auteur) || {};
  const AUTHOR_LINKS = [
    AU.linkedin && `<a class="pt-author-b pt-li" href="${AU.linkedin}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H9z"/></svg>LinkedIn</a>`,
    AU.portfolio && `<a class="pt-author-b" href="${AU.portfolio}" target="_blank" rel="noopener"><img src="img/portfolio-96.png" alt="" width="22" height="22">Portfolio</a>`
  ].filter(Boolean).join('') || '<span class="pt-author-soon">Liens bientôt disponibles.</span>';
  const GAMES = [
    { m: 'find', k: 'find', t: 'Trouve la commune', s: "Un nom s'affiche : touche la bonne commune.", bg: '#ffe2c4,#ffb877' },
    { m: 'race', k: 'race', t: "Grand Prix d'Abidjan", s: 'Course de voitures sur quatre circuits, dans les vraies rues, jusqu’à la Basilique de Yamoussoukro.', bg: '#ffd6d1,#ff8f80' },
    { m: 'mission', k: 'mission', t: 'Missions', s: "Retrouve un lieu célèbre à l'aide des pistes.", bg: '#fff1c2,#ffd166' },
    { m: 'explore', k: 'explore', t: 'Explorer', s: 'Carte libre, fiches et mesures de distance.', bg: '#dff3d3,#a9dc8c' }
  ];
  const TABS = [['home', 'Accueil'], ['jeux', 'Jeux'], ['carte', 'Carte'], ['lignes', 'Lignes'], ['compte', 'Compte']];
  const PINS = [[24, 67], [46, 47], [66, 12], [44, 20], [60, 46], [86, 68], [82, 52]];
  const slug = n => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, '-');
  const coms = () => (typeof COMS !== 'undefined' && typeof CITY !== 'undefined' && /abidjan/i.test(CITY.name || '')) ? COMS.slice() : [];
  const gcard = g => `<button class="pt-gcard" data-m="${g.m}"><span class="pt-cover" style="background:linear-gradient(135deg,${g.bg})">${ill(g.k)}</span><b>${g.t}</b><small>${g.s}</small><em data-best="${g.m}"></em></button>`;

  const el = document.createElement('section'); el.className = 'pt'; el.id = 'portail';
  el.innerHTML = `${DEFS}
  <header class="pt-top">
    <div class="pt-brand"><span class="pt-logo-s" data-logo></span><span><em>À la découverte d'</em><b>Abidjan</b></span></div>
    <nav class="pt-cats" aria-label="Rubriques">${TABS.slice(0, 4).map(([t, l]) => `<button data-nav="${t}">${ill(t === 'home' ? 'home' : t)}<span>${l}</span></button>`).join('')}</nav>
    <div class="pt-right"><span class="pt-hello" id="ptHello">Akwaba !</span><button class="pt-round pt-theme pt-lamp" id="ptTheme" aria-label="Mode sombre"></button><button class="pt-round" id="ptAv" aria-label="Mon compte"></button></div>
  </header>
  <div class="pt-hero">
    <div class="pt-intro">
      <p class="pt-kick2"><span class="pt-flag" aria-hidden="true"><i></i><i></i><i></i></span>Guide gratuit · Côte d'Ivoire</p>
      <p class="pt-display" role="heading" aria-level="1">Se déplacer à Abidjan, <em>simplement.</em></p>
      <p class="pt-lede">Gbaka, wôrô-wôrô, bus SOTRA ou bateau-bus : dites-nous où vous allez, on vous montre comment y aller. Besoin d'une pharmacie ou d'un marché ? On trouve le plus proche.</p>
    </div>
    <h1 class="pt-h1" id="ptTitle">Accueil</h1>
    <form class="pt-search" id="ptSearch" role="search">
      <div class="pt-fld"><label for="ptFrom"><small>Départ</small></label><input id="ptFrom" type="search" placeholder="Ma position, adresse, lieu…" autocomplete="off"><ul class="pt-sug" id="ptFromL" role="listbox"></ul></div>
      <span class="pt-sep"></span>
      <div class="pt-fld"><label for="ptQ"><small>Destination</small></label><input id="ptQ" type="search" placeholder="Où allez-vous ?" autocomplete="off"><ul class="pt-sug" id="ptQL" role="listbox"></ul></div>
      <button type="submit" aria-label="Chercher l'itinéraire">${line(L.search)}<span>Chercher</span></button>
    </form>
  </div>

  <main class="pt-main">
    <div class="pt-tab" data-tab="home">
      <section><div class="pt-row-h"><h2>Que souhaitez-vous faire ?</h2></div>
        <div class="pt-quick">${QUICK.map((q, i) => `<button data-q="${i}">${ill(q.k)}<b>${q.label}</b><small>${q.sub}</small></button>`).join('')}</div></section>

      <section class="pt-coms-s"><div class="pt-row-h"><h2>Communes à découvrir</h2><span class="pt-arrows"><button data-scroll="-1" aria-label="Précédent">${line(L.back)}</button><button data-scroll="1" aria-label="Suivant">${line(L.chev)}</button></span></div>
        <p class="pt-sec-sub">Dix communes, dix ambiances. Touchez-en une pour la découvrir sur la carte.</p>
        <div class="pt-strip" id="ptComs"></div></section>

      <section class="pt-duo">
        <div><div class="pt-row-h"><h2>La carte en 3D</h2></div>
          <p class="pt-sec-sub">Bâtiments en relief, routes, lignes de bus et lieux utiles. Touchez pour explorer.</p>
          <button class="pt-map" id="ptMap" aria-label="Ouvrir la carte"><img src="img/apercu-sombre.jpg" alt="Carte d'Abidjan en mode sombre" loading="lazy">${PINS.map(([x, y]) => `<span class="pt-pin" style="left:${x}%;top:${y}%"><i>${ill('bus')}</i></span>`).join('')}<span class="pt-loc">${line(L.locate)}</span></button></div>
        <div><div class="pt-row-h"><h2>Prochains départs <small class="pt-fict">exemples fictifs</small></h2><button class="pt-link" id="ptAll">Tout voir ${line(L.chev)}</button></div>
          <ul class="pt-deps" id="ptDeps"><li class="pt-empty">Chargement des lignes…</li></ul>
          <p class="pt-note">Horaires fictifs, donnés en exemple sur les vraies lignes : ce ne sont pas les passages réels des bus.</p></div>
      </section>

      <section><div class="pt-row-h"><h2>Nos jeux</h2><button class="pt-link" data-go="jeux">Tout voir ${line(L.chev)}</button></div>
        <div class="pt-strip pt-games-s">${GAMES.map(gcard).join('')}</div></section>

      <section class="pt-sugg"><div class="pt-row-h"><h2>Une idée, une erreur ?</h2></div>
        <div class="pt-sugg-row">
        <form id="ptSugg" class="pt-sugg-f">
          <p>Un bug, une idée, un lieu qui manque sur la carte ? Écrivez-nous : on lit tous les messages.</p>
          <textarea name="message" required maxlength="1500" rows="4" placeholder="Votre message…" aria-label="Votre message"></textarea>
          <div class="pt-sugg-who" role="radiogroup" aria-label="Signer le message">
            <label><input type="radio" name="qui" value="anonyme" checked> Rester anonyme</label>
            <label><input type="radio" name="qui" value="nom"> Donner mon nom</label>
          </div>
          <div class="pt-sugg-id" hidden><input name="nom" maxlength="80" placeholder="Votre nom" aria-label="Votre nom"><input name="contact" maxlength="120" placeholder="Téléphone ou e-mail (facultatif)" aria-label="Téléphone ou e-mail"></div>
          <p class="pt-sugg-hp" hidden><label>Ne pas remplir <input name="bot-field"></label></p>
          <button type="submit" class="pt-sugg-go">Envoyer</button>
          <p class="pt-sugg-ok" role="status" aria-live="polite"></p>
        </form>
        <aside class="pt-author" aria-label="Contacter l'auteur">
          <p class="pt-author-k">L'auteur</p>
          <p class="pt-author-t">Ce projet est personnel. Une collaboration, une question, un retour plus long ? Écrivez-moi directement.</p>
          <div class="pt-author-l">${AUTHOR_LINKS}</div>
        </aside>
        </div></section>
      <p class="pt-copy">© 2026 À la découverte d'Abidjan · Tous droits réservés · <a href="/confidentialite.html" target="_blank" rel="noopener">Confidentialité</a> · <button type="button" class="pt-cook" onclick="window.AQ_COOKIES && AQ_COOKIES()">Cookies</button></p>
    </div>

    <div class="pt-tab" data-tab="jeux" hidden><div class="pt-grid">${GAMES.map(gcard).join('')}</div></div>
    <div class="pt-tab" data-tab="compte" hidden><div class="pt-acc" id="ptAcc"></div></div>
  </main>

  <nav class="pt-nav" aria-label="Navigation">${TABS.map(([t, l]) => `<button data-nav="${t}">${ill(t)}<span>${l}</span></button>`).join('')}</nav>`;
  document.body.appendChild(el);
  if (typeof paintIcons === 'function') paintIcons(el);
  const $p = s => el.querySelector(s);

  /* ---------- ouvrir / fermer ---------- */
  const whenMap = f => { if (typeof mapReady !== 'undefined' && mapReady) f(); else map.once('load', () => setTimeout(f, 150)); };
  function hide(then) { el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 260); document.body.classList.remove('pt-on'); if (then) whenMap(then); }
  function show() {
    // l'accueil présente Abidjan : si la carte affiche une autre ville, on recharge sur Abidjan (sinon chaque clic ramenait à Daloa)
    if (typeof CITY !== 'undefined' && CITY.id !== 'abidjan') { try { sessionStorage.removeItem('aq-city-switch'); } catch (e) { /* rien */ } history.replaceState(null, '', location.pathname + location.search); location.reload(); return; }
    el.hidden = false; document.body.classList.add('pt-on'); tab('home'); deps(); }
  window.AQ_PORTAIL = { show, hide };
  const brand = document.getElementById('homeBtn'); if (brand) brand.addEventListener('click', () => setTimeout(show, 50));

  function tab(t) {
    el.querySelectorAll('.pt-tab').forEach(x => {
      const on = x.dataset.tab === t, was = !x.hidden; x.hidden = !on;
      // changement de rubrique : la nouvelle glisse doucement en place
      if (on && !was && x.animate && !RM()) x.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    });
    el.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === t));
    $p('#ptTitle').textContent = t === 'jeux' ? 'Nos jeux' : t === 'compte' ? 'Mon compte' : 'Accueil';
    el.classList.toggle('pt-sub', t !== 'home');
    el.querySelectorAll('[data-best]').forEach(e => { const b = +st.get('aq-best-' + (typeof CITY !== 'undefined' ? CITY.best : '') + e.dataset.best) || 0; e.textContent = b ? `Record : ${b} pt` : ''; });
    if (t === 'compte') paintAcc();
    el.scrollTop = 0;
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return;
    if (b.dataset.nav) { const n = b.dataset.nav; if (n === 'carte') hide(); else if (n === 'lignes') hide(() => AQ_SOTRA.open()); else tab(n); }
    else if (b.dataset.go) tab(b.dataset.go);
    else if (b.dataset.q != null) { const qk = QUICK[+b.dataset.q]; if (qk.near) nearGo(qk, b); else hide(qk.go); }
    else if (b.dataset.m) hide(() => { const m = document.querySelector(`.mode[data-mode=${b.dataset.m}]`); if (m) m.click(); });
    else if (b.dataset.com) hide(() => { const n = b.dataset.com, s = document.getElementById('comFilter');   // même effet que le filtre « Communes » : elle seule, le reste voilé
      if (s) { s.value = n; s.dispatchEvent(new Event('change')); } else { const c = COMS.find(x => x.name === n); if (c && typeof zoomTo === 'function') zoomTo(c); } });
    else if (b.dataset.scroll) { const s = $p('#ptComs'); s.scrollBy({ left: +b.dataset.scroll * s.clientWidth * .8, behavior: 'smooth' }); }
  });
  $p('#ptAv').onclick = () => tab('compte');
  $p('#ptMap').onclick = () => hide();
  $p('#ptAll').onclick = () => hide(() => AQ_SOTRA.open());
  /* ---------- recherche d'itinéraire directement depuis l'accueil ---------- */
  const pts = { ptFrom: null, ptQ: null }; let sugT = 0;
  const HERE = 'Ma position actuelle';
  const myPos = () => new Promise(ok => { if (!navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition(g => ok([g.coords.longitude, g.coords.latitude]), () => ok(null), { enableHighAccuracy: true, timeout: 8000 }); });
  async function suggest(id) {
    const inp = $p('#' + id), box = $p('#' + id + 'L'), q = inp.value.trim(); pts[id] = null;
    const here = id === 'ptFrom' ? `<li><button type="button" data-here="1">${line(L.locate)}${HERE}</button></li>` : '';
    if (q.length < 2) { box.innerHTML = here; return; }
    box.innerHTML = here + '<li class="pt-sug-wait">Recherche…</li>';
    let list = []; try { list = await AQ_SOTRA.suggest(q); } catch (e) { /* hors ligne */ }
    if (inp.value.trim() !== q) return;                     // l'utilisateur a continué à taper
    box._list = list;
    box.innerHTML = here + (list.map((x, i) => `<li><button type="button" data-i="${i}"><em>${esc(x.type)}</em>${esc(x.label)}</button></li>`).join('') || '<li class="pt-sug-wait">Aucun lieu trouvé</li>');
  }
  ['ptFrom', 'ptQ'].forEach(id => {
    const inp = $p('#' + id), box = $p('#' + id + 'L');
    inp.addEventListener('input', () => { clearTimeout(sugT); sugT = setTimeout(() => suggest(id), 300); });
    inp.addEventListener('focus', () => { if (!inp.value) suggest(id); });
    box.addEventListener('mousedown', e => e.preventDefault());       // garder le champ actif pendant le choix
    box.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      if (b.dataset.here) { inp.value = 'Recherche de votre position…'; const p = await myPos(); inp.value = p ? HERE : ''; pts[id] = p ? { p, label: HERE } : null; if (!p) inp.placeholder = 'Position refusée : tapez une adresse'; }
      else { const x = box._list[+b.dataset.i]; inp.value = x.label; pts[id] = x; }
      box.innerHTML = ''; if (id === 'ptFrom') $p('#ptQ').focus(); });
    inp.addEventListener('blur', () => setTimeout(() => { box.innerHTML = ''; }, 150));
  });
  $p('#ptSearch').onsubmit = async e => {
    e.preventDefault();
    const btn = $p('#ptSearch button[type=submit] span'), old = btn.textContent; btn.textContent = 'Calcul…';
    const pick = async id => { if (pts[id]) return pts[id]; const q = $p('#' + id).value.trim();
      if (!q || q === HERE) { if (id !== 'ptFrom') return null; const p = await myPos(); return p ? { p, label: HERE } : null; }
      try { const l = await AQ_SOTRA.suggest(q); return l[0] || null; } catch (er) { return null; } };
    const b = await pick('ptQ'), a = b ? await pick('ptFrom') : null; btn.textContent = old;
    if (a && b) hide(() => AQ_SOTRA.route(a, b));
    else hide(() => AQ_SOTRA.open(b ? b.label : $p('#ptQ').value.trim()));   // départ inconnu : on ouvre l'itinéraire avec la destination
  };

  /* ---------- pharmacie, santé, marché… le plus proche : itinéraire direct ----------
     Départ : l'adresse tapée dans « Départ », sinon la position du téléphone. Sans départ : la carte des lieux comme avant. */
  let placesP = null;
  async function nearGo(qk, tile) {
    const sm = tile.querySelector('small'), old = sm.textContent; sm.textContent = 'Recherche…';
    try {
      let a = pts.ptFrom; const typed = $p('#ptFrom').value.trim();
      if (!a && typed && typed !== HERE) { try { a = (await AQ_SOTRA.suggest(typed))[0] || null; } catch (e) { a = null; } }
      if (!a) { const p = await myPos(); a = p ? { p, label: HERE } : null; }
      if (!a) { sm.textContent = old; return hide(qk.go); }
      placesP = placesP || fetch('data/ville.json').then(r => r.json()).catch(() => ({ pts: [] }));
      const all = (await placesP).pts || [], k = Math.cos(a.p[1] * Math.PI / 180);
      const top = all.filter(x => qk.near.includes(x[2]) && x[3])
        .map(x => ({ x, km: Math.hypot((x[0] - a.p[0]) * k, x[1] - a.p[1]) * 111 })).sort((u, v) => u.km - v.km).slice(0, 5);
      sm.textContent = old;
      if (!top.length || top[0].km > 40) return hide(qk.go);          // loin d'Abidjan : on montre simplement les lieux sur la carte
      nearList(qk, a, top);
    } catch (e) { sm.textContent = old; hide(qk.go); }
  }

  // les 5 lieux les plus proches : on choisit, l'itinéraire se calcule
  const KIND = { pharmacie: 'Pharmacie', sante: 'Santé', marche: 'Marché', ecole: 'École', univ: 'Université' };
  function nearList(qk, a, top) {
    const box = document.createElement('div'); box.className = 'pt-near'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Les plus proches · ' + qk.label);
    const km = d => d < 1 ? Math.round(d * 1000 / 10) * 10 + ' m' : d.toFixed(1).replace('.', ',') + ' km';
    box.innerHTML = `<div class="pt-near-in"><div class="pt-near-h"><b>Les plus proches · ${esc(qk.label)}</b><button class="pt-near-x" aria-label="Fermer">×</button></div>
      <small>Depuis : ${esc(a.label)}</small><ul>${top.map((t, i) => `<li><button data-i="${i}"><span><b>${esc(t.x[3])}</b><em>${KIND[t.x[2]] || ''}</em></span><i>${km(t.km)}</i></button></li>`).join('')}</ul></div>`;
    const close = () => box.remove();
    box.onclick = e => { if (e.target === box || e.target.closest('.pt-near-x')) return close();
      const b = e.target.closest('[data-i]'); if (!b) return; const t = top[+b.dataset.i].x; close(); hide(() => AQ_SOTRA.route(a, { p: [t[0], t[1]], label: t[3] })); };
    document.addEventListener('keydown', function esc1(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc1); } });
    el.appendChild(box); box.querySelector('[data-i]').focus();
  }

  /* ---------- suggestions (Netlify Forms : les messages arrivent dans le tableau de bord Netlify) ---------- */
  { const f = $p('#ptSugg'), id = $p('.pt-sugg-id'), ok = $p('.pt-sugg-ok');
    f.addEventListener('change', () => { id.hidden = f.qui.value !== 'nom'; });
    f.onsubmit = async e => { e.preventDefault(); const go = $p('.pt-sugg-go'); go.disabled = true; ok.textContent = 'Envoi…';
      const d = new FormData(f); d.set('form-name', 'suggestions'); d.set('ville', typeof CITY !== 'undefined' ? CITY.id : '');
      if (d.get('qui') !== 'nom') { d.set('nom', ''); d.set('contact', ''); }
      try { const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(d).toString() });
        if (!r.ok) throw 0; f.reset(); id.hidden = true; ok.textContent = 'Merci ! Votre message a bien été envoyé.'; if (window.AQ_EV) AQ_EV('suggestion'); }
      catch (er) { ok.textContent = "Envoi impossible pour l'instant. Réessayez plus tard."; }
      go.disabled = false; };
  }

  /* ---------- communes à découvrir (photos aériennes prises sur la carte du site) ---------- */
  function paintComs() {
    const list = coms(), box = $p('#ptComs');
    if (!list.length) { el.querySelector('.pt-coms-s').hidden = true; return; }
    // vraies photos (dossier COMMUNE_ABIDJAN, réduites) : fondu enchaîné satellite ↔ photo, en CSS, décalé d'une carte à l'autre
    const PHOTOS = ['abobo', 'adjame', 'attecoube', 'cocody', 'koumassi', 'marcory', 'plateau', 'port-bouet', 'treichville', 'yopougon'];
    box.innerHTML = list.map((c, k) => { let f = {}; try { f = factOf(c) || {}; } catch (e) { /* rien */ }
      const s = slug(c.name), ph = PHOTOS.includes(s);
      return `<button class="pt-ccard" data-com="${esc(c.name)}"><span class="pt-photo${ph ? ' has-ph' : ''}" style="--d:-${(k * 1.7).toFixed(1)}s"><img src="img/communes/${s}.jpg" alt="Vue aérienne de ${esc(c.name)}" loading="lazy" decoding="async">${ph ? `<img class="pt-ph" src="img/communes/photo/${s}.jpg" alt="Photo de ${esc(c.name)}" loading="lazy" decoding="async"><span class="pt-kind" aria-hidden="true"><b>Satellite</b><b>Photo</b></span>` : ''}${f.tag ? `<i>${esc(f.tag)}</i>` : ''}</span>
        <b>${esc(c.name)}</b><small>${esc((f.text || '').split(/[.:;]/)[0])}</small></button>`; }).join('');
  }

  /* ---------- prochains départs (simulés à partir des vraies lignes) ---------- */
  let lines = null;
  async function deps() {
    const box = $p('#ptDeps');
    if (!lines) { try { lines = await AQ_SOTRA.lines(); } catch (e) { box.innerHTML = '<li class="pt-empty">Lignes indisponibles pour le moment.</li>'; return; } }
    const now = Date.now() / 60000, slot = Math.floor(now / 10);
    const wait = (i, per) => Math.max(1, Math.round(per - ((now + i * 3.7) % per)));
    const COL = ['#e5600b', '#1559d1', '#6546cf', '#c2185b', '#00838f', '#8d6e63', '#3949ab', '#d84315', '#2e7d32', '#ad1457'];
    const rows = COL.map((c, k) => { const li = (slot * 7 + k * 37) % lines.length; return { li, ref: lines[li].ref || '?', to: (lines[li].name || '').split(/\s*(?:→|=>|->|-)\s*/).pop() || 'Abidjan', m: wait(li, 12 + k * 3), c }; });
    [['Adjamé – Yopougon', 9], ['Adjamé – Abobo', 11], ['Yopougon – Songon', 14]].forEach(([to, per], k) => rows.push({ gbaka: true, ref: 'Gbaka', to, m: wait(5 + k * 4, per), c: '#178443' }));
    rows.sort((a, b) => a.m - b.m);
    box.innerHTML = rows.map(r => `<li><button ${r.gbaka ? 'data-g="1"' : `data-l="${r.li}"`}><span class="pt-ty">${ill(r.gbaka ? 'gbaka' : 'bus')}</span>
      <span class="pt-ref" style="--c:${r.c}">${esc(r.ref)}</span><span class="pt-to"><b>${r.gbaka ? 'Gbaka' : 'Bus'}</b><small>${esc(r.to)}</small></span>
      <span class="pt-min">${r.m} min</span></button></li>`).join('');
  }
  $p('#ptDeps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    if (b.dataset.l != null) hide(() => AQ_SOTRA.line(+b.dataset.l)); else hide(() => AQ_VILLE('gare')); });
  setInterval(() => { if (!el.hidden) deps(); }, 30000);

  /* ---------- compte : Google / Facebook (Firebase) ou invité ---------- */
  const GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const FB = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff"/><path fill="#1877F2" d="M13.4 21v-6.9h2.3l.4-2.7h-2.7V9.7c0-.8.2-1.3 1.3-1.3h1.4V6c-.2 0-1.1-.1-2.1-.1-2.1 0-3.5 1.3-3.5 3.6v2h-2.3v2.7h2.3V21z"/></svg>';
  const FBC = typeof CONFIG !== 'undefined' && CONFIG.firebase && CONFIG.firebase.apiKey ? CONFIG.firebase : null;
  let user = null, auth = null, busy = false, pending = null, why = '';
  const guest = () => st.get('aq-pseudo') || '';
  function hello() {
    const n = user ? (user.displayName || '').split(' ')[0] : guest();
    $p('#ptHello').textContent = n ? `Akwaba, ${n} !` : 'Akwaba !';
    $p('#ptAv').innerHTML = user && user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : n ? `<b>${esc(n[0].toUpperCase())}</b>` : ill('compte');
  }
  function loadScript(src) { return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  async function fbInit() {
    if (auth || !FBC) return auth;
    const v = 'https://www.gstatic.com/firebasejs/10.12.2/';
    await loadScript(v + 'firebase-app-compat.js'); await loadScript(v + 'firebase-auth-compat.js');
    firebase.initializeApp(FBC); auth = firebase.auth(); auth.languageCode = 'fr';
    auth.onAuthStateChanged(u => { user = u; hello(); if (!el.querySelector('[data-tab=compte]').hidden) paintAcc();
      if (u && pending) { const f = pending; pending = null; hide(f); } });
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
  /* compte par email : prénom, nom, téléphone (+225), email, mot de passe */
  let mode = 'up';
  const ERR = { 'auth/email-already-in-use': 'Cet email a déjà un compte : choisissez « Se connecter ».', 'auth/invalid-email': 'Email invalide.',
    'auth/weak-password': 'Mot de passe trop court (6 caractères au moins).', 'auth/operation-not-allowed': "L'inscription par email n'est pas encore activée sur le site.",
    'auth/invalid-credential': 'Email ou mot de passe incorrect.', 'auth/wrong-password': 'Email ou mot de passe incorrect.', 'auth/user-not-found': 'Aucun compte avec cet email.',
    'auth/too-many-requests': 'Trop d\'essais : réessayez dans quelques minutes.', 'auth/network-request-failed': 'Pas de connexion internet.' };
  async function emailGo(f) {
    const msg = $p('#ptMsg'), email = (f.get('email') || '').trim(), pass = f.get('pass') || '';
    if (!FBC) { msg.textContent = 'Connexion indisponible pour le moment.'; return; }
    if (mode === 'up') {
      const prenom = (f.get('prenom') || '').trim(), nom = (f.get('nom') || '').trim(), tel = (f.get('tel') || '').replace(/\D/g, '');
      if (!prenom || !nom) { msg.textContent = 'Indiquez votre prénom et votre nom.'; return; }
      if (tel.length !== 10) { msg.textContent = 'Le numéro doit avoir 10 chiffres (ex. 07 00 00 00 00).'; return; }
      if (!f.get('ok')) { msg.textContent = 'Cochez la case pour accepter la politique de confidentialité.'; return; }
      f.set('tel', '+225' + tel); f.set('prenom', prenom); f.set('nom', nom);
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = 'Email invalide.'; return; }
    if (pass.length < 6) { msg.textContent = 'Mot de passe trop court (6 caractères au moins).'; return; }
    if (busy) return; busy = true; msg.textContent = mode === 'up' ? 'Création du compte…' : 'Connexion…';
    try {
      await fbInit();
      if (mode === 'up') {
        const r = await auth.createUserWithEmailAndPassword(email, pass);
        await r.user.updateProfile({ displayName: f.get('prenom') + ' ' + f.get('nom') });
        st.set('aq-tel', f.get('tel'));
        saveProfile(r.user, { prenom: f.get('prenom'), nom: f.get('nom'), tel: f.get('tel'), email });
        user = auth.currentUser; hello(); paintAcc();
        if (pending) { const p = pending; pending = null; hide(p); }
      } else await auth.signInWithEmailAndPassword(email, pass);
      const m = $p('#ptMsg'); if (m) m.textContent = '';
    } catch (e) { const m = $p('#ptMsg'); if (m) m.textContent = ERR[e.code] || 'Impossible pour le moment, réessayez.'; }
    busy = false;
  }
  // fiche du compte (téléphone compris) dans la base Firestore, si elle est activée sur le projet ; sinon rien ne bloque
  async function saveProfile(u, data) {
    try { await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js');
      await firebase.firestore().collection('users').doc(u.uid).set({ ...data, cree: new Date().toISOString() }, { merge: true }); } catch (e) { /* base non activée */ }
  }
  async function forgot(email) {
    const msg = $p('#ptMsg');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = 'Écrivez d\'abord votre email ci-dessus.'; return; }
    try { await fbInit(); await auth.sendPasswordResetEmail(email); msg.textContent = 'Un email pour changer le mot de passe vient de vous être envoyé.'; }
    catch (e) { msg.textContent = ERR[e.code] || 'Impossible pour le moment, réessayez.'; }
  }
  /* suppression du compte par l'utilisateur lui-même (exigée par Google Play) : identité confirmée, puis fiche et compte effacés */
  const byPass = u => (u.providerData[0] || {}).providerId === 'password';
  async function delAccount(pass) {
    const msg = $p('#ptMsg'), u = auth && auth.currentUser; if (!u || busy) return;
    busy = true; msg.textContent = 'Suppression…';
    try {
      if (byPass(u)) await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, pass));
      else await u.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
      let fiche = true;                                 // fiche (nom, téléphone) effacée par le visiteur ; sinon l'auteur est prévenu pour le faire
      try { await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js');
        await Promise.race([firebase.firestore().collection('users').doc(u.uid).delete(), new Promise((r, no) => setTimeout(() => no(new Error('delai')), 12000))]); }
      catch (e) { fiche = e.code === 'not-found'; }
      const uid = u.uid;
      await u.delete();
      if (!fiche) fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ 'form-name': 'suggestions', message: 'Suppression de compte : effacer la fiche users/' + uid + ' dans Firestore si elle existe.' }).toString() }).catch(() => { /* rien */ });
      ['aq-tel', 'aq-pseudo'].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* rien */ } });
      user = null; busy = false; paintAcc(); hello(); const m = $p('#ptMsg'); if (m) m.textContent = fiche ? 'Votre compte a été supprimé.' : 'Votre compte a été supprimé. Les informations restantes, s’il y en a, seront effacées sous 30 jours.'; return;
    } catch (e) { const m = $p('#ptMsg'); if (m) m.textContent = /closed|cancel/.test(e.code || '') ? 'Suppression annulée.' : ERR[e.code] || 'Suppression impossible pour le moment, réessayez plus tard.'; }
    busy = false;
  }
  function paintAcc() {
    const box = $p('#ptAcc');
    if (user) {
      box.innerHTML = `<div class="pt-me-card">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<b>${esc((user.displayName || '?')[0])}</b>`}
        <div><h2>${esc(user.displayName || 'Mon compte')}</h2><p>${(user.providerData[0] || {}).providerId === 'password' ? esc(user.email || '') : 'Connecté avec Google'}</p></div></div>
        <button class="pt-btn pt-quiet" id="ptOut">${line(L.out)}Se déconnecter</button>
        <button type="button" class="pt-link pt-del" id="ptDel">Supprimer mon compte</button>
        <form class="pt-form pt-delbox" id="ptDelBox" hidden><p><b>Supprimer définitivement votre compte ?</b> Votre profil et vos données de compte seront effacés. C'est irréversible.</p>
          ${byPass(user) ? '<label>Votre mot de passe<input name="pass" type="password" autocomplete="current-password" required></label>' : '<p>Google vous demandera de confirmer votre compte.</p>'}
          <button class="pt-btn pt-danger" type="submit">Supprimer définitivement</button><button class="pt-btn pt-quiet" type="button" id="ptDelNo">Annuler</button></form>
        <p class="pt-msg" id="ptMsg" role="status"></p><p class="pt-legal"><a href="/confidentialite.html" target="_blank" rel="noopener">Politique de confidentialité</a></p>`;
      $p('#ptOut').onclick = () => auth && auth.signOut();
      $p('#ptDel').onclick = () => { $p('#ptDelBox').hidden = false; $p('#ptDel').hidden = true; };
      $p('#ptDelNo').onclick = () => { $p('#ptDelBox').hidden = true; $p('#ptDel').hidden = false; $p('#ptMsg').textContent = ''; };
      $p('#ptDelBox').onsubmit = ev => { ev.preventDefault(); delAccount(new FormData(ev.target).get('pass') || ''); };
      return;
    }
    const g = guest();
    box.innerHTML = `<div class="pt-login">
      ${ill('compte')}
      <h2>${g ? `Bonjour ${esc(g)}` : 'Bienvenue'}</h2>
      <p>${why ? `Connectez-vous pour ${esc(why)}.` : 'Connectez-vous pour jouer et chercher un itinéraire.'}</p>
      <button class="pt-btn pt-g" data-p="google">${GOOGLE}Continuer avec Google</button>
      <div class="pt-or"><span>ou avec votre email</span></div>
      <div class="pt-seg" role="tablist"><button type="button" data-m="up" class="${mode === 'up' ? 'on' : ''}">Créer un compte</button><button type="button" data-m="in" class="${mode === 'in' ? 'on' : ''}">Se connecter</button></div>
      <form class="pt-form" id="ptForm" novalidate>${mode === 'up' ? `
        <div class="pt-2"><label>Prénom<input name="prenom" autocomplete="given-name" required></label><label>Nom<input name="nom" autocomplete="family-name" required></label></div>
        <label>Téléphone<span class="pt-tel"><b>+225</b><input name="tel" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="07 00 00 00 00" maxlength="14" required></span></label>` : ''}
        <label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>Mot de passe<input name="pass" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" minlength="6" required></label>
        ${mode === 'up' ? `<label class="pt-ok"><input type="checkbox" name="ok"><span>J'accepte la <a href="/confidentialite.html" target="_blank" rel="noopener">politique de confidentialité</a></span></label>` : ''}
        <button class="pt-btn pt-f" type="submit">${mode === 'up' ? 'Créer mon compte' : 'Se connecter'}</button>
        ${mode === 'in' ? '<button type="button" class="pt-link" id="ptForgot">Mot de passe oublié ?</button>' : ''}
      </form>
      <p class="pt-msg" id="ptMsg" role="status"></p>
      <p class="pt-legal">Votre mot de passe est protégé par Google Firebase : le site ne le voit jamais. En continuant avec Google, vous acceptez la <a href="/confidentialite.html" target="_blank" rel="noopener">politique de confidentialité</a>.</p></div>`;
    box.querySelectorAll('[data-m]').forEach(b => { b.onclick = ev => { ev.stopPropagation(); mode = b.dataset.m; paintAcc(); }; });
    $p('#ptForm').onsubmit = ev => { ev.preventDefault(); emailGo(new FormData(ev.target)); };
    const fg = $p('#ptForgot'); if (fg) fg.onclick = () => forgot($p('#ptForm').email.value.trim());
    box.querySelectorAll('[data-p]').forEach(b => { b.onclick = ev => { ev.stopPropagation(); signIn(b.dataset.p); }; });
  }
  /* accès réservé aux comptes Google : jeux et recherche d'itinéraire */
  async function need(reason, then) {
    if (FBC) { try { await fbInit(); if (!user && auth) user = auth.currentUser; } catch (e) { /* hors ligne */ } }
    if (user || !FBC) return true;
    pending = then || null; why = reason || '';
    el.hidden = false; document.body.classList.add('pt-on'); tab('compte');
    return false;
  }
  window.AQ_LOGIN = { ok: () => !!user || !FBC, need };
  // jeux de la carte (sauf « Explorer », libre)
  document.addEventListener('click', e => {
    const m = e.target.closest && e.target.closest('.mode[data-mode]');
    if (!m || m.dataset.mode === 'explore' || user || !FBC) return;
    e.preventDefault(); e.stopImmediatePropagation();
    need('jouer', () => m.click());
  }, true);
  if (FBC) fbInit().catch(() => { /* hors ligne */ });

  /* ---------- démarrage ---------- */
  /* ---------- mode sombre (le même que celui de la carte, sombre par défaut) ---------- */
  // thème de l'accueil, indépendant de celui de la carte (clair par défaut)
  const HK = 'aq-home-theme'; let homeDark = false; try { homeDark = localStorage.getItem(HK) === 'dark'; } catch (e) { /* rien */ }
  const isDark = () => homeDark;
  // la lampe : allumée = mode clair, éteinte = mode sombre ; on tire le fil pour basculer
  const LAMP = '<span class="pt-cord" aria-hidden="true"></span><svg class="pt-bulb" viewBox="0 0 32 44" aria-hidden="true"><circle class="pt-glow" cx="16" cy="27" r="15"/><path d="M11 2h10v7H11z" fill="#3a4148"/><path d="M8 11q0-3 3-3h10q3 0 3 3v4H8z" fill="#2b3137"/><path class="pt-glass" d="M9.5 15h13c3 3 4.5 6 4.5 10a11 11 0 0 1-22 0c0-4 1.5-7 4.5-10z"/><path d="M13 24q3 3 6 0" fill="none" stroke="#7a5a1a" stroke-width="1.3" stroke-linecap="round"/></svg>';
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paintTheme = () => { const d = isDark(); el.classList.toggle('dark', d); const b = $p('#ptTheme'); if (!b.querySelector('.pt-bulb')) b.innerHTML = LAMP; b.setAttribute('aria-label', d ? 'Allumer la lampe : mode clair' : 'Éteindre la lampe : mode sombre'); };
  $p('#ptTheme').onclick = () => {
    const b = $p('#ptTheme'), flip = () => { homeDark = !homeDark; try { localStorage.setItem(HK, homeDark ? 'dark' : 'light'); } catch (e) { /* rien */ } paintTheme(); };
    if (RM() || !b.animate) { flip(); return; }
    // on tire le fil : la lampe descend, remonte et se balance
    b.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(14px)', offset: .35 }, { transform: 'translateY(-3px)', offset: .7 }, { transform: 'translateY(0)' }], { duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    b.querySelector('.pt-bulb').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }], { duration: 1100, delay: 180, easing: 'ease-in-out' });
    // un voile de la nouvelle couleur s'étend en cercle depuis l'ampoule, le thème change dessous, puis le voile s'efface
    setTimeout(() => {
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.bottom - 10, R = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
      const v = document.createElement('div'); v.className = 'pt-veil'; v.style.background = homeDark ? '#fdf7ef' : '#0b1d26';
      document.body.appendChild(v);
      const grow = v.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 520, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'forwards' });
      grow.onfinish = () => { flip(); v.animate({ opacity: [1, 0] }, { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => v.remove(); };
    }, 160);
  };
  paintTheme();

  /* ---------- vidéo de la carte : jouée seulement quand elle est visible ---------- */
  const vid = $p('#ptVid');
  if (vid && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !el.hidden) { vid.preload = 'auto'; vid.play().catch(() => { /* lecture refusée : l'image reste */ }); } else vid.pause(); }), { threshold: .2 }).observe(vid);

  hello(); paintComs();
  // l'accueil s'ouvre à chaque visite (sauf lien direct #carte… ou changement de ville déjà demandé depuis la carte)
  let skip = false; try { skip = sessionStorage.getItem('aq-city-switch') === '1'; sessionStorage.removeItem('aq-city-switch'); } catch (e) { /* rien */ }
  if (/^#carte/.test(location.hash) || skip) el.hidden = true; else show();
  document.documentElement.classList.remove('pt-boot');
})();
