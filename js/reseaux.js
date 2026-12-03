/* =====================================================================
   RÉSEAUX DE TRANSPORT D'ABIDJAN (gbaka, wôrô-wôrô, monbus, bateaux)
   Source : data.gouv.ci, jeu « Lignes de transport à Abidjan » (data354-CI),
   Licence Ouverte. Copie simplifiée dans data/reseaux.json, faite à partir
   de l'API Data Fair :
   https://data.gouv.ci/data-fair/api/v1/datasets/abidjantransport-lignes/lines?size=1000&format=geojson
   Rien n'est coché au départ ; les cases se trouvent dans le panneau
   « Vie quotidienne », rubrique Transports.
   ===================================================================== */
(() => {
  const panel = document.querySelector('.ville-panel'); if (!panel || typeof map === 'undefined' || (typeof CITY !== 'undefined' && CITY.id !== 'abidjan')) return;   // lignes data.gouv.ci : Abidjan seulement
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COL = {
    "Gbaka d'Adjamé": '#7b3fa0', "Gbaka d'Abobo": '#1f7a7a', 'Gbaka de Yopougon': '#d861e0', 'Gbaka de Treichville': '#4f5866', 'Gbaka de Koumassi': '#5f9a78', 'Gbaka de Port-Bouët': '#ff7a00',
    'Woro-woro de Cocody': '#e0b800', 'Woro-woro de Yopougon': '#22a99a', "Woro-woro d'Abobo": '#8a6d3b', 'Woro-woro de Koumassi': '#1fbf55', 'Woro-woro de Port-Bouët': '#e8c51a',
    'Woro-woro de Marcory': '#2f6fff', "Woro-woro d'Adjamé": '#c9a95e', 'Woro-woro de Treichville': '#b5446e', "Woro-woro d'Attecoubé": '#5b8c2a',
    monbus: '#e5600b', 'monbus / Navette': '#f08d4a', Express: '#5a1846', Wibus: '#b77fd0', monbato: '#38b6e0', Aqualines: '#1a7fb0', STL: '#4b63a8'
  };
  const LABEL = { monbus: 'monbus (bus SOTRA)', 'monbus / Navette': 'monbus · navettes', monbato: 'monbato (bateau SOTRA)', Aqualines: 'Aqualines (bateau)', STL: 'STL (bateau)', Express: 'Express (bus)', Wibus: 'Wibus (bus)' };
  const nice = n => LABEL[n] || n.replace('Woro-woro', 'Wôrô-wôrô');
  const BOATS = ['monbato', 'Aqualines', 'STL'];
  const groupOf = n => /^Gbaka/.test(n) ? 'gbaka' : /^Woro/.test(n) ? 'woro' : BOATS.includes(n) ? 'boat' : 'bus';
  const GROUPS = [['gbaka', 'Gbaka'], ['woro', 'Wôrô-wôrô'], ['bus', 'Bus : monbus, Express, Wibus'], ['boat', 'Bateaux sur la lagune']];

  let data = null, loading = null;
  const picked = new Set();                                   // rien de coché au départ (pas de mémoire entre deux visites)
  const load = () => loading || (loading = fetch('data/reseaux.json').then(r => r.json()).then(j => { data = j; return j; }));

  /* ---------- section dans le panneau ---------- */
  const sec = document.createElement('div'); sec.className = 'rs-sec';
  sec.innerHTML = `<p class="vp-h">Réseaux de transport <small>gbaka, wôrô-wôrô, monbus, bateaux</small></p><div id="rsList" class="rs-list"><button class="rs-load" id="rsLoad">Afficher la liste des réseaux</button></div>
    <p class="rs-src">Source : <a href="https://data.gouv.ci/datasets/abidjantransport-lignes" target="_blank" rel="noopener">data.gouv.ci</a> (data354-CI, Licence Ouverte) · tracés indicatifs.</p>`;
  const after = panel.querySelector('#vpBus') ? panel.querySelector('#vpBus').closest('ul') : null;
  if (after) after.after(sec); else panel.appendChild(sec);

  function paintList() {
    const cnt = {}; data.lines.forEach(l => { cnt[l.k] = (cnt[l.k] || 0) + 1; });
    const box = sec.querySelector('#rsList');
    box.innerHTML = GROUPS.map(([g, title]) => {
      const ks = data.nets.map((n, k) => k).filter(k => groupOf(data.nets[k]) === g).sort((a, b) => cnt[b] - cnt[a]);
      if (!ks.length) return '';
      const all = ks.every(k => picked.has(k)), some = ks.some(k => picked.has(k));
      return `<details ${some ? 'open' : ''}><summary><label class="rs-g"><input type="checkbox" data-g="${g}" ${all ? 'checked' : ''}>${title}</label><em>${ks.reduce((s, k) => s + cnt[k], 0)} lignes</em></summary>
        <ul class="sp-list">${ks.map(k => `<li><label><input type="checkbox" data-k="${k}" ${picked.has(k) ? 'checked' : ''}><span><i class="rs-sw" style="background:${COL[data.nets[k]] || '#888'}"></i>${esc(nice(data.nets[k]))}</span><em>${cnt[k]}</em></label></li>`).join('')}</ul></details>`;
    }).join('');
    box.querySelectorAll('input[data-g]').forEach(i => { const ks = [...box.querySelectorAll(`details input[data-k]`)].filter(x => x.closest('details') === i.closest('details')); i.indeterminate = !i.checked && ks.some(x => x.checked); });
  }
  sec.addEventListener('click', async e => {
    if (e.target.id === 'rsLoad') { e.target.textContent = 'Chargement…'; try { await load(); paintList(); } catch (er) { e.target.textContent = 'Réseaux indisponibles (pas d\'Internet ?)'; } }
  });
  sec.addEventListener('change', e => {
    const t = e.target; if (!data) return;
    if (t.dataset.g) data.nets.forEach((n, k) => { if (groupOf(n) === t.dataset.g) { if (t.checked) picked.add(k); else picked.delete(k); } });
    else if (t.dataset.k != null) { if (t.checked) picked.add(+t.dataset.k); else picked.delete(+t.dataset.k); }
    paintList(); apply();
  });

  /* ---------- couches de la carte ---------- */
  let popup = null;
  function addLayers() {
    if (map.getSource('reseaux')) return;
    const feats = data.lines.map((l, i) => ({ type: 'Feature', id: i, properties: { i, k: l.k, c: COL[data.nets[l.k]] || '#888', ferry: l.m === 'ferry' || BOATS.includes(data.nets[l.k]) },
      geometry: { type: 'MultiLineString', coordinates: l.g } }));
    map.addSource('reseaux', { type: 'geojson', data: { type: 'FeatureCollection', features: feats } });
    const before = map.getLayer('ville-pts') ? 'ville-pts' : (map.getStyle().layers.find(x => x.type === 'symbol') || {}).id;
    map.addLayer({ id: 'res-case', type: 'line', source: 'reseaux', filter: ['in', ['get', 'k'], ['literal', []]], layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-opacity': .75, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.4, 14, 5, 17, 9] } }, before);
    map.addLayer({ id: 'res-line', type: 'line', source: 'reseaux', filter: ['in', ['get', 'k'], ['literal', []]], layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'c'], 'line-opacity': .92, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.3, 14, 3, 17, 6] } }, before);
    map.on('click', 'res-line', e => { if (window.AQ_PICKING) return; const l = data.lines[e.features[0].properties.i], n = data.nets[l.k];
      const f = /^\d+$/.test(l.f) ? `un passage toutes les ${l.f} min environ` : /^\d\d:\d\d$/.test(l.f) ? `un passage toutes les ${+l.f.slice(0, 2) ? +l.f.slice(0, 2) + ' h ' : ''}${+l.f.slice(3) ? +l.f.slice(3) + ' min' : ''}`.trim() : '';
      popup && popup.remove();
      popup = new maplibregl.Popup({ className: 'aq-pop', maxWidth: '280px', offset: 8 }).setLngLat(e.lngLat)
        .setHTML(`<span class="pop-type"><i style="background:${COL[n] || '#888'}"></i>${esc(nice(n))}${l.op && l.op !== 'divers' ? ' · ' + esc(l.op) : ''}</span><b>${esc(l.n)}</b>${f ? `<small>${esc(f)}</small><br>` : ''}${l.h ? `<small>Horaires : ${esc(l.h)}</small>` : ''}`).addTo(map); });
    map.on('mouseenter', 'res-line', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'res-line', () => { map.getCanvas().style.cursor = ''; });
  }
  function apply() {
    const go = () => { addLayers(); const f = ['in', ['get', 'k'], ['literal', [...picked]]]; map.setFilter('res-line', f); map.setFilter('res-case', f); if (!picked.size && popup) popup.remove(); };
    if (typeof mapReady !== 'undefined' && mapReady) go(); else map.once('load', go);
  }
  // la liste se charge toute seule à la première ouverture du panneau (les lignes restent décochées)
  const auto = () => { if (!panel.hidden && !data) load().then(paintList).catch(() => { /* bouton de secours */ }); };
  new MutationObserver(auto).observe(panel, { attributes: true, attributeFilter: ['hidden'] }); auto();
  window.AQ_RESEAUX = { load, count: () => picked.size };
})();
