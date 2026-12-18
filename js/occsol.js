/* ---------- Occupation du sol (classification satellite) ----------
   Carte ESA WorldCover 2021 (Sentinel-1 et Sentinel-2, pixel de 10 m, licence CC BY 4.0), servie par Microsoft Planetary Computer.
   Le service renvoie le code de la classe de chaque pixel (10 = arbres, 50 = bâti…) : on le colorie ici, on rend transparentes
   les classes décochées, et on découpe la couche aux limites de la ville affichée (Abidjan, Daloa, Yamoussoukro, Bouaké). */
(() => {
  if (typeof map === 'undefined' || typeof CITY === 'undefined' || !CITY.geo || !$('baseMenu')) return;
  // classes ESA WorldCover : code, id, couleur officielle, nom, précision
  const CL = [
    [80, 'eau', [0, 100, 200], 'Eau', 'Lagune, mer, fleuves'],
    [10, 'arbres', [0, 100, 0], 'Arbres et forêts', 'Forêts, plantations arborées'],
    [95, 'mangrove', [0, 207, 117], 'Mangroves', ''],
    [90, 'humide', [0, 150, 160], 'Zones humides', 'Marais, herbes inondées'],
    [20, 'arbustes', [255, 187, 34], 'Arbustes', 'Broussailles, jachères'],
    [30, 'herbe', [255, 255, 76], 'Savane et herbes', 'Prairies, pelouses'],
    [40, 'cultures', [240, 150, 255], 'Cultures', 'Champs, maraîchage'],
    [50, 'bati', [175, 178, 188], 'Zone bâtie', 'Quartiers, rues, cours, port'],
    [60, 'nu', [215, 160, 90], 'Sol nu', 'Sable, terre, chantiers']
  ];
  const BY = new Map(CL.map((c, i) => [c[0], i]));
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage plein */ } };
  // pas de mémoire d'une visite à l'autre : la carte s'ouvre sur le fond simple, l'utilisateur active lui-même une couche satellite
  try { ['aq-occsol', 'aq-ndvi', 'aq-evol', 'aq-inond', 'aq-pop', 'aq-heat', 'aq-acc'].forEach(k => localStorage.removeItem(k)); } catch (e) { /* rien */ }
  let on = !!read('aq-occsol', false), off = new Set(read('aq-occsol-off', [])), ver = 0;

  /* ---------- limites de la ville : contour de découpe et emprise ---------- */
  const polys = [];
  CITY.geo.features.forEach(f => { const g = f.geometry; if (!g) return; (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []).forEach(p => polys.push(p)); });
  let W = 180, S = 90, E = -180, N = -90;
  polys.forEach(p => p[0].forEach(([x, y]) => { W = Math.min(W, x); E = Math.max(E, x); S = Math.min(S, y); N = Math.max(N, y); }));
  // la dalle ESA (3° × 3°) qui contient la ville, nommée par son coin sud-ouest : N03W006 pour Abidjan
  const cx = (W + E) / 2, cy = (S + N) / 2, la = Math.floor(cy / 3) * 3, lo = Math.floor(cx / 3) * 3;
  const ITEM = 'ESA_WorldCover_10m_2021_v200_' + (la >= 0 ? 'N' : 'S') + String(Math.abs(la)).padStart(2, '0') + (lo >= 0 ? 'E' : 'W') + String(Math.abs(lo)).padStart(3, '0');
  const TILE = (z, x, y) => 'https://planetarycomputer.microsoft.com/api/data/v1/item/tiles/WebMercatorQuad/' + z + '/' + x + '/' + y +
    '@1x.png?collection=esa-worldcover&item=' + ITEM + '&assets=map&nodata=0&resampling=nearest';
  const lon2x = (lon, z) => (lon + 180) / 360 * 2 ** z;
  const lat2y = (lat, z) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z; };
  const inside = (z, x, y) => lon2x(E, z) >= x && lon2x(W, z) <= x + 1 && lat2y(S, z) >= y && lat2y(N, z) <= y + 1;

  const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = 256; return c; };
  /* masque de la ville pour une tuile : 1 dedans, 0 dehors */
  function mask(z, x, y) {
    const c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.beginPath();
    polys.forEach(p => p.forEach(ring => ring.forEach(([lon, lat], i) => {
      const px = (lon2x(lon, z) - x) * 256, py = (lat2y(lat, z) - y) * 256; i ? g.lineTo(px, py) : g.moveTo(px, py);
    })));
    g.fill('nonzero');
    const d = g.getImageData(0, 0, 256, 256).data, m = new Uint8Array(65536);
    for (let j = 0; j < 65536; j++) m[j] = d[j * 4 + 3] > 127 ? 1 : 0;
    return m;
  }

  /* croisement avec OpenStreetMap (contours exacts des bâtiments et des zones urbaines, déjà chargés pour la carte) :
     sous un bâtiment OSM → bâti ; « sol nu » dans une zone d'habitat, d'industrie, de commerce ou de port → bâti / zone aménagée. */
  const URBAN = ['residential', 'industrial', 'commercial', 'retail', 'railway', 'garages'];
  let osmSeen = false;
  function withOsm(cls, z, x, y) {
    if (typeof OMT === 'undefined' || !map.getSource(OMT)) return;
    const n = 2 ** z, w = (x / n) * 360 - 180, e = ((x + 1) / n) * 360 - 180;
    const lat = t => Math.atan(Math.sinh(Math.PI * (1 - 2 * t / n))) * 180 / Math.PI, nn = lat(y), ss = lat(y + 1);
    const draw = (feats, keep) => {
      const c = canvas(), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; let any = false;
      feats.forEach(f => {
        const gm = f.geometry; if (!gm || (gm.type !== 'Polygon' && gm.type !== 'MultiPolygon')) return;
        const ps = gm.type === 'Polygon' ? [gm.coordinates] : gm.coordinates;
        ps.forEach(p => {
          const r0 = p[0]; let a = 180, b = -180, cc = 90, dd = -90;
          for (const [lo, la] of r0) { if (lo < a) a = lo; if (lo > b) b = lo; if (la < cc) cc = la; if (la > dd) dd = la; }
          if (b < w || a > e || dd < ss || cc > nn) return;
          g.beginPath(); p.forEach(ring => ring.forEach(([lo, la], i) => { const px = (lon2x(lo, z) - x) * 256, py = (lat2y(la, z) - y) * 256; i ? g.lineTo(px, py) : g.moveTo(px, py); }));
          g.fill('evenodd'); any = true;
        });
      });
      if (!any) return;
      const d = g.getImageData(0, 0, 256, 256).data;
      for (let j = 0; j < 65536; j++) if (d[j * 4 + 3] > 127 && keep(cls[j])) cls[j] = BATI;
    };
    try {
      const bld = map.querySourceFeatures(OMT, { sourceLayer: 'building' });
      const lu = map.querySourceFeatures(OMT, { sourceLayer: 'landuse', filter: ['match', ['get', 'class'], URBAN, true, false] });
      if (bld.length || lu.length) osmSeen = true;
      draw(lu, k => k === NU);
      draw(bld, k => k !== 255 && k !== BY.get(80));
    } catch (e) { /* carte pas prête */ }
  }

  /* correction de voisinage : en ville, toits en tôle et cours en terre ressemblent à du sol nu.
     Un pixel « sol nu » entouré à plus de 50 % de bâti (sur ~30 m autour) devient « bâti » ; les grands espaces nus restent nus. */
  const NU = BY.get(60), BATI = BY.get(50);
  function unbare(cls, z) {
    const px = 156543 * Math.cos(cy * Math.PI / 180) / 2 ** z, r = Math.round(30 / px);
    if (r < 1) return;
    const n = 257, ii = new Uint32Array(n * n);
    for (let y = 0; y < 256; y++) { let row = 0; for (let x = 0; x < 256; x++) { row += cls[y * 256 + x] === BATI ? 1 : 0; ii[(y + 1) * n + x + 1] = ii[y * n + x + 1] + row; } }
    const out = [];
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      if (cls[y * 256 + x] !== NU) continue;
      const x0 = Math.max(0, x - r), x1 = Math.min(256, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(256, y + r + 1);
      const b = ii[y1 * n + x1] - ii[y0 * n + x1] - ii[y1 * n + x0] + ii[y0 * n + x0];
      if (b * 2 > (x1 - x0) * (y1 - y0)) out.push(y * 256 + x);
    }
    out.forEach(j => { cls[j] = BATI; });
  }

  /* mise à jour par une classification plus récente (Impact Observatory, Microsoft, Esri — Sentinel-2, 2024) :
     ESA date de 2021 ; là où ESA voit du sable ou de l'eau mais 2024 voit du bâti (ex. nouveau terminal du port), 2024 l'emporte. */
  const IO = 'https://ic.imagery1.arcgis.com/arcgis/rest/services/Sentinel2_10m_LandCover/ImageServer/exportImage';
  const T24 = Date.UTC(2024, 0, 1) + ',' + Date.UTC(2024, 11, 31);
  async function recent(cls, z, x, y, signal) {
    try {
      const R = 20037508.342789244, s = 2 * R / 2 ** z, x0 = -R + x * s, y1 = R - y * s;
      const r = await fetch(IO + '?bbox=' + [x0, y1 - s, x0 + s, y1].map(v => v.toFixed(2)).join(',') + '&bboxSR=3857&imageSR=3857&size=256,256&format=png&f=image' +
        '&renderingRule=' + encodeURIComponent('{"rasterFunction":"None"}') + '&pixelType=U8&interpolation=RSP_NearestNeighbor&time=' + T24, { signal });
      if (!r.ok) return;
      const bmp = await createImageBitmap(await r.blob()), c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(bmp, 0, 0, 256, 256); bmp.close && bmp.close();
      const d = g.getImageData(0, 0, 256, 256).data, EAU = BY.get(80), NU = BY.get(60), BATI = BY.get(50);
      for (let j = 0; j < 65536; j++) {
        const k = cls[j]; if (k === 255) continue;
        const v = d[j * 4];                                 // 1 eau, 2 arbres, 4 végétation inondée, 5 cultures, 7 bâti, 8 sol nu, 11 savane
        if (v === 7 && (k === NU || k === EAU)) cls[j] = BATI;
        else if (v === 8 && k === EAU) cls[j] = NU;         // terre-plein gagné sur la lagune
      }
    } catch (e) { if (e.name === 'AbortError') throw e; }
  }

  /* tuiles brutes (code de classe par pixel, déjà découpé) gardées en mémoire : cocher / décocher ne retélécharge rien */
  const raw = new Map(), EMPTY = new Uint8Array(65536).fill(255);
  async function rawTile(z, x, y, signal) {
    const k = z + '/' + x + '/' + y;
    if (raw.has(k)) return raw.get(k);
    let cls = EMPTY;
    if (inside(z, x, y)) {
      const r = await fetch(TILE(z, x, y), { signal });
      if (r.ok) {
        const bmp = await createImageBitmap(await r.blob()), c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(bmp, 0, 0, 256, 256); bmp.close && bmp.close();
        const px = g.getImageData(0, 0, 256, 256).data, m = mask(z, x, y);
        cls = new Uint8Array(65536);
        for (let j = 0; j < 65536; j++) { const n = m[j] && px[j * 4 + 3] ? BY.get(px[j * 4]) : undefined; cls[j] = n == null ? 255 : n; }
        await recent(cls, z, x, y, signal);
      } else if (r.status !== 404) throw new Error('occupation du sol ' + r.status);
    }
    raw.set(k, cls); if (raw.size > 400) raw.delete(raw.keys().next().value);
    return cls;
  }

  maplibregl.addProtocol('occsol', async (params, ac) => {
    const [z, x, y] = params.url.slice(9).split('?')[0].split('/').map(Number);
    let cls = await rawTile(z, x, y, ac.signal);
    if (cls !== EMPTY) { cls = cls.slice(); withOsm(cls, z, x, y); unbare(cls, z); }
    const c = canvas(), g = c.getContext('2d'), im = g.createImageData(256, 256), d = im.data;
    if (cls !== EMPTY) for (let j = 0, i = 0; j < 65536; j++, i += 4) {
      const n = cls[j]; if (n === 255 || off.has(CL[n][1])) continue;
      const col = CL[n][2]; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return { data: await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer() };
  });

  /* ---------- indice de végétation (NDVI) : une image Sentinel-2 sans nuages par ville, saison sèche ----------
     NDVI = (proche infrarouge − rouge) / (proche infrarouge + rouge). Les images récentes ont un décalage de 1000 sur chaque bande. */
  const SCENES = {
    abidjan: ['29 janvier 2024', ['S2B_MSIL2A_20240129T103209_R108_T30NUM_20240129T151612', 'S2B_MSIL2A_20240129T103209_R108_T30NUL_20240129T151551']],
    daloa: ['26 janvier 2025', ['S2B_MSIL2A_20250126T104229_R008_T29NQH_20250126T143250']],
    yamoussoukro: ['26 janvier 2026', ['S2C_MSIL2A_20260126T104321_R008_T30NTN_20260126T142710']],
    bouake: ['22 décembre 2025', ['S2B_MSIL2A_20251222T104349_R008_T30NTP_20251222T160519']]
  };
  const SC = SCENES[CITY.id];
  const PC = 'https://planetarycomputer.microsoft.com/api/data/v1/mosaic/';
  /* sélection d'images « enregistrée » sur Planetary Computer (valable ~24 h) : gardée 18 h, liée au contenu demandé
     (un changement d'image n'utilise jamais l'ancienne), et vérifiée une fois par visite (si elle a expiré, on la refait) */
  const hashStr = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) >>> 0; return h.toString(36); };
  function pcMosaic(name, body) {
    let p = null;
    return () => p || (p = (async () => {
      const k = 'aq-pc-' + name + '-' + CITY.id + '-' + hashStr(JSON.stringify(body)), c = read(k, null);
      if (c && c.id && c.t > Date.now() - 18 * 3600e3 && await fetch(PC + c.id + '/info').then(r => r.ok).catch(() => false)) return c.id;
      const j = await (await fetch(PC + 'register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
      if (!j.searchid) throw new Error('mosaïque ' + name);
      save(k, { id: j.searchid, t: Date.now() }); return j.searchid;
    })().catch(e => { p = null; throw e; }));
  }
  try { Object.keys(localStorage).filter(k => /^aq-(ndvi|dem|heat)-[a-z]/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) { /* rien */ }   // anciens caches
  const searchId = SC ? pcMosaic('ndvi', { collections: ['sentinel-2-l2a'], 'filter-lang': 'cql2-json', filter: { op: 'in', args: [{ property: 'id' }, SC[1]] } }) : null;
  // dégradé : sol nu / bâti (brun) → végétation faible (jaune) → dense (vert foncé) ; NDVI de −0,2 à 0,9 codé de 0 à 255
  const STOPS = [[0, [150, 95, 55]], [60, [196, 150, 95]], [95, [232, 210, 130]], [125, [200, 220, 110]], [160, [110, 180, 75]], [195, [35, 125, 45]], [255, [5, 70, 30]]];
  const LUT = new Uint8Array(256 * 3);
  for (let v = 0; v < 256; v++) {
    let a = STOPS[0], b = STOPS[STOPS.length - 1];
    for (let s = 1; s < STOPS.length; s++) if (v <= STOPS[s][0]) { a = STOPS[s - 1]; b = STOPS[s]; break; }
    const t = b[0] === a[0] ? 0 : (v - a[0]) / (b[0] - a[0]);
    for (let q = 0; q < 3; q++) LUT[v * 3 + q] = Math.round(a[1][q] + (b[1][q] - a[1][q]) * t);
  }
  const WATER = BY.get(80);
  if (SC) maplibregl.addProtocol('ndvi', async (params, ac) => {
    const [z, x, y] = params.url.slice(7).split('?')[0].split('/').map(Number);
    const c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
    const cls = await rawTile(z, x, y, ac.signal);              // limites de la ville + eau (prises dans la carte ESA)
    if (cls !== EMPTY) {
      const id = await searchId();
      const r = await fetch(PC + id + '/tiles/WebMercatorQuad/' + z + '/' + x + '/' + y + '@1x.png?collection=sentinel-2-l2a&expression=' +
        encodeURIComponent('(B08_b1-B04_b1)/(B08_b1+B04_b1-2000)') + '&rescale=-0.2,0.9&nodata=0', { signal: ac.signal });
      if (r.ok) {
        const bmp = await createImageBitmap(await r.blob()); g.drawImage(bmp, 0, 0, 256, 256); bmp.close && bmp.close();
        const im = g.getImageData(0, 0, 256, 256), d = im.data;
        for (let j = 0, i = 0; j < 65536; j++, i += 4) {
          const n = cls[j];
          if (n === 255 || n === WATER || !d[i + 3]) { d[i + 3] = 0; continue; }
          const v = d[i]; d[i] = LUT[v * 3]; d[i + 1] = LUT[v * 3 + 1]; d[i + 2] = LUT[v * 3 + 2]; d[i + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      } else if (r.status !== 404) throw new Error('NDVI ' + r.status);
    }
    return { data: await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer() };
  });

  /* ---------- zones inondables (estimation à partir du relief Copernicus GLO-30, 30 m) ----------
     Méthode : on compare l'altitude de chaque point à la moyenne de son voisinage (~300 m) : les fonds de vallée et cuvettes,
     plus bas que leurs alentours, recueillent l'eau de pluie. À Abidjan, les terres très basses au bord de la lagune et de la mer s'ajoutent.
     Les altitudes arrivent codées sur 0-255 à partir d'une altitude de base propre à chaque ville (1 unité = 0,5 m à Abidjan, 1 m ailleurs). */
  const DEMB = { abidjan: [0, .5], daloa: [150, 1], yamoussoukro: [120, 1], bouake: [250, 1] }[CITY.id];
  const demId = DEMB ? pcMosaic('dem', { collections: ['cop-dem-glo-30'], 'filter-lang': 'cql2-json', filter: { op: 's_intersects', args: [{ property: 'geometry' },
    { type: 'Polygon', coordinates: [[[W - .05, S - .05], [E + .05, S - .05], [E + .05, N + .05], [W - .05, N + .05], [W - .05, S - .05]]] }] } }) : null;
  const FL = [['Risque élevé', [20, 60, 170]], ['Risque moyen', [60, 130, 220]], ['Risque faible', [150, 200, 240]]];
  const BUF = 24;
  if (DEMB) maplibregl.addProtocol('inond', async (params, ac) => {
    const [z, x, y] = params.url.slice(8).split('?')[0].split('/').map(Number);
    const c = canvas(), g = c.getContext('2d');
    const cls = await rawTile(z, x, y, ac.signal);
    if (cls !== EMPTY) {
      const id = await demId(), [b0, st] = DEMB;
      const r = await fetch(PC + id + '/tiles/WebMercatorQuad/' + z + '/' + x + '/' + y + '@1x.png?collection=cop-dem-glo-30&assets=data&buffer=' + BUF +
        '&rescale=' + b0 + ',' + (b0 + 255 * st) + '&resampling=bilinear', { signal: ac.signal });
      if (r.ok) {
        const bmp = await createImageBitmap(await r.blob()), N2 = 256 + 2 * BUF, cc = document.createElement('canvas'); cc.width = cc.height = N2;
        const gg = cc.getContext('2d', { willReadFrequently: true }); gg.drawImage(bmp, 0, 0, N2, N2); bmp.close && bmp.close();
        const px = gg.getImageData(0, 0, N2, N2).data, el = new Float32Array(N2 * N2);
        for (let j = 0; j < N2 * N2; j++) el[j] = b0 + px[j * 4] * st;
        // moyenne du voisinage (image intégrale), rayon ~300 m
        const mpp = 156543 * Math.cos(cy * Math.PI / 180) / 2 ** z, R = Math.max(2, Math.min(BUF, Math.round(300 / mpp))), n1 = N2 + 1;
        const ii = new Float64Array(n1 * n1);
        for (let yy = 0; yy < N2; yy++) { let row = 0; for (let xx = 0; xx < N2; xx++) { row += el[yy * N2 + xx]; ii[(yy + 1) * n1 + xx + 1] = ii[yy * n1 + xx + 1] + row; } }
        const rs = Math.max(1, Math.round(45 / mpp));    // léger lissage (~45 m) : on gomme le bruit des toits et des arbres
        const im = g.createImageData(256, 256), d = im.data, EAU = BY.get(80);
        const box = (xx, yy, r) => { const x0 = Math.max(0, xx - r), x1 = Math.min(N2, xx + r + 1), y0 = Math.max(0, yy - r), y1 = Math.min(N2, yy + r + 1);
          return (ii[y1 * n1 + x1] - ii[y0 * n1 + x1] - ii[y1 * n1 + x0] + ii[y0 * n1 + x0]) / ((x1 - x0) * (y1 - y0)); };
        for (let yy = 0; yy < 256; yy++) for (let xx = 0; xx < 256; xx++) {
          const j = yy * 256 + xx, k = cls[j]; if (k === 255 || k === EAU) continue;
          const e = box(xx + BUF, yy + BUF, rs), dd = e - box(xx + BUF, yy + BUF, R);
          let lv = -1;
          if (dd <= -6 || (CITY.id === 'abidjan' && e <= 3.5)) lv = 0;
          else if (dd <= -3.5 || (CITY.id === 'abidjan' && e <= 6)) lv = 1;
          else if (dd <= -2) lv = 2;
          if (lv < 0) continue;
          const col = FL[lv][1], i = j * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      } else if (r.status !== 404) throw new Error('relief ' + r.status);
    }
    return { data: await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer() };
  });

  /* ---------- îlots de chaleur : température de surface Landsat 8 / 9 (bande thermique, 30 m), saison sèche, sans nuages ---------- */
  const HEAT = {
    abidjan: ['12 et 13 mars 2026', ['LC08_L2SP_196056_20260312_02_T1', 'LC09_L2SP_195057_20260313_02_T1']],
    daloa: ['19 janvier 2025', ['LC09_L2SP_197055_20250119_02_T1']],
    yamoussoukro: ['19 janvier 2025', ['LC09_L2SP_197055_20250119_02_T1']],
    bouake: ['19 janvier 2025', ['LC09_L2SP_197054_20250119_02_T1', 'LC09_L2SP_197055_20250119_02_T1']]
  }[CITY.id];
  const [T0, T1] = { abidjan: [28, 44], daloa: [32, 44], yamoussoukro: [34, 45], bouake: [34, 45] }[CITY.id] || [30, 45];   // échelle par ville, d'après les températures mesurées (2 % – 98 %)
  const heatId = HEAT ? pcMosaic('heat', { collections: ['landsat-c2-l2'], 'filter-lang': 'cql2-json', filter: { op: 'in', args: [{ property: 'id' }, HEAT[1]] } }) : null;
  const HSTOP = [[0, [49, 54, 149]], [50, [69, 117, 180]], [95, [116, 173, 209]], [130, [254, 224, 144]], [165, [253, 174, 97]], [200, [244, 109, 67]], [230, [215, 48, 39]], [255, [130, 0, 38]]];
  const HLUT = new Uint8Array(256 * 3);
  for (let v = 0; v < 256; v++) {
    let a = HSTOP[0], b = HSTOP[HSTOP.length - 1];
    for (let q = 1; q < HSTOP.length; q++) if (v <= HSTOP[q][0]) { a = HSTOP[q - 1]; b = HSTOP[q]; break; }
    const t = b[0] === a[0] ? 0 : (v - a[0]) / (b[0] - a[0]);
    for (let q = 0; q < 3; q++) HLUT[v * 3 + q] = Math.round(a[1][q] + (b[1][q] - a[1][q]) * t);
  }
  if (HEAT) maplibregl.addProtocol('chaleur', async (params, ac) => {
    const [z, x, y] = params.url.slice(10).split('?')[0].split('/').map(Number);
    const c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
    const cls = await rawTile(z, x, y, ac.signal);
    if (cls !== EMPTY) {
      const id = await heatId();
      const r = await fetch(PC + id + '/tiles/WebMercatorQuad/' + z + '/' + x + '/' + y + '@1x.png?collection=landsat-c2-l2&expression=' +
        encodeURIComponent('lwir11*0.00341802+149-273.15') + '&asset_as_band=true&rescale=' + T0 + ',' + T1 + '&nodata=0&resampling=bilinear', { signal: ac.signal });
      if (r.ok) {
        const bmp = await createImageBitmap(await r.blob()); g.drawImage(bmp, 0, 0, 256, 256); bmp.close && bmp.close();
        const im = g.getImageData(0, 0, 256, 256), d = im.data, EAU = BY.get(80);
        for (let j = 0, i = 0; j < 65536; j++, i += 4) {
          const k = cls[j];
          if (k === 255 || k === EAU || !d[i + 3]) { d[i + 3] = 0; continue; }
          const v = d[i]; d[i] = HLUT[v * 3]; d[i + 1] = HLUT[v * 3 + 1]; d[i + 2] = HLUT[v * 3 + 2]; d[i + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      } else if (r.status !== 404) throw new Error('chaleur ' + r.status);
    }
    return { data: await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer() };
  });

  /* ---------- densité de population (recensements RGPH 2014 et 2021, INS) ----------
     Cartographie dasymétrique : la population officielle de chaque commune (Abidjan) ou de la ville est répartie
     sur ses zones bâties (GHSL 2015 et 2020, mailles de 100 m) : on voit la densité là où les gens habitent vraiment. */
  const POPM = {"abidjan":{"coords":[[-4.172083,5.477084],[-3.807917,5.477084],[-3.807917,5.22625],[-4.172083,5.22625]],"pop":{"2014":4395243,"2021":5616634},"zones":{"Abobo":{"2014":[1030658,7876],"2021":[1340083,10241]},"Adjamé":{"2014":[372978,31774],"2021":[340892,29041]},"Attécoubé":{"2014":[260911,5435],"2021":[313135,6523]},"Cocody":{"2014":[447055,3648],"2021":[692583,5652]},"Koumassi":{"2014":[433139,19346],"2021":[412282,18415]},"Marcory":{"2014":[249858,13906],"2021":[214061,11914]},"Plateau":{"2014":[7488,1194],"2021":[7186,1146]},"Port-Bouët":{"2014":[419033,3566],"2021":[618795,5267]},"Treichville":{"2014":[102580,6932],"2021":[106552,7201]},"Yopougon":{"2014":[1071543,7100],"2021":[1571065,10409]}}},"daloa":{"coords":[[-6.495417,6.922084],[-6.392083,6.922084],[-6.392083,6.834584],[-6.495417,6.834584]],"pop":{"2014":319427,"2021":421879},"zones":{}},"yamoussoukro":{"coords":[[-5.322083,6.87625],[-5.207917,6.87625],[-5.207917,6.747084],[-5.322083,6.747084]],"pop":{"2014":281735,"2021":340234},"zones":{}},"bouake":{"coords":[[-5.07375,7.74375],[-4.975417,7.74375],[-4.975417,7.655417],[-5.07375,7.655417]],"pop":{"2014":608138,"2021":832371},"zones":{}}};
  const PM = POPM[CITY.id], PY = [2014, 2021];
  const PCL = [['moins de 2 000', '#ffeda0'], ['2 000 – 5 000', '#fec45a'], ['5 000 – 10 000', '#fd8d3c'], ['10 000 – 20 000', '#e31a1c'], ['20 000 – 40 000', '#b10026'], ['plus de 40 000', '#6e0028']];
  let popOn = !!PM && read('aq-pop', false), pyear = PY.includes(read('aq-pop-an', 2021)) ? read('aq-pop-an', 2021) : 2021;
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');

  /* ---------- évolution de la ville 2000 → 2025 (GHSL, Commission européenne) : une image par ville et par date, dans img/evol ---------- */
  const EVOL = {"abidjan":{"coords":[[-4.172083,5.477084],[-3.807917,5.477084],[-3.807917,5.22625],[-4.172083,5.22625]],"km2":{"2000":106.7,"2005":110.9,"2010":116.5,"2015":123.3,"2020":130.4,"2025":131.9}},"daloa":{"coords":[[-6.495417,6.922084],[-6.392083,6.922084],[-6.392083,6.834584],[-6.495417,6.834584]],"km2":{"2000":10.2,"2005":11.0,"2010":12.1,"2015":13.3,"2020":14.3,"2025":14.4}},"yamoussoukro":{"coords":[[-5.322083,6.87625],[-5.207917,6.87625],[-5.207917,6.747084],[-5.322083,6.747084]],"km2":{"2000":7.5,"2005":8.0,"2010":8.6,"2015":9.5,"2020":10.5,"2025":10.7}},"bouake":{"coords":[[-5.07375,7.74375],[-4.975417,7.74375],[-4.975417,7.655417],[-5.07375,7.655417]],"km2":{"2000":19.0,"2005":19.5,"2010":20.1,"2015":20.8,"2020":21.9,"2025":22.0}}};
  const EV = EVOL[CITY.id], EP = [2000, 2005, 2010, 2015, 2020, 2025];
  const EVC = [['Déjà bâti en 2000', '#606e82'], ['2000 → 2005', '#ffd650'], ['2005 → 2010', '#ffa028'], ['2010 → 2015', '#f05f1e'], ['2015 → 2020', '#c81e28'], ['2020 → 2025', '#78003c']];
  let evol = !!EV && read('aq-evol', false), year = EP.includes(read('aq-evol-an', 2025)) ? read('aq-evol-an', 2025) : 2025;

  /* ---------- les couches sur la carte (une seule à la fois) ---------- */
  let ndvi = !!SC && read('aq-ndvi', false); if (ndvi && on) on = false; if (evol && (on || ndvi)) evol = false;
  let inond = !!DEMB && read('aq-inond', false); if (inond && (on || ndvi || evol)) inond = false;
  if (popOn && (on || ndvi || evol || inond)) popOn = false;
  /* ---------- accessibilité à pied : temps de marche par les rues OSM (4,5 km/h), lieux du jeu + arrêts de bus OSM ---------- */
  const ACCM = {"abidjan":{"coords":[[-4.17131,5.47628],[-3.80864,5.47628],[-3.80864,5.2269],[-4.17131,5.2269]],"st":{"bus":[56,82,90,6527],"ecole":[38,70,83,1173],"sante":[41,72,83,1194],"marche":[12,40,62,241]}},"daloa":{"coords":[[-6.49395,6.92129],[-6.3925,6.92129],[-6.3925,6.83512],[-6.49395,6.83512]],"st":{"bus":[5,16,28,7],"ecole":[46,84,95,167],"sante":[32,70,86,89],"marche":[5,20,38,9]}},"yamoussoukro":{"coords":[[-5.32133,6.87499],[-5.20923,6.87499],[-5.20923,6.74717],[-5.32133,6.74717]],"st":{"bus":[10,32,50,49],"ecole":[17,55,82,69],"sante":[15,42,61,37],"marche":[7,26,48,15]}},"bouake":{"coords":[[-5.07275,7.74229],[-4.9758,7.74229],[-4.9758,7.6556],[-5.07275,7.6556]],"st":{"bus":[9,24,38,43],"ecole":[46,87,96,273],"sante":[35,69,83,192],"marche":[8,32,57,34]}}};
  const AM = ACCM[CITY.id], ACAT = [['bus', 'Arrêts de bus, gares'], ['ecole', 'Écoles'], ['sante', 'Santé, pharmacies'], ['marche', 'Marchés']].filter(c => AM && AM.st[c[0]]);
  const ACL = [['moins de 5 min', '#1a9850'], ['5 à 10 min', '#91cf60'], ['10 à 15 min', '#fee08b'], ['plus de 15 min', 'transparent']];
  let acc = !!AM && read('aq-acc', false), acat = ACAT.some(c => c[0] === read('aq-acc-cat', 'ecole')) ? read('aq-acc-cat', 'ecole') : (ACAT[0] || [])[0];
  let accPix = null;                                  // image chargée pour lire la classe au toucher
  function loadPix() {
    const im = new Image(); accPix = null;
    im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); accPix = { g, w: im.width, h: im.height, cat: acat }; };
    im.src = 'img/acces/' + CITY.id + '-' + acat + '.png';
  }
  const offAcc = () => { if (acc && (on || ndvi || evol || inond || popOn || heat)) { acc = false; save('aq-acc', false); } };
  let heat = !!HEAT && read('aq-heat', false); if (heat && (on || ndvi || evol || inond || popOn)) heat = false;
  const tiles = () => ['occsol://{z}/{x}/{y}?v=' + ver];
  function ensure() {
    if (map.getSource('occsol')) return;
    map.addSource('occsol', { type: 'raster', tiles: tiles(), tileSize: 256, minzoom: 9, maxzoom: 15, bounds: [W, S, E, N],
      attribution: 'Occupation du sol © <a href="https://esa-worldcover.org/">ESA WorldCover 2021</a> (CC BY 4.0), mise à jour Impact Observatory, Microsoft, Esri 2024 (CC BY 4.0), bâtiments OpenStreetMap' });
    map.addLayer({ id: 'occsol', type: 'raster', source: 'occsol', paint: { 'raster-opacity': .7, 'raster-fade-duration': 200, 'raster-resampling': 'nearest' } },
      map.getLayer('aeroway') ? 'aeroway' : undefined);
    // contours exacts des bâtiments OSM, en gris, par-dessus les pixels de 10 m (dès qu'on zoome)
    // au-dessus de tout sauf les noms : sinon les bâtiments du plan (beige) passent devant et inversent la lecture
    const top = (map.getStyle().layers.find(l => l.type === 'symbol') || {}).id;
    if (typeof OMT !== 'undefined' && map.getSource(OMT)) map.addLayer({ id: 'occ-bld', type: 'fill', source: OMT, 'source-layer': 'building', minzoom: 13,
      paint: { 'fill-color': 'rgb(70,74,88)', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, .55, 15, .95], 'fill-outline-color': 'rgba(20,22,28,.7)' } }, top);
    let tm = 0;                                            // les tuiles OSM arrivent après : on recolore une fois qu'elles sont là
    map.on('sourcedata', e => { if (!on || e.sourceId !== OMT || !e.isSourceLoaded) return; clearTimeout(tm); tm = setTimeout(refresh, 700); });
  }
  function ensureNdvi() {
    if (map.getSource('ndvi')) return;
    map.addSource('ndvi', { type: 'raster', tiles: ['ndvi://{z}/{x}/{y}'], tileSize: 256, minzoom: 9, maxzoom: 15, bounds: [W, S, E, N],
      attribution: 'Indice de végétation : images Sentinel-2 du ' + SC[0] + ' (Copernicus, ESA), via Microsoft Planetary Computer' });
    map.addLayer({ id: 'ndvi', type: 'raster', source: 'ndvi', paint: { 'raster-opacity': .78, 'raster-fade-duration': 200 } },
      map.getLayer('aeroway') ? 'aeroway' : undefined);
  }
  function apply() {
    if (!map.getStyle()) return;
    if (on) { ensure(); map.setLayoutProperty('occsol', 'visibility', 'visible'); }
    else if (map.getLayer('occsol')) map.setLayoutProperty('occsol', 'visibility', 'none');
    if (map.getLayer('occ-bld')) map.setLayoutProperty('occ-bld', 'visibility', on && !off.has('bati') ? 'visible' : 'none');
    // bâtiments en relief du plan : gris foncé eux aussi, sans les couleurs par type, tant que la couche est allumée
    if (occActive()) { darken(); dark3d = true; }
    else if (dark3d) { dark3d = false; try { applyTheme(theme); applyBasemap(basemap, true); } catch (e) { /* carte d'une autre version */ } }
    if (ndvi) { ensureNdvi(); map.setLayoutProperty('ndvi', 'visibility', 'visible'); }
    else if (map.getLayer('ndvi')) map.setLayoutProperty('ndvi', 'visibility', 'none');
    if (heat) {
      if (!map.getSource('chaleur')) {
        map.addSource('chaleur', { type: 'raster', tiles: ['chaleur://{z}/{x}/{y}'], tileSize: 256, minzoom: 9, maxzoom: 14, bounds: [W, S, E, N],
          attribution: 'Îlots de chaleur : température de surface Landsat 8/9 (USGS, NASA) du ' + HEAT[0] + ', via Microsoft Planetary Computer' });
        map.addLayer({ id: 'chaleur', type: 'raster', source: 'chaleur', paint: { 'raster-opacity': .78, 'raster-fade-duration': 200 } }, map.getLayer('aeroway') ? 'aeroway' : undefined);
      }
      map.setLayoutProperty('chaleur', 'visibility', 'visible');
    } else if (map.getLayer('chaleur')) map.setLayoutProperty('chaleur', 'visibility', 'none');
    if (acc) {
      const url = 'img/acces/' + CITY.id + '-' + acat + '.png';
      if (!map.getSource('acces')) {
        map.addSource('acces', { type: 'image', url, coordinates: AM.coords });
        map.addLayer({ id: 'acces', type: 'raster', source: 'acces', paint: { 'raster-opacity': .8, 'raster-resampling': 'nearest', 'raster-fade-duration': 0 } }, map.getLayer('aeroway') ? 'aeroway' : undefined);
      } else map.getSource('acces').updateImage({ url, coordinates: AM.coords });
      map.setLayoutProperty('acces', 'visibility', 'visible');
      if (!accPix || accPix.cat !== acat) loadPix();
    } else if (map.getLayer('acces')) map.setLayoutProperty('acces', 'visibility', 'none');
    if (popOn) {
      const url = 'img/pop/' + CITY.id + '-' + pyear + '.png';
      if (!map.getSource('pop')) {
        map.addSource('pop', { type: 'image', url, coordinates: PM.coords });
        map.addLayer({ id: 'pop', type: 'raster', source: 'pop', paint: { 'raster-opacity': .8, 'raster-resampling': 'nearest', 'raster-fade-duration': 0 } }, map.getLayer('aeroway') ? 'aeroway' : undefined);
      } else map.getSource('pop').updateImage({ url, coordinates: PM.coords });
      map.setLayoutProperty('pop', 'visibility', 'visible');
    } else if (map.getLayer('pop')) map.setLayoutProperty('pop', 'visibility', 'none');
    if (inond) {
      if (!map.getSource('inond')) {
        map.addSource('inond', { type: 'raster', tiles: ['inond://{z}/{x}/{y}'], tileSize: 256, minzoom: 11, maxzoom: 15, bounds: [W, S, E, N],
          attribution: 'Zones inondables : estimation à partir du relief Copernicus GLO-30 (ESA), via Microsoft Planetary Computer' });
        map.addLayer({ id: 'inond', type: 'raster', source: 'inond', paint: { 'raster-opacity': .72, 'raster-fade-duration': 200 } }, map.getLayer('aeroway') ? 'aeroway' : undefined);
      }
      map.setLayoutProperty('inond', 'visibility', 'visible');
    } else if (map.getLayer('inond')) map.setLayoutProperty('inond', 'visibility', 'none');
    if (evol) {
      const url = 'img/evol/' + CITY.id + '-' + year + '.png';
      if (!map.getSource('evol')) {
        map.addSource('evol', { type: 'image', url, coordinates: EV.coords });
        map.addLayer({ id: 'evol', type: 'raster', source: 'evol', paint: { 'raster-opacity': .82, 'raster-resampling': 'nearest', 'raster-fade-duration': 0 } },
          map.getLayer('aeroway') ? 'aeroway' : undefined);
      } else map.getSource('evol').updateImage({ url, coordinates: EV.coords });
      map.setLayoutProperty('evol', 'visibility', 'visible');
    } else if (map.getLayer('evol')) map.setLayoutProperty('evol', 'visibility', 'none');
    paint();
  }
  let dark3d = false;
  const occActive = () => on && !off.has('bati');
  function darken() {
    ['bld', 'bld-hi'].forEach(l => { if (map.getLayer(l)) map.setPaintProperty(l, 'fill-extrusion-color', 'rgb(70,74,88)'); });
    if (map.getLayer('bt')) map.setLayoutProperty('bt', 'visibility', 'none');
    if ($('legend') && !$('legend').hidden && typeof showLegend === 'function') showLegend(false);
  }
  // le plan réapplique ses couleurs (thème, fond, 3D, légende des bâtiments) : on les recoupe aussitôt tant que la couche est allumée
  ['applyTheme', 'applyLegend'].forEach(fn => {
    const orig = window[fn]; if (typeof orig !== 'function') return;
    window[fn] = function () { const r = orig.apply(this, arguments); if (occActive() && map.getStyle()) darken(); return r; };
  });
  if ($('legendBtn')) $('legendBtn').addEventListener('click', () => { if (occActive()) { showLegend(false); if (typeof toast === 'function') toast('Éteins « Occupation du sol » pour voir les types de bâtiments', '', 1600); } });
  function refresh() { ver++; const s = map.getSource('occsol'); if (s && s.setTiles) s.setTiles(tiles()); }

  /* ---------- le menu : interrupteurs + une case par classe + légende du NDVI ---------- */
  const box = document.createElement('div');
  box.className = 'occsol';
  box.innerHTML = `<p class="kicker">Classification satellite</p>
    <button type="button" class="occ-tog" role="switch" aria-checked="false"><i class="sw sw-occ"></i><span><b>Occupation du sol</b><small>Dans les limites de ${CITY.name}</small></span></button>
    <div class="occ-list">${CL.map(([, id, c, n, s]) => `<label class="occ-it"><input type="checkbox" data-occ="${id}"><i style="background:rgb(${c})"></i><span>${n}${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}
    <div class="occ-it occ-note"><i style="background:rgb(70,74,88)"></i><span>Bâtiments<small>Contours exacts OpenStreetMap, en zoomant (avec « Zone bâtie »)</small></span></div>
    <p class="occ-src">ESA WorldCover 2021, mis à jour avec la classification 2024 (Impact Observatory, Esri) et les bâtiments OpenStreetMap · 10 m</p></div>
    ${SC ? `<button type="button" class="occ-tog ndvi-tog" role="switch" aria-checked="false"><i class="sw sw-ndvi"></i><span><b>Indice de végétation</b><small>NDVI : quantité de verdure</small></span></button>
    <div class="ndvi-leg"><i class="ndvi-bar"></i><div class="ndvi-lab"><span>Sol nu, bâti</span><span>Herbes, jardins</span><span>Forêt dense</span></div>
    <p class="occ-src">Image Sentinel-2 du ${SC[0]} (saison sèche, sans nuages) · 10 m · eau masquée</p></div>` : ''}
    ${EV ? `<button type="button" class="occ-tog evol-tog" role="switch" aria-checked="false"><i class="sw sw-evol"></i><span><b>Évolution de la ville</b><small>Le bâti de 2000 à 2025, tous les 5 ans</small></span></button>
    <div class="evol-box"><div class="evol-head"><b class="evol-an"></b><span class="evol-km"></span></div>
    <input type="range" class="evol-range" min="0" max="5" step="1" aria-label="Année"><div class="evol-ticks">${EP.map(e => `<span>${e}</span>`).join('')}</div>
    <div class="evol-leg">${EVC.map(([n, c], i) => `<span data-i="${i}"><i style="background:${c}"></i>${n}</span>`).join('')}</div>
    <p class="occ-src">GHSL 2023, Commission européenne (Landsat et Sentinel) · 100 m · surface bâtie</p></div>` : ''}
    ${HEAT ? `<button type="button" class="occ-tog heat-tog" role="switch" aria-checked="false"><i class="sw sw-heat"></i><span><b>Îlots de chaleur</b><small>Température du sol mesurée par satellite</small></span></button>
    <div class="heat-box"><i class="heat-bar"></i><div class="ndvi-lab"><span>${T0} °C</span><span>${(T0 + T1) / 2} °C</span><span>${T1} °C et plus</span></div>
    <p class="occ-src">Landsat 8 / 9, images du ${HEAT[0]} vers 10 h 30 (saison sèche, sans nuages) · 30 m · eau masquée. Température de la surface (toits, routes, sol), plus forte que celle de l'air. À comparer avec l'indice de végétation : là où il y a des arbres, il fait plus frais.</p></div>` : ''}
    ${AM ? `<button type="button" class="occ-tog acc-tog" role="switch" aria-checked="false"><i class="sw sw-acc"></i><span><b>Accessibilité à pied</b><small>Temps de marche par les rues</small></span></button>
    <div class="acc-box"><div class="pop-yr acc-cat">${ACAT.map(c => `<button type="button" data-ac="${c[0]}">${c[1]}</button>`).join('')}</div>
    <div class="pop-tot acc-tot"></div>
    <div class="evol-leg">${ACL.map(([n, c]) => `<span><i style="background:${c};${c === 'transparent' ? 'box-shadow:inset 0 0 0 1px currentColor' : ''}"></i>${n}</span>`).join('')}</div>
    <p class="occ-src">Calcul par les rues et chemins OpenStreetMap, à 4,5 km/h, depuis les lieux connus d'OSM (il en manque sûrement). Population : recensement 2021 réparti sur le bâti. Touche la carte pour lire le temps à un endroit.</p></div>` : ''}
    ${PM ? `<button type="button" class="occ-tog pop-tog" role="switch" aria-checked="false"><i class="sw sw-pop"></i><span><b>Densité de population</b><small>Recensements officiels 2014 et 2021</small></span></button>
    <div class="pop-box"><div class="pop-yr">${PY.map(y => `<button type="button" data-py="${y}">${y}</button>`).join('')}</div>
    <div class="pop-tot"></div>
    <div class="evol-leg pop-leg">${PCL.map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div><p class="occ-src pop-unit">habitants par km² de zone bâtie</p>
    ${PM.zones && Object.keys(PM.zones).length ? `<table class="pop-tab"><thead><tr><th>Commune</th><th>2014</th><th>2021</th></tr></thead><tbody>${Object.entries(PM.zones).sort((a, b) => b[1][2021][0] - a[1][2021][0]).map(([n, v]) => `<tr><td>${n}</td><td>${fmt(v[2014][0])}</td><td>${fmt(v[2021][0])}</td></tr>`).join('')}</tbody></table>` : ''}
    <p class="occ-src">Population : RGPH 2014 et 2021 (Institut national de la statistique)${CITY.id === 'abidjan' ? ', par commune' : ', total de la commune'}. Répartition sur le bâti GHSL (100 m) par le site : estimation.</p></div>` : ''}
    ${DEMB ? `<button type="button" class="occ-tog inond-tog" role="switch" aria-checked="false"><i class="sw sw-inond"></i><span><b>Zones inondables</b><small>Fonds de vallée et terres basses</small></span></button>
    <div class="inond-box"><div class="evol-leg">${FL.map(([n, c]) => `<span><i style="background:rgb(${c})"></i>${n}</span>`).join('')}</div>
    <p class="occ-src">Estimation à partir du relief (Copernicus GLO-30, 30 m) : zones plus basses que leurs alentours, où l'eau de pluie s'accumule${CITY.id === 'abidjan' ? ', et terres très basses au bord de la lagune' : ''}. Indicatif : ne remplace pas un plan officiel de prévention des risques.</p></div>` : ''}`;
  $('baseMenu').appendChild(box);
  // bouton « Comparer » : rideau à glisser, satellite à gauche, couche active à droite (visible seulement si une couche est allumée)
  const ctog = document.createElement('button'); ctog.type = 'button'; ctog.className = 'occ-tog cmp-tog'; ctog.setAttribute('role', 'switch'); ctog.hidden = true;
  ctog.innerHTML = '<i class="sw sw-cmp"></i><span><b>Comparer avec le satellite</b><small>Glisse la barre : satellite à gauche, couche à droite</small></span>';
  box.querySelector(':scope > .kicker').after(ctog);
  /* menu repliable : « Fond de carte » et « Classification satellite » se plient / déplient d'un toucher (choix gardé) */
  (() => {
    const menu = $('baseMenu'), fold = read('aq-bm-fold', {});
    const make = (kick, items, key, sub) => {
      const sec = document.createElement('div'); sec.className = 'bm-sec'; kick.after(sec); items.forEach(el => sec.appendChild(el));
      const b = document.createElement('button'); b.type = 'button'; b.className = 'bm-head'; b.setAttribute('role', 'button');
      b.innerHTML = `<span>${kick.textContent}</span><em class="bm-cur"></em><i class="bm-chev" aria-hidden="true"></i>`; kick.replaceWith(b);
      const set = v => { sec.hidden = v; b.setAttribute('aria-expanded', !v); const c = sub && sub(); b.querySelector('.bm-cur').textContent = v && c ? c : ''; };
      set(!!fold[key]);
      b.addEventListener('click', e => { e.stopPropagation(); fold[key] = !sec.hidden; save('aq-bm-fold', fold); set(fold[key]); click(); });
      return () => set(!!fold[key]);
    };
    const k1 = menu.querySelector(':scope > .kicker');
    const r1 = k1 && make(k1, [...menu.querySelectorAll(':scope > [data-base]')], 'fond', () => { const b = menu.querySelector('[data-base][aria-checked="true"] b'); return b ? b.textContent : ''; });
    const k2 = box.querySelector(':scope > .kicker');
    const r2 = k2 && make(k2, [...box.children].filter(el => el !== k2), 'sat', () => { const t = box.querySelector('.occ-tog[aria-checked="true"] b'); return t ? t.textContent : ''; });
    $('satBtn').addEventListener('click', () => { r1 && r1(); r2 && r2(); });
  })();
  const tog = box.querySelector('.occ-tog:not(.cmp-tog)'), list = box.querySelector('.occ-list'), ntog = box.querySelector('.ndvi-tog'), nleg = box.querySelector('.ndvi-leg'),
    etog = box.querySelector('.evol-tog'), ebox = box.querySelector('.evol-box'), erange = box.querySelector('.evol-range'),
    itog = box.querySelector('.inond-tog'), ibox = box.querySelector('.inond-box'), ptog = box.querySelector('.pop-tog'), pbox = box.querySelector('.pop-box'), htog = box.querySelector('.heat-tog'), hbox = box.querySelector('.heat-box'), atog = box.querySelector('.acc-tog'), abox = box.querySelector('.acc-box');
  function paint() {
    tog.setAttribute('aria-checked', on); list.hidden = !on;
    if (ntog) { ntog.setAttribute('aria-checked', ndvi); nleg.hidden = !ndvi; }
    if (itog) { itog.setAttribute('aria-checked', inond); ibox.hidden = !inond; }
    if (atog) {
      atog.setAttribute('aria-checked', acc); abox.hidden = !acc;
      abox.querySelectorAll('[data-ac]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ac === acat));
      const st = AM.st[acat], nm = (ACAT.find(c => c[0] === acat) || [])[1] || '';
      abox.querySelector('.acc-tot').innerHTML = `<b>${st[1]} %</b> des habitants à moins de 10 min à pied <span>(${st[0]} % à 5 min, ${st[2]} % à 15 min · ${fmt(st[3])} lieux)</span>`;
    }
    if (htog) { htog.setAttribute('aria-checked', heat); hbox.hidden = !heat; }
    if (ptog) {
      ptog.setAttribute('aria-checked', popOn); pbox.hidden = !popOn;
      pbox.querySelectorAll('[data-py]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.py === pyear));
      const a = PM.pop[2014], b = PM.pop[2021];
      pbox.querySelector('.pop-tot').innerHTML = `<b>${fmt(PM.pop[pyear])}</b> habitants en ${pyear}` + (pyear === 2021 ? ` <span>(+${Math.round((b - a) / a * 100)} % depuis 2014)</span>` : '');
    }
    if (etog) {
      etog.setAttribute('aria-checked', evol); ebox.hidden = !evol;
      const i = EP.indexOf(year); erange.value = i; box.querySelector('.evol-an').textContent = year;
      const k = EV.km2[year], k0 = EV.km2[2000];
      box.querySelector('.evol-km').textContent = k + ' km² bâtis' + (year > 2000 ? ' (+' + Math.round((k - k0) / k0 * 100) + ' % depuis 2000)' : '');
      box.querySelectorAll('.evol-leg [data-i]').forEach(x => { x.style.opacity = +x.dataset.i <= i ? 1 : .35; });
    }
    box.querySelectorAll('[data-occ]').forEach(i => { i.checked = !off.has(i.dataset.occ); });
  }
  const click = () => { if (typeof SFX !== 'undefined' && SFX.click) SFX.click(); };
  tog.onclick = e => {
    e.stopPropagation(); on = !on; if (on) ndvi = false; evol = false; inond = false; popOn = false; heat = false; save('aq-heat', heat); save('aq-pop', popOn); save('aq-inond', inond); save('aq-occsol', on); save('aq-ndvi', ndvi); save('aq-evol', evol); offAcc(); apply(); click();
    if (typeof toast === 'function') toast(on ? 'Occupation du sol affichée' : 'Occupation du sol masquée', '', 900);
  };
  if (ntog) ntog.onclick = e => {
    e.stopPropagation(); ndvi = !ndvi; if (ndvi) on = false; evol = false; inond = false; popOn = false; heat = false; save('aq-heat', heat); save('aq-pop', popOn); save('aq-inond', inond); save('aq-occsol', on); save('aq-ndvi', ndvi); save('aq-evol', evol); offAcc(); apply(); click();
    if (typeof toast === 'function') toast(ndvi ? 'Indice de végétation affiché' : 'Indice de végétation masqué', '', 900);
  };
  if (atog) {
    atog.onclick = e => {
      e.stopPropagation(); acc = !acc; if (acc) { on = false; ndvi = false; evol = false; inond = false; popOn = false; heat = false; }
      save('aq-occsol', on); save('aq-ndvi', ndvi); save('aq-evol', evol); save('aq-inond', inond); save('aq-pop', popOn); save('aq-heat', heat); save('aq-acc', acc); apply(); click();
      if (typeof toast === 'function') toast(acc ? 'Accessibilité à pied affichée' : 'Accessibilité à pied masquée', '', 900);
    };
    abox.onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-ac]'); if (!b) return; acat = b.dataset.ac; save('aq-acc-cat', acat); apply(); click(); };
    map.on('click', e => {
      if (!acc || !accPix || accPix.cat !== acat) return;
      const [[w0, n0], , [e0, s0]] = AM.coords, ln = e.lngLat;
      if (ln.lng < w0 || ln.lng > e0 || ln.lat < s0 || ln.lat > n0) return;
      const x = Math.floor((ln.lng - w0) / (e0 - w0) * accPix.w), y = Math.floor((n0 - ln.lat) / (n0 - s0) * accPix.h);
      const d = accPix.g.getImageData(x, y, 1, 1).data, nm = ((ACAT.find(c => c[0] === acat) || [])[1] || '').toLowerCase();
      const t = !d[3] ? 'plus de 15 min' : d[1] < 170 && d[0] < 80 ? 'moins de 5 min' : d[0] < 200 ? 'entre 5 et 10 min' : 'entre 10 et 15 min';
      if (typeof toast === 'function') toast('Ici : ' + nm + ' à ' + t + ' à pied', '', 2200);
    });
  }
  if (htog) htog.onclick = e => {
    e.stopPropagation(); heat = !heat; if (heat) { on = false; ndvi = false; evol = false; inond = false; popOn = false; }
    save('aq-occsol', on); save('aq-ndvi', ndvi); save('aq-evol', evol); save('aq-inond', inond); save('aq-pop', popOn); save('aq-heat', heat); offAcc(); apply(); click();
    if (typeof toast === 'function') toast(heat ? 'Îlots de chaleur affichés' : 'Îlots de chaleur masqués', '', 900);
  };
  if (ptog) {
    ptog.onclick = e => {
      e.stopPropagation(); popOn = !popOn; if (popOn) { on = false; ndvi = false; evol = false; inond = false; heat = false; save('aq-heat', heat); }
      save('aq-occsol', on); save('aq-ndvi', ndvi); save('aq-evol', evol); save('aq-inond', inond); save('aq-pop', popOn); offAcc(); apply(); click();
      if (typeof toast === 'function') toast(popOn ? 'Densité de population affichée' : 'Densité de population masquée', '', 900);
    };
    pbox.onclick = e => { const b = e.target.closest('[data-py]'); if (!b) return; pyear = +b.dataset.py; save('aq-pop-an', pyear); offAcc(); apply(); click(); };
  }
  if (itog) itog.onclick = e => {
    e.stopPropagation(); inond = !inond; if (inond) { on = false; ndvi = false; evol = false; popOn = false; heat = false; save('aq-heat', heat); save('aq-pop', popOn); }
    save('aq-occsol', on); save('aq-ndvi', ndvi); save('aq-evol', evol); save('aq-inond', inond); offAcc(); apply(); click();
    if (typeof toast === 'function') toast(inond ? 'Zones inondables affichées' : 'Zones inondables masquées', '', 900);
  };
  if (etog) {
    etog.onclick = e => {
      e.stopPropagation(); evol = !evol; if (evol) { on = false; ndvi = false; inond = false; popOn = false; heat = false; save('aq-heat', heat); save('aq-pop', popOn); save('aq-inond', inond); } save('aq-occsol', on); save('aq-ndvi', ndvi); save('aq-evol', evol); offAcc(); apply(); click();
      if (typeof toast === 'function') toast(evol ? 'Évolution de la ville affichée' : 'Évolution de la ville masquée', '', 900);
    };
    erange.oninput = () => { year = EP[+erange.value]; save('aq-evol-an', year); apply(); };
  }
  list.onchange = e => {
    const i = e.target.closest('[data-occ]'); if (!i) return;
    if (i.checked) off.delete(i.dataset.occ); else off.add(i.dataset.occ);
    save('aq-occsol-off', [...off]); refresh(); apply();
  };
  box.onclick = e => e.stopPropagation();
  paint();
  if (map.loaded() || map.isStyleLoaded()) apply(); else map.once('load', apply);
  /* ---------- rideau de comparaison : une 2e carte (satellite seul, sans interaction) créée seulement à la demande ---------- */
  let cmp = null, cmpX = .5;
  const anyOn = () => on || ndvi || evol || inond || popOn || heat || acc;
  const curName = () => { const t = box.querySelector('.occ-tog[aria-checked="true"]:not(.cmp-tog) b'); return t ? t.textContent : ''; };
  function cmpOff() {
    if (!cmp) return;
    map.off('move', cmp.sync); removeEventListener('resize', cmp.place); cmp.m.remove(); cmp.el.remove(); cmp.bar.remove(); cmp = null;
  }
  function cmpOn() {
    if (cmp) return;
    const el = document.createElement('div'); el.className = 'cmp-map'; $('map').after(el);
    const m = new maplibregl.Map({ container: el, interactive: false, attributionControl: false, fadeDuration: 0, maxPitch: 85,
      pixelRatio: Math.min(devicePixelRatio || 1, 1.5), center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(),
      style: { version: 8, sources: { sat: { type: 'raster', tileSize: 256, maxzoom: 19, tiles: ['esri://{z}/{y}/{x}'] } }, layers: [{ id: 'sat', type: 'raster', source: 'sat' }] } });
    const sync = () => m.jumpTo({ center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(), padding: map.getPadding() });
    const bar = document.createElement('div'); bar.className = 'cmp-bar';
    bar.innerHTML = '<span class="cmp-l">Satellite</span><button type="button" class="cmp-h" aria-label="Glisser pour comparer"><i></i></button><span class="cmp-r"></span>';
    el.after(bar);
    const place = () => { const x = Math.round(cmpX * innerWidth); el.style.clipPath = `inset(0 ${innerWidth - x}px 0 0)`; bar.style.left = x + 'px'; };
    const h = bar.querySelector('.cmp-h');
    h.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); h.setPointerCapture(e.pointerId); bar.classList.add('drag');
      h.onpointermove = ev => { cmpX = Math.min(.97, Math.max(.03, ev.clientX / innerWidth)); place(); };
      h.onpointerup = h.onpointercancel = () => { h.onpointermove = null; bar.classList.remove('drag'); };
    });
    h.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { cmpX = Math.min(.97, Math.max(.03, cmpX + (e.key === 'ArrowLeft' ? -.05 : .05))); place(); } });
    map.on('move', sync); addEventListener('resize', place);
    cmp = { m, el, bar, sync, place }; place(); sync();
  }
  function cmpPaint() {
    ctog.hidden = !anyOn(); if (!anyOn()) cmpOff();
    ctog.setAttribute('aria-checked', !!cmp);
    if (cmp) cmp.bar.querySelector('.cmp-r').textContent = curName();
  }
  const apply0 = apply; apply = function () { apply0(); cmpPaint(); };
  ctog.addEventListener('click', e => {
    e.stopPropagation(); if (cmp) cmpOff(); else if (anyOn()) { cmpOn(); $('baseMenu').hidden = true; $('satBtn').setAttribute('aria-expanded', false); }
    cmpPaint(); click();
    if (cmp && typeof toast === 'function') toast('Glisse la barre pour comparer', '', 1400);
  });
  cmpPaint();
  window.AQ_OCCSOL = { set: v => { on = !!v; if (on) ndvi = false; save('aq-occsol', on); apply(); }, ndvi: v => { ndvi = !!v && !!SC; if (ndvi) on = false; save('aq-ndvi', ndvi); apply(); },
    item: ITEM, bbox: [W, S, E, N], classes: CL.map(c => c[1]), scene: SC && SC[0], acc: (v, c) => { acc = !!v && !!AM; if (c) acat = c; if (acc) { on = false; ndvi = false; evol = false; inond = false; popOn = false; heat = false; } apply(); }, heat: v => { heat = !!v && !!HEAT; if (heat) { on = false; ndvi = false; evol = false; inond = false; popOn = false; } apply(); }, pop: (v, y) => { popOn = !!v && !!PM; if (y) pyear = y; if (popOn) { on = false; ndvi = false; evol = false; inond = false; } apply(); }, inond: v => { inond = !!v && !!DEMB; if (inond) { on = false; ndvi = false; evol = false; } apply(); }, evol: (v, y) => { evol = !!v && !!EV; if (y) year = y; if (evol) { on = false; ndvi = false; } apply(); } };
})();
