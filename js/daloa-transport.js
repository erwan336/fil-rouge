/* ===== Transports à Daloa =====
   À Daloa on circule surtout en taxi communal : 200 F dans la ville ; pour les quartiers éloignés,
   de 300 à 500 F selon la distance et l'état de la route. Gares routières : OpenStreetMap. */
(() => {
  if (typeof CITY === 'undefined' || CITY.id === 'abidjan') return;
  const tools = document.querySelector('.hud-tools'); if (!tools) return;
  const GARES = CITY.gares || [
    { n: 'Gare UTB', p: [-6.44738, 6.88605] },
    { n: 'Gare CTE', p: [-6.44392, 6.87033] },
    { n: 'Gare AVS', p: [-6.43927, 6.89156] },
    { n: 'Gare TSR', p: [-6.43383, 6.89273] },
    { n: 'Apache Transport', p: [-6.46405, 6.88294] }
  ];
  const esc = t => String(t).replace(/[<>&"]/g, '');
  const PLACES = [...COMS.map(c => ({ n: c.name, p: c.label })).sort((a, b) => a.n.localeCompare(b.n, 'fr')), ...GARES];

  const btn = document.createElement('button'); btn.className = 'icon'; btn.id = 'dlBtn';
  btn.title = `Transports à ${CITY.name} : taxis, gares, trajets`; btn.setAttribute('aria-label', `Transports à ${CITY.name}`); btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<i data-ic="bus"></i>';
  tools.insertBefore(btn, document.getElementById('themeBtn') || null);

  const opt = PLACES.map((x, i) => `<option value="${i}">${esc(x.n)}</option>`).join('');
  const panel = document.createElement('aside'); panel.className = 'sotra-panel dl-panel'; panel.hidden = true;
  panel.innerHTML = `<div class="sp-top"><b>Transports à ${esc(CITY.name)}</b><button class="x" id="dlClose" aria-label="Fermer le panneau"><i data-ic="close"></i></button></div>
    <p class="vp-h">Taxi communal</p>
    <ul class="dl-tarifs">${(CITY.tarifs || [['200 F', 'dans la ville'], ['300 à 500 F', "quartiers éloignés, selon la distance et l'état de la route"]]).map(([p, t]) => `<li><b>${p}</b><span>${t}</span></li>`).join('')}</ul>
    <p class="vp-h">Trajet</p>
    <div class="iti-f"><span class="iti-k">A</span><select id="dlA"><option value="">Départ…</option><option value="map">Choisir sur la carte</option>${opt}</select></div>
    <div class="iti-f"><span class="iti-k">B</span><select id="dlB"><option value="">Arrivée…</option><option value="map">Choisir sur la carte</option>${opt}</select></div>
    <div id="dlRes"></div>
    <p class="vp-h">Gares routières</p>
    <ul class="dl-gares">${GARES.map((g, i) => `<li><button data-g="${i}">${esc(g.n)}</button></li>`).join('')}</ul>
    <p class="iti-note">Prix indicatifs. Gares : contributeurs OpenStreetMap.</p>`;
  document.body.appendChild(panel);
  if (typeof paintIcons === 'function') { paintIcons(btn); paintIcons(panel); }

  /* ---------- couches de la carte ---------- */
  function layers() {
    if (map.getSource('dl-gares')) return;
    map.addSource('dl-gares', { type: 'geojson', data: { type: 'FeatureCollection', features: GARES.map(g => ({ type: 'Feature', properties: { n: g.n }, geometry: { type: 'Point', coordinates: g.p } })) } });
    map.addSource('dl-route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'dl-route-halo', type: 'line', source: 'dl-route', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 10 } });
    map.addLayer({ id: 'dl-route', type: 'line', source: 'dl-route', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#e5600b', 'line-width': 6 } });
    map.addLayer({ id: 'dl-ab', type: 'circle', source: 'dl-route', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 8, 'circle-color': '#e5600b', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } });
    map.addLayer({ id: 'dl-gare', type: 'circle', source: 'dl-gares', paint: { 'circle-radius': 7, 'circle-color': '#b5446e', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'dl-gare-n', type: 'symbol', source: 'dl-gares', layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, 1.2], 'text-anchor': 'top' },
      paint: { 'text-color': '#b5446e', 'text-halo-color': '#fff', 'text-halo-width': 2 } });
  }
  const show = v => ['dl-route-halo', 'dl-route', 'dl-ab', 'dl-gare', 'dl-gare-n'].forEach(id => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none'));
  let on = false;
  function toggle(v) {
    on = v; btn.setAttribute('aria-pressed', on); panel.hidden = !on;
    if (on) { if (typeof mapReady !== 'undefined' && mapReady) layers(); show(true); } else show(false);
  }
  btn.onclick = () => { if (typeof SFX !== 'undefined') SFX.click(); if (on && panel.hidden) { panel.hidden = false; return; } toggle(!on); };
  panel.querySelector('#dlClose').onclick = () => { panel.hidden = true; };
  panel.querySelector('.dl-gares').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return;
    userTouched = true; G.spin = false; map.flyTo({ center: GARES[+b.dataset.g].p, zoom: 16, pitch: 0, bearing: 0, duration: 1400 }); };

  /* ---------- trajet en taxi : route réelle (OSRM) + prix ---------- */
  const pts = { A: null, B: null }; let picking = null;
  const res = panel.querySelector('#dlRes');
  function pick(k, sel) {
    const v = sel.value;
    if (v === 'map') { picking = k; res.innerHTML = `<p class="iti-note">Touchez la carte pour placer ${k === 'A' ? 'le départ' : "l'arrivée"}.</p>`; map.getCanvas().style.cursor = 'crosshair'; return; }
    pts[k] = v === '' ? null : { n: PLACES[+v].n, p: PLACES[+v].p }; go();
  }
  ['A', 'B'].forEach(k => { const s = panel.querySelector('#dl' + k); s.onchange = () => pick(k, s); });
  map.on('click', e => { if (!picking || !on) return; const k = picking; picking = null; map.getCanvas().style.cursor = '';
    const c = typeof communeAt === 'function' ? communeAt([e.lngLat.lng, e.lngLat.lat]) : null;
    pts[k] = { n: c ? 'Point à ' + c.name : 'Point choisi', p: [e.lngLat.lng, e.lngLat.lat] }; go(); });
  const fare = km => km <= 4 ? '200 F' : km <= 6 ? '300 F' : km <= 8 ? '400 F' : '500 F';
  async function go() {
    const ab = ['A', 'B'].filter(k => pts[k]).map(k => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: pts[k].p } }));
    layers(); map.getSource('dl-route').setData({ type: 'FeatureCollection', features: ab });
    if (!pts.A || !pts.B) { res.innerHTML = ''; return; }
    if (window.AQ_LOGIN && !AQ_LOGIN.ok() && !(await AQ_LOGIN.need('chercher un itinéraire', go))) { res.innerHTML = '<p class="iti-note">Connectez-vous avec Google pour voir le trajet.</p>'; return; }
    res.innerHTML = '<p class="iti-note">Calcul du trajet…</p>';
    const [a, b] = [pts.A.p, pts.B.p];
    let line = [a, b], km = 0, min = 0;
    try {
      const j = await (await fetch(`https://router.project-osrm.org/route/v1/driving/${a[0]},${a[1]};${b[0]},${b[1]}?overview=full&geometries=geojson`)).json();
      const r = j.routes && j.routes[0]; if (r) { line = r.geometry.coordinates; km = r.distance / 1000; min = r.duration / 60; }
    } catch (e) { /* hors ligne : ligne droite */ }
    if (!km) { const R = 6371, dx = (b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), dy = b[1] - a[1]; km = Math.hypot(dx, dy) * Math.PI / 180 * R * 1.3; min = km / 25 * 60; }
    const t = Math.round(min * 1.3 + 4);                    // routes chargées ou dégradées + attente d'un taxi
    map.getSource('dl-route').setData({ type: 'FeatureCollection', features: [...ab, { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } }] });
    res.innerHTML = `<div class="iti-opts"><button class="on"><span>Taxi communal</span><b>${t} min</b></button></div>
      <ol class="iti-steps"><li>De « ${esc(pts.A.n)} » à « ${esc(pts.B.n)} » : ${km.toFixed(1).replace('.', ',')} km par la route.</li>
      <li>Prix : <b>${fare(km)}</b>${km > 4 ? " (entre 300 et 500 F selon l'état de la route)" : ''}.</li></ol>`;
    const bb = line.concat([a, b]).reduce((q, p) => [Math.min(q[0], p[0]), Math.min(q[1], p[1]), Math.max(q[2], p[0]), Math.max(q[3], p[1])], [180, 90, -180, -90]);
    userTouched = true; G.spin = false;
    map.fitBounds(bb, { padding: innerWidth > 900 ? { top: 130, bottom: 60, left: 380, right: 320 } : { top: 100, bottom: 360, left: 30, right: 30 }, pitch: 0, bearing: 0, duration: 1200 });
  }
})();
