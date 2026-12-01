/* =====================================================================
   BUS SOTRA (Abidjan seulement)
   - les lignes, leurs arrêts et les noms des arrêts : OpenStreetMap (data/sotra.json)
   - les bus qui roulent sont une SIMULATION : la SOTRA ne publie pas
     la position de ses bus en données ouvertes.
   Bouton « Bus SOTRA » dans la barre du haut : il ouvre un panneau où l'on
   coche les communes ; seules les lignes qui y passent restent affichées.
   Clic sur une ligne = sa fiche ; clic sur un arrêt = son nom et ses lignes.
   ===================================================================== */
(() => {
  const btn = document.getElementById('sotraBtn');
  if (typeof CITY === 'undefined' || CITY.id !== 'abidjan') { if (btn) btn.remove(); return; }
  const PAL = ['#f77f00', '#009e60', '#2a7fc0', '#d63c2e', '#8a5cc2', '#c99a10', '#0f9aa8', '#b5446e'];
  const KMH = 22, ACCEL = 6;                       // vitesse moyenne d'un bus, et accélération de la simulation
  let data = null, on = false, buses = [], raf = 0, last = 0, popup = null, sel = -1;   // sel : ligne choisie dans la liste (-1 = aucune)
  const picked = new Set(COMS.map(c => c.name));  // communes cochées (toutes au départ)
  try { const s = JSON.parse(localStorage.getItem('aq-sotra-com') || 'null'); if (Array.isArray(s)) { picked.clear(); s.forEach(n => picked.add(n)); } } catch (e) { /* rien */ }
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); cv.className = 'traffic sotra-cv';
  const esc = t => String(t).replace(/[<>&"]/g, '');

  /* ---------- panneau : cocher les communes ---------- */
  const panel = document.createElement('aside'); panel.className = 'sotra-panel'; panel.hidden = true;
  panel.innerHTML = `<div class="sp-top"><b>Bus SOTRA</b><button class="x" id="spClose" aria-label="Fermer le panneau"><i data-ic="close"></i></button></div>
    <p class="sp-note">Coche les communes : seules les lignes qui y passent restent affichées. Bus simulés.</p>
    <div class="sp-act"><button id="spAll">Tout cocher</button><button id="spNone">Tout décocher</button></div>
    <div class="sp-sel" id="spSel" hidden></div>
    <ul class="sp-list" id="spList"></ul>
    <p class="sp-count" id="spCount"></p>`;
  document.body.appendChild(panel); paintIcons(panel);
  const open = new Set();                          // communes dépliées dans la liste
  const visible = l => sel >= 0 ? l === data.lines[sel] : l.coms.some(n => picked.has(n));
  function paintPanel() {
    if (!data) return;
    document.getElementById('spList').innerHTML = COMS.map(c => {
      const n = data.lines.filter(l => l.coms.includes(c.name)).length;
      const lines = data.lines.map((l, i) => [l, i]).filter(([l]) => l.coms.includes(c.name));
      return `<li><label><input type="checkbox" data-c="${esc(c.name)}" ${picked.has(c.name) ? 'checked' : ''}><span>${esc(c.name)}</span><em>${n} ligne${n > 1 ? 's' : ''}</em></label>
        <details ${open.has(c.name) ? 'open' : ''} data-o="${esc(c.name)}"><summary>Voir les lignes</summary><ul class="sp-lines">${lines.map(([l, i]) =>
          `<li><button data-l="${i}" class="${i === sel ? 'on' : ''}"><i style="background:${l.color}"></i><b>${esc(l.ref)}</b><span>${esc(l.name)}</span></button></li>`).join('')}</ul></details></li>`;
    }).join('');
    const shown = data.lines.filter(visible);
    document.getElementById('spCount').textContent = `${shown.length} ligne${shown.length > 1 ? 's' : ''} affichée${shown.length > 1 ? 's' : ''} sur ${data.lines.length}`;
  }
  function applyFilter() {
    if (!data || !map.getLayer('sotra-line')) return;
    const ids = data.lines.map((l, i) => visible(l) ? i : -1).filter(i => i >= 0);
    map.setFilter('sotra-line', ['in', ['id'], ['literal', ids]]);
    const stopF = sel >= 0 ? ['in', data.lines[sel].ref, ['get', 'refsA']] : ['any', ...[...picked].map(n => ['in', n, ['get', 'coms']]), ['==', 1, 0]];
    map.setFilter('sotra-stop', stopF); map.setFilter('sotra-stop-name', ['all', stopF, ['!=', ['get', 'name'], '']]);
    map.setPaintProperty('sotra-line', 'line-width', sel >= 0 ? ['interpolate', ['linear'], ['zoom'], 11, 4, 16, 8] : ['interpolate', ['linear'], ['zoom'], 11, 1.4, 16, 4]);
    map.setPaintProperty('sotra-line', 'line-opacity', sel >= 0 ? 1 : .7);
    map.setPaintProperty('sotra-stop', 'icon-opacity', sel >= 0 ? 1 : ['step', ['zoom'], 0, 14.5, 1]);
    const box = document.getElementById('spSel');
    if (sel >= 0) { const l = data.lines[sel]; box.hidden = false;
      box.innerHTML = `<i style="background:${l.color}"></i><span><b>Ligne ${esc(l.ref)}</b> ${esc(l.name)}<small>${l.km.toLocaleString('fr-FR')} km · ${l.stops.length} arrêts · bus simulés</small></span><button id="spBack">Toutes les lignes</button>`;
      document.getElementById('spBack').onclick = () => selectLine(-1); }
    else box.hidden = true;
    paintPanel();
    try { localStorage.setItem('aq-sotra-com', JSON.stringify([...picked])); } catch (e) { /* rien */ }
  }
  /* choisir une ligne : son itinéraire est tracé, la carte s'y cadre, et seuls ses bus roulent */
  /* mode « itinéraire seul » : quand une ligne est choisie, on masque les routes, la circulation
     et les autres communes ; seules restent la ligne et les communes qu'elle traverse */
  const ROADS = ['road-minor', 'road-glow', 'road-main', 'rail', 'street-name', 'aeroway'];
  let roadVis = null;
  function focusMode(l) {
    if (l) {
      if (!roadVis) roadVis = ROADS.map(id => [id, map.getLayer(id) ? map.getLayoutProperty(id, 'visibility') || 'visible' : null]);
      vis(ROADS, false);
      const f = ['in', ['get', 'name'], ['literal', l.coms]];
      ['com-fill', 'com-line', 'com-glow'].forEach(id => map.getLayer(id) && map.setFilter(id, f));
      if (typeof carCanvas !== 'undefined') carCanvas.style.display = 'none';
      document.body.classList.add('line-focus');
    } else {
      if (roadVis) roadVis.forEach(([id, v]) => { if (v) map.setLayoutProperty(id, 'visibility', v); }); roadVis = null;
      ['com-fill', 'com-line', 'com-glow'].forEach(id => map.getLayer(id) && map.setFilter(id, null));
      if (typeof carCanvas !== 'undefined') carCanvas.style.display = '';
      document.body.classList.remove('line-focus');
    }
  }
  function selectLine(i) {
    sel = i; popup && popup.remove();
    buses = sel >= 0 ? [0, .2, .4, .6, .8].map(f => ({ l: data.lines[sel], s: data.lines[sel].len * f, dir: f < .5 ? 1 : -1 }))
                     : data.lines.flatMap(l => [0, .5].map(f => ({ l, s: l.len * f, dir: f ? -1 : 1 })));
    applyFilter(); focusMode(sel >= 0 ? data.lines[sel] : null);
    if (sel >= 0) { const b = data.lines[sel].line.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [180, 90, -180, -90]);
      userTouched = true; G.spin = false;
      map.fitBounds(b, { padding: innerWidth > 900 ? { top: 120, bottom: 60, left: 380, right: 300 } : { top: 100, bottom: 320, left: 20, right: 20 }, pitch: 45, duration: 1800 }); }
  }
  panel.addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (b) { SFX.click(); selectLine(+b.dataset.l === sel ? -1 : +b.dataset.l); } });
  panel.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.o) d.open ? open.add(d.dataset.o) : open.delete(d.dataset.o); }, true);
  panel.addEventListener('change', e => { const c = e.target.dataset.c; if (!c) return; e.target.checked ? picked.add(c) : picked.delete(c); if (sel >= 0) selectLine(-1); else applyFilter(); });
  document.getElementById('spAll').onclick = () => { COMS.forEach(c => picked.add(c.name)); sel >= 0 ? selectLine(-1) : applyFilter(); };
  document.getElementById('spNone').onclick = () => { picked.clear(); sel >= 0 ? selectLine(-1) : applyFilter(); };
  document.getElementById('spClose').onclick = () => { panel.hidden = true; };

  /* ---------- données ---------- */
  const dist = (a, b) => Math.hypot((b[0] - a[0]) * 110.8, (b[1] - a[1]) * 110.6);
  function prep(l, k) {
    l.color = PAL[k % PAL.length]; l.cum = [0];
    for (let i = 1; i < l.line.length; i++) l.cum.push(l.cum[i - 1] + dist(l.line[i - 1], l.line[i]));
    l.len = l.cum[l.cum.length - 1];
    const set = new Set(); l.line.forEach((p, i) => { if (i % 2 === 0) { const c = communeAt(p); if (c) set.add(c.name); } }); l.coms = [...set];   // communes traversées
  }
  function posOn(l, s) { const c = l.cum; let i = 1; while (i < c.length - 1 && c[i] < s) i++; const t = (s - c[i - 1]) / ((c[i] - c[i - 1]) || 1), a = l.line[i - 1], b = l.line[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  async function load() {
    if (data) return data;
    const r = await fetch('data/sotra.json'); data = await r.json();
    data.lines.forEach(prep);
    // arrêts uniques, avec leur nom, les lignes qui s'y arrêtent et leur commune
    const stops = new Map();
    data.lines.forEach(l => l.stops.forEach(s => { const k = s[0] + ',' + s[1]; if (!stops.has(k)) { const c = communeAt([s[0], s[1]]); stops.set(k, { p: [s[0], s[1]], name: s[2] || '', refs: new Set(), coms: c ? [c.name] : [] }); } stops.get(k).refs.add(l.ref); }));
    map.addSource('sotra', { type: 'geojson', data: { type: 'FeatureCollection', features: data.lines.map((l, i) => ({ type: 'Feature', id: i, properties: { ref: l.ref, color: l.color }, geometry: { type: 'LineString', coordinates: l.line } })) } });
    map.addSource('sotra-stops', { type: 'geojson', data: { type: 'FeatureCollection', features: [...stops.values()].map(s => ({ type: 'Feature',
      properties: { name: s.name, refsA: [...s.refs], refs: [...s.refs].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })).join(' · '), coms: s.coms }, geometry: { type: 'Point', coordinates: s.p } })) } });
    const before = map.getLayer('city-glow') ? 'city-glow' : undefined;
    map.addLayer({ id: 'sotra-line', type: 'line', source: 'sotra', layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': ['get', 'color'], 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.4, 16, 4], 'line-opacity': .7 } }, before);
    /* pictogramme « arrêt de bus » : petit panneau carré avec un bus, dessiné une fois */
    if (!map.hasImage('bus-stop')) {
      const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d');
      g.fillStyle = '#ffffff'; g.strokeStyle = '#13262f'; g.lineWidth = 3;
      g.beginPath(); g.roundRect(3, 3, 34, 34, 8); g.fill(); g.stroke();
      g.fillStyle = '#13262f'; g.beginPath(); g.roundRect(11, 9, 18, 19, 3); g.fill();              // le bus
      g.fillStyle = '#ffffff'; g.fillRect(13.5, 12, 13, 6);                                            // pare-brise
      g.fillRect(13, 22, 3, 2.5); g.fillRect(24, 22, 3, 2.5);                                          // phares
      g.fillStyle = '#13262f'; g.fillRect(12.5, 28, 4, 3.5); g.fillRect(23.5, 28, 4, 3.5);             // roues
      map.addImage('bus-stop', g.getImageData(0, 0, 40, 40), { pixelRatio: 2 });
    }
    map.addLayer({ id: 'sotra-stop', type: 'symbol', source: 'sotra-stops',
      layout: { 'icon-image': 'bus-stop', 'icon-size': ['interpolate', ['linear'], ['zoom'], 11, .6, 14, .8, 17, 1.05], 'icon-allow-overlap': true, 'icon-ignore-placement': true },
      paint: { 'icon-opacity': ['step', ['zoom'], 0, 14.5, 1] } }, before);
    // noms des arrêts : seulement en zoomant, sans chevauchement (la carte n'est pas encombrée)
    map.addLayer({ id: 'sotra-stop-name', type: 'symbol', source: 'sotra-stops', minzoom: 16.4, filter: ['!=', ['get', 'name'], ''],
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
      paint: { 'text-color': '#13262f', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } }, before);
    buses = data.lines.flatMap(l => [0, .5].map(f => ({ l, s: l.len * f, dir: f ? -1 : 1 })));     // deux bus par ligne, aller-retour
    const pop = (ll, html) => { popup && popup.remove(); popup = new maplibregl.Popup({ className: 'aq-pop', maxWidth: '280px', offset: 8 }).setLngLat(ll).setHTML(html).addTo(map); };
    map.on('click', 'sotra-stop', e => {
      if (!on || (sel < 0 && map.getZoom() < 14.5)) return; const p = e.features[0].properties;
      pop(e.lngLat, `<span class="pop-type"><i style="background:#ffffff;border:1px solid #13262f"></i>Arrêt SOTRA</span><b>${esc(p.name || 'Arrêt sans nom')}</b><small>Lignes : ${esc(p.refs)}</small>`);
    });
    map.on('click', 'sotra-line', e => {
      if (!on || ((sel >= 0 || map.getZoom() >= 14.5) && map.queryRenderedFeatures(e.point, { layers: ['sotra-stop'] }).length)) return;
      const l = data.lines[e.features[0].id];
      pop(e.lngLat, `<span class="pop-type"><i style="background:${l.color}"></i>Ligne SOTRA ${esc(l.ref)}</span><b>${esc(l.name)}</b><small>${l.km.toLocaleString('fr-FR')} km · ${l.stops.length} arrêts · passe par ${esc(l.coms.join(', '))} · bus simulés</small>`);
    });
    ['sotra-line', 'sotra-stop'].forEach(id => { map.on('mouseenter', id, () => { if (on) map.getCanvas().style.cursor = 'pointer'; }); map.on('mouseleave', id, () => { if (on) map.getCanvas().style.cursor = ''; }); });
    applyFilter();
    return data;
  }

  /* ---------- les bus (simulés) : petits traits allongés, orientés dans leur sens de marche ---------- */
  function draw(t) {
    raf = requestAnimationFrame(draw);
    const dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t;
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (document.hidden || document.body.classList.contains('racing') || (typeof dragging !== 'undefined' && dragging)) return;
    const step = KMH * ACCEL / 3600 * dt, z = map.getZoom(), big = z >= 14;
    const len = big ? 30 : Math.max(6, (z - 9) * 2.4), wid = big ? 9 : Math.max(2.5, (z - 9) * .9);
    ctx.lineCap = 'round';
    for (const b of buses) {
      b.s += b.dir * step; if (b.s > b.l.len) { b.s = b.l.len; b.dir = -1; } else if (b.s < 0) { b.s = 0; b.dir = 1; }
      if (!visible(b.l)) continue;
      const p = map.project(posOn(b.l, b.s)); if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;
      const q = map.project(posOn(b.l, Math.max(0, Math.min(b.l.len, b.s - b.dir * .08))));
      let dx = p.x - q.x, dy = p.y - q.y; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
      const tx = p.x - dx * len, ty = p.y - dy * len;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = wid + 3; ctx.stroke();
      ctx.strokeStyle = b.l.color; ctx.lineWidth = wid; ctx.stroke();
      if (big) { ctx.fillStyle = '#ffffff'; ctx.font = '700 9px "IBM Plex Mono",monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.l.ref, (p.x + tx) / 2, (p.y + ty) / 2 + .5); }
    }
  }

  async function toggle(state, quiet) {
    on = state; btn.setAttribute('aria-pressed', on);
    if (on) {
      try { await load(); } catch (e) { on = false; btn.setAttribute('aria-pressed', false); toast('Lignes SOTRA indisponibles', 'ko', 1400); return; }
      if (!cv.parentNode) map.getContainer().appendChild(cv);
      vis(['sotra-line', 'sotra-stop', 'sotra-stop-name'], true); cv.hidden = false; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(draw);
      panel.hidden = !!quiet; paintPanel();
      if (!quiet) toast(`${data.lines.length} lignes SOTRA · bus simulés`, '', 1500);
    } else {
      if (sel >= 0) selectLine(-1);
      vis(['sotra-line', 'sotra-stop', 'sotra-stop-name'], false); cv.hidden = true; panel.hidden = true; cancelAnimationFrame(raf); popup && popup.remove();
    }
    try { localStorage.setItem('aq-sotra', on ? '1' : ''); } catch (e) { /* rien */ }
  }
  btn.onclick = () => { SFX.click(); if (on && panel.hidden) { panel.hidden = false; return; } toggle(!on); };   // bus affichés, panneau fermé : on rouvre le panneau
  const start = () => { let s = ''; try { s = localStorage.getItem('aq-sotra'); } catch (e) { /* rien */ } if (s === '1') toggle(true, true); };
  if (typeof mapReady !== 'undefined' && mapReady) start(); else map.once('load', () => setTimeout(start, 50));
})();
