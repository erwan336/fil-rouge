/* =====================================================================
   VIE QUOTIDIENNE ET TRANSPORTS (Abidjan seulement)
   Données OpenStreetMap (data/ville.json) :
   - santé, pharmacies, écoles, universités, marchés, banques ;
   - gares routières et taxis, bateaux-bus de la lagune et débarcadères.
   Bouton « Vie quotidienne » : panneau à cocher par catégorie.
   Fiche de la commune : nombre de services et indicateur d'accès.
   ===================================================================== */
(() => {
  const btn = document.getElementById('villeBtn');
  if (typeof CITY === 'undefined' || !['abidjan', 'daloa', 'yamoussoukro', 'bouake'].includes(CITY.id)) { if (btn) btn.remove(); return; }   // villes qui ont leur liste de lieux
  const ABJ = CITY.id === 'abidjan', SRC = ABJ ? 'data/ville.json' : `data/ville-${CITY.id}.json`;   // une liste de lieux par ville
  const CATS = [
    { k: 'sante', label: 'Santé (hôpitaux, cliniques)', color: '#d63c2e', g: '+' },
    { k: 'pharmacie', label: 'Pharmacies', color: '#2f9d58', g: '✚' },
    { k: 'ecole', label: 'Écoles', color: '#2a7fc0', g: 'É' },
    { k: 'univ', label: 'Universités, grandes écoles', color: '#6a4fb3', g: 'U' },
    { k: 'marche', label: 'Marchés', color: '#e08a1e', g: 'M' },
    { k: 'banque', label: 'Banques', color: '#5f6b73', g: '€' },
    { k: 'gare', label: 'Gares routières et taxis', color: '#b5446e', g: 'G' },
    { k: 'port', label: 'Bateaux-bus et débarcadères', color: '#0f8fb8', g: '⚓' }
  ];
  const byK = Object.fromEntries(CATS.map(c => [c.k, c]));
  /* pictogrammes (trait blanc sur pastille de couleur), dessinés pour le jeu */
  const GLYPH = {
    sante: '<path d="M12 6.5v11M6.5 12h11" stroke-width="3.2"/>',
    pharmacie: '<path d="M8.6 15.4l6.8-6.8a3.4 3.4 0 0 0-4.8-4.8L3.8 10.6a3.4 3.4 0 0 0 4.8 4.8zM7.2 9.2l4.6 4.6" transform="translate(2.4 2.4)"/>',
    ecole: '<path d="M4.5 7c2.8-1 5-1 7.5.8 2.5-1.8 4.7-1.8 7.5-.8v10.5c-2.8-1-5-1-7.5.8-2.5-1.8-4.7-1.8-7.5-.8zM12 7.8v10.5"/>',
    univ: '<path d="M3 10 12 6l9 4-9 4zM7 12v3.6c2.8 1.9 7.2 1.9 10 0V12M21 10v4.5"/>',
    marche: '<path d="M4.5 10.5h15l-1.8 8H6.3zM8.5 10.5 12 5.5l3.5 5"/>',
    banque: '<path d="M4 9.5 12 5l8 4.5zM6.5 10v6.5M10 10v6.5M14 10v6.5M17.5 10v6.5M4 18.5h16"/>',
    gare: '<rect x="6.5" y="5" width="11" height="12" rx="2.2"/><path d="M6.5 11h11M9 17v2M15 17v2"/>',
    port: '<path d="M12 7.5V19M8.5 10h7M6 13.5a6 6 0 0 0 12 0"/><circle cx="12" cy="6" r="1.6"/>'
  };
  function addIcons() {
    return Promise.all(CATS.map(c => new Promise(res => {
      if (map.hasImage('v-' + c.k)) return res();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="${c.color}" stroke="#ffffff" stroke-width="3.5"/>
        <g transform="translate(12 12)" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${GLYPH[c.k]}</g></svg>`;
      const img = new Image(48, 48);
      img.onload = () => { try { if (!map.hasImage('v-' + c.k)) map.addImage('v-' + c.k, img, { pixelRatio: 2 }); } catch (e) { /* déjà là */ } res(); };
      img.onerror = () => res();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    })));
  }
  const esc = t => String(t).replace(/[<>&"]/g, '');
  let data = null, on = false, popup = null;
  const picked = new Set();                         // rien de coché au départ
  try { const s = JSON.parse(localStorage.getItem('aq-ville-cat2') || 'null'); if (Array.isArray(s)) { picked.clear(); s.forEach(k => picked.add(k)); } } catch (e) { /* rien */ }

  /* ---------- panneau ---------- */
  const panel = document.createElement('aside'); panel.className = 'sotra-panel ville-panel'; panel.hidden = true;
  panel.innerHTML = `<div class="sp-top"><b>Vie quotidienne</b><button class="x" id="vpClose" aria-label="Fermer le panneau"><i data-ic="close"></i></button></div>
    <p class="sp-note">Coche ce que tu veux voir sur la carte. Données OpenStreetMap : certains lieux peuvent manquer.</p>
    <label class="vp-com">${ABJ ? 'Commune' : 'Quartier'} <select id="vpCom"><option value="">${ABJ ? 'Toutes les communes' : 'Tous les quartiers'}</option>${COMS.map(c => `<option>${esc(c.name)}</option>`).join('')}</select></label>
    <ul class="sp-list" id="vpList"></ul>
    <p class="vp-h">Transports</p>
    <ul class="sp-list"><li><label><input type="checkbox" id="vpBus"><span><svg class="vp-ic" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#13262f"/><g transform="translate(12 12)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="5" width="11" height="12" rx="2.2"/><path d="M6.5 11h11M9 17v2M15 17v2"/></g></svg>Lignes de bus SOTRA</span><em>itinéraires</em></label></li></ul>`;
  document.body.appendChild(panel); paintIcons(panel);
  if (!ABJ) { const u = panel.querySelector('#vpBus').closest('ul'); u.hidden = true; u.previousElementSibling.hidden = true; }   // pas de bus SOTRA hors d'Abidjan
  /* un panneau ouvert : on range le panneau des jeux et la boussole pour que rien ne se chevauche */
  const updOpen = () => document.body.classList.toggle('panel-open', [...document.querySelectorAll('.sotra-panel')].some(p => !p.hidden));
  setTimeout(() => document.querySelectorAll('.sotra-panel').forEach(p => new MutationObserver(updOpen).observe(p, { attributes: true, attributeFilter: ['hidden'] })), 0);
  document.getElementById('vpClose').onclick = () => { panel.hidden = true; };
  let com = '';                                        // commune choisie ('' = toutes)
  try { com = localStorage.getItem('aq-ville-com') || ''; } catch (e) { /* rien */ }
  if (!COMS.some(c => c.name === com)) com = '';      // commune d'une autre ville : on repart de « tous »
  document.getElementById('vpCom').value = com;
  document.getElementById('vpCom').onchange = e => { com = e.target.value; applyFilter(); paintPanel();
    try { localStorage.setItem('aq-ville-com', com); } catch (x) { /* rien */ }
    const c = COMS.find(x => x.name === com); if (c && typeof flyCommune === 'function') { userTouched = true; G.spin = false; flyCommune(c, { duration: 1600 }); } };
  // la case « Lignes de bus SOTRA » commande le bouton des bus
  const busBtn = document.getElementById('sotraBtn'), busBox = document.getElementById('vpBus');
  const syncBus = () => { busBox.checked = !!busBtn && busBtn.getAttribute('aria-pressed') === 'true'; };
  busBox.onchange = () => { if (busBtn && (busBtn.getAttribute('aria-pressed') === 'true') !== busBox.checked) busBtn.click(); setTimeout(syncBus, 300); };
  function paintPanel() {
    const n = k => data ? data.pts.filter(p => p[2] === k && (!com || p[4] === com)).length : 0; if (typeof syncBus === 'function') syncBus();
    document.getElementById('vpList').innerHTML = CATS.filter(c => ABJ || c.k !== 'port').map(c => `<li><label><input type="checkbox" data-k="${c.k}" ${picked.has(c.k) ? 'checked' : ''}>
      <span><svg class="vp-ic" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="${c.color}"/><g transform="translate(12 12)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${GLYPH[c.k]}</g></svg>${c.label}</span><em>${n(c.k)}${c.k === 'port' && data ? ' · ' + data.ferries.length + ' lignes' : ''}</em></label></li>`).join('');
  }
  panel.addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; e.target.checked ? picked.add(k) : picked.delete(k); applyFilter(); });
  function applyFilter() {
    if (!map.getLayer('ville-pts')) return;
    const f = com ? ['all', ['in', ['get', 'c'], ['literal', [...picked]]], ['==', ['get', 'com'], com]] : ['in', ['get', 'c'], ['literal', [...picked]]];
    map.setFilter('ville-pts', f); map.setFilter('ville-name', f); if (map.getLayer('ville-ic')) map.setFilter('ville-ic', f);
    vis(['ville-ferry', 'ville-ferry-glow'], on && picked.has('port'));
    try { localStorage.setItem('aq-ville-cat2', JSON.stringify([...picked])); } catch (e) { /* rien */ }
  }

  /* ---------- données ---------- */
  async function load() {
    if (data) return data;
    data = await (await fetch(SRC)).json();
    data.pts.forEach(p => { const c = communeAt([p[0], p[1]]); p[4] = c ? c.name : ''; });
    data.ferries.forEach(f => { f.name = f.name.replace(/^-?bus\s*\d*\s*:?\s*/i, '').trim(); });
    return data;
  }
  function addLayers() {
    if (map.getSource('ville')) return;
    map.addSource('ville', { type: 'geojson', data: { type: 'FeatureCollection', features: data.pts.map(p => ({ type: 'Feature', properties: { c: p[2], n: p[3], com: p[4] }, geometry: { type: 'Point', coordinates: [p[0], p[1]] } })) } });
    map.addSource('ville-ferry', { type: 'geojson', data: { type: 'FeatureCollection', features: data.ferries.map(f => ({ type: 'Feature', properties: { n: f.name, op: f.op, ref: f.ref }, geometry: { type: 'LineString', coordinates: f.line } })) } });
    const before = map.getLayer('city-glow') ? 'city-glow' : undefined;
    map.addLayer({ id: 'ville-ferry-glow', type: 'line', source: 'ville-ferry', paint: { 'line-color': '#7fd3f0', 'line-width': 7, 'line-blur': 4, 'line-opacity': .5 } }, before);
    map.addLayer({ id: 'ville-ferry', type: 'line', source: 'ville-ferry', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#0f8fb8', 'line-width': 2.6, 'line-dasharray': [2, 1.4] } }, before);
    map.addLayer({ id: 'ville-pts', type: 'circle', source: 'ville', minzoom: 11.5, maxzoom: 14.2, paint: {
      'circle-color': ['match', ['get', 'c'], ...CATS.flatMap(c => [c.k, c.color]), '#888'],
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 11.5, 2.2, 14, 4, 17, 6.5], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 11.5, .6, 15, 1.6] } }, before);
    /* de près : un symbole par lieu ; s'ils se touchent, la carte n'en garde qu'un (pas de saturation) */
    map.addLayer({ id: 'ville-ic', type: 'symbol', source: 'ville', minzoom: 14.2,
      layout: { 'icon-image': ['concat', 'v-', ['get', 'c']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 14.2, .7, 17, 1], 'icon-padding': 3, 'icon-allow-overlap': false,
        'symbol-sort-key': ['match', ['get', 'c'], 'sante', 1, 'pharmacie', 2, 'port', 3, 'gare', 4, 'marche', 5, 'univ', 6, 'ecole', 7, 8] } }, before);
    map.addLayer({ id: 'ville-name', type: 'symbol', source: 'ville', minzoom: 16.4, filter: ['!=', ['get', 'n'], ''],
      layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 10.5, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
      paint: { 'text-color': '#13262f', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 } }, before);
    // bouton « Y aller » : itinéraire depuis la position de l'utilisateur
    const goBtn = (ll, n) => `<button type="button" class="pop-go" data-x="${ll[0]}" data-y="${ll[1]}" data-n="${esc(n)}">Y aller</button>`;
    const pop = (ll, html) => { popup && popup.remove(); popup = new maplibregl.Popup({ className: 'aq-pop', maxWidth: '260px', offset: 8 }).setLngLat(ll).setHTML(html).addTo(map); };
    ['ville-pts', 'ville-ic'].forEach(id => map.on('click', id, e => { if (!on || window.AQ_PICKING) return; const p = e.features[0].properties, c = byK[p.c];
      const g = e.features[0].geometry.coordinates;
      pop(e.lngLat, `<span class="pop-type"><i style="background:${c.color}"></i>${esc(c.label)}</span><b>${esc(p.n || 'Sans nom')}</b>${goBtn(g, p.n || c.label)}`); }));
    map.on('click', 'ville-ferry', e => { if (!on || window.AQ_PICKING) return; const p = e.features[0].properties;
      pop(e.lngLat, `<span class="pop-type"><i style="background:#0f8fb8"></i>Bateau-bus ${esc(p.op)} ${esc(p.ref)}</span><b>${esc(p.n)}</b><small>Traversée de la lagune</small>${goBtn([e.lngLat.lng, e.lngLat.lat], p.n || 'Débarcadère')}`); });
    document.addEventListener('click', ev => { const b = ev.target.closest('.pop-go'); if (!b || !window.AQ_SOTRA) return;
      const dest = { p: [+b.dataset.x, +b.dataset.y], label: b.dataset.n }; b.disabled = true; b.textContent = 'Localisation…';
      const fail = () => { popup && popup.remove(); AQ_SOTRA.open(dest.label); };   // position refusée : on ouvre l'itinéraire avec la destination
      if (!navigator.geolocation) return fail();
      navigator.geolocation.getCurrentPosition(pos => { popup && popup.remove(); AQ_SOTRA.route({ p: [pos.coords.longitude, pos.coords.latitude], label: 'Ma position' }, dest); },
        fail, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }); });
    ['ville-pts', 'ville-ic', 'ville-ferry'].forEach(id => { map.on('mouseenter', id, () => { if (on) map.getCanvas().style.cursor = 'pointer'; }); map.on('mouseleave', id, () => { if (on) map.getCanvas().style.cursor = ''; }); });
  }
  async function toggle(state, quiet) {
    on = state; btn.setAttribute('aria-pressed', on);
    if (on) {
      try { await load(); } catch (e) { on = false; btn.setAttribute('aria-pressed', false); toast('Données indisponibles', 'ko', 1400); return; }
      if (window.AQ_SOTRA) AQ_SOTRA.off();   // lignes de bus décochées automatiquement à l'ouverture
      await addIcons(); addLayers(); vis(['ville-pts', 'ville-ic', 'ville-name'], true); applyFilter(); paintPanel(); panel.hidden = !!quiet;
    } else { vis(['ville-pts', 'ville-ic', 'ville-name', 'ville-ferry', 'ville-ferry-glow'], false); panel.hidden = true; popup && popup.remove(); }
    try { localStorage.setItem('aq-ville', on ? '1' : ''); } catch (e) { /* rien */ }
  }
  btn.onclick = () => { SFX.click(); if (on && panel.hidden) { panel.hidden = false; return; } toggle(!on); };
  /* accès depuis la page d'accueil : afficher une seule catégorie (pharmacies, santé…) ou toutes */
  window.AQ_VILLE = async k => { picked.clear(); if (k !== 'aucun') (k ? [k] : CATS.map(c => c.k)).forEach(x => picked.add(x));   // « aucun » : panneau ouvert, l'utilisateur coche lui-même
    if (!on) await toggle(true); else { applyFilter(); paintPanel(); panel.hidden = false; } };
  new MutationObserver(() => { if (!panel.hidden && innerWidth < 1300) document.querySelectorAll('.sotra-panel:not(.ville-panel)').forEach(p => { p.hidden = true; }); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });

  /* ---------- indicateur « accès aux services » dans la fiche de la commune ---------- */
  let stats = null;
  async function buildStats() {
    await load();
    let stops = [];
    if (ABJ) try { const s = await (await fetch('data/sotra.json')).json(); const m = new Map(); s.lines.forEach(l => l.stops.forEach(p => m.set(p[0] + ',' + p[1], p))); stops = [...m.values()]; } catch (e) { /* sans les arrêts */ }
    const st = {}; COMS.forEach(c => { st[c.name] = { sante: 0, pharmacie: 0, ecole: 0, marche: 0, arrets: 0 }; });
    data.pts.forEach(p => { const c = communeAt([p[0], p[1]]); if (c && st[c.name][p[2]] != null) st[c.name][p[2]]++; });
    stops.forEach(p => { const c = communeAt([p[0], p[1]]); if (c) st[c.name].arrets++; });
    // indice : services essentiels (santé, pharmacies, écoles, marchés, arrêts) par km²
    COMS.forEach(c => { const s = st[c.name]; s.idx = (s.sante + s.pharmacie + s.ecole + s.marche + s.arrets / 3) / c.area; });
    [...COMS].sort((a, b) => st[b.name].idx - st[a.name].idx).forEach((c, i) => { st[c.name].rank = i + 1; });
    stats = st;
    if (typeof selIdx !== 'undefined' && typeof selectCommune === 'function' && COMS[selIdx] && G.mode == null) selectCommune(COMS[selIdx]);
  }
  window.villeStats = c => {
    const s = stats && stats[c.name]; if (!s) return '';
    const lvl = s.rank <= 3 ? 'très bon' : s.rank <= 7 ? 'moyen' : 'faible';
    return `<dt>Santé · pharmacies</dt><dd>${s.sante} · ${s.pharmacie}</dd><dt>Écoles · marchés</dt><dd>${s.ecole} · ${s.marche}</dd>
      ${ABJ ? `<dt>Arrêts de bus</dt><dd>${s.arrets}</dd>` : ''}<dt>Accès aux services</dt><dd><b class="acc acc-${s.rank <= 3 ? 'ok' : s.rank <= 7 ? 'mid' : 'low'}">${lvl}</b> · ${s.rank}${s.rank === 1 ? 're' : 'e'} / ${COMS.length}</dd>`;
  };
  const start = () => { buildStats().catch(() => {}); /* rien n'est allumé au démarrage : l'utilisateur active lui-même la Vie quotidienne */ };
  if (typeof mapReady !== 'undefined' && mapReady) start(); else map.once('load', () => setTimeout(start, 80));
})();
