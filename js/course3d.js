/* =====================================================================
   COURSE · rendu 3D (Three.js)
   Un vrai décor 3D autour du circuit du Plateau : route goudronnée,
   trottoirs pavés, barrières aux couleurs ivoiriennes, immeubles
   (emprises OpenStreetMap, murs avec fenêtres), palmiers, lampadaires
   pavoisés, parasols, public qui agite le drapeau de la Côte d'Ivoire,
   arche de départ, ciel et nuages, karts en volume avec leur drapeau.
   La logique de course reste dans js/course.js.
   ===================================================================== */
const Race3D = (() => {
  if (typeof THREE === 'undefined') return null;
  const T = THREE, CI = [0xf77f00, 0xffffff, 0x009e60];             // orange, blanc, vert
  let renderer, scene, cam, canvas, builtId = null, nbSrc = 0, karts = [], boxes = [], me = null, flame = null, t0 = 0, waterTex = null, lastT = 0, avg = 16, tuneT = 0;
  let CURVY = [], wave = null;
  /* lumière réaliste : vraies ombres portées (sauf petits téléphones), soleil visible, ciel selon l'heure d'Abidjan */
  const SHADOW = !matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 4) >= 6;
  let WX = 'jour', stars = null, drops = null, glows = [];      // ambiance : jour, nuit ou pluie
  let sun = null, sunDisk = null; const SUN_OFF = new T.Vector3(), SUN_DIR = new T.Vector3();                                       // wave : drapeaux agités par le public
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P3 = new T.Vector3(), S1 = new T.Vector3(1, 1, 1);
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261201);

  /* ---------- effets de conduite : fumée des pneus, traces de gomme sur la route ---------- */
  let fx = null; const V3 = new T.Vector3();
  function makeFx() {
    if (fx) { fx.puffs.forEach(p => scene.remove(p.s)); scene.remove(fx.marks); fx.marks.geometry.dispose(); }
    const smokeT = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(238,236,230,.95)'); r.addColorStop(.5, 'rgba(222,220,214,.45)'); r.addColorStop(1, 'rgba(210,208,202,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const puffs = []; for (let i = 0; i < 48; i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; scene.add(sp); puffs.push({ s: sp, life: 0, vx: 0, vz: 0 }); }
    const MAXM = 800, marks = new T.InstancedMesh(new T.PlaneGeometry(.3, .75).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0x141414, transparent: true, opacity: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), MAXM);
    marks.count = 0; marks.frustumCulled = false; scene.add(marks);
    fx = { puffs, pi: 0, marks, mi: 0, MAXM, last: null, lastV: 0, pitch: 0 };
  }

  /* ---------- petites aides ---------- */
  function Buf() { return { p: [], c: [], u: [], i: [] }; }
  function quad(b, a, bb, c, d, col, uv) {           // 4 coins [x,y,z] dans l'ordre, une couleur
    const n = b.p.length / 3; [a, bb, c, d].forEach(v => { b.p.push(v[0], v[1], v[2]); b.c.push(col.r, col.g, col.b); });
    (uv || [[0, 0], [1, 0], [1, 1], [0, 1]]).forEach(q => b.u.push(q[0], q[1]));
    b.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  function mesh(b, mat) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setIndex(b.i); g.computeVertexNormals();
    return new T.Mesh(g, mat);
  }
  const V = (x, y, h = 0) => [x, h, -y];              // repère du jeu (x est, y nord) → Three (y en haut)
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
  /* drapeau de la Côte d'Ivoire : orange (côté mât), blanc, vert */
  let flagT = null, flagM = null;
  const flagTex = () => flagT || (flagT = canvasTex(96, 64, (g, w, h) => { g.fillStyle = '#f77f00'; g.fillRect(0, 0, w / 3, h); g.fillStyle = '#ffffff'; g.fillRect(w / 3, 0, w / 3, h); g.fillStyle = '#009e60'; g.fillRect(2 * w / 3, 0, w / 3 + 1, h); }));
  const flagMat = () => flagM || (flagM = new T.MeshBasicMaterial({ map: flagTex(), side: T.DoubleSide }));
  /* texture « grain » (goudron, béton) ou pavés (joints) : presque blanche, la couleur vient de la géométrie */
  function grainTex(dots, joints) {
    const t = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < dots; k++) { g.fillStyle = `rgba(${rnd() < .6 ? '30,30,30' : '255,255,255'},${(.05 + rnd() * .17).toFixed(2)})`; const s = 1 + rnd() * 2; g.fillRect(rnd() * w, rnd() * h, s, s); }
      if (joints) { g.strokeStyle = 'rgba(70,62,50,.4)'; g.lineWidth = 1.5; for (let k = 0; k <= joints; k++) { const p = k * w / joints; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); } }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  const place = (im, i, x, y, z, yaw = 0, k = 1) => { E.set(0, yaw, 0); Q.setFromEuler(E); P3.set(x, y, z); M.compose(P3, Q, new T.Vector3(k, k, k)); im.setMatrixAt(i, M); };

  /* ---------- le décor ---------- */
  function dispose() {                                 // libère la mémoire du décor précédent (changement de circuit)
    if (!scene) return;
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); });
    if (scene.background && scene.background.dispose) scene.background.dispose();
    flagT = flagM = null; waterTex = null; wave = null; stars = drops = null; glows = [];
  }
  function shadows() {
    if (!SHADOW) return;
    scene.traverse(o => { if (!o.isMesh || !o.material || o.material.isMeshBasicMaterial) return;
      o.receiveShadow = true; const b = o.isInstancedMesh ? (o.geometry.computeBoundingBox(), o.geometry.boundingBox) : new T.Box3().setFromObject(o);
      o.castShadow = b.max.y - b.min.y > .5 && b.max.y - b.min.y < 200; });                // le sol et la lagune (plats) ne portent pas d'ombre
  }
  function build(P, TAN, HALF, buildings, water, texts) {
    dispose();
    scene = new T.Scene(); karts = []; boxes = []; nbSrc = buildings.length;
    const now = new Date(), hr = now.getUTCHours() + now.getUTCMinutes() / 60;          // Abidjan = GMT
    WX = (texts && texts.wx) || 'jour'; const night = WX === 'nuit', rain = WX === 'pluie';      // ambiance choisie avant la course
    const gold = !night && !rain && ((hr >= 16.5 && hr < 19) || (hr >= 6 && hr < 8));          // lumière dorée du matin et du soir
    const SKY = night ? ['#020814', '#0b1d3a', '#22385c'] : rain ? ['#58636e', '#87929b', '#aeb6bc'] : gold ? ['#2b5c97', '#e99a5c', '#ffd7a1'] : ['#2a78cc', '#8cc4ee', '#e3eff3'];
    scene.background = canvasTex(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, SKY[0]); l.addColorStop(.6, SKY[1]); l.addColorStop(1, SKY[2]); g.fillStyle = l; g.fillRect(0, 0, w, h); });
    scene.fog = night ? new T.Fog(0x0c1830, 90, 560) : rain ? new T.Fog(0x9ca5ac, 50, 380) : new T.Fog(gold ? 0xf1c696 : 0xd8e8ef, 180, 820);
    scene.add(night ? new T.HemisphereLight(0x6f86b8, 0x141820, .34) : rain ? new T.HemisphereLight(0xd2dbe1, 0x6a675f, .66) : new T.HemisphereLight(gold ? 0xffe0bd : 0xe2efff, gold ? 0x7d6048 : 0xb3a486, gold ? .34 : .4));
    sun = night ? new T.DirectionalLight(0x9fb4ff, .32) : rain ? new T.DirectionalLight(0xdfe6ea, .28) : new T.DirectionalLight(gold ? 0xffb36e : 0xfff1d8, gold ? 1.05 : 1);
    SUN_OFF.set(gold ? -280 : -230, gold ? 110 : 230, gold ? -40 : -70); SUN_DIR.copy(SUN_OFF).normalize();
    if (SHADOW && !rain) { sun.castShadow = true; const sc = sun.shadow.camera, big = !matchMedia('(pointer: coarse)').matches;
      sun.shadow.mapSize.set(big ? 2048 : 1024, big ? 2048 : 1024); sc.left = sc.bottom = -75; sc.right = sc.top = 75; sc.near = 10; sc.far = 900; sc.updateProjectionMatrix();
      sun.shadow.bias = -.0012; sun.shadow.normalBias = .45; }
    scene.add(sun, sun.target);
    sunDisk = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, 'rgba(255,255,245,1)'); r.addColorStop(.12, 'rgba(255,250,225,1)'); r.addColorStop(.3, gold ? 'rgba(255,190,110,.55)' : 'rgba(255,245,210,.35)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }),
      transparent: true, depthWrite: false, fog: false }));
    sunDisk.scale.setScalar(night ? 55 : gold ? 230 : 170); sunDisk.visible = !rain; scene.add(sunDisk);       // la nuit : la lune
    if (night) {                                          // étoiles
      const sp = []; for (let k = 0; k < 600; k++) { const a = rnd() * 6.283, e = .15 + rnd() * 1.3, d = 1600; sp.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
      stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })); scene.add(stars);
    }
    const N = P.length, nrm = i => [TAN[i][1], -TAN[i][0]], col = h => new T.Color(h), hd = i => Math.atan2(TAN[i][0], TAN[i][1]);
    const off = (i, o, h = 0) => { i = ((i % N) + N) % N; const n = nrm(i); return V(P[i][0] + n[0] * o, P[i][1] + n[1] * o, h); };
    const xy = (i, o) => { const n = nrm(i); return [P[i][0] + n[0] * o, P[i][1] + n[1] * o]; };
    const KERB = .14;
    /* vrai si le point est à moins de d mètres de l'axe de la piste : sert à ne rien poser sur la route dans les virages serrés */
    const CELL = 24, cells = new Map();               // grille des points de la piste, pour répondre vite
    for (let i = 0; i < N; i += 2) { const k = Math.floor(P[i][0] / CELL) + ',' + Math.floor(P[i][1] / CELL); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); }
    const onTrack = (x, y, d) => { const d2 = d * d, r = Math.ceil(d / CELL), cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
      for (let a = cx - r; a <= cx + r; a++) for (let b = cy - r; b <= cy + r; b++) { const l = cells.get(a + ',' + b); if (l) for (const i of l) if ((P[i][0] - x) ** 2 + (P[i][1] - y) ** 2 < d2) return true; }
      return false; };
    /* lagune : polygones d'eau (OpenStreetMap) → surface bleue, et test « ce point est-il sur l'eau ? » (ponts) */
    const lakes = (water || []).map(w => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; w.ring.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); return { ring: w.ring, holes: w.holes || [], box: [x0, y0, x1, y1] }; });
    const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const inWater = (x, y) => lakes.some(w => x >= w.box[0] && x <= w.box[2] && y >= w.box[1] && y <= w.box[3] && inRing(x, y, w.ring) && !w.holes.some(h => inRing(x, y, h)));
    const dry = (x, y) => !inWater(x, y);
    if (lakes.length) { const wb = Buf(), wc = col(0x2c7da0);
      lakes.forEach(w => { try { const tri = T.ShapeUtils.triangulateShape(w.ring.map(p => new T.Vector2(p[0], p[1])), w.holes.map(h => h.map(p => new T.Vector2(p[0], p[1])))), n = wb.p.length / 3;
        [w.ring, ...w.holes].forEach(r => r.forEach(p => { wb.p.push(p[0], -.04, -p[1]); wb.c.push(wc.r, wc.g, wc.b); wb.u.push(p[0] / 40, p[1] / 40); })); tri.forEach(t => wb.i.push(n + t[0], n + t[1], n + t[2])); } catch (e) { /* polygone dégénéré */ } });
      waterTex = grainTex(1500); scene.add(mesh(wb, new T.MeshLambertMaterial({ vertexColors: true, map: waterTex, side: T.DoubleSide }))); }
    /* largeur du trottoir de chaque côté (réduite à l'intérieur des virages serrés pour ne pas recouvrir la route) */
    const walkW = [-1, 1].map(s => P.map((_, i) => { const e = xy(i, s * (HALF + 2.6)); if (inWater(e[0], e[1])) return 1.5;      // sur un pont : simple rebord
      for (const w of [8, 6.5, 5, 3.6, 2.4, 1.5]) { const p = xy(i, s * (HALF + w)); if (!onTrack(p[0], p[1], HALF + .9)) return w; } return 0; }));

    // sol de la ville
    // (découpé en petites dalles et placé nettement sous la route : sinon la route peut disparaître dessous)
    const gt = grainTex(2600); gt.repeat.set(900, 900);
    const cxy = P.reduce((a, p) => [a[0] + p[0] / N, a[1] + p[1] / N], [0, 0]);
    const ground = new T.Mesh(new T.PlaneGeometry(3600, 3600, 60, 60), new T.MeshLambertMaterial({ color: 0xbdb39c, map: gt, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(cxy[0], -.1, -cxy[1]); scene.add(ground);

    // route goudronnée, marquages, trottoirs pavés avec bordure
    const road = Buf(), walk = Buf(), asphalt = col(0x545862), white = col(0xf1eee4), yellow = col(0xe8b923), pave = col(0xcfc8b6), kerb = col(0xa9a497);
    for (let i = 0; i < N; i++) { const j = i + 1, v1 = i * .57, v2 = j * .57;
      quad(road, off(i, -HALF - .95, .03), off(i, HALF + .95, .03), off(j, HALF + .95, .03), off(j, -HALF - .95, .03), asphalt, [[-2.3, v1], [2.3, v1], [2.3, v2], [-2.3, v2]]);
      quad(road, off(i, -HALF + .35, .05), off(i, -HALF + .7, .05), off(j, -HALF + .7, .05), off(j, -HALF + .35, .05), white);
      quad(road, off(i, HALF - .7, .05), off(i, HALF - .35, .05), off(j, HALF - .35, .05), off(j, HALF - .7, .05), white);
      if (i % 8 < 3) [-HALF / 3, HALF / 3].forEach(o => quad(road, off(i, o - .14, .05), off(i, o + .14, .05), off(j, o + .14, .05), off(j, o - .14, .05), white));
      if (CURVY[i]) quad(road, off(i, HALF - 1.9, .045), off(i, HALF - .8, .045), off(j, HALF - .8, .045), off(j, HALF - 1.9, .045), i % 4 < 2 ? yellow : white);
      [-1, 1].forEach((s, si) => { const w1 = walkW[si][i], w2 = walkW[si][j % N]; if (!w1 || !w2) return; const a = s * (HALF + .95), b1 = s * (HALF + w1), b2 = s * (HALF + w2);
        quad(walk, off(i, a, KERB), off(i, b1, KERB), off(j, b2, KERB), off(j, a, KERB), pave, [[a / 2, i], [b1 / 2, i], [b2 / 2, j], [a / 2, j]]);
        quad(walk, off(i, a, .03), off(j, a, .03), off(j, a, KERB), off(i, a, KERB), kerb); });
    }
    for (let k = 0; k < 14; k++) for (let r = 0; r < 2; r++) { const o = -HALF + k * (2 * HALF / 14), w = 2 * HALF / 14;      // ligne de départ en damier
      quad(road, off(r, o, .06), off(r, o + w, .06), off(r + 1, o + w, .06), off(r + 1, o, .06), (k + r) % 2 ? col(0x111111) : white); }
    scene.add(mesh(road, new T.MeshStandardMaterial({ vertexColors: true, map: grainTex(3400), side: T.DoubleSide, roughness: rain ? .16 : .62, metalness: rain ? .3 : 0, color: rain ? 0x8d949a : 0xffffff })));
    scene.add(mesh(walk, new T.MeshLambertMaterial({ vertexColors: true, map: grainTex(900, 2), side: T.DoubleSide })));

    // barrières (orange / blanc / vert)
    const bar = Buf();
    for (let i = 0; i < N; i += 2) { const j = i + 2, c = col(CI[(i / 2) % 3]).multiplyScalar(.96), top = c.clone().multiplyScalar(1.04);
      [-1, 1].forEach(s => { const o1 = s * (HALF + .25), o2 = s * (HALF + .85), pb = xy(i, o2); if (onTrack(pb[0], pb[1], HALF + .2)) return;
        quad(bar, off(i, o1, .03), off(j, o1, .03), off(j, o1, .98), off(i, o1, .98), c);
        quad(bar, off(i, o2, .03), off(j, o2, .03), off(j, o2, .98), off(i, o2, .98), c);
        quad(bar, off(i, o1, .98), off(j, o1, .98), off(j, o2, .98), off(i, o2, .98), top); }); }
    scene.add(mesh(bar, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));

    // immeubles : emprises réelles, murs avec fenêtres, toits plats
    const winTex = canvasTex(256, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64);
      g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(0, 0, 256, 4);                              // dalle de béton entre deux étages
      g.fillStyle = 'rgba(0,0,0,.035)'; for (let k = 0; k < 40; k++) g.fillRect((k * 53) % 256, (k * 29) % 60, 2 + k % 5, 1); // salissures
      for (let x = 0; x < 4; x++) { const X = 12 + x * 64, Y = 15, W = 40, H = 31, kind = [0, 1, 0, 2][x];
        g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(X - 3, Y - 3, W + 6, H + 6);              // embrasure
        if (kind === 1) { g.fillStyle = '#8a5a3a'; g.fillRect(X, Y, W, H); g.fillStyle = 'rgba(0,0,0,.25)'; for (let l = Y + 3; l < Y + H; l += 4) g.fillRect(X, l, W, 1); }   // volets bois
        else { const gl = g.createLinearGradient(X, Y, X + W, Y + H); gl.addColorStop(0, '#b9d6e8'); gl.addColorStop(.45, '#6f93ad'); gl.addColorStop(1, '#2f4658'); g.fillStyle = gl; g.fillRect(X, Y, W, H);
          g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(X, Y + 10); g.lineTo(X + 14, Y); g.lineTo(X + 22, Y); g.lineTo(X, Y + 17); g.fill();   // reflet
          if (kind === 2) { g.fillStyle = '#e8d9b0'; g.fillRect(X, Y, 12, H); g.fillRect(X + W - 12, Y, 12, H); }                                                // rideaux
          g.fillStyle = '#f2efe8'; g.fillRect(X + W / 2 - 1, Y, 2, H); g.fillRect(X, Y + 12, W, 2); }                                                            // montants
        g.fillStyle = '#f4f1ea'; g.fillRect(X - 4, Y + H, W + 8, 3); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X - 4, Y + H + 3, W + 8, 2); } });            // appui
    winTex.wrapS = winTex.wrapT = T.RepeatWrapping;
    const edges = [], tanks = [];
    const edge = (a, q, h, cx, cy) => { const dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy); if (L < 3 || h < 5) return;
      let nx = dy / L, ny = -dx / L; if (nx * ((a[0] + q[0]) / 2 - cx) + ny * ((a[1] + q[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; } edges.push([a, q, h, nx, ny]); };
    const walls = Buf(), roofs = Buf(), PAL = [0xf1e3c4, 0xe7cfa6, 0xd7e3e6, 0xf0c4a8, 0xc9dcc2, 0xfaf1dc, 0xd9c9b6, 0xe9b98f, 0xbcd3e0, 0xe2d5c3];
    const SAFE = HALF + 6, near = (x, y) => onTrack(x, y, SAFE);
    const zone = new Set();                           // on ne garde que les immeubles à moins de ~400 m du circuit
    for (let i = 0; i < N; i += 8) { const cx = Math.floor(P[i][0] / 100), cy = Math.floor(P[i][1] / 100); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) zone.add((cx + a) + ',' + (cy + b)); }
    const blocked = r => { for (let i = 0; i < r.length; i++) { const a = r[i], q = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 6));
      for (let k = 0; k < n; k++) if (near(a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n)) return true; } return false; };
    buildings.forEach((b, k) => {
      const r = b.ring; if (r.length < 3 || !zone.has(Math.floor(r[0][0] / 100) + ',' + Math.floor(r[0][1] / 100)) || blocked(r)) return;
      const h = Math.max(5, b.h), c = col(PAL[k % PAL.length]), roof = c.clone().multiplyScalar(.8); let u = 0;
      let cx = 0, cy = 0; r.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= r.length; cy /= r.length;
      r.forEach((q, i) => edge(q, r[(i + 1) % r.length], h, cx, cy)); if (rnd() < .55) tanks.push([cx + (rnd() - .5) * 2, cy + (rnd() - .5) * 2, h, 0, 1]);
      for (let i = 0; i < r.length; i++) { const a = r[i], q = r[(i + 1) % r.length], len = Math.hypot(q[0] - a[0], q[1] - a[1]); if (len < .3) continue;
        const u2 = u + len / 10, v2 = h / 3.4;
        quad(walls, V(a[0], a[1], 0), V(q[0], q[1], 0), V(q[0], q[1], h), V(a[0], a[1], h), c, [[u, 0], [u2, 0], [u2, v2], [u, v2]]); u = u2; }
      try { const tri = T.ShapeUtils.triangulateShape(r.map(q => new T.Vector2(q[0], q[1])), []); const n = roofs.p.length / 3;
        r.forEach(q => { roofs.p.push(q[0], h, -q[1]); roofs.c.push(roof.r, roof.g, roof.b); roofs.u.push(0, 0); }); tri.forEach(t => roofs.i.push(n + t[0], n + t[1], n + t[2])); } catch (e) { /* emprise dégénérée */ }
    });
    /* façades ajoutées le long de la piste, là où la carte n'a pas d'immeuble : une vraie rue de ville */
    const rg = new Set(); buildings.forEach(b => { let x = 0, y = 0; b.ring.forEach(q => { x += q[0]; y += q[1]; }); rg.add(Math.floor(x / b.ring.length / 16) + ',' + Math.floor(y / b.ring.length / 16)); });
    const hasReal = (x, y) => { const cx = Math.floor(x / 16), cy = Math.floor(y / 16); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (rg.has((cx + a) + ',' + (cy + b))) return true; return false; };
    const FAC = [0xf3e3c3, 0xe9c99a, 0xf0b98d, 0xd6e6ea, 0xf6efe0, 0xe5d3b3, 0xcfe0c8, 0xf2d0a4, 0xe8b4a0], AWN = [0xf77f00, 0x009e60, 0xd63c2e, 0x2a7fc0, 0xf2b01e, 0xffffff];
    for (let i = 0; i < N; i += 6) [-1, 1].forEach((s, si) => {
      const w = walkW[si][i]; if (w < 3.6 || rnd() < .18) return;                 // virage serré ou ruelle : pas d'immeuble
      const t = TAN[i], n = nrm(i), o1 = s * (HALF + w + .6), dep = 7 + rnd() * 4, len = 10.5 + rnd() * 2, h = 6 + rnd() * 13;
      const c0 = [P[i][0] + n[0] * o1, P[i][1] + n[1] * o1], u = [n[0] * s, n[1] * s];      // u : vers l'extérieur de la piste
      const mid = [c0[0] + u[0] * dep / 2, c0[1] + u[1] * dep / 2];
      if (!dry(mid[0], mid[1]) || hasReal(mid[0], mid[1]) || onTrack(mid[0], mid[1], HALF + w + 1)) return;
      const a = [c0[0] - t[0] * len / 2, c0[1] - t[1] * len / 2], b = [c0[0] + t[0] * len / 2, c0[1] + t[1] * len / 2];
      const r4 = [a, b, [b[0] + u[0] * dep, b[1] + u[1] * dep], [a[0] + u[0] * dep, a[1] + u[1] * dep]];
      const cc = col(FAC[Math.floor(rnd() * FAC.length)]), roof = cc.clone().multiplyScalar(.8); let uu = 0;
      const fcx = (r4[0][0] + r4[2][0]) / 2, fcy = (r4[0][1] + r4[2][1]) / 2; r4.forEach((q, k) => edge(q, r4[(k + 1) % 4], h, fcx, fcy)); if (rnd() < .6) tanks.push([fcx, fcy, h, 0, 1]);
      for (let k = 0; k < 4; k++) { const p1 = r4[k], p2 = r4[(k + 1) % 4], u2 = uu + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 10;
        quad(walls, V(p1[0], p1[1], 0), V(p2[0], p2[1], 0), V(p2[0], p2[1], h), V(p1[0], p1[1], h), cc, [[uu, 0], [u2, 0], [u2, h / 3.4], [uu, h / 3.4]]); uu = u2; }
      quad(roofs, V(r4[0][0], r4[0][1], h), V(r4[1][0], r4[1][1], h), V(r4[2][0], r4[2][1], h), V(r4[3][0], r4[3][1], h), roof);
      const ac = col(AWN[Math.floor(rnd() * AWN.length)]), e = .7;                          // auvent de boutique côté rue
      quad(roofs, V(a[0], a[1], 3.6), V(b[0], b[1], 3.6), V(b[0] - u[0] * e, b[1] - u[1] * e, 3.0), V(a[0] - u[0] * e, a[1] - u[1] * e, 3.0), ac);
    });
    const wallMat = new T.MeshLambertMaterial({ vertexColors: true, map: winTex, side: T.DoubleSide });
    if (night) { const lit = canvasTex(256, 64, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 64);
        [[0, '#ffd27a'], [2, '#fff0c8'], [3, '#ffb95c']].forEach(([x, c]) => { g.fillStyle = c; g.fillRect(12 + x * 64, 15, 40, 31); }); });
      lit.wrapS = lit.wrapT = T.RepeatWrapping; Object.assign(wallMat, { emissive: new T.Color(0xffffff), emissiveMap: lit, emissiveIntensity: .85 }); }
    scene.add(mesh(walls, wallMat));
    scene.add(mesh(roofs, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
    { const ac = [], bal = [], cap = (l, n) => { while (l.length > n) l.splice(Math.floor(rnd() * l.length), 1); return l; };
      edges.forEach(([a, q, h, nx, ny]) => { const dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy), fl = Math.floor(h / 3.4);
        for (let d = 2.5; d < L - 1.5; d += 5) for (let f = 0; f < fl; f++) { const r = rnd(), x = a[0] + dx * d / L, y = a[1] + dy * d / L;
          if (f >= 1 && r < .14) bal.push([x, y, f * 3.4, nx, ny]);
          else if (r < .36) ac.push([x + dx / L * 1.25, y + dy / L * 1.25, f * 3.4 + .55, nx, ny]); } });
      const put = (list, geo, mat) => { if (!list.length) return; const im = new T.InstancedMesh(geo, mat, list.length);
        list.forEach((e, i) => { E.set(0, Math.atan2(e[3], -e[4]), 0); Q.setFromEuler(E); P3.set(e[0], e[2], -e[1]); M.compose(P3, Q, S1); im.setMatrixAt(i, M); });
        scene.add(im); };
      cap(ac, 2600); cap(bal, 1400); cap(tanks, 700);
      put(ac, new T.BoxGeometry(.95, .62, .5).translate(0, 0, .27), new T.MeshLambertMaterial({ color: 0xe6e5df }));
      put(ac, new T.BoxGeometry(.55, .45, .02).translate(-.12, 0, .53), new T.MeshLambertMaterial({ color: 0x3b4146 }));       // grille du ventilateur
      put(bal, new T.BoxGeometry(2.6, .16, 1.15).translate(0, 0, .57), new T.MeshLambertMaterial({ color: 0xd8d0c0 }));
      put(bal, new T.BoxGeometry(2.6, .95, .07).translate(0, .55, 1.12), new T.MeshLambertMaterial({ color: 0x2e383e }));
      put(tanks, new T.CylinderGeometry(.75, .75, 1.6, 12).translate(0, .8, 0), new T.MeshLambertMaterial({ color: 0x1b1f22 }));
      put(tanks, new T.CylinderGeometry(.18, .18, .25, 8).translate(0, 1.72, 0), new T.MeshLambertMaterial({ color: 0x1b1f22 })); }

    // palmiers et arbres sur les trottoirs
    const spots = []; for (let i = 0; i < N; i += 9) [-1, 1].forEach((s, si) => { if (rnd() < .8) { const p = xy(i, s * (HALF + 3.3 + rnd() * 2.2)); if (walkW[si][i] >= 6 && !onTrack(p[0], p[1], HALF + 2.6) && dry(p[0], p[1])) spots.push([p[0], p[1], rnd()]); } });
    const trunkG = new T.CylinderGeometry(.16, .26, 1, 6), leafG = new T.ConeGeometry(1, 1, 7), ballG = new T.IcosahedronGeometry(1, 0);
    const trunks = new T.InstancedMesh(trunkG, new T.MeshLambertMaterial({ color: 0x8a6a45 }), spots.length);
    const crowns = new T.InstancedMesh(ballG, new T.MeshLambertMaterial({ color: 0x2f9d58, flatShading: true }), spots.length);
    const fronds = new T.InstancedMesh(leafG, new T.MeshLambertMaterial({ color: 0x1f8a4c, flatShading: true }), spots.length * 6);
    let fi = 0;
    spots.forEach((s, i) => { const palm = s[2] < .6, h = palm ? 6.5 + s[2] * 4 : 2.6 + s[2] * 1.5;
      M.compose(new T.Vector3(s[0], h / 2, -s[1]), Q.identity(), new T.Vector3(1, h, 1)); trunks.setMatrixAt(i, M);
      if (palm) { M.makeScale(0, 0, 0); crowns.setMatrixAt(i, M);
        for (let k = 0; k < 6; k++) { E.set(0, k * Math.PI / 3, Math.PI / 2 - .5, 'YXZ'); Q.setFromEuler(E);
          M.compose(new T.Vector3(s[0] + Math.cos(-k * Math.PI / 3) * 1.5, h + .1, -s[1] + Math.sin(-k * Math.PI / 3) * 1.5), Q, new T.Vector3(.45, 3.4, .9)); fronds.setMatrixAt(fi++, M); } }
      else { M.compose(new T.Vector3(s[0], h + 1.2, -s[1]), Q.identity(), new T.Vector3(2, 2.1, 2)); crowns.setMatrixAt(i, M); } });
    fronds.count = fi; scene.add(trunks, crowns, fronds);

    // public : pantalon, maillot, tête ; trois sur dix agitent le drapeau ivoirien
    const fans = [], FMAX = 3600;
    for (let i = 0; i < N; i++) [-1, 1].forEach((s, si) => [[1.5, 1.4, 1], [3.2, 1.6, .55]].forEach(([o, spread, kk]) => {
      if (fans.length >= FMAX || rnd() >= (i < 70 || i > N - 45 || CURVY[i] ? .85 : .5) * kk) return;
      const off = Math.min(o + rnd() * spread, walkW[si][i] - .4); if (off < 1.3) return;
      const p = xy(i, s * (HALF + off)); if (!onTrack(p[0], p[1], HALF + 1.2) && dry(p[0], p[1])) fans.push([p[0], p[1], rnd(), hd(i)]); }));
    const legs = new T.InstancedMesh(new T.CylinderGeometry(.19, .21, .82, 6).translate(0, .41, 0), new T.MeshLambertMaterial(), fans.length);
    const torsos = new T.InstancedMesh(new T.CylinderGeometry(.2, .27, .64, 6).translate(0, 1.13, 0), new T.MeshLambertMaterial(), fans.length);
    const heads = new T.InstancedMesh(new T.SphereGeometry(.19, 8, 6).translate(0, 1.62, 0), new T.MeshLambertMaterial(), fans.length);
    const shirts = [0xf77f00, 0xffffff, 0x009e60, 0xe0b84f, 0x3f8fb5, 0xc0573e, 0x7a6f9b, 0xf77f00, 0x009e60], pants = [0x1f2a33, 0x2b3a55, 0x3b2f2a, 0x4a4f55], skins = [0x5a3a22, 0x7a4f2e, 0x4a2f1c, 0x8b5a34];
    const flagged = [];
    fans.forEach((f, i) => { const k = .9 + f[2] * .22; [legs, torsos, heads].forEach(im => place(im, i, f[0], KERB, -f[1], 0, k));
      legs.setColorAt(i, col(pants[i % pants.length])); torsos.setColorAt(i, col(shirts[(i * 7) % shirts.length])); heads.setColorAt(i, col(skins[i % skins.length]));
      if ((i * 13) % 10 < 2) flagged.push([f[0] + .22, f[1], KERB + 1.25 * k, -f[3] + (i % 2 ? Math.PI / 2 : -Math.PI / 2), rnd() * 6.28]); });
    scene.add(legs, torsos, heads);
    wave = { list: flagged, stick: new T.InstancedMesh(new T.CylinderGeometry(.02, .02, 1.15, 5).translate(0, .575, 0), new T.MeshLambertMaterial({ color: 0x3a3026 }), flagged.length),
      flag: new T.InstancedMesh(new T.PlaneGeometry(.66, .44).translate(.35, .93, 0), flagMat(), flagged.length) };
    scene.add(wave.stick, wave.flag);

    // lampadaires avec le drapeau
    const lamps = []; for (let i = 6; i < N; i += 18) { const s = (i / 18 | 0) % 2 ? 1 : -1, p = xy(i, s * (HALF + 1.45)); if (!onTrack(p[0], p[1], HALF + 1.1)) lamps.push([p[0], p[1], -hd(i) + (s > 0 ? Math.PI : 0)]); }
    const steel = new T.MeshLambertMaterial({ color: 0x3d444b });
    const lampParts = [new T.InstancedMesh(new T.CylinderGeometry(.08, .12, 7.2, 6).translate(0, 3.6, 0), steel, lamps.length),
      new T.InstancedMesh(new T.BoxGeometry(1.8, .09, .09).translate(.9, 7.1, 0), steel, lamps.length),
      new T.InstancedMesh(new T.BoxGeometry(.75, .13, .3).translate(1.65, 7, 0), new T.MeshLambertMaterial({ color: 0xf4efdc, emissive: 0x6b6450 }), lamps.length),
      new T.InstancedMesh(new T.PlaneGeometry(1.3, .86).translate(.77, 5, 0), flagMat(), lamps.length)];
    lamps.forEach((l, i) => lampParts.forEach(im => place(im, i, l[0], KERB, -l[1], l[2])));
    if (night) {
      const halo = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,236,190,1)'); r.addColorStop(.25, 'rgba(255,214,140,.6)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
      const pool = new T.InstancedMesh(new T.CircleGeometry(5.5, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: halo, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), lamps.length);
      lamps.forEach((l, i) => { const hx = l[0] + Math.cos(l[2]) * 1.65, hz = -l[1] - Math.sin(l[2]) * 1.65;
        place(pool, i, hx, .1, hz); const g = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); g.position.set(hx, 6.9, hz); g.scale.setScalar(3.2); scene.add(g); });
      scene.add(pool); lampParts[2].material.emissive.setHex(0xfff1c8);
    }
    if (rain) {                                           // gouttes de pluie autour de la caméra
      const n = 1400, pos = new Float32Array(n * 6); for (let k = 0; k < n; k++) { const x = (rnd() - .5) * 90, y = rnd() * 40, z = (rnd() - .5) * 90; pos.set([x, y, z, x + .05, y - .9, z], k * 6); }
      const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(pos, 3));
      drops = new T.LineSegments(dg, new T.LineBasicMaterial({ color: 0xcfd8de, transparent: true, opacity: .45, fog: false })); drops.frustumCulled = false; scene.add(drops);
    }
    lampParts.forEach(im => scene.add(im));

    // étals sous parasol
    const stalls = []; for (let i = 90; i < N - 60; i += 11) if (rnd() < .4) { const s = rnd() < .5 ? 1 : -1, p = xy(i, s * (HALF + 3.8 + rnd() * 1.4)); if (walkW[s > 0 ? 1 : 0][i] >= 6.5 && !onTrack(p[0], p[1], HALF + 3) && dry(p[0], p[1])) stalls.push([p[0], p[1], -hd(i)]); }
    const sPoles = new T.InstancedMesh(new T.CylinderGeometry(.04, .04, 2.4, 5).translate(0, 1.2, 0), steel, stalls.length);
    const canopies = new T.InstancedMesh(new T.ConeGeometry(1.55, .6, 8).translate(0, 2.55, 0), new T.MeshLambertMaterial({ flatShading: true }), stalls.length);
    const tables = new T.InstancedMesh(new T.BoxGeometry(1.4, .8, .8).translate(0, .4, 0), new T.MeshLambertMaterial(), stalls.length);
    const cols = [0xd63c2e, 0xf2b01e, 0x2a7fc0, 0x2f9d58, 0xf77f00, 0xffffff], woods = [0x8a6a45, 0xa07a4f, 0x6f5236];
    stalls.forEach((s, i) => { [sPoles, canopies, tables].forEach(im => place(im, i, s[0], KERB, -s[1], s[2])); canopies.setColorAt(i, col(cols[i % cols.length])); tables.setColorAt(i, col(woods[i % woods.length])); });
    scene.add(sPoles, canopies, tables);

    // arche de départ pavoisée + banderoles
    const banner = (txt, bg, fg) => canvasTex(1024, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); let fs = 84; const font = () => { g.font = `italic 700 ${fs}px "Space Grotesk",Arial`; }; font();
      const m = g.measureText(txt).width; if (m > w * .9) { fs = Math.floor(fs * w * .9 / m); font(); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4); });
    const arch = new T.Group(), postM = new T.MeshLambertMaterial({ color: 0x13262f });
    [-1, 1].forEach(s => { const p = new T.Mesh(new T.BoxGeometry(.7, 7, .7), postM); p.position.set(s * (HALF + 1.3), 3.5, 0); arch.add(p);
      const mast = new T.Mesh(new T.CylinderGeometry(.05, .05, 3, 5), steel); mast.position.set(s * (HALF + 1.3), 8.6, 0); arch.add(mast);
      const f = new T.Mesh(new T.PlaneGeometry(2.3, 1.5).translate(1.2, 0, 0), flagMat()); f.position.set(s * (HALF + 1.3), 9.3, 0); arch.add(f); });
    const top = new T.Mesh(new T.BoxGeometry(2 * HALF + 3.3, 1.9, .5), [postM, postM, postM, postM,
      new T.MeshBasicMaterial({ map: banner(String(texts && texts.title || 'Grand Prix').toUpperCase(), '#f77f00', '#fff') }), new T.MeshBasicMaterial({ map: banner(String(texts && texts.sub || 'Abidjan · arrivée').toUpperCase(), '#009e60', '#fff') })]);
    top.position.y = 6.6; arch.add(top);
    arch.position.set(P[1][0], 0, -P[1][1]); arch.rotation.y = -hd(1); scene.add(arch);
    ['ALLEZ LES ÉLÉPHANTS !', 'AKWABA AU PLATEAU', 'BABI C’EST DOUX', 'CÔTE D’IVOIRE'].forEach((txt, k) => { const i = Math.floor((k + .5) * N / 4), s = k % 2 ? 1 : -1, p = xy(i, s * (HALF + 1.2));
      const m = new T.Mesh(new T.PlaneGeometry(9, 1.5), new T.MeshBasicMaterial({ map: banner(txt, k % 2 ? '#13262f' : '#fff', k % 2 ? '#ffd36b' : '#f77f00'), side: T.DoubleSide }));
      m.position.set(p[0], 2.5, -p[1]); m.rotation.y = -hd(i) - Math.PI / 2 * s; scene.add(m); });

    // nuages
    const cloudT = canvasTex(128, 64, (g) => { g.fillStyle = '#fff'; [[40, 38, 22], [64, 28, 26], [90, 38, 20], [64, 42, 30]].forEach(c => { g.beginPath(); g.arc(c[0], c[1], c[2], 0, 7); g.fill(); }); });
    for (let k = 0; k < 26; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: cloudT, transparent: true, opacity: .9, fog: false, color: WX === 'nuit' ? 0x2c3650 : WX === 'pluie' ? 0x8f979e : 0xffffff })); const a = rnd() * 6.28, d = 500 + rnd() * 700;
      s.position.set(P[0][0] + Math.cos(a) * d, 140 + rnd() * 160, -P[0][1] + Math.sin(a) * d); s.scale.set(220 + rnd() * 160, 90 + rnd() * 50, 1); scene.add(s); }
    scene.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); [sun, sun && sun.target, sunDisk, stars, drops].forEach(o => { if (o) o.matrixAutoUpdate = true; });   // le soleil suit le kart      // décor immobile : sa position n'est pas recalculée à chaque image
  }

  /* ---------- un kart en volume, avec le drapeau ivoirien ---------- */
  function kart(p) {
    const g = new T.Group(), L = (c, flat = true) => new T.MeshLambertMaterial({ color: new T.Color(c), flatShading: flat });
    const add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; g.add(m); return m; };
    const body = L(p.body), acc = L(p.acc), dark = L('#1b1f22'), metal = L('#aab2b9');
    add(new T.BoxGeometry(1.25, .34, 2.3), body, 0, .42, 0);
    add(new T.BoxGeometry(.85, .26, .9), body, 0, .44, -1.45);                        // nez
    add(new T.BoxGeometry(1.5, .1, .5), acc, 0, .36, -1.85);                          // aileron avant
    add(new T.BoxGeometry(.3, .24, 1.2), acc, -.74, .42, .05); add(new T.BoxGeometry(.3, .24, 1.2), acc, .74, .42, .05);   // pontons
    add(new T.BoxGeometry(1.7, .1, .45), acc, 0, 1.05, 1.1); add(new T.BoxGeometry(.1, .5, .1), acc, -.55, .8, 1.1); add(new T.BoxGeometry(.1, .5, .1), acc, .55, .8, 1.1);
    add(new T.BoxGeometry(.7, .5, .6), dark, 0, .78, .45);                            // siège
    const wg = new T.CylinderGeometry(.36, .36, .34, 14), hub = new T.CylinderGeometry(.15, .15, .37, 10);
    g.userData.wheels = [[-.88, -.95], [.88, -.95], [-.93, .85], [.93, .85]].map(([x, z]) => { add(hub, metal, x, .36, z, 0, Math.PI / 2); return add(wg, dark, x, .36, z, 0, Math.PI / 2); });
    add(new T.BoxGeometry(.62, .55, .42), acc, 0, .98, .2);                           // pilote
    add(new T.SphereGeometry(.36, 18, 14), L(p.helm, false), 0, 1.5, .15);
    add(new T.BoxGeometry(.5, .16, .12), dark, 0, 1.52, -.17);                        // visière
    const plate = new T.Mesh(new T.PlaneGeometry(.66, .42), new T.MeshBasicMaterial({ map: flagTex() })); plate.position.set(0, .45, 1.16); g.add(plate);   // plaque arrière
    add(new T.CylinderGeometry(.025, .025, 1.6, 5), metal, -.55, 1.6, 1.1);          // mât
    const flag = new T.Mesh(new T.PlaneGeometry(.95, .62).translate(.475, 0, 0), flagMat()); flag.position.set(-.55, 2.06, 1.1); flag.rotation.y = -Math.PI / 2; g.add(flag); g.userData.flag = flag;
    const sh = new T.Mesh(new T.CircleGeometry(1.5, 16), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .3 })); sh.rotation.x = -Math.PI / 2; sh.position.y = .07; sh.scale.set(.8, 1.25, 1); g.add(sh);
    g.scale.setScalar(1.25); return g;
  }

  return {
    ok: true,
    init(host) {
      if (renderer) return true;
      try { canvas = document.createElement('canvas'); canvas.className = 'r-3d'; canvas.hidden = true; host.prepend(canvas);
        renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(matchMedia('(pointer: coarse)').matches ? 1.5 : 1.75, devicePixelRatio || 1));
        renderer.shadowMap.enabled = SHADOW; renderer.shadowMap.type = T.PCFSoftShadowMap;
        // si la carte graphique décroche, on prévient la course (pause) et le décor sera reconstruit
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); builtId = null; dispatchEvent(new Event('race3d-lost')); }); }
      catch (e) { renderer = null; if (canvas) canvas.remove(); return false; }
      cam = new T.PerspectiveCamera(68, innerWidth / innerHeight, .3, 2200);
      addEventListener('resize', () => this.resize()); return true;
    },
    resize() { if (!renderer) return; renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); },
    built: id => builtId === id,
    count: () => nbSrc,
    build(id, P, TAN, HALF, curve, buildings, water, texts) { CURVY = curve.map(c => c > .5); builtId = null; build(P, TAN, HALF, buildings, water, texts); shadows(); builtId = id; },
    /** place les karts : pilots = [joueur, ...adversaires] ; boxPos = positions [x, y] des bonus */
    setup(pilots, boxPos) {
      karts.forEach(k => scene.remove(k)); boxes.forEach(b => scene.remove(b));
      karts = pilots.map(p => { const k = kart(p); scene.add(k); return k; }); me = karts[0];
      if (SHADOW) karts.forEach(k => k.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; else if (o.isMesh && o.material.transparent && o.material.color && o.material.color.getHex() === 0) o.visible = false; }));
      flame = new T.Mesh(new T.ConeGeometry(.35, 1.6, 8), new T.MeshBasicMaterial({ color: 0xffa62b, transparent: true, opacity: .9 })); flame.rotation.x = Math.PI / 2; flame.position.set(0, .5, 1.9); flame.visible = false; me.add(flame);
      if (WX === 'nuit') { const beam = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(.3, 'rgba(255,248,215,.5)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
        karts.forEach(k => [-.55, .55].forEach(x => { const h = new T.Sprite(new T.SpriteMaterial({ map: beam, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); h.position.set(x, .55, -1.25); h.scale.setScalar(.9); k.add(h); }));
        const spot = new T.SpotLight(0xfff3d6, 2.4, 70, .55, .6, 1); spot.position.set(0, 1, -1); spot.target.position.set(0, 0, -22); me.add(spot, spot.target); }
      const mat = new T.MeshLambertMaterial({ color: 0xffc93c, emissive: 0xb86a00, emissiveIntensity: .55, flatShading: true });
      boxes = boxPos.map(p => { const b = new T.Mesh(new T.BoxGeometry(1.5, 1.5, 1.5), mat); b.position.set(p[0], 1.4, -p[1]); scene.add(b); return b; });
      makeFx();
      this.resize(); canvas.hidden = false; t0 = performance.now(); lastT = 0; avg = 16; tuneT = t0;
    },
    hide() { if (canvas) canvas.hidden = true; },
    /** une image : st = { me:{x,y,h,v,steer,drift,boost}, cam, ai:[{x,y,h,v}], boxes:[visible ?], vmax } */
    frame(st) {
      const t = (performance.now() - t0) / 1000;
      if (waterTex) { waterTex.offset.x = t * .012; waterTex.offset.y = t * .007; }       // la lagune scintille
      const put = (k, o, roll, i) => { k.position.set(o.x, 0, -o.y); k.rotation.set(0, -o.h, roll || 0);
        k.userData.wheels.forEach(w => { w.rotation.x += o.v * .03; });
        k.userData.flag.rotation.y = -Math.PI / 2 + Math.sin(t * 11 + i * 1.7) * (.1 + .28 * Math.min(1, o.v / st.vmax)); };
      put(me, st.me, -(st.me.drift ? st.me.drift * .16 : st.me.steer * .07) * Math.min(1, st.me.v / 12), 0);
      me.rotation.y = -st.me.h - (st.me.drift ? st.me.drift * .35 : st.me.steer * .08);
      flame.visible = st.me.boost > 0; flame.scale.setScalar(.8 + Math.random() * .5);
      st.ai.forEach((a, i) => put(karts[i + 1], a, 0, i + 1));
      if (fx) {
        const dt = Math.min(.05, lastT ? (performance.now() - lastT) / 1000 : .016);
        const slide = st.me.v > 4 && (st.me.drift || (Math.abs(st.me.steer) > .6 && st.me.v > st.vmax * .55));
        me.updateMatrixWorld();
        if (slide) {
          const rl = me.localToWorld(V3.set(-.93, 0, .85)).clone(), rr = me.localToWorld(V3.set(.93, 0, .85)).clone();
          if (!fx.last || fx.last.distanceTo(rl) > .55) {                       // une trace de gomme tous les 55 cm
            E.set(0, me.rotation.y, 0); Q.setFromEuler(E);
            [rl, rr].forEach(p => { P3.set(p.x, .07, p.z); M.compose(P3, Q, S1); fx.marks.setMatrixAt(fx.mi, M); fx.mi = (fx.mi + 1) % fx.MAXM; fx.marks.count = Math.min(fx.MAXM, fx.marks.count + 1); });
            fx.marks.instanceMatrix.needsUpdate = true; fx.last = rl; }
          if (Math.random() < .75) { const p = fx.puffs[fx.pi]; fx.pi = (fx.pi + 1) % fx.puffs.length; const w = Math.random() < .5 ? rl : rr;
            p.s.position.set(w.x, .35, w.z); p.life = 1; p.s.visible = true; p.s.material.color.setHex(st.me.charge > 1.6 ? 0xff9a2e : st.me.charge > .7 ? 0x62bfff : 0xffffff); /* bleu : mini-turbo prêt, orange : super turbo */ p.vx = (Math.random() - .5) * 1.4; p.vz = (Math.random() - .5) * 1.4; }
        } else fx.last = null;
        fx.puffs.forEach(p => { if (p.life <= 0) return; p.life -= dt * 1.2; if (p.life <= 0) { p.s.visible = false; return; }
          const a = 1 - p.life; p.s.scale.setScalar(.7 + a * 3.4); p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y += dt * 1.1; p.s.material.opacity = .6 * p.life; });
        // le kart se cabre en accélérant et plonge du nez au freinage
        const acc = (st.me.v - fx.lastV) / Math.max(dt, .001); fx.lastV = st.me.v;
        fx.pitch += (Math.max(-1, Math.min(1, acc / 25)) * .055 - fx.pitch) * .15; me.rotation.x = fx.pitch;
      }
      boxes.forEach((b, i) => { b.visible = st.boxes[i]; b.rotation.y = t * 1.6; b.rotation.x = t * .9; b.position.y = 1.4 + Math.sin(t * 3 + i) * .18; });
      // le public agite ses drapeaux
      if (wave && wave.list.length) { wave.list.forEach((f, i) => { E.set(0, f[3], Math.sin(t * 6 + f[4]) * .5, 'YXZ'); Q.setFromEuler(E); P3.set(f[0], f[2], -f[1]); M.compose(P3, Q, S1); wave.stick.setMatrixAt(i, M); wave.flag.setMatrixAt(i, M); });
        wave.stick.instanceMatrix.needsUpdate = true; wave.flag.instanceMatrix.needsUpdate = true; }
      // caméra au ras de la route, derrière le kart
      const sx = Math.sin(st.cam), cx = Math.cos(st.cam), k = Math.min(1, st.me.v / st.vmax), pt = cam.aspect < 1, back = (pt ? 10.5 : 9.5) + k * 1.5, up = (pt ? 4.6 : 4.2) + k * .2;
      const shake = st.me.boost > 0 ? Math.sin(t * 31) * .05 : 0;   // vibration douce en turbo seulement (un tremblement aléatoire rendait les karts flous)
      cam.position.set(st.me.x - sx * back + shake, up + shake, -(st.me.y - cx * back));
      cam.lookAt(st.me.x + sx * 12, 0, -(st.me.y + cx * 12));
      const base = pt ? Math.min(100, 2 * Math.atan(Math.tan(31 * Math.PI / 180) / cam.aspect) * 180 / Math.PI) : 64, fov = Math.min(112, base + k * 8 + (st.me.boost > 0 ? 8 : 0));   // portrait : on garde au moins 62° de large
      if (Math.abs(cam.fov - fov) > .2) { cam.fov += (fov - cam.fov) * .12; cam.updateProjectionMatrix(); }
      if (sun) { sun.position.set(st.me.x + SUN_OFF.x, SUN_OFF.y, -st.me.y + SUN_OFF.z); sun.target.position.set(st.me.x, 0, -st.me.y); sun.target.updateMatrixWorld(); }
      if (sunDisk) sunDisk.position.copy(cam.position).addScaledVector(SUN_DIR, 1500);
      if (stars) stars.position.copy(cam.position);
      if (drops) { drops.position.set(cam.position.x, cam.position.y - 12, cam.position.z); const a = drops.geometry.attributes.position, d = 38 * Math.min(.05, lastT ? (performance.now() - lastT) / 1000 : .016);
        for (let k = 0; k < a.count; k += 2) { let y = a.getY(k) - d; if (y < 0) y += 40; a.setY(k, y); a.setY(k + 1, y - .9); } a.needsUpdate = true; }
      renderer.render(scene, cam);
      // qualité adaptative : si les images sont trop lentes, on allège la définition pour rester fluide
      const now = performance.now(); if (lastT) avg = avg * .94 + (now - lastT) * .06; lastT = now;
      if (now - tuneT > 2000) { tuneT = now; const pr = renderer.getPixelRatio(); if (avg > 22 && sun && sun.castShadow && !window.AQ_HQ) { sun.castShadow = false; } else if (avg > 22 && pr > .8) { renderer.setPixelRatio(Math.max(.75, pr - .25)); this.resize(); } }
    }
  };
})();
