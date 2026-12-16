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
    [50, 'bati', [250, 0, 0], 'Bâti', 'Maisons, routes, zones urbaines'],
    [60, 'nu', [180, 180, 180], 'Sol nu', 'Sable, terre, chantiers']
  ];
  const BY = new Map(CL.map((c, i) => [c[0], i]));
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage plein */ } };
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
      } else if (r.status !== 404) throw new Error('occupation du sol ' + r.status);
    }
    raw.set(k, cls); if (raw.size > 400) raw.delete(raw.keys().next().value);
    return cls;
  }

  maplibregl.addProtocol('occsol', async (params, ac) => {
    const [z, x, y] = params.url.slice(9).split('?')[0].split('/').map(Number);
    const cls = await rawTile(z, x, y, ac.signal);
    const c = canvas(), g = c.getContext('2d'), im = g.createImageData(256, 256), d = im.data;
    if (cls !== EMPTY) for (let j = 0, i = 0; j < 65536; j++, i += 4) {
      const n = cls[j]; if (n === 255 || off.has(CL[n][1])) continue;
      const col = CL[n][2]; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return { data: await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer() };
  });

  const tiles = () => ['occsol://{z}/{x}/{y}?v=' + ver];
  function ensure() {
    if (map.getSource('occsol')) return;
    map.addSource('occsol', { type: 'raster', tiles: tiles(), tileSize: 256, minzoom: 9, maxzoom: 15, bounds: [W, S, E, N],
      attribution: 'Occupation du sol © <a href="https://esa-worldcover.org/">ESA WorldCover 2021</a> (CC BY 4.0), via Microsoft Planetary Computer' });
    map.addLayer({ id: 'occsol', type: 'raster', source: 'occsol', paint: { 'raster-opacity': .7, 'raster-fade-duration': 200, 'raster-resampling': 'nearest' } },
      map.getLayer('aeroway') ? 'aeroway' : undefined);
  }
  function apply() {
    if (!map.getStyle()) return;
    if (on) { ensure(); map.setLayoutProperty('occsol', 'visibility', 'visible'); }
    else if (map.getLayer('occsol')) map.setLayoutProperty('occsol', 'visibility', 'none');
    paint();
  }
  function refresh() { ver++; const s = map.getSource('occsol'); if (s && s.setTiles) s.setTiles(tiles()); }

  /* ---------- le menu : interrupteur + une case par classe ---------- */
  const box = document.createElement('div');
  box.className = 'occsol';
  box.innerHTML = `<p class="kicker">Classification satellite</p>
    <button type="button" class="occ-tog" role="switch" aria-checked="false"><i class="sw sw-occ"></i><span><b>Occupation du sol</b><small>Dans les limites de ${CITY.name}</small></span></button>
    <div class="occ-list">${CL.map(([, id, c, n, s]) => `<label class="occ-it"><input type="checkbox" data-occ="${id}"><i style="background:rgb(${c})"></i><span>${n}${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}
    <p class="occ-src">ESA WorldCover 2021 · satellites Sentinel · 10 m</p></div>`;
  $('baseMenu').appendChild(box);
  const tog = box.querySelector('.occ-tog'), list = box.querySelector('.occ-list');
  function paint() {
    tog.setAttribute('aria-checked', on); list.hidden = !on;
    box.querySelectorAll('[data-occ]').forEach(i => { i.checked = !off.has(i.dataset.occ); });
  }
  tog.onclick = e => {
    e.stopPropagation(); on = !on; save('aq-occsol', on); apply();
    if (typeof SFX !== 'undefined' && SFX.click) SFX.click();
    if (typeof toast === 'function') toast(on ? 'Occupation du sol affichée' : 'Occupation du sol masquée', '', 900);
  };
  list.onchange = e => {
    const i = e.target.closest('[data-occ]'); if (!i) return;
    if (i.checked) off.delete(i.dataset.occ); else off.add(i.dataset.occ);
    save('aq-occsol-off', [...off]); refresh();
  };
  list.onclick = e => e.stopPropagation();
  paint();
  if (map.loaded() || map.isStyleLoaded()) apply(); else map.once('load', apply);
  window.AQ_OCCSOL = { set: v => { on = !!v; save('aq-occsol', on); apply(); }, item: ITEM, bbox: [W, S, E, N], classes: CL.map(c => c[1]) };
})();
