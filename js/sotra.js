/* =====================================================================
   BUS SOTRA (Abidjan seulement)
   - les lignes, leurs arrêts et les noms des arrêts : OpenStreetMap (data/sotra.json)
   - les bus qui roulent sont une SIMULATION : la SOTRA ne publie pas
     la position de ses bus en données ouvertes.
   Bouton « Bus SOTRA » dans la barre du haut : il ouvre un panneau où l'on
   coche les communes ; seules les lignes qui y passent restent affichées.
   Clic sur une ligne = sa fiche ; clic sur un arrêt = son nom et ses lignes.
   ===================================================================== */
/* tracé sur les vraies rues et pistes (OpenStreetMap) : à pied ou en voiture, avec un 2e serveur si le 1er ne répond pas */
const roadCache = new Map();
function roadLine(pts, foot) {
  const q = pts.map(p => p[0].toFixed(5) + ',' + p[1].toFixed(5)).join(';'), k = (foot ? 'f' : 'c') + q;
  const urls = foot ? ['https://routing.openstreetmap.de/routed-foot/route/v1/foot/'] : ['https://router.project-osrm.org/route/v1/driving/', 'https://routing.openstreetmap.de/routed-car/route/v1/driving/'];
  if (!roadCache.has(k)) roadCache.set(k, (async () => { for (const u of urls) { try { const ac = new AbortController(); setTimeout(() => ac.abort(), 7000);
    const j = await (await fetch(u + q + '?overview=full&geometries=geojson', { signal: ac.signal })).json(); const r = j.routes && j.routes[0];
    if (r) return { line: r.geometry.coordinates, d: r.distance / 1000, t: r.duration / 60 }; } catch (e) { /* serveur suivant */ } } return null; })());
  return roadCache.get(k);
}
window.AQ_ROAD = roadLine;   // aussi pour les taxis de Daloa, Yamoussoukro et Bouaké
(() => {
  const btn = document.getElementById('sotraBtn');
  if (typeof CITY === 'undefined' || CITY.id !== 'abidjan') { if (btn) btn.remove(); return; }
  const PAL = ['#f77f00', '#009e60', '#2a7fc0', '#d63c2e', '#8a5cc2', '#c99a10', '#0f9aa8', '#b5446e'];
  const KMH = 22, ACCEL = 6;                       // vitesse moyenne d'un bus, et accélération de la simulation
  let data = null, on = false, buses = [], raf = 0, last = 0, popup = null, sel = -1, allStops = null;   // sel : ligne choisie dans la liste (-1 = aucune)
  const picked = new Set();                         // communes cochées (aucune au départ)
  try { localStorage.removeItem('aq-sotra-com2'); } catch (e) { /* rien */ }   // pas de mémoire : aucun arrêt affiché tant que l'utilisateur ne coche pas une commune
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); cv.className = 'traffic sotra-cv';
  const esc = t => String(t).replace(/[<>&"]/g, '');

  /* ---------- panneau : cocher les communes ---------- */
  const panel = document.createElement('aside'); panel.className = 'sotra-panel'; panel.hidden = true;
  panel.innerHTML = `<div class="sp-top"><b>Transports &amp; itinéraires</b><button class="x" id="spClose" aria-label="Fermer le panneau"><i data-ic="close"></i></button></div>
    <p class="sp-note">Coche les communes : seules les lignes qui y passent restent affichées. Bus simulés.</p>
    <div class="sp-iti"><p class="vp-h">Itinéraire</p>
      <div class="iti-f"><span class="iti-k">A</span><input id="itA" type="text" placeholder="Départ : adresse, quartier, lieu…" autocomplete="off"><button id="itAM" title="Choisir sur la carte" aria-label="Choisir le départ sur la carte"><i data-ic="pin"></i></button></div><ul class="iti-list" id="itAL"></ul>
      <div class="iti-f"><span class="iti-k">B</span><input id="itB" type="text" placeholder="Arrivée : adresse, quartier, lieu…" autocomplete="off"><button id="itBM" title="Choisir sur la carte" aria-label="Choisir l'arrivée sur la carte"><i data-ic="pin"></i></button></div><ul class="iti-list" id="itBL"></ul>
      <div class="iti-fav" id="itFav"></div><button id="spIti" class="sp-iti-clear">Effacer</button><div id="spItiRes"></div></div>
    <div class="sp-off"><button id="spOff" class="sp-off-b">Garder la carte d'Abidjan hors ligne</button><p class="sp-off-n" id="spOffN">Environ 20 Mo, en Wi-Fi de préférence. Ensuite la carte s'affiche même sans réseau.</p></div>
    <p class="vp-h sp-lines-h">Lignes de bus SOTRA</p><div class="sp-act"><button id="spAll">Tout cocher</button><button id="spNone">Tout décocher</button></div>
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
    const stopF = sel >= 0 ? ['in', data.lines[sel].ref, ['get', 'refsA']] : ['any', ...[...picked].map(n => ['in', n, ['get', 'coms']]), ['boolean', false]];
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
  const dist = (a, b) => { const x = (b[0] - a[0]) * 110.8, y = (b[1] - a[1]) * 110.6; return Math.sqrt(x * x + y * y); };   // plus rapide que Math.hypot (appelé des millions de fois)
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
    vis(['sotra-line', 'sotra-stop', 'sotra-stop-name'], on);       // rien n'apparaît tant que l'utilisateur n'a pas allumé les bus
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

  /* ---------- itinéraire « comme sur une appli » : bus SOTRA, wôrô-wôrô ou taxi, à pied ----------
     Temps estimés : marche 4,5 km/h, bus 18 km/h + 8 min d'attente, voiture = trajet routier OSRM × 1,4 (trafic) + 5 min d'attente.
     Adresses : recherche OpenStreetMap (Nominatim), limitée à Abidjan. */
  const WALK = 4.5, BUS = 18, WAIT = 8, NEAR = .8;
  const kmD = (a, b) => dist(a, b);
  function sOn(l, p) {                             // position (km) d'un point sur une ligne : projection sur le tracé (mémorisée)
    const key = p[0] + ',' + p[1]; l.sc = l.sc || new Map(); if (l.sc.has(key)) return l.sc.get(key);
    let best = 1e9, bs = 0;
    for (let i = 1; i < l.line.length; i++) { const a = l.line[i - 1], b = l.line[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-12;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)), q = [a[0] + dx * t, a[1] + dy * t], d = kmD(p, q);
      if (d < best) { best = d; bs = l.cum[i - 1] + (l.cum[i] - l.cum[i - 1]) * t; } }
    l.sc.set(key, bs); return bs;
  }
  function slice(l, s1, s2) { const a = Math.min(s1, s2), b = Math.max(s1, s2), out = [posOn(l, a)];
    l.line.forEach((p, i) => { if (l.cum[i] > a && l.cum[i] < b) out.push(p); }); out.push(posOn(l, b)); return s1 <= s2 ? out : out.reverse(); }
  /* réseau complet : arrêts, lignes SOTRA, bateaux-bus, et marche entre arrêts proches ;
     on cherche le trajet le plus rapide (algorithme de Dijkstra), avec autant de correspondances que nécessaire */
  let graph = null, ferriesData = [];
  /* lignes de transport data.gouv.ci, utilisées par le calcul d'itinéraire (chargées seulement à la première recherche) */
  let resData = null;
  const RES_COL = { gbaka: '#7b3fa0', woro: '#1fa34a', bus: '#e5600b', boat: '#1a7fb0' };
  const RES_NAME = { gbaka: 'gbaka', woro: 'wôrô-wôrô', bus: 'bus', boat: 'bateau' };
  const resGroup = n => /^Gbaka/.test(n) ? 'gbaka' : /^Woro/.test(n) ? 'woro' : ['monbato', 'Aqualines', 'STL'].includes(n) ? 'boat' : 'bus';
  async function loadRes() {
    if (resData) return resData;
    try { const [a, b] = await Promise.all([fetch('data/reseaux.json').then(r => r.json()), fetch('data/reseaux-trajets.json').then(r => r.json())]);
      resData = { nets: a.nets, lines: a.lines.map(l => ({ n: l.n, k: l.k, f: l.f, c: l.c })), r: b.r }; graph = null; } catch (e) { /* sans ces lignes */ }
    return resData;
  }
  const nearName = p => { let best = '', bd = .6; if (allStops) allStops.forEach(x => { if (!x.name) return; const d = kmD(p, x.p); if (d < bd) { bd = d; best = x.name; } }); return best; };
  const where = x => x.name ? `l'arrêt « ${esc(x.name)} »` : (n => n ? `près de « ${esc(n)} »` : 'le bord de la route')(nearName(x.p));
  const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;
  const at = x => x.name ? `à l'arrêt « ${esc(x.name)} »` : (n => n ? `près de « ${esc(n)} »` : 'au bord de la route')(nearName(x.p));
  function buildGraph() {
    const nodes = [], sIdx = new Map();
    const addStop = (key, x) => { if (sIdx.has(key)) return sIdx.get(key); sIdx.set(key, nodes.length); nodes.push({ k: 's', x, adj: [] }); return nodes.length - 1; };
    allStops.forEach((x, key) => addStop(key, x));
    const link = (a, b, t, kind) => nodes[a].adj.push([b, t, kind]);
    const addLine = (l, ord, speed, wait) => {
      let prev = null;
      ord.forEach(o => { const si = o.si, ln = nodes.length; nodes.push({ k: 'l', l, si, adj: [] });
        link(si, ln, wait, 'board'); link(ln, si, 0, 'alight');
        if (prev) { const dt = Math.abs(o.v - prev.v) / speed * 60; link(prev.n, ln, dt, 'ride'); link(ln, prev.n, dt, 'ride'); }
        prev = { n: ln, v: o.v }; });
    };
    data.lines.forEach(l => {
      const ord = [...new Map(l.stops.map(s => [s[0] + ',' + s[1], s])).values()]
        .map(s => ({ si: sIdx.get(s[0] + ',' + s[1]), v: sOn(l, s) })).filter(o => o.si != null).sort((a, b) => a.v - b.v);
      addLine(l, ord, BUS, WAIT);
    });
    ferriesData.forEach((f, i) => {                // bateau-bus : un trajet entre deux débarcadères
      const fl = { ref: f.ref || '', name: f.name || 'Traversée', op: f.op || '', color: '#0f8fb8', ferry: true, line: f.line };
      fl.cum = [0]; for (let k = 1; k < fl.line.length; k++) fl.cum.push(fl.cum[k - 1] + dist(fl.line[k - 1], fl.line[k])); fl.len = fl.cum[fl.cum.length - 1];
      const ends = [fl.line[0], fl.line[fl.line.length - 1]].map((p, j) => { const x = { p, name: 'Débarcadère ' + (fl.name.split(/\s*[→-]\s*/)[j ? 1 : 0] || ''), refs: new Set() }; return { si: addStop('f' + i + '-' + j, x), v: j ? fl.len : 0 }; });
      fl.stops = ends.map(e => nodes[e.si].x.p);
      addLine(fl, ends, 20, 15);
    });
    // lignes data.gouv.ci (gbaka, wôrô-wôrô, monbus, bateaux) : on monte et on descend tous les 300 m environ le long du trajet
    if (resData) resData.lines.forEach((rl, li) => {
      const net = resData.nets[rl.k] || '', g = resGroup(net), mins = /^\d+$/.test(rl.f) ? +rl.f : /^\d\d:\d\d$/.test(rl.f) ? +rl.f.slice(0, 2) * 60 + +rl.f.slice(3) : 0;
      const speed = { gbaka: 22, woro: 20, boat: 18 }[g] || (net === 'Express' ? 25 : 18);
      const wait = Math.min(20, Math.max(3, mins ? mins / 2 : { gbaka: 10, woro: 6, boat: 15 }[g] || 10));
      (resData.r[li] || []).forEach((ch, ci) => {
        const l = { res: g, net, ref: rl.c || '', name: (rl.n || net).replace(/^[^:]{1,25}:\s*/, ''), op: net, color: RES_COL[g], line: ch, speed };
        l.cum = [0]; for (let k = 1; k < ch.length; k++) l.cum.push(l.cum[k - 1] + dist(ch[k - 1], ch[k])); l.len = l.cum[l.cum.length - 1];
        const ord = []; ch.forEach((p, k) => { if (k % 2 && k !== ch.length - 1) return; ord.push({ si: addStop('r' + li + '-' + ci + '-' + k, { p, name: '', refs: new Set(), res: true }), v: l.cum[k] }); });
        l.stops = ord.map(o => nodes[o.si].x.p);
        addLine(l, ord, speed, wait + 4);
      });
    });
    // marche entre arrêts proches (moins de 350 m), grâce à une grille
    // chaque paire d'arrêts n'est mesurée qu'une fois (tableaux plats : 2 à 3 fois plus rapide)
    const cell = new Map(), C = .0035, S = [], X = [], Y = [];
    nodes.forEach((n, i) => { if (n.k !== 's') return; const k = S.length; S.push(i); X.push(n.x.p[0] * 110.8); Y.push(n.x.p[1] * 110.6);
      const key = Math.floor(n.x.p[0] / C) * 4096 + Math.floor(n.x.p[1] / C); let c = cell.get(key); if (!c) cell.set(key, c = []); c.push(k); });
    const NB = 10, BD = new Float64Array(S.length * NB).fill(Infinity), BJ = new Int32Array(S.length * NB);   // les 10 plus proches de chaque arrêt, sans tri
    const keep = (k, d, j) => { const o = k * NB; if (d >= BD[o + NB - 1]) return; let m = NB - 1; while (m > 0 && BD[o + m - 1] > d) { BD[o + m] = BD[o + m - 1]; BJ[o + m] = BJ[o + m - 1]; m--; } BD[o + m] = d; BJ[o + m] = j; };
    for (let k = 0; k < S.length; k++) { const p = nodes[S[k]].x.p, cx = Math.floor(p[0] / C), cy = Math.floor(p[1] / C), x = X[k], y = Y[k];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = cell.get((cx + a) * 4096 + cy + b); if (!c) continue;
        for (let m = 0; m < c.length; m++) { const j = c[m]; if (j <= k) continue; const dx = X[j] - x, dy = Y[j] - y, d2 = dx * dx + dy * dy;
          if (d2 < .1225) { const d = Math.sqrt(d2); keep(k, d, j); keep(j, d, k); } } } }
    for (let k = 0; k < S.length; k++) for (let m = 0; m < NB; m++) { const d = BD[k * NB + m]; if (d === Infinity) break; link(S[k], S[BJ[k * NB + m]], d * 1.25 / WALK * 60, 'walk'); }   // les 10 arrêts les plus proches à pied
    graph = { nodes };
  }
  function planBus(A, B, all) {          // all : avec les lignes data.gouv.ci (gbaka, wôrô-wôrô…)
    if (!graph) buildGraph();
    const N = graph.nodes, D = new Float64Array(N.length).fill(Infinity), P = new Int32Array(N.length).fill(-1), K = new Array(N.length), done = new Uint8Array(N.length);
    const heap = []; const push = (d, i) => { heap.push([d, i]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
    N.forEach((n, i) => { if (n.k !== 's') return; const d = kmD(A, n.x.p); if (d < 1.5) { D[i] = d * 1.25 / WALK * 60; K[i] = 'start'; push(D[i], i); } });
    while (heap.length) { const [d, i] = pop(); if (done[i]) continue; done[i] = 1;
      for (const [j, t, kind] of N[i].adj) { if (!all && kind === 'board' && N[j].l.res) continue; const nd = d + t; if (nd < D[j]) { D[j] = nd; P[j] = i; K[j] = kind; push(nd, j); } } }
    let best = Infinity, end = -1;
    N.forEach((n, i) => { if (n.k !== 's' || D[i] === Infinity) return; const d = kmD(n.x.p, B); if (d < 1.5) { const t = D[i] + d * 1.25 / WALK * 60; if (t < best) { best = t; end = i; } } });
    if (end < 0) return null;
    const path = []; for (let i = end; i >= 0; i = P[i]) path.unshift(i);
    const legs = [], first = N[path[0]].x;
    legs.push({ k: 'walk', a: A, b: first.p, d: kmD(A, first.p) * 1.25, to: first });
    let ride = null, nbBus = 0;
    for (let q = 1; q < path.length; q++) {
      const i = path[q], kind = K[i], n = N[i];
      if (kind === 'board') ride = { l: n.l, from: N[path[q - 1]].x };
      else if (kind === 'alight' && ride) { const y = n.x; legs.push({ k: 'bus', l: ride.l, x: ride.from, y, d: Math.abs(sOn(ride.l, y.p) - sOn(ride.l, ride.from.p)), corr: nbBus > 0 }); nbBus++; ride = null; }
      else if (kind === 'walk') { const a = N[path[q - 1]].x, b = n.x, pr = legs[legs.length - 1];
        if (pr && pr.k === 'walk') { pr.b = b.p; pr.d += kmD(a.p, b.p) * 1.25; pr.to = b; } else legs.push({ k: 'walk', a: a.p, b: b.p, d: kmD(a.p, b.p) * 1.25, to: b, mid: true }); }
    }
    const last = N[end].x; legs.push({ k: 'walk', a: last.p, b: B, d: kmD(last.p, B) * 1.25 });
    if (!legs.some(g => g.k === 'bus')) return null;
    return { t: best, legs, nbBus };
  }
  async function planCar(A, B) {
    const r = await roadLine([A, B], false);
    if (r) return { t: r.t * 1.4 + 5, d: r.d, line: r.line };
    const d = kmD(A, B) * 1.35; return { t: d / 22 * 60 + 5, d, line: [A, B] };   // hors ligne : estimation à vol d'oiseau
  }
  /* gares routières proches (pour dire « jusqu'à la gare de… ») */
  let gares = null;
  async function loadGares() { if (gares) return gares; try { const v = await (await fetch('data/ville.json')).json(); gares = v.pts.filter(p => p[2] === 'gare' && p[3]); ferriesData = v.ferries || []; graph = null; } catch (e) { gares = []; } return gares; }
  const gareNear = p => { let best = null, bd = .25; (gares || []).forEach(g => { const d = kmD(p, [g[0], g[1]]); if (d < bd) { bd = d; best = g[3]; } }); return best; };
  const mn = x => Math.max(1, Math.round(x)), m = d => d < 1 ? Math.round(d * 100) * 10 + ' m' : d.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' km';
  function dirOf(l, x, y) { const parts = l.name.split(/\s*[→-]\s*/); if (parts.length < 2) return ''; return sOn(l, y.p) >= sOn(l, x.p) ? parts[parts.length - 1] : parts[0]; }
  /* recherche d'adresse : Photon (komoot), autorise la recherche pendant la frappe ; limitée au Grand Abidjan */
  async function geoSearch(q) {
    const r = await (await fetch(`https://photon.komoot.io/api/?limit=5&lang=fr&bbox=-4.25,5.15,-3.75,5.50&q=${encodeURIComponent(q)}`)).json();
    return (r.features || []).filter(f => (f.properties.countrycode || 'CI') === 'CI').map(f => { const x = f.properties;
      return { label: [x.name || [x.housenumber, x.street].filter(Boolean).join(' '), x.name ? x.street || x.locality : x.locality, x.district || x.city].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join(', '), type: 'Adresse', p: f.geometry.coordinates }; })
      .filter(x => x.label); }
  function stopsBetween(l, x, y) {                 // arrêts parcourus, dans l'ordre, montée et descente comprises
    if (!l.stops || l.stops.length < 2) return [];
    const a = sOn(l, x.p), b = sOn(l, y.p), lo = Math.min(a, b) + .03, hi = Math.max(a, b) - .03;
    const mid = l.stops.map(s => ({ s, v: sOn(l, s) })).filter(o => o.v > lo && o.v < hi).sort((p, q) => (b >= a ? p.v - q.v : q.v - p.v));
    const nm = (s, i) => s[2] || s.name || nearName(s.p || s) || 'Arrêt ' + (i + 1);
    const list = [{ s: [x.p[0], x.p[1], x.name] }, ...mid, { s: [y.p[0], y.p[1], y.name] }].map((o, i) => ({ s: o.s, n: nm(o.s, i) }))
      .filter((o, i, all) => i === 0 || i === all.length - 1 || (o.n !== all[i - 1].n && o.n !== all[all.length - 1].n));   // même arrêt des deux côtés de la route : une seule fois
    return list;
  }
  function stopList(l, x, y, col) {
    const list = stopsBetween(l, x, y); if (list.length < 2) return '';
    return ` <details class="iti-stops"><summary>Voir les ${list.length} arrêts</summary><ol>${list.map((o, i) => { const nm = o.n;
      return `<li><button data-stop="${o.s[0]},${o.s[1]}" data-nm="${esc(nm)}" data-col="${esc(col || l.color || '')}">${esc(nm)}</button>${i === 0 ? ' <small>montée</small>' : i === list.length - 1 ? ' <small>descente</small>' : ''}</li>`; }).join('')}</ol></details>`;
  }
  function nStops(l, x, y) { const sb = stopsBetween(l, x, y); if (sb.length > 1) return sb.length - 1; const a = sOn(l, x.p), b = sOn(l, y.p), lo = Math.min(a, b), hi = Math.max(a, b); let n = 0;
    l.stops.forEach(s => { const v = sOn(l, s); if (v > lo + .02 && v <= hi + .02) n++; }); return Math.max(1, n); }

  let pick = 0, pA = null, pB = null, mA = null, mB = null, opts = [], cur = 0;
  const pin = t => { const e = document.createElement('div'); e.className = 'iti-pin'; e.textContent = t; return e; };
  function setPoint(which, p, label) {
    if (which === 'A') { pA = p; mA && mA.remove(); mA = new maplibregl.Marker({ element: pin('A') }).setLngLat(p).addTo(map); }
    else { pB = p; mB && mB.remove(); mB = new maplibregl.Marker({ element: pin('B') }).setLngLat(p).addTo(map); }
    const inp = document.getElementById(which === 'A' ? 'itA' : 'itB'); if (label) inp.value = label; else if (!inp.value) inp.value = 'Point sur la carte';
    if (pA && pB) compute();
  }
  function clearIti() {
    mA && mA.remove(); mB && mB.remove(); mA = mB = null; pA = pB = null; pick = 0; opts = []; dim(false);
    window.AQ_PICKING = false; document.body.classList.remove('picking');
    const src = map.getSource('iti'); if (src) src.setData({ type: 'FeatureCollection', features: [] });
    const ss = map.getSource('iti-stops'); if (ss) ss.setData({ type: 'FeatureCollection', features: [] });
    document.getElementById('spItiRes').innerHTML = ''; ['itA', 'itB'].forEach(id => { document.getElementById(id).value = ''; });
    map.getCanvas().style.cursor = '';
  }
  async function compute() { try { await compute2(); } catch (e) { document.getElementById('spItiRes').innerHTML = '<p class="iti-note">Calcul impossible : ' + esc(e.message) + '</p>'; } }
  async function compute2() {
    if (window.AQ_LOGIN && !AQ_LOGIN.ok() && !(await AQ_LOGIN.need('chercher un itinéraire', () => compute()))) {
      document.getElementById('spItiRes').innerHTML = '<p class="iti-note">Connectez-vous avec Google pour voir l’itinéraire.</p>'; return;
    }
    const res = document.getElementById('spItiRes'); res.innerHTML = '<p class="iti-note">Calcul des itinéraires…</p>';
    await loadGares(); await loadRes();
    const bus = planBus(pA, pB, false), mix = resData ? planBus(pA, pB, true) : null, car = await planCar(pA, pB), dWalk = kmD(pA, pB) * 1.25;
    const ca = communeAt(pA), cb = communeAt(pB), same = ca && cb && ca === cb;
    opts = [];
    if (bus) { const nb = bus.legs.filter(g => g.k === 'bus').length, boat = bus.legs.some(g => g.k === 'bus' && g.l.ferry);
      opts.push({ k: 'bus', t: bus.t, legs: bus.legs, title: (boat ? 'Bus SOTRA + bateau-bus' : 'Bus SOTRA') + (nb > 1 ? ` · ${nb - 1} correspondance${nb > 2 ? 's' : ''}` : ' · direct') }); }
    const mixRes = !!(mix && mix.legs.some(g => g.k === 'bus' && g.l.res));
    if (mixRes && (!bus || mix.t < bus.t - 1)) { const legsB = mix.legs.filter(g => g.k === 'bus'), nb = legsB.length;
      const kinds = [...new Set(legsB.map(g => g.l.res ? RES_NAME[g.l.res] : g.l.ferry ? 'bateau-bus' : 'bus SOTRA'))];
      opts.push({ k: 'bus', mix: true, t: mix.t, legs: mix.legs, title: cap(kinds.join(' + ')) + (nb > 1 ? ` · ${nb - 1} correspondance${nb > 2 ? 's' : ''}` : ' · direct') }); }
    if (car) opts.push({ k: 'car', t: car.t, car, same, title: same ? `Wôrô-wôrô (taxi partagé de ${ca.name})` : 'Taxi compteur' });
    const gNear = P => { let best = null, bd = 8; (gares || []).forEach(g => { const d = kmD(P, [g[0], g[1]]); if (d < bd) { bd = d; best = { p: [g[0], g[1]], name: g[3], d }; } }); return best; };
    const gA = gNear(pA), gB = gNear(pB);
    if (car && gA && gB && kmD(gA.p, gB.p) > 1.5 && !(mixRes && mix.legs.some(g => g.l && g.l.res === 'gbaka'))) {   // estimation seulement si aucun vrai trajet en gbaka
      const ride = car.t * 1.25 * kmD(gA.p, gB.p) / Math.max(.5, kmD(pA, pB));
      const acc = g => g.d <= 1.2 ? { woro: false, t: g.d * 1.25 / WALK * 60 } : { woro: true, t: g.d * 1.3 / 22 * 60 + 6 };   // à pied, ou wôrô-wôrô si la gare est loin
      gA.acc = acc(gA); gB.acc = acc(gB);
      opts.push({ k: 'gbaka', t: gA.acc.t + 12 + ride + gB.acc.t, gA, gB, ride, title: 'Gbaka (minibus depuis une gare)' + (gA.acc.woro || gB.acc.woro ? ' + wôrô-wôrô' : '') });
    }
    if (car) opts.push({ k: 'car', t: car.t - 5 + 7, car, vtc: true, title: 'VTC (voiture réservée par application)' });
    if (car && !same) opts.push({ k: 'car', t: car.t * 1.15 + 6, car, same: true, woro: true, title: 'Wôrô-wôrô (avec changement de commune)' });
    if (dWalk < 7) opts.push({ k: 'walk', t: dWalk / WALK * 60, d: dWalk, title: 'À pied' });
    if (!bus && !mixRes) opts.push({ k: 'none', t: 1e9, title: 'Bus SOTRA : aucun trajet trouvé à moins de 1,5 km' });
    opts.sort((a, b) => a.t - b.t); cur = 0; drawIti();
  }
  function stepsOf(o) {
    if (o.k === 'none') return ['Aucun arrêt SOTRA utile près du départ ou de l\'arrivée : essayez le taxi ou le wôrô-wôrô.'];
    if (o.k === 'walk') return [`Marchez ${mn(o.t)} min (${m(o.d)}) jusqu'à votre destination.`];
    if (o.k === 'gbaka') return [o.gA.acc.woro ? `Prenez un wôrô-wôrô jusqu'à la gare « ${esc(o.gA.name)} » (${m(o.gA.d)} · environ ${mn(o.gA.acc.t)} min).` : `Marchez ${mn(o.gA.acc.t)} min jusqu'à la gare « ${esc(o.gA.name)} ».`,
      `Prenez un gbaka vers « ${esc(o.gB.name)} » (attente d'environ 12 min, le temps que le minibus se remplisse) · environ ${mn(o.ride)} min de route.`,
      o.gB.acc.woro ? `Prenez un wôrô-wôrô jusqu'à votre destination (${m(o.gB.d)} · environ ${mn(o.gB.acc.t)} min).` : `Marchez ${mn(o.gB.acc.t)} min jusqu'à votre destination.`];
    if (o.vtc) return ['Commandez un VTC depuis votre application : le chauffeur vient vous chercher à votre position.', `Environ ${mn(o.car.t - 5)} min de trajet pour ${m(o.car.d)}, plus environ 7 min d'attente du chauffeur, selon la circulation.`, "Le prix est affiché dans l'application avant de confirmer."];
    if (o.woro) return ['Prenez un wôrô-wôrô jusqu\'à la gare de votre commune, puis un autre wôrô-wôrô (ou un gbaka) vers la commune d\'arrivée.', `Environ ${mn(o.t)} min au total, attentes comprises, selon la circulation.`];
    if (o.k === 'car') return [o.same ? `Prenez un wôrô-wôrô vers votre destination (taxi partagé : il prend d'autres passagers sur sa route).` : `Prenez un taxi compteur (orange) jusqu'à votre destination.`,
      `Environ ${mn(o.car.t)} min pour ${m(o.car.d)}, attente comprise, selon la circulation.`];
    const out = [];
    o.legs.forEach((g, i) => {
      if (g.k === 'walk' && i === 0) { const gare = gareNear(g.b); out.push(`Marchez ${mn(g.d / WALK * 60)} min (${m(g.d)}) jusqu'${g.to.name ? `à l'arrêt « ${esc(g.to.name)} »` : (n => n ? `à la route, près de « ${esc(n)} »` : 'à la route la plus proche')(nearName(g.to.p))}${gare ? ` (${esc(gare)})` : ''}.`); }
      else if (g.k === 'walk' && g.mid) out.push(`Marchez ${mn(g.d / WALK * 60)} min (${m(g.d)}) jusqu'${g.to.name ? `à l'arrêt « ${esc(g.to.name)} »` : (n => n ? `à la route, près de « ${esc(n)} »` : 'à la route la plus proche')(nearName(g.to.p))}.`);
      else if (g.k === 'bus' && g.l.res) { const nm = RES_NAME[g.l.res], net = g.l.net.replace('Woro-woro', 'Wôrô-wôrô');
        out.push(`${g.corr ? `<b>Correspondance</b> ${at(g.x)} : prenez` : `${cap(at(g.x))}, prenez`} ${g.l.res === 'bus' ? 'le' : 'un'} <b style="color:${g.col || g.l.color}">${esc(nm)}</b> « ${esc(g.l.name)} »${net && !/^monbus$/.test(net) ? ` (${esc(net)})` : ''} · environ ${mn(g.d / g.l.speed * 60)} min.${stopList(g.l, g.x, g.y, g.col)}`);
        out.push(`Descendez ${at(g.y)}.`); }
      else if (g.k === 'bus' && g.l.ferry) { out.push(`${g.corr ? '<b>Correspondance</b> : prenez' : 'Prenez'} le <b style="color:#0f8fb8">bateau-bus ${esc(g.l.op)} ${esc(g.l.ref)}</b> (${esc(g.l.name)}) · ${mn(g.d / 20 * 60)} min de traversée.`); out.push(`Descendez au ${esc(g.y.name || 'débarcadère')}.`); }
      else if (g.k === 'bus') { const dir = dirOf(g.l, g.x, g.y), n = nStops(g.l, g.x, g.y);
        out.push(`${g.corr ? `<b>Correspondance</b> à « ${esc(g.x.name || 'arrêt')} » : prenez` : 'Prenez'} la <b style="color:${g.col || g.l.color}">ligne ${esc(g.l.ref)}</b>${dir ? ` direction ${esc(dir)}` : ''} · ${n} arrêt${n > 1 ? 's' : ''} · ${mn(g.d / BUS * 60)} min.${stopList(g.l, g.x, g.y, g.col)}`);
        out.push(`Descendez à « ${esc(g.y.name || 'arrêt')} ».`); }
      else if (g.k === 'walk') out.push(`Marchez ${mn(g.d / WALK * 60)} min (${m(g.d)}) jusqu'à votre destination.`);
    });
    return out;
  }
  /* prix estimés en FCFA, toujours affichés « environ » (déc. 2026) :
     - bus SOTRA (Monbus) 200 F, lignes Express et navettes 500 F : communiqué SOTRA, juillet 2024 (aucune hausse depuis)
     - bateau-bus : 200 F (SOTRA) à 500 F (STL) selon la compagnie -> 300 F
     - wôrô-wôrô : 200-300 F dans la commune, 300-500 F entre communes proches, 500-1 000 F loin
     - gbaka : 200-250 F court, 250-400 F moyen, 400-700 F long
     - VTC (Yango) : 400 F minimum puis jusqu'à 210 F/km (grille officielle), plus l'attente et les bouchons -> 500 F + 230 F/km
     - taxi compteur : estimation, pas de grille publiée trouvée */
  const F50 = n => 'environ ' + (Math.round(n / 50) * 50).toLocaleString('fr-FR') + ' F';
  function fare(o) {
    if (o.k === 'none') return ''; if (o.k === 'walk') return 'gratuit';
    if (o.k === 'bus') { let t = 0; o.legs.forEach(g => { if (g.k !== 'bus') return; const l = g.l;
      t += l.ferry || l.res === 'boat' ? 300 : l.res === 'gbaka' ? (g.d > 8 ? 500 : g.d > 3 ? 300 : 250) : l.res === 'woro' ? (g.d > 5 ? 400 : 250) : /express|navette/i.test(l.net || l.name || '') ? 500 : 200; }); return F50(t); }
    if (o.k === 'gbaka') return F50((o.gA.acc.woro ? 250 : 0) + (kmD(o.gA.p, o.gB.p) > 8 ? 500 : 300) + (o.gB.acc.woro ? 250 : 0));
    const d = o.car.d;
    if (o.vtc) return F50(500 + d * 230);
    if (o.woro) return F50(d > 10 ? 750 : 400);
    if (o.same) return F50(d > 4 ? 300 : 200);
    return F50(500 + d * 300);                       // taxi compteur
  }
  /* partager le trajet choisi par WhatsApp, avec un lien qui rouvre le même itinéraire */
  function shareIti(how) { const o = opts[cur]; if (!o || !pA || !pB) return;
    const a = document.getElementById('itA').value || 'Départ', b = document.getElementById('itB').value || 'Arrivée', txt = t => t.replace(/<[^>]+>/g, '');
    const url = location.origin + '/#carte&' + new URLSearchParams({ a: pA.map(v => v.toFixed(5)).join(','), b: pB.map(v => v.toFixed(5)).join(','), an: a, bn: b });
    const msg = `Trajet : ${a} → ${b}\n${o.title} · ${mn(o.t)} min · ${fare(o)}\n\n` + stepsOf(o).map((t, i) => `${i + 1}. ${txt(t)}`).join('\n') + `\n\nVoir sur la carte : ${url}`;
    if (!how) { window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener'); return; }
    if (navigator.share) { navigator.share({ title: `Trajet : ${a} → ${b}`, text: msg.replace(/\n\nVoir sur la carte : .*$/, ''), url }).catch(() => {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Lien copié', 'ok', 1400), () => toast('Copie impossible', '', 1400));
  }
  /* favoris : Maison, Travail, École (gardés sur l'appareil) */
  const FAV = [['maison', 'Maison'], ['travail', 'Travail'], ['ecole', 'École']];
  const favs = () => { try { return JSON.parse(localStorage.getItem('aq-favs') || '{}'); } catch (e) { return {}; } };
  function paintFavs() { const f = favs(), box = document.getElementById('itFav'); if (!box) return;
    box.innerHTML = FAV.map(([k, n]) => f[k] ? `<span class="iti-fc"><button data-fav="${k}" title="Y aller : ${esc(f[k].label)}">${n}</button><button data-favx="${k}" class="iti-fx" aria-label="Oublier ${n}">×</button></span>`
      : `<button data-fav="${k}" class="iti-fe" title="Enregistrer l'arrivée (B) comme ${n}">+ ${n}</button>`).join('')
      + (f.autres || []).map((x, i) => `<span class="iti-fc"><button data-favo="${i}" title="Y aller">${esc(x.label.split(',')[0].slice(0, 24))}</button><button data-favox="${i}" class="iti-fx" aria-label="Oublier ce lieu">×</button></span>`).join('')
      + ((f.autres || []).length < 8 ? `<button data-favadd="1" class="iti-fe" title="Enregistrer l'arrivée (B) dans vos lieux">+ Ce lieu</button>` : ''); }
  const saveFavs = f => { try { localStorage.setItem('aq-favs', JSON.stringify(f)); } catch (e) { /* rien */ } paintFavs(); };
  async function goFav(x) { if (!pA) { toast('Recherche de votre position…', '', 1200); const p = await here(); if (p) setPoint('A', p, 'Ma position'); else toast('Position indisponible : choisissez le départ (A)', '', 1800); }
    setPoint('B', x.p, x.label); }
  const here = () => new Promise(ok => navigator.geolocation ? navigator.geolocation.getCurrentPosition(g => ok([g.coords.longitude, g.coords.latitude]), () => ok(null), { enableHighAccuracy: true, timeout: 8000 }) : ok(null));
  async function useFav(k) { const f = favs(), n = FAV.find(x => x[0] === k)[1];
    if (!f[k]) { if (!pB) { toast("Choisissez d'abord l'arrivée (B)", '', 1600); return; }
      f[k] = { p: pB, label: document.getElementById('itB').value || n }; try { localStorage.setItem('aq-favs', JSON.stringify(f)); } catch (e) { /* rien */ }
      paintFavs(); toast(`${n} enregistré`, 'ok', 1200); return; }
    if (!pA) { toast('Recherche de votre position…', '', 1200); const p = await here(); if (p) setPoint('A', p, 'Ma position'); else toast('Position indisponible : choisissez le départ (A)', '', 1800); }
    setPoint('B', f[k].p, f[k].label);
  }
  panel.addEventListener('click', e => { const b = e.target.closest('button[data-fav],button[data-favx],button[data-favo],button[data-favox],button[data-favadd],#itShare,#itShare2'); if (!b) return; SFX.click();
    const f = favs(), au = f.autres || (f.autres = []);
    if (b.id === 'itShare' || b.id === 'itShare2') shareIti(b.id === 'itShare2');
    else if (b.dataset.favadd) { if (!pB) { toast("Choisissez d'abord l'arrivée (B)", '', 1600); return; }
      const label = document.getElementById('itB').value || 'Lieu'; if (au.some(x => x.label === label)) { toast('Déjà enregistré', '', 1200); return; }
      au.push({ p: pB, label }); saveFavs(f); toast('Lieu enregistré', 'ok', 1200); }
    else if (b.dataset.favo) goFav(au[+b.dataset.favo]);
    else if (b.dataset.favox) { au.splice(+b.dataset.favox, 1); saveFavs(f); }
    else if (b.dataset.favx) { const f = favs(); delete f[b.dataset.favx]; try { localStorage.setItem('aq-favs', JSON.stringify(f)); } catch (x) { /* rien */ } paintFavs(); }
    else useFav(b.dataset.fav); });
  paintFavs();
  /* hors ligne : toutes les tuiles du fond de carte sur Abidjan (zooms 10 à 14 ; au-delà la carte agrandit le zoom 14) + polices */
  const OFF = 'aq-carte-off', BB = [-4.25, 5.15, -3.75, 5.5];
  const tx = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z), ty = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
  let offBusy = false;
  async function offInfo() { try { const c = await caches.open(OFF), n = (await c.keys()).length; if (n > 300) { document.getElementById('spOff').textContent = 'Carte hors ligne : prête (mettre à jour)'; } } catch (e) { /* rien */ } }
  async function offDownload() { if (offBusy || !window.caches) return; const b = document.getElementById('spOff'), nt = document.getElementById('spOffN');
    const src = map.getSource('openmaptiles'), tpl = src && src.tiles && src.tiles[0]; if (!tpl) { toast('Carte pas encore chargée, réessayez', '', 1600); return; }
    if (!navigator.onLine) { toast('Pas de connexion', '', 1400); return; }
    offBusy = true; b.disabled = true;
    const urls = ['https://tiles.openfreemap.org/planet'];
    for (let z = 10; z <= 14; z++) for (let x = tx(BB[0], z); x <= tx(BB[2], z); x++) for (let y = ty(BB[3], z); y <= ty(BB[1], z); y++) urls.push(tpl.replace('{z}', z).replace('{x}', x).replace('{y}', y));
    const fonts = new Set(); (map.getStyle().layers || []).forEach(l => { const f = l.layout && l.layout['text-font']; if (Array.isArray(f) && typeof f[0] === 'string') fonts.add(f.join(',')); });
    fonts.forEach(f => ['0-255', '256-511', '8192-8447'].forEach(r => urls.push(`https://tiles.openfreemap.org/fonts/${encodeURIComponent(f)}/${r}.pbf`)));
    const c = await caches.open(OFF); let done = 0, bytes = 0, fail = 0, i = 0;
    async function worker() { while (i < urls.length) { const u = urls[i++];
      try { const r = await fetch(u, { cache: 'no-store' }); if (r.ok) { const bl = await r.clone().blob(); bytes += bl.size; await c.put(u, r); } else if (r.status !== 404 && r.status !== 204) fail++; } catch (e) { fail++; }
      done++; if (done % 8 === 0 || done === urls.length) b.textContent = `Téléchargement… ${Math.round(done / urls.length * 100)} % (${(bytes / 1048576).toFixed(1)} Mo)`; } }
    await Promise.all([0, 1, 2, 3].map(worker));
    offBusy = false; b.disabled = false;
    if (fail > urls.length * .05) { b.textContent = 'Réessayer le téléchargement'; nt.textContent = `${fail} morceaux n'ont pas pu être téléchargés. Vérifiez la connexion.`; }
    else { b.textContent = 'Carte hors ligne : prête (mettre à jour)'; nt.textContent = `${(bytes / 1048576).toFixed(1)} Mo gardés sur l'appareil. Lignes de bus et itinéraires en bus marchent aussi sans réseau.`; toast('Carte d\'Abidjan disponible hors ligne', 'ok', 2000); }
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* rien */ } }
  panel.addEventListener('click', e => { if (e.target.closest('#spOff')) { SFX.click(); offDownload(); } });
  offInfo();
  const DIM = [['road-main', 'line-opacity', .12], ['road-glow', 'line-opacity', 0], ['road-minor', 'line-opacity', .15], ['rail', 'line-opacity', .1],
    ['sotra-line', 'line-opacity', .06], ['sotra-stop', 'icon-opacity', 0], ['com-line', 'line-opacity', .25], ['com-glow', 'line-opacity', 0],
    ['ville-ferry', 'line-opacity', .15], ['ville-pts', 'circle-opacity', .2], ['bt', 'fill-extrusion-opacity', .35], ['res-line', 'line-opacity', .1], ['res-case', 'line-opacity', 0]];
  let dimSaved = null;
  function dim(on) {
    if (on && !dimSaved) { dimSaved = DIM.map(([l, p]) => [l, p, map.getLayer(l) ? map.getPaintProperty(l, p) : undefined]);
      DIM.forEach(([l, p, v]) => { if (map.getLayer(l)) map.setPaintProperty(l, p, v); });
      cv.style.display = 'none'; if (typeof carCanvas !== 'undefined') carCanvas.style.display = 'none'; document.body.classList.add('iti-on'); }
    else if (!on && dimSaved) { dimSaved.forEach(([l, p, v]) => { if (map.getLayer(l)) map.setPaintProperty(l, p, v === undefined ? null : v); }); dimSaved = null;
      cv.style.display = ''; if (typeof carCanvas !== 'undefined') carCanvas.style.display = ''; document.body.classList.remove('iti-on'); }
  }
  const LEG_PAL = ['#2a7fc0', '#e4572e', '#2f9d58', '#c99a10', '#8e44ad', '#d6336c'];
  const hexRgb = c => /^#[0-9a-f]{6}$/i.test(c || '') ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : null;
  const alike = (a, b) => { const p = hexRgb(a), q = hexRgb(b); return p && q ? Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 90 : a === b; };
  function legColors(o) { if (o.k !== 'bus' || o.colored) return; const used = [];
    o.legs.forEach(g => { if (g.k !== 'bus') return; let c = g.l.ferry ? '#0f8fb8' : g.l.color || '#13262f';
      if (used.some(u => alike(u, c))) c = LEG_PAL.find(p => !used.some(u => alike(u, p))) || c; g.col = c; used.push(c); }); o.colored = true; }
  /* arrêts du trajet affichés sur la carte (au choix de l'utilisateur, mémorisé) */
  let showStops = (() => { try { return localStorage.getItem('aq-iti-stops') === '1'; } catch (e) { return false; } })();
  /* panneau d'arrêt de bus : plaque à la couleur de la ligne, pictogramme de bus blanc, poteau */
  function stopIcon(c) {
    const W = 44, H = 64, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    g.fillStyle = '#4a4f55'; g.fillRect(W / 2 - 2, 36, 4, 26);                                       // poteau
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(W / 2, 62, 8, 2, 0, 0, 7); g.fill();      // ombre au sol
    rr(2, 2, W - 4, 38, 8); g.fillStyle = '#ffffff'; g.fill(); rr(5, 5, W - 10, 32, 6); g.fillStyle = c; g.fill();   // plaque
    g.fillStyle = '#ffffff'; rr(12, 10, 20, 20, 4); g.fill();                                           // bus vu de face
    g.fillStyle = c; g.fillRect(14.5, 12.5, 15, 7); g.fillRect(14, 25, 4, 2.5); g.fillRect(26, 25, 4, 2.5);
    g.fillStyle = '#ffffff'; g.fillRect(13.5, 30, 4, 3); g.fillRect(26.5, 30, 4, 3);                   // roues
    return g.getImageData(0, 0, W, H);
  }
  function drawStops(o) {
    const sf = [];
    if (showStops && o && o.k === 'bus') o.legs.forEach(g => { if (g.k !== 'bus' || g.l.ferry) return;
      stopsBetween(g.l, g.x, g.y).forEach((s, i, all) => sf.push({ type: 'Feature', properties: { c: g.col || g.l.color, n: s.n, e: i === 0 || i === all.length - 1 ? 1 : 0 }, geometry: { type: 'Point', coordinates: [s.s[0], s.s[1]] } })); });
    [...new Set(sf.map(f => f.properties.c))].forEach(c => { if (!map.hasImage('bus-stop-' + c)) map.addImage('bus-stop-' + c, stopIcon(c), { pixelRatio: 2 }); });
    if (!map.getSource('iti-stops')) {
      map.addSource('iti-stops', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'iti-stop', type: 'circle', source: 'iti-stops', maxzoom: 14.5, paint: { 'circle-radius': ['case', ['==', ['get', 'e'], 1], 7, 5], 'circle-color': ['get', 'c'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.2 } });
      map.addLayer({ id: 'iti-stop-lbl', type: 'symbol', source: 'iti-stops', minzoom: 14.5, layout: { 'icon-image': ['concat', 'bus-stop-', ['get', 'c']], 'icon-size': ['case', ['==', ['get', 'e'], 1], 1.6, 1.3], 'icon-anchor': 'bottom', 'icon-allow-overlap': true,
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, .35], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
        paint: { 'text-color': '#13262f', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } });
    }
    map.getSource('iti-stops').setData({ type: 'FeatureCollection', features: sf });
  }
  function drawIti() { dim(true);
    const res = document.getElementById('spItiRes');
    if (opts[cur] && opts[cur].k === 'none') { const k = opts.findIndex(o => o.k !== 'none'); if (k >= 0) cur = k; }
    if (!opts.length) { res.innerHTML = '<p class="iti-note">Aucun trajet trouvé.</p>'; return; }
    const o = opts[cur], feats = []; legColors(o);
    if (o.k === 'bus') o.legs.forEach(g => { if (g.k === 'walk') feats.push({ type: 'Feature', properties: { k: 'walk', c: '#13262f' }, geometry: { type: 'LineString', coordinates: [g.a, g.b] } });
      else feats.push({ type: 'Feature', properties: { k: 'bus', c: g.col || g.l.color, r: g.l.ferry ? 0 : 2 }, geometry: { type: 'LineString', coordinates: slice(g.l, sOn(g.l, g.x.p), sOn(g.l, g.y.p)) } }); });
    else if (o.k === 'car') feats.push({ type: 'Feature', properties: { k: 'bus', c: o.vtc ? '#6a4fb3' : o.same ? '#2f9d58' : '#f77f00' }, geometry: { type: 'LineString', coordinates: o.car.line } });
    else if (o.k === 'gbaka') { feats.push({ type: 'Feature', properties: { k: o.gA.acc.woro ? 'bus' : 'walk', c: o.gA.acc.woro ? '#2f9d58' : '#13262f', r: 1 }, geometry: { type: 'LineString', coordinates: [pA, o.gA.p] } }, { type: 'Feature', properties: { k: 'bus', c: '#c99a10', r: 1 }, geometry: { type: 'LineString', coordinates: [o.gA.p, o.gB.p] } }, { type: 'Feature', properties: { k: o.gB.acc.woro ? 'bus' : 'walk', c: o.gB.acc.woro ? '#2f9d58' : '#13262f', r: 1 }, geometry: { type: 'LineString', coordinates: [o.gB.p, pB] } }); }
    else if (o.k === 'walk') feats.push({ type: 'Feature', properties: { k: 'walk', c: '#13262f' }, geometry: { type: 'LineString', coordinates: [pA, pB] } });
    if (!map.getSource('iti')) {
      map.addSource('iti', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'iti-bus-halo', type: 'line', source: 'iti', filter: ['==', ['get', 'k'], 'bus'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 11 } });
      map.addLayer({ id: 'iti-bus', type: 'line', source: 'iti', filter: ['==', ['get', 'k'], 'bus'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 6.5 } });
      map.addLayer({ id: 'iti-walk', type: 'line', source: 'iti', filter: ['==', ['get', 'k'], 'walk'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#13262f', 'line-width': 3, 'line-dasharray': [.5, 1.6] } });
      AQ_GLOW(map, 'iti', ['==', ['get', 'k'], 'bus'], 'iti-bus-halo');
    }
    map.getSource('iti').setData({ type: 'FeatureCollection', features: feats }); drawStops(o);
    // tronçons à pied : on suit les vraies rues et pistes (itinéraire piéton OpenStreetMap) au lieu de la ligne droite
    // tracés recalés sur les vraies rues : à pied (piéton), gbaka et woro-woro (voiture), bus (suit ses arrêts sur la route) ; le bateau reste sur l'eau
    const todo = feats.filter(f => f.properties.k === 'walk' || f.properties.r), mine = o;
    if (todo.length) Promise.all(todo.map(async f => { const c = f.geometry.coordinates, a = c[0], b = c[c.length - 1]; if (kmD(a, b) < .03) return;
      const foot = f.properties.k === 'walk', step = Math.max(1, Math.ceil(c.length / 24));
      const via = f.properties.r === 2 ? c.filter((p, i) => i % step === 0 || i === c.length - 1) : [a, b];
      const r = await roadLine(via, foot); if (!r || r.line.length < 2) return;
      if (f.properties.r === 2) { let L = 0; for (let i = 1; i < c.length; i++) L += kmD(c[i - 1], c[i]); if (r.d > L * 1.6 + .5) return; }   // détour trop grand : on garde le tracé de la ligne
      f.geometry.coordinates = [a, ...r.line, b]; }))
      .then(() => { if (opts[cur] === mine && map.getSource('iti')) map.getSource('iti').setData({ type: 'FeatureCollection', features: feats }); });
    res.innerHTML = `<div class="iti-opts">${opts.map((x, i) => `<button data-o="${i}" class="${i === cur ? 'on' : ''}" ${x.k === 'none' ? 'disabled' : ''}><span>${esc(x.title)}${fare(x) ? `<small class="iti-fare">${fare(x)}</small>` : ''}</span><b>${x.k === 'none' ? '—' : mn(x.t) + ' min'}</b></button>`).join('')}</div>
      ${o.k === 'bus' ? `<label class="iti-tog"><input type="checkbox" id="itStops"${showStops ? ' checked' : ''}> Afficher les arrêts sur la carte</label>` : ''}
      <ol class="iti-steps">${stepsOf(o).map(t => `<li>${t}</li>`).join('')}</ol>
      <div class="iti-sh"><button id="itShare" class="iti-share">WhatsApp</button><button id="itShare2" class="iti-share iti-share2">${navigator.share ? 'Autre appli…' : 'Copier le lien'}</button></div>
      <p class="iti-note">Temps estimés : attente moyenne de ${WAIT} min par bus ; voiture selon un trafic moyen, pas en direct. Prix estimés, à vérifier sur place.</p>`;
    const bb = feats.flatMap(f => f.geometry.coordinates).concat([pA, pB]).reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [180, 90, -180, -90]);
    userTouched = true; G.spin = false;
    map.fitBounds(bb, { padding: innerWidth > 900 ? { top: 130, bottom: 60, left: 380, right: 320 } : { top: 100, bottom: 360, left: 30, right: 30 }, pitch: 40, duration: 1400 });
  }
  let stopPop = null;
  panel.addEventListener('change', e => { if (e.target.id !== 'itStops') return; SFX.click(); showStops = e.target.checked;
    try { localStorage.setItem('aq-iti-stops', showStops ? '1' : '0'); } catch (x) { /* rien */ } drawStops(opts[cur]); });
  panel.addEventListener('click', e => { const b = e.target.closest('button[data-stop]'); if (!b) return; SFX.click();
    const p = b.dataset.stop.split(',').map(Number); stopPop && stopPop.remove();
    map.flyTo({ center: p, zoom: Math.max(map.getZoom(), 16), duration: 900 });
    stopPop = new maplibregl.Popup({ className: 'aq-pop', maxWidth: '240px', offset: 8 }).setLngLat(p)
      .setHTML(`<span class="pop-type"><i style="background:${b.dataset.col || '#13262f'}"></i>Arrêt</span><b>${b.dataset.nm}</b>`).addTo(map);
    panel.querySelectorAll('button[data-stop].on').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
  panel.addEventListener('click', e => { const b = e.target.closest('button[data-o]'); if (b) { SFX.click(); cur = +b.dataset.o; drawIti(); } });
  /* recherche d'adresse (OpenStreetMap), limitée à Abidjan */
  let searchT = null;
  const norm = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let places = null;
  async function knownPlaces() {
    if (places) return places;
    const TYPE = { sante: 'Santé', pharmacie: 'Pharmacie', ecole: 'École', univ: 'Université', marche: 'Marché', banque: 'Banque', gare: 'Gare', port: 'Débarcadère' };
    const m = new Map();
    if (allStops) allStops.forEach(x => { if (x.name) m.set('Arrêt ' + x.name, { label: x.name, type: 'Arrêt SOTRA', p: x.p }); });
    try { const v = await (await fetch('data/ville.json')).json(); v.pts.forEach(p => { if (p[3]) m.set(p[2] + p[3], { label: p[3], type: TYPE[p[2]] || '', p: [p[0], p[1]] }); }); } catch (e) { /* sans les lieux */ }
    COMS.forEach(c => m.set('Commune ' + c.name, { label: c.name, type: 'Commune', p: c.label }));
    places = [...m.values()].map(x => ({ ...x, n: norm(x.label) }));
    return places;
  }
  async function search(which) {
    if (window.AQ_EV) AQ_EV('recherche_trajet');
    const inp = document.getElementById(which === 'A' ? 'itA' : 'itB'), box = document.getElementById(which === 'A' ? 'itAL' : 'itBL'), q = inp.value.trim();
    if (q.length < 2) { box.innerHTML = ''; return; }
    const nq = norm(q), loc = (await knownPlaces()).filter(x => x.n.includes(nq)).sort((a, b) => (a.n.startsWith(nq) ? 0 : 1) - (b.n.startsWith(nq) ? 0 : 1) || a.label.length - b.label.length).slice(0, 6);
    const locHtml = loc.map(x => `<li><button data-w="${which}" data-ll="${x.p[0]},${x.p[1]}"><span class="iti-ty">${esc(x.type)}</span>${esc(x.label)}</button></li>`).join('');
    box.innerHTML = locHtml || '<li class="iti-none">Recherche…</li>';
    if (q.length < 3) { if (!locHtml) box.innerHTML = ''; return; }
    try {
      const r = await geoSearch(q);
      const osm = r.map(x => `<li><button data-w="${which}" data-ll="${x.p[0]},${x.p[1]}"><span class="iti-ty">Adresse</span>${esc(x.label)}</button></li>`).join('');
      box.innerHTML = (locHtml + osm) || '<li class="iti-none">Aucune adresse trouvée</li>';
    } catch (e) { box.innerHTML = locHtml || '<li class="iti-none">Recherche indisponible (connexion ?)</li>'; }
  }
  ['A', 'B'].forEach(w => {
    const inp = document.getElementById('it' + w);
    inp.addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(() => search(w), 350); });     // une recherche par pause de frappe
    document.getElementById('it' + w + 'M').onclick = () => { SFX.click(); if (sel >= 0) selectLine(-1); pick = w === 'A' ? 1 : 2; window.AQ_PICKING = true; document.body.classList.add('picking'); map.getCanvas().style.cursor = 'crosshair'; toast(`Touche la carte : ${w === 'A' ? 'départ' : 'arrivée'}`, '', 1200); };
  });
  panel.addEventListener('click', e => { const b = e.target.closest('button[data-ll]'); if (!b) return; SFX.click();
    const p = b.dataset.ll.split(',').map(Number); document.getElementById('it' + b.dataset.w + 'L').innerHTML = ''; setPoint(b.dataset.w, p, b.lastChild.textContent); });
  map.on('click', e => {
    if (!on || !pick) return; const p = [e.lngLat.lng, e.lngLat.lat], w = pick === 1 ? 'A' : 'B';
    pick = 0; setTimeout(() => { window.AQ_PICKING = false; document.body.classList.remove('picking'); }, 50); map.getCanvas().style.cursor = '';
    document.getElementById('it' + w).value = ''; setPoint(w, p);
  });
  panel.querySelector('#spIti').onclick = () => { SFX.click(); clearIti(); };

  /* panneaux déplaçables : on les tire par leur titre ; la position est gardée */
  function makeDraggable(p, key) {
    const h = p.querySelector('.sp-top'); if (!h || p.dataset.drag) return; p.dataset.drag = '1';
    const place = (x, y) => { const r = p.getBoundingClientRect(), X = Math.max(4, Math.min(innerWidth - r.width - 4, x)), Y = Math.max(60, Math.min(innerHeight - 60, y));
      Object.assign(p.style, { left: X + 'px', top: Y + 'px', right: 'auto', bottom: 'auto' }); return [X, Y]; };
    try { const v = JSON.parse(localStorage.getItem(key) || 'null'); if (v && innerWidth > 900) requestAnimationFrame(() => place(v[0], v[1])); } catch (e) { /* rien */ }
    let d = null;
    h.addEventListener('pointerdown', e => { if (innerWidth <= 900 || e.target.closest('button')) return; const r = p.getBoundingClientRect(); d = [e.clientX - r.left, e.clientY - r.top]; h.setPointerCapture(e.pointerId); p.classList.add('dragging'); });
    h.addEventListener('pointermove', e => { if (d) place(e.clientX - d[0], e.clientY - d[1]); });
    h.addEventListener('pointerup', e => { if (!d) return; d = null; p.classList.remove('dragging'); const r = p.getBoundingClientRect(); try { localStorage.setItem(key, JSON.stringify([r.left, r.top])); } catch (x) { /* rien */ } });
    h.addEventListener('dblclick', () => { Object.assign(p.style, { left: '', top: '', right: '', bottom: '' }); try { localStorage.removeItem(key); } catch (x) { /* rien */ } });   // double-clic : place d'origine
  }
  makeDraggable(panel, 'aq-pos-sotra');
  setTimeout(() => document.querySelectorAll('.ville-panel').forEach(p => makeDraggable(p, 'aq-pos-ville')), 0);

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
      applyFilter();   // filtre appliqué tout de suite : aucun arrêt tant qu'aucune commune n'est cochée
      vis(['sotra-line', 'sotra-stop', 'sotra-stop-name'], true); cv.hidden = false; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(draw);
      panel.hidden = !!quiet; paintPanel();
      (window.requestIdleCallback || setTimeout)(() => loadGares().then(loadRes).then(() => { if (!graph) buildGraph(); }).catch(() => { /* plus tard */ }));
      if (!quiet) toast(`${data.lines.length} lignes SOTRA · bus simulés`, '', 1500);
    } else {
      if (sel >= 0) selectLine(-1); clearIti();
      vis(['sotra-line', 'sotra-stop', 'sotra-stop-name'], false); cv.hidden = true; panel.hidden = true; cancelAnimationFrame(raf); popup && popup.remove();
    }
    try { localStorage.setItem('aq-sotra', on ? '1' : ''); } catch (e) { /* rien */ }
  }
  // un seul panneau ouvert à la fois sur tablette et téléphone
  new MutationObserver(() => { if (!panel.hidden && innerWidth < 1300) document.querySelectorAll('.ville-panel').forEach(p => { p.hidden = true; }); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  /* accès depuis la page d'accueil (js/portail.js) */
  window.AQ_SOTRA = {
    open: async dest => { if (!on) await toggle(true); panel.hidden = false;
      if (dest != null) { const i = document.getElementById('itB'); i.value = dest; i.dispatchEvent(new Event('input')); setTimeout(() => i.focus(), 400); } },
    line: async i => { if (!on) await toggle(true); panel.hidden = false; selectLine(i); },
    lines: async () => { await load(); return data.lines; },
    suggest: async q => { await load(); const nq = norm(q);
      const loc = (await knownPlaces()).filter(x => x.n.includes(nq)).sort((a, b) => (a.n.startsWith(nq) ? 0 : 1) - (b.n.startsWith(nq) ? 0 : 1) || a.label.length - b.label.length).slice(0, 6);
      let osm = []; if (q.length >= 3) try { osm = await geoSearch(q); } catch (e) { /* hors ligne */ }
      return [...loc.map(x => ({ label: x.label, type: x.type, p: x.p })), ...osm]; },
    route: async (a, b) => { if (!on) await toggle(true); panel.hidden = false; clearIti();
      document.getElementById('itA').value = a.label; document.getElementById('itB').value = b.label; setPoint('A', a.p, a.label); setPoint('B', b.p, b.label);
      map.fitBounds([[Math.min(a.p[0], b.p[0]), Math.min(a.p[1], b.p[1])], [Math.max(a.p[0], b.p[0]), Math.max(a.p[1], b.p[1])]], { padding: innerWidth > 900 ? { top: 160, bottom: 80, left: 80, right: 460 } : 60, maxZoom: 15, duration: 1200 }); },
    off: () => { if (on) toggle(false); }
  };
  btn.onclick = () => { SFX.click(); if (on && panel.hidden) { panel.hidden = false; return; } toggle(!on); };   // bus affichés, panneau fermé : on rouvre le panneau
  const start = () => { try { localStorage.removeItem('aq-sotra'); } catch (e) { /* rien */ }
    const h = new URLSearchParams(location.hash.replace(/^#carte&?/, '')), a = h.get('a'), b = h.get('b'), P = v => v.split(',').map(Number);
    if (/^#carte&/.test(location.hash) && a && b) { history.replaceState(null, '', location.pathname + location.search + '#carte');
      setTimeout(() => window.AQ_SOTRA.route({ p: P(a), label: h.get('an') || 'Départ' }, { p: P(b), label: h.get('bn') || 'Arrivée' }), 600); } };   // bus SOTRA toujours décochés au démarrage
  if (typeof mapReady !== 'undefined' && mapReady) start(); else map.once('load', () => setTimeout(start, 50));
})();
