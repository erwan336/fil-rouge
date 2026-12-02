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
  if (typeof CITY === 'undefined' || CITY.id !== 'abidjan') { if (btn) btn.remove(); return; }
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
  const esc = t => String(t).replace(/[<>&"]/g, '');
  let data = null, on = false, popup = null;
  const picked = new Set(['sante', 'pharmacie', 'marche', 'port']);
  try { const s = JSON.parse(localStorage.getItem('aq-ville-cat') || 'null'); if (Array.isArray(s)) { picked.clear(); s.forEach(k => picked.add(k)); } } catch (e) { /* rien */ }

  /* ---------- panneau ---------- */
  const panel = document.createElement('aside'); panel.className = 'sotra-panel ville-panel'; panel.hidden = true;
  panel.innerHTML = `<div class="sp-top"><b>Vie quotidienne</b><button class="x" id="vpClose" aria-label="Fermer le panneau"><i data-ic="close"></i></button></div>
    <p class="sp-note">Coche ce que tu veux voir sur la carte. Données OpenStreetMap : certains lieux peuvent manquer.</p>
    <ul class="sp-list" id="vpList"></ul>`;
  document.body.appendChild(panel); paintIcons(panel);
  document.getElementById('vpClose').onclick = () => { panel.hidden = true; };
  function paintPanel() {
    const n = k => data ? data.pts.filter(p => p[2] === k).length : 0;
    document.getElementById('vpList').innerHTML = CATS.map(c => `<li><label><input type="checkbox" data-k="${c.k}" ${picked.has(c.k) ? 'checked' : ''}>
      <span><i class="vp-dot" style="background:${c.color}">${c.g}</i>${c.label}</span><em>${n(c.k)}${c.k === 'port' && data ? ' · ' + data.ferries.length + ' lignes' : ''}</em></label></li>`).join('');
  }
  panel.addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; e.target.checked ? picked.add(k) : picked.delete(k); applyFilter(); });
  function applyFilter() {
    if (!map.getLayer('ville-pts')) return;
    const f = ['in', ['get', 'c'], ['literal', [...picked]]];
    map.setFilter('ville-pts', f); map.setFilter('ville-name', f);
    vis(['ville-ferry', 'ville-ferry-glow'], on && picked.has('port'));
    try { localStorage.setItem('aq-ville-cat', JSON.stringify([...picked])); } catch (e) { /* rien */ }
  }

  /* ---------- données ---------- */
  async function load() {
    if (data) return data;
    data = await (await fetch('data/ville.json')).json();
    data.ferries.forEach(f => { f.name = f.name.replace(/^-?bus\s*\d*\s*:?\s*/i, '').trim(); });
    return data;
  }
  function addLayers() {
    if (map.getSource('ville')) return;
    map.addSource('ville', { type: 'geojson', data: { type: 'FeatureCollection', features: data.pts.map(p => ({ type: 'Feature', properties: { c: p[2], n: p[3] }, geometry: { type: 'Point', coordinates: [p[0], p[1]] } })) } });
    map.addSource('ville-ferry', { type: 'geojson', data: { type: 'FeatureCollection', features: data.ferries.map(f => ({ type: 'Feature', properties: { n: f.name, op: f.op, ref: f.ref }, geometry: { type: 'LineString', coordinates: f.line } })) } });
    const before = map.getLayer('city-glow') ? 'city-glow' : undefined;
    map.addLayer({ id: 'ville-ferry-glow', type: 'line', source: 'ville-ferry', paint: { 'line-color': '#7fd3f0', 'line-width': 7, 'line-blur': 4, 'line-opacity': .5 } }, before);
    map.addLayer({ id: 'ville-ferry', type: 'line', source: 'ville-ferry', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#0f8fb8', 'line-width': 2.6, 'line-dasharray': [2, 1.4] } }, before);
    map.addLayer({ id: 'ville-pts', type: 'circle', source: 'ville', minzoom: 11.5, paint: {
      'circle-color': ['match', ['get', 'c'], ...CATS.flatMap(c => [c.k, c.color]), '#888'],
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 11.5, 2.2, 14, 4, 17, 6.5], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 11.5, .6, 15, 1.6] } }, before);
    map.addLayer({ id: 'ville-name', type: 'symbol', source: 'ville', minzoom: 16.4, filter: ['!=', ['get', 'n'], ''],
      layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 10.5, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
      paint: { 'text-color': '#13262f', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 } }, before);
    const pop = (ll, html) => { popup && popup.remove(); popup = new maplibregl.Popup({ className: 'aq-pop', maxWidth: '260px', offset: 8 }).setLngLat(ll).setHTML(html).addTo(map); };
    map.on('click', 'ville-pts', e => { if (!on || window.AQ_PICKING) return; const p = e.features[0].properties, c = byK[p.c];
      pop(e.lngLat, `<span class="pop-type"><i style="background:${c.color}"></i>${esc(c.label)}</span><b>${esc(p.n || 'Sans nom')}</b>`); });
    map.on('click', 'ville-ferry', e => { if (!on || window.AQ_PICKING) return; const p = e.features[0].properties;
      pop(e.lngLat, `<span class="pop-type"><i style="background:#0f8fb8"></i>Bateau-bus ${esc(p.op)} ${esc(p.ref)}</span><b>${esc(p.n)}</b><small>Traversée de la lagune</small>`); });
    ['ville-pts', 'ville-ferry'].forEach(id => { map.on('mouseenter', id, () => { if (on) map.getCanvas().style.cursor = 'pointer'; }); map.on('mouseleave', id, () => { if (on) map.getCanvas().style.cursor = ''; }); });
  }
  async function toggle(state, quiet) {
    on = state; btn.setAttribute('aria-pressed', on);
    if (on) {
      try { await load(); } catch (e) { on = false; btn.setAttribute('aria-pressed', false); toast('Données indisponibles', 'ko', 1400); return; }
      addLayers(); vis(['ville-pts', 'ville-name'], true); applyFilter(); paintPanel(); panel.hidden = !!quiet;
    } else { vis(['ville-pts', 'ville-name', 'ville-ferry', 'ville-ferry-glow'], false); panel.hidden = true; popup && popup.remove(); }
    try { localStorage.setItem('aq-ville', on ? '1' : ''); } catch (e) { /* rien */ }
  }
  btn.onclick = () => { SFX.click(); if (on && panel.hidden) { panel.hidden = false; return; } toggle(!on); };

  /* ---------- indicateur « accès aux services » dans la fiche de la commune ---------- */
  let stats = null;
  async function buildStats() {
    await load();
    let stops = [];
    try { const s = await (await fetch('data/sotra.json')).json(); const m = new Map(); s.lines.forEach(l => l.stops.forEach(p => m.set(p[0] + ',' + p[1], p))); stops = [...m.values()]; } catch (e) { /* sans les arrêts */ }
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
      <dt>Arrêts de bus</dt><dd>${s.arrets}</dd><dt>Accès aux services</dt><dd><b class="acc acc-${s.rank <= 3 ? 'ok' : s.rank <= 7 ? 'mid' : 'low'}">${lvl}</b> · ${s.rank}${s.rank === 1 ? 're' : 'e'} / ${COMS.length}</dd>`;
  };
  const start = () => { buildStats().catch(() => {}); let s = ''; try { s = localStorage.getItem('aq-ville'); } catch (e) { /* rien */ } if (s === '1') toggle(true, true); };
  if (typeof mapReady !== 'undefined' && mapReady) start(); else map.once('load', () => setTimeout(start, 80));
})();
