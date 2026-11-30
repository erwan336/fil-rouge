/* =====================================================================
   ABIDJAN QUEST · logique du jeu
   3 modes : « Trouve la commune », « Vue du ciel », « Explorer »
   Carte : MapLibre GL JS + tuiles vectorielles OpenFreeMap (sans clé)
   ===================================================================== */

const $ = id => document.getElementById(id);

/* ---------- Fiches des communes (textes du jeu) ---------- */
const FACTS = {
  'Abobo':       { tag: 'Nord', text: "Tout au nord de la ville, Abobo est l'une des deux communes les plus peuplées d'Abidjan : marchés, gares et quartiers très animés.",
                   hint: "Je suis la commune la plus au nord d'Abidjan." },
  'Adjamé':      { tag: 'Commerce', text: "Le grand carrefour du commerce et des transports : son immense marché et ses gares routières relient Abidjan au reste du pays.",
                   hint: "Je suis coincée entre Abobo au nord et le Plateau au sud." },
  'Attécoubé':   { tag: 'Nature', text: "Au bord de la lagune Ébrié, Attécoubé touche la forêt du Banco, un parc national en pleine ville.",
                   hint: "Je suis entre Yopougon et le Plateau, au bord de la lagune." },
  'Cocody':      { tag: 'Résidentiel', text: "Quartiers résidentiels, Riviera, université Félix-Houphouët-Boigny et le célèbre Hôtel Ivoire : Cocody s'étire vers l'est le long de la lagune.",
                   hint: "Je m'étends loin vers l'est, au nord de la lagune." },
  'Koumassi':    { tag: 'Industrie', text: "Au sud de la lagune, Koumassi accueille une grande zone industrielle et des quartiers populaires très denses.",
                   hint: "Je suis au sud de la lagune, entre Marcory et Port-Bouët." },
  'Marcory':     { tag: 'Ambiance', text: "Zone 4, Biétry, Remblais : restaurants, boutiques et vie nocturne font de Marcory une commune très vivante.",
                   hint: "Je suis au sud de la lagune, juste à l'est de Treichville." },
  'Plateau':     { tag: 'Affaires', text: "Le quartier des affaires : tours de bureaux, ministères et la cathédrale Saint-Paul. C'est la plus petite commune d'Abidjan.",
                   hint: "Je suis la plus petite commune, mais j'ai les plus hautes tours." },
  'Port-Bouët':  { tag: 'Océan', text: "Face à l'océan Atlantique : l'aéroport international Félix-Houphouët-Boigny, les plages et le canal de Vridi.",
                   hint: "Je suis au bord de l'océan, avec l'aéroport." },
  'Treichville': { tag: 'Histoire', text: "Commune historique, reliée au Plateau par les ponts Félix-Houphouët-Boigny et Charles-de-Gaulle, avec son marché et le port tout proche.",
                   hint: "Deux ponts me relient au Plateau, de l'autre côté de la lagune." },
  'Yopougon':    { tag: 'Ambiance', text: "« Yop City », la plus grande commune d'Abidjan : maquis, musique et la célèbre rue Princesse.",
                   hint: "Je suis la plus grande commune, tout à l'ouest." }
};

/* ---------- Petite géométrie SIG ---------- */
const RAD = Math.PI / 180, R_EARTH = 6378137;
const polysOf = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
function ringArea(r) { let s = 0; for (let i = 0; i < r.length - 1; i++) { const [a, b] = r[i], [c, d] = r[i + 1]; s += (c - a) * RAD * (2 + Math.sin(b * RAD) + Math.sin(d * RAD)); } return Math.abs(s * R_EARTH * R_EARTH / 2); }
function inRing(p, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
const inFeature = (p, f) => polysOf(f).some(poly => inRing(p, poly[0]) && !poly.slice(1).some(h => inRing(p, h)));
function bboxOf(f) { let w = 180, s = 90, e = -180, n = -90; polysOf(f).forEach(p => p[0].forEach(([x, y]) => { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); })); return [w, s, e, n]; }
function km(a, b) { const dLat = (b[1] - a[1]) * RAD, dLon = (b[0] - a[0]) * RAD; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLon / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); }
function randomInside(f, rand = Math.random) { const [w, s, e, n] = bboxOf(f); for (let k = 0; k < 500; k++) { const p = [w + rand() * (e - w), s + rand() * (n - s)]; if (inFeature(p, f)) return p; } return [(w + e) / 2, (s + n) / 2]; }
/** Point pour l'étiquette : le point intérieur le plus éloigné des bords (approximation par grille) */
function labelPoint(f) {
  const [w, s, e, n] = bboxOf(f), ring = polysOf(f)[0][0]; let best = null, bd = -1;
  for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) {
    const p = [w + (e - w) * i / 24, s + (n - s) * j / 24]; if (!inFeature(p, f)) continue;
    let d = Infinity; for (const q of ring) d = Math.min(d, (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2);
    if (d > bd) { bd = d; best = p; }
  }
  return best || [(w + e) / 2, (s + n) / 2];
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* Infos calculées une fois pour chaque commune */
const COMS = COMMUNES.features.map(f => {
  let area = 0; polysOf(f).forEach(p => { area += ringArea(p[0]); p.slice(1).forEach(h => area -= ringArea(h)); });
  return { id: f.id, name: f.properties.name, f, area: area / 1e6, bbox: bboxOf(f), label: labelPoint(f) };
});
COMS.slice().sort((a, b) => b.area - a.area).forEach((c, i) => c.rank = i + 1);
const byId = id => COMS.find(c => c.id === id);
const ALL_BBOX = COMS.reduce((b, c) => [Math.min(b[0], c.bbox[0]), Math.min(b[1], c.bbox[1]), Math.max(b[2], c.bbox[2]), Math.max(b[3], c.bbox[3])], [180, 90, -180, -90]);

/* ---------- Sons (synthétisés, pas de fichier) ---------- */
let AC = null, muted = false;
function beep(freqs, dur = .12, type = 'sine', vol = .08) {
  if (muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((fr, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * dur * .9;
      o.type = type; o.frequency.value = fr; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur); });
  } catch (e) { /* pas de son : tant pis */ }
}
const SFX = { ok: () => beep([660, 880, 1320], .1), ko: () => beep([220, 160], .18, 'sawtooth', .05), click: () => beep([520], .05, 'triangle', .04),
  win: () => beep([523, 659, 784, 1046, 1318], .13), tick: () => beep([1000], .04, 'square', .03) };

/* ---------- Stockage du meilleur score (ce navigateur seulement) ---------- */
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* navigation privée */ } } };

/* =====================================================================
   LA CARTE
   ===================================================================== */
const OMT = 'openmaptiles';
const STYLE = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  /* brume à l'horizon quand la caméra est inclinée */
  sky: { 'sky-color': '#05090d', 'horizon-color': '#0c2b2b', 'fog-color': '#05090d', 'sky-horizon-blend': .6, 'horizon-fog-blend': .7, 'fog-ground-blend': .55, 'atmosphere-blend': 0 },
  sources: {
    [OMT]: { type: 'vector', url: 'https://tiles.openfreemap.org/planet',
      attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>' },
    communes: { type: 'geojson', data: COMMUNES },
    labels: { type: 'geojson', data: { type: 'FeatureCollection', features: COMS.map(c => ({ type: 'Feature', id: c.id, properties: { name: c.name }, geometry: { type: 'Point', coordinates: c.label } })) } },
    ruler: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }
  },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#05090d' } },
    { id: 'landuse', type: 'fill', source: OMT, 'source-layer': 'landuse', paint: { 'fill-color': '#0a1117', 'fill-opacity': .9 } },
    { id: 'green', type: 'fill', source: OMT, 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['wood', 'grass', 'wetland', 'farmland'], true, false],
      paint: { 'fill-color': '#0b2219', 'fill-opacity': .85 } },
    { id: 'park', type: 'fill', source: OMT, 'source-layer': 'park', paint: { 'fill-color': '#0c2a1d', 'fill-opacity': .8 } },
    { id: 'water', type: 'fill', source: OMT, 'source-layer': 'water', paint: { 'fill-color': '#061f2b' } },
    { id: 'water-glow', type: 'line', source: OMT, 'source-layer': 'water', paint: { 'line-color': '#19e3c2', 'line-opacity': .45, 'line-width': 2.5, 'line-blur': 2 } },
    { id: 'aeroway', type: 'line', source: OMT, 'source-layer': 'aeroway', paint: { 'line-color': '#2b3d49', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1, 16, 14] } },
    { id: 'road-minor', type: 'line', source: OMT, 'source-layer': 'transportation', minzoom: 12,
      filter: ['match', ['get', 'class'], ['minor', 'service', 'tertiary'], true, false],
      paint: { 'line-color': '#163039', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, .4, 17, 4] } },
    { id: 'road-glow', type: 'line', source: OMT, 'source-layer': 'transportation',
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#19e3c2', 'line-opacity': .25, 'line-blur': 4, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 2, 16, 16] } },
    { id: 'road-main', type: 'line', source: OMT, 'source-layer': 'transportation',
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], '#5cffd6', '#13a993'],
        'line-width': ['interpolate', ['linear'], ['zoom'], 9, .6, 16, 4] } },
    { id: 'rail', type: 'line', source: OMT, 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'rail'],
      paint: { 'line-color': '#7b5cff', 'line-opacity': .6, 'line-width': 1.2, 'line-dasharray': [2, 2] } },
    /* halos orange qui « respirent » au centre des communes (effet de la vidéo) */
    { id: 'com-pulse', type: 'circle', source: 'labels', paint: { 'circle-color': '#ff9f1c', 'circle-blur': 1, 'circle-opacity': .22,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 26, 15, 120], 'circle-pitch-alignment': 'map' } },
    /* surface des communes (sous les bâtiments) */
    { id: 'com-fill', type: 'fill', source: 'communes', paint: {
      'fill-color': ['case', ['boolean', ['feature-state', 'bad'], false], '#ff4d6d', ['boolean', ['feature-state', 'good'], false], '#39ff9c', '#19e3c2'],
      'fill-opacity': ['case', ['boolean', ['feature-state', 'bad'], false], .35, ['boolean', ['feature-state', 'good'], false], .22,
        ['boolean', ['feature-state', 'hover'], false], .14, .03] } },
    /* bâtiments en 3D */
    { id: 'bld', type: 'fill-extrusion', source: OMT, 'source-layer': 'building', minzoom: 13, filter: ['!', ['has', 'hide_3d']], paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, '#0f4a39', 12, '#1a9a68', 35, '#2fe08a', 90, '#b6ffd9'],
      'fill-extrusion-height': ['*', ['coalesce', ['get', 'render_height'], 6], 2.6],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': .88 } },
    { id: 'bld-hi', type: 'fill-extrusion', source: OMT, 'source-layer': 'building', minzoom: 13, filter: ['==', ['get', 'render_height'], -1], paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, '#2bff95', 40, '#b6ffd9'],
      'fill-extrusion-height': ['*', ['coalesce', ['get', 'render_height'], 6], 3],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': .95 } },
    /* contours des communes : halo + trait */
    { id: 'com-glow', type: 'line', source: 'communes', layout: { 'line-join': 'round' }, paint: {
      'line-color': ['case', ['boolean', ['feature-state', 'bad'], false], '#ff4d6d', ['boolean', ['feature-state', 'good'], false], '#39ff9c', '#19e3c2'],
      'line-width': ['case', ['boolean', ['feature-state', 'good'], false], 14, ['boolean', ['feature-state', 'bad'], false], 12, 6],
      'line-blur': 8, 'line-opacity': ['case', ['any', ['boolean', ['feature-state', 'good'], false], ['boolean', ['feature-state', 'bad'], false]], .8, .25] } },
    { id: 'com-line', type: 'line', source: 'communes', layout: { 'line-join': 'round' }, paint: {
      'line-color': ['case', ['boolean', ['feature-state', 'bad'], false], '#ff8fa3', ['boolean', ['feature-state', 'good'], false], '#c8ffe4', '#5cffd6'],
      'line-width': ['case', ['any', ['boolean', ['feature-state', 'good'], false], ['boolean', ['feature-state', 'bad'], false], ['boolean', ['feature-state', 'hover'], false]], 2.6, 1.2],
      'line-opacity': .9 } },
    { id: 'ruler-line', type: 'line', source: 'ruler', filter: ['==', ['geometry-type'], 'LineString'],
      paint: { 'line-color': '#ff9f1c', 'line-width': 3, 'line-dasharray': [2, 1.2] } },
    { id: 'ruler-pt', type: 'circle', source: 'ruler', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': 5, 'circle-color': '#ff9f1c', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } },
    { id: 'com-label', type: 'symbol', source: 'labels', layout: {
      'text-field': ['upcase', ['get', 'name']], 'text-font': ['Noto Sans Bold'], 'text-letter-spacing': .12,
      'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 14, 18], 'text-allow-overlap': true },
      paint: { 'text-color': '#e8fff6', 'text-halo-color': '#05090d', 'text-halo-width': 2, 'text-halo-blur': 1 } }
  ]
};

const map = new maplibregl.Map({
  container: 'map', style: STYLE, bounds: ALL_BBOX, fitBoundsOptions: { padding: 40 },
  pitch: 45, bearing: -12, maxPitch: 75, antialias: true, attributionControl: { compact: true }
});
const overview = (duration = 1600) => map.fitBounds(ALL_BBOX, { padding: { top: 120, bottom: 20, left: 10, right: 10 }, pitch: 42, bearing: -12, duration });
const flyCommune = (c, opt = {}) => map.fitBounds(c.bbox, { padding: { top: 140, bottom: 60, left: innerWidth > 760 ? 400 : 30, right: 40 },
  pitch: 58, bearing: (Math.random() - .5) * 60, maxZoom: 15.2, duration: 2200, ...opt });

/* Tuiles injoignables : on prévient, le jeu reste jouable avec les contours */
let tileErr = 0;
map.on('error', e => { if (e && e.sourceId === OMT && ++tileErr > 3) $('offline').hidden = false; });

/* =====================================================================
   ÉTAT DU JEU
   ===================================================================== */
const ROUNDS = { find: 10, sky: 8 };
const TIME = { find: 12, sky: 20 };                   // secondes par manche
const G = { mode: null, list: [], k: 0, score: 0, streak: 0, best: 0, res: [], locked: true, hintUsed: false, t0: 0, timer: null, spin: false };
let marked = [];                                      // communes coloriées (à effacer)

function setState(id, st) { map.setFeatureState({ source: 'communes', id }, st); marked.push(id); }
function clearStates() { marked.forEach(id => map.setFeatureState({ source: 'communes', id }, { good: false, bad: false })); marked = []; highlight(null); }
/** Bâtiments de la commune en vert vif (si le navigateur sait filtrer « within ») */
function highlight(c) {
  try { map.setFilter('bld-hi', c ? ['all', ['!', ['has', 'hide_3d']], ['within', c.f]] : ['==', ['get', 'render_height'], -1]); } catch (e) { /* filtre non pris en charge */ }
}
const vis = (layers, on) => layers.forEach(l => map.getLayer(l) && map.setLayoutProperty(l, 'visibility', on ? 'visible' : 'none'));

function toast(msg, kind = '') {
  const t = $('toast'); t.textContent = msg; t.className = `toast show ${kind}`;
  clearTimeout(toast.h); toast.h = setTimeout(() => t.className = 'toast', 1100);
}
function hud() {
  const names = { find: '🎯 Trouve la commune', sky: '🚁 Vue du ciel', explore: '🧭 Explorer' };
  $('modeChip').textContent = G.mode ? names[G.mode] : '';
  $('roundChip').textContent = G.mode && G.mode !== 'explore' ? `Manche ${Math.min(G.k + 1, G.list.length)}/${G.list.length}` : '';
  $('scoreChip').textContent = G.mode && G.mode !== 'explore' ? `${G.score} pt` : '';
  $('streakChip').textContent = G.streak >= 2 ? `🔥 x${G.streak}` : '';
}
function showCard(c, tag, tagKind, withNext) {
  const F = FACTS[c.name];
  $('cardTag').textContent = tag || F.tag; $('cardTag').className = 'tag ' + (tagKind || '');
  $('cardName').textContent = c.name;
  $('cardText').textContent = F.text;
  $('cardStats').innerHTML = `<dt>Superficie</dt><dd>${c.area.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km²</dd>
    <dt>Taille</dt><dd>${c.rank === 1 ? 'la plus grande' : c.rank === COMS.length ? 'la plus petite' : c.rank + 'e sur ' + COMS.length}</dd>
    <dt>Coordonnées</dt><dd>${Math.abs(c.label[1]).toFixed(3)}° N · ${Math.abs(c.label[0]).toFixed(3)}° O</dd>`;
  $('nextBtn').hidden = !withNext;
  $('nextBtn').textContent = G.k + 1 >= G.list.length ? 'Voir mon score ▸' : 'Suivant ▸';
  $('card').hidden = false;
  // relance l'animation d'entrée
  $('card').style.animation = 'none'; void $('card').offsetWidth; $('card').style.animation = '';
}

/* ---------- Menu ---------- */
function showMenu() {
  stopTimer(); G.mode = null; G.locked = true; clearStates(); setRuler(false);
  ['prompt', 'choices', 'card', 'tools', 'end'].forEach(id => $(id).hidden = true);
  $('menu').hidden = false;
  ['find', 'sky'].forEach(m => { const b = +store.get('aq-best-' + m) || 0; $('best-' + m).textContent = b ? `Record : ${b} pt` : 'Pas encore de record'; });
  vis(['com-label'], true); vis(['com-glow', 'com-line', 'com-fill', 'com-pulse'], true);
  hud(); overview(2000); G.spin = true;
}
/* La caméra tourne doucement autour d'Abidjan sur le menu */
function spin(t = 0) {
  if (G.spin && !map.isMoving() && !document.hidden) map.setBearing(map.getBearing() + .04);
  if (t - (spin.last || 0) > 120 && map.getLayer('com-pulse') && !document.hidden) {   // 8 fois par seconde suffit
    spin.last = t; map.setPaintProperty('com-pulse', 'circle-opacity', .12 + .12 * Math.sin(t / 700));
  }
  requestAnimationFrame(spin);
}

/* ---------- Lancer un mode ---------- */
function start(mode) {
  SFX.click(); $('menu').hidden = true; $('end').hidden = true; G.spin = false;
  Object.assign(G, { mode, k: 0, score: 0, streak: 0, res: [], locked: true });
  clearStates(); $('card').hidden = true;
  if (mode === 'explore') {
    $('tools').hidden = false; vis(['com-label'], true); vis(['com-glow', 'com-line', 'com-fill', 'com-pulse'], true);
    hud(); overview(); toast('Touche une commune !'); G.locked = false; return;
  }
  G.list = shuffle(COMS).slice(0, ROUNDS[mode]);
  hud(); round();
}

function round() {
  const c = G.list[G.k]; G.hintUsed = false; G.locked = true;
  clearStates(); $('card').hidden = true; $('choices').hidden = true;
  $('promptKick').textContent = G.mode === 'find' ? 'Trouve la commune' : 'Dans quelle commune es-tu ?';
  $('promptName').textContent = G.mode === 'find' ? c.name : '???';
  $('promptHint').textContent = ''; $('hintBtn').disabled = false;
  $('prompt').hidden = false; $('prompt').style.animation = 'none'; void $('prompt').offsetWidth; $('prompt').style.animation = '';
  $('timeFill').style.width = '100%';
  hud();
  if (G.mode === 'find') {
    vis(['com-label'], false); vis(['com-glow', 'com-line', 'com-fill', 'com-pulse'], true);
    overview(1200);
    map.once('moveend', () => { G.locked = false; startTimer(); });
  } else {
    vis(['com-label', 'com-glow', 'com-line', 'com-fill', 'com-pulse'], false);
    const p = randomInside(c.f);
    map.flyTo({ center: p, zoom: 15.4, pitch: 64, bearing: Math.random() * 360, duration: 2600, essential: true });
    map.once('moveend', () => {
      if (G.list[G.k] !== c) return;
      // l'hélico tourne lentement au-dessus du quartier
      map.easeTo({ bearing: map.getBearing() + 120, duration: TIME.sky * 1000, easing: t => t });
      const opts = shuffle([c, ...COMS.filter(x => x !== c).sort((a, b) => km(a.label, c.label) - km(b.label, c.label)).slice(0, 2),
        ...shuffle(COMS.filter(x => x !== c)).slice(0, 4)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 4));
      if (!opts.includes(c)) opts[0] = c;
      $('choices').innerHTML = shuffle(opts).map(o => `<button data-id="${o.id}">${o.name}</button>`).join('');
      $('choices').hidden = false; G.locked = false; startTimer();
    });
  }
}

/* ---------- Chrono ---------- */
function startTimer() {
  stopTimer(); G.t0 = performance.now(); const T = TIME[G.mode] * 1000; let lastSec = 99;
  G.timer = setInterval(() => {
    const left = Math.max(0, T - (performance.now() - G.t0));
    $('timeFill').style.width = (left / T * 100) + '%';
    const s = Math.ceil(left / 1000); if (s <= 3 && s < lastSec && s > 0) SFX.tick(); lastSec = s;
    if (left <= 0) { stopTimer(); answer(null); }
  }, 100);
}
function stopTimer() { clearInterval(G.timer); G.timer = null; }

/* ---------- Réponse ---------- */
function answer(id) {
  if (G.locked) return; G.locked = true; stopTimer(); map.stop();
  const c = G.list[G.k], ok = id === c.id;
  const T = TIME[G.mode] * 1000, left = Math.max(0, T - (performance.now() - G.t0));
  let pts = 0;
  if (ok) {
    G.streak++;
    pts = Math.round(100 + 100 * left / T) - (G.hintUsed ? 30 : 0);
    if (G.streak >= 3) pts += 25 * (G.streak - 2);                  // bonus de série
    G.score += pts; SFX.ok(); toast(`+${pts}${G.streak >= 3 ? '  🔥' : ''}`, 'ok');
  } else {
    G.streak = 0; SFX.ko(); toast(id == null ? '⏱ Temps écoulé !' : 'Raté !', 'ko');
    document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake');
    if (id != null) setState(id, { bad: true });
  }
  G.res.push({ name: c.name, ok });
  setState(c.id, { good: true }); highlight(c);
  vis(['com-glow', 'com-line', 'com-fill', 'com-pulse'], true);
  if (G.mode === 'sky') document.querySelectorAll('#choices button').forEach(b => {
    b.disabled = true; if (+b.dataset.id === c.id) b.classList.add('good'); else if (+b.dataset.id === id) b.classList.add('bad'); });
  $('promptName').textContent = c.name;
  hud();
  setTimeout(() => { flyCommune(c); showCard(c, ok ? '✓ Bien joué' : '✗ C\'était ici', ok ? 'ok' : 'ko', true); }, 500);
  if (G.mode === 'sky') setTimeout(() => { if (G.locked) $('choices').hidden = true; }, 1600);   // on laisse voir la fiche
}
function next() {
  if (G.mode === 'explore') { $('card').hidden = true; return; }
  SFX.click(); G.k++;
  if (G.k >= G.list.length) end(); else round();
}

/* ---------- Fin ---------- */
function end() {
  stopTimer(); clearStates(); ['prompt', 'choices', 'card'].forEach(id => $(id).hidden = true);
  const max = G.list.length * 200, r = G.score / max, good = G.res.filter(x => x.ok).length;
  const stars = r >= .75 ? 3 : r >= .5 ? 2 : good ? 1 : 0;
  const titles = ['Touriste curieux', 'Passager du gbaka', 'Enfant de Babi', "Boss d'Abidjan 👑"];
  const key = 'aq-best-' + G.mode, best = +store.get(key) || 0, record = G.score > best;
  if (record) store.set(key, G.score);
  $('endKick').textContent = record ? '🏆 Nouveau record !' : 'Partie terminée';
  $('endStars').innerHTML = [0, 1, 2].map(i => `<span class="${i < stars ? '' : 'off'}">★</span>`).join('');
  $('endTitle').textContent = titles[stars];
  $('endScore').textContent = `${G.score} points · ${good}/${G.list.length} communes trouvées${best && !record ? ` · record ${best}` : ''}`;
  $('endRecap').innerHTML = G.res.map(x => `<li class="${x.ok ? 'ok' : 'ko'}">${x.ok ? '✓' : '✗'} ${x.name}</li>`).join('');
  $('end').hidden = false; SFX.win();
  vis(['com-label'], true); overview(2200); G.spin = true;
}

/* =====================================================================
   OUTIL « MESURER » (mode Explorer) : comme dans un vrai SIG
   ===================================================================== */
let ruler = false, rulerPts = [];
function setRuler(on) {
  ruler = on; rulerPts = []; drawRuler();
  $('toolRuler').setAttribute('aria-pressed', on); $('rulerOut').hidden = !on;
  $('rulerOut').textContent = on ? 'Touche la carte pour poser des points' : '';
  map.getCanvas().style.cursor = on ? 'crosshair' : '';
}
function drawRuler() {
  const feats = rulerPts.map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p } }));
  if (rulerPts.length > 1) feats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: rulerPts } });
  if (map.getSource('ruler')) map.getSource('ruler').setData({ type: 'FeatureCollection', features: feats });
  if (rulerPts.length > 1) {
    let d = 0; for (let i = 1; i < rulerPts.length; i++) d += km(rulerPts[i - 1], rulerPts[i]);
    $('rulerOut').textContent = `📏 ${d.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} km · ${rulerPts.length} points`;
  }
}

/* =====================================================================
   ÉVÉNEMENTS
   ===================================================================== */
map.on('load', () => {
  let hov = null;
  map.on('mousemove', 'com-fill', e => {
    if (G.mode === 'sky' || ruler) return;
    const id = e.features[0].id; if (hov === id) return;
    if (hov != null) map.setFeatureState({ source: 'communes', id: hov }, { hover: false });
    hov = id; map.setFeatureState({ source: 'communes', id }, { hover: true });
    map.getCanvas().style.cursor = 'pointer';
  });
  map.on('mouseleave', 'com-fill', () => {
    if (hov != null) map.setFeatureState({ source: 'communes', id: hov }, { hover: false });
    hov = null; if (!ruler) map.getCanvas().style.cursor = '';
  });
  map.on('click', e => {
    if (G.mode === 'explore' && ruler) { rulerPts.push([e.lngLat.lng, e.lngLat.lat]); SFX.click(); drawRuler(); return; }
    const f = map.queryRenderedFeatures(e.point, { layers: ['com-fill'] })[0];
    if (!f) return;
    if (G.mode === 'find') answer(f.id);
    else if (G.mode === 'explore') {
      const c = byId(f.id); clearStates(); setState(c.id, { good: true }); highlight(c);
      SFX.click(); flyCommune(c); showCard(c, null, '', false);
    }
  });
  showMenu(); spin();
});

document.querySelectorAll('.mode').forEach(b => b.onclick = () => start(b.dataset.mode));
$('choices').onclick = e => { const b = e.target.closest('button[data-id]'); if (b) answer(+b.dataset.id); };
$('nextBtn').onclick = next;
$('cardClose').onclick = () => { if (G.mode === 'explore' || G.mode == null) { $('card').hidden = true; clearStates(); } else next(); };
$('hintBtn').onclick = () => {
  if (G.locked || G.hintUsed) return; G.hintUsed = true; $('hintBtn').disabled = true;
  $('promptHint').textContent = '💡 ' + FACTS[G.list[G.k].name].hint; SFX.click();
};
$('againBtn').onclick = () => start(G.mode);
$('menuBtn').onclick = showMenu;
$('homeBtn').onclick = showMenu;
$('muteBtn').onclick = () => { muted = !muted; $('muteBtn').textContent = muted ? '🔇' : '🔊'; };
$('toolRuler').onclick = () => setRuler(!ruler);
$('tool3d').onclick = () => { const on = $('tool3d').getAttribute('aria-pressed') !== 'true'; $('tool3d').setAttribute('aria-pressed', on); vis(['bld', 'bld-hi'], on); };
$('toolNames').onclick = () => { const on = $('toolNames').getAttribute('aria-pressed') !== 'true'; $('toolNames').setAttribute('aria-pressed', on); vis(['com-label'], on); };
$('toolHome').onclick = () => { $('card').hidden = true; clearStates(); overview(); };
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && !$('card').hidden && !$('nextBtn').hidden) { e.preventDefault(); next(); }
  if (e.key === 'Escape') showMenu();
});
