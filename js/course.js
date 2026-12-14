/* =====================================================================
   GRAND PRIX D'ABIDJAN · course de karts (Abidjan seulement)
   Deux circuits tracés sur de vraies rues (OpenStreetMap) :
     · Circuit du Plateau : technique, dans le quartier des affaires
     · Circuit des Deux Ponts : rapide, traverse la lagune par les ponts
                               Félix-Houphouët-Boigny et Général-de-Gaulle
   Ce fichier contient les règles (physique, adversaires, tours, bonus),
   les écrans et le tableau de bord. Le décor 3D est dans js/course3d.js.
   Si la 3D n'est pas disponible, la course se joue sur la carte (secours).
   ===================================================================== */
(() => {
const raceBtn = document.querySelector('.mode[data-mode=race]');
if (typeof CITY === 'undefined' || CITY.id !== 'abidjan') { if (raceBtn) raceBtn.remove(); return; }
const q = id => document.getElementById(id);
let R3 = null;
/* décor 3D (Three.js, ~600 Ko) chargé seulement quand on lance une course : l'accueil s'ouvre plus vite */
let r3Load = null;
const addJs = src => new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = () => ok(); document.head.appendChild(s); });
const load3d = () => r3Load || (r3Load = addJs('vendor/three.min.js').then(() => addJs('js/course3d.js')).then(() => { R3 = typeof Race3D !== 'undefined' ? Race3D : null; }));

/* ---------- réglages gardés sur l'appareil ---------- */
const R = { laps: 2, diff: 'normal', pilot: 0, track: 0, wx: 'jour', ctl: 'boutons', traffic: 0 };
try { Object.assign(R, JSON.parse(localStorage.getItem('aq-race-set') || '{}')); } catch (e) { /* rien */ }
const saveSet = () => { try { localStorage.setItem('aq-race-set', JSON.stringify(R)); } catch (e) { /* rien */ } };

/* ---------- les circuits (points relevés sur les rues) ---------- */
const TRACKS = [
  { id: 'plateau', name: 'Plateau', title: 'Circuit du Plateau', note: 'Technique · rues serrées et une épingle', speed: 1,
    raw: [[-4.019505,5.3171],[-4.019596,5.319829],[-4.019601,5.323082],[-4.019709,5.325048],[-4.01987,5.325272],[-4.021683,5.325277],
      [-4.02274,5.325288],[-4.023341,5.325858],[-4.023861,5.326372],[-4.023913,5.3255],[-4.023893,5.3243],[-4.0237,5.324182],[-4.021731,5.324177],
      [-4.021769,5.322025],[-4.021785,5.31984],[-4.021168,5.318547],[-4.020701,5.31733]] },
  { id: 'ponts', name: 'Deux Ponts', title: 'Circuit des Deux Ponts', note: 'Rapide · deux traversées de la lagune', speed: 1.18,
    raw: [[-4.01949,5.315591],[-4.019224,5.309221],[-4.019134,5.308842],[-4.018941,5.308393],[-4.016518,5.309207],[-4.00878,5.311929],
      [-4.009194,5.313088],[-4.009213,5.313296],[-4.009046,5.313483],[-4.008616,5.31376],[-4.009291,5.314775],[-4.011356,5.317918],
      [-4.011399,5.318303],[-4.011327,5.318556],[-4.011142,5.318817],[-4.010697,5.31929],[-4.010633,5.319404],[-4.010624,5.3196],
      [-4.010707,5.319887],[-4.010871,5.320065],[-4.011343,5.320205],[-4.011947,5.320111],[-4.016467,5.318855],[-4.017047,5.318297],
      [-4.018777,5.316939],[-4.018907,5.316894],[-4.019265,5.316981],[-4.019408,5.317191],[-4.019696,5.317178],[-4.019857,5.316888],
      [-4.019883,5.31667],[-4.019548,5.31612],[-4.019503,5.31597]] },
  { id: 'marcory', name: 'Marcory', title: 'Circuit de Marcory', note: 'Long · grands boulevards de Marcory, tracé dans les vraies rues', speed: 1.1,
    raw: [[-3.993814,5.299998],[-3.993739,5.299521],[-3.993696,5.299208],[-3.993554,5.298174],[-3.993528,5.297997],[-3.993399,5.297126],[-3.993342,5.296739],[-3.993292,5.296376],[-3.993084,5.296254],[-3.993632,5.300101],[-3.993664,5.300399],[-3.993708,5.300869],[-3.99376,5.301135],[-3.993836,5.301448],[-3.993903,5.301659],[-3.994013,5.30209],[-3.993648,5.302336],[-3.993177,5.302501],[-3.992742,5.302654],[-3.99253,5.302728],[-3.992001,5.302914],[-3.991778,5.302992],[-3.991309,5.303148],[-3.990856,5.303298],[-3.990737,5.302976],[-3.990484,5.302974],[-3.988928,5.302961],[-3.988931,5.303675],[-3.988918,5.304138],[-3.99,5.304144],[-3.990975,5.30415],[-3.991147,5.304148],[-3.991361,5.304761],[-3.99141,5.304902],[-3.991567,5.30535],[-3.991776,5.305951],[-3.991825,5.306091],[-3.991932,5.306397],[-3.992005,5.306605],[-3.992134,5.306974],[-3.992287,5.307415],[-3.992419,5.307791],[-3.991191,5.308223],[-3.990989,5.308293],[-3.992455,5.307894],[-3.992568,5.308195],[-3.992626,5.308375],[-3.992766,5.308325],[-3.993995,5.307885],[-3.994527,5.307694],[-3.99436,5.307232],[-3.995764,5.306744],[-3.995981,5.306661],[-3.997305,5.30615],[-3.997538,5.306122],[-3.997713,5.30616],[-3.997856,5.306292],[-3.997882,5.306461],[-3.997814,5.306622],[-3.997661,5.306713],[-3.997471,5.306686],[-3.997108,5.306441],[-3.996563,5.305947],[-3.995826,5.305271],[-3.995597,5.30504],[-3.995423,5.304819],[-3.995215,5.304491],[-3.99502,5.304122],[-3.994857,5.303762],[-3.994779,5.303606],[-3.994735,5.303476],[-3.994665,5.30323],[-3.994463,5.302789],[-3.994384,5.302611],[-3.994074,5.301729],[-3.993999,5.301513],[-3.99412,5.301346],[-3.995518,5.300843],[-3.995842,5.300715],[-3.996094,5.300606],[-3.99671,5.300344],[-3.99796,5.299907],[-3.998147,5.299851],[-3.997924,5.29979],[-3.997714,5.299867],[-3.997075,5.300093],[-3.996047,5.300457],[-3.995728,5.300523],[-3.99547,5.300561],[-3.995299,5.300604],[-3.994425,5.300909],[-3.994286,5.300826],[-3.994155,5.300727],[-3.994026,5.3006],[-3.993925,5.3005]] },
  { id: 'basilique', name: 'Yamoussoukro', title: 'Circuit de la Basilique', note: 'Technique · autour et au pied de la Basilique Notre-Dame de la Paix, à Yamoussoukro', speed: 1.12, open: true,
    lm: { dome: [-5.297182, 6.811191], plaza: [-5.296003, 6.812976] },
    raw: [[-5.296783,6.814171],[-5.295651,6.814115],[-5.294914,6.81389],[-5.294447,6.813257],[-5.294235,6.812414],[-5.294263,6.81195],[-5.29473,6.811795],[-5.295226,6.811641],[-5.295651,6.811472],[-5.295679,6.811064],[-5.295962,6.810432],[-5.296542,6.810038],[-5.297236,6.809968],[-5.297859,6.810263],[-5.298255,6.810839],[-5.298326,6.811528],[-5.2981,6.812062],[-5.297661,6.812512],[-5.297576,6.813046],[-5.297661,6.813609],[-5.297717,6.813946],[-5.297463,6.814115]] },
];
if (!TRACKS[R.track]) R.track = 0;

const STEP = 2, HALF = 7, MY = 110574;                 // un point tous les 2 m ; demi-largeur de piste 7 m
let TRK, LON0, LAT0, MX, P, TAN, CURVE, N, L, MB, MS, LINE, START, BOXES;
const toXY = ([lo, la]) => [(lo - LON0) * MX, (la - LAT0) * MY];
const toLL = ([x, y]) => [LON0 + x / MX, LAT0 + y / MY];
const headOf = t => Math.atan2(t[0], t[1]);            // 0 = nord, sens horaire
const wrap = i => ((i % N) + N) % N;
const at = s => P[wrap(Math.round(s / STEP))];
const tanAt = s => TAN[wrap(Math.round(s / STEP))];
const norm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function chaikin(pts, n) {                             // arrondit les angles
  for (let k = 0; k < n; k++) { const o = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
    pts = o; }
  return pts;
}
function resample(pts, step) {                         // boucle fermée → un point tous les « step » mètres
  const out = []; let carry = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!d) continue;
    let t = carry; while (t < d) { out.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d]); t += step; } carry = t - d; }
  return out;
}
function smooth(pts, w, passes) {                      // moyenne glissante : plus de virage « cassé »
  for (let k = 0; k < passes; k++) { const n = pts.length; pts = pts.map((_, i) => { let x = 0, y = 0; for (let j = -w; j <= w; j++) { const p = pts[((i + j) % n + n) % n]; x += p[0]; y += p[1]; } return [x / (2 * w + 1), y / (2 * w + 1)]; }); }
  return pts;
}
function useTrack(k) {
  TRK = TRACKS[k]; R.track = k;
  LON0 = TRK.raw[0][0]; LAT0 = TRK.raw[0][1]; MX = 111320 * Math.cos(LAT0 * Math.PI / 180);
  P = resample(smooth(resample(chaikin(TRK.raw.map(toXY), 3), STEP), 5, 2), STEP);
  N = P.length; L = N * STEP;
  TAN = P.map((p, i) => { const a = P[wrap(i + 1)], b = P[wrap(i - 1)], dx = a[0] - b[0], dy = a[1] - b[1], m = Math.hypot(dx, dy) || 1; return [dx / m, dy / m]; });
  CURVE = P.map((_, i) => Math.abs(norm(headOf(TAN[wrap(i + 20)]) - headOf(TAN[i]))));     // virage dans les 40 m qui suivent
  MB = P.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
  MS = 100 / Math.max(MB[2] - MB[0], MB[3] - MB[1]);
  LINE = { type: 'Feature', geometry: { type: 'LineString', coordinates: [...P, P[0]].map(toLL) } };
  const t = TAN[0], c = P[0];
  START = { type: 'Feature', geometry: { type: 'LineString', coordinates: [[c[0] + t[1] * HALF, c[1] - t[0] * HALF], [c[0] - t[1] * HALF, c[1] + t[0] * HALF]].map(toLL) } };
  const rows = L > 3500 ? [.1, .28, .46, .64, .82] : [.28, .55, .8];
  BOXES = rows.flatMap(f => [-4, 0, 4].map(o => ({ s: Math.round(f * L / STEP) * STEP, o, back: 0 })));
}
const mm = p => [10 + (p[0] - MB[0]) * MS + (100 - (MB[2] - MB[0]) * MS) / 2, 110 - (p[1] - MB[1]) * MS - (100 - (MB[3] - MB[1]) * MS) / 2];
const trackPath = () => 'M' + P.filter((_, i) => i % 4 === 0).map(p => mm(p).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';
{ const k0 = R.track; TRACKS.forEach((t, k) => { useTrack(k); t.path = trackPath(); t.km = L / 1000; }); useTrack(k0); }

/* ---------- les pilotes (personnages originaux) ---------- */
const PILOTS = [
  { n: 'Babi',      d: 'Capitale',    body: '#c8834a', acc: '#13262f', helm: '#efe8d9' },
  { n: 'Gbaka',     d: 'Minibus',     body: '#e0b84f', acc: '#2e7d4f', helm: '#e0b84f' },
  { n: 'Wôrô-wôrô', d: 'Taxi',        body: '#d4532f', acc: '#f3ede0', helm: '#2b2b2b' },
  { n: 'Zouglou',   d: 'Musicien',    body: '#7a6f9b', acc: '#e0b84f', helm: '#f3ede0' },
  { n: 'Alloco',    d: 'Gourmand',    body: '#e08a2e', acc: '#7a3b12', helm: '#ffd38a' },
  { n: 'Garba',     d: 'Costaud',     body: '#8d8a80', acc: '#c0573e', helm: '#3b3b3b' },
  { n: 'Attiéké',   d: 'Malin',       body: '#efe8d9', acc: '#3f8fb5', helm: '#3f8fb5' },
  { n: 'Kédjénou',  d: 'Patient',     body: '#8a4b2a', acc: '#e0b84f', helm: '#c8834a' },
  { n: 'Lagune',    d: 'Navigatrice', body: '#1d6f8f', acc: '#9fe0f0', helm: '#efe8d9' },
  { n: 'Banco',     d: 'Forestier',   body: '#2f6b45', acc: '#a9d18e', helm: '#2f6b45' },
  { n: 'Éléphant',  d: 'Champion',    body: '#e86a12', acc: '#ffffff', helm: '#1f8a4c' },
  { n: 'Plateau',   d: 'Banquier',    body: '#2f3e46', acc: '#d6b06e', helm: '#d6b06e' }
];
/* voiture vue de derrière (dessin vectoriel), plaque aux couleurs de la Côte d'Ivoire */
function kartSVG(p, cls = '') {
  return `<svg class="kart ${cls}" viewBox="0 0 120 96" aria-hidden="true">
    <ellipse cx="60" cy="88" rx="54" ry="7" fill="rgba(0,0,0,.35)"/>
    <rect x="9" y="58" width="21" height="31" rx="6" fill="#16181b"/><rect x="90" y="58" width="21" height="31" rx="6" fill="#16181b"/>
    <path d="M30 45 L38 23 Q40 18 46 18 H74 Q80 18 82 23 L90 45Z" fill="${p.body}"/>
    <path d="M36 43 L42.5 26 Q43.5 23 47 23 H73 Q76.500 23 77.5 26 L84 43Z" fill="#16242e"/><path d="M47 23 H58 L50 43 H36 L42.5 26 Q43.5 23 47 23Z" fill="#fff" opacity=".12"/>
    <path d="M13 54 Q13 44 24 43 H96 Q107 44 107 54 V72 Q107 81 98 81 H22 Q13 81 13 72Z" fill="${p.body}"/>
    <rect x="54" y="18" width="12" height="5" fill="${p.acc}"/><rect x="54" y="43" width="12" height="10" fill="${p.acc}"/>
    <rect x="15" y="31" width="90" height="5" rx="2" fill="#15181b"/><rect x="38" y="35" width="4" height="9" fill="#15181b"/><rect x="78" y="35" width="4" height="9" fill="#15181b"/>
    <rect x="19" y="53.500" width="82" height="4" rx="2" fill="#b3161b"/><rect x="17" y="51" width="22" height="9" rx="3" fill="#e0353b"/><rect x="81" y="51" width="22" height="9" rx="3" fill="#e0353b"/>
    <rect x="48.5" y="62" width="23" height="12" rx="1.5" fill="#13262f"/><rect x="50" y="63.5" width="6.7" height="9" fill="#f77f00"/><rect x="56.7" y="63.5" width="6.6" height="9" fill="#fff"/><rect x="63.3" y="63.5" width="6.7" height="9" fill="#009e60"/>
    <path d="M18 78 H102 L98 84 H22Z" fill="#15181b"/><circle cx="38" cy="81" r="3" fill="#4a4f55"/><circle cx="82" cy="81" r="3" fill="#4a4f55"/>
  </svg>`;
}

const DIFF = { facile: { vmax: 45, k: .8 }, normal: { vmax: 53, k: .92 } };
const AI_N = 7;
const fmtT = ms => { const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, c = Math.floor(ms % 1000); return `${m}:${String(s).padStart(2, '0')}.${String(c).padStart(3, '0')}`; };
const bestKey = () => `aq-race-${TRK.id}-${R.laps}-${R.diff}`;
const bestOf = () => { try { return +localStorage.getItem(bestKey()) || 0; } catch (e) { return 0; } };

/* ---------- interface ---------- */
const ui = document.createElement('div'); ui.id = 'race'; ui.hidden = true;
ui.innerHTML = `
  <div class="r-sprites" id="rSprites"></div><div class="r-me" id="rMe"></div>

  <section class="r-card" id="rSetup">
    <p class="kicker">Grand Prix d'Abidjan · course de voitures</p>
    <h2 class="r-big" id="rName"></h2>
    <p class="r-sub" id="rTitle"></p>
    <p class="r-spec" id="rSpec"></p>
    <div class="r-tracks" id="rTracks" role="group" aria-label="Choisir le circuit"></div>
    <div class="r-seg" id="rDiff" role="group" aria-label="Difficulté"><button data-v="facile">Facile</button><button data-v="normal">Normal</button></div>
    <div class="r-seg" id="rLaps" role="group" aria-label="Nombre de tours"><button data-v="1">1 tour</button><button data-v="2">2 tours</button><button data-v="3">3 tours</button></div>
    <div class="r-seg" id="rWx" role="group" aria-label="Ambiance"><button data-v="jour">Jour</button><button data-v="nuit">Nuit</button><button data-v="pluie">Pluie</button></div>
    <div class="r-seg" id="rMode" role="group" aria-label="Mode de jeu"><button data-v="simple">Course simple</button><button data-v="champ">Championnat · ${TRACKS.length} circuits</button></div>
    <div class="r-seg" id="rTraf" role="group" aria-label="Trafic"><button data-v="0">Sans trafic</button><button data-v="1">Avec gbakas et taxis</button></div>
    <div class="r-seg" id="rCtl" role="group" aria-label="Pilotage" hidden><button data-v="boutons">Boutons</button><button data-v="incliner">Pencher le téléphone</button></div>
    <p class="r-best" id="rBest"></p>
    <button class="r-go" id="rNext">Choisir mon pilote</button>
    <button class="r-link mp-open" id="rMultiBtn">Défier des amis en ligne</button>
    <button class="r-link" id="rQuit">Retour à l'accueil</button>
  </section>
  <div class="r-rotate" id="rRotate" role="dialog" aria-label="Tournez votre téléphone">
    <svg class="rot-phone" viewBox="0 0 120 120" aria-hidden="true"><rect x="38" y="14" width="44" height="92" rx="9"/><rect class="rot-screen" x="43" y="24" width="34" height="68" rx="3"/><circle cx="60" cy="99" r="3"/></svg>
    <svg class="rot-arrow" viewBox="0 0 120 120" aria-hidden="true"><path d="M96 46a40 40 0 0 0-60-22"/><path d="M38 14l-4 12 12 2"/></svg>
    <b>Tournez votre téléphone</b>
    <span>Le Grand Prix d'Abidjan se joue à l'horizontale : plus de vue sur la route, un pouce de chaque côté.</span>
    <button class="r-link" id="rRotOk">Continuer à la verticale</button>
  </div>
  <section class="r-card" id="rMulti" hidden>
    <p class="kicker">Grand Prix d'Abidjan · en ligne</p>
    <h2 class="r-big">Défier des amis</h2>
    <div id="mpStart">
      <p class="r-sub">Crée une partie et envoie le code à tes amis, ou entre le code que tu as reçu.</p>
      <button class="r-go" id="mpCreate">Créer une partie</button>
      <div class="mp-join"><input id="mpCode" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters" aria-label="Code de la partie"><button class="r-go" id="mpJoin">Rejoindre</button></div>
    </div>
    <div id="mpLobby" hidden>
      <p class="r-sub">Code de la partie</p><p class="mp-code" id="mpShow"></p>
      <a class="r-go mp-wa" id="mpShare" target="_blank" rel="noopener">Inviter sur WhatsApp</a>
      <p class="r-spec" id="mpInfo"></p>
      <ol class="mp-list" id="mpList"></ol>
      <button class="r-go" id="mpGo" hidden>Lancer la course</button>
      <p class="r-sub" id="mpWait" hidden>En attente du lancement par l'hôte…</p>
    </div>
    <p class="r-sub mp-msg" id="mpMsg"></p>
    <button class="r-link" id="mpBack">Retour</button>
  </section>

  <section class="r-modal" id="rPilot" hidden>
    <div class="r-modal-box">
      <h2 class="r-title">Choisis ton pilote</h2>
      <div class="r-pilot-wrap">
        <div class="r-preview"><div id="rPrev"></div><b id="rPrevName"></b><small id="rPrevDesc"></small></div>
        <div class="r-grid" id="rGrid"></div>
      </div>
      <ul class="r-how">
        <li><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> ou flèches : conduire</li>
        <li><kbd>Espace</kbd> dans un virage : drift, puis mini-turbo</li>
        <li><kbd>E</kbd> : boire le gnamakoudji (turbo)</li>
        <li>Reste juste derrière une voiture : aspiration</li>
        <li><kbd>R</kbd> : remise en piste · <kbd>Échap</kbd> : pause</li>
        <li>Souris ou doigt : maintiens appuyé et vise</li>
      </ul>
      <div class="r-act"><button class="r-link" id="rBack">Retour</button><button class="r-go" id="rStart">Démarrer la course</button></div>
    </div>
  </section>

  <div class="r-hud" id="rHud" hidden>
    <div class="h-steer" id="rSteer"></div>
    <div class="h-speed" id="rSpd" aria-hidden="true"></div>
    <div class="h-pos"><b id="rPosN">${AI_N + 1}</b><span><i id="rPosS">e</i><small>sur ${AI_N + 1}</small></span></div>
    <div class="h-lap"><small>Tour <b id="rLap">1/2</b></small><div class="h-bar"><i id="rLapBar"></i></div></div>
    <div class="h-time"><b id="rTime">0:00.000</b><small id="rLast"></small></div>
    <div class="h-btns"><button id="rView" type="button" aria-label="Vue capot" aria-pressed="false" title="Vue capot (V)">Vue</button><button id="rResetBtn" aria-label="Remise en piste" title="Remise en piste (R)"><i data-ic="replay"></i></button><button id="rPauseBtn" aria-label="Pause" title="Pause (Échap)"><i data-ic="pause"></i></button></div>
    <div class="h-mini"><svg id="rMini" viewBox="0 0 120 120" aria-label="Plan du circuit"></svg><small id="rMiniName"></small></div>
    <div class="h-gauge" aria-label="Vitesse">
      <svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(135 60 60)" fill="none" stroke-linecap="round">
        <circle class="g-bg" cx="60" cy="60" r="50" stroke-dasharray="235.6 400"/><circle class="g-val" id="rArc" cx="60" cy="60" r="50" stroke-dasharray="0 400"/>
        <circle class="g-bg2" cx="60" cy="60" r="40" stroke-dasharray="188.5 400"/><circle class="g-drift" id="rDrift" cx="60" cy="60" r="40" stroke-dasharray="0 400"/></g></svg>
      <b id="rSpeed">0</b><small>km/h</small>
    </div>
    <div class="h-item" id="rItem" aria-label="Bonus"></div>
    <div class="h-tag" id="rTag"></div>
    <div class="h-lights" id="rLights" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="r-msg" id="rMsg" role="status"></div>
    <div class="h-help" id="rHelp"><span><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> conduire</span><span><kbd>Espace</kbd> drift</span><span><kbd>E</kbd> bonus</span><span><kbd>R</kbd> remise en piste</span></div>
    <div class="r-touch" id="rTouch">
      <div><button data-k="left" class="t-dir" aria-label="Gauche">◀</button><button data-k="right" class="t-dir" aria-label="Droite">▶</button><button data-k="down" class="t-brake" aria-label="Frein">▼</button></div>
      <div><button data-k="item" aria-label="Bonus">E</button><button data-k="drift" aria-label="Drift">D</button><button data-k="down" class="t-dir" aria-label="Frein">▼</button><button data-k="up" class="gas" aria-label="Accélérer">▲</button></div>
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
      <div id="rChamp" hidden><p class="kicker">Classement du championnat</p><ol class="r-results r-champ" id="rChampList"></ol></div>
      <div class="r-act"><button class="r-link" id="rHome">Accueil</button><button class="r-link" id="rOther">Changer de circuit</button><button class="r-go" id="rAgain">Rejouer</button></div></div>
  </section>`;
document.body.appendChild(ui);
if (typeof ICONS !== 'undefined') ICONS.pause = '<path d="M8.5 5v14M15.5 5v14"/>';
paintIcons(ui);

/* ---------- la piste sur la carte (vue d'ensemble, et mode secours) ---------- */
const Wd = m => ['interpolate', ['exponential', 2], ['zoom'], 12, m * 4096 / 77934, 22, m * 4194304 / 77934];
function addTrack() {
  if (map.getSource('race-trk')) { map.getSource('race-trk').setData(LINE); map.getSource('race-start').setData(START); return; }
  map.addSource('race-trk', { type: 'geojson', data: LINE });
  map.addSource('race-start', { type: 'geojson', data: START });
  const before = map.getLayer('bld') ? 'bld' : undefined;
  map.addLayer({ id: 'race-curb', type: 'line', source: 'race-trk', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#f77f00', 'line-width': Wd(18) } }, before);
  map.addLayer({ id: 'race-curb2', type: 'line', source: 'race-trk', layout: { 'line-join': 'round' }, paint: { 'line-color': '#f3ede0', 'line-width': Wd(18), 'line-dasharray': [.35, .35] } }, before);
  map.addLayer({ id: 'race-road', type: 'line', source: 'race-trk', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#3a4248', 'line-width': Wd(14) } }, before);
  map.addLayer({ id: 'race-mid', type: 'line', source: 'race-trk', layout: { 'line-join': 'round' }, paint: { 'line-color': '#f3ede0', 'line-width': Wd(.35), 'line-dasharray': [10, 12], 'line-opacity': .8 } }, before);
  map.addLayer({ id: 'race-start-b', type: 'line', source: 'race-start', paint: { 'line-color': '#111', 'line-width': Wd(3) } }, before);
  map.addLayer({ id: 'race-start-w', type: 'line', source: 'race-start', paint: { 'line-color': '#fff', 'line-width': Wd(3), 'line-dasharray': [.5, .5] } }, before);
}
function removeTrack() { ['race-start-w', 'race-start-b', 'race-mid', 'race-road', 'race-curb2', 'race-curb'].forEach(l => map.getLayer(l) && map.removeLayer(l)); ['race-start', 'race-trk'].forEach(s => map.getSource(s) && map.removeSource(s)); }
/* mode secours : sur la carte, les bâtiments reprennent leur vraie hauteur et deviennent translucides */
const BH = {};
function realHeights(on) {
  [['bld', ['coalesce', ['get', 'render_height'], 5]], ['bld-hi', ['coalesce', ['get', 'render_height'], 5]], ['bt', ['coalesce', ['get', 'h'], 5]]].forEach(([l, h]) => {
    if (!map.getLayer(l)) return;
    if (on) { if (!(l in BH)) BH[l] = [map.getPaintProperty(l, 'fill-extrusion-height'), map.getPaintProperty(l, 'fill-extrusion-opacity')]; map.setPaintProperty(l, 'fill-extrusion-height', ['*', h, 1.1]); map.setPaintProperty(l, 'fill-extrusion-opacity', .62); }
    else if (l in BH) { map.setPaintProperty(l, 'fill-extrusion-height', BH[l][0]); map.setPaintProperty(l, 'fill-extrusion-opacity', BH[l][1]); delete BH[l]; }
  });
}

/* ---------- immeubles et lagune lus dans la carte, pour le décor 3D ---------- */
function polysOfFeat(f) { const g = f.geometry; return g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []; }
function collectBuildings() {
  const out = [], seen = new Set(), R0 = 600; let feats = [];
  try { feats = map.querySourceFeatures('openmaptiles', { sourceLayer: 'building' }); } catch (e) { /* carte pas prête */ }
  feats.forEach(f => { if (f.properties.hide_3d) return; const h = +f.properties.render_height || 6;
    polysOfFeat(f).forEach(poly => { const r = poly[0].map(toXY); if (r.length > 3) r.pop(); if (r.length < 3) return;
      const k = r[0][0].toFixed(0) + ',' + r[0][1].toFixed(0) + ',' + r.length; if (seen.has(k)) return; seen.add(k);
      if (r.some(p => p[0] < MB[0] - R0 || p[0] > MB[2] + R0 || p[1] < MB[1] - R0 || p[1] > MB[3] + R0)) return; out.push({ ring: r, h }); }); });
  return out;
}
function collectWater() {
  const out = [], seen = new Set(), R0 = 800; let feats = [];
  try { feats = map.querySourceFeatures('openmaptiles', { sourceLayer: 'water' }); } catch (e) { /* carte pas prête */ }
  feats.forEach(f => polysOfFeat(f).forEach(poly => {
    const rings = poly.map(r => { const o = r.map(toXY); if (o.length > 3) o.pop(); return o; }).filter(r => r.length >= 3); if (!rings.length) return;
    const ring = rings[0]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; ring.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    if (x1 < MB[0] - R0 || x0 > MB[2] + R0 || y1 < MB[1] - R0 || y0 > MB[3] + R0) return;
    const k = ring[0][0].toFixed(0) + ',' + ring[0][1].toFixed(0) + ',' + ring.length; if (seen.has(k)) return; seen.add(k);
    out.push({ ring, holes: rings.slice(1) }); }));
  return out;
}
const cache = {};                                       // par circuit : le relevé le plus complet
function remember() { const b = collectBuildings(), w = collectWater(), c = cache[TRK.id] || (cache[TRK.id] = { b: [], w: [] }); if (b.length > c.b.length) c.b = b; if (w.length > c.w.length) c.w = w; return c; }
/* avant de construire le décor, la carte doit avoir chargé le quartier du circuit (immeubles, lagune) */
function whenReady(fn) {
  let done = false; const go = () => { if (!done) { done = true; fn(); } };
  if ((cache[TRK.id] || { b: [] }).b.length > 150) return go();          // déjà relevé
  overviewTrack(0); map.once('idle', go); map.triggerRepaint(); setTimeout(go, 7000);
}

/* ---------- état de la course ---------- */
const keys = { up: 0, down: 0, left: 0, right: 0, drift: 0, item: 0, reset: 0 };
const ptr = { on: false, ax: 0 };
/* pilotage en penchant le téléphone : on lit la pente de l'écran (marche tenu droit comme un volant ou presque à plat) */
const TILT_OK = typeof DeviceOrientationEvent !== 'undefined', tilt = { on: false, ax: 0, last: 0 };
const tiltAsk = () => { try { if (TILT_OK && typeof DeviceOrientationEvent.requestPermission === 'function') return DeviceOrientationEvent.requestPermission().catch(() => 'denied'); } catch (e) { /* rien */ } return Promise.resolve('granted'); };
addEventListener('deviceorientation', e => { if (!tilt.on || e.beta === null || e.gamma === null) return;
  const r = Math.PI / 180, b = e.beta * r, g = e.gamma * r, a = ((screen.orientation && screen.orientation.angle) || +window.orientation || 0) * r;
  const side = -Math.cos(b) * Math.sin(g) * Math.cos(a) - Math.sin(b) * Math.sin(a);     // part de la verticale vers la droite de l'écran
  let v = Math.max(-1, Math.min(1, -side / .42)); if (Math.abs(v) < .06) v = 0;           // ~25° = braquage complet, petite zone morte au centre
  tilt.ax += (v - tilt.ax) * .5; tilt.last = performance.now(); });                       // souris ou doigt : maintenir et viser
let MP = null;                                          // partie en ligne (voir plus bas)
/* championnat : les circuits à la suite, mêmes adversaires, points F1 simplifiés */
let CH = null, MODE = 'simple'; const PTS = [10, 8, 6, 5, 4, 3, 2, 1];
function champStart() { CH = { k: 0, pts: {}, others: null, done: false }; if (R.track !== 0) selectTrack(0); }
let S = null, raf = 0, engine = null, use3d = false, busy = false, boxEls = [];
function resolveCarContact(me, other) {
  const car = aiXY(other), dx = me.x - car.x, dy = me.y - car.y;
  if (dx * dx + dy * dy >= 4.4 * 4.4) return;
  const forwardX = Math.sin(car.h), forwardY = Math.cos(car.h);
  const along = dx * forwardX + dy * forwardY, across = dx * forwardY - dy * forwardX;
  const radius = Math.hypot(along * .5, across);
  if (radius >= 2.2) return;

  // Normale de l'ellipse et distance à parcourir pour séparer les carrosseries.
  const length = Math.hypot(along * .25, across);
  const longitudinal = length ? along * .25 / length : 0;
  const lateral = length ? across / length : (Math.sign(me.lat - other.lat) || 1);
  const nx = longitudinal * forwardX + lateral * forwardY;
  const ny = longitudinal * forwardY - lateral * forwardX;
  const push = length ? (2.2 - radius) * radius / length : 2.2;
  me.x += nx * push;
  me.y += ny * push;

  const playerNormal = Math.sin(me.h) * nx + Math.cos(me.h) * ny;
  const closing = other.v * longitudinal - me.v * playerNormal;
  if (closing <= 0) return;
  const movable = !other.net && !other.kind;
  const impulse = closing * (movable ? .5 : 1);
  me.v += impulse * playerNormal;
  if (movable) other.v = Math.max(0, other.v - impulse * longitudinal);

  const firstContact = S.now - (other.lastTouch ?? -Infinity) > 120;
  other.lastTouch = S.now;
  if (firstContact && closing > 2.5) {
    thump(Math.min(1, closing / 18));
    if (other.kind) msg(other.kind === 'gbaka' ? 'Attention au gbaka !' : 'Attention au taxi !', 900);
  }
}

// Accélération en m/s² : la poussée disponible diminue à l'approche de la pointe.
function driveAcceleration(speed, topSpeed, boost, wet) {
  const ratio = Math.max(0, speed) / topSpeed;
  return (boost ? 11 : wet ? 6.1 : 7.3) * Math.max(0, 1 - ratio * ratio);
}
/* position et direction exactes le long de la piste (interpolées entre deux points) : les adversaires avancent sans à-coups */
const atS = s => { const f = s / STEP, i = Math.floor(f), k = f - i, p = P[wrap(i)], q = P[wrap(i + 1)]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
const tanS = s => { const f = s / STEP, i = Math.floor(f), k = f - i, p = TAN[wrap(i)], q = TAN[wrap(i + 1)], x = p[0] + (q[0] - p[0]) * k, y = p[1] + (q[1] - p[1]) * k, m = Math.hypot(x, y) || 1; return [x / m, y / m]; };
const aiXY = a => { const c = atS(a.dist), t = tanS(a.dist); return { x: c[0] + t[1] * a.lat, y: c[1] - t[0] * a.lat, h: headOf(t), v: a.v }; };
const boxXY = b => { const c = at(b.s), t = tanAt(b.s); return [c[0] + t[1] * b.o, c[1] - t[0] * b.o]; };

// Vitesse en courbe, puis remontée du circuit pour calculer la distance de freinage.
function cornerSpeeds(topSpeed, wet) {
  const grip = wet ? 8 : 11.5;
  const speeds = TAN.map((_, i) => {
    const turn = Math.abs(norm(headOf(TAN[wrap(i + 3)]) - headOf(TAN[wrap(i - 3)])));
    return Math.min(topSpeed, Math.sqrt(grip * 6 * STEP / Math.max(.001, turn)));
  });
  const braking = wet ? 7.4 : 10.2;
  for (let i = 2 * N - 1; i >= 0; i--) {
    const next = speeds[(i + 1) % N];
    speeds[i % N] = Math.min(speeds[i % N], Math.sqrt(next * next + 2 * braking * STEP));
  }
  return speeds;
}

function newRace() {
  const D = { vmax: DIFF[R.diff].vmax * TRK.speed, k: DIFF[R.diff].k };
  const others = CH && CH.others ? CH.others : PILOTS.map((_, i) => i).filter(i => i !== R.pilot).sort(() => Math.random() - .5).slice(0, AI_N);
  if (CH && !CH.others) CH.others = others;
  const grid = i => ({ dist: -8 - Math.floor(i / 2) * 9, lat: i % 2 ? 3.2 : -3.2 });       // grille : deux files, le joueur en dernier
  let ai = others.map((p, i) => { const g = grid(i); return { p, dist: g.dist, lat: g.lat, tlat: g.lat, v: 0, skill: .93 + Math.random() * .07, fin: 0 }; }), g = grid(AI_N);
  if (MP && MP.started) {                                   // course en ligne : chaque joueur a sa place sur la grille (ordre d'arrivée dans la partie)
    const order = mpOrder();
    ai = order.map(([k, p], slot) => [k, p, slot]).filter(([k]) => k !== MP.uid).map(([k, p, slot]) => { const gg = grid(slot);
      return { p: PILOTS[p.p] ? p.p : 0, name: p.n, uid: k, net: true, dist: gg.dist, lat: gg.lat, tlat: gg.lat, v: 0, skill: 1, fin: 0 }; });
    g = grid(Math.max(0, order.findIndex(([k]) => k === MP.uid)));
  }
  const c = at(g.dist), t = tanAt(g.dist);
  S = { D, ai, cornerSpeeds: cornerSpeeds(D.vmax, R.wx === 'pluie'), t0: 0, now: 0, started: false, paused: false, over: false, rank: ai.length + 1, shown: 0,
    me: { x: c[0] + t[1] * g.lat, y: c[1] - t[0] * g.lat, h: headOf(t), v: 0, dist: g.dist, idx: wrap(Math.round(g.dist / STEP)), lat: g.lat, steer: 0,
      drift: 0, dDir: 0, charge: 0, boost: 0, slip: false, wrong: 0, item: null, lapT: [], lapStart: 0, fin: 0, moved: false },
    cam: headOf(t) };
  S.tr = R.traffic && use3d && !CH && !(MP && MP.started) ? [0, 1, 2, 3, 4].map(k => ({ kind: k % 2 ? 'taxi' : 'gbaka', dist: 140 + k * (L - 200) / 5, lat: (k % 2 ? 1 : -1) * (2.2 + Math.random() * 1.8), v: 0, vt: 8 + Math.random() * 5 })) : [];
  BOXES.forEach(b => { b.back = 0; });
  const sur = q('rPosS') && q('rPosS').nextElementSibling; if (sur) sur.textContent = 'sur ' + (ai.length + 1);
}

/* ---------- affichage ---------- */
const RM = matchMedia('(prefers-reduced-motion: reduce)');
function speedLines(me) {                                 // traits de vitesse : turbo, aspiration, pleine vitesse
  const k = RM.matches || !S.started ? 0 : me.boost > 0 ? .9 : me.slip ? .4 : Math.max(0, (Math.abs(me.v) / S.D.vmax - .82) * 2.2), el = q('rSpd');
  const v = Math.round(k * 20) / 20; if (v !== speedLines.v) { speedLines.v = v; el.style.opacity = v; }
  if (v > 0) el.style.transform = 'rotate(' + (Math.random() * 6).toFixed(1) + 'deg) scale(' + (1 + Math.random() * .04).toFixed(3) + ')'; }
function draw3d() {
  const me = S.me; speedLines(me);
  R3.frame({ me: { x: me.x, y: me.y, h: me.h, v: Math.abs(me.v), wheelSpeed: me.v, steer: me.steer, drift: me.drift ? me.dDir : 0, boost: me.boost, charge: me.drift ? me.charge : 0, brake: !!keys.down && me.v > 1 }, hood: R.hood === true, cam: S.cam, vmax: S.D.vmax,
    ai: S.ai.map(aiXY), tr: S.tr && S.tr.map(aiXY), boxes: BOXES.map(b => b.back <= 0) });
}
/* secours sans 3D : la carte suit le kart, les karts sont des images posées dessus */
function setupSprites() {
  q('rSprites').innerHTML = '';
  S.ai.forEach(a => { a.el = document.createElement('div'); a.el.className = 'r-ai'; a.el.innerHTML = kartSVG(PILOTS[a.p]); q('rSprites').appendChild(a.el); });
  boxEls = BOXES.map(() => { const e = document.createElement('div'); e.className = 'r-box'; e.innerHTML = '<i></i>'; q('rSprites').appendChild(e); return e; });
  q('rMe').innerHTML = kartSVG(PILOTS[R.pilot], 'me');
}
function drawSprites() {
  const me = S.me, vk = Math.abs(me.v) / S.D.vmax;
  map.jumpTo({ center: toLL([me.x, me.y]), bearing: S.cam * 180 / Math.PI, pitch: 74, zoom: 19.45 - vk * .5, padding: { top: Math.round(innerHeight * .52), bottom: 0, left: 0, right: 0 } });
  const mp = map.project(toLL([me.x, me.y])), ahead = map.project(toLL([me.x + Math.sin(S.cam) * 1500, me.y + Math.cos(S.cam) * 1500])), hY = Math.min(ahead.y, mp.y - 40);
  q('rMe').style.transform = `translate(${mp.x}px,${mp.y}px) translate(-50%,-86%) rotate(${((me.drift ? me.dDir * 14 : me.steer * 6) * Math.min(1, Math.abs(me.v) / 10)).toFixed(1)}deg)`;
  const place = (e, x, y) => { const fwd = (x - me.x) * Math.sin(S.cam) + (y - me.y) * Math.cos(S.cam); if (fwd < 1.5) { e.style.display = 'none'; return; }
    const p = map.project(toLL([x, y])), k = Math.max(.04, Math.min(1.6, (p.y - hY) / (mp.y - hY))); if (p.y < hY || p.x < -200 || p.x > innerWidth + 200) { e.style.display = 'none'; return; }
    e.style.display = ''; e.style.zIndex = Math.round(p.y); e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-86%) scale(${k.toFixed(3)})`; };
  S.ai.forEach(a => { const o = aiXY(a); place(a.el, o.x, o.y); });
  BOXES.forEach((b, i) => { if (b.back > 0) { boxEls[i].style.display = 'none'; return; } const o = boxXY(b); place(boxEls[i], o[0], o[1]); });
}
function hudDraw() {
  const me = S.me;
  if (S.now >= (S.nextMiniMap || 0)) {
    S.nextMiniMap = S.now + 80;
    const dots = q('rMiniDots').children;
    for (let i = 0; i < dots.length; i++) {
      const point = mm(i < S.ai.length ? at(S.ai[i].dist) : [me.x, me.y]);
      dots[i].setAttribute('cx', point[0].toFixed(1));
      dots[i].setAttribute('cy', point[1].toFixed(1));
    }
  }
  const score = o => o.fin ? 1e9 - o.fin : o.dist, mine = score(me), rank = 1 + S.ai.filter(a => score(a) > mine).length;
  S.rank = rank;
  if (rank !== S.shown) { S.shown = rank; q('rPosN').textContent = rank; q('rPosS').textContent = rank === 1 ? 'er' : 'e'; }
  const lap = Math.min(R.laps, Math.max(1, Math.floor(me.dist / L) + 1));
  q('rLap').textContent = `${lap}/${R.laps}`;
  q('rLapBar').style.width = (Math.max(0, Math.min(1, (me.dist - (lap - 1) * L) / L)) * 100).toFixed(1) + '%';
  q('rSpeed').textContent = Math.round(Math.abs(me.v) * 3.6);
  q('rArc').style.strokeDasharray = `${(235.6 * Math.min(1, Math.abs(me.v) / (S.D.vmax * 1.28))).toFixed(1)} 400`;
  q('rDrift').style.strokeDasharray = `${(188.5 * Math.min(1, me.charge / 1.6)).toFixed(1)} 400`;
  q('rDrift').classList.toggle('hot', me.charge > .7);
  q('rTime').textContent = fmtT(S.started ? (me.fin || S.now) - S.t0 : 0);
  const txt = me.wrong > 1 ? 'Demi-tour !' : me.boost > 0 ? 'Turbo' : me.slip ? 'Aspiration' : '', tag = q('rTag');
  if (tag.textContent !== txt) { tag.textContent = txt; tag.className = 'h-tag' + (txt ? ' show' : '') + (me.wrong > 1 ? ' warn' : ''); }
}
function render() { if (use3d) draw3d(); else drawSprites(); hudDraw(); }

/* ---------- physique ---------- */
function nearest(me) {                                  // point de la piste le plus proche (on ne cherche que tout près : pas de raccourci possible)
  let best = me.idx, bd = 1e18;
  for (let k = -8; k <= 8; k++) { const i = wrap(me.idx + k), p = P[i], d = (p[0] - me.x) ** 2 + (p[1] - me.y) ** 2; if (d < bd) { bd = d; best = i; } }
  let ds = (best - me.idx) * STEP; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L;
  me.dist += ds; me.idx = best;
  const t = TAN[best], p = P[best]; me.lat = (me.x - p[0]) * t[1] - (me.y - p[1]) * t[0];
}
function msg(t, ms = 1200) { const m = q('rMsg'); m.textContent = t; m.classList.add('show'); clearTimeout(msg.h); msg.h = setTimeout(() => m.classList.remove('show'), ms); }
function paintItem() {
  const e = q('rItem'), has = !!(S && S.me.item); e.classList.toggle('has', has);
  e.innerHTML = has ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4v3.2l2.6 4.4V20a2 2 0 0 1-2 2H9.4a2 2 0 0 1-2-2V9.6L10 5.2z"/><path class="lbl" d="M7.4 12.5h9.2v4.5H7.4z"/></svg><b>Gnamakoudji</b><kbd>E</kbd>' : '';
}
function respawn(txt) {                                 // remise en piste : au milieu de la route, dans le bon sens
  if (!S || !S.started || S.me.fin) return; const me = S.me, p = P[me.idx], t = TAN[me.idx];
  Object.assign(me, { x: p[0], y: p[1], h: headOf(t), v: 0, lat: 0, drift: 0, charge: 0, wrong: 0 }); S.cam = me.h; msg(txt || 'Remis en piste', 900);
}
function step(dt) {
  const me = S.me, D = S.D;
  if (!S.started && (keys.up || ptr.on)) S.early = true;                                    // accélérer avant le feu vert : pas de départ canon
  if (!S.started || S.over) { render(); return; }
  if (!me.fin) {
    const want = ptr.on ? ptr.ax : keys.right || keys.left ? (keys.right ? 1 : 0) - (keys.left ? 1 : 0) : tilt.on ? tilt.ax : 0, gas = keys.up || ptr.on || keys.drift;
    // le volant tourne progressivement (plus doux), et revient vite au centre
    const back = want === 0 || Math.sign(want) !== Math.sign(me.steer), dS = want - me.steer;
    me.steer += Math.sign(dS) * Math.min(Math.abs(dS), (back ? 9 : 5.5) * dt); const steer = me.steer; if (gas && !me.moved) { me.moved = true; q('rHelp').classList.add('hide');
      if (!S.early && S.now - S.t0 < 450) { me.boost = 1; msg('Départ canon !', 900); beep([880, 1320, 1760], .07); } }    // gaz pile au feu vert
    if (keys.reset) { keys.reset = 0; respawn(); }
    // aspiration : juste derrière un autre kart, on va un peu plus vite
    me.slip = me.v > 18 && S.ai.some(a => { const d = a.dist - me.dist; return d > 3 && d < 20 && Math.abs(a.lat - me.lat) < 2.2; });
    if (me.slip) { me.slipT = (me.slipT || 0) + dt; if (me.slipT > .8 && !me.slipMsg) { me.slipMsg = 1; msg('Aspiration…', 700); } }
    else { if (me.slipT > .8) { me.boost = Math.max(me.boost, .55); msg('Effet fronde !', 700); beep([660, 990], .06); } me.slipT = 0; me.slipMsg = 0; }
    const vmax = D.vmax * (me.boost > 0 ? 1.28 : me.slip ? 1.12 : 1);
    const wet = R.wx === 'pluie';
    if (keys.down) me.v = me.v > 0 ? Math.max(0, me.v - (wet ? 7.4 : 10.2) * dt) : me.v - 7 * dt;
    else if (gas) me.v += driveAcceleration(me.v, vmax, me.boost > 0, wet) * dt;
    else me.v -= Math.sign(me.v) * Math.min(Math.abs(me.v), (.85 + .0013 * me.v * me.v) * dt);
    if (me.v > vmax) me.v -= Math.min(me.v - vmax, 3.8 * dt);
    if (me.v < -7) me.v = -7;
    // drift : virage plus serré, la jauge se remplit ; quand on relâche, mini-turbo
    if (keys.drift && Math.abs(want) > .3 && me.v > 12) { if (!me.drift) { me.drift = 1; me.dDir = Math.sign(want); } me.charge += dt; me.v *= 1 - .05 * dt; }
    else if (me.drift) { if (me.charge > .7) { me.boost = Math.max(me.boost, me.charge > 1.6 ? 1.1 : .7); msg(me.charge > 1.6 ? 'Super turbo !' : 'Mini-turbo !', 700); } me.drift = 0; me.charge = 0; }
    const grip = Math.min(1, Math.abs(me.v) / 6) * (1 - .18 * Math.min(1, Math.abs(me.v) / D.vmax)) * (R.wx === 'pluie' ? .84 : 1);   // route mouillée : ça glisse
    const turn = me.drift ? (me.dDir * 1.1 + steer * .9) * 1.25 : steer * 1.75;
    const yawLimit = (wet ? 8 : 11.5) * (me.drift ? 1.35 : 1) / Math.max(1, Math.abs(me.v));
    const yawRate = Math.max(-yawLimit, Math.min(yawLimit, turn * grip));
    me.h += yawRate * Math.sign(me.v) * dt;
    me.x += Math.sin(me.h) * me.v * dt; me.y += Math.cos(me.h) * me.v * dt;
    me.boost = Math.max(0, me.boost - dt); me.wallT = (me.wallT || 0) - dt;
    nearest(me);
    // barrières : on ne sort pas de la piste, on frotte et on est remis dans l'axe
    const lim = HALF - 1.1, tg = TAN[me.idx], dh = norm(headOf(tg) - me.h);
    if (Math.abs(me.lat) > lim) { const sg = Math.sign(me.lat), ex = Math.abs(me.lat) - lim;
      me.x -= tg[1] * sg * ex; me.y += tg[0] * sg * ex; me.lat = sg * lim; me.v *= 1 - Math.min(.9, 1 * dt);
      if (!(me.wallT > 0) && Math.abs(me.v) > 10) { me.wallT = .6; thump(Math.min(1, Math.abs(me.v) / 35)); me.v *= .95; }
      if (Math.abs(dh) < 1.6) me.h += dh * Math.min(1, 4 * dt); }
    me.wrong = Math.abs(dh) > 1.9 && Math.abs(me.v) > 2 ? me.wrong + dt : 0;                 // contresens
    // bonus
    BOXES.forEach(b => { if (b.back > 0) return; const o = boxXY(b);
      if (Math.hypot(o[0] - me.x, o[1] - me.y) < 2.8) { b.back = 4; if (!me.item) { me.item = 'turbo'; paintItem(); msg('Gnamakoudji ! Touche E', 1300); beep([700, 900], .07); } } });
    if (keys.item) { keys.item = 0; if (me.item) { me.item = null; me.boost = 1.6; paintItem(); msg('Turbo gingembre !', 900); SFX.ok(); } }
    // tours
    if (Math.floor(me.dist / L) > me.lapT.length && me.dist > 0) {
      const lt = S.now - (me.lapStart || S.t0); me.lapT.push(lt); me.lapStart = S.now;
      q('rLast').textContent = `Tour ${me.lapT.length} : ${fmtT(lt)}`;
      if (me.lapT.length >= R.laps) { me.fin = S.now; finish(); }
      else { msg(me.lapT.length === R.laps - 1 ? 'Dernier tour !' : `Tour ${me.lapT.length + 1}`, 1400); beep([660, 880], .12); }
    }
  }
  BOXES.forEach(b => { b.back = Math.max(0, b.back - dt); });
  /* --- trafic : gbakas et taxis roulent lentement ; les toucher fait perdre de la vitesse --- */
  (S.tr || []).forEach(t => { t.v += Math.sign(t.vt - t.v) * Math.min(Math.abs(t.vt - t.v), 4 * dt); t.dist += t.v * dt;
    resolveCarContact(me, t);
  });
  /* --- adversaires --- */
  S.ai.forEach(a => {
    if (a.net) { const r = MP && MP.remote[a.uid];
      if (r) { const tgt = r.d + r.v * Math.min(.6, (Date.now() - r.rx) / 1000), k = Math.min(1, dt * 7);
        a.dist += (tgt - a.dist) * k; a.lat += (r.l - a.lat) * k; a.v = r.v; if (r.f && !a.fin) a.fin = S.t0 + r.ft; }
      resolveCarContact(me, a);
      return; }
    if (a.fin) { a.v *= 1 - .8 * dt; a.dist += a.v * dt; return; }
    const gap = a.dist - me.dist, pace = gap > 140 ? .92 : gap < -160 ? 1.07 : 1;
    const cornerLimit = S.cornerSpeeds[wrap(Math.round(a.dist / STEP))];
    const vt = Math.min(D.vmax * D.k * pace, cornerLimit) * a.skill;
    const rate = a.v < vt ? driveAcceleration(a.v, D.vmax * 1.08, false, R.wx === 'pluie') * a.skill : (R.wx === 'pluie' ? 7.4 : 10.2);
    a.v += Math.sign(vt - a.v) * Math.min(Math.abs(vt - a.v), rate * dt);
    a.dist += a.v * dt;
    if (Math.random() < dt * .3) a.tlat = (Math.random() * 2 - 1) * 4.5;
    (S.tr || []).forEach(t => { const dd = (((t.dist - a.dist) % L) + L) % L; if (dd < 22 && Math.abs(t.lat - a.lat) < 3) { a.tlat = Math.max(-5, Math.min(5, t.lat > 0 ? t.lat - 4.4 : t.lat + 4.4)); if (dd < 7) a.v = Math.min(a.v, t.v + 4); } });
    a.lat += (a.tlat - a.lat) * Math.min(1, dt * 1.2);
    resolveCarContact(me, a);
    if (a.dist >= R.laps * L) a.fin = S.now;
  });
  for (let i = 0; i < S.ai.length; i++) for (let j = i + 1; j < S.ai.length; j++) {                // les adversaires ne se traversent pas
    const a = S.ai[i], b = S.ai[j]; if (!a.net && !b.net && Math.abs(a.dist - b.dist) < 4.5 && Math.abs(a.lat - b.lat) < 2.3) { const s = Math.sign(a.lat - b.lat) || 1; a.lat = Math.max(-5, Math.min(5, a.lat + s * 3 * dt)); b.lat = Math.max(-5, Math.min(5, b.lat - s * 3 * dt)); } }
  const ahead = S.ai.filter(a => a.dist > me.dist).length;
  if (S.ahead != null && ahead !== S.ahead && !me.fin && S.now - S.t0 > 2500 && S.now >= (S.nextPassMsg || 0)) {
    S.nextPassMsg = S.now + 750;
    if (ahead < S.ahead) { msg('Dépassement !', 600); beep([740, 988], .05); } else msg('Dépassé…', 500); }
  S.ahead = ahead;
  // la caméra suit le kart avec un léger retard (sensation de dérapage)
  S.cam += norm(me.h - S.cam) * Math.min(1, dt * (me.drift ? 3.2 : 6));
  if (engine) engineTick(me, S.D.vmax);
  if (MP && MP.started && S.started && !me.fin && S.now - MP.sent > 100) { MP.sent = S.now; mpSend(me); }   // ma position, 10 fois par seconde
  render();
}
function loop(t) {
  raf = requestAnimationFrame(loop);
  if (!S || S.paused || (portraitBlock() && !MP)) { if (S) S.last = t; return; }
  const dt = Math.min(.05, (t - (S.last || t)) / 1000); S.last = t; S.now = performance.now();
  step(dt);
}

/* ---------- sons de la course (fabriqués en direct, aucun fichier à charger) ----------
   moteur : 3 oscillateurs filtrés + pulsation des cylindres, boîte à 4 vitesses (le régime chute à chaque passage) ;
   pneus : bruit aigu au dérapage ; vent : souffle qui monte avec la vitesse ; foule : rumeur, et clameur au départ et à l'arrivée */
let NB = null;
function noiseBuf() { if (NB) return NB; const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); let l = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; d[i] = w * .5 + l * 3; } return (NB = b); }
const noiseSrc = () => { const n = AC.createBufferSource(); n.buffer = noiseBuf(); n.loop = true; n.start(0, Math.random() * 1.5); return n; };
function engineOn() {
  if (muted || engine) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime, out = AC.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(1, t, .3); out.connect(AC.destination);
    const o = [0, 1, 2].map(() => AC.createOscillator()), sub = AC.createGain(), lp = AC.createBiquadFilter(), am = AC.createGain(), eg = AC.createGain(), lfo = AC.createOscillator(), lfoG = AC.createGain();
    o[0].type = 'sawtooth'; o[1].type = 'sawtooth'; o[1].detune.value = 1208; o[2].type = 'square'; o[2].detune.value = -1200; sub.gain.value = .5;
    o[0].connect(lp); o[1].connect(lp); o[2].connect(sub).connect(lp);
    lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.value = 500; am.gain.value = .75; eg.gain.value = .035;
    lfo.frequency.value = 25; lfoG.gain.value = .3; lfo.connect(lfoG).connect(am.gain);
    lp.connect(am).connect(eg).connect(out);
    const mk = (type, f, q, g0) => { const n = noiseSrc(), fl = AC.createBiquadFilter(), g = AC.createGain(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = g0; n.connect(fl).connect(g).connect(out); return { n, fl, g }; };
    const tyre = mk('bandpass', 2100, 6, 0), wind = mk('lowpass', 500, .7, 0), crowd = mk('bandpass', 900, .8, R.wx === 'pluie' ? .012 : .022);
    if (R.wx === 'pluie') mk('highpass', 3500, .5, .05);                                    // la pluie qui tombe
    [...o, lfo].forEach(x => x.start());
    engine = { out, o, lfo, lp, eg, tyre, wind, crowd };
  } catch (e) { engine = null; }
}
function engineTick(me, vmax) {
  const e = engine, t = AC.currentTime, v = Math.abs(me.v), r = Math.min(1, v / vmax), gear = Math.min(3, Math.floor(r * 4)), rpm = .25 + .75 * (r * 4 - gear);
  const f = 42 + rpm * 95 + gear * 12 + (me.boost > 0 ? 25 : 0);
  e.o.forEach(x => x.frequency.setTargetAtTime(f, t, .05)); e.lfo.frequency.setTargetAtTime(f / 2, t, .05);
  e.lp.frequency.setTargetAtTime(300 + rpm * 1400 + (keys.up ? 600 : 0), t, .08);
  e.eg.gain.setTargetAtTime(keys.up ? .055 : .032, t, .1);
  e.tyre.g.gain.setTargetAtTime((me.drift ? .1 : me.slip ? .05 : 0) * Math.min(1, v / 15), t, .06); e.tyre.fl.frequency.setTargetAtTime(1900 + Math.random() * 500, t, .03);
  e.wind.g.gain.setTargetAtTime(r * r * .06, t, .2); e.wind.fl.frequency.setTargetAtTime(400 + r * 900, t, .2);
}
function cheer(dur) {                                   // clameur de la foule (départ, arrivée)
  if (muted) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime, n = noiseSrc(), b = AC.createBiquadFilter(), g = AC.createGain();
    b.type = 'bandpass'; b.frequency.value = 1000; b.Q.value = .7; g.gain.value = 0; g.gain.setTargetAtTime(.13, t, .12); g.gain.setTargetAtTime(0, t + dur, .7);
    n.connect(b).connect(g).connect(AC.destination); n.stop(t + dur + 4); } catch (e) { /* pas de son */ }
}
function thump(v) {
  if (S.now < (S.nextImpactFx || 0)) return;
  S.nextImpactFx = S.now + 180;
  if (use3d && R3 && R3.bump) R3.bump(v); try { if (navigator.vibrate) navigator.vibrate(Math.round(15 + 35 * v)); } catch (x) { /* rien */ }                                     // choc : coup sourd + raclement
  if (muted) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .18); g.gain.setValueAtTime(.3 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .28);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .3);
    const n = noiseSrc(), f = AC.createBiquadFilter(), ng = AC.createGain(); f.type = 'bandpass'; f.frequency.value = 1500; ng.gain.setValueAtTime(.14 * v, t); ng.gain.exponentialRampToValueAtTime(.001, t + .16);
    n.connect(f).connect(ng).connect(AC.destination); n.stop(t + .2); } catch (e) { /* pas de son */ }
}
function engineOff() { if (!engine) return; const e = engine; engine = null;
  try { e.out.gain.setTargetAtTime(0, AC.currentTime, .08); setTimeout(() => { [...e.o, e.lfo, e.tyre.n, e.wind.n, e.crowd.n].forEach(x => { try { x.stop(); } catch (_) { /* déjà arrêté */ } }); e.out.disconnect(); }, 500); } catch (x) { /* rien */ } }

/* ---------- écrans ---------- */
function show(id) { ['rSetup', 'rPilot', 'rPaused', 'rEnd', 'rMulti'].forEach(x => { q(x).hidden = x !== id; }); }
function paintSetup() {
  q('rName').textContent = TRK.name; q('rTitle').textContent = TRK.title;
  q('rSpec').textContent = `${TRK.km.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km · ${R.laps} tour${R.laps > 1 ? 's' : ''} · ${Math.round(DIFF[R.diff].vmax * TRK.speed * 3.6)} km/h · ${TRK.note}`;
  q('rTracks').innerHTML = TRACKS.map((t, k) => `<button data-k="${k}" aria-pressed="${k === R.track}"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="${t.path}"/></svg><span><b>${t.name}</b><small>${t.km.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km</small></span></button>`).join('');
  q('rDiff').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === R.diff));
  q('rLaps').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === R.laps));
  q('rWx').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === R.wx));
  q('rCtl').hidden = !(TILT_OK && matchMedia('(pointer: coarse)').matches);
  q('rMode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === MODE));
  q('rTraf').hidden = MODE === 'champ'; q('rTraf').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === +R.traffic));
  q('rCtl').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === R.ctl));
  const b = bestOf(); q('rBest').textContent = b ? `Record sur ce circuit : ${fmtT(b)}` : 'Pas encore de record sur ce circuit';
}
function paintPilots() {
  q('rGrid').innerHTML = PILOTS.map((p, i) => `<button data-i="${i}" aria-pressed="${i === R.pilot}"><i style="background:${p.body};border-color:${p.acc}"></i>${p.n}</button>`).join('');
  const p = PILOTS[R.pilot]; q('rPrev').innerHTML = kartSVG(p, 'big'); q('rPrevName').textContent = p.n; q('rPrevDesc').textContent = p.d;
}
function overviewTrack(d = 1600) {
  const ll = LINE.geometry.coordinates, b = ll.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [180, 90, -180, -90]);
  map.setPadding(innerWidth > 900 ? { top: 110, bottom: 60, left: 470, right: 60 } : { top: 80, bottom: 360, left: 20, right: 20 });   // le circuit reste à côté du panneau, même quand la caméra tourne
  map.fitBounds(b, { padding: 10, pitch: 52, bearing: 0, duration: d });
  map.once('idle', remember);
}
/* écran de départ : la caméra tourne lentement autour du circuit, comme une vue de présentation */
let orbitRaf = 0;
function orbit(on) {
  cancelAnimationFrame(orbitRaf); orbitRaf = 0; if (!on) return;
  let last = 0;
  const go = t => { orbitRaf = requestAnimationFrame(go); const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
    if (q('rSetup').hidden || userTouched || map.isMoving() || document.hidden) return;
    map.setBearing(map.getBearing() + dt * 3); };
  orbitRaf = requestAnimationFrame(go);
}
function selectTrack(k) { if (k === R.track || !TRACKS[k]) return; useTrack(k); saveSet(); addTrack(); paintSetup(); overviewTrack(); }
const saved = {};
function freeMap(on) { ['dragPan', 'scrollZoom', 'dragRotate', 'touchZoomRotate', 'doubleClickZoom', 'keyboard'].forEach(h => map[h][on ? 'enable' : 'disable']()); }
function stopAll() { cancelAnimationFrame(raf); raf = 0; engineOff(); fireworks(false); if (S) { clearTimeout(S.cd); clearTimeout(S.helpT); } ptr.on = false; Object.keys(keys).forEach(k => { keys[k] = 0; }); }
function hide3d() { if (R3) R3.hide(); document.body.classList.remove('r3d'); }
function toSetup() {                                    // retour à l'écran de choix (la carte montre le circuit)
  CH = null; stopAll(); hide3d(); S = null; busy = false; document.body.classList.remove('driving');
  q('rHud').hidden = true; q('rCount').className = 'r-count'; q('rMe').innerHTML = ''; q('rSprites').innerHTML = '';
  map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); freeMap(true);
  show('rSetup'); paintSetup(); overviewTrack(); userTouched = false; orbit(true);
}
function enter() {
  if (!mapReady) {                                      // carte pas encore chargée : on attend, puis on entre
    if (!enter.wait) { enter.wait = true; toast('Chargement de la carte…', '', 2000); map.once('load', () => setTimeout(() => { enter.wait = false; enter(); }, 60)); }
    return;
  }
  SFX.click(); $('menu').hidden = true; $('end').hidden = true; homeOff();
  G.mode = 'race'; G.spin = false; G.locked = true;
  saved.traffic = traffic; traffic = false; cars = []; drawCars();
  vis(['com-label', ...COM_LAYERS, 'grid', 'grid-label', 'city-glow', 'city-line'], false);
  document.body.classList.add('racing');
  addTrack(); realHeights(true); ui.hidden = false;
  toSetup();
}
function leave() {
  CH = null; mpLeave(); unlandscape(); document.body.classList.remove('rot-ok');
  orbit(false); stopAll(); hide3d(); S = null; busy = false; ui.hidden = true; document.body.classList.remove('racing', 'driving');
  removeTrack(); realHeights(false); map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); freeMap(true);
  traffic = saved.traffic !== false; vis(['grid', 'grid-label', 'city-glow', 'city-line'], true);
}
function goHome() { leave(); userTouched = false; showMenu(); }
const portraitBlock = () => matchMedia('(orientation: portrait) and (pointer: coarse)').matches && !document.body.classList.contains('rot-ok');
function landscape() {                                    // Android : plein écran à l'horizontale (l'iPhone ne le permet pas : il affiche l'écran « Tournez »)
  if (!matchMedia('(pointer: coarse)').matches) return;
  const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
  try { const p = fs && !document.fullscreenElement ? fs.call(el, { navigationUI: 'hide' }) : null;
    Promise.resolve(p).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => { /* refusé : l'écran « Tournez » prend le relais */ }); } catch (e) { /* rien */ }
}
function unlandscape() { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* rien */ }
  try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { /* rien */ }); } catch (e) { /* rien */ } }
function launch() {
  if (window.AQ_EV) AQ_EV('course', { circuit: TRK.id, ambiance: R.wx, en_ligne: MP ? 1 : 0 });
  landscape();
  if (MP && MP.done) mpLeave();
  if (busy) return; busy = true; stopAll(); saveSet(); show(null); q('rHud').hidden = true;
  const c = q('rCount'); c.innerHTML = 'Préparation du circuit…<i class="r-bar"><b></b></i>'; c.className = 'r-count load';
  whenReady(() => load3d().then(() => setTimeout(() => { busy = false; if (!ui.hidden) begin(); else c.className = 'r-count'; }, 60)));
}
function begin() {
  use3d = false;
  if (R3 && R3.init(ui)) {
    try { const c = remember();
      if (!R3.built(TRK.id + R.wx) || c.b.length > R3.count() * 1.3 + 20) R3.build(TRK.id + R.wx, P, TAN, HALF, CURVE, c.b, c.w, { title: "Grand Prix d'Abidjan", sub: TRK.title, wx: R.wx, open: TRK.open, lm: TRK.lm && { dome: toXY(TRK.lm.dome), plaza: toXY(TRK.lm.plaza) } });
      use3d = true; } catch (e) { console.warn('Décor 3D indisponible', e); use3d = false; R3.hide(); }                // décor impossible à construire : on joue sur la carte
  }
  newRace();
  if (!use3d) return go();
  /* décor prêt : on prépare l'affichage petit à petit (barre de progression), puis la course démarre sans à-coup */
  R3.setup([PILOTS[R.pilot], ...S.ai.map(a => PILOTS[a.p])], BOXES.map(boxXY), S.tr.map(t => t.kind));
  const race = S, bar = q('rCount').querySelector('b'); busy = true;
  R3.warm(k => { if (bar) bar.style.transform = 'scaleX(' + k.toFixed(3) + ')'; }, () => { if (S !== race) return; busy = false; if (ui.hidden) { q('rCount').className = 'r-count'; return; } go(); });
}
function go() {
  q('rCount').className = 'r-count';
  document.body.classList.add('driving'); document.body.classList.toggle('r3d', use3d);
  if (!use3d) setupSprites();
  q('rMini').innerHTML = `<path d="${TRK.path}" class="mini-trk"/><path d="${TRK.path}" class="mini-in"/><g id="rMiniDots">${'<circle r="2.4" class="mini-ai"/>'.repeat(S.ai.length)}<circle r="4.2" class="mini-me"/></g>`;
  q('rMiniName').textContent = TRK.name; q('rLast').textContent = ''; q('rHelp').classList.remove('hide');
  q('rView').hidden = !use3d;
  q('rView').setAttribute('aria-pressed', String(R.hood === true));
  q('rHud').hidden = false; paintItem();
  q('rTouch').hidden = !(matchMedia('(pointer: coarse)').matches || innerWidth < 900);
  tilt.on = !q('rTouch').hidden && R.ctl === 'incliner' && TILT_OK; tilt.ax = 0; tilt.last = 0; document.body.classList.toggle('r-tilt', tilt.on);
  if (tilt.on) setTimeout(() => { if (tilt.on && !tilt.last) { tilt.on = false; document.body.classList.remove('r-tilt'); msg('Inclinaison indisponible : boutons activés', 2500); } }, 2500);
  freeMap(false); orbit(false);
  S.last = 0; raf = requestAnimationFrame(loop); engineOn();
  S.helpT = setTimeout(() => q('rHelp').classList.add('hide'), 12000);
  // feux de départ : trois rouges, puis vert
  const lights = q('rLights'); let n = 0;
  const tick = () => { if (!S) return;
    if (n < 3) { n++; lights.className = 'h-lights show l' + n; beep([440], .15, 'square', .05); S.cd = setTimeout(tick, 850); }
    else { lights.className = 'h-lights show go'; beep([880, 1320], .14, 'square', .05); S.started = true; S.t0 = S.now = performance.now(); S.me.lapStart = S.t0; msg('Partez !', 900); cheer(2.2);
      S.cd = setTimeout(() => { lights.className = 'h-lights'; }, 1200); } };
  S.lights = delay => { S.lights = null; if (MP) msg('', 1); lights.className = 'h-lights show'; S.cd = setTimeout(tick, Math.max(0, delay)); };
  if (MP && MP.started) { msg('En attente des autres joueurs…', 60000); mpReady(); } else S.lights(700);
}
function pause(on) {
  if (!S || S.over || busy) return;
  if (on) { if (S.paused) return; S.paused = true; S.pauseAt = performance.now(); engineOff(); clearTimeout(S.cd); ptr.on = false; show('rPaused'); return; }
  if (!S.paused) return;
  if (!S.started) { launch(); return; }                 // pause pendant les feux : on reprend le départ
  const d = performance.now() - S.pauseAt; S.t0 += d; S.me.lapStart += d; S.ai.forEach(a => { if (a.fin) a.fin += d; });
  S.paused = false; show(null); engineOn();
}
function finish() {
  S.over = true; engineOff(); cheer(3.5);
  const me = S.me, total = me.fin - S.t0;
  // temps des adversaires (estimé pour ceux qui n'ont pas encore passé la ligne)
  if (MP && MP.started) { mpSend(me); MP.done = true; }
  const rows = S.ai.map(a => ({ id: a.p, n: a.name || PILOTS[a.p].n, t: a.fin ? a.fin - S.t0 : total + (R.laps * L - a.dist) / Math.max(8, a.v * .95) * 1000, me: false }));
  rows.push({ id: R.pilot, n: PILOTS[R.pilot].n, t: total, me: true }); rows.sort((a, b) => a.t - b.t);
  const rank = rows.findIndex(r => r.me) + 1, best = bestOf(), record = !best || total < best;
  if (record) { try { localStorage.setItem(bestKey(), Math.round(total)); } catch (e) { /* rien */ } }
  q('rEndKick').textContent = `Grand Prix d'Abidjan · ${TRK.title} · ${R.diff === 'facile' ? 'Facile' : 'Normal'}${record ? ' · nouveau record' : ''}`;
  q('rEndTitle').textContent = rank === 1 ? 'Victoire !' : `${rank}e place`;
  q('rResults').innerHTML = rows.map((r, i) => `<li class="${r.me ? 'me' : ''}"><b>${i + 1}</b><span>${r.n}${r.me ? ' (toi)' : ''}</span><em>${fmtT(r.t)}</em></li>`).join('');
  q('rEndBest').textContent = `Tes tours : ${me.lapT.map(fmtT).join(' · ')}${best && !record ? ` · record ${fmtT(best)}` : ''}`;
  beep(rank === 1 ? [523, 659, 784, 1046, 1318] : [523, 440, 392], .13);
  q('rChamp').hidden = !CH; q('rAgain').textContent = 'Rejouer';
  if (CH) { rows.forEach((r, i) => { CH.pts[r.id] = (CH.pts[r.id] || 0) + (PTS[i] || 0); }); CH.done = CH.k >= TRACKS.length - 1;
    const tab = Object.keys(CH.pts).map(id => ({ id: +id, p: CH.pts[id] })).sort((a, b) => b.p - a.p), mine = tab.findIndex(s => s.id === R.pilot) + 1;
    q('rEndKick').textContent = `Championnat · course ${CH.k + 1} sur ${TRACKS.length} · ${TRK.name}`;
    if (CH.done) q('rEndTitle').textContent = mine === 1 ? 'Champion !' : `${mine}e du championnat`;
    q('rChampList').innerHTML = tab.map((s, i) => `<li class="${s.id === R.pilot ? 'me' : ''}${CH.done && i < 3 ? ' pod' + (i + 1) : ''}"><b>${i + 1}</b><span>${PILOTS[s.id].n}${s.id === R.pilot ? ' (toi)' : ''}</span><em>${s.p} pts</em></li>`).join('');
    q('rAgain').textContent = CH.done ? 'Nouveau championnat' : `Course suivante : ${TRACKS[CH.k + 1].name}`;
    if (CH.done && mine === 1) fireworks(true); }
  if (rank === 1 && (!CH || CH.done)) fireworks(true);
  setTimeout(() => { if (S && S.over) show('rEnd'); }, 1400);
}

/* ---------- feux d'artifice de la victoire (orange, blanc, vert, or) ---------- */
const fx = { cv: null, ctx: null, parts: [], rockets: [], raf: 0, until: 0, next: 0 };
function fireworks(on) {
  cancelAnimationFrame(fx.raf); fx.raf = 0; fx.parts = []; fx.rockets = [];
  if (!fx.cv) { fx.cv = document.createElement('canvas'); fx.cv.className = 'r-fx'; ui.appendChild(fx.cv); fx.ctx = fx.cv.getContext('2d'); }
  if (on && matchMedia('(prefers-reduced-motion: reduce)').matches) on = false;
  fx.cv.hidden = !on; if (!on) return;
  const COLS = ['#f77f00', '#ffffff', '#009e60', '#ffd36b']; let last = performance.now();
  fx.until = last + 15000; fx.next = 0;
  for (let k = 0; k < 4; k++) fx.rockets.push({ x: innerWidth * (.14 + .24 * k + Math.random() * .06), y: innerHeight, vy: -innerHeight * (.7 + Math.random() * .25), ty: innerHeight * (.1 + Math.random() * .22), col: COLS[k] });   // salve d'ouverture
  const tick = now => {
    fx.raf = requestAnimationFrame(tick);
    const W = innerWidth, H = innerHeight, c = fx.ctx, dt = Math.min(.05, (now - last) / 1000); last = now;
    if (fx.cv.width !== W || fx.cv.height !== H) { fx.cv.width = W; fx.cv.height = H; }
    c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 0, W, H);      // les traînées s'effacent peu à peu
    c.globalCompositeOperation = 'lighter';
    if (now < fx.until && now > fx.next) { fx.next = now + 260 + Math.random() * 420;                 // une fusée part
      fx.rockets.push({ x: W * (.1 + Math.random() * .8), y: H, vy: -H * (.6 + Math.random() * .3), ty: H * (.12 + Math.random() * .3), col: COLS[Math.floor(Math.random() * COLS.length)] }); }
    fx.rockets = fx.rockets.filter(r => { r.y += r.vy * dt; c.globalAlpha = .9; c.fillStyle = r.col; c.fillRect(r.x - 1.5, r.y, 3, 14);
      if (r.y > r.ty) return true;
      const n = 80 + Math.floor(Math.random() * 60), two = COLS[Math.floor(Math.random() * COLS.length)];            // elle éclate
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (70 + Math.random() * 250) * (Math.random() < .2 ? .5 : 1); fx.parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, k: .5 + Math.random() * .5, col: i % 3 ? r.col : two }); }
      beep([170 + Math.random() * 130], .09, 'triangle', .035); return false; });
    fx.parts = fx.parts.filter(p => { p.vy += 170 * dt; p.vx *= 1 - .9 * dt; p.vy *= 1 - .9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.k * dt; if (p.life <= 0) return false;
      c.globalAlpha = Math.min(1, p.life * 1.4); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 1.6 + p.life * 2.6, 0, 6.283); c.fill(); return true; });
    c.globalAlpha = 1;
    if (now > fx.until && !fx.parts.length && !fx.rockets.length) { cancelAnimationFrame(fx.raf); fx.raf = 0; fx.cv.hidden = true; }
  };
  fx.raf = requestAnimationFrame(tick);
}

/* ---------- commandes ---------- */
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', KeyZ: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left',
  ArrowRight: 'right', KeyD: 'right', Space: 'drift', ShiftLeft: 'drift', KeyE: 'item', KeyR: 'reset' };
const KEYMAP2 = { z: 'up', w: 'up', s: 'down', q: 'left', a: 'left', d: 'right', e: 'item', r: 'reset', ' ': 'drift' };
const keyOf = e => KEYMAP[e.code] || KEYMAP2[(e.key || '').toLowerCase()];
addEventListener('keydown', e => {
  if (ui.hidden) return;
  if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation();
    if (!q('rPilot').hidden) show('rSetup'); else if (S && !S.over) pause(!S.paused); return; }
  if (!q('rPilot').hidden && e.code === 'Enter') { e.preventDefault(); q('rStart').click(); return; }
  if (e.code === 'KeyV' && use3d && S && !S.paused && !q('rHud').hidden) {
    if (!e.repeat) q('rView').click();
    e.preventDefault(); return;
  }
  const k = keyOf(e); if (k && S && !S.paused) { e.preventDefault(); keys[k] = 1; }
}, true);
addEventListener('keyup', e => { const k = keyOf(e); [KEYMAP[e.code], KEYMAP2[(e.key || '').toLowerCase()]].forEach(x => { if (x && x !== 'item' && x !== 'reset') keys[x] = 0; }); if (k === 'up' || k === 'down') e.preventDefault(); });
addEventListener('blur', () => { Object.keys(keys).forEach(k => { keys[k] = 0; }); ptr.on = false; if (typeof held !== 'undefined') { held.clear(); paintHeld(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && S && S.started && !S.over) pause(true); });   // onglet caché : pause
const tBtns = [...q('rTouch').querySelectorAll('button')], held = new Map();      // doigt -> bouton sous le doigt
const paintHeld = () => { const on = new Set(held.values());
  tBtns.forEach(b => { const k = b.dataset.k, h = on.has(b); if (k === 'item' || b.classList.contains('on') === h) return; b.classList.toggle('on', h); keys[k] = h ? 1 : 0; }); };   // on ne touche qu'aux boutons qui changent (le clavier reste actif)
const btnAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest && el.closest('#rTouch button'); return b && b.dataset.k !== 'item' ? b : null; };
tBtns.forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); if (b.dataset.k === 'item') { keys.item = 1; b.classList.add('on'); return; }
    try { b.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } held.set(e.pointerId, b); paintHeld(); });
  b.addEventListener('pointermove', e => { if (!held.has(e.pointerId)) return; const n = btnAt(e); if (n !== held.get(e.pointerId)) { n ? held.set(e.pointerId, n) : held.set(e.pointerId, null); paintHeld(); } });
  ['pointerup', 'pointercancel'].forEach(ev => b.addEventListener(ev, e => { if (b.dataset.k === 'item') { b.classList.remove('on'); return; } held.delete(e.pointerId); paintHeld(); })); });
/* souris ou doigt sur l'écran : on accélère, et le kart tourne vers le côté visé */
const steerEl = q('rSteer'), aim = e => { const a = Math.max(-1, Math.min(1, (e.clientX / innerWidth - .5) * 2.6)); ptr.ax = Math.abs(a) < .08 ? 0 : a; };
steerEl.addEventListener('pointerdown', e => { if (!S || S.paused || S.over) return; e.preventDefault(); ptr.on = true; aim(e); try { steerEl.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } });
steerEl.addEventListener('pointermove', e => { if (ptr.on) aim(e); });
['pointerup', 'pointercancel'].forEach(ev => steerEl.addEventListener(ev, () => { ptr.on = false; }));

q('rTracks').onclick = e => { const b = e.target.closest('button[data-k]'); if (b) { SFX.click(); selectTrack(+b.dataset.k); } };
q('rDiff').onclick = e => { const b = e.target.closest('button'); if (!b) return; R.diff = b.dataset.v; SFX.click(); saveSet(); paintSetup(); };
q('rWx').onclick = e => { const b = e.target.closest('button'); if (!b) return; R.wx = b.dataset.v; SFX.click(); saveSet(); paintSetup(); };
q('rCtl').onclick = e => { const b = e.target.closest('button'); if (!b) return; R.ctl = b.dataset.v; SFX.click(); saveSet(); paintSetup(); if (R.ctl === 'incliner') tiltAsk(); };
q('rLaps').onclick = e => { const b = e.target.closest('button'); if (!b) return; R.laps = +b.dataset.v; SFX.click(); saveSet(); paintSetup(); };
q('rNext').onclick = () => { SFX.click(); paintPilots(); show('rPilot'); };
q('rQuit').onclick = goHome;
q('rGrid').onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; R.pilot = +b.dataset.i; SFX.click(); paintPilots(); };
q('rBack').onclick = () => { SFX.click(); show('rSetup'); };
q('rStart').onclick = () => { SFX.click(); if (R.ctl === 'incliner') tiltAsk(); if (MODE === 'champ') champStart(); else CH = null; launch(); };
q('rTraf').onclick = e => { const b = e.target.closest('button'); if (!b) return; R.traffic = +b.dataset.v; SFX.click(); saveSet(); paintSetup(); };
q('rMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; MODE = b.dataset.v; SFX.click(); paintSetup(); };
q('rView').onclick = () => {
  R.hood = R.hood !== true;
  q('rView').setAttribute('aria-pressed', String(R.hood));
  saveSet();
};
q('rPauseBtn').onclick = () => pause(true);
q('rResetBtn').onclick = () => respawn();
q('rResume').onclick = () => pause(false);
q('rRestart').onclick = launch;
q('rExit').onclick = toSetup;
q('rAgain').onclick = () => { SFX.click(); if (CH) { if (CH.done) champStart(); else { CH.k++; selectTrack(CH.k); } } launch(); };
q('rOther').onclick = () => { SFX.click(); toSetup(); };
q('rHome').onclick = goHome;
if (raceBtn) raceBtn.onclick = enter;                                  // le bouton « Course » de l'accueil
$('homeBtn').addEventListener('click', () => { if (!ui.hidden) leave(); }, true);
const homeBest = () => { const e = q('best-race'); if (e) e.textContent = `${TRACKS.length} circuits · ${TRACKS.map(t => t.name).join(', ')}`; };
homeBest();
/* ---------- multijoueur en ligne (Firebase Realtime Database) ----------
   rooms/CODE : réglages de l'hôte, players/{uid} : nom + pilote, pos/{uid} : position sur la piste (10 fois par seconde) */
const MPC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', mpEsc = t => String(t).replace(/[<>&"]/g, '');
const mpMsg = t => { q('mpMsg').textContent = t || ''; };
const mpOrder = () => Object.entries(MP.players || {}).sort((a, b) => (a[1].j || 0) - (b[1].j || 0) || (a[0] < b[0] ? -1 : 1));
const mpSend = me => MP.ref.child('pos/' + MP.uid).set({ d: +me.dist.toFixed(2), l: +me.lat.toFixed(2), v: +me.v.toFixed(2), f: me.fin ? 1 : 0, ft: me.fin ? Math.round(me.fin - S.t0) : 0 }).catch(() => { /* réseau */ });
async function mpDb() {
  for (let i = 0; i < 100 && !(window.firebase && firebase.apps && firebase.apps.length); i++) await new Promise(r => setTimeout(r, 100));
  if (!window.firebase || !firebase.apps.length) throw new Error('Connexion indisponible');
  if (!firebase.database) await new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js'; sc.onload = ok; sc.onerror = () => ko(new Error('Connexion indisponible')); document.head.appendChild(sc); });
  const u = firebase.auth && firebase.auth().currentUser; if (!u) throw new Error('Connectez-vous pour jouer en ligne');
  return { db: firebase.database(), u };
}
async function mpEnter(code, create) {
  if (mpEnter.busy) return; mpEnter.busy = true; mpMsg('Connexion…');
  try {
    const { db, u } = await mpDb();
    if (create) { code = Array.from({ length: 5 }, () => MPC[Math.floor(Math.random() * MPC.length)]).join('');
      await db.ref('rooms/' + code).set({ host: u.uid, track: R.track, laps: R.laps, wx: R.wx, diff: R.diff, state: 'lobby' }); }
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 5) throw new Error('Le code fait 5 caractères');
    const ref = db.ref('rooms/' + code), snap = await ref.once('value');
    if (!snap.exists()) throw new Error('Partie introuvable : vérifiez le code');
    const room = snap.val(); if (room.state !== 'lobby') throw new Error('Cette course a déjà commencé');
    if (Object.keys(room.players || {}).length >= 8 && !(room.players || {})[u.uid]) throw new Error('Partie complète (8 joueurs)');
    mpLeave(); CH = null;
    if (TRACKS[room.track]) selectTrack(room.track);
    Object.assign(R, { laps: room.laps || 2, wx: room.wx || 'jour', diff: room.diff || 'normal' });
    MP = { code, ref, uid: u.uid, host: room.host === u.uid, room, players: room.players || {}, remote: {}, sent: 0 };
    const mine = ref.child('players/' + u.uid);
    await mine.set({ n: (u.displayName || (u.email || 'Joueur').split('@')[0]).split(' ')[0].slice(0, 14), p: R.pilot, j: firebase.database.ServerValue.TIMESTAMP });
    mine.onDisconnect().remove(); ref.child('pos/' + u.uid).onDisconnect().remove(); if (MP.host) ref.onDisconnect().remove();
    ref.child('players').on('value', x => { if (!MP) return; MP.players = x.val() || {}; mpPaint(); mpHostGo(); });
    ref.child('state').on('value', x => { if (!MP) return; const st = x.val();
      if (st === null) { if (!S || !S.started) { mpLeave(); mpMsg("L'hôte a fermé la partie."); if (S && S.lights) S.lights(700); } return; }
      if (st === 'go' && !MP.started) { MP.started = true; launch(); } });
    ref.child('startAt').on('value', x => { if (!MP) return; MP.startAt = x.val(); mpSync(); });
    db.ref('.info/serverTimeOffset').on('value', x => { if (MP) MP.off = x.val() || 0; });
    const pos = x => { if (MP && x.key !== MP.uid) MP.remote[x.key] = { ...x.val(), rx: Date.now() }; };
    ref.child('pos').on('child_added', pos); ref.child('pos').on('child_changed', pos);
    q('mpStart').hidden = true; q('mpLobby').hidden = false; mpMsg('');
    q('mpShow').textContent = code;
    q('mpShare').href = 'https://wa.me/?text=' + encodeURIComponent(`Viens me défier au Grand Prix d'Abidjan ! Code : ${code}\n${location.origin}/defi.html?c=${code}`);
    q('mpInfo').textContent = `${TRK.title} · ${R.laps} tour${R.laps > 1 ? 's' : ''} · ${{ jour: 'Jour', nuit: 'Nuit', pluie: 'Pluie' }[R.wx] || 'Jour'}`;
    mpPaint();
  } catch (e) { mpMsg(e && e.code === 'PERMISSION_DENIED' ? 'Accès refusé par la base : les règles Firebase ne sont pas encore en place.' : (e && e.message) || 'Connexion impossible'); }
  mpEnter.busy = false;
}
function mpPaint() {
  if (!MP) return; const list = mpOrder();
  q('mpList').innerHTML = list.map(([k, p]) => `<li>${mpEsc(p.n)}${k === MP.room.host ? ' · hôte' : ''}${k === MP.uid ? ' (toi)' : ''}</li>`).join('');
  q('mpGo').hidden = !MP.host; q('mpGo').disabled = list.length < 2; q('mpGo').textContent = list.length < 2 ? 'En attente des joueurs…' : `Lancer la course (${list.length} joueurs)`;
  q('mpWait').hidden = MP.host;
}
/* départ commun : chaque joueur dit « prêt » quand son circuit est chargé ; l'hôte attend tout le monde (20 s au plus)
   puis inscrit l'heure du serveur ; chacun lance les feux 1,5 s après cette heure, sur sa propre horloge recalée */
function mpReady() { if (!MP) return; MP.readyAt = Date.now(); MP.ref.child('players/' + MP.uid + '/r').set(1).catch(() => { /* réseau */ });
  clearTimeout(MP.waitT); MP.waitT = setTimeout(() => mpHostGo(true), 20000); mpSync(); mpHostGo(); }
function mpHostGo(force) {
  if (!MP || !MP.host || !MP.started || MP.startAt || !MP.readyAt) return;
  if (!force && !mpOrder().every(([, p]) => p.r)) return;
  MP.startAt = -1; MP.ref.child('startAt').set(firebase.database.ServerValue.TIMESTAMP).catch(() => { MP.startAt = 0; });
}
function mpSync() {
  if (!MP || !(MP.startAt > 0) || !S || !S.lights) return; clearTimeout(MP.waitT);
  S.lights(MP.startAt + (MP.off || 0) + 1500 - Date.now());
}
function mpLeave() {
  if (!MP) return; const m = MP; MP = null; clearTimeout(m.waitT);
  try { m.ref.child('players').off(); m.ref.child('state').off(); m.ref.child('pos').off(); m.ref.child('startAt').off(); m.ref.root.child('.info/serverTimeOffset').off();
    if (m.host && !m.started) m.ref.remove(); else { m.ref.child('players/' + m.uid).remove(); m.ref.child('pos/' + m.uid).remove(); } } catch (e) { /* réseau */ }
  q('mpStart').hidden = false; q('mpLobby').hidden = true;
}
q('rRotOk').onclick = () => { SFX.click(); document.body.classList.add('rot-ok'); };
q('rMultiBtn').onclick = () => { SFX.click(); mpMsg(''); show('rMulti'); };
q('mpCreate').onclick = () => { SFX.click(); mpEnter(null, true); };
q('mpJoin').onclick = () => { SFX.click(); mpEnter(q('mpCode').value, false); };
q('mpCode').onkeydown = e => { if (e.key === 'Enter') q('mpJoin').click(); };
q('mpGo').onclick = () => { if (!MP || !MP.host || mpOrder().length < 2) return; SFX.click(); MP.ref.child('state').set('go'); };
q('mpBack').onclick = () => { SFX.click(); mpLeave(); mpMsg(''); paintSetup(); show('rSetup'); };
// lien d'invitation : #carte&course=CODE
{ const code = (location.hash.match(/course=([A-Za-z0-9]{5})/) || [])[1];
  if (code) { history.replaceState(null, '', location.pathname + location.search + '#carte');
    const go = () => { enter(); setTimeout(() => { show('rMulti'); q('mpCode').value = code.toUpperCase(); mpEnter(code, false); }, 900); };
    const auth = () => (window.AQ_LOGIN && !AQ_LOGIN.ok() ? AQ_LOGIN.need('jouer en ligne', go) : go());
    if (typeof mapReady !== 'undefined' && mapReady) setTimeout(auth, 600); else map.once('load', () => setTimeout(auth, 900)); } }
addEventListener('race3d-lost', () => { if (S && S.started && !S.over) pause(true); });   // la carte graphique a décroché : on met en pause
window.AQRace = { state: () => S, tracks: TRACKS, select: selectTrack, info: () => ({ track: TRK.id, km: +(L / 1000).toFixed(2), buildings: (cache[TRK.id] || { b: [] }).b.length, water: (cache[TRK.id] || { w: [] }).w.length, use3d, fx: fx.parts.length + fx.rockets.length }), get L() { return L; }, get P() { return P; }, get TAN() { return TAN; }, headOf };
})();
