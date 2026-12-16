/* ---------- Occupation du sol (classification satellite) ----------
   Carte Sentinel-2 à 10 m (Impact Observatory, Microsoft, Esri, licence CC BY 4.0), servie par Esri.
   Chaque tuile est recoloriée dans le navigateur : on rend transparentes les classes décochées.
   Marche pour toutes les villes (Abidjan, Daloa, Yamoussoukro, Bouaké) : même carte, même code. */
(() => {
  if (typeof map === 'undefined' || !$('baseMenu')) return;
  const URL = 'https://ic.imagery1.arcgis.com/arcgis/rest/services/Sentinel2_10m_LandCover/ImageServer/exportImage';
  // couleurs exactes renvoyées par le service → classe
  const CL = [
    ['eau', [26, 91, 171], 'Eau', 'Lagune, mer, fleuves'],
    ['arbres', [53, 130, 33], 'Arbres et forêts', ''],
    ['mangrove', [135, 209, 158], 'Végétation inondée', 'Mangroves, marais'],
    ['herbe', [239, 207, 168], 'Savane et herbes', ''],
    ['cultures', [255, 219, 92], 'Cultures', 'Champs, plantations'],
    ['bati', [237, 2, 42], 'Bâti', 'Maisons, routes, zones urbaines'],
    ['nu', [237, 233, 228], 'Sol nu', 'Sable, terre, chantiers']
  ];
  const KEY = c => (c[0] << 16) | (c[1] << 8) | c[2];
  const IDX = new Map(CL.map((c, i) => [KEY(c[1]), i]));
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage plein */ } };
  let on = !!read('aq-occsol', false), off = new Set(read('aq-occsol-off', [])), ver = 0;

  /* tuiles brutes gardées en mémoire : cocher / décocher une classe ne retélécharge rien */
  const raw = new Map();
  const R = 20037508.342789244;
  async function rawTile(z, x, y, signal) {
    const k = z + '/' + x + '/' + y;
    if (raw.has(k)) return raw.get(k);
    const s = 2 * R / 2 ** z, x0 = -R + x * s, y1 = R - y * s;
    const u = URL + '?bbox=' + [x0, y1 - s, x0 + s, y1].map(v => v.toFixed(2)).join(',') + '&bboxSR=3857&imageSR=3857&size=256,256&format=png&f=image';
    const r = await fetch(u, { signal }); if (!r.ok) throw new Error('occsol ' + r.status);
    const bmp = await createImageBitmap(await r.blob()), c = OffscreenCanvasOr(256), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bmp, 0, 0, 256, 256); bmp.close && bmp.close();
    const px = g.getImageData(0, 0, 256, 256).data, cls = new Uint8Array(256 * 256);
    for (let i = 0, j = 0; j < cls.length; i += 4, j++) { const n = IDX.get((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]); cls[j] = n == null ? 255 : n; }
    raw.set(k, cls); if (raw.size > 400) raw.delete(raw.keys().next().value);
    return cls;
  }
  function OffscreenCanvasOr(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }

  maplibregl.addProtocol('occsol', async (params, ac) => {
    const [z, x, y] = params.url.slice(9).split('?')[0].split('/').map(Number);
    const cls = await rawTile(z, x, y, ac.signal);
    const c = OffscreenCanvasOr(256), g = c.getContext('2d'), im = g.createImageData(256, 256), d = im.data;
    for (let j = 0, i = 0; j < cls.length; j++, i += 4) {
      const n = cls[j]; if (n === 255 || off.has(CL[n][0])) continue;
      const col = CL[n][1]; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return { data: await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer() };
  });

  const tiles = () => ['occsol://{z}/{x}/{y}?v=' + ver];
  function ensure() {
    if (map.getSource('occsol')) return;
    map.addSource('occsol', { type: 'raster', tiles: tiles(), tileSize: 256, minzoom: 8, maxzoom: 15,
      attribution: 'Occupation du sol © <a href="https://www.impactobservatory.com/">Impact Observatory</a>, Microsoft, Esri (Sentinel-2, CC BY 4.0)' });
    map.addLayer({ id: 'occsol', type: 'raster', source: 'occsol', paint: { 'raster-opacity': .62, 'raster-fade-duration': 200, 'raster-resampling': 'nearest' } },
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
    <button type="button" class="occ-tog" role="switch" aria-checked="false"><i class="sw sw-occ"></i><span><b>Occupation du sol</b><small>Ce que voient les satellites Sentinel-2</small></span></button>
    <div class="occ-list">${CL.map(([id, c, n, s]) => `<label class="occ-it"><input type="checkbox" data-occ="${id}"><i style="background:rgb(${c})"></i><span>${n}${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}
    <p class="occ-src">Sentinel-2 · 10 m · Impact Observatory, Microsoft, Esri</p></div>`;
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
  window.AQ_OCCSOL = { set: v => { on = !!v; save('aq-occsol', on); apply(); }, hide: id => { off.add(id); refresh(); paint(); }, classes: CL.map(c => c[0]) };
})();
