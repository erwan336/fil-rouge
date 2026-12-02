/* =====================================================================
   BUS SOTRA (Abidjan seulement)
   - les lignes, leurs arrêts et les noms des arrêts : OpenStreetMap (data/sotra.json)
   - les bus qui roulent sont une SIMULATION : la SOTRA ne publie pas
     la position de ses bus en données ouvertes.
   Bouton « Bus SOTRA » dans la barre du haut : il ouvre un panneau où l'on
   coche les communes ; seules les lignes qui y passent restent affichées.
   Clic sur une ligne = sa fiche ; clic sur un arrêt = son nom et ses lignes.
   ===================================================================== */
(() => {
  const btn = document.getElementById('sotraBtn');
  if (typeof CITY === 'undefined' || CITY.id !== 'abidjan') { if (btn) btn.remove(); return; }
  const PAL = ['#f77f00', '#009e60', '#2a7fc0', '#d63c2e', '#8a5cc2', '#c99a10', '#0f9aa8', '#b5446e'];
  const KMH = 22, ACCEL = 6;                       // vitesse moyenne d'un bus, et accélération de la simulation
  let data = null, on = false, buses = [], raf = 0, last = 0, popup = null, sel = -1, allStops = null;   // sel : ligne choisie dans la liste (-1 = aucune)
  const picked = new Set();                         // communes cochées (aucune au départ)
  try { const s = JSON.parse(localStorage.getItem('aq-sotra-com2') || 'null'); if (Array.isArray(s)) { picked.clear(); s.forEach(n => picked.add(n)); } } catch (e) { /* rien */ }
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); cv.className = 'traffic sotra-cv';
  const esc = t => String(t).replace(/[<>&"]/g, '');

  /* ---------- panneau : cocher les communes ---------- */
  const panel = document.createElement('aside'); panel.className = 'sotra-panel'; panel.hidden = true;
  panel.innerHTML = `<div class="sp-top"><b>Bus SOTRA</b><button class="x" id="spClose" aria-label="Fermer le panneau"><i data-ic="close"></i></button></div>
    <p class="sp-note">Coche les communes : seules les lignes qui y passent restent affichées. Bus simulés.</p>
    <div class="sp-iti"><button id="spIti" class="sp-iti-go">Itinéraire : choisir départ et arrivée</button><div id="spItiRes"></div></div>
    <div class="sp-act"><button id="spAll">Tout cocher</button><button id="spNone">Tout décocher</button></div>
    <div class="sp-sel" id="spSel" hidden></div>
    <ul class="sp-list" id="spList"></ul>
    <p class="sp-count" id="spCount"></p>`;
  document.body.appendChild(panel); paintIcons(panel);
  const open = new Set();                          // communes dépliées dans la liste
  const visible = l => sel >= 0 ? l === data.lines[sel] : l.coms.some(n => picked.has(n));
  function paintPanel() {
    if (!data) return;
    document.getElementById('spList').innerHTML = COMS.map(c => {
      const n = data.lines.filter(l => l.coms.includes(c.name)).length;
      const lines = data.lines.map((l, i) => [l, i]).filter(([l]) => l.coms.includes(c.name));
      return `<li><label><input type="checkbox" data-c="${esc(c.name)}" ${picked.has(c.name) ? 'checked' : ''}><span>${esc(c.name)}</span><em>${n} ligne${n > 1 ? 's' : ''}</em></label>
        <details ${open.has(c.name) ? 'open' : ''} data-o="${esc(c.name)}"><summary>Voir les lignes</summary><ul class="sp-lines">${lines.map(([l, i]) =>
          `<li><button data-l="${i}" class="${i === sel ? 'on' : ''}"><i style="background:${l.color}"></i><b>${esc(l.ref)}</b><span>${esc(l.name)}</span></button></li>`).join('')}</ul></details></li>`;
    }).join('');
    const shown = data.lines.filter(visible);
    document.getElementById('spCount').textContent = `${shown.length} ligne${shown.length > 1 ? 's' : ''} affichée${shown.length > 1 ? 's' : ''} sur ${data.lines.length}`;
  }
  function applyFilter() {
    if (!data || !map.getLayer('sotra-line')) return;
    const ids = data.lines.map((l, i) => visible(l) ? i : -1).filter(i => i >= 0);
    map.setFilter('sotra-line', ['in', ['id'], ['literal', ids]]);
    const stopF = sel >= 0 ? ['in', data.lines[sel].ref, ['get', 'refsA']] : ['any', ...[...picked].map(n => ['in', n, ['get', 'coms']]), ['==', 1, 0]];
    map.setFilter('sotra-stop', stopF); map.setFilter('sotra-stop-name', ['all', stopF, ['!=', ['get', 'name'], '']]);
    map.setPaintProperty('sotra-line', 'line-width', sel >= 0 ? ['interpolate', ['linear'], ['zoom'], 11, 4, 16, 8] : ['interpolate', ['linear'], ['zoom'], 11, 1.4, 16, 4]);
    map.setPaintProperty('sotra-line', 'line-opacity', sel >= 0 ? 1 : .7);
    map.setPaintProperty('sotra-stop', 'icon-opacity', sel >= 0 ? 1 : ['step', ['zoom'], 0, 14.5, 1]);
    const box = document.getElementById('spSel');
    if (sel >= 0) { const l = data.lines[sel]; box.hidden = false;
      box.innerHTML = `<i style="background:${l.color}"></i><span><b>Ligne ${esc(l.ref)}</b> ${esc(l.name)}<small>${l.km.toLocaleString('fr-FR')} km · ${l.stops.length} arrêts · bus simulés</small></span><button id="spBack">Toutes les lignes</button>`;
      document.getElementById('spBack').onclick = () => selectLine(-1); }
    else box.hidden = true;
    paintPanel();
    try { localStorage.setItem('aq-sotra-com2', JSON.stringify([...picked])); } catch (e) { /* rien */ }
  }
  /* choisir une ligne : son itinéraire est tracé, la carte s'y cadre, et seuls ses bus roulent */
  /* mode « itinéraire seul » : quand une ligne est choisie, on masque les routes, la circulation
     et les autres communes ; seules restent la ligne et les communes qu'elle traverse */
  const ROADS = ['road-minor', 'road-glow', 'road-main', 'rail', 'street-name', 'aeroway'];
  let roadVis = null;
  function focusMode(l) {
    if (l) {
      if (!roadVis) roadVis = ROADS.map(id => [id, map.getLayer(id) ? map.getLayoutProperty(id, 'visibility') || 'visible' : null]);
      vis(ROADS, false);
      const f = ['in', ['get', 'name'], ['literal', l.coms]];
      ['com-fill', 'com-line', 'com-glow'].forEach(id => map.getLayer(id) && map.setFilter(id, f));
      if (typeof carCanvas !== 'undefined') carCanvas.style.display = 'none';
      document.body.classList.add('line-focus');
    } else {
      if (roadVis) roadVis.forEach(([id, v]) => { if (v) map.setLayoutProperty(id, 'visibility', v); }); roadVis = null;
      ['com-fill', 'com-line', 'com-glow'].forEach(id => map.getLayer(id) && map.setFilter(id, null));
      if (typeof carCanvas !== 'undefined') carCanvas.style.display = '';
      document.body.classList.remove('line-focus');
    }
  }
  function selectLine(i) {
    sel = i; popup && popup.remove();
    buses = sel >= 0 ? [0, .2, .4, .6, .8].map(f => ({ l: data.lines[sel], s: data.lines[sel].len * f, dir: f < .5 ? 1 : -1 }))
                     : data.lines.flatMap(l => [0, .5].map(f => ({ l, s: l.len * f, dir: f ? -1 : 1 })));
    applyFilter(); focusMode(sel >= 0 ? data.lines[sel] : null);
    if (sel >= 0) { const b = data.lines[sel].line.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [180, 90, -180, -90]);
      userTouched = true; G.spin = false;
      map.fitBounds(b, { padding: innerWidth > 900 ? { top: 120, bottom: 60, left: 380, right: 300 } : { top: 100, bottom: 320, left: 20, right: 20 }, pitch: 45, duration: 1800 }); }
  }
  panel.addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (b) { SFX.click(); selectLine(+b.dataset.l === sel ? -1 : +b.dataset.l); } });
  panel.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.o) d.open ? open.add(d.dataset.o) : open.delete(d.dataset.o); }, true);
  panel.addEventListener('change', e => { const c = e.target.dataset.c; if (!c) return; e.target.checked ? picked.add(c) : picked.delete(c); if (sel >= 0) selectLine(-1); else applyFilter(); });
  document.getElementById('spAll').onclick = () => { COMS.forEach(c => picked.add(c.name)); sel >= 0 ? selectLine(-1) : applyFilter(); };
  document.getElementById('spNone').onclick = () => { picked.clear(); sel >= 0 ? selectLine(-1) : applyFilter(); };
  document.getElementById('spClose').onclick = () => { panel.hidden = true; };

  /* ---------- données ---------- */
  const dist = (a, b) => Math.hypot((b[0] - a[0]) * 110.8, (b[1] - a[1]) * 110.6);
  function prep(l, k) {
    l.color = PAL[k % PAL.length]; l.cum = [0];
    for (let i = 1; i < l.line.length; i++) l.cum.push(l.cum[i - 1] + dist(l.line[i - 1], l.line[i]));
    l.len = l.cum[l.cum.length - 1];
    const set = new Set(); l.line.forEach((p, i) => { if (i % 2 === 0) { const c = communeAt(p); if (c) set.add(c.name); } }); l.coms = [...set];   // communes traversées
  }
  function posOn(l, s) { const c = l.cum; let i = 1; while (i < c.length - 1 && c[i] < s) i++; const t = (s - c[i - 1]) / ((c[i] - c[i - 1]) || 1), a = l.line[i - 1], b = l.line[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  async function load() {
    if (data) return data;
    const r = await fetch('data/sotra.json'); data = await r.json();
    data.lines.forEach(prep);
    // arrêts uniques, avec leur nom, les lignes qui s'y arrêtent et leur commune
    const stops = new Map(); allStops = stops;
    data.lines.forEach(l => l.stops.forEach(s => { const k = s[0] + ',' + s[1]; if (!stops.has(k)) { const c = communeAt([s[0], s[1]]); stops.set(k, { p: [s[0], s[1]], name: s[2] || '', refs: new Set(), coms: c ? [c.name] : [] }); } stops.get(k).refs.add(l.ref); }));
    map.addSource('sotra', { type: 'geojson', data: { type: 'FeatureCollection', features: data.lines.map((l, i) => ({ type: 'Feature', id: i, properties: { ref: l.ref, color: l.color }, geometry: { type: 'LineString', coordinates: l.line } })) } });
    map.addSource('sotra-stops', { type: 'geojson', data: { type: 'FeatureCollection', features: [...stops.values()].map(s => ({ type: 'Feature',
      properties: { name: s.name, refsA: [...s.refs], refs: [...s.refs].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })).join(' · '), coms: s.coms }, geometry: { type: 'Point', coordinates: s.p } })) } });
    const before = map.getLayer('city-glow') ? 'city-glow' : undefined;
    map.addLayer({ id: 'sotra-line', type: 'line', source: 'sotra', layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': ['get', 'color'], 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.4, 16, 4], 'line-opacity': .7 } }, before);
    /* pictogramme « arrêt de bus » : petit panneau carré avec un bus, dessiné une fois */
    if (!map.hasImage('bus-stop')) {
      const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d');
      g.fillStyle = '#ffffff'; g.strokeStyle = '#13262f'; g.lineWidth = 3;
      g.beginPath(); g.roundRect(3, 3, 34, 34, 8); g.fill(); g.stroke();
      g.fillStyle = '#13262f'; g.beginPath(); g.roundRect(11, 9, 18, 19, 3); g.fill();              // le bus
      g.fillStyle = '#ffffff'; g.fillRect(13.5, 12, 13, 6);                                            // pare-brise
      g.fillRect(13, 22, 3, 2.5); g.fillRect(24, 22, 3, 2.5);                                          // phares
      g.fillStyle = '#13262f'; g.fillRect(12.5, 28, 4, 3.5); g.fillRect(23.5, 28, 4, 3.5);             // roues
      map.addImage('bus-stop', g.getImageData(0, 0, 40, 40), { pixelRatio: 2 });
    }
    map.addLayer({ id: 'sotra-stop', type: 'symbol', source: 'sotra-stops',
      layout: { 'icon-image': 'bus-stop', 'icon-size': ['interpolate', ['linear'], ['zoom'], 11, .6, 14, .8, 17, 1.05], 'icon-allow-overlap': true, 'icon-ignore-placement': true },
      paint: { 'icon-opacity': ['step', ['zoom'], 0, 14.5, 1] } }, before);
    // noms des arrêts : seulement en zoomant, sans chevauchement (la carte n'est pas encombrée)
    map.addLayer({ id: 'sotra-stop-name', type: 'symbol', source: 'sotra-stops', minzoom: 16.4, filter: ['!=', ['get', 'name'], ''],
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
      paint: { 'text-color': '#13262f', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } }, before);
    buses = data.lines.flatMap(l => [0, .5].map(f => ({ l, s: l.len * f, dir: f ? -1 : 1 })));     // deux bus par ligne, aller-retour
    const pop = (ll, html) => { popup && popup.remove(); popup = new maplibregl.Popup({ className: 'aq-pop', maxWidth: '280px', offset: 8 }).setLngLat(ll).setHTML(html).addTo(map); };
    map.on('click', 'sotra-stop', e => {
      if (!on || window.AQ_PICKING || (sel < 0 && map.getZoom() < 14.5)) return; const p = e.features[0].properties;
      pop(e.lngLat, `<span class="pop-type"><i style="background:#ffffff;border:1px solid #13262f"></i>Arrêt SOTRA</span><b>${esc(p.name || 'Arrêt sans nom')}</b><small>Lignes : ${esc(p.refs)}</small>`);
    });
    map.on('click', 'sotra-line', e => {
      if (!on || window.AQ_PICKING || ((sel >= 0 || map.getZoom() >= 14.5) && map.queryRenderedFeatures(e.point, { layers: ['sotra-stop'] }).length)) return;
      const l = data.lines[e.features[0].id];
      pop(e.lngLat, `<span class="pop-type"><i style="background:${l.color}"></i>Ligne SOTRA ${esc(l.ref)}</span><b>${esc(l.name)}</b><small>${l.km.toLocaleString('fr-FR')} km · ${l.stops.length} arrêts · passe par ${esc(l.coms.join(', '))} · bus simulés</small>`);
    });
    ['sotra-line', 'sotra-stop'].forEach(id => { map.on('mouseenter', id, () => { if (on) map.getCanvas().style.cursor = 'pointer'; }); map.on('mouseleave', id, () => { if (on) map.getCanvas().style.cursor = ''; }); });
    applyFilter();
    return data;
  }

  /* ---------- itinéraire : marche + une ou deux lignes SOTRA ----------
     temps estimés : marche 4,5 km/h, bus 18 km/h, 8 min d'attente par bus */
  const WALK = 4.5, BUS = 18, WAIT = 8, NEAR = .8;
  const kmD = (a, b) => dist(a, b);
  function sOn(l, p) {                             // position (km) d'un point sur une ligne : projection sur le tracé
    let best = 1e9, bs = 0;
    for (let i = 1; i < l.line.length; i++) { const a = l.line[i - 1], b = l.line[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-12;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)), q = [a[0] + dx * t, a[1] + dy * t], d = kmD(p, q);
      if (d < best) { best = d; bs = l.cum[i - 1] + (l.cum[i] - l.cum[i - 1]) * t; } }
    return bs;
  }
  function slice(l, s1, s2) { const a = Math.min(s1, s2), b = Math.max(s1, s2), out = [posOn(l, a)];
    l.line.forEach((p, i) => { if (l.cum[i] > a && l.cum[i] < b) out.push(p); }); out.push(posOn(l, b)); return out; }
  function plan(A, B) {
    const byRef = new Map(data.lines.map(l => [l.ref, l]));
    const st = [...allStops.values()];
    const near = P => st.map(x => ({ x, w: kmD(P, x.p) })).filter(o => o.w < NAMED(o)).sort((a, b) => a.w - b.w).slice(0, 25);
    const NAMED = () => NEAR;
    const nA = near(A), nB = near(B);
    const direct = kmD(A, B), walkOnly = { t: direct * 1.25 / WALK * 60, legs: [{ k: 'walk', a: A, b: B, d: direct * 1.25 }] };
    let best = walkOnly;
    const ride = (l, x, y) => Math.abs(sOn(l, y.p) - sOn(l, x.p));
    // un seul bus
    for (const a of nA) for (const b of nB) for (const r of a.x.refs) { if (!b.x.refs.has(r)) continue; const l = byRef.get(r); if (!l) continue;
      const d = ride(l, a.x, b.x), t = (a.w + b.w) * 1.25 / WALK * 60 + WAIT + d / BUS * 60;
      if (t < best.t) best = { t, legs: [{ k: 'walk', a: A, b: a.x.p, d: a.w * 1.25 }, { k: 'bus', l, x: a.x, y: b.x, d }, { k: 'walk', a: b.x.p, b: B, d: b.w * 1.25 }] }; }
    // deux bus, avec correspondance à un arrêt commun
    const linesA = new Map(), linesB = new Map();
    nA.forEach(a => a.x.refs.forEach(r => { if (!linesA.has(r) || linesA.get(r).w > a.w) linesA.set(r, a); }));
    nB.forEach(b => b.x.refs.forEach(r => { if (!linesB.has(r) || linesB.get(r).w > b.w) linesB.set(r, b); }));
    for (const [ra, a] of linesA) for (const [rb, b] of linesB) {
      if (ra === rb) continue; const la = byRef.get(ra), lb = byRef.get(rb); if (!la || !lb) continue;
      for (const x of st) { if (!x.refs.has(ra) || !x.refs.has(rb)) continue;
        const d1 = ride(la, a.x, x), d2 = ride(lb, x, b.x), t = (a.w + b.w) * 1.25 / WALK * 60 + 2 * WAIT + (d1 + d2) / BUS * 60;
        if (t < best.t) best = { t, legs: [{ k: 'walk', a: A, b: a.x.p, d: a.w * 1.25 }, { k: 'bus', l: la, x: a.x, y: x, d: d1 }, { k: 'bus', l: lb, x, y: b.x, d: d2 }, { k: 'walk', a: b.x.p, b: B, d: b.w * 1.25 }] }; } }
    return best;
  }
  let pick = 0, pA = null, mA = null, mB = null;
  const pin = t => { const e = document.createElement('div'); e.className = 'iti-pin'; e.textContent = t; return e; };
  function clearIti() {
    mA && mA.remove(); mB && mB.remove(); mA = mB = null; pick = 0; window.AQ_PICKING = false; document.body.classList.remove('picking');
    const src = map.getSource('iti'); if (src) src.setData({ type: 'FeatureCollection', features: [] });
    document.getElementById('spItiRes').innerHTML = ''; document.getElementById('spIti').textContent = 'Itinéraire : choisir départ et arrivée';
    map.getCanvas().style.cursor = '';
  }
  function showIti(A, B) {
    const r = plan(A, B), feats = [];
    r.legs.forEach(g => { if (g.k === 'walk') feats.push({ type: 'Feature', properties: { k: 'walk', c: '#13262f' }, geometry: { type: 'LineString', coordinates: [g.a, g.b] } });
      else feats.push({ type: 'Feature', properties: { k: 'bus', c: g.l.color }, geometry: { type: 'LineString', coordinates: slice(g.l, sOn(g.l, g.x.p), sOn(g.l, g.y.p)) } }); });
    if (!map.getSource('iti')) {
      map.addSource('iti', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'iti-bus-halo', type: 'line', source: 'iti', filter: ['==', ['get', 'k'], 'bus'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 11 } });
      map.addLayer({ id: 'iti-bus', type: 'line', source: 'iti', filter: ['==', ['get', 'k'], 'bus'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 6.5 } });
      map.addLayer({ id: 'iti-walk', type: 'line', source: 'iti', filter: ['==', ['get', 'k'], 'walk'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#13262f', 'line-width': 3, 'line-dasharray': [.5, 1.6] } });
    }
    map.getSource('iti').setData({ type: 'FeatureCollection', features: feats });
    const m = d => d < 1 ? Math.round(d * 100) * 10 + ' m' : d.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' km';
    const steps = r.legs.map(g => g.k === 'walk' ? `<li class="w"><b>À pied</b> ${m(g.d)} · ${Math.max(1, Math.round(g.d / WALK * 60))} min</li>`
      : `<li style="--c:${g.l.color}"><b>Ligne ${esc(g.l.ref)}</b> de « ${esc(g.x.name || 'arrêt')} » à « ${esc(g.y.name || 'arrêt')} » · ${m(g.d)}</li>`).join('');
    document.getElementById('spItiRes').innerHTML = `<p class="iti-t">Environ <b>${Math.round(r.t)} min</b>${r.legs.length === 1 ? ' à pied (aucun bus utile tout près)' : ''}</p><ol class="iti-steps">${steps}</ol>
      <p class="iti-note">Estimation : attente moyenne de ${WAIT} min par bus, sans le trafic réel.</p>`;
    const bb = feats.flatMap(f => f.geometry.coordinates).reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [180, 90, -180, -90]);
    userTouched = true; G.spin = false;
    map.fitBounds(bb, { padding: innerWidth > 900 ? { top: 130, bottom: 60, left: 380, right: 320 } : { top: 100, bottom: 320, left: 30, right: 30 }, pitch: 40, duration: 1500 });
  }
  map.on('click', e => {
    if (!on || !pick) return; const p = [e.lngLat.lng, e.lngLat.lat];
    if (pick === 1) { pA = p; mA && mA.remove(); mA = new maplibregl.Marker({ element: pin('A') }).setLngLat(p).addTo(map); pick = 2; document.getElementById('spIti').textContent = "Touche maintenant l'arrivée (B)"; return; }
    mB && mB.remove(); mB = new maplibregl.Marker({ element: pin('B') }).setLngLat(p).addTo(map); pick = 0;
    setTimeout(() => { window.AQ_PICKING = false; document.body.classList.remove('picking'); }, 50); map.getCanvas().style.cursor = '';
    document.getElementById('spIti').textContent = 'Nouvel itinéraire'; showIti(pA, p);
  });
  panel.querySelector('#spIti').onclick = async () => { SFX.click(); if (sel >= 0) selectLine(-1); clearIti(); pick = 1; window.AQ_PICKING = true; document.body.classList.add('picking');
    document.getElementById('spIti').textContent = 'Touche la carte au départ (A)…'; map.getCanvas().style.cursor = 'crosshair'; };

  /* ---------- les bus (simulés) : petits traits allongés, orientés dans leur sens de marche ---------- */
  function draw(t) {
    raf = requestAnimationFrame(draw);
    const dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t;
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (document.hidden || document.body.classList.contains('racing') || (typeof dragging !== 'undefined' && dragging)) return;
    const step = KMH * ACCEL / 3600 * dt, z = map.getZoom(), big = z >= 14;
    const len = big ? 30 : Math.max(6, (z - 9) * 2.4), wid = big ? 9 : Math.max(2.5, (z - 9) * .9);
    ctx.lineCap = 'round';
    for (const b of buses) {
      b.s += b.dir * step; if (b.s > b.l.len) { b.s = b.l.len; b.dir = -1; } else if (b.s < 0) { b.s = 0; b.dir = 1; }
      if (!visible(b.l)) continue;
      const p = map.project(posOn(b.l, b.s)); if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;
      const q = map.project(posOn(b.l, Math.max(0, Math.min(b.l.len, b.s - b.dir * .08))));
      let dx = p.x - q.x, dy = p.y - q.y; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
      const tx = p.x - dx * len, ty = p.y - dy * len;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = wid + 3; ctx.stroke();
      ctx.strokeStyle = b.l.color; ctx.lineWidth = wid; ctx.stroke();
      if (big) { ctx.fillStyle = '#ffffff'; ctx.font = '700 9px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.l.ref, (p.x + tx) / 2, (p.y + ty) / 2 + .5); }
    }
  }

  async function toggle(state, quiet) {
    on = state; btn.setAttribute('aria-pressed', on);
    if (on) {
      try { await load(); } catch (e) { on = false; btn.setAttribute('aria-pressed', false); toast('Lignes SOTRA indisponibles', 'ko', 1400); return; }
      if (!cv.parentNode) map.getContainer().appendChild(cv);
      vis(['sotra-line', 'sotra-stop', 'sotra-stop-name'], true); cv.hidden = false; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(draw);
      panel.hidden = !!quiet; paintPanel();
      if (!quiet) toast(`${data.lines.length} lignes SOTRA · bus simulés`, '', 1500);
    } else {
      if (sel >= 0) selectLine(-1); clearIti();
      vis(['sotra-line', 'sotra-stop', 'sotra-stop-name'], false); cv.hidden = true; panel.hidden = true; cancelAnimationFrame(raf); popup && popup.remove();
    }
    try { localStorage.setItem('aq-sotra', on ? '1' : ''); } catch (e) { /* rien */ }
  }
  // un seul panneau ouvert à la fois sur tablette et téléphone
  new MutationObserver(() => { if (!panel.hidden && innerWidth < 1300) document.querySelectorAll('.ville-panel').forEach(p => { p.hidden = true; }); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  btn.onclick = () => { SFX.click(); if (on && panel.hidden) { panel.hidden = false; return; } toggle(!on); };   // bus affichés, panneau fermé : on rouvre le panneau
  const start = () => { let s = ''; try { s = localStorage.getItem('aq-sotra'); } catch (e) { /* rien */ } if (s === '1') toggle(true, true); };
  if (typeof mapReady !== 'undefined' && mapReady) start(); else map.once('load', () => setTimeout(start, 50));
})();
