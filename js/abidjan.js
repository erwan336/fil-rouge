/* =====================================================================
   ABIDJAN QUEST · logique du jeu
   4 modes : « Trouve la commune », « Survol en avion », « Missions », « Explorer »
   Carte : MapLibre GL JS + tuiles vectorielles OpenFreeMap (sans clé)
   Bâtiments typés : data/batiments-abidjan.geojson (OpenStreetMap)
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

/* ---------- Missions : lieux célèbres (coordonnées OpenStreetMap) ----------
   r = rayon de réussite en km ; pistes = de la plus vague à la plus précise */
const MISSIONS = [
  { name: 'Cathédrale Saint-Paul', type: 'Un lieu de culte', at: [-4.02003, 5.33282], r: .4,
    pistes: ['Je suis dans la commune du Plateau.', 'Je domine la lagune Ébrié, au nord du Plateau.', 'Je suis une grande cathédrale moderne, avec une tour très inclinée.'] },
  { name: 'Aéroport Félix-Houphouët-Boigny', type: 'Un lieu de transport', at: [-3.92595, 5.26493], r: 1.8,
    pistes: ['Je suis à Port-Bouët.', "Je suis tout près de l'océan Atlantique.", 'Les avions décollent et atterrissent chez moi.'] },
  { name: 'Stade Félix-Houphouët-Boigny', type: 'Un lieu de sport', at: [-4.01852, 5.32830], r: .4,
    pistes: ['Je suis au Plateau, au bord de la lagune.', 'Les Éléphants y ont joué de grands matchs.', 'Je suis un stade qui porte le nom du premier président.'] },
  { name: 'Hôtel Ivoire', type: 'Un hôtel', at: [-4.00504, 5.32661], r: .5,
    pistes: ['Je suis à Cocody.', 'Je suis au bord de la lagune, face au Plateau.', 'Je suis un hôtel très célèbre, avec une grande tour.'] },
  { name: 'Pont Henri-Konan-Bédié', type: 'Un pont', at: [-3.98016, 5.31789], r: .7,
    pistes: ['Je relie Cocody et Marcory.', "Je traverse la lagune Ébrié, à l'est des autres ponts.", 'Je suis un pont à péage ouvert en 2014.'] },
  { name: 'Pont Félix-Houphouët-Boigny', type: 'Un pont', at: [-4.01930, 5.31188], r: .45,
    pistes: ['Je relie le Plateau et Treichville.', 'Je porte le nom du premier président.', "Je suis le plus à l'ouest des deux vieux ponts du Plateau."] },
  { name: 'Parc national du Banco', type: 'Un espace naturel', at: [-4.05197, 5.39241], r: 2,
    pistes: ['Je suis entre Yopougon, Attécoubé et Abobo.', 'Je suis une grande forêt.', 'Je suis un parc national en pleine ville.'] },
  { name: 'Université Félix-Houphouët-Boigny', type: "Un lieu d'études", at: [-3.98713, 5.34274], r: .7,
    pistes: ['Je suis à Cocody.', "Des milliers d'étudiants viennent chez moi chaque jour.", 'Je suis la grande université qui porte le nom du premier président.'] },
  { name: 'Musée des Civilisations', type: 'Un lieu de culture', at: [-4.02417, 5.33355], r: .35,
    pistes: ['Je suis au Plateau.', 'Je suis tout près de la cathédrale Saint-Paul.', "Je garde des masques et des objets d'art de tout le pays."] },
  { name: 'Palais de la Culture', type: 'Un lieu de culture', at: [-4.01258, 5.31225], r: .4,
    pistes: ['Je suis à Treichville.', 'Je suis au bord de la lagune, près du pont Charles-de-Gaulle.', 'Concerts, spectacles et expositions ont lieu chez moi.'] },
  { name: 'Phare de Port-Bouët', type: 'Un repère', at: [-3.95785, 5.25090], r: .4,
    pistes: ['Je suis à Port-Bouët.', 'Je suis tout près de la plage.', 'La nuit, ma lumière guide les bateaux.'] },
  { name: 'Canal de Vridi', type: "Un ouvrage sur l'eau", at: [-4.01184, 5.25688], r: .8,
    pistes: ['Je suis à Port-Bouët.', "Je relie la lagune à l'océan.", 'Les gros bateaux passent par moi pour entrer dans le port.'] },
  { name: 'PlaYce Marcory', type: 'Un centre commercial', at: [-3.99199, 5.30228], r: .35,
    pistes: ['Je suis à Marcory, en Zone 4.', 'On vient chez moi faire ses courses et se promener.', 'Je suis un grand centre commercial moderne.'] },
  { name: 'Rue Princesse', type: 'Un lieu de fête', at: [-4.08534, 5.34699], r: .7,
    pistes: ['Je suis à Yopougon.', 'La nuit, la musique ne s\'arrête jamais chez moi.', 'Je suis une rue célèbre pour ses maquis.'] },
  { name: "Zoo d'Abidjan", type: 'Un lieu de loisirs', at: [-4.00553, 5.38019], r: .5,
    pistes: ['Je suis à Cocody, au nord de la commune.', 'Les familles viennent me voir le week-end.', "Des animaux de toute l'Afrique habitent chez moi."] },
  { name: "Port autonome d'Abidjan", type: 'Un lieu de travail', at: [-4.02306, 5.30428], r: 1,
    pistes: ['Je suis à Treichville.', "Je suis au bord de l'eau.", "Les bateaux de marchandises s'arrêtent chez moi."] },
  { name: 'CHU de Treichville', type: 'Un lieu de santé', at: [-4.00356, 5.29119], r: .45,
    pistes: ['Je suis à Treichville.', 'Je suis un grand hôpital.', 'On y soigne les malades et on y forme les médecins.'] },
  { name: 'Assemblée nationale', type: 'Un lieu de pouvoir', at: [-4.02015, 5.32883], r: .35,
    pistes: ['Je suis au Plateau.', 'Les députés se réunissent chez moi.', 'Je suis juste à côté du stade Félix-Houphouët-Boigny.'] }
];

/* ---------- Les villes du jeu : Abidjan (10 communes) et Daloa (22 quartiers, js/daloa.js) ---------- */
const ABIDJAN = {
  id: 'abidjan', name: 'Abidjan', of: "d'Abidjan", geo: COMMUNES, facts: FACTS, missions: MISSIONS,
  zone: 'commune', zones: 'communes', fem: true,
  airport: [-3.92595, 5.26493], airportName: "l'aéroport FHB", btypes: 'data/batiments-abidjan.geojson',
  grid: [-4.30, -3.75, 5.15, 5.55], live: { lat: 5.32, lon: -4.02, label: 'Plateau' }, sea: { lat: 5.2, lon: -4.0, label: 'Port-Bouët' },
  kicker: "Atlas d'exploration · Lagune Ébrié", coords: '5°19′N · 4°01′O',
  titles: ['Touriste curieux', 'Passager du gbaka', 'Enfant de Babi', "Boss d'Abidjan"], best: ''
};
const CITIES = { abidjan: ABIDJAN, daloa: typeof DALOA !== 'undefined' ? DALOA : null,
  yamoussoukro: typeof YAMOUSSOUKRO !== 'undefined' ? YAMOUSSOUKRO : null, bouake: typeof BOUAKE !== 'undefined' ? BOUAKE : null };
const CITY_ID = Object.keys(CITIES).find(k => k !== 'abidjan' && CITIES[k] && new RegExp(k, 'i').test(location.hash)) || 'abidjan';
if (window.AQ_EV) AQ_EV('ville', { ville: CITY_ID });
const CITY = CITIES[CITY_ID]; document.documentElement.dataset.city = CITY_ID;   // couleur de la ville (css)
/* petits mots qui changent selon la ville : « la commune » / « le quartier » */
const Z = { la: CITY.fem ? 'la' : 'le', quel: CITY.fem ? 'quelle' : 'quel', une: CITY.fem ? 'une' : 'un', e: CITY.fem ? 'e' : '',
  cap: CITY.zone[0].toUpperCase() + CITY.zone.slice(1) };

/* ---------- Types de bâtiments (même ordre que la propriété « c » du fichier) ---------- */
const BTYPES = [
  { key: 'habitat',   label: 'Habitat',                 color: '#d6b06e' },   // sable
  { key: 'commerce',  label: 'Commerces et bureaux',    color: '#c0573e' },   // terre cuite
  { key: 'industrie', label: 'Industrie et entrepôts',  color: '#7a6f9b' },   // ardoise
  { key: 'education', label: 'Écoles et universités',   color: '#3f8fb5' },   // lagune claire
  { key: 'sante',     label: 'Santé',                   color: '#b8323a' },   // rouge brique
  { key: 'culte',     label: 'Églises et mosquées',     color: '#e0b84f' },   // or
  { key: 'admin',     label: 'Administration',          color: '#e9e1cf' },   // papier
  { key: 'chantier',  label: 'En construction',         color: '#8d8a80' }    // pierre
];
const BT_COLOR = ['match', ['get', 'c'], ...BTYPES.flatMap((b, i) => [i, b.color]), '#888'];

/* ---------- Petite géométrie SIG ---------- */
const RAD = Math.PI / 180, R_EARTH = 6378137;
const polysOf = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
function ringArea(r) { let s = 0; for (let i = 0; i < r.length - 1; i++) { const [a, b] = r[i], [c, d] = r[i + 1]; s += (c - a) * RAD * (2 + Math.sin(b * RAD) + Math.sin(d * RAD)); } return Math.abs(s * R_EARTH * R_EARTH / 2); }
function inRing(p, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
const inFeature = (p, f) => polysOf(f).some(poly => inRing(p, poly[0]) && !poly.slice(1).some(h => inRing(p, h)));
function bboxOf(f) { let w = 180, s = 90, e = -180, n = -90; polysOf(f).forEach(p => p[0].forEach(([x, y]) => { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); })); return [w, s, e, n]; }
function km(a, b) { const dLat = (b[1] - a[1]) * RAD, dLon = (b[0] - a[0]) * RAD; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLon / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); }
const heading = (a, b) => Math.atan2((b[0] - a[0]) * Math.cos(a[1] * RAD), b[1] - a[1]) / RAD;      // 0 = nord, 90 = est
const DIRS = ['le nord', 'le nord-est', "l'est", 'le sud-est', 'le sud', 'le sud-ouest', "l'ouest", 'le nord-ouest'];
const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
const dirIndex = deg => Math.round(((deg % 360) + 360) % 360 / 45) % 8;
const fmtKm = d => d < 1 ? `${Math.round(d * 1000 / 10) * 10} m` : `${d.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km`;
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
const COMS = CITY.geo.features.map(f => {
  let area = 0; polysOf(f).forEach(p => { area += ringArea(p[0]); p.slice(1).forEach(h => area -= ringArea(h)); });
  return { id: f.id, name: f.properties.name, f, area: area / 1e6, bbox: bboxOf(f), label: labelPoint(f) };
});
COMS.slice().sort((a, b) => b.area - a.area).forEach((c, i) => c.rank = i + 1);
const byId = id => COMS.find(c => c.id === id);
const communeAt = p => COMS.find(c => inFeature(p, c.f));
/* fiche d'une zone : texte écrit à la main, sinon fiche calculée (direction et distance du centre-ville) */
const DIR_TAG = ['Nord', 'Nord-est', 'Est', 'Sud-est', 'Sud', 'Sud-ouest', 'Ouest', 'Nord-ouest'];
function factOf(c) {
  if (CITY.facts[c.name]) return CITY.facts[c.name];
  const C = COMS.find(x => x.name === CITY.center) || COMS[0];
  const d = km(C.label, c.label), i = dirIndex(heading(C.label, c.label));
  const where = `à ${fmtKm(d)} vers ${DIRS[i]} du quartier ${C.name}`;
  return { tag: DIR_TAG[i], text: `Quartier de ${CITY.name}, ${where}, le centre-ville. Sa zone est tracée par le SIG autour du point OpenStreetMap du quartier.`,
    hint: `Je suis ${where}.` };
}
const ALL_BBOX = COMS.reduce((b, c) => [Math.min(b[0], c.bbox[0]), Math.min(b[1], c.bbox[1]), Math.max(b[2], c.bbox[2]), Math.max(b[3], c.bbox[3])], [180, 90, -180, -90]);
CITY.missions.forEach(m => { if (!m.pistes[0]) { const c = communeAt(m.at); m.pistes[0] = c ? `Je suis dans le ${CITY.zone} ${c.name}.` : `Je suis à ${CITY.name}.`; } });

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
  win: () => beep([523, 659, 784, 1046, 1318], .13), tick: () => beep([1000], .04, 'square', .03),
  jet: () => beep([180, 240, 320, 420], .22, 'sawtooth', .025) };

/* ---------- Stockage (ce navigateur seulement) ---------- */
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* navigation privée */ } } };

/* =====================================================================
   LA CARTE
   ===================================================================== */
const OMT = 'openmaptiles';
const EMPTY = { type: 'FeatureCollection', features: [] };
const STATE = (k) => ['boolean', ['feature-state', k], false];
const LANDUSE_TINT = (base, res, com, ind, edu, san) => ['match', ['get', 'class'],
  'residential', res, ['commercial', 'retail'], com, ['industrial', 'railway'], ind,
  ['school', 'university', 'college', 'kindergarten'], edu, 'hospital', san, base];

/* Routes : une couleur par type de voie (autoroute, nationale, principale, secondaire) */
const ROAD_COLOR = ['match', ['get', 'class'], 'motorway', '#d08a4f', 'trunk', '#d6b06e', 'primary', '#efe8d9', '#9fb5b8'];
const ROAD_COLOR_LIGHT = ['match', ['get', 'class'], 'motorway', '#b5652f', 'trunk', '#c9973f', 'primary', '#fbf7ee', '#f3ede0'];
/* Quadrillage géographique (toutes les 3 minutes d'arc) avec ses coordonnées */
const dm = (v, h) => { const a = Math.abs(v), d = Math.floor(a + 1e-9), m = Math.round((a - d) * 60); return `${d}°${String(m).padStart(2, '0')}′${h}`; };
const GRATICULE = (() => {
  const f = [], [W, E, S, N] = CITY.grid;
  for (let x = W; x <= E + 1e-9; x += .05) f.push({ type: 'Feature', properties: { t: dm(x, 'O') }, geometry: { type: 'LineString', coordinates: [[x, S], [x, N]] } });
  for (let y = S; y <= N + 1e-9; y += .05) f.push({ type: 'Feature', properties: { t: dm(y, 'N') }, geometry: { type: 'LineString', coordinates: [[W, y], [E, y]] } });
  return { type: 'FeatureCollection', features: f };
})();
/* Circulation : on récupère les grandes routes visibles à l'écran, puis des « voitures »
   avancent le long de ces lignes (vitesse selon le type de route). Seul le petit calque
   des voitures est mis à jour : le fond de carte n'est jamais recalculé. */
const CAR_SPEED = { motorway: 90, trunk: 70, primary: 52, secondary: 38 };          // mètres « de jeu » par image
const CARS_MAX = innerWidth < 760 ? 160 : 360;
let roadLines = [], cars = [];
const segLen = (a, b) => km(a, b) * 1000;
function collectRoads() {
  if (!mapReady || !traffic || map.getZoom() < 10.5) { roadLines = []; cars = []; carCanvas.width && drawCars(); return; }
  const seen = new Set(); roadLines = [];
  for (const f of map.queryRenderedFeatures({ layers: ['road-main'] })) {
    const parts = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
    for (const pts of parts) {
      if (pts.length < 2) continue;
      const key = pts[0].join() + pts[pts.length - 1].join(); if (seen.has(key)) continue; seen.add(key);
      const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + segLen(pts[i - 1], pts[i]));
      if (cum[cum.length - 1] < 60) continue;
      roadLines.push({ pts, cum, len: cum[cum.length - 1], cls: f.properties.class, oneway: f.properties.oneway === 1 });
    }
  }
  const total = roadLines.reduce((a, l) => a + l.len, 0);
  const n = Math.min(CARS_MAX, Math.round(total / 140));
  cars = Array.from({ length: n }, () => newCar());
}
function newCar() {
  // une route tirée au hasard, proportionnellement à sa longueur
  let r = Math.random() * roadLines.reduce((a, l) => a + l.len, 0), line = roadLines[0];
  for (const l of roadLines) { r -= l.len; if (r <= 0) { line = l; break; } }
  const dir = line.oneway || Math.random() < .5 ? 1 : -1;
  return { line, s: Math.random() * line.len, dir, v: (CAR_SPEED[line.cls] || 40) * (.7 + Math.random() * .6) };
}
function carPos(c) {
  const { pts, cum } = c.line; let i = 1; while (i < cum.length - 1 && cum[i] < c.s) i++;
  const t = (c.s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), a = pts[i - 1], b = pts[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
function stepCars(scale) {
  for (let k = 0; k < cars.length; k++) {
    const c = cars[k]; c.s += c.dir * c.v * scale;
    if (c.s < 0 || c.s > c.line.len) { const n = newCar(); n.s = n.dir > 0 ? 0 : n.line.len; cars[k] = n; }   // une nouvelle voiture entre
  }
}
/* Les voitures sont dessinées sur un calque transparent posé sur la carte (aucun calcul de tuiles) */
const carCanvas = document.createElement('canvas'), carCtx = carCanvas.getContext('2d');
carCanvas.className = 'traffic';
function sprite(rgb) {                                  // petit halo lumineux prêt à l'emploi
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, `rgba(${rgb},1)`); r.addColorStop(.45, `rgba(${rgb},.45)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 32, 32); return c;
}
const SPRITES = { dark: [sprite('250,236,205'), sprite('230,96,64')], light: [sprite('19,38,47'), sprite('184,50,58')] };
function drawCars() {
  const W = carCanvas.clientWidth, H = carCanvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
  if (carCanvas.width !== Math.round(W * dpr) || carCanvas.height !== Math.round(H * dpr)) { carCanvas.width = Math.round(W * dpr); carCanvas.height = Math.round(H * dpr); }
  carCtx.setTransform(dpr, 0, 0, dpr, 0, 0); carCtx.clearRect(0, 0, W, H);
  if (!traffic || !cars.length) return;
  const z = map.getZoom(), size = Math.max(4, Math.min(15, (z - 9.5) * 2.4)), half = size / 2;
  const [spA, spB] = SPRITES[theme];
  carCtx.globalCompositeOperation = theme === 'light' ? 'source-over' : 'lighter';
  const only = window.AQ_COM && COMS.find(x => x.name === window.AQ_COM);   // filtre par commune : seulement les voitures dedans
  for (const c of cars) {
    const ll = carPos(c); if (only && !inFeature(ll, only.f)) continue;
    const p = map.project(ll);
    if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) continue;
    carCtx.drawImage(c.dir > 0 ? spA : spB, p.x - half, p.y - half, size, size);
  }
}

/* images satellite Esri : là où Esri n'a pas encore de photo à ce zoom, il renvoie une tuile grise « Map data not yet available ».
   On la reconnaît (toujours la même petite image) et on la remplace par la photo du zoom au-dessus, agrandie. */
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/';
const esriEmpty = b => b.byteLength > 2300 && b.byteLength < 2800;          // la tuile « pas de données » pèse 2 521 octets
maplibregl.addProtocol('esri', async (params, ac) => {
  const [z, y, x] = params.url.slice(7).split('/').map(Number);
  const get = (zz, yy, xx) => fetch(ESRI + zz + '/' + yy + '/' + xx, { signal: ac.signal }).then(r => { if (!r.ok) throw new Error('tuile ' + r.status); return r.arrayBuffer(); });
  const buf = await get(z, y, x);
  if (!esriEmpty(buf) || z < 13) return { data: buf };
  for (let k = 1; k <= 4; k++) {
    const s = 2 ** k, pb = await get(z - k, Math.floor(y / s), Math.floor(x / s)); if (esriEmpty(pb)) continue;
    const img = await createImageBitmap(new Blob([pb])), c = document.createElement('canvas'), g = c.getContext('2d'), w = 256 / s;
    c.width = c.height = 256; g.imageSmoothingQuality = 'high'; g.drawImage(img, (x % s) * w, (y % s) * w, w, w, 0, 0, 256, 256); img.close && img.close();
    return { data: await (await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9))).arrayBuffer() };
  }
  return { data: buf };
});

const STYLE = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sky: { 'sky-color': '#0b1d26', 'horizon-color': '#1b3b47', 'fog-color': '#0b1d26', 'sky-horizon-blend': .6, 'horizon-fog-blend': .7, 'fog-ground-blend': .55, 'atmosphere-blend': 0 },
  sources: {
    [OMT]: { type: 'vector', url: 'https://tiles.openfreemap.org/planet',
      attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>' },
    sat: { type: 'raster', tileSize: 256, maxzoom: 19,
      tiles: ['esri://{z}/{y}/{x}'],
      attribution: 'Imagerie © Esri, Maxar, Earthstar Geographics' },
    btypes: { type: 'geojson', data: CITY.btypes },
    communes: { type: 'geojson', data: CITY.geo },
    outline: { type: 'geojson', data: CITY.outline || (typeof ABIDJAN_OUTLINE === 'undefined' ? EMPTY : CITY.id === 'daloa' ? DALOA_OUTLINE : ABIDJAN_OUTLINE) },
    labels: { type: 'geojson', data: { type: 'FeatureCollection', features: COMS.map(c => ({ type: 'Feature', id: c.id, properties: { name: c.name }, geometry: { type: 'Point', coordinates: c.label } })) } },
    ruler: { type: 'geojson', data: EMPTY },
    mission: { type: 'geojson', data: EMPTY },
    trail: { type: 'geojson', data: EMPTY, lineMetrics: true },
    grid: { type: 'geojson', data: GRATICULE }
  },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#05090d' } },
    { id: 'sat', type: 'raster', source: 'sat', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 300, 'raster-saturation': -.1, 'raster-contrast': .08 } },
    { id: 'landuse', type: 'fill', source: OMT, 'source-layer': 'landuse',
      paint: { 'fill-color': LANDUSE_TINT('#0a1117', '#17150a', '#1a0c16', '#110f22', '#08152a', '#220b0b'), 'fill-opacity': .95 } },
    { id: 'green', type: 'fill', source: OMT, 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['wood', 'grass', 'wetland', 'farmland'], true, false],
      paint: { 'fill-color': '#0b2219', 'fill-opacity': .85 } },
    { id: 'park', type: 'fill', source: OMT, 'source-layer': 'park', paint: { 'fill-color': '#0c2a1d', 'fill-opacity': .8 } },
    { id: 'water', type: 'fill', source: OMT, 'source-layer': 'water', paint: { 'fill-color': '#061f2b' } },
    { id: 'water-glow', type: 'line', source: OMT, 'source-layer': 'water', paint: { 'line-color': '#3f8fb0', 'line-opacity': .6, 'line-width': 1 } },
    { id: 'aeroway', type: 'line', source: OMT, 'source-layer': 'aeroway', paint: { 'line-color': '#2b3d49', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1, 16, 14] } },
    { id: 'road-minor', type: 'line', source: OMT, 'source-layer': 'transportation', minzoom: 12,
      filter: ['match', ['get', 'class'], ['minor', 'service', 'tertiary'], true, false],
      paint: { 'line-color': '#163039', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, .4, 17, 4] } },
    { id: 'road-glow', type: 'line', source: OMT, 'source-layer': 'transportation',
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ROAD_COLOR, 'line-opacity': .35, 'line-blur': 5, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 3, 16, 20] } },
    { id: 'road-main', type: 'line', source: OMT, 'source-layer': 'transportation',
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ROAD_COLOR, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, .7, 16, 5] } },
    { id: 'rail', type: 'line', source: OMT, 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'rail'],
      paint: { 'line-color': '#8a8fa6', 'line-opacity': .7, 'line-width': 1.2, 'line-dasharray': [3, 2] } },
    /* quadrillage géodésique et coordonnées */
    { id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': 'rgba(239,232,217,.13)', 'line-width': .7, 'line-dasharray': [2, 3] } },
    { id: 'grid-label', type: 'symbol', source: 'grid', layout: { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-field': ['get', 't'],
      'text-font': ['Noto Sans Regular'], 'text-size': 10, 'text-letter-spacing': .08 }, paint: { 'text-color': 'rgba(239,232,217,.55)', 'text-halo-color': 'rgba(11,29,38,.8)', 'text-halo-width': 1.2 } },
    /* halos orange qui « respirent » au centre des communes */
    { id: 'com-pulse', type: 'circle', source: 'labels', paint: { 'circle-color': '#c8834a', 'circle-blur': 1, 'circle-opacity': 0,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 26, 15, 120], 'circle-pitch-alignment': 'map' } },
    { id: 'com-fill', type: 'fill', source: 'communes', paint: {
      'fill-color': ['case', STATE('bad'), '#e2604f', STATE('good'), '#c8834a', '#efe8d9'],
      'fill-opacity': ['case', STATE('bad'), .3, STATE('good'), .16, STATE('hover'), .09, .01] } },
    /* bâtiments en 3D : d'abord tous les bâtiments (type inconnu)… */
    { id: 'bld', type: 'fill-extrusion', source: OMT, 'source-layer': 'building', minzoom: 13, filter: ['!', ['has', 'hide_3d']], paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, '#0f4a39', 12, '#1a9a68', 35, '#2fe08a', 90, '#b6ffd9'],
      'fill-extrusion-height': ['*', ['coalesce', ['get', 'render_height'], 5], 2.6],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': .88 } },
    { id: 'bld-hi', type: 'fill-extrusion', source: OMT, 'source-layer': 'building', minzoom: 13, filter: ['==', ['get', 'render_height'], -1], paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, '#2bff95', 40, '#b6ffd9'],
      'fill-extrusion-height': ['+', ['*', ['coalesce', ['get', 'render_height'], 5], 2.6], .6],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': .95 } },
    /* … puis, par-dessus, les bâtiments dont le type est connu, en couleur
       (empreinte légèrement agrandie et plus haute : elle recouvre le bâtiment gris) */
    { id: 'bt', type: 'fill-extrusion', source: 'btypes', minzoom: 13.5, paint: {
      'fill-extrusion-color': BT_COLOR,
      'fill-extrusion-height': ['+', ['*', ['coalesce', ['get', 'h'], 5], 2.6], 1.5],
      'fill-extrusion-opacity': .95 } },
    { id: 'com-glow', type: 'line', source: 'communes', layout: { 'line-join': 'round' }, paint: {
      'line-color': ['case', STATE('bad'), '#e2604f', '#c8834a'],
      'line-width': ['case', STATE('good'), 9, STATE('bad'), 9, 5],
      'line-blur': 6, 'line-opacity': ['case', ['any', STATE('good'), STATE('bad')], .45, .38] } },
    { id: 'com-line', type: 'line', source: 'communes', layout: { 'line-join': 'round' }, paint: {
      'line-color': ['case', STATE('bad'), '#ff9a8a', STATE('good'), '#e9a56a', '#efe8d9'],
      'line-width': ['case', ['any', STATE('good'), STATE('bad')], 3, STATE('hover'), 2.4, 1.7],
      'line-dasharray': [5, 2.5], 'line-opacity': 1 } },
    /* contour de toute la ville : rouge, avec un halo */
    { id: 'city-glow', type: 'line', source: 'outline', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ff2d2d', 'line-width': 12, 'line-blur': 8, 'line-opacity': .55 } },
    { id: 'city-line', type: 'line', source: 'outline', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ff3b30', 'line-width': 3.2 } },
    /* style « Ville claire 3D » : noms des rues et des lieux (masqués dans les autres fonds) */
    { id: 'street-name', type: 'symbol', source: OMT, 'source-layer': 'transportation_name', minzoom: 13.5, layout: { visibility: 'none', 'symbol-placement': 'line',
      'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-letter-spacing': .04 },
      paint: { 'text-color': '#6f747b', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } },
    { id: 'poi-dot', type: 'circle', source: OMT, 'source-layer': 'poi', minzoom: 14, filter: ['<=', ['coalesce', ['get', 'rank'], 99], 25], layout: { visibility: 'none' },
      paint: { 'circle-radius': 4, 'circle-color': ['match', ['get', 'class'], ['shop', 'grocery', 'clothing_store'], '#e0904a', ['school', 'college', 'library'], '#6c8fd6', ['hospital', 'doctors', 'pharmacy'], '#e06a6a', ['park', 'garden'], '#58b36b', '#b58ad6'],
        'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.5 } },
    { id: 'poi-name', type: 'symbol', source: OMT, 'source-layer': 'poi', minzoom: 14.5, filter: ['<=', ['coalesce', ['get', 'rank'], 99], 25], layout: { visibility: 'none',
      'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 10.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-max-width': 8 },
      paint: { 'text-color': '#7b6a58', 'text-halo-color': '#ffffff', 'text-halo-width': 1.4 } },
    { id: 'ruler-line', type: 'line', source: 'ruler', filter: ['==', ['geometry-type'], 'LineString'],
      paint: { 'line-color': '#d6b06e', 'line-width': 2.5, 'line-dasharray': [2, 1.2] } },
    { id: 'ruler-pt', type: 'circle', source: 'ruler', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': 5, 'circle-color': '#d6b06e', 'circle-stroke-color': '#0b1d26', 'circle-stroke-width': 1.5 } },
    /* mission : essais (rouges), lieu à trouver (vert), trait entre les deux */
    { id: 'mis-zone', type: 'circle', source: 'mission', filter: ['==', ['get', 'k'], 'target'],
      paint: { 'circle-color': '#c8834a', 'circle-opacity': .16, 'circle-stroke-color': '#c8834a', 'circle-stroke-width': 1.5,
        'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 10, ['*', ['get', 'r'], 6.6], 16, ['*', ['get', 'r'], 422]], 'circle-pitch-alignment': 'map' } },
    { id: 'mis-line', type: 'line', source: 'mission', filter: ['==', ['geometry-type'], 'LineString'],
      paint: { 'line-color': '#d6b06e', 'line-width': 2, 'line-dasharray': [2, 1.5] } },
    { id: 'mis-pt', type: 'circle', source: 'mission', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': ['match', ['get', 'k'], 'target', 9, 7], 'circle-color': ['match', ['get', 'k'], 'target', '#c8834a', '#e2604f'],
        'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } },
    { id: 'mis-label', type: 'symbol', source: 'mission', filter: ['has', 'label'], layout: {
      'text-field': ['get', 'label'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-offset': [0, -1.4], 'text-allow-overlap': true },
      paint: { 'text-color': '#ffffff', 'text-halo-color': '#05090d', 'text-halo-width': 2 } },
    /* traînée blanche derrière l'avion */
    { id: 'trail', type: 'line', source: 'trail', layout: { 'line-cap': 'round' },
      paint: { 'line-width': 4, 'line-blur': 1.5, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'rgba(255,255,255,0)', 1, 'rgba(255,255,255,.85)'] } },
    { id: 'com-label', type: 'symbol', source: 'labels', layout: {
      'text-field': ['upcase', ['get', 'name']], 'text-font': ['Noto Sans Bold'], 'text-letter-spacing': .24,
      'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 14, 18], 'text-allow-overlap': true },
      paint: { 'text-opacity': ['interpolate', ['linear'], ['zoom'], 9.6, 0, 10.3, 1], 'text-color': '#e8fff6', 'text-halo-color': '#05090d', 'text-halo-width': 2, 'text-halo-blur': 1 } }
  ]
};

/* ---------- Mode sombre / mode clair ---------- */
const THEME_PAINT = [
  ['bg', 'background-color', '#0b1d26', '#ebe5d6'],
  ['landuse', 'fill-color', LANDUSE_TINT('#10242d', '#17292b', '#2a2026', '#1d2233', '#13283a', '#2b1c1f'),
                            LANDUSE_TINT('#e8e1d1', '#efe3c6', '#f0d9cf', '#dedbe8', '#d6e4ec', '#f1d6d3')],
  ['green', 'fill-color', '#163a2a', '#c9dbbf'],
  ['park', 'fill-color', '#19412f', '#bdd5b0'],
  ['water', 'fill-color', '#0d3b52', '#9fc6d7'],
  ['water-glow', 'line-color', '#3f8fb0', '#5b95ad'],
  ['aeroway', 'line-color', '#2c4652', '#cfc7b6'],
  ['road-minor', 'line-color', '#1f3a46', '#fbf8f1'],
  ['road-glow', 'line-opacity', .12, 0],
  ['road-glow', 'line-color', ROAD_COLOR, ROAD_COLOR_LIGHT],
  ['road-main', 'line-color', ROAD_COLOR, ROAD_COLOR_LIGHT],
  ['bld', 'fill-extrusion-color', ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, '#294550', 30, '#3f5f69', 90, '#7d979c'],
                                  ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, '#ddd5c4', 35, '#cbc1ad', 90, '#b3a891']],
  ['bld-hi', 'fill-extrusion-color', '#b98a5e', '#d9b48a'],
  ['com-line', 'line-color', ['case', STATE('bad'), '#ff9a8a', STATE('good'), '#e9a56a', '#efe8d9'], ['case', STATE('bad'), '#b8323a', STATE('good'), '#a8612b', '#13262f']],
  ['com-label', 'text-color', '#f3ede0', '#13262f'],
  ['com-label', 'text-halo-color', '#0b1d26', '#f6f2e9'],
  ['mis-label', 'text-color', '#f3ede0', '#13262f'],
  ['mis-label', 'text-halo-color', '#0b1d26', '#f6f2e9'],
  ['grid', 'line-color', 'rgba(239,232,217,.13)', 'rgba(19,38,47,.16)'],
  ['grid-label', 'text-color', 'rgba(239,232,217,.55)', 'rgba(19,38,47,.7)'],
  ['grid-label', 'text-halo-color', 'rgba(11,29,38,.8)', 'rgba(246,242,233,0)'],
  ['bt', 'fill-extrusion-color', BT_COLOR, ['match', ['get', 'c'], 6, '#2f3e46', BT_COLOR]],    // administration : papier → encre en mode jour
  ['trail', 'line-gradient', ['interpolate', ['linear'], ['line-progress'], 0, 'rgba(255,255,255,0)', 1, 'rgba(255,255,255,.85)'],
                             ['interpolate', ['linear'], ['line-progress'], 0, 'rgba(40,60,80,0)', 1, 'rgba(40,60,80,.55)']]
];
const SKY = {
  dark:  { 'sky-color': '#0b1d26', 'horizon-color': '#1b3b47', 'fog-color': '#0b1d26', 'sky-horizon-blend': .6, 'horizon-fog-blend': .7, 'fog-ground-blend': .55, 'atmosphere-blend': 0 },
  light: { 'sky-color': '#c9dbe4', 'horizon-color': '#efe9dc', 'fog-color': '#ebe5d6', 'sky-horizon-blend': .6, 'horizon-fog-blend': .7, 'fog-ground-blend': .55, 'atmosphere-blend': 0 }
};
let theme = store.get('aq-theme') === 'light' ? 'light' : 'dark', mapReady = false;
/* ---------- Fond de carte : plan ou satellite ---------- */
let basemap = ['plan', 'faded', 'nuit'].includes(store.get('aq-base')) ? store.get('aq-base') : 'sat', traffic = true;
const PLAN_FILLS = ['landuse', 'green', 'park', 'water'];
/* « Atlas ivoirien » : carte papier crème aux couleurs du pays (orange, vert, lagune turquoise, encre bleu nuit) */
const FADED = [['bg', 'background-color', '#f3ece1'], ['landuse', 'fill-color', '#efe6d6'], ['green', 'fill-color', '#c4dfb4'], ['park', 'fill-color', '#a9d39a'],
  ['water', 'fill-color', '#93d6d2'], ['water-glow', 'line-color', '#3ea3a0'], ['aeroway', 'line-color', '#d9ccb4'], ['road-minor', 'line-color', '#e0d2bb'], ['road-glow', 'line-opacity', 0],
  ['road-main', 'line-color', ['match', ['get', 'class'], ['motorway', 'trunk'], '#e5600b', 'primary', '#ee8a3f', '#f2b47d']], ['bld', 'fill-extrusion-color', '#e6d7bd'],
  ['bld', 'fill-extrusion-height', ['coalesce', ['get', 'render_height'], 5]], ['bld', 'fill-extrusion-opacity', .9], ['bld-hi', 'fill-extrusion-color', '#e3b98c']];
/* « Lagune de nuit » : bleu nuit profond, routes dorées qui brillent, immeubles éclairés */
const NUIT = [['bg', 'background-color', '#07131c'], ['landuse', 'fill-color', '#0b1a24'], ['green', 'fill-color', '#0e2a22'], ['park', 'fill-color', '#103026'],
  ['water', 'fill-color', '#0a2f45'], ['water-glow', 'line-color', '#2bb3c9'], ['road-minor', 'line-color', '#1b3240'], ['road-glow', 'line-opacity', .35], ['road-glow', 'line-color', '#f5a623'],
  ['road-main', 'line-color', ['match', ['get', 'class'], ['motorway', 'trunk'], '#ffbf57', '#f5a623']],
  ['bld', 'fill-extrusion-color', ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, '#14303c', 30, '#2b5566', 80, '#e8b25c']], ['bld-hi', 'fill-extrusion-color', '#f7c76a']];
/* « Satellite doux » : vraie image adoucie, grandes routes soulignées en orange */
const SATDOUX = [['sat', 'raster-saturation', -.28], ['sat', 'raster-contrast', -.06], ['sat', 'raster-brightness-max', .9], ['road-main', 'line-color', '#e5600b']];
const SKINS = { faded: { name: 'Atlas ivoirien', theme: 'light', paint: FADED }, nuit: { name: 'Lagune de nuit', theme: 'dark', paint: NUIT } };
let wasSkin = null;
function applyBasemap(b, quiet) {
  basemap = b; store.set('aq-base', b);
  paintBaseMenu();
  if (!mapReady) return;
  const sk = SKINS[b];
  if (wasSkin && wasSkin !== b) {                                   // on quitte un fond spécial : on remet les couleurs normales
    applyTheme(theme); map.setPaintProperty('bld', 'fill-extrusion-height', ['*', ['coalesce', ['get', 'render_height'], 5], 2.6]);
    [['raster-saturation', -.1], ['raster-contrast', .08], ['raster-brightness-max', 1]].forEach(([p, v]) => map.setPaintProperty('sat', p, v));
  }
  wasSkin = sk ? b : null;
  const sat = b === 'sat' || !!(sk && sk.sat), plan = !!(sk && !sk.sat);
  vis(['street-name', 'poi-dot', 'poi-name'], false); vis(['bt', 'grid', 'grid-label'], !plan);
  vis(['sat'], sat); vis(PLAN_FILLS, !sat);
  map.setPaintProperty('bld', 'fill-extrusion-opacity', sat ? .55 : .88);
  map.setPaintProperty('com-fill', 'fill-opacity', ['case', STATE('bad'), .35, STATE('good'), .22, STATE('hover'), .14, sat ? 0 : .03]);
  // en satellite, pas de bâtiments 3D : ils cachent l'image ; ils reviennent sur les autres fonds (si le bouton 3D est actif)
  const on3d = $('tool3d').getAttribute('aria-pressed') === 'true'; vis(['bld-hi'], on3d && !sat); if (sat) vis(['bt'], false); else if (on3d && !plan) vis(['bt'], true); applyLegend(); if (sat) vis(['bld', 'bld-hi', 'bt'], false);
  if (sk) sk.paint.forEach(([l, p, v]) => { try { map.setPaintProperty(l, p, v); } catch (e) { /* couche absente */ } });
  if (!quiet) toast(sk ? sk.name : sat ? 'Vue satellite' : theme === 'light' ? 'Plan clair' : 'Plan sombre', '', 900);
}
/* le menu « fond de carte » : satellite, satellite doux, plan clair, atlas ivoirien, plan sombre, lagune de nuit */
const baseKey = () => SKINS[basemap] ? basemap : basemap === 'sat' ? 'sat' : theme === 'light' ? 'clair' : 'sombre';
function paintBaseMenu() { document.querySelectorAll('#baseMenu [data-base]').forEach(b => b.setAttribute('aria-checked', b.dataset.base === baseKey())); }
function chooseBase(k) {
  const sk = SKINS[k];
  if (sk) { if (sk.theme) applyTheme(sk.theme); applyBasemap(k, true); }
  else if (k === 'sat') applyBasemap('sat', true);
  else { applyTheme(k === 'clair' ? 'light' : 'dark'); applyBasemap('plan', true); }
  if (typeof homeLook === 'function') homeLook();
  paintBaseMenu(); toast(sk ? sk.name : k === 'sat' ? 'Vue satellite' : k === 'clair' ? 'Plan clair' : 'Plan sombre', '', 900);
}

function applyTheme(t) {
  theme = t; store.set('aq-theme', t);
  document.body.classList.toggle('light', t === 'light');
  document.querySelector('meta[name="theme-color"]').content = t === 'light' ? '#ebe5d6' : '#0b1d26';
  $('themeBtn').innerHTML = ICON(t === 'light' ? 'moon' : 'sun');
  $('legendList') && renderLegend();
  if (typeof paintBaseMenu === 'function' && $('baseMenu')) paintBaseMenu();
  if (!mapReady) return;
  THEME_PAINT.forEach(([l, p, d, li]) => { try { map.setPaintProperty(l, p, t === 'light' ? li : d); } catch (e) { /* couche absente */ } });
  try { map.setSky(SKY[t]); } catch (e) { /* ancien navigateur */ }
}

// thème clair : la carte naît directement claire (pas de passage par le sombre au chargement)
if (theme === 'light') THEME_PAINT.forEach(([l, p, , li]) => { const L = STYLE.layers.find(x => x.id === l); if (L) (L.paint = L.paint || {})[p] = li; });
const map = new maplibregl.Map({
  container: 'map', style: STYLE, bounds: ALL_BBOX, fitBoundsOptions: { padding: 40 },
  pitch: 0, bearing: 0, maxPitch: 75, antialias: !matchMedia('(pointer: coarse)').matches, attributionControl: { compact: true },
  pixelRatio: Math.min(devicePixelRatio || 1, 1.5), fadeDuration: 0                  // fluidité : moins de pixels à dessiner sur les écrans très fins
});
/* marges réelles autour de la carte visible : barres du haut et du bas, panneaux ouverts (Vie quotidienne, transports, fiche…) ; la ville ou la commune n'est jamais cachée */
function fitPad() {
  const W = innerWidth, H = innerHeight, vis = e => e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0;
  const side = W > 900 ? 40 : 12; let top = 20, bottom = 20, left = side, right = side;
  ['.hud', '.hq-top', '.prompt', '.hq-play', '.choices', '#hqLeft', '.ville-panel', '.sotra-panel', '.dl-panel', '.card'].forEach(s => {
    const e = document.querySelector(s); if (!vis(e)) return; const r = e.getBoundingClientRect();
    if (r.width > W * .6) { if (r.top + r.height / 2 < H / 2) top = Math.max(top, r.bottom + 12); else bottom = Math.max(bottom, H - r.top + 12); }   // barre en travers
    else if (r.left > W * .4) right = Math.max(right, W - r.left + 12); else left = Math.max(left, r.right + 12);                                  // panneau sur le côté
  });
  if (H - top - bottom < 160) { const k = (H - 160) / (top + bottom); top *= k; bottom *= k; }      // on garde au moins 160 px de carte
  if (W - left - right < 200) { const k = (W - 200) / (left + right); left *= k; right *= k; }
  return { top, bottom, left, right };
}
const overview = (duration = 1600) => map.fitBounds(ALL_BBOX, { padding: fitPad(), pitch: 0, bearing: 0, duration });
const flyCommune = (c, opt = {}) => map.fitBounds(c.bbox, { padding: fitPad(),
  pitch: 58, bearing: (Math.random() - .5) * 60, maxZoom: 15.2, duration: 2200, ...opt });

/* après chaque déplacement de la carte, on repère les routes visibles (avec un petit délai) */
let roadTimer = null;
const scheduleRoads = () => { clearTimeout(roadTimer); roadTimer = setTimeout(collectRoads, 350); };
map.on('moveend', scheduleRoads);
/* rotation automatique de l'accueil : elle s'arrête dès qu'on touche la carte */
let dragging = false;
map.on('movestart', e => { if (e.originalEvent) { dragging = true; carCanvas.style.visibility = 'hidden'; } });
map.on('moveend', () => { if (dragging) { dragging = false; carCanvas.style.visibility = ''; } });
let userTouched = false;            // vrai dès que la personne a bougé la carte elle-même : on ne la recadre plus à sa place
['dragstart', 'rotatestart', 'pitchstart', 'zoomstart', 'touchstart', 'wheel'].forEach(ev => map.on(ev, e => { if (e.originalEvent) { G.spin = false; userTouched = true; } }));
map.on('idle', () => { if (traffic && !cars.length) scheduleRoads(); });
let tileErr = 0;
map.on('error', e => { if (e && e.sourceId === OMT && ++tileErr > 3) $('offline').hidden = false; });

/* =====================================================================
   LÉGENDE DES BÂTIMENTS (on peut allumer / éteindre chaque type)
   ===================================================================== */
const btOn = new Set(BTYPES.map((_, i) => i));
let otherOn = true;
function renderLegend() {
  const other = theme === 'light' ? '#cbc1ad' : '#3f5f69';
  $('legendList').innerHTML = BTYPES.map((b, i) => `<li><button data-i="${i}" class="${btOn.has(i) ? '' : 'off'}">
      <i style="background:${theme === 'light' && i === 6 ? '#2f3e46' : b.color}"></i>${b.label}</button></li>`).join('')
    + `<li><button data-i="other" class="${otherOn ? '' : 'off'}"><i style="background:${other}"></i>Autres bâtiments (type inconnu)</button></li>`;
}
function applyLegend() {
  if (!map.getLayer('bt')) return;
  map.setFilter('bt', ['in', ['get', 'c'], ['literal', [...btOn]]]);
  vis(['bld'], otherOn && $('tool3d').getAttribute('aria-pressed') === 'true');
  if (basemap === 'sat') vis(['bld', 'bld-hi', 'bt'], false);
}
function showLegend(on) { $('legend').hidden = !on; $('legendBtn').setAttribute('aria-pressed', on); }

/* =====================================================================
   L'AVION (mode survol)
   ===================================================================== */
const AIRPORT = CITY.airport;
const PLANE_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 2c2.6 0 4.2 3.2 4.2 7.4V25l22.8 12.6v6.2L36.2 37v13.4l7.6 5.6v5L32 58l-11.8 3v-5l7.6-5.6V37L5 43.8v-6.2L27.8 25V9.4C27.8 5.2 29.4 2 32 2z"/></svg>`;
let plane = null, planePos = AIRPORT.slice(), flight = null, trail = [];
function getPlane() {
  if (!plane) {
    const el = document.createElement('div'); el.className = 'plane'; el.innerHTML = PLANE_SVG;
    plane = new maplibregl.Marker({ element: el, rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat(planePos).addTo(map);
  }
  plane.getElement().classList.remove('gone');
  return plane;
}
function setTrail(pts) { const s = map.getSource('trail'); if (s) s.setData(pts.length > 1 ? { type: 'Feature', geometry: { type: 'LineString', coordinates: pts } } : EMPTY); }
function stopFlight(hide) {
  if (flight) cancelAnimationFrame(flight.raf); flight = null;
  if (hide && plane) plane.getElement().classList.add('gone');
  if (hide) { trail = []; setTrail(trail); }
}
/** L'avion vole de sa position jusqu'à « to », la caméra le suit ; puis il tourne au-dessus du quartier */
function flyPlane(to, done) {
  stopFlight(false);
  const from = planePos.slice(), d = km(from, to), dur = Math.min(7000, Math.max(3200, 2400 + d * 260));
  const hd = heading(from, to), p = getPlane(), z0 = Math.min(map.getZoom(), 13.5), t0 = performance.now();
  p.setRotation(hd); trail = [from]; SFX.jet();
  const step = now => {
    const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    planePos = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
    p.setLngLat(planePos); trail.push(planePos); if (trail.length > 70) trail.shift(); setTrail(trail);
    map.jumpTo({ center: planePos, zoom: z0 + (15.3 - z0) * e - 1.6 * Math.sin(Math.PI * t), pitch: 50 + 14 * e, bearing: hd });
    if (t < 1) flight.raf = requestAnimationFrame(step); else { orbit(to, hd); done && done(); }
  };
  flight = { raf: requestAnimationFrame(step) };
}
/** Tour au-dessus du point (rayon ~400 m) */
function orbit(center, startHd) {
  const R = .0036, t0 = performance.now(), a0 = (startHd - 90) * RAD;
  const step = now => {
    const a = a0 + (now - t0) / 1000 * .32;
    planePos = [center[0] + R * Math.sin(a) / Math.cos(center[1] * RAD), center[1] + R * Math.cos(a)];
    plane.setLngLat(planePos); plane.setRotation(a / RAD + 90);
    trail.push(planePos); if (trail.length > 90) trail.shift(); setTrail(trail);
    flight.raf = requestAnimationFrame(step);
  };
  flight = { raf: requestAnimationFrame(step) };
}

/* =====================================================================
   ÉTAT DU JEU
   ===================================================================== */
const ROUNDS = { find: Math.min(10, COMS.length), sky: 8, mission: 6 };
const TIME = { find: 12, sky: 20 };                   // secondes par manche (pas de chrono en mission)
const MAXPT = { find: 200, sky: 200, mission: 300 };  // points « parfaits » par manche
const NAMES = { race: 'Grand Prix', find: `Trouve ${Z.la} ${CITY.zone}`, sky: 'Survol', mission: 'Missions', explore: 'Explorer' };
const G = { mode: null, list: [], k: 0, score: 0, streak: 0, res: [], locked: true, hintUsed: false, t0: 0, timer: null, spin: false,
  tries: 3, pistes: 1, guesses: [] };
let marked = [];

function setState(id, st) { map.setFeatureState({ source: 'communes', id }, st); marked.push(id); }
function clearStates() { marked.forEach(id => map.setFeatureState({ source: 'communes', id }, { good: false, bad: false })); marked = []; highlight(null); }
function highlight(c) {
  try { map.setFilter('bld-hi', c ? ['all', ['!', ['has', 'hide_3d']], ['within', c.f]] : ['==', ['get', 'render_height'], -1]); } catch (e) { /* filtre non pris en charge */ }
}
const vis = (layers, on) => layers.forEach(l => map.getLayer(l) && map.setLayoutProperty(l, 'visibility', on ? 'visible' : 'none'));
const COM_LAYERS = ['com-glow', 'com-line', 'com-fill', 'com-pulse'];

function toast(msg, kind = '', ms = 1100) {
  const t = $('toast'); t.textContent = msg; t.className = `toast show ${kind}`;
  clearTimeout(toast.h); toast.h = setTimeout(() => t.className = 'toast', ms);
}
function hud() {
  const game = G.mode && G.mode !== 'explore';
  $('modeChip').textContent = G.mode ? NAMES[G.mode] : '';
  $('roundChip').textContent = game ? `${G.mode === 'mission' ? 'Mission' : 'Manche'} ${Math.min(G.k + 1, G.list.length)}/${G.list.length}` : '';
  $('scoreChip').textContent = game ? `${G.score} pt` : '';
  $('streakChip').textContent = G.streak >= 2 ? `Série ×${G.streak}` : '';
}
function replay(el) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
function showCard({ tag, tagKind = '', name, text, stats, next }) {
  $('cardTag').textContent = tag; $('cardTag').className = 'tag ' + tagKind;
  $('cardName').textContent = name; $('cardText').textContent = text; $('cardStats').innerHTML = stats;
  $('nextBtn').hidden = !next;
  $('nextBtn').textContent = G.k + 1 >= G.list.length ? 'Voir mon score' : 'Suivant';
  $('card').hidden = false; replay($('card'));
}
const communeStats = c => `<dt>Superficie</dt><dd>${c.area.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km²</dd>
  <dt>Taille</dt><dd>${c.rank === 1 ? 'la plus grande' : c.rank === COMS.length ? 'la plus petite' : c.rank + 'e sur ' + COMS.length}</dd>
  <dt>Coordonnées</dt><dd>${Math.abs(c.label[1]).toFixed(3)}° N · ${Math.abs(c.label[0]).toFixed(3)}° O</dd>`;
const communeCard = (c, tag, tagKind, next) => showCard({ tag: tag || factOf(c).tag, tagKind, name: c.name, text: factOf(c).text, stats: communeStats(c), next });

/* ---------- Menu ---------- */
function showMenu() {
  stopTimer(); stopFlight(true); G.mode = null; G.locked = true; clearStates(); setRuler(false); clearMission();
  ['prompt', 'choices', 'card', 'tools', 'end'].forEach(id => $(id).hidden = true);
  $('menu').hidden = false; showLegend(false);
  ['find', 'mission'].forEach(m => { const b = +store.get('aq-best-' + CITY.best + m) || 0; $('best-' + m).textContent = b ? `Record : ${b} pt` : 'Pas encore de record'; });
  vis(['com-label', ...COM_LAYERS], true);
  hud(); if (!userTouched) { overview(2000); }
  if (typeof homeOn === 'function') homeOn();           // page d'accueil « centre de contrôle » (js/abidjan-live.js)
}
function spin(t = 0) {
  if (G.spin && !map.isMoving() && !document.hidden) map.setBearing(map.getBearing() + .04);
  if (cars.length && !document.hidden && !dragging) {
    const dt = Math.min(.1, (t - (spin.flow || t)) / 1000); spin.flow = t;
    // vitesse ramenée à l'échelle de l'écran : on voit bouger les voitures à tous les zooms
    stepCars(dt * Math.pow(2, 15 - map.getZoom())); drawCars();
  }
  requestAnimationFrame(spin);
}

/* ---------- Lancer un mode ---------- */
function start(mode) {
  if (!mapReady) {                                      // carte pas encore chargée : on attend, puis on lance le mode
    if (!start.wait) { start.wait = true; toast("Chargement de la carte…", "", 2000); map.once("load", () => setTimeout(() => { start.wait = false; start(mode); }, 60)); }
    return;
  }
  SFX.click(); $('menu').hidden = true; $('end').hidden = true; G.spin = false;
  if (typeof homeOff === 'function') homeOff();
  userTouched = false;                         // chaque partie recadre la carte
  Object.assign(G, { mode, k: 0, score: 0, streak: 0, res: [], locked: true });
  clearStates(); clearMission(); stopFlight(true); $('card').hidden = true;
  if (mode === 'explore') {
    $('tools').hidden = false; vis(['com-label', ...COM_LAYERS], true); showLegend(innerWidth > 760);
    hud(); overview(); toast(`Touche ${Z.une} ${CITY.zone} ou un bâtiment !`, '', 1600); G.locked = false; return;
  }
  if (mode === 'mission') { G.list = shuffle(CITY.missions).slice(0, ROUNDS.mission); hud(); missionRound(); return; }
  if (mode === 'sky') { planePos = AIRPORT.slice(); toast(`Décollage · ${CITY.airportName}`, '', 1500); }
  G.list = shuffle(COMS).slice(0, ROUNDS[mode]);
  hud(); round();
}

function promptReset(kick, name, timed) {
  $('promptKick').textContent = kick; $('promptName').textContent = name;
  $('promptHint').textContent = ''; $('hintBtn').disabled = false;
  $('hintBtn').hidden = !timed; $('timeFill').parentNode.hidden = !timed;
  $('pistes').hidden = timed; $('missionRow').hidden = timed;
  $('prompt').hidden = false; replay($('prompt'));
  $('timeFill').style.width = '100%';
}

function round() {
  const c = G.list[G.k]; G.hintUsed = false; G.locked = true;
  clearStates(); $('card').hidden = true; $('choices').hidden = true;
  promptReset(G.mode === 'find' ? `Trouve ${Z.la} ${CITY.zone}` : `Dans ${Z.quel} ${CITY.zone} es-tu ?`, G.mode === 'find' ? c.name : '???', true);
  hud();
  if (G.mode === 'find') {
    vis(['com-label'], false); vis(COM_LAYERS, true);
    overview(1200);
    map.once('moveend', () => { G.locked = false; startTimer(); });
  } else {
    vis(['com-label', ...COM_LAYERS], false);
    const p = randomInside(c.f);
    flyPlane(p, () => {
      if (G.list[G.k] !== c || G.mode !== 'sky') return;
      map.easeTo({ bearing: map.getBearing() + 120, duration: TIME.sky * 1000, easing: t => t });
      const near = COMS.filter(x => x !== c).sort((a, b) => km(a.label, c.label) - km(b.label, c.label)).slice(0, 2);
      const opts = [c, ...near, ...shuffle(COMS.filter(x => x !== c && !near.includes(x))).slice(0, 1)];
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

function shake() { document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); }

/* ---------- Réponse (communes) ---------- */
function answer(id) {
  if (G.locked) return; G.locked = true; stopTimer(); map.stop();
  if (G.mode === 'sky') stopFlight(true);
  const c = G.list[G.k], ok = id === c.id;
  const T = TIME[G.mode] * 1000, left = Math.max(0, T - (performance.now() - G.t0));
  if (ok) {
    G.streak++;
    let pts = Math.round(100 + 100 * left / T) - (G.hintUsed ? 30 : 0);
    if (G.streak >= 3) pts += 25 * (G.streak - 2);
    G.score += pts; SFX.ok(); toast(`+${pts}${G.streak >= 3 ? ' · série' : ''}`, 'ok');
  } else {
    G.streak = 0; SFX.ko(); toast(id == null ? '⏱ Temps écoulé !' : 'Raté !', 'ko'); shake();
    if (id != null) setState(id, { bad: true });
  }
  G.res.push({ name: c.name, ok });
  setState(c.id, { good: true }); highlight(c);
  vis(COM_LAYERS, true);
  if (G.mode === 'sky') document.querySelectorAll('#choices button').forEach(b => {
    b.disabled = true; if (+b.dataset.id === c.id) b.classList.add('good'); else if (+b.dataset.id === id) b.classList.add('bad'); });
  $('promptName').textContent = c.name;
  hud();
  setTimeout(() => { flyCommune(c); communeCard(c, ok ? 'Bien joué' : 'C\'était ici', ok ? 'ok' : 'ko', true); }, 500);
  if (G.mode === 'sky') setTimeout(() => { if (G.locked) $('choices').hidden = true; }, 1600);
}

/* =====================================================================
   MODE MISSIONS : trouver un lieu célèbre grâce aux pistes
   ===================================================================== */
function clearMission() { G.guesses = []; const s = map.getSource && map.getSource('mission'); if (s) s.setData(EMPTY); }
function drawMission(target) {
  const feats = G.guesses.map((g, i) => ({ type: 'Feature', properties: { k: 'guess', label: `${i + 1}` }, geometry: { type: 'Point', coordinates: g } }));
  if (target) {
    const m = G.list[G.k];
    feats.push({ type: 'Feature', properties: { k: 'target', r: m.r, label: m.name }, geometry: { type: 'Point', coordinates: m.at } });
    if (G.guesses.length) feats.push({ type: 'Feature', properties: { k: 'line' }, geometry: { type: 'LineString', coordinates: [G.guesses[G.guesses.length - 1], m.at] } });
  }
  map.getSource('mission').setData({ type: 'FeatureCollection', features: feats });
}
function paintPistes() {
  const m = G.list[G.k];
  $('pistes').innerHTML = m.pistes.slice(0, G.pistes).map((p, i) => `<li><b>Piste ${i + 1}</b> ${p}</li>`).join('');
  $('pisteBtn').disabled = G.pistes >= m.pistes.length || G.locked;
  $('tries').innerHTML = `Essais ${'<i class="on"></i>'.repeat(G.tries)}${'<i></i>'.repeat(3 - G.tries)}`;
}
function missionRound() {
  const m = G.list[G.k]; Object.assign(G, { tries: 3, pistes: 1, locked: false });
  clearMission(); clearStates(); $('card').hidden = true;
  vis(['com-label', 'com-glow', 'com-line', 'com-fill'], true); vis(['com-pulse'], false);
  promptReset(`Mission ${G.k + 1} · ${m.type}`, 'Trouve-moi !', false);
  paintPistes(); hud(); overview(1400); map.getCanvas().style.cursor = 'crosshair';
  toast('Touche la carte à l\'endroit du lieu', '', 1600);
}
function missionGuess(p) {
  if (G.locked) return;
  const m = G.list[G.k], d = km(p, m.at);
  G.guesses.push(p);
  if (d <= m.r) { missionEnd(true, d); return; }
  G.tries--; drawMission(false);
  const hot = d < .8 ? '<span class="heat h3">Brûlant</span>' : d < 2 ? '<span class="heat h2">Chaud</span>' : d < 4.5 ? '<span class="heat h1">Tiède</span>' : '<span class="heat h0">Froid</span>';
  const di = dirIndex(heading(p, m.at));
  SFX.ko(); shake();
  if (G.tries <= 0) { missionEnd(false, d); return; }
  $('promptHint').innerHTML = `${hot} à ${fmtKm(d)} · va vers ${DIRS[di]} ${ARROWS[di]}`;
  paintPistes();
}
function missionEnd(ok, d) {
  G.locked = true;
  const m = G.list[G.k], tryNo = 3 - G.tries + (ok ? 1 : 0);
  let pts = 0;
  if (ok) { pts = Math.max(50, [300, 200, 100][tryNo - 1] - 40 * (G.pistes - 1)); G.score += pts; G.streak++; SFX.ok(); toast(`Trouvé · +${pts}`, 'ok', 1400); }
  else { G.streak = 0; toast('Mission ratée…', 'ko'); }
  G.res.push({ name: m.name, ok });
  drawMission(true); paintPistes(); hud();
  $('promptName').textContent = m.name; $('promptHint').textContent = '';
  const c = communeAt(m.at);
  setTimeout(() => {
    map.flyTo({ center: m.at, zoom: m.r > 1 ? 13.2 : 15.6, pitch: 60, bearing: (Math.random() - .5) * 80, duration: 2400 });
    showCard({ tag: ok ? `Mission réussie en ${tryNo} essai${tryNo > 1 ? 's' : ''}` : 'C\'était ici', tagKind: ok ? 'ok' : 'ko',
      name: m.name, text: m.pistes.join(' '),
      stats: `<dt>Type</dt><dd>${m.type}</dd><dt>${Z.cap}</dt><dd>${c ? c.name : CITY.name}</dd>
        <dt>Ton essai</dt><dd>${ok ? 'dans la zone' : 'à ' + fmtKm(d)}</dd><dt>Pistes</dt><dd>${G.pistes} sur ${m.pistes.length}</dd>`, next: true });
  }, 600);
}

function next() {
  if (G.mode === 'explore') { $('card').hidden = true; return; }
  SFX.click(); G.k++;
  if (G.k >= G.list.length) end(); else if (G.mode === 'mission') missionRound(); else round();
}

/* ---------- Fin ---------- */
function end() {
  stopTimer(); stopFlight(true); clearStates(); clearMission(); ['prompt', 'choices', 'card'].forEach(id => $(id).hidden = true);
  const max = G.list.length * MAXPT[G.mode], r = G.score / max, good = G.res.filter(x => x.ok).length;
  const stars = r >= .75 ? 3 : r >= .5 ? 2 : good ? 1 : 0;
  const titles = CITY.titles;
  const key = 'aq-best-' + CITY.best + G.mode, best = +store.get(key) || 0, record = G.score > best;
  if (record) store.set(key, G.score);
  $('endKick').textContent = record ? 'Nouveau record' : 'Partie terminée';
  $('endStars').innerHTML = [0, 1, 2].map(i => `<span class="${i < stars ? 'on' : 'off'}">${ICON('star')}</span>`).join('');
  $('endTitle').textContent = titles[stars];
  $('endScore').textContent = `${G.score} points · ${good}/${G.list.length} ${G.mode === 'mission' ? 'missions réussies' : `${CITY.zones} trouvé${Z.e}s`}${best && !record ? ` · record ${best}` : ''}`;
  $('endRecap').innerHTML = G.res.map(x => `<li class="${x.ok ? 'ok' : 'ko'}">${x.ok ? '✓' : '✗'} ${x.name}</li>`).join('');
  $('end').hidden = false; SFX.win();
  vis(['com-label', ...COM_LAYERS], true); overview(2200);
}

/* =====================================================================
   OUTIL « MESURER » (mode Explorer)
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
    $('rulerOut').textContent = `${d.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} km · ${rulerPts.length} points`;
  }
}

/* ---------- Bulle d'identification d'un bâtiment (mode Explorer) ---------- */
let popup = null;
function identify(f, lngLat) {
  const b = BTYPES[f.properties.c], h = f.properties.h || 5;
  popup && popup.remove();
  popup = new maplibregl.Popup({ className: 'aq-pop', closeButton: true, maxWidth: '260px', offset: 10 })
    .setLngLat(lngLat)
    .setHTML(`<span class="pop-type"><i style="background:${b.color}"></i>${b.label}</span>
      <b>${f.properties.n ? f.properties.n.replace(/[<>&]/g, '') : 'Bâtiment sans nom'}</b>
      <small>Hauteur estimée : ${h} m${h <= 5 ? ' (valeur par défaut)' : ''}</small>`)
    .addTo(map);
}

/* =====================================================================
   ÉVÉNEMENTS
   ===================================================================== */
map.on('load', () => {
  map.getContainer().appendChild(carCanvas);
  /* ville aux nombreuses zones (Daloa) : étiquettes plus petites, sans chevauchement */
  if (COMS.length > 12) { document.body.classList.add('dense'); map.setLayoutProperty('com-label', 'text-allow-overlap', false); map.setLayoutProperty('com-label', 'text-size', ['interpolate', ['linear'], ['zoom'], 11, 9, 15, 15]); map.setLayoutProperty('com-label', 'text-letter-spacing', .12); }
  mapReady = true; applyTheme(theme); renderLegend(); applyBasemap(basemap, true);
  /* noms des communes / quartiers : cachés sur la vue d'ensemble (trop serrés), ils apparaissent dès qu'on zoome */
  const labelZoom = () => {
    const cam = map.cameraForBounds(ALL_BBOX, { padding: fitPad() }); if (!cam || !isFinite(cam.zoom)) return;
    const z = cam.zoom + (COMS.length > 12 ? .55 : .35);
    map.setPaintProperty('com-label', 'text-opacity', ['interpolate', ['linear'], ['zoom'], z, 0, z + .5, 1]);
    LZ = z + .25; farCheck();
  };
  let LZ = 99; const farCheck = () => document.body.classList.toggle('far', map.getZoom() < LZ); map.on('zoom', farCheck);
  labelZoom(); let lzT; addEventListener('resize', () => { clearTimeout(lzT); lzT = setTimeout(labelZoom, 300); });
  let hov = null;
  map.on('mousemove', 'com-fill', e => {
    if (G.mode === 'sky' || G.mode === 'mission' || ruler) return;
    const id = e.features[0].id; if (hov === id) return;
    if (hov != null) map.setFeatureState({ source: 'communes', id: hov }, { hover: false });
    hov = id; map.setFeatureState({ source: 'communes', id }, { hover: true });
    map.getCanvas().style.cursor = 'pointer';
  });
  map.on('mouseleave', 'com-fill', () => {
    if (hov != null) map.setFeatureState({ source: 'communes', id: hov }, { hover: false });
    hov = null; if (!ruler) map.getCanvas().style.cursor = G.mode === 'mission' ? 'crosshair' : '';
  });
  map.on('click', e => {
    if (G.mode === 'explore' && ruler) { rulerPts.push([e.lngLat.lng, e.lngLat.lat]); SFX.click(); drawRuler(); return; }
    if (G.mode === 'mission') { missionGuess([e.lngLat.lng, e.lngLat.lat]); return; }
    if (G.mode === 'explore') {
      const b = map.queryRenderedFeatures(e.point, { layers: ['bt'] })[0];
      if (b) { SFX.click(); identify(b, e.lngLat); return; }
    }
    const f = map.queryRenderedFeatures(e.point, { layers: ['com-fill'] })[0];
    if (!f) return;
    if (G.mode === 'find') answer(f.id);
    else if (G.mode === 'explore') {
      const c = byId(f.id); clearStates(); setState(c.id, { good: true }); highlight(c);
      SFX.click(); flyCommune(c); communeCard(c, null, '', false);
    }
  });
  map.on('mouseenter', 'bt', () => { if (G.mode === 'explore' && !ruler) map.getCanvas().style.cursor = 'help'; });
  map.on('mouseleave', 'bt', () => { if (G.mode === 'explore' && !ruler) map.getCanvas().style.cursor = ''; });
  showMenu(); spin();
});

document.querySelectorAll('.mode').forEach(b => b.onclick = () => start(b.dataset.mode));
$('choices').onclick = e => { const b = e.target.closest('button[data-id]'); if (b) answer(+b.dataset.id); };
$('nextBtn').onclick = next;
$('cardClose').onclick = () => { if (G.mode === 'explore' || G.mode == null) { $('card').hidden = true; clearStates(); } else next(); };
$('hintBtn').onclick = () => {
  if (G.locked || G.hintUsed) return; G.hintUsed = true; $('hintBtn').disabled = true;
  $('promptHint').textContent = factOf(G.list[G.k]).hint; SFX.click();
};
$('pisteBtn').onclick = () => {
  if (G.locked || G.mode !== 'mission' || G.pistes >= G.list[G.k].pistes.length) return;
  G.pistes++; SFX.click(); paintPistes();
};
$('againBtn').onclick = () => start(G.mode);
$('menuBtn').onclick = () => { userTouched = false; showMenu(); };
$('homeBtn').onclick = () => { userTouched = false; showMenu(); };
$('muteBtn').onclick = () => { muted = !muted; $('muteBtn').innerHTML = ICON(muted ? 'mute' : 'sound'); $('muteBtn').setAttribute('aria-pressed', muted); };
$('satBtn').onclick = e => { e.stopPropagation(); SFX.click(); const open = $('baseMenu').hidden; $('baseMenu').hidden = !open; $('satBtn').setAttribute('aria-expanded', open); paintBaseMenu(); };
$('baseMenu').onclick = e => { const b = e.target.closest('[data-base]'); if (!b) return; SFX.click(); chooseBase(b.dataset.base); $('baseMenu').hidden = true; $('satBtn').setAttribute('aria-expanded', false); };
document.addEventListener('click', e => { if (!$('baseMenu').hidden && !e.target.closest('#baseMenu, #satBtn')) { $('baseMenu').hidden = true; $('satBtn').setAttribute('aria-expanded', false); } });
$('trafficBtn').onclick = () => { SFX.click(); traffic = !traffic; $('trafficBtn').setAttribute('aria-pressed', traffic); collectRoads(); drawCars(); };
$('themeBtn').onclick = () => { SFX.click(); const t = theme === 'light' ? 'dark' : 'light', sk = SKINS[basemap];
  if (sk && sk.theme) chooseBase(t === 'light' ? 'clair' : 'sombre');                // atlas ou lagune de nuit : on revient au plan du thème choisi
  else { applyTheme(t); if (sk) applyBasemap(basemap, true); } };
$('legendBtn').onclick = () => showLegend($('legend').hidden);
$('legendList').onclick = e => {
  const b = e.target.closest('button[data-i]'); if (!b) return; SFX.click();
  if (b.dataset.i === 'other') otherOn = !otherOn; else { const i = +b.dataset.i; btOn.has(i) ? btOn.delete(i) : btOn.add(i); }
  renderLegend(); applyLegend();
};
$('toolRuler').onclick = () => setRuler(!ruler);
$('tool3d').onclick = () => { const on = $('tool3d').getAttribute('aria-pressed') !== 'true'; $('tool3d').setAttribute('aria-pressed', on); vis(['bld-hi', 'bt'], on); applyLegend(); };
$('toolNames').onclick = () => { const on = $('toolNames').getAttribute('aria-pressed') !== 'true'; $('toolNames').setAttribute('aria-pressed', on); vis(['com-label'], on); };
$('toolHome').onclick = () => { $('card').hidden = true; popup && popup.remove(); clearStates(); overview(); };
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && !$('card').hidden && !$('nextBtn').hidden) { e.preventDefault(); next(); }
  if (e.key === 'Escape') showMenu();
});
applyTheme(theme);
paintBaseMenu();

/* téléphone : un appui long sur la carte ou dans le jeu n'ouvre pas le menu « copier / enregistrer » */
document.addEventListener('contextmenu', e => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
