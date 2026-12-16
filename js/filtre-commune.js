/* ===== Filtre par commune (barre du haut) =====
   Choisir une commune : la carte se cadre dessus (bien droite), le reste de la ville est voilé,
   la fiche et la météo montrent cette commune, et la Vie quotidienne n'affiche que ses lieux. */
(() => {
  const tools = document.querySelector('.hud-tools'); if (!tools || typeof COMS === 'undefined') return;
  const box = document.createElement('label'); box.className = 'comf'; box.title = 'Filtrer par commune';
  box.innerHTML = `<span class="sr">Commune</span><select id="comFilter" aria-label="Filtrer par commune"><option value="">${innerWidth < 760 ? (CITY.zone === 'quartier' ? 'Quartiers' : 'Communes') : CITY.zone === 'quartier' ? 'Tous les quartiers' : 'Toutes les communes'}</option>${
    COMS.map(c => c.name).sort((a, b) => a.localeCompare(b, 'fr')).map(n => `<option>${n}</option>`).join('')}</select>`;
  tools.prepend(box);
  const sel = box.querySelector('select');

  const WORLD = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
  function paintMask(c) {
    if (typeof mapReady === 'undefined' || !mapReady) return;
    const holes = c ? polysOf(c.f).map(p => p[0]) : [];
    const data = c ? { type: 'FeatureCollection', features: [
      { type: 'Feature', properties: { k: 'mask' }, geometry: { type: 'Polygon', coordinates: [WORLD, ...holes] } },
      { type: 'Feature', properties: { k: 'edge' }, geometry: c.f.geometry }] } : { type: 'FeatureCollection', features: [] };
    if (!map.getSource('comf')) {
      map.addSource('comf', { type: 'geojson', data });
      map.addLayer({ id: 'comf-mask', type: 'fill', source: 'comf', filter: ['==', ['get', 'k'], 'mask'], paint: { 'fill-color': bg(), 'fill-opacity': 1 } });
      map.addLayer({ id: 'comf-edge', type: 'line', source: 'comf', filter: ['==', ['get', 'k'], 'edge'], paint: { 'line-color': '#e5600b', 'line-width': 2.5 } });
    } else { map.getSource('comf').setData(data); map.setPaintProperty('comf-mask', 'fill-color', bg()); }
    onTop();
    // les anneaux des autres communes (marqueurs HTML) disparaissent aussi
    if (typeof rings !== 'undefined') rings.forEach(r => { r.getElement().style.visibility = c && r._com !== c ? 'hidden' : ''; });
  }
  // fond plein, de la couleur du thème : hors de la commune on ne voit plus rien (bâtis, routes, lignes, noms)
  const bg = () => document.body.classList.contains('light') ? '#f3ece1' : '#0b1d26';
  // le voile reste toujours au-dessus des couches ajoutées ensuite (bus, gbaka, lieux…)
  function onTop() {
    if (!window.AQ_COM || !map.getLayer('comf-mask')) return;
    const ids = map.getStyle().layers.map(l => l.id);
    if (ids[ids.length - 2] !== 'comf-mask' || ids[ids.length - 1] !== 'comf-edge') { map.moveLayer('comf-mask'); map.moveLayer('comf-edge'); }
  }
  if (typeof map !== 'undefined') map.on('styledata', onTop);
  new MutationObserver(() => { if (window.AQ_COM && map.getLayer('comf-mask')) map.setPaintProperty('comf-mask', 'fill-color', bg()); })
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });

  function apply(name) {
    const c = COMS.find(x => x.name === name) || null;
    sel.value = c ? c.name : '';
    window.AQ_COM = c ? c.name : '';
    paintMask(c);
    if (c) {
      userTouched = true; G.spin = false;
      if (typeof holdUntil !== 'undefined') holdUntil = Infinity;            // la fiche reste sur cette commune
      if (typeof selectCommune === 'function') selectCommune(c);
      map.fitBounds(c.bbox, { padding: typeof fitPad === 'function' ? fitPad() : 40,
        pitch: 0, bearing: 0, maxZoom: 15, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : innerWidth < 900 ? 900 : 1200 });
    } else {
      if (typeof holdUntil !== 'undefined') holdUntil = 0;
      if (typeof overview === 'function') overview(1400);
    }
  }
  // la Vie quotidienne suit le même filtre (et inversement)
  const vp = () => document.getElementById('vpCom');
  sel.addEventListener('change', () => {
    const v = vp();
    if (v) { v.value = sel.value; v.dispatchEvent(new Event('change', { bubbles: true })); } else apply(sel.value);
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'vpCom') apply(e.target.value); });
  window.AQ_FILTRE = apply;
})();
