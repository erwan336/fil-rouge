/* Itinéraire bien visible : halo cyan lumineux sous le tracé + petits traits blancs qui avancent dessus.
   Le cyan n'est utilisé nulle part ailleurs sur la carte, on repère le trajet d'un coup d'œil. */
(function () {
  const DASH = [[0, 4, 3], [.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, .5], [3, 4, 0],
    [0, .5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, .5]];
  window.AQ_ITI_COLOR = '#00c8ff';
  window.AQ_GLOW = (map, src, filter, before, flowBefore) => {
    const id = src + '-gl', fl = id + '-flow'; if (map.getLayer(id)) return;
    const lay = { 'line-cap': 'round', 'line-join': 'round' };
    map.addLayer({ id, type: 'line', source: src, filter, layout: lay,
      paint: { 'line-color': '#00e5ff', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 16, 16, 30], 'line-blur': 12, 'line-opacity': .7 } }, before);
    map.addLayer({ id: fl, type: 'line', source: src, filter, layout: { 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-width': 2.5, 'line-opacity': .95, 'line-dasharray': DASH[0] } }, flowBefore);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let k = 0, last = 0, chk = 0, has = false;
    const tick = t => {
      if (!map.getLayer(fl)) return; requestAnimationFrame(tick);
      if (t - chk > 1000) { chk = t; try { has = map.querySourceFeatures(src).length > 0; } catch (e) { has = false; } }
      if (!has || document.hidden || t - last < 60) return;
      last = t; k = (k + 1) % DASH.length; map.setPaintProperty(fl, 'line-dasharray', DASH[k]);
    };
    requestAnimationFrame(tick);
  };
})();
