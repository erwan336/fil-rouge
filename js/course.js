/* =====================================================================
   COURSE · « Grand Prix du Plateau » (Abidjan seulement)
   Une course de karts sur un circuit tracé dans les vraies rues du Plateau :
   écran de départ, choix du pilote, décompte, caméra derrière le kart,
   tours, position, chrono, mini-carte, drift, turbo, adversaires.
   Rien n'est installé : la carte 3D du jeu sert de décor.
   ===================================================================== */
(() => {
if (typeof CITY === 'undefined' || CITY.id !== 'abidjan') {          // la course n'existe qu'à Abidjan
  const b = document.querySelector('.mode[data-mode=race]'); if (b) b.remove();
  return;
}

/* ---------- le circuit : points relevés sur les rues (OpenStreetMap) ---------- */
const RAW = [[-4.019505,5.3171],[-4.019596,5.319829],[-4.019601,5.323082],[-4.019709,5.325048],[-4.01987,5.325272],[-4.021683,5.325277],
  [-4.02274,5.325288],[-4.023341,5.325858],[-4.023861,5.326372],[-4.023913,5.3255],[-4.023893,5.3243],[-4.0237,5.324182],[-4.021731,5.324177],
  [-4.021769,5.322025],[-4.021785,5.31984],[-4.021168,5.318547],[-4.020701,5.31733]];
const LON0 = RAW[0][0], LAT0 = RAW[0][1], MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MY = 110574;
const toXY = ([lo, la]) => [(lo - LON0) * MX, (la - LAT0) * MY];
const toLL = ([x, y]) => [LON0 + x / MX, LAT0 + y / MY];

/* virages arrondis (lissage de Chaikin), puis un point tous les 2 m */
function chaikin(pts, n) {
  for (let k = 0; k < n; k++) {
    const o = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length];
      o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
    pts = o;
  }
  return pts;
}
const SM = chaikin(RAW.map(toXY), 4);
const STEP = 2, P = [];
{ let carry = 0;
  for (let i = 0; i < SM.length; i++) {
    const a = SM[i], b = SM[(i + 1) % SM.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let t = carry; while (t < d) { P.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d]); t += STEP; }
    carry = t - d;
  } }
const N = P.length, L = N * STEP;
const TAN = P.map((p, i) => { const q = P[(i + 1) % N], r = P[(i - 1 + N) % N]; const dx = q[0] - r[0], dy = q[1] - r[1], m = Math.hypot(dx, dy); return [dx / m, dy / m]; });
const HALF = 7;                                          // demi-largeur de la piste (m)
const at = s => P[((Math.round(s / STEP) % N) + N) % N];
const tanAt = s => TAN[((Math.round(s / STEP) % N) + N) % N];
const headOf = t => Math.atan2(t[0], t[1]);              // 0 = nord, sens horaire
/* angle du virage dans les 40 m qui suivent (pour que les adversaires freinent) */
const CURVE = P.map((_, i) => { const a = headOf(TAN[i]), b = headOf(TAN[(i + 20) % N]); let d = Math.abs(b - a); if (d > Math.PI) d = 2 * Math.PI - d; return d; });

/* ---------- les pilotes (personnages originaux) ---------- */
const PILOTS = [
  { n: 'Babi',         d: 'Capitale',   body: '#c8834a', acc: '#13262f', helm: '#efe8d9' },
  { n: 'Gbaka',        d: 'Minibus',    body: '#e0b84f', acc: '#2e7d4f', helm: '#e0b84f' },
  { n: 'Wôrô-wôrô',    d: 'Taxi',       body: '#d4532f', acc: '#f3ede0', helm: '#2b2b2b' },
  { n: 'Zouglou',      d: 'Musicien',   body: '#7a6f9b', acc: '#e0b84f', helm: '#f3ede0' },
  { n: 'Alloco',       d: 'Gourmand',   body: '#e08a2e', acc: '#7a3b12', helm: '#ffd38a' },
  { n: 'Garba',        d: 'Costaud',    body: '#8d8a80', acc: '#c0573e', helm: '#3b3b3b' },
  { n: 'Attiéké',      d: 'Malin',      body: '#efe8d9', acc: '#3f8fb5', helm: '#3f8fb5' },
  { n: 'Kédjénou',     d: 'Patient',    body: '#8a4b2a', acc: '#e0b84f', helm: '#c8834a' },
  { n: 'Lagune',       d: 'Navigatrice', body: '#1d6f8f', acc: '#9fe0f0', helm: '#efe8d9' },
  { n: 'Banco',        d: 'Forestier',  body: '#2f6b45', acc: '#a9d18e', helm: '#2f6b45' },
  { n: 'Éléphant',     d: 'Champion',   body: '#e86a12', acc: '#ffffff', helm: '#1f8a4c' },
  { n: 'Plateau',      d: 'Banquier',   body: '#2f3e46', acc: '#d6b06e', helm: '#d6b06e' }
];
/* kart vu de derrière (dessin vectoriel original) */
function kartSVG(p, cls = '') {
  return `<svg class="kart ${cls}" viewBox="0 0 120 96" aria-hidden="true">
    <ellipse cx="60" cy="88" rx="52" ry="7" fill="rgba(0,0,0,.35)"/>
    <rect x="6" y="54" width="24" height="34" rx="7" fill="#1b1f22"/><rect x="90" y="54" width="24" height="34" rx="7" fill="#1b1f22"/>
    <rect x="10" y="60" width="16" height="4" rx="2" fill="#3a4046"/><rect x="94" y="60" width="16" height="4" rx="2" fill="#3a4046"/>
    <path d="M24 78 L34 46 Q36 40 42 40 H78 Q84 40 86 46 L96 78 Q96 82 92 82 H28 Q24 82 24 78Z" fill="${p.body}"/>
    <path d="M30 74 H90" stroke="${p.acc}" stroke-width="5" stroke-linecap="round"/>
    <rect x="12" y="30" width="96" height="9" rx="3" fill="${p.acc}"/><rect x="28" y="38" width="5" height="8" fill="${p.acc}"/><rect x="87" y="38" width="5" height="8" fill="${p.acc}"/>
    <circle cx="44" cy="82" r="4" fill="#4a4f55"/><circle cx="76" cy="82" r="4" fill="#4a4f55"/>
    <circle cx="60" cy="26" r="17" fill="${p.helm}"/><path d="M45 24 Q60 16 75 24 L74 30 Q60 26 46 30Z" fill="#14202a" opacity=".85"/>
    <rect x="48.5" y="61" width="23" height="12" rx="1.5" fill="#13262f"/><rect x="50" y="62.5" width="6.7" height="9" fill="#f77f00"/><rect x="56.7" y="62.5" width="6.6" height="9" fill="#fff"/><rect x="63.3" y="62.5" width="6.7" height="9" fill="#009e60"/>
    <path d="M98 39V4" stroke="#aab2b9" stroke-width="1.6" stroke-linecap="round"/><rect x="98.8" y="5" width="6" height="12" fill="#f77f00"/><rect x="104.8" y="5" width="6" height="12" fill="#fff"/><rect x="110.8" y="5" width="6" height="12" fill="#009e60"/>
  </svg>`;
}

/* ---------- réglages ---------- */
const DIFF = { facile: { vmax: 36, k: .8, label: 'Facile' }, normal: { vmax: 41.7, k: .92, label: 'Normal' } };
const R = { laps: 2, diff: 'normal', pilot: 0 };
try { const s = JSON.parse(localStorage.getItem('aq-race-set') || '{}'); Object.assign(R, s); } catch (e) { /* rien */ }
const saveSet = () => { try { localStorage.setItem('aq-race-set', JSON.stringify(R)); } catch (e) { /* rien */ } };
const fmtT = ms => { const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, c = Math.floor(ms % 1000); return `${m}:${String(s).padStart(2, '0')}.${String(c).padStart(3, '0')}`; };
const bestKey = () => `aq-race-${R.laps}-${R.diff}`;
const bestOf = () => { try { return +localStorage.getItem(bestKey()) || 0; } catch (e) { return 0; } };

/* ---------- interface ---------- */
const ui = document.createElement('div'); ui.id = 'race'; ui.hidden = true;
ui.innerHTML = `
  <div class="r-sprites" id="rSprites"></div>
  <div class="r-me" id="rMe"></div>

  <section class="r-card" id="rSetup">
    <p class="kicker">Course · Plateau, Abidjan</p>
    <h2 class="r-big">Abidjan</h2>
    <p class="r-sub">Grand Prix du Plateau</p>
    <p class="r-spec" id="rSpec"></p>
    <div class="r-seg" id="rDiff"><button data-v="facile">Facile</button><button data-v="normal">Normal</button></div>
    <div class="r-seg" id="rLaps"><button data-v="1">1 tour</button><button data-v="2">2 tours</button><button data-v="3">3 tours</button></div>
    <p class="r-best" id="rBest"></p>
    <button class="r-go" id="rNext">Choisir mon pilote</button>
    <button class="r-link" id="rQuit">Retour à l'accueil</button>
  </section>

  <section class="r-modal" id="rPilot" hidden>
    <div class="r-modal-box">
      <h2 class="r-title">Choisis ton pilote</h2>
      <div class="r-pilot-wrap">
        <div class="r-preview"><div id="rPrev"></div><b id="rPrevName"></b><small id="rPrevDesc"></small></div>
        <div class="r-grid" id="rGrid"></div>
      </div>
      <div class="r-keys"><span><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> ou flèches · conduire</span><span><kbd>Espace</kbd> drift</span><span><kbd>E</kbd> turbo</span><span><kbd>Échap</kbd> pause</span></div>
      <div class="r-act"><button class="r-link" id="rBack">Retour</button><button class="r-go" id="rStart">Démarrer la course</button></div>
    </div>
  </section>

  <div class="r-hud" id="rHud" hidden>
    <div class="r-tl"><span class="r-lap"><small>Tour</small><b id="rLap">1/2</b></span><span class="r-pos"><small>Pos</small><b id="rPos">8/8</b></span></div>
    <div class="r-tr"><span><small>Temps</small><b id="rTime">0:00.000</b></span><button class="r-pause" id="rPauseBtn" aria-label="Pause"><i data-ic="pause"></i></button></div>
    <div class="r-item" id="rItem" aria-label="Bonus"></div>
    <svg class="r-mini" id="rMini" viewBox="0 0 120 120" aria-label="Mini-carte du circuit"></svg>
    <div class="r-keys r-keybar"><span><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> conduire</span><span><kbd>Espace</kbd> drift</span><span><kbd>E</kbd> turbo</span><span><kbd>Échap</kbd> pause</span></div>
    <div class="r-speed"><b id="rSpeed">0</b><small>km/h</small></div>
    <div class="r-msg" id="rMsg"></div>
    <div class="r-touch" id="rTouch">
      <div><button data-k="left" aria-label="Gauche">◀</button><button data-k="right" aria-label="Droite">▶</button></div>
      <div><button data-k="item" aria-label="Turbo">T</button><button data-k="drift" aria-label="Drift">D</button><button data-k="down" aria-label="Frein">▼</button><button data-k="up" class="gas" aria-label="Accélérer">▲</button></div>
    </div>
  </div>

  <div class="r-count" id="rCount"></div>

  <section class="r-modal" id="rPaused" hidden>
    <div class="r-modal-box r-small"><h2 class="r-title">Pause</h2>
      <div class="r-act col"><button class="r-go" id="rResume">Reprendre</button><button class="r-link" id="rRestart">Recommencer</button><button class="r-link" id="rExit">Quitter la course</button></div></div>
  </section>

  <section class="r-modal" id="rEnd" hidden>
    <div class="r-modal-box"><p class="kicker" id="rEndKick"></p><h2 class="r-title" id="rEndTitle"></h2>
      <ol class="r-results" id="rResults"></ol>
      <p class="r-best" id="rEndBest"></p>
      <div class="r-act"><button class="r-link" id="rHome">Accueil</button><button class="r-go" id="rAgain">Rejouer</button></div></div>
  </section>`;
document.body.appendChild(ui);
if (typeof ICONS !== 'undefined') ICONS.pause = '<path d="M8.5 5v14M15.5 5v14"/>';
paintIcons(ui);
const q = id => document.getElementById(id);

/* ---------- carte : la piste ---------- */
const LINE = { type: 'Feature', geometry: { type: 'LineString', coordinates: [...P, P[0]].map(toLL) } };
const startPerp = (() => { const t = TAN[0], n = [t[1], -t[0]], c = P[0]; return { type: 'Feature', geometry: { type: 'LineString', coordinates: [[c[0] + n[0] * HALF, c[1] + n[1] * HALF], [c[0] - n[0] * HALF, c[1] - n[1] * HALF]].map(toLL) } }; })();
const W = m => ['interpolate', ['exponential', 2], ['zoom'], 12, m * 4096 / 77934, 22, m * 4194304 / 77934];
function addTrack() {
  if (map.getSource('race-trk')) return;
  map.addSource('race-trk', { type: 'geojson', data: LINE });
  map.addSource('race-start', { type: 'geojson', data: startPerp });
  const before = map.getLayer('bld') ? 'bld' : undefined;
  map.addLayer({ id: 'race-curb', type: 'line', source: 'race-trk', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#b8323a', 'line-width': W(18) } }, before);
  map.addLayer({ id: 'race-curb2', type: 'line', source: 'race-trk', layout: { 'line-join': 'round' }, paint: { 'line-color': '#f3ede0', 'line-width': W(18), 'line-dasharray': [.35, .35] } }, before);
  map.addLayer({ id: 'race-road', type: 'line', source: 'race-trk', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#3a4248', 'line-width': W(14) } }, before);
  map.addLayer({ id: 'race-mid', type: 'line', source: 'race-trk', layout: { 'line-join': 'round' }, paint: { 'line-color': '#f3ede0', 'line-width': W(.35), 'line-dasharray': [10, 12], 'line-opacity': .8 } }, before);
  map.addLayer({ id: 'race-start-b', type: 'line', source: 'race-start', paint: { 'line-color': '#111', 'line-width': W(3) } }, before);
  map.addLayer({ id: 'race-start-w', type: 'line', source: 'race-start', paint: { 'line-color': '#fff', 'line-width': W(3), 'line-dasharray': [.5, .5] } }, before);
}
/* pendant la course, les bâtiments reprennent leur vraie hauteur (sur la carte, elle est exagérée) */
const BH = {};
function realHeights(on) {
  [["bld", ["coalesce", ["get", "render_height"], 5]], ["bld-hi", ["coalesce", ["get", "render_height"], 5]], ["bt", ["coalesce", ["get", "h"], 5]]].forEach(([l, h]) => {
    if (!map.getLayer(l)) return;
    if (on) { if (!(l in BH)) BH[l] = [map.getPaintProperty(l, "fill-extrusion-height"), map.getPaintProperty(l, "fill-extrusion-opacity")]; map.setPaintProperty(l, "fill-extrusion-height", ["*", h, 1.1]); map.setPaintProperty(l, "fill-extrusion-opacity", .62); }
    else if (l in BH) { map.setPaintProperty(l, "fill-extrusion-height", BH[l][0]); map.setPaintProperty(l, "fill-extrusion-opacity", BH[l][1]); delete BH[l]; }
  });
}
function removeTrack() { ['race-start-w', 'race-start-b', 'race-mid', 'race-road', 'race-curb2', 'race-curb'].forEach(l => map.getLayer(l) && map.removeLayer(l)); ['race-start', 'race-trk'].forEach(s => map.getSource(s) && map.removeSource(s)); }

/* mini-carte */
const MB = P.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
const MS = 100 / Math.max(MB[2] - MB[0], MB[3] - MB[1]);
const mm = p => [10 + (p[0] - MB[0]) * MS + (100 - (MB[2] - MB[0]) * MS) / 2, 110 - (p[1] - MB[1]) * MS - (100 - (MB[3] - MB[1]) * MS) / 2];
q('rMini').innerHTML = `<path d="M${P.filter((_, i) => i % 4 === 0).map(p => mm(p).map(v => v.toFixed(1)).join(' ')).join('L')}Z" class="mini-trk"/>
  <path d="M${P.filter((_, i) => i % 4 === 0).map(p => mm(p).map(v => v.toFixed(1)).join(' ')).join('L')}Z" class="mini-in"/>
  <g id="rMiniDots"></g>`;

/* ---------- état de la course ---------- */
const keys = { up: 0, down: 0, left: 0, right: 0, drift: 0, item: 0 };
let S = null, raf = 0, engine = null;
const AI_N = 7;
const BOXES = [.28, .55, .8].flatMap(f => [-4, 0, 4].map(o => ({ s: Math.round(f * L / STEP) * STEP, o, back: 0 })));
let boxEls = [];

function setupSprites() {
  q('rSprites').innerHTML = '';
  S.ai.forEach(a => { a.el = document.createElement('div'); a.el.className = 'r-ai'; a.el.innerHTML = kartSVG(PILOTS[a.p]) + `<span>${PILOTS[a.p].n}</span>`; q('rSprites').appendChild(a.el); });
  boxEls = BOXES.map(() => { const e = document.createElement('div'); e.className = 'r-box'; e.innerHTML = '<i></i>'; q('rSprites').appendChild(e); return e; });
  q('rMe').innerHTML = kartSVG(PILOTS[R.pilot], 'me') + '<i class="spark l"></i><i class="spark r"></i><i class="flame"></i>';
}

function newRace() {
  const D = DIFF[R.diff];
  const others = PILOTS.map((_, i) => i).filter(i => i !== R.pilot).sort(() => Math.random() - .5).slice(0, AI_N);
  // grille de départ : deux colonnes, le joueur en dernier
  const grid = i => ({ dist: -8 - Math.floor(i / 2) * 9, lat: i % 2 ? 3.2 : -3.2 });
  const ai = others.map((p, i) => { const g = grid(i); return { p, dist: g.dist, lat: g.lat, tlat: g.lat, v: 0, skill: .93 + Math.random() * .07, fin: 0 }; });
  const g = grid(AI_N); const s0 = ((g.dist % L) + L) % L, c = at(s0), t = tanAt(s0);
  S = { D, ai, t0: 0, now: 0, started: false, paused: false, over: false,
    me: { x: c[0] + t[1] * g.lat, y: c[1] - t[0] * g.lat, h: headOf(t), v: 0, dist: g.dist, idx: Math.round(s0 / STEP), lat: g.lat,
      drift: 0, dDir: 0, charge: 0, boost: 0, item: null, lapT: [], lapStart: 0, fin: 0, off: 0 },
    cam: headOf(t) };
  BOXES.forEach(b => b.back = 0);
  setupSprites(); paintItem();
}

/* ---------- caméra et dessin ---------- */
function camera() {
  if (use3d) return;
  const me = S.me, H = innerHeight, vk = Math.abs(me.v) / S.D.vmax;
  map.jumpTo({ center: toLL([me.x, me.y]), bearing: S.cam * 180 / Math.PI, pitch: 74, zoom: 19.45 - vk * .5,
    padding: { top: Math.round(H * .52), bottom: 0, left: 0, right: 0 } });
}
let use3d = false;
function hudDraw() {
  const me = S.me;
  // mini-carte
  q('rMiniDots').innerHTML = S.ai.map(a => { const p = mm(at(((a.dist % L) + L) % L)); return `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" class="mini-ai"/>`; }).join('')
    + (() => { const p = mm([me.x, me.y]); return `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" class="mini-me"/>`; })();
  // tableau de bord
  const all = [me, ...S.ai].map(o => o.fin ? 1e9 - o.fin : o.dist), rank = 1 + all.slice(1).filter(d => d > all[0]).length;
  S.rank = rank;
  q('rPos').textContent = `${rank}/${AI_N + 1}`;
  q('rLap').textContent = `${Math.min(R.laps, Math.max(1, Math.floor(me.dist / L) + 1))}/${R.laps}`;
  q('rSpeed').textContent = Math.round(Math.abs(me.v) * 3.6);
  q('rTime').textContent = fmtT(S.started ? (me.fin || S.now) - S.t0 : 0);
}
const aiXY = a => { const s = ((a.dist % L) + L) % L, c = at(s), t = tanAt(s); return { x: c[0] + t[1] * a.lat, y: c[1] - t[0] * a.lat, h: headOf(t), v: a.v }; };
function draw3d() {
  const me = S.me, steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  Race3D.frame({ me: { x: me.x, y: me.y, h: me.h, v: Math.abs(me.v), steer, drift: me.drift ? me.dDir : 0, boost: me.boost }, cam: S.cam, vmax: S.D.vmax,
    ai: S.ai.map(aiXY), boxes: BOXES.map(b => b.back <= 0) });
}
/* emprises des immeubles autour du circuit, lues dans la carte (OpenStreetMap) */
function collectBuildings() {
  const out = [], seen = new Set(), R0 = 600;
  const add = (ring, h) => { const r = ring.map(toXY); if (r.length > 3) r.pop(); if (r.length < 3) return;
    const k = r[0][0].toFixed(0) + ',' + r[0][1].toFixed(0) + ',' + r.length; if (seen.has(k)) return; seen.add(k);
    if (r.some(q => q[0] < MB[0] - R0 || q[0] > MB[2] + R0 || q[1] < MB[1] - R0 || q[1] > MB[3] + R0)) return; out.push({ ring: r, h }); };
  let feats = [];
  try { feats = map.querySourceFeatures('openmaptiles', { sourceLayer: 'building' }); } catch (e) { /* carte pas prête */ }
  feats.forEach(f => { if (f.properties.hide_3d) return; const h = +f.properties.render_height || 6, g = f.geometry;
    (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []).forEach(p => add(p[0], h)); });
  return out;
}
function draw() {
  if (use3d) { draw3d(); hudDraw(); return; }
  const me = S.me, mp = map.project(toLL([me.x, me.y])), H = innerHeight;
  const ahead = map.project(toLL([me.x + Math.sin(S.cam) * 1500, me.y + Math.cos(S.cam) * 1500])), hY = Math.min(ahead.y, mp.y - 40);
  const steer = keys.left ? -1 : keys.right ? 1 : 0;
  const tilt = (me.drift ? me.dDir * 14 : steer * 6) * Math.min(1, Math.abs(me.v) / 10);
  const el = q('rMe'); el.style.transform = `translate(${mp.x}px,${mp.y}px) translate(-50%,-86%) rotate(${tilt}deg)`;
  el.classList.toggle('drift', !!me.drift); el.classList.toggle('c2', me.charge > .7); el.classList.toggle('boost', me.boost > 0);
  el.classList.toggle('off', me.off > 0);
  const place = (e, x, y, extra = '') => {
    const rx = x - me.x, ry = y - me.y, fwd = rx * Math.sin(S.cam) + ry * Math.cos(S.cam);
    if (fwd < 1.5) { e.style.display = 'none'; return; }
    const p = map.project(toLL([x, y])); const k = Math.max(.04, Math.min(1.6, (p.y - hY) / (mp.y - hY)));
    if (p.y < hY || p.x < -200 || p.x > innerWidth + 200) { e.style.display = 'none'; return; }
    e.style.display = ''; e.style.zIndex = Math.round(p.y);  e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-86%) scale(${k.toFixed(3)})${extra}`;
  };
  let near = null, nd = 1e9;
  S.ai.forEach(a => { const s = ((a.dist % L) + L) % L, c = at(s), t = tanAt(s); place(a.el, c[0] + t[1] * a.lat, c[1] - t[0] * a.lat);
    const d = a.dist - me.dist; if (a.el.style.display !== 'none' && d > 0 && d < nd) { nd = d; near = a; } });
  S.ai.forEach(a => a.el.classList.toggle('named', a === near && nd < 90));
  BOXES.forEach((b, i) => { if (b.back > 0) { boxEls[i].style.display = 'none'; return; } const c = at(b.s), t = tanAt(b.s); place(boxEls[i], c[0] + t[1] * b.o, c[1] - t[0] * b.o); });
  hudDraw();
}

/* ---------- physique ---------- */
function nearest(me) {
  let best = me.idx, bd = 1e18;
  for (let k = -45; k <= 45; k++) { const i = ((me.idx + k) % N + N) % N, p = P[i], d = (p[0] - me.x) ** 2 + (p[1] - me.y) ** 2; if (d < bd) { bd = d; best = i; } }
  const prev = me.idx; me.idx = best;
  let ds = (best - prev) * STEP; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L; me.dist += ds;
  const t = TAN[best], p = P[best]; me.lat = (me.x - p[0]) * t[1] - (me.y - p[1]) * t[0];
}
function msg(t, ms = 1200) { const m = q('rMsg'); m.textContent = t; m.classList.add('show'); clearTimeout(msg.h); msg.h = setTimeout(() => m.classList.remove('show'), ms); }
function useItem() {
  const me = S.me; if (!me.item) return;
  me.item = null; me.boost = 1.6; paintItem(); msg('Turbo !', 900); SFX.ok && SFX.ok();
}
function paintItem() { const e = q('rItem'); e.classList.toggle('has', !!(S && S.me.item)); e.innerHTML = S && S.me.item ? '<i data-ic="star"></i><small>E</small>' : ''; paintIcons(e); }

function step(dt) {
  const me = S.me, D = S.D;
  if (!S.started || S.over) { camera(); draw(); return; }
  /* --- joueur --- */
  if (!me.fin) {
    const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const off = false;
    me.off = off ? me.off + dt : 0;
    let vmax = D.vmax * (off ? .45 : 1) * (me.boost > 0 ? 1.28 : 1);
    if (keys.up) me.v += (me.boost > 0 ? 26 : 13) * dt * Math.max(0, 1 - me.v / vmax);
    else if (keys.down) me.v -= (me.v > 0 ? 24 : 7) * dt;
    else me.v -= Math.sign(me.v) * Math.min(Math.abs(me.v), 5 * dt);
    if (me.v > vmax) me.v -= Math.min(me.v - vmax, 20 * dt);
    if (me.v < -7) me.v = -7;
    // drift : virage plus serré, la jauge se remplit ; on la lâche → mini-turbo
    if (keys.drift && steer && me.v > 12) { if (!me.drift) { me.drift = 1; me.dDir = steer; } me.charge += dt; me.v *= 1 - .1 * dt; }
    else if (me.drift) { if (me.charge > .7) { me.boost = Math.max(me.boost, me.charge > 1.6 ? 1.1 : .7); msg(me.charge > 1.6 ? 'Super turbo !' : 'Mini-turbo !', 700); } me.drift = 0; me.charge = 0; }
    const grip = Math.min(1, Math.abs(me.v) / 9) * (1 - .3 * Math.min(1, me.v / D.vmax));
    const turn = me.drift ? (me.dDir * 1.1 + steer * .9) * 1.25 : steer * 1.75;
    me.h += turn * grip * Math.sign(me.v || 1) * dt;
    me.x += Math.sin(me.h) * me.v * dt; me.y += Math.cos(me.h) * me.v * dt;
    me.boost = Math.max(0, me.boost - dt);
    nearest(me);
    { const lim = HALF - 1.1; if (Math.abs(me.lat) > lim) { const t = TAN[me.idx], sg = Math.sign(me.lat), ex = Math.abs(me.lat) - lim;
        me.x -= t[1] * sg * ex; me.y += t[0] * sg * ex; me.lat = sg * lim; me.v *= 1 - Math.min(.9, 1.8 * dt);
        let d = headOf(t) - me.h; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) < 1.6) me.h += d * Math.min(1, 2.5 * dt); me.off = .2; } else me.off = 0; }
    // trop loin de la piste : on remet le kart sur la route
    if (Math.abs(me.lat) > 22) { const p = P[me.idx], t = TAN[me.idx]; me.x = p[0]; me.y = p[1]; me.h = headOf(t); me.v = 6; me.lat = 0; msg('Retour sur la piste'); }
    // bonus
    BOXES.forEach(b => {
      if (b.back > 0) return; const c = at(b.s), t = tanAt(b.s), bx = c[0] + t[1] * b.o, by = c[1] - t[0] * b.o;
      if (Math.hypot(bx - me.x, by - me.y) < 2.6) { b.back = 4; if (!me.item) { me.item = 'turbo'; paintItem(); msg('Bonus : turbo (touche E)', 1200); } }
    });
    if (keys.item) { keys.item = 0; useItem(); }
    // tours
    const lap = Math.floor(me.dist / L);
    if (lap > me.lapT.length && me.dist > 0) {
      me.lapT.push(S.now - (me.lapStart || S.t0)); me.lapStart = S.now;
      if (me.lapT.length >= R.laps) { me.fin = S.now; finish(); }
      else { msg(me.lapT.length === R.laps - 1 ? 'Dernier tour !' : `Tour ${me.lapT.length + 1}`, 1400); SFX.win && beep([660, 880], .12); }
    }
  }
  BOXES.forEach(b => { b.back = Math.max(0, b.back - dt); });
  /* --- adversaires --- */
  S.ai.forEach((a, i) => {
    if (a.fin) { a.v *= 1 - .8 * dt; a.dist += a.v * dt; return; }
    const s = ((a.dist % L) + L) % L, ci = Math.round(s / STEP) % N;
    let vt = D.vmax * D.k * a.skill * (1 - Math.min(.5, CURVE[ci] / (Math.PI / 2) * .6));
    const gap = a.dist - me.dist; if (gap > 140) vt *= .92; if (gap < -160) vt *= 1.07;
    a.v += Math.sign(vt - a.v) * Math.min(Math.abs(vt - a.v), 11 * dt);
    a.dist += a.v * dt;
    if (Math.random() < dt * .3) a.tlat = (Math.random() * 2 - 1) * 4.5;
    a.lat += (a.tlat - a.lat) * Math.min(1, dt * 1.2);
    // bousculade avec le joueur
    const c = at(((a.dist % L) + L) % L), t = tanAt(((a.dist % L) + L) % L), ax = c[0] + t[1] * a.lat, ay = c[1] - t[0] * a.lat;
    const dx = me.x - ax, dy = me.y - ay, d = Math.hypot(dx, dy);
    if (d < 2.1 && d > 0) { const push = (2.1 - d) * .6; me.x += dx / d * push; me.y += dy / d * push; me.v *= .97; a.v *= .985; }
    if (a.dist >= R.laps * L) a.fin = S.now;
  });
  // la caméra suit le kart avec un léger retard (sensation de dérapage)
  let dh = me.h - S.cam; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
  S.cam += dh * Math.min(1, dt * (me.drift ? 3.2 : 6));
  // moteur
  if (engine) { engine.o.frequency.value = 55 + Math.abs(me.v) * 4.2 + (me.boost > 0 ? 40 : 0); }
  camera(); draw();
}
function loop(t) {
  raf = requestAnimationFrame(loop);
  if (!S || S.paused) { S && (S.last = t); return; }
  const dt = Math.min(.05, (t - (S.last || t)) / 1000); S.last = t; S.now = performance.now();
  step(dt);
}

/* ---------- son du moteur ---------- */
function engineOn() {
  if (muted || engine) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
    o.type = 'sawtooth'; o.frequency.value = 55; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = .022;
    o.connect(f).connect(g).connect(AC.destination); o.start(); engine = { o, g };
  } catch (e) { /* pas de son */ }
}
function engineOff() { if (engine) { try { engine.o.stop(); } catch (e) { /* déjà arrêté */ } engine = null; } }

/* ---------- déroulement ---------- */
function show(id) { ['rSetup', 'rPilot', 'rPaused', 'rEnd'].forEach(x => q(x).hidden = x !== id); }
function paintSetup() {
  q('rSpec').textContent = `${(L / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} km · ${R.laps} tour${R.laps > 1 ? 's' : ''} · ${Math.round(DIFF[R.diff].vmax * 3.6)} km/h`;
  q('rDiff').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === R.diff));
  q('rLaps').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === R.laps));
  const b = bestOf(); q('rBest').textContent = b ? `Record : ${fmtT(b)}` : 'Pas encore de record';
}
function paintPilots() {
  q('rGrid').innerHTML = PILOTS.map((p, i) => `<button data-i="${i}" aria-pressed="${i === R.pilot}"><i style="background:${p.body};border-color:${p.acc}"></i>${p.n}</button>`).join('');
  const p = PILOTS[R.pilot]; q('rPrev').innerHTML = kartSVG(p, 'big'); q('rPrevName').textContent = p.n; q('rPrevDesc').textContent = p.d;
}
function overviewTrack(d = 1600) {
  const ll = LINE.geometry.coordinates, b = ll.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [180, 90, -180, -90]);
  map.fitBounds(b, { padding: innerWidth > 900 ? { top: 120, bottom: 60, left: 460, right: 60 } : { top: 90, bottom: 330, left: 20, right: 20 }, pitch: 55, bearing: -20, duration: d });
}
const saved = {}; let bldCache = null;
function enter() {
  SFX.click(); stopAll();
  $('menu').hidden = true; $('end').hidden = true; homeOff();
  G.mode = 'race'; G.spin = false; G.locked = true;
  saved.traffic = traffic; traffic = false; cars = []; drawCars();
  vis(['com-label', ...COM_LAYERS, 'grid', 'grid-label'], false);
  document.body.classList.add('racing');
  addTrack(); realHeights(true); ui.hidden = false; q('rHud').hidden = true; q('rMe').innerHTML = ''; q('rSprites').innerHTML = '';
  show('rSetup'); paintSetup(); overviewTrack();
  map.once('idle', () => { const b = collectBuildings(); if (b.length > (bldCache ? bldCache.length : 0)) bldCache = b; });
}
function stopAll() { cancelAnimationFrame(raf); raf = 0; engineOff(); }
function hide3d() { if (typeof Race3D !== 'undefined' && Race3D) Race3D.hide(); document.body.classList.remove('r3d'); }
function leave() {
  stopAll(); hide3d(); S = null; ui.hidden = true; document.body.classList.remove('racing', 'driving');
  removeTrack(); realHeights(false); map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
  ['dragPan', 'scrollZoom', 'dragRotate', 'touchZoomRotate', 'doubleClickZoom', 'keyboard'].forEach(h => map[h].enable());
  traffic = saved.traffic !== false; vis(['grid', 'grid-label'], true);
}
function launch() {
  saveSet(); show(null);
  use3d = false;
  if (typeof Race3D !== "undefined" && Race3D && Race3D.init(ui)) {
    const nowB = collectBuildings(), srcB = bldCache && bldCache.length >= nowB.length ? bldCache : nowB;
    if (!Race3D.built() || srcB.length > Race3D.count() * 1.3 + 20) Race3D.build(P, TAN, HALF, CURVE, srcB);
    use3d = true;
  }
  newRace();
  document.body.classList.toggle("r3d", use3d);
  if (use3d) Race3D.setup([PILOTS[R.pilot], ...S.ai.map(a => PILOTS[a.p])], BOXES.map(b => { const c = at(b.s), t = tanAt(b.s); return [c[0] + t[1] * b.o, c[1] - t[0] * b.o]; }));
  document.body.classList.add('driving'); q('rHud').hidden = false;
  q('rTouch').hidden = !(matchMedia('(pointer: coarse)').matches || innerWidth < 900);
  ['dragPan', 'scrollZoom', 'dragRotate', 'touchZoomRotate', 'doubleClickZoom', 'keyboard'].forEach(h => map[h].disable());
  S.last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  engineOn();
  // décompte
  const c = q('rCount'); let n = 3;
  const tick = () => {
    if (!S) return;
    if (n > 0) { c.textContent = n; c.className = 'r-count show'; beep([440], .15, 'square', .05); n--; S.cd = setTimeout(tick, 900); }
    else { c.textContent = 'Partez !'; c.className = 'r-count show go'; beep([880, 1320], .14, 'square', .05); S.started = true; S.t0 = S.now = performance.now(); S.me.lapStart = S.t0;
      S.cd = setTimeout(() => c.className = 'r-count', 800); }
  };
  S.cd = setTimeout(tick, 500);
}
function pause(on) {
  if (!S || S.over) return;
  S.paused = on; show(on ? 'rPaused' : null);
  if (on) { engineOff(); S.pauseAt = performance.now(); clearTimeout(S.cd); }
  else { const d = performance.now() - S.pauseAt; S.t0 += d; S.me.lapStart += d; S.ai.forEach(a => a.fin && (a.fin += d)); engineOn();
    if (!S.started) launch(); }
}
function finish() {
  S.over = true; engineOff();
  const me = S.me, total = me.fin - S.t0;
  // temps des adversaires (estimés pour ceux qui n'ont pas fini)
  const rows = S.ai.map(a => ({ n: PILOTS[a.p].n, t: a.fin ? a.fin - S.t0 : total + (R.laps * L - a.dist) / Math.max(8, a.v * .95) * 1000, me: false }));
  rows.push({ n: PILOTS[R.pilot].n, t: total, me: true }); rows.sort((a, b) => a.t - b.t);
  const rank = rows.findIndex(r => r.me) + 1, best = bestOf(), record = !best || total < best;
  if (record) { try { localStorage.setItem(bestKey(), Math.round(total)); } catch (e) { /* rien */ } }
  q('rEndKick').textContent = record ? 'Nouveau record' : 'Course terminée';
  q('rEndTitle').textContent = rank === 1 ? 'Victoire au Plateau !' : `${rank}e place`;
  q('rResults').innerHTML = rows.map((r, i) => `<li class="${r.me ? 'me' : ''}"><b>${i + 1}</b><span>${r.n}${r.me ? ' (toi)' : ''}</span><em>${fmtT(r.t)}</em></li>`).join('');
  q('rEndBest').textContent = `Tours : ${me.lapT.map(fmtT).join(' · ')}${best && !record ? ` · record ${fmtT(best)}` : ''}`;
  beep(rank === 1 ? [523, 659, 784, 1046, 1318] : [523, 440, 392], .13);
  setTimeout(() => { if (S && S.over) show('rEnd'); }, 1400);
}

/* ---------- commandes ---------- */
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', KeyZ: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left',
  ArrowRight: 'right', KeyD: 'right', Space: 'drift', ShiftLeft: 'drift', KeyE: 'item' };
addEventListener('keydown', e => {
  if (ui.hidden) return;
  if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (S && !S.over && !q('rHud').hidden) pause(!S.paused); else if (!q('rPilot').hidden) show('rSetup'); return; }
  if (!q('rPilot').hidden && e.code === 'Enter') { e.preventDefault(); q('rStart').click(); return; }
  const k = KEYMAP[e.code] || KEYMAP2[(e.key || '').toLowerCase()]; if (k && S) { e.preventDefault(); keys[k] = 1; }
}, true);
const KEYMAP2 = { z: 'up', w: 'up', s: 'down', q: 'left', a: 'left', d: 'right', e: 'item', ' ': 'drift' };
addEventListener('keyup', e => { [KEYMAP[e.code], KEYMAP2[(e.key || '').toLowerCase()]].forEach(k => { if (k && k !== 'item') keys[k] = 0; }); const k = null; if (k && k !== 'item') keys[k] = 0; });
addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = 0));
q('rTouch').querySelectorAll('button').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = 1; b.classList.add('on'); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => { if (k !== 'item') keys[k] = 0; b.classList.remove('on'); }));
});
q('rDiff').onclick = e => { const b = e.target.closest('button'); if (!b) return; R.diff = b.dataset.v; SFX.click(); paintSetup(); };
q('rLaps').onclick = e => { const b = e.target.closest('button'); if (!b) return; R.laps = +b.dataset.v; SFX.click(); paintSetup(); };
q('rNext').onclick = () => { SFX.click(); paintPilots(); show('rPilot'); };
q('rQuit').onclick = () => { leave(); userTouched = false; showMenu(); };
q('rGrid').onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; R.pilot = +b.dataset.i; SFX.click(); paintPilots(); };
q('rBack').onclick = () => { SFX.click(); show('rSetup'); };
q('rStart').onclick = () => { SFX.click(); launch(); };
q('rPauseBtn').onclick = () => pause(true);
q('rResume').onclick = () => pause(false);
q('rRestart').onclick = () => { stopAll(); clearTimeout(S && S.cd); launch(); };
q('rExit').onclick = () => { stopAll(); hide3d(); q('rHud').hidden = true; document.body.classList.remove('driving'); map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
  ['dragPan', 'scrollZoom', 'dragRotate', 'touchZoomRotate', 'doubleClickZoom', 'keyboard'].forEach(h => map[h].enable());
  q('rMe').innerHTML = ''; q('rSprites').innerHTML = ''; S = null; show('rSetup'); paintSetup(); overviewTrack(); };
q('rAgain').onclick = () => { SFX.click(); launch(); };
q('rHome').onclick = () => { leave(); userTouched = false; showMenu(); };
/* le bouton « Course » de l'accueil, et le logo qui ramène à l'accueil */
const btn = document.querySelector('.mode[data-mode=race]');
if (btn) btn.onclick = enter;
$('homeBtn').addEventListener('click', () => { if (!ui.hidden) leave(); }, true);
const best = () => { const e = q('best-race'); if (!e) return; let b = 0; try { b = +localStorage.getItem('aq-race-2-normal') || 0; } catch (x) { /* rien */ } e.textContent = b ? `Record : ${fmtT(b)}` : 'Pas encore de record'; };
best(); setInterval(best, 4000);
window.AQRace = { state: () => S, L };
})();
