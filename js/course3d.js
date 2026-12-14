/* =====================================================================
   COURSE · rendu 3D (Three.js)
   Un vrai décor 3D autour du circuit du Plateau : route goudronnée,
   trottoirs pavés, barrières aux couleurs ivoiriennes, immeubles
   (emprises OpenStreetMap, murs avec fenêtres), palmiers, lampadaires
   pavoisés, parasols, public qui agite le drapeau de la Côte d'Ivoire,
   arche de départ, ciel et nuages, voitures en volume (carrosserie lissée).
   La logique de course reste dans js/course.js.
   ===================================================================== */
const Race3D = (() => {
  if (typeof THREE === 'undefined') return null;
  const T = THREE, CI = [0xf77f00, 0xffffff, 0x009e60];             // orange, blanc, vert
  let renderer, scene, cam, canvas, builtId = null, nbSrc = 0, karts = [], boxes = [], me = null, flame = null, t0 = 0, waterTex = null, lastT = 0, tuneT = 0, nFr = 0, nSlow = 0, calm = 0, raised = false, locked = false, PR0 = 1;
  let CURVY = [], wave = null, camB = 0, bumpT = 0, trM = [], vanS = null;
  /* lumière réaliste : vraies ombres portées (sauf petits téléphones), soleil visible, ciel selon l'heure d'Abidjan */
  const SHADOW = !matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 4) >= 6;
  let WX = 'jour', stars = null, drops = null, glows = [];      // ambiance : jour, nuit ou pluie
  let sun = null, sunDisk = null; const SUN_OFF = new T.Vector3(), SUN_DIR = new T.Vector3(), SUN_R = new T.Vector3(), SUN_U = new T.Vector3(); let SUN_TS = 0;                                       // wave : drapeaux agités par le public
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P3 = new T.Vector3(), S1 = new T.Vector3(1, 1, 1), instanceScale = new T.Vector3();
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261201);

  /* ---------- effets de conduite : fumée des pneus, traces de gomme sur la route ---------- */
  let fx = null, warmRun = null, shadowOff = false; const V3 = new T.Vector3();
  const warmEnd = () => { if (warmRun) { warmRun.all.forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; }); warmRun = null; } };   // fin de la préparation : tout redevient visible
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
  const V = (x, y, h = 0) => [x, h, -y];
  const aoBase = (b, f) => { const n = b.c.length; for (let k = n - 12; k < n - 6; k++) b.c[k] *= f; };   // pied du dernier quad assombri (ombre de contact)              // repère du jeu (x est, y nord) → Three (y en haut)
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
  /* drapeau de la Côte d'Ivoire : orange (côté mât), blanc, vert */
  let flagT = null, flagM = null;
  const flagTex = () => flagT || (flagT = canvasTex(96, 64, (g, w, h) => { g.fillStyle = '#f77f00'; g.fillRect(0, 0, w / 3, h); g.fillStyle = '#ffffff'; g.fillRect(w / 3, 0, w / 3, h); g.fillStyle = '#009e60'; g.fillRect(2 * w / 3, 0, w / 3 + 1, h); }));
  const flagMat = () => flagM || (flagM = new T.MeshBasicMaterial({ map: flagTex(), side: T.DoubleSide }));
  /* texture « grain » (goudron, béton) ou pavés (joints) : presque blanche, la couleur vient de la géométrie */
  function grainTex(dots, joints, tireWear = false) {
    const size = tireWear ? 256 : 128;
    const t = canvasTex(size, size, (g, w, h) => {
      g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < dots; k++) { g.fillStyle = `rgba(${rnd() < .6 ? '30,30,30' : '255,255,255'},${(.05 + rnd() * .17).toFixed(2)})`; const s = 1 + rnd() * 2; g.fillRect(rnd() * w, rnd() * h, s, s); }
      if (tireWear) {
        // Une répétition par voie : la gomme polit les deux bandes de roulement.
        for (const x of [.32, .68]) {
          const band = g.createLinearGradient((x - .1) * w, 0, (x + .1) * w, 0);
          band.addColorStop(0, 'transparent');
          band.addColorStop(.5, WX === 'pluie' ? 'rgba(24,30,35,.28)' : 'rgba(34,33,32,.16)');
          band.addColorStop(1, 'transparent');
          g.fillStyle = band;
          g.fillRect((x - .1) * w, 0, .2 * w, h);
        }
        g.strokeStyle = 'rgba(48,44,41,.24)';
        g.lineWidth = .8;
        g.beginPath(); g.moveTo(6, 74); g.lineTo(13, 61); g.lineTo(11, 55); g.lineTo(17, 47); g.stroke();
      }
      if (joints) { g.strokeStyle = 'rgba(70,62,50,.4)'; g.lineWidth = 1.5; for (let k = 0; k <= joints; k++) { const p = k * w / joints; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); } }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  const place = (im, i, x, y, z, yaw = 0, k = 1) => { E.set(0, yaw, 0); Q.setFromEuler(E); P3.set(x, y, z); M.compose(P3, Q, instanceScale.setScalar(k)); im.setMatrixAt(i, M); };

  /* assemble plusieurs formes simples en une seule (positions, normales, et couleurs par sommet si elles existent) */
  const bake = (geo, x = 0, y = 0, z = 0) => { const g = geo.toNonIndexed(); geo.dispose(); g.translate(x, y, z); return g; };
  const join = list => { const n = list.reduce((a, q) => a + q.attributes.position.count, 0), hasC = !!list[0].attributes.color, Pp = new Float32Array(n * 3), Nn = new Float32Array(n * 3), Cc = hasC ? new Float32Array(n * 3) : null; let o = 0;
    list.forEach(q => { Pp.set(q.attributes.position.array, o); Nn.set(q.attributes.normal.array, o); if (hasC) Cc.set(q.attributes.color.array, o); o += q.attributes.position.count * 3; q.dispose(); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Pp, 3)); g.setAttribute('normal', new T.BufferAttribute(Nn, 3)); if (hasC) g.setAttribute('color', new T.BufferAttribute(Cc, 3)); return g; };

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
      o.castShadow = !o.userData.noShadow && b.max.y - b.min.y > .5 && b.max.y - b.min.y < 200; });                // le sol et la lagune (plats) ne portent pas d'ombre
  }
  /* Basilique Notre-Dame de la Paix : tambour, grand dôme côtelé, lanterne et croix dorée ; nef vers l'esplanade ; colonnades en arc autour de la place */
  function basilica(lm, onTrack, night) {
    const g = new T.Group(), D = lm.dome, Pz = lm.plaza, dx = Pz[0] - D[0], dy = Pz[1] - D[1], d = Math.hypot(dx, dy);
    g.position.set(D[0], 0, -D[1]); g.rotation.y = Math.atan2(dx, -dy);           // axe local +z : vers la place
    const stone = new T.MeshLambertMaterial({ color: 0xeee6d4 }), stone2 = new T.MeshLambertMaterial({ color: 0xd9cfba });
    const ribs = canvasTex(256, 64, (c, w, h) => { const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#c9d6de'); l.addColorStop(1, '#8fa3b2'); c.fillStyle = l; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 32; i++) c.fillRect(i * 8, 0, 1.6, h); c.fillStyle = 'rgba(40,60,80,.25)'; for (let y = 6; y < h; y += 9) c.fillRect(0, y, w, 1.2); });
    const domeM = new T.MeshLambertMaterial({ map: ribs, emissive: night ? 0x22324a : 0x000000 }), gold = new T.MeshLambertMaterial({ color: 0xe2b33c, emissive: 0x4a3608 });
    const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    add(new T.CylinderGeometry(40, 43, 8, 40), stone2, 0, 4, 0);                           // socle
    add(new T.CylinderGeometry(36, 38, 34, 40), stone, 0, 25, 0);                           // tambour
    add(new T.CylinderGeometry(38.5, 38.5, 2.5, 40), stone2, 0, 41, 0);                     // corniche
    const cols = new T.InstancedMesh(new T.CylinderGeometry(1.3, 1.5, 26, 8), stone, 36), o = new T.Object3D();
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; o.position.set(Math.sin(a) * 40.5, 21, Math.cos(a) * 40.5); o.updateMatrix(); cols.setMatrixAt(i, o.matrix); } g.add(cols);
    const dome = add(new T.SphereGeometry(37, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), domeM, 0, 42, 0); dome.scale.y = 1.25;
    add(new T.CylinderGeometry(6, 7, 14, 16), stone, 0, 94, 0);                             // lanterne
    add(new T.SphereGeometry(6.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeM, 0, 101, 0);
    add(new T.CylinderGeometry(.9, .9, 8, 8), gold, 0, 110, 0);
    add(new T.BoxGeometry(1.4, 15, 1.4), gold, 0, 120, 0); add(new T.BoxGeometry(8, 1.4, 1.4), gold, 0, 123, 0);   // croix
    add(new T.BoxGeometry(54, 26, d - 135), stone, 0, 13, 35 + (d - 135) / 2);               // nef
    add(new T.BoxGeometry(70, 30, 16), stone2, 0, 15, d - 100 + 8);                         // façade
    for (let i = -1; i <= 1; i += 2) add(new T.BoxGeometry(18, 22, 50), stone, i * 46, 11, 30); // bras du transept
    const plaza = add(new T.CircleGeometry(86, 48), new T.MeshLambertMaterial({ color: 0xe8dcc4 }), 0, .06, d); plaza.rotation.x = -Math.PI / 2; plaza.userData.noShadow = true;
    // colonnades : deux arcs qui embrassent la place, côté Basilique
    const spots = [], wd = new T.Vector3();
    for (let s = -1; s <= 1; s += 2) for (let a = 35; a <= 118; a += 3.2) { const r = a * Math.PI / 180, lx = s * Math.sin(r) * 80, lz = d - Math.cos(r) * 80;
      wd.set(lx, 0, lz).applyAxisAngle(new T.Vector3(0, 1, 0), g.rotation.y); if (onTrack(D[0] + wd.x, D[1] - wd.z, 16)) continue; spots.push([lx, lz, s * r]); }
    const cm = new T.InstancedMesh(new T.CylinderGeometry(1.2, 1.4, 20, 8), stone, spots.length), bm = new T.InstancedMesh(new T.BoxGeometry(5, 3, 5), stone2, spots.length);
    spots.forEach(([x, z, r], i) => { o.position.set(x, 10, z); o.rotation.set(0, r, 0); o.updateMatrix(); cm.setMatrixAt(i, o.matrix); o.position.y = 21.5; o.updateMatrix(); bm.setMatrixAt(i, o.matrix); });
    g.add(cm, bm); scene.add(g);
  }
  function build(P, TAN, HALF, buildings, water, texts) {
    warmRun = null; dispose();
    scene = new T.Scene(); karts = []; boxes = []; nbSrc = buildings.length; shadowOff = false; if (renderer) renderer.shadowMap.autoUpdate = true;
    const now = new Date(), hr = now.getUTCHours() + now.getUTCMinutes() / 60;          // Abidjan = GMT
    WX = (texts && texts.wx) || 'jour'; const night = WX === 'nuit', rain = WX === 'pluie';      // ambiance choisie avant la course
    const gold = !night && !rain && ((hr >= 16.5 && hr < 19) || (hr >= 6 && hr < 8));          // lumière dorée du matin et du soir
    const SKY = night ? ['#020814', '#0b1d3a', '#22385c'] : rain ? ['#58636e', '#87929b', '#aeb6bc'] : gold ? ['#2b5c97', '#e99a5c', '#ffd7a1'] : ['#2a78cc', '#8cc4ee', '#e3eff3'];
    scene.background = canvasTex(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, SKY[0]); l.addColorStop(.6, SKY[1]); l.addColorStop(1, SKY[2]); g.fillStyle = l; g.fillRect(0, 0, w, h); });
    scene.fog = night ? new T.Fog(0x0c1830, 90, 560) : rain ? new T.Fog(0x9ca5ac, 50, 380) : new T.Fog(gold ? 0xf1c696 : 0xd8e8ef, 180, 820);
    scene.add(night ? new T.HemisphereLight(0x6f86b8, 0x141820, .34) : rain ? new T.HemisphereLight(0xd2dbe1, 0x6a675f, .66) : new T.HemisphereLight(gold ? 0xffe0bd : 0xe2efff, gold ? 0x7d6048 : 0xb3a486, gold ? .34 : .4));
    sun = night ? new T.DirectionalLight(0x9fb4ff, .32) : rain ? new T.DirectionalLight(0xdfe6ea, .28) : new T.DirectionalLight(gold ? 0xffb36e : 0xfff1d8, gold ? 1.05 : 1);
    SUN_OFF.set(gold ? -280 : -230, gold ? 110 : 230, gold ? -40 : -70); SUN_DIR.copy(SUN_OFF).normalize(); SUN_R.set(0, 1, 0).cross(SUN_DIR).normalize(); SUN_U.copy(SUN_DIR).cross(SUN_R); SUN_TS = 0;
    if (SHADOW && !rain) { sun.castShadow = true; const sc = sun.shadow.camera, big = !matchMedia('(pointer: coarse)').matches;
      sun.shadow.mapSize.set(big ? 2048 : 1024, big ? 2048 : 1024); SUN_TS = 150 / (big ? 2048 : 1024); sc.left = sc.bottom = -75; sc.right = sc.top = 75; sc.near = 10; sc.far = 900; sc.updateProjectionMatrix();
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
    const gg = new T.PlaneGeometry(3600, 3600, 90, 90), gp = gg.attributes.position, gc = new Float32Array(gp.count * 3);
    const hash = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
    const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return (hash(xi, yi) * (1 - sx) + hash(xi + 1, yi) * sx) * (1 - sy) + (hash(xi, yi + 1) * (1 - sx) + hash(xi + 1, yi + 1) * sx) * sy; };
    const earth = col(0xbdb39c), grass = col(0x93a872), later = col(0xc49a74), tmp = new T.Color();
    for (let k = 0; k < gp.count; k++) { const n = noise(gp.getX(k) / 170 + 40, gp.getY(k) / 170 + 40) * .7 + noise(gp.getX(k) / 60, gp.getY(k) / 60) * .3;       // nuances de terre, d'herbe et de latérite
      tmp.copy(earth); if (n > .52) tmp.lerp(grass, Math.min(1, (n - .52) * 4)); else if (n < .4) tmp.lerp(later, Math.min(1, (.4 - n) * 3.5)); gc[k * 3] = tmp.r; gc[k * 3 + 1] = tmp.g; gc[k * 3 + 2] = tmp.b; }
    gg.setAttribute('color', new T.BufferAttribute(gc, 3));
    const ground = new T.Mesh(gg, new T.MeshLambertMaterial({ vertexColors: true, map: gt, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(cxy[0], -.1, -cxy[1]); scene.add(ground);

    // route goudronnée, marquages, trottoirs pavés avec bordure
    const road = Buf(), walk = Buf(), asphalt = col(0x545862), white = col(0xf1eee4), yellow = col(0xe8b923), pave = col(0xcfc8b6), kerb = col(0xa9a497);
    for (let i = 0; i < N; i++) { const j = i + 1, v1 = i * .57, v2 = j * .57;
      quad(road, off(i, -HALF - .95, .03), off(i, HALF + .95, .03), off(j, HALF + .95, .03), off(j, -HALF - .95, .03), asphalt.clone().multiplyScalar(.88 + noise(i * .06, 3.7) * .24), [[0, v1], [3, v1], [3, v2], [0, v2]]);
      quad(road, off(i, -HALF + .35, .05), off(i, -HALF + .7, .05), off(j, -HALF + .7, .05), off(j, -HALF + .35, .05), white);
      quad(road, off(i, HALF - .7, .05), off(i, HALF - .35, .05), off(j, HALF - .35, .05), off(j, HALF - .7, .05), white);
      if (i % 8 < 3) [-HALF / 3, HALF / 3].forEach(o => quad(road, off(i, o - .14, .05), off(i, o + .14, .05), off(j, o + .14, .05), off(j, o - .14, .05), white));
      if (CURVY[i]) {
        const ahead = TAN[(i + 20) % N];
        const side = TAN[i][1] * ahead[0] - TAN[i][0] * ahead[1] >= 0 ? 1 : -1;
        const inner = side * (HALF - 1.9), outer = side * (HALF - .8);
        quad(road, off(i, inner, .045), off(i, outer, .045), off(j, outer, .045), off(j, inner, .045), i % 4 < 2 ? yellow : white);
      }
      [-1, 1].forEach((s, si) => { const w1 = walkW[si][i], w2 = walkW[si][j % N]; if (!w1 || !w2) return; const a = s * (HALF + .95), b1 = s * (HALF + w1), b2 = s * (HALF + w2);
        quad(walk, off(i, a, KERB), off(i, b1, KERB), off(j, b2, KERB), off(j, a, KERB), pave, [[a / 2, i], [b1 / 2, i], [b2 / 2, j], [a / 2, j]]);
        quad(walk, off(i, a, .03), off(j, a, .03), off(j, a, KERB), off(i, a, KERB), kerb); });
    }
    for (let k = 0; k < 14; k++) for (let r = 0; r < 2; r++) { const o = -HALF + k * (2 * HALF / 14), w = 2 * HALF / 14;      // ligne de départ en damier
      quad(road, off(r, o, .06), off(r, o + w, .06), off(r + 1, o + w, .06), off(r + 1, o, .06), (k + r) % 2 ? col(0x111111) : white); }
    scene.add(mesh(road, new T.MeshStandardMaterial({ vertexColors: true, map: grainTex(3400, 0, true), side: T.DoubleSide, roughness: rain ? .16 : .62, metalness: rain ? .3 : 0, color: rain ? 0x8d949a : 0xffffff })));
    scene.add(mesh(walk, new T.MeshLambertMaterial({ vertexColors: true, map: grainTex(900, 2), side: T.DoubleSide })));

    // barrières (orange / blanc / vert)
    const bar = Buf();
    for (let i = 0; i < N; i += 2) { const j = i + 2, c = col(CI[(i / 2) % 3]).multiplyScalar(.96), top = c.clone().multiplyScalar(1.04);
      [-1, 1].forEach(s => { const o1 = s * (HALF + .25), o2 = s * (HALF + .85), pb = xy(i, o2); if (onTrack(pb[0], pb[1], HALF + .2)) return;
        quad(bar, off(i, o1, .03), off(j, o1, .03), off(j, o1, .98), off(i, o1, .98), c);
        quad(bar, off(i, o2, .03), off(j, o2, .03), off(j, o2, .98), off(i, o2, .98), c);
        quad(bar, off(i, o1, .98), off(j, o1, .98), off(j, o2, .98), off(i, o2, .98), top); }); }
    const concrete = canvasTex(128, 64, (g, w, h) => {
      const stain = g.createLinearGradient(0, 0, 0, h);
      stain.addColorStop(0, '#f4f2ed'); stain.addColorStop(.7, '#dbdad7'); stain.addColorStop(1, '#96948d');
      g.fillStyle = stain; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(77,67,55,.27)';
      for (let k = 0; k < 150; k++) g.fillRect((k * 73) % w, (k * k * 7 + k) % h, 1 + k % 3, 1);
      g.fillStyle = '#807f78'; g.fillRect(0, 0, 1, h);
      for (const x of [18, 109]) { g.fillStyle = '#85847e'; g.fillRect(x, 15, 2, 2); }
    });
    scene.add(mesh(bar, new T.MeshLambertMaterial({ map: concrete, vertexColors: true, side: T.DoubleSide })));

    // immeubles : emprises réelles, murs avec fenêtres, toits plats
    const winTex = canvasTex(256, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64);
      g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(0, 0, 256, 4);                              // dalle de béton entre deux étages
      g.fillStyle = 'rgba(0,0,0,.035)'; for (let k = 0; k < 40; k++) g.fillRect((k * 53) % 256, (k * 29) % 60, 2 + k % 5, 1); // salissures
      for (let x = 0; x < 4; x++) { const X = 12 + x * 64, Y = 15, W = 40, H = 31, kind = [0, 1, 0, 2][x];
        g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(X - 3, Y - 3, W + 6, H + 6);              // embrasure
        if (kind === 1) { g.fillStyle = '#8a5a3a'; g.fillRect(X, Y, W, H); g.fillStyle = 'rgba(0,0,0,.25)'; for (let l = Y + 3; l < Y + H; l += 4) g.fillRect(X, l, W, 1); }   // volets bois
        else { const gl = g.createLinearGradient(X, Y, X + W, Y + H); const lit = night && x === 2;
          gl.addColorStop(0, lit ? '#ffd59b' : night ? '#536079' : rain ? '#abb9bf' : '#b9d6e8');
          gl.addColorStop(.45, lit ? '#eaba79' : night ? '#30394a' : rain ? '#82929a' : '#6f93ad');
          gl.addColorStop(1, lit ? '#b88455' : '#2f4658'); g.fillStyle = gl; g.fillRect(X, Y, W, H);
          g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(X, Y + 10); g.lineTo(X + 14, Y); g.lineTo(X + 22, Y); g.lineTo(X, Y + 17); g.fill();   // reflet
          if (kind === 2) { g.fillStyle = '#e8d9b0'; g.fillRect(X, Y, 12, H); g.fillRect(X + W - 12, Y, 12, H); }                                                // rideaux
          g.fillStyle = '#f2efe8'; g.fillRect(X + W / 2 - 1, Y, 2, H); g.fillRect(X, Y + 12, W, 2); }                                                            // montants
        g.fillStyle = '#f4f1ea'; g.fillRect(X - 4, Y + H, W + 8, 3); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X - 4, Y + H + 3, W + 8, 2); } });            // appui
    winTex.wrapS = winTex.wrapT = T.RepeatWrapping;
    const edges = [], tanks = [];
    const edge = (a, q, h, cx, cy) => { const dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy); if (L < 3 || h < 5) return;
      let nx = dy / L, ny = -dx / L; if (nx * ((a[0] + q[0]) / 2 - cx) + ny * ((a[1] + q[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; } edges.push([a, q, h, nx, ny]); };
    const walls = Buf(), roofs = Buf(), shopfronts = Buf(), PAL = [0xf1e3c4, 0xe7cfa6, 0xd7e3e6, 0xf0c4a8, 0xc9dcc2, 0xfaf1dc, 0xd9c9b6, 0xe9b98f, 0xbcd3e0, 0xe2d5c3];
    const SAFE = HALF + 6, near = (x, y) => onTrack(x, y, SAFE);
    const zone = new Set();                           // on ne garde que les immeubles à moins de ~400 m du circuit
    for (let i = 0; i < N; i += 8) { const cx = Math.floor(P[i][0] / 100), cy = Math.floor(P[i][1] / 100); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) zone.add((cx + a) + ',' + (cy + b)); }
    const LM = texts && texts.lm;
    const blocked = r => { for (let i = 0; i < r.length; i++) { const a = r[i], q = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 6));
      for (let k = 0; k < n; k++) if (near(a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n)) return true; } return false; };
    buildings.forEach((b, k) => {
      const r = b.ring; if (r.length < 3 || !zone.has(Math.floor(r[0][0] / 100) + ',' + Math.floor(r[0][1] / 100)) || blocked(r)) return;
      if (LM && r.some(q => Math.hypot(q[0] - LM.dome[0], q[1] - LM.dome[1]) < 190 || Math.hypot(q[0] - LM.plaza[0], q[1] - LM.plaza[1]) < 135 || (b.h > 25 && Math.hypot(q[0] - LM.dome[0], q[1] - LM.dome[1]) < 420))) return;
      const h = Math.max(5, b.h), c = col(PAL[k % PAL.length]), roof = c.clone().multiplyScalar(.8); let u = 0;
      let cx = 0, cy = 0; r.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= r.length; cy /= r.length;
      r.forEach((q, i) => edge(q, r[(i + 1) % r.length], h, cx, cy)); if (rnd() < .55) tanks.push([cx + (rnd() - .5) * 2, cy + (rnd() - .5) * 2, h, 0, 1]);
      for (let i = 0; i < r.length; i++) { const a = r[i], q = r[(i + 1) % r.length], len = Math.hypot(q[0] - a[0], q[1] - a[1]); if (len < .3) continue;
        const u2 = u + len / 10, v2 = h / 3.4;
        quad(walls, V(a[0], a[1], 0), V(q[0], q[1], 0), V(q[0], q[1], h), V(a[0], a[1], h), c, [[u, 0], [u2, 0], [u2, v2], [u, v2]]); aoBase(walls, .6); u = u2; }
      try { const tri = T.ShapeUtils.triangulateShape(r.map(q => new T.Vector2(q[0], q[1])), []); const n = roofs.p.length / 3;
        r.forEach(q => { roofs.p.push(q[0], h, -q[1]); roofs.c.push(roof.r, roof.g, roof.b); roofs.u.push(0, 0); }); tri.forEach(t => roofs.i.push(n + t[0], n + t[1], n + t[2])); } catch (e) { /* emprise dégénérée */ }
    });
    /* façades ajoutées le long de la piste, là où la carte n'a pas d'immeuble : une vraie rue de ville */
    const rg = new Set(); buildings.forEach(b => { let x = 0, y = 0; b.ring.forEach(q => { x += q[0]; y += q[1]; }); rg.add(Math.floor(x / b.ring.length / 16) + ',' + Math.floor(y / b.ring.length / 16)); });
    const hasReal = (x, y) => { const cx = Math.floor(x / 16), cy = Math.floor(y / 16); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (rg.has((cx + a) + ',' + (cy + b))) return true; return false; };
    const FAC = [0xf3e3c3, 0xe9c99a, 0xf0b98d, 0xd6e6ea, 0xf6efe0, 0xe5d3b3, 0xcfe0c8, 0xf2d0a4, 0xe8b4a0], AWN = [0xf77f00, 0x009e60, 0xd63c2e, 0x2a7fc0, 0xf2b01e, 0xffffff];
    if (!(texts && texts.open)) for (let i = 0; i < N; i += 6) [-1, 1].forEach((s, si) => {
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
        quad(walls, V(p1[0], p1[1], 0), V(p2[0], p2[1], 0), V(p2[0], p2[1], h), V(p1[0], p1[1], h), cc, [[uu, 0], [u2, 0], [u2, h / 3.4], [uu, h / 3.4]]); aoBase(walls, .6); uu = u2; }
      quad(roofs, V(r4[0][0], r4[0][1], h), V(r4[1][0], r4[1][1], h), V(r4[2][0], r4[2][1], h), V(r4[3][0], r4[3][1], h), roof);
      // La vitrine reprend le quad de l'ouverture sous l'auvent.
      const pane = Math.floor(rnd() * 4);
      const left = (pane * 128 + 1) / 512, right = (pane * 128 + 127) / 512;
      const frontPoint = (part, height) => V(a[0] + (b[0] - a[0]) * part - u[0] * .06,
        a[1] + (b[1] - a[1]) * part - u[1] * .06, height);
      const u1 = s > 0 ? left : right, u2 = s > 0 ? right : left;
      quad(shopfronts, frontPoint(.12, .15), frontPoint(.88, .15), frontPoint(.88, 3), frontPoint(.12, 3),
        col(0xffffff), [[u1, 0], [u2, 0], [u2, 1], [u1, 1]]);
      const ac = col(AWN[Math.floor(rnd() * AWN.length)]), e = .7;                          // auvent de boutique côté rue
      quad(roofs, V(a[0], a[1], 3.6), V(b[0], b[1], 3.6), V(b[0] - u[0] * e, b[1] - u[1] * e, 3.0), V(a[0] - u[0] * e, a[1] - u[1] * e, 3.0), ac);
    });
    const wallMat = new T.MeshLambertMaterial({ vertexColors: true, map: winTex, side: T.DoubleSide });
    if (night) { const lit = canvasTex(256, 64, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 64);
        [[0, '#ffd27a'], [2, '#fff0c8'], [3, '#ffb95c']].forEach(([x, c]) => { g.fillStyle = c; g.fillRect(12 + x * 64, 15, 40, 31); }); });
      lit.wrapS = lit.wrapT = T.RepeatWrapping; Object.assign(wallMat, { emissive: new T.Color(0xffffff), emissiveMap: lit, emissiveIntensity: .85 }); }
    scene.add(mesh(walls, wallMat));
    if (shopfronts.i.length) {
      // Quatre devantures dans une texture commune pour toute la rue.
      const glazing = canvasTex(512, 64, g => {
        for (let shop = 0; shop < 4; shop++) {
          const x = shop * 128;
          g.fillStyle = ['#344d47', '#5b4339', '#384958', '#54514b'][shop];
          g.fillRect(x, 0, 128, 64);
          g.fillStyle = night ? '#deae69' : '#9d977e';
          g.fillRect(x + 4, 9, 120, 45);
          for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 16; col++) {
              const h = 3 + (col * 7 + row + shop) % 8;
              g.fillStyle = ['#ad7552', '#757851', '#dbbd81', '#814948', '#c8c0ab'][(col * 3 + row + shop) % 5];
              g.fillRect(x + 6 + col * 7, 31 + row * 17 - h, 5, h);
            }
            g.fillStyle = '#584b3f'; g.fillRect(x + 4, 31 + row * 17, 119, 2);
          }
          g.fillStyle = 'rgba(137,174,187,.30)';
          g.beginPath(); g.moveTo(x + 4, 11); g.lineTo(x + 85, 11); g.lineTo(x + 38, 48); g.lineTo(x + 4, 48); g.fill();
          g.fillStyle = '#323b3e';
          for (const mullion of [3, 42, 83, 123]) g.fillRect(x + mullion, 8, 2, 47);
          g.fillRect(x, 6, 128, 3); g.fillRect(x, 54, 128, 3);
        }
      });
      scene.add(mesh(shopfronts, new T.MeshLambertMaterial({ map: glazing, side: T.DoubleSide })));
    }
    scene.add(mesh(roofs, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
    if (LM) basilica(LM, onTrack, night);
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
    /* palme arquée (dégradé de vert), houppier en plusieurs boules, tronc annelé */
    const leafG = (() => { const p = [], c = [], ix = [], n = 5, c0 = col(0x1f6b38), c1 = col(0x63b04c);
      for (let k = 0; k <= n; k++) { const t = k / n, y = .32 * Math.sin(t * 2.6) - .5 * t * t, w = .13 * Math.sin(Math.min(1, t * 1.1 + .08) * Math.PI) + .012, cc = c0.clone().lerp(c1, t);
        [-w, 0, w].forEach((z, q) => { p.push(t, y + (q === 1 ? .035 : -.05 * (1 - t)), z); const f = q === 1 ? .8 : 1; c.push(cc.r * f, cc.g * f, cc.b * f); });
        if (k < n) { const a = k * 3; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
    const ballG = (() => { const src = new T.IcosahedronGeometry(1, 1), sp = src.attributes.position, p = [], nn = [], c = [], lo = col(0x1d6a39), hi = col(0x6cbf5e);
      [[0, 0, 0, 1], [.62, .2, .25, .68], [-.55, .12, -.3, .74], [.05, .5, -.15, .66]].forEach(([ox, oy, oz, r]) => { for (let k = 0; k < sp.count; k++) { const x = sp.getX(k), y = sp.getY(k), z = sp.getZ(k);
        const leaf = noise(x * 13 + z * 4, y * 11 + ox), radius = r * (.84 + .3 * leaf);
        p.push(ox + x * radius, oy + y * radius, oz + z * radius); nn.push(x, y, z); const cc = lo.clone().lerp(hi, Math.max(0, Math.min(1, (oy + y * r + 1) / 2.2))); cc.multiplyScalar(.72 + leaf * .42); c.push(cc.r, cc.g, cc.b); } });
      src.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; })();
    const barkT = canvasTex(32, 64, (g, w, h) => { g.fillStyle = '#9a7a52'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(60,40,20,.45)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,240,210,.12)'; g.fillRect(0, y + 2, w, 2); } });
    barkT.wrapS = barkT.wrapT = T.RepeatWrapping; barkT.repeat.set(1, 2);
    const NF = 9, SV = new T.Vector3();
    const trunks = new T.InstancedMesh(new T.CylinderGeometry(.15, .27, 1, 7), new T.MeshLambertMaterial({ map: barkT }), spots.length);
    const crowns = new T.InstancedMesh(ballG, new T.MeshLambertMaterial({ vertexColors: true }), spots.length);
    const fronds = new T.InstancedMesh(leafG, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), spots.length * NF);
    let fi = 0;
    spots.forEach((s, i) => { const palm = s[2] < .6, h = palm ? 6.5 + s[2] * 4 : 2.6 + s[2] * 1.5;
      M.compose(P3.set(s[0], h / 2, -s[1]), Q.identity(), SV.set(1, h, 1)); trunks.setMatrixAt(i, M);
      if (palm) { M.makeScale(0, 0, 0); crowns.setMatrixAt(i, M);
        for (let k = 0; k < NF; k++) { const up = k < 5, len = (up ? 3.9 : 3.3) * (.9 + ((k * 37 + i * 11) % 10) / 45);       // 5 palmes dressées, 4 retombantes
          E.set(0, k * (up ? 1.2566 : 1.5708) + i * .7 + (up ? 0 : .6), up ? .5 : .02, 'YXZ'); Q.setFromEuler(E);
          M.compose(P3.set(s[0], h - .05, -s[1]), Q, SV.set(len, len, len)); fronds.setMatrixAt(fi++, M); } }
      else { M.compose(P3.set(s[0], h + 1.2, -s[1]), Q.identity(), SV.set(2, 2.1, 2)); crowns.setMatrixAt(i, M); } });
    fronds.count = fi; scene.add(trunks, crowns, fronds);

    // public : pantalon, maillot, tête ; trois sur dix agitent le drapeau ivoirien
    const fans = [], FMAX = 3600;
    for (let i = 0; i < N; i++) [-1, 1].forEach((s, si) => [[1.5, 1.4, 1], [3.2, 1.6, .55]].forEach(([o, spread, kk]) => {
      if (fans.length >= FMAX || rnd() >= (i < 70 || i > N - 45 || CURVY[i] ? .85 : .5) * kk) return;
      const off = Math.min(o + rnd() * spread, walkW[si][i] - .4); if (off < 1.3) return;
      const p = xy(i, s * (HALF + off)); if (!onTrack(p[0], p[1], HALF + 1.2) && dry(p[0], p[1])) { const n = nrm(i); fans.push([p[0], p[1], rnd(), hd(i), Math.atan2(-s * n[0], s * n[1])]); } }));
    /* spectateurs aux proportions humaines : deux jambes, buste avec manches, tête avec cheveux, avant-bras ; ils regardent la piste */
    const cyl = (rt, rb, h, seg, x, y, z, open = true, rz = 0, sz = 1) => { const g = new T.CylinderGeometry(rt, rb, h, seg, 1, open); if (sz !== 1) g.scale(1, 1, sz); if (rz) g.rotateZ(rz); return bake(g, x, y, z); };
    const plain = g => { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
    const headG = bake(new T.SphereGeometry(.115, 6, 4).scale(1, 1.14, 1), 0, 1.6, 0), hp = headG.attributes.position, hc = new Float32Array(hp.count * 3);
    for (let k = 0; k < hp.count; k++) hc.fill(hp.getY(k) > 1.645 || (hp.getZ(k) < -.035 && hp.getY(k) > 1.55) ? .14 : 1, k * 3, k * 3 + 3);      // cheveux : dessus et arrière du crâne
    headG.setAttribute('color', new T.BufferAttribute(hc, 3));
    const legs = new T.InstancedMesh(join([-1, 1].map(q => cyl(.075, .055, .86, 5, q * .092, .43, q * .045, true, q * .045))), new T.MeshLambertMaterial(), fans.length);
    const torsos = new T.InstancedMesh(join([cyl(.2, .155, .58, 7, 0, 1.15, 0, false, 0, .6), ...[-1, 1].map(q => cyl(.052, .046, .3, 4, q * .245, 1.26, 0, true, q * .14))]), new T.MeshLambertMaterial(), fans.length);
    const heads = new T.InstancedMesh(join([headG, plain(cyl(.045, .05, .1, 5, 0, 1.47, 0)), ...[-1, 1].map(q => plain(cyl(.04, .034, .34, 4, q * .29, .97, .03, true, q * .1)))]), new T.MeshLambertMaterial({ vertexColors: true }), fans.length);
    heads.userData.noShadow = true;                    // tête et avant-bras sans ombre portée : aussi léger qu'avant
    const shirts = [0xf77f00, 0xffffff, 0x009e60, 0xe0b84f, 0x3f8fb5, 0xc0573e, 0x7a6f9b, 0xf77f00, 0x009e60], pants = [0x1f2a33, 0x2b3a55, 0x3b2f2a, 0x4a4f55], skins = [0x5a3a22, 0x7a4f2e, 0x4a2f1c, 0x8b5a34];
    const flagged = [];
    fans.forEach((f, i) => { const k = i % 9 === 3 ? .68 + f[2] * .12 : .91 + f[2] * .18; [legs, torsos, heads].forEach(im => place(im, i, f[0], KERB, -f[1], f[4] + (f[2] - .5) * .9 + (im === heads ? .18 * Math.sin(i * 2.3) : 0), k));
      legs.setColorAt(i, col(pants[i % pants.length])); torsos.setColorAt(i, col(shirts[(i * 7) % shirts.length])); heads.setColorAt(i, col(skins[i % skins.length]));
      if ((i * 13) % 10 < 2) {
        const yaw = f[4] + (f[2] - .5) * .9;
        flagged.push([f[0] + .29 * k * Math.cos(yaw), f[1] + .29 * k * Math.sin(yaw), KERB + .84 * k, yaw, rnd() * 6.28]);
      } });
    scene.add(legs, torsos, heads);
    wave = { next: 0, list: flagged, stick: new T.InstancedMesh(new T.CylinderGeometry(.02, .02, 1.15, 5).translate(0, .575, 0), new T.MeshLambertMaterial({ color: 0x3a3026 }), flagged.length),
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

    // nuages doux (cumulus)
    const cloudT = canvasTex(128, 64, (g, w, h) => {
      const pixels = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = (x + .5) / w, v = (y + .5) / h;
        const billow = noise(u * 7, v * 5) * .7 + noise(u * 22, v * 16) * .3;
        const edge = 1 - ((u - .5) / .48) ** 2 - ((v - .58) / .38) ** 2;
        const density = Math.max(0, Math.min(1, (edge + billow * .85 - .67) * 2.8));
        const light = 249 - 49 * v - 23 * (1 - billow), offset = 4 * (y * w + x);
        pixels.data.set([light, light + 3, light + 8, 245 * density], offset);
      }
      g.putImageData(pixels, 0, 0);
    });
    const cloudM = new T.SpriteMaterial({ map: cloudT, transparent: true, opacity: .92, fog: false, depthWrite: false, color: WX === 'nuit' ? 0x2c3650 : WX === 'pluie' ? 0x8f979e : 0xffffff });
    for (let k = 0; k < 26; k++) { const s = new T.Sprite(cloudM), a = rnd() * 6.28, d = 500 + rnd() * 700;
      s.position.set(P[0][0] + Math.cos(a) * d, 150 + rnd() * 170, -P[0][1] + Math.sin(a) * d); s.scale.set((rnd() < .5 ? -1 : 1) * (260 + rnd() * 200), 110 + rnd() * 60, 1); scene.add(s); }
    // tout au fond : la silhouette de la ville dans la brume (deux plans d'immeubles), pour donner de la profondeur
    const hazeC = col(SKY[2]), rgba = (c, a) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
    const skyT = canvasTex(1024, 128, (g, w, h) => {
      [[hazeC.clone().lerp(col(night ? 0x05080f : 0x5a7896), night ? .55 : .28), 30, .5], [hazeC.clone().lerp(col(night ? 0x05080f : 0x4c6a88), night ? .8 : .46), 20, 1]].forEach(([c, base, dens], li) => {
        for (let x = 0, k = 0; x < w; k++) { const bw = 8 + (k * 13 + li * 5) % 22, tall = (k * 7 + li * 3) % 11 === 0, bh = base + ((k * 29 + li * 17) % 40) * .6 * dens + (tall ? 46 : 0);
          g.fillStyle = rgba(c, 1); g.fillRect(x, h - bh, bw, bh); if (tall && li) g.fillRect(x + bw / 2 - 1, h - bh - 9, 2, 9);                      // tour avec antenne
          if (night && li) { g.fillStyle = '#ffd98a'; for (let q = 0; q < 5; q++) g.fillRect(x + 2 + (q * 5) % Math.max(3, bw - 3), h - bh + 4 + (q * 11) % Math.max(4, bh - 18), 1.5, 1.5); }
          x += bw + ((k + li) % 4 ? 0 : 5); } });
      const f = g.createLinearGradient(0, h - 26, 0, h); f.addColorStop(0, rgba(hazeC, 0)); f.addColorStop(1, rgba(hazeC, 1)); g.fillStyle = f; g.fillRect(0, h - 26, w, 26); });
    skyT.wrapS = T.RepeatWrapping; skyT.repeat.x = 4;
    const skyline = new T.Mesh(new T.CylinderGeometry(1500, 1500, 170, 48, 1, true), new T.MeshBasicMaterial({ map: skyT, transparent: true, side: T.BackSide, fog: false, depthWrite: false, opacity: rain ? .5 : 1 }));
    skyline.position.set(cxy[0], 79, -cxy[1]); skyline.renderOrder = -1; scene.add(skyline);
    scene.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); [sun, sun && sun.target, sunDisk, stars, drops].forEach(o => { if (o) o.matrixAutoUpdate = true; });   // le soleil suit le kart      // décor immobile : sa position n'est pas recalculée à chaque image
  }

  /* ---------- une voiture réaliste mais légère : carrosserie lissée (profils le long de la caisse),
     vitres, jantes alliage, feux, reflets du ciel. Environ 2 600 triangles, formes partagées entre toutes les voitures. ---------- */
  const spline = K => z => { let i = 0; while (i < K.length - 2 && z > K[i + 1][0]) i++;
    const m = k => { const a = Math.max(0, k - 1), b = Math.min(K.length - 1, k + 1); return (K[b][1] - K[a][1]) / (K[b][0] - K[a][0]); };
    const h = K[i + 1][0] - K[i][0], t = Math.max(0, Math.min(1, (z - K[i][0]) / h)), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * K[i + 1][1] + (t3 - t2) * h * m(i + 1); };
  const AXF = -1.28, AXR = 1.3, WR = .32, WX0 = .765;          // essieux avant / arrière, rayon de roue, demi-voie
  let carS = null, envT = null, envWX = '';
  /* ce que la carrosserie reflète : ciel, horizon d'immeubles, goudron (selon l'ambiance) */
  function envTex() {
    if (envT && envWX === WX) return envT; if (envT) envT.dispose(); envWX = WX;
    const night = WX === 'nuit', rain = WX === 'pluie';
    envT = canvasTex(256, 128, (g, w, h) => {              // dégradé doux, sans détail : les reflets ne scintillent pas quand la voiture bouge
      const q = g.createLinearGradient(0, 0, 0, h);
      (night ? [[0, '#05070f'], [.46, '#1b2742'], [.5, '#2a3350'], [.54, '#14171c'], [1, '#07080a']] : rain ? [[0, '#6f7a82'], [.46, '#c3cacf'], [.5, '#aab1b6'], [.56, '#5c6063'], [1, '#2c2f31']]
        : [[0, '#1f6fd0'], [.4, '#9ccbf2'], [.49, '#eef6fc'], [.52, '#b9b4a6'], [.58, '#74777a'], [1, '#33363a']]).forEach(([k, c]) => q.addColorStop(k, c));
      g.fillStyle = q; g.fillRect(0, 0, w, h);
      // Silhouettes dans la bande d'horizon réfléchie par la tôle et les vitres.
      g.fillStyle = night ? '#172032' : rain ? '#737d83' : '#83939b';
      for (let x = 0; x < w; x += 4) {
        const height = 3 + (x * 7 % 13);
        g.fillRect(x, h * .53 - height, 4, height);
      }
    });
    envT.mapping = T.EquirectangularReflectionMapping; return envT;
  }
  function carBodyGeo() {
    const top = spline([[-2.1, .58], [-2, .66], [-1.6, .765], [-.85, .875], [-.15, 1.27], [.45, 1.31], [1, 1.25], [1.6, 1.0], [1.95, .975], [2.1, .9]]);
    const belt = spline([[-2.1, .56], [-1.6, .71], [-.85, .82], [0, .87], [1, .92], [1.6, .95], [2.1, .88]]);
    const wid = spline([[-2.1, .6], [-1.96, .79], [-1.5, .885], [-.5, .9], [.8, .9], [1.6, .885], [1.97, .8], [2.1, .64]]);
    const bot = spline([[-2.1, .34], [-1.9, .23], [-1.55, .19], [1.6, .19], [1.94, .26], [2.1, .38]]), RA = .39;
    /* une section de caisse (côté droit, du dessous jusqu'au milieu du toit) */
    const ring = z => { const w = wid(z), yb = bot(z), yt = top(z), ys = Math.min(belt(z), yt - .06), c = Math.max(0, Math.min(1, (yt - ys - .06) / .3)), wr = w * (.9 - .2 * c);
      let ya = 0; [AXF, AXR].forEach(a => { const d = Math.abs(z - a); if (d < RA - .001) ya = WR + Math.sqrt(RA * RA - d * d); });   // passage de roue
      const lip = ya || yb + .1;
      return [[0, yb], [ya ? w - .34 : w - .12, yb], [ya ? w - .34 : w - .035, ya || yb + .035], [ya ? w + .012 : w, lip], [w + .01, lip + (ys - lip) * .5], [w - .012, ys],
        [w - .05 - .07 * c, ys + .012 + .03 * c], [wr, yt - .035 - .06 * c], [wr - .07, yt - .022 - .03 * c], [(wr - .07) * .55, yt - .006 - .008 * c], [.16, yt + .004], [0, yt + .01]]; };
    const zs = [], put = (z, tol) => { if (!zs.some(q => Math.abs(q - z) < tol)) zs.push(z); };
    [AXF, AXR].forEach(a => { for (let k = 0; k <= 10; k++) put(a - RA * Math.cos(k * Math.PI / 10), .001); });
    [-2.1, 2.1, -.8, -.17, -.72, 1.24, 1.05, 1.56].forEach(z => put(z, .035));
    for (let z = -2.1 + .13; z < 2.05; z += .13) put(z, .06);
    zs.sort((a, b) => a - b);
    const N = zs.length, R = 22, pos = [], I = [[], [], [], []];                       // 0 peinture, 1 vitres, 2 bas de caisse sombre, 3 bande
    zs.forEach(z => { const r = ring(z); r.forEach(q => pos.push(q[0], q[1], z)); for (let k = 10; k >= 1; k--) pos.push(-r[k][0], r[k][1], z); });
    const glassTop = z => (z > -.8 && z < -.17) || (z > 1.05 && z < 1.56);
    const matOf = (hc, z) => hc <= 2 ? 2 : hc === 6 ? (z > -.72 && z < 1.24 ? 1 : 0) : hc >= 8 ? (glassTop(z) ? 1 : hc === 10 ? 3 : 0) : 0;
    for (let i = 0; i < N - 1; i++) { const zm = (zs[i] + zs[i + 1]) / 2;
      for (let k = 0; k < R; k++) { const k2 = (k + 1) % R, a = i * R + k, b = (i + 1) * R + k, c = i * R + k2, d = (i + 1) * R + k2;
        I[matOf(k < 11 ? k : 21 - k, zm)].push(a, c, b, b, c, d); } }
    const cf = N * R, cr = cf + 1; pos.push(0, (bot(zs[0]) + top(zs[0])) / 2, zs[0], 0, (bot(zs[N - 1]) + top(zs[N - 1])) / 2, zs[N - 1]);
    for (let k = 0; k < R; k++) { const k2 = (k + 1) % R; I[0].push(cf, k2, k, cr, (N - 1) * R + k, (N - 1) * R + k2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    let o = 0; I.forEach((ix, m) => { g.addGroup(o, ix.length, m); o += ix.length; }); g.setIndex([].concat(...I)); g.computeVertexNormals();
    return g;
  }
  /* formes et matières communes à toutes les voitures (créées une seule fois) */
  function carShared() {
    if (carS) return carS;
    const box = (w, h, d, x, y, z) => bake(new T.BoxGeometry(w, h, d), x, y, z), both = f => [f(-1), f(1)];
    const trim = join([box(.56, .11, .04, 0, .445, -2.095), box(1.36, .025, .22, 0, .245, -1.98),                 // calandre, lame avant
      box(1.38, .025, .24, 0, 1.11, 1.88), ...both(s => box(.025, .1, .28, s * .69, 1.08, 1.88)), ...both(s => box(.04, .13, .09, s * .36, 1.04, 1.86)),   // aileron
      ...both(s => bake(new T.CylinderGeometry(.05, .05, .12, 10).rotateX(Math.PI / 2), s * .4, .41, 2.08))]);  // échappements
    const mirrors = join(both(s => box(.1, .075, .15, s * .95, .93, -.5)));
    const tail = join([box(1.16, .07, .05, 0, .8, 2.09), ...both(s => box(.3, .13, .05, s * .44, .8, 2.093))]);
    const head = join(both(s => box(.3, .07, .05, s * .4, .525, -2.09)));
    /* roue : pneu + jante alliage dessinée (5 branches), une seule matière */
    const wheel = new T.CylinderGeometry(WR, WR, .25, 22).rotateZ(Math.PI / 2), uv = wheel.attributes.uv, nrm = wheel.attributes.normal;
    for (let k = 0; k < uv.count; k++) if (Math.abs(nrm.getX(k)) < .5) uv.setXY(k, .02, .02);                  // bande de roulement : gomme unie
    const rimT = canvasTex(128, 128, g => { g.fillStyle = '#16181b'; g.fillRect(0, 0, 128, 128); g.translate(64, 64);
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 57, 0, 7); g.stroke();
      const sil = g.createLinearGradient(-44, -44, 44, 44); sil.addColorStop(0, '#f2f4f6'); sil.addColorStop(.5, '#aeb5bc'); sil.addColorStop(1, '#7b838b');
      g.fillStyle = sil; g.beginPath(); g.arc(0, 0, 45, 0, 7); g.fill();
      g.fillStyle = '#1d2024'; g.beginPath(); g.arc(0, 0, 39, 0, 7); g.fill();
      g.fillStyle = '#5d6369'; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.fill();                                  // disque de frein
      g.fillStyle = sil; for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * Math.PI * .4); g.beginPath(); g.moveTo(-7, -6); g.lineTo(-4.5, -42); g.lineTo(4.5, -42); g.lineTo(7, -6); g.closePath(); g.fill(); g.restore(); }
      g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.fillStyle = '#23272b'; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); });
    /* jante vue à grande vitesse : les branches se fondent (sinon elles clignotent) */
    const blurT = canvasTex(64, 64, g => { g.fillStyle = '#16181b'; g.fillRect(0, 0, 64, 64); const q = g.createRadialGradient(32, 32, 0, 32, 32, 22.5);
      [[0, '#9aa1a8'], [.2, '#7b8289'], [.5, '#4d5258'], [.82, '#70777e'], [.93, '#c9ced3'], [1, '#8d949b']].forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.beginPath(); g.arc(32, 32, 22.5, 0, 7); g.fill(); });
    const blobT = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(.55, 'rgba(0,0,0,.6)'); r.addColorStop(.82, 'rgba(0,0,0,.18)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    return carS = { body: carBodyGeo(), trim, mirrors, tail, head, wheel,
      blob: new T.PlaneGeometry(2.25, 4.85).rotateX(-Math.PI / 2), plate: new T.PlaneGeometry(.38, .23),
      glassM: new T.MeshPhongMaterial({ color: 0x0a1014, specular: 0x3a3a3a, shininess: 50, combine: T.MixOperation, reflectivity: .3 }),
      darkM: new T.MeshLambertMaterial({ color: 0x15181b }), wheelM: new T.MeshLambertMaterial({ map: rimT }), wheelFastM: new T.MeshLambertMaterial({ map: blurT }),
      tailM: new T.MeshBasicMaterial({ color: 0xb3161b }), headM: new T.MeshBasicMaterial({ color: 0xf3f7ff }),
      blobM: new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, opacity: .8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), plateM: new T.MeshBasicMaterial({ map: flagTex() }) };
  }
  function kart(p, mine) {
    const S = carShared(), env = envTex(), g = new T.Group(), k = WX === 'nuit' ? .45 : 1;
    const paint = c => new T.MeshPhongMaterial({ color: new T.Color(c), specular: 0x505050, shininess: 45, envMap: env, combine: T.AddOperation, reflectivity: .15 * k });
    if (S.glassM.envMap !== env) { S.glassM.envMap = env; S.glassM.reflectivity = .3 * k; S.glassM.needsUpdate = true; }
    const body = paint(p.body), add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    add(S.body, [body, S.glassM, S.darkM, paint(p.acc)]); add(S.trim, S.darkM); add(S.mirrors, body); add(S.head, S.headM);
    g.userData.tail = add(S.tail, S.tailM.clone());                 // feux arrière : ceux du joueur s'allument au freinage
    add(S.plate, S.plateM, 0, .6, 2.125);
    const front = [];
    g.userData.wheels = [[-WX0, AXF], [WX0, AXF], [-WX0, AXR], [WX0, AXR]].map(([x, z], i) => { const pv = new T.Group(); pv.position.set(x, WR, z); g.add(pv); if (i < 2) front.push(pv); const w = new T.Mesh(S.wheel, S.wheelM); pv.add(w); return w; });
    g.userData.front = front;
    add(S.blob, S.blobM, 0, .06, 0);
    g.rotation.order = 'YXZ';
    g.scale.setScalar(1.1); return g;
  }

  /* trafic : gbaka (minibus vert et jaune) et wôrô-wôrô (taxi avec enseigne) ; pièces et matières partagées */
  function vehicle(kind) {
    const S = carShared(), v = new T.Group(), add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); v.add(m); return m; };
    if (!vanS) { const env = envTex(), ph = c => new T.MeshPhongMaterial({ color: c, specular: 0x404040, shininess: 30, envMap: env, combine: T.AddOperation, reflectivity: .12 });
      vanS = { body: new T.BoxGeometry(2.05, 1.55, 4.9), roof: new T.BoxGeometry(2.0, .5, 4.7), win: new T.BoxGeometry(2.09, .62, 3.4), wind: new T.BoxGeometry(1.86, .7, .06), rack: new T.BoxGeometry(1.7, .14, 3.2), bump: new T.BoxGeometry(2.1, .3, .2),
        sign: new T.BoxGeometry(.7, .26, .3), green: ph(0x1f8a4c), yellow: ph(0xf2c230), white: ph(0xf3efe6), rackM: new T.MeshLambertMaterial({ color: 0x2b2b2b }), signM: new T.MeshBasicMaterial({ color: 0xffe9a8 }) }; }
    if (kind === 'gbaka') {
      add(vanS.body, vanS.green, 0, 1.12, 0); add(vanS.roof, vanS.yellow, 0, 2.12, 0); add(vanS.win, S.glassM, 0, 1.6, .25); add(vanS.wind, S.glassM, 0, 1.62, -2.46);
      add(vanS.rack, vanS.rackM, 0, 2.44, .2); add(vanS.bump, S.darkM, 0, .45, -2.5); add(vanS.bump, S.darkM, 0, .45, 2.5);
      v.userData.wheels = [[-.9, -1.6], [.9, -1.6], [-.9, 1.6], [.9, 1.6]].map(([x, z]) => add(S.wheel, S.wheelM, x, WR + .04, z));
      add(S.blob, S.blobM, 0, .06, 0).scale.set(1.15, 1, 1.15);
    } else {
      const c = vanS.taxi || (vanS.taxi = kart({ body: '#f2c230', acc: '#1f8a4c' })); c.children.forEach(o => v.add(o.clone())); v.userData.wheels = [];
      v.traverse(o => { if (o.isMesh && o.geometry === S.wheel) v.userData.wheels.push(o); });
      add(vanS.sign, vanS.signM, 0, 1.52, -.1); v.scale.setScalar(1.1);
    }
    v.userData.front = []; return v;
  }

  return {
    ok: true,
    init(host) {
      if (renderer) return true;
      try { canvas = document.createElement('canvas'); canvas.className = 'r-3d'; canvas.hidden = true; host.prepend(canvas);
        renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(matchMedia('(pointer: coarse)').matches ? 1.5 : 1.75, devicePixelRatio || 1)); PR0 = renderer.getPixelRatio();
        renderer.shadowMap.enabled = SHADOW; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.debug.checkShaderErrors = false;   // pas de contrôle bloquant après chaque compilation
        // si la carte graphique décroche, on prévient la course (pause) et le décor sera reconstruit
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); builtId = null; dispatchEvent(new Event('race3d-lost')); }); }
      catch (e) { renderer = null; if (canvas) canvas.remove(); return false; }
      cam = new T.PerspectiveCamera(68, innerWidth / innerHeight, .3, 2200);
      addEventListener('resize', () => this.resize()); return true;
    },
    resize() { if (!renderer) return; renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); },
    /** choc (mur ou voiture) : secousse de la caméra et gerbe d'étincelles à l'avant de la voiture */
    bump(v) { bumpT = Math.max(bumpT, v); if (!fx || !me) return;
      me.updateMatrixWorld(); const w = me.localToWorld(V3.set((Math.random() - .5) * 1.6, .4, -1.9));
      for (let k = 0; k < 7; k++) { const p = fx.puffs[fx.pi]; fx.pi = (fx.pi + 1) % fx.puffs.length;
        p.spark = 1; p.life = 1; p.s.visible = true; p.s.position.copy(w); p.s.material.color.setHex(k % 2 ? 0xffd27a : 0xff8a1e); p.s.material.blending = T.AdditiveBlending;
        p.vx = (Math.random() - .5) * 9; p.vz = (Math.random() - .5) * 9; p.vy = 2 + Math.random() * 3; } },
    built: id => builtId === id,
    count: () => nbSrc,
    build(id, P, TAN, HALF, curve, buildings, water, texts) { CURVY = curve.map(c => c > .5); builtId = null; trM = []; vanS = null; build(P, TAN, HALF, buildings, water, texts); shadows(); builtId = id; },
    /** place les karts : pilots = [joueur, ...adversaires] ; boxPos = positions [x, y] des bonus */
    setup(pilots, boxPos, traffic) {
      warmEnd(); const old = karts; old.forEach(k => scene.remove(k)); boxes.forEach(b => scene.remove(b)); trM.forEach(v => scene.remove(v));
      trM = (traffic || []).map(kd => { const v = vehicle(kd); if (SHADOW) v.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; }); scene.add(v); return v; });
      karts = pilots.map((p, i) => { const k = kart(p, !i); scene.add(k); return k; }); me = karts[0];
      old.forEach(k => k.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => { if ((m.isMeshPhongMaterial && m !== carS.glassM) || (o === k.userData.tail && m !== carS.tailM)) m.dispose(); }); }));
      if (SHADOW) karts.forEach(k => k.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; }));
      flame = new T.Mesh(new T.ConeGeometry(.24, 1.5, 8), new T.MeshBasicMaterial({ color: 0xffa62b, transparent: true, opacity: .9 })); flame.rotation.x = Math.PI / 2; flame.position.set(0, .41, 2.85); flame.visible = false; me.add(flame);
      if (WX === 'nuit') { const beam = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(.3, 'rgba(255,248,215,.5)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
        karts.forEach(k => [-.4, .4].forEach(x => { const h = new T.Sprite(new T.SpriteMaterial({ map: beam, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); h.position.set(x, .53, -2.13); h.scale.setScalar(.9); k.add(h); }));
        const spot = new T.SpotLight(0xfff3d6, 2.4, 70, .55, .6, 1); spot.position.set(0, 1, -1); spot.target.position.set(0, 0, -22); me.add(spot, spot.target); }
      const mat = new T.MeshLambertMaterial({ color: 0xffc93c, emissive: 0xb86a00, emissiveIntensity: .55, flatShading: true });
      boxes = boxPos.map(p => { const b = new T.Mesh(new T.BoxGeometry(1.5, 1.5, 1.5), mat); b.position.set(p[0], 1.4, -p[1]); scene.add(b); return b; });
      makeFx();
      if (wave) wave.next = 0;
      this.resize(); t0 = performance.now(); lastT = 0; tuneT = t0; nFr = nSlow = calm = 0;
    },
    hide() { if (canvas) canvas.hidden = true; },
    /** prépare l'affichage petit à petit : une matière à la fois (compilation, textures), sans bloquer l'écran.
        step(0..1) à chaque avancée, done() à la fin. Ensuite plus aucun à-coup quand un objet apparaît en course. */
    warm(step, done) {
      warmEnd(); if (!renderer || !scene) return done();
      const groups = new Map(), all = [];
      scene.traverse(o => { if (!o.material || !(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!groups.has(m)) groups.set(m, []); groups.get(m).push(o); all.push([o, o.visible, o.frustumCulled]); o.visible = false; o.frustumCulled = false; });
      const list = [...groups.values()], run = warmRun = { all }; let i = 0, prev = null;
      if (!list.length) { warmEnd(); return done(); }
      const tick = () => { if (warmRun !== run) return;                              // préparation remplacée ou annulée
        const t = performance.now();
        do { if (prev) prev.forEach(o => { o.visible = false; }); prev = list[i++]; prev.forEach(o => { o.visible = true; }); renderer.render(scene, cam); } while (i < list.length && performance.now() - t < 24);
        step(i / list.length);
        if (i < list.length) requestAnimationFrame(tick); else { warmEnd(); done(); } };
      requestAnimationFrame(tick);
    },
    /** une image : st = { me:{x,y,h,v,steer,drift,boost}, cam, ai:[{x,y,h,v}], boxes:[visible ?], vmax } */
    frame(st) {
      const frameTime = performance.now();
      const t = (frameTime - t0) / 1000;
      const dt = lastT ? Math.min(.05, (frameTime - lastT) / 1000) : 0;
      if (waterTex) { waterTex.offset.x = t * .012; waterTex.offset.y = t * .007; }       // la lagune scintille
      const put = (k, o, roll) => { k.position.set(o.x, 0, -o.y); k.rotation.set(0, -o.h, roll || 0, 'YXZ');
        const wm = o.v > 15 ? carS.wheelFastM : carS.wheelM; k.userData.wheels.forEach(w => { w.rotation.x -= (o.wheelSpeed ?? o.v) * dt / (WR * k.scale.x); if (w.material !== wm) w.material = wm; }); };
      put(me, st.me, (st.me.drift ? st.me.drift * .1 : st.me.steer * .06) * Math.min(1, st.me.v / 12), 0);
      me.rotation.y = -st.me.h - (st.me.drift ? st.me.drift * .35 : st.me.steer * .08);
      me.userData.front.forEach(pv => { pv.rotation.y = -st.me.steer * .38; });                    // les roues avant braquent
      me.userData.tail.material.color.setHex(st.me.brake ? 0xff3b2e : 0xb3161b);                  // feux stop
      flame.visible = st.me.boost > 0; flame.scale.setScalar(.8 + Math.random() * .5);
      st.ai.forEach((a, i) => {
        const kart = karts[i + 1], state = kart.userData;
        const yaw = state.heading === undefined ? 0 : a.h - state.heading;
        const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        const lean = dt > .001 ? Math.max(-.075, Math.min(.075, turn * a.v / dt * .0035)) : 0;
        state.roll = (state.roll || 0) + (lean - (state.roll || 0)) * (1 - Math.exp(-8 * dt));
        put(kart, a, state.roll);
        state.tail.material.color.setHex(dt > 0 && a.v < state.speed - 2 * dt ? 0xff4436 : 0xa9181d);
        state.speed = a.v; state.heading = a.h;
      });
      if (st.tr) st.tr.forEach((o, i) => { if (trM[i]) put(trM[i], o, 0); });
      if (fx) {
        const slide = st.me.v > 4 && (st.me.drift || (Math.abs(st.me.steer) > .6 && st.me.v > st.vmax * .55));
        me.updateMatrixWorld();
        const spray = WX === 'pluie' && st.me.v > 10;
        if (slide || spray) {
          const rl = me.localToWorld(V3.set(-WX0, 0, AXR)).clone(), rr = me.localToWorld(V3.set(WX0, 0, AXR)).clone();
          if (!spray && (!fx.last || fx.last.distanceTo(rl) > .55)) {                       // une trace de gomme tous les 55 cm
            E.set(0, me.rotation.y, 0); Q.setFromEuler(E);
            [rl, rr].forEach(p => { P3.set(p.x, .07, p.z); M.compose(P3, Q, S1); fx.marks.setMatrixAt(fx.mi, M); fx.mi = (fx.mi + 1) % fx.MAXM; fx.marks.count = Math.min(fx.MAXM, fx.marks.count + 1); });
            fx.marks.instanceMatrix.needsUpdate = true; fx.last = rl; }
          if (Math.random() < dt * (spray ? 14 : 24)) { const p = fx.puffs[fx.pi]; fx.pi = (fx.pi + 1) % fx.puffs.length; const w = Math.random() < .5 ? rl : rr;
            p.s.position.set(w.x, .35, w.z); p.life = 1; p.spark = 0; p.s.material.blending = T.NormalBlending; p.s.visible = true; p.s.material.color.setHex(spray ? 0xb7c5ca : 0xc5c1b9); p.vx = (Math.random() - .5) * 1.4; p.vz = (Math.random() - .5) * 1.4; }
        } else fx.last = null;
        fx.puffs.forEach(p => { if (p.life <= 0) return;
          if (p.spark) { p.life -= dt * 3; if (p.life <= 0) { p.s.visible = false; return; } p.vy -= 9 * dt; p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y = Math.max(.05, p.s.position.y + p.vy * dt); p.s.scale.setScalar(.22 * p.life + .05); p.s.material.opacity = p.life; return; }
          p.life -= dt * 1.2; if (p.life <= 0) { p.s.visible = false; return; }
          const a = 1 - p.life; p.s.scale.setScalar(.7 + a * 3.4); p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y += dt * 1.1; p.s.material.opacity = (WX === 'pluie' ? .26 : .48) * p.life; });
        // le kart se cabre en accélérant et plonge du nez au freinage
        const acc = (st.me.v - fx.lastV) / Math.max(dt, .001); fx.lastV = st.me.v;
        fx.pitch += (Math.max(-1, Math.min(1, acc / 10)) * .035 - fx.pitch) * (1 - Math.exp(-9 * dt)); me.rotation.x = fx.pitch;
      }
      boxes.forEach((b, i) => { b.visible = st.boxes[i]; b.rotation.y = t * 1.6; b.rotation.x = t * .9; b.position.y = 1.4 + Math.sin(t * 3 + i) * .18; });
      // le public agite ses drapeaux
      if (wave && wave.list.length && t >= wave.next) { wave.next = t + 1 / 24; wave.list.forEach((f, i) => { E.set(0, f[3], Math.sin(t * (3 + .35 * f[4]) + f[4]) * .32, 'YXZ'); Q.setFromEuler(E); P3.set(f[0], f[2], -f[1]); M.compose(P3, Q, S1); wave.stick.setMatrixAt(i, M); wave.flag.setMatrixAt(i, M); });
        wave.stick.instanceMatrix.needsUpdate = true; wave.flag.instanceMatrix.needsUpdate = true; }
      // caméra au ras de la route, derrière le kart
      const sx = Math.sin(st.cam), cx = Math.cos(st.cam), k = Math.min(1, st.me.v / st.vmax), pt = cam.aspect < 1, back = (pt ? 10.5 : 9.5) + k * 1.5, up = (pt ? 4.6 : 4.2) + k * .2;
      camB += ((st.me.boost > 0 ? 1 : 0) - camB) * .07; bumpT *= .86;
      const shake = (st.me.boost > 0 ? Math.sin(t * 31) * .05 : 0) + (bumpT > .02 ? Math.sin(t * 57) * bumpT * .22 : 0);   // vibration douce en turbo seulement (un tremblement aléatoire rendait les karts flous)
      cam.position.set(st.me.x - sx * (back + camB * 1.6) + shake, up + camB * .25 + shake, -(st.me.y - cx * (back + camB * 1.6)));
      cam.lookAt(st.me.x + sx * 12, 0, -(st.me.y + cx * 12));
      if (st.hood) {
        const heading = -me.rotation.y, dx = Math.sin(heading), dz = -Math.cos(heading);
        cam.position.set(st.me.x + dx * .85, 1.45 + me.rotation.x * .8, -st.me.y + dz * .85);
        cam.lookAt(cam.position.x + dx * 30, .65 + me.rotation.x * 9, cam.position.z + dz * 30);
      }
      const base = pt ? Math.min(100, 2 * Math.atan(Math.tan(31 * Math.PI / 180) / cam.aspect) * 180 / Math.PI) : 64, fov = Math.min(112, base + k * 8 + (st.me.boost > 0 ? 8 : 0));   // portrait : on garde au moins 62° de large
      if (Math.abs(cam.fov - fov) > .2) { cam.fov += (fov - cam.fov) * .12; cam.updateProjectionMatrix(); }
      if (sun) { let tx = st.me.x, ty = 0, tz = -st.me.y;
        if (SUN_TS) { const r = tx * SUN_R.x + tz * SUN_R.z, u = tx * SUN_U.x + tz * SUN_U.z, dr = Math.round(r / SUN_TS) * SUN_TS - r, du = Math.round(u / SUN_TS) * SUN_TS - u;   // ombres calées sur leur grille : elles ne scintillent plus quand on roule
          tx += SUN_R.x * dr + SUN_U.x * du; ty = SUN_U.y * du; tz += SUN_R.z * dr + SUN_U.z * du; }
        sun.position.set(tx + SUN_OFF.x, ty + SUN_OFF.y, tz + SUN_OFF.z); sun.target.position.set(tx, ty, tz); sun.target.updateMatrixWorld(); }
      if (sunDisk) sunDisk.position.copy(cam.position).addScaledVector(SUN_DIR, 1500);
      if (stars) stars.position.copy(cam.position);
      if (drops) { drops.position.set(cam.position.x, cam.position.y - 12, cam.position.z); const a = drops.geometry.attributes.position, d = 38 * dt;
        for (let k = 0; k < a.count; k += 2) { let y = a.getY(k) - d; if (y < 0) y += 40; a.setY(k, y); a.setY(k + 1, y - .9); } a.needsUpdate = true; }
      renderer.render(scene, cam); if (canvas.hidden) canvas.hidden = false;
      // qualité adaptative : part d'images lentes sur 2,5 s (un à-coup isolé ne compte pas). Si l'appareil peine on allège ; s'il a de la marge, la netteté revient.
      const now = performance.now(), ms = lastT ? frameTime - lastT : 16; lastT = frameTime;
      if (ms < 250) { nFr++; if (ms > 24) nSlow++; }
      if (now - tuneT > 2500) { const slow = nFr > 30 && nSlow / nFr > .5, easy = nFr > 100 && nSlow / nFr < .04, pr = renderer.getPixelRatio(); tuneT = now; nFr = nSlow = 0;
        if (slow) { calm = 0; if (sun && sun.castShadow && !shadowOff && !window.AQ_HQ) { shadowOff = true; const sc = sun.shadow.camera; sc.near = .1; sc.far = .2; sc.updateProjectionMatrix();   // ombres coupées sans rien recompiler : carte d'ombre vidée une fois, puis figée
          renderer.shadowMap.needsUpdate = true; renderer.shadowMap.autoUpdate = false; } else if (pr > .8) { if (raised) locked = true; renderer.setPixelRatio(Math.max(.75, pr - .25)); this.resize(); } }
        else if (easy && !locked && pr < PR0 - .01 && ++calm >= 3) { calm = 0; raised = true; renderer.setPixelRatio(Math.min(PR0, pr + .25)); this.resize(); } }
    }
  };
})();
