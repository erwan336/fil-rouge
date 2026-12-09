/* =====================================================================
   ABIDJAN QUEST · page d'accueil « centre de contrôle »
   - fond satellite sombre, communes entourées d'anneaux animés
   - données EN DIRECT (gratuites, sans clé) :
       météo et soleil  → Open-Meteo (api.open-meteo.com)
       qualité de l'air → Open-Meteo Air Quality
       état de la mer   → Open-Meteo Marine (au large de Port-Bouët)
       trafic réel      → TomTom, seulement si une clé est mise dans js/config.js
   ===================================================================== */

const ABJ = CITY.live;
/* points de mesure : la ville, puis chaque commune (ou quartier) ; une seule requête pour tous */
const LIVE_PTS = [ABJ, ...COMS.map(c => ({ lat: +c.label[1].toFixed(4), lon: +c.label[0].toFixed(4) }))];
const LIVE_LATS = LIVE_PTS.map(p => p.lat).join(','), LIVE_LONS = LIVE_PTS.map(p => p.lon).join(',');
/* bâtiments typés par commune (calculés depuis data/batiments-abidjan.geojson, même ordre que BTYPES) */
const BT_COUNT = { 'Abobo': [239, 20, 52, 51, 6, 18, 6, 997], 'Adjamé': [377, 27, 3, 99, 8, 10, 8, 26], 'Attécoubé': [83, 0, 1, 0, 0, 1, 0, 3],
  'Cocody': [3212, 120, 1, 96, 21, 20, 3, 507], 'Koumassi': [715, 9, 9, 10, 2, 10, 0, 103], 'Marcory': [448, 80, 28, 3, 13, 9, 0, 11],
  'Plateau': [57, 54, 2, 3, 1, 2, 8, 7], 'Port-Bouët': [574, 34, 114, 2, 0, 2, 0, 11], 'Treichville': [189, 27, 63, 2, 4, 4, 0, 0],
  'Yopougon': [1859, 19, 16, 69, 2, 19, 0, 259] };

/* ---------- petits outils ---------- */
const hhmm = d => d.toLocaleTimeString('fr-FR', { timeZone: 'Africa/Abidjan', hour: '2-digit', minute: '2-digit' });
const nf = (n, d = 0) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: d });
const WMO = c => c === 0 ? ['sun', 'Ciel dégagé'] : c <= 2 ? ['cloudsun', 'Peu nuageux'] : c === 3 ? ['cloud', 'Couvert'] : c <= 48 ? ['fog', 'Brume'] :
  c <= 57 ? ['rain', 'Bruine'] : c <= 67 ? ['rain', 'Pluie'] : c <= 77 ? ['rain', 'Neige'] : c <= 82 ? ['rain', 'Averses'] : ['storm', 'Orage'];
const AIR = v => v <= 15 ? ['Bon', 'ok'] : v <= 35 ? ['Moyen', 'mid'] : v <= 55 ? ['Médiocre', 'warn'] : ['Mauvais', 'bad'];
const CARD = deg => ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(((deg % 360) + 360) % 360 / 45) % 8];
async function getJSON(url) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); }
/* toutes les communes d'un coup ; si le service refuse, on se contente de la ville */
async function getMany(urlOf) {
  try { const j = await getJSON(urlOf(LIVE_LATS, LIVE_LONS)); if (Array.isArray(j) && j.length === LIVE_PTS.length) return j; } catch (e) { /* on tente la ville seule */ }
  return [await getJSON(urlOf(ABJ.lat, ABJ.lon))];
}

/* ---------- journal des événements ---------- */
const LOG = [];
let logFilter = 'all';
function addLog(kind, text) {
  LOG.unshift({ t: new Date(), kind, text }); LOG.length = Math.min(LOG.length, 40);
  renderLog();
}
function renderLog() {
  const L = { alerte: 'ALERTE', info: 'INFO', trafic: 'TRAFIC', zone: 'ZONE', jeu: 'JEU' };
  $('logList').innerHTML = LOG.filter(e => logFilter === 'all' || (logFilter === 'alerte' ? e.kind === 'alerte' : e.kind !== 'alerte'))
    .slice(0, 12).map(e => `<li class="${e.kind}"><b>${L[e.kind]}</b><time>${hhmm(e.t)}</time><span>${e.text}</span></li>`).join('')
    || '<li class="info"><span>Rien à signaler.</span></li>';
}

/* ---------- capteurs en direct ---------- */
const LIVE = { wx: null, air: null, sea: null, at: null, wxBy: {}, airBy: {} };
/* données de la commune observée (sinon, celles de la ville) */
const liveHere = () => { const c = COMS[selIdx]; return { c, wx: (c && LIVE.wxBy[c.name]) || LIVE.wx, air: (c && LIVE.airBy[c.name]) || LIVE.air }; };
function renderSensors() {
  const { c, wx, air } = liveHere(), sea = LIVE.sea, bt = c ? ((CITY.btCount || BT_COUNT)[c.name] || []).reduce((a, b) => a + b, 0) : 0;
  const rows = [
    ['thermo', `Météo · ${c ? c.name : CITY.live.label}`, wx ? `${nf(wx.temperature_2m, 1)} °C · ${WMO(wx.weather_code)[1]}` : 'en attente…', wx ? 'ok' : 'wait'],
    ['wind', 'Vent', wx ? `${nf(wx.wind_speed_10m)} km/h · ${CARD(wx.wind_direction_10m)}` : '…', wx ? (wx.wind_speed_10m >= 30 ? 'warn' : 'ok') : 'wait'],
    ['air', 'Air · PM2,5', air ? `${nf(air.pm2_5, 1)} µg/m³ · ${AIR(air.pm2_5)[0]}` : '…', air ? AIR(air.pm2_5)[1] : 'wait'],
    CITY.sea && ['wave', `Mer · ${CITY.sea.label}`, sea ? `vagues ${nf(sea.wave_height, 1)} m · eau ${nf(sea.sea_surface_temperature, 1)} °C` : '…', sea ? (sea.wave_height >= 2 ? 'warn' : 'ok') : 'wait'],
    ['route', 'Trafic', CONFIG.tomtomKey ? 'réel · TomTom' : `simulation · ${typeof cars !== 'undefined' ? cars.length : 0} véhicules`, CONFIG.tomtomKey ? 'ok' : 'mid'],
    ['building', 'Bâtiments typés', c ? `${nf(bt)} dans ${Z.la} ${CITY.zone}` : `${nf(CITY.btTotal || ({ daloa: 659, abidjan: 14670 })[CITY.id] || 0)} · OpenStreetMap`, 'ok']
  ];
  $('sensors').innerHTML = rows.filter(Boolean).map(([i, k, v, st]) => `<li class="${st}"><i>${ICON(i)}</i><span>${k}</span><b>${v}</b><em></em></li>`).join('');
  $('liveAge').textContent = LIVE.at ? `mis à jour ${hhmm(LIVE.at)}` : 'connexion…';
}
function renderTop() {
  const { c, wx, air } = liveHere(), sea = LIVE.sea;
  if (c) $('liveWhere').textContent = c.name;
  if (wx) {
    const [ic, txt] = WMO(wx.weather_code);
    $('liveWx').innerHTML = `${ICON(ic)} ${nf(wx.temperature_2m, 1)} °C`; $('liveWx').title = txt;
    $('liveWind').textContent = `${nf(wx.wind_speed_10m)} km/h ${CARD(wx.wind_direction_10m)}`;
    $('liveHum').textContent = `${nf(wx.relative_humidity_2m)} %`;
  }
  if (air) { const [t, c] = AIR(air.pm2_5); $('liveAir').innerHTML = `<span class="q ${c}">${t}</span> ${nf(air.pm2_5, 1)}`; }
  if (sea) $('liveSea').textContent = `${nf(sea.wave_height, 1)} m · ${nf(sea.sea_surface_temperature, 1)} °C`;
  if (LIVE.sun) $('liveSun').textContent = `↑ ${LIVE.sun[0]} · ↓ ${LIVE.sun[1]}`;
}
async function loadWeather(first) {
  try {
    const arr = await getMany((la, lo) => `https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,precipitation&daily=sunrise,sunset&timezone=Africa%2FAbidjan&forecast_days=1`), j = arr[0];
    arr.slice(1).forEach((r, i) => { if (r && r.current && COMS[i]) LIVE.wxBy[COMS[i].name] = r.current; });
    const prev = LIVE.wx; LIVE.wx = j.current; LIVE.at = new Date();
    LIVE.sun = [j.daily.sunrise[0].slice(11, 16), j.daily.sunset[0].slice(11, 16)];
    const w = LIVE.wx;
    if (first || !prev || Math.abs(prev.temperature_2m - w.temperature_2m) >= .5) addLog('info', `Météo : ${nf(w.temperature_2m, 1)} °C, ${WMO(w.weather_code)[1].toLowerCase()}, humidité ${nf(w.relative_humidity_2m)} %.`);
    if (w.wind_speed_10m >= 30) addLog('alerte', `Vent fort : ${nf(w.wind_speed_10m)} km/h venant du ${CARD(w.wind_direction_10m)}.`);
    if (w.precipitation > 0) addLog('alerte', `Pluie en cours (${nf(w.precipitation, 1)} mm) : routes glissantes, prudence.`);
    if (w.temperature_2m >= 33) addLog('alerte', `Forte chaleur : ${nf(w.temperature_2m, 1)} °C. Pensez à boire de l'eau.`);
  } catch (e) { if (first) addLog('alerte', 'Météo indisponible (pas de connexion ?).'); }
  renderTop(); renderSensors();
}
async function loadAirSea(first) {
  try {
    const arr = await getMany((la, lo) => `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${la}&longitude=${lo}&current=pm2_5,pm10`), a = arr[0];
    arr.slice(1).forEach((r, i) => { if (r && r.current && COMS[i]) LIVE.airBy[COMS[i].name] = r.current; });
    LIVE.air = a.current; const [t] = AIR(a.current.pm2_5);
    addLog(a.current.pm2_5 > 35 ? 'alerte' : 'info', `Qualité de l'air ${t.toLowerCase()} : PM2,5 = ${nf(a.current.pm2_5, 1)} µg/m³.`);
  } catch (e) { if (first) addLog('alerte', 'Qualité de l\'air indisponible.'); }
  try {
    if (!CITY.sea) throw new Error('pas de mer');
    const m = await getJSON(`https://marine-api.open-meteo.com/v1/marine?latitude=${CITY.sea.lat}&longitude=${CITY.sea.lon}&current=wave_height,sea_surface_temperature`);
    LIVE.sea = m.current;
    addLog(m.current.wave_height >= 2 ? 'alerte' : 'info', `Mer à ${CITY.sea.label} : vagues de ${nf(m.current.wave_height, 1)} m, eau à ${nf(m.current.sea_surface_temperature, 1)} °C.`);
  } catch (e) { /* mer indisponible : on ignore */ }
  renderTop(); renderSensors();
}

/* ---------- trafic réel TomTom (si une clé est fournie) ---------- */
function addTomTom() {
  if (!CONFIG.tomtomKey || map.getSource('tt-flow')) return;
  map.addSource('tt-flow', { type: 'raster', tileSize: 256, attribution: 'Trafic © TomTom',
    tiles: [`https://api.tomtom.com/traffic/map/4/tile/flow/relative0-dark/{z}/{x}/{y}.png?key=${encodeURIComponent(CONFIG.tomtomKey)}&tileSize=256`] });
  map.addLayer({ id: 'tt-flow', type: 'raster', source: 'tt-flow', minzoom: 10, paint: { 'raster-opacity': .85 } }, 'rail');
  addLog('trafic', 'Trafic réel TomTom activé.');
}

/* ---------- commune sélectionnée (change toute seule, ou au clic) ---------- */
let selIdx = 0, selTimer = null, rings = [], hoverOn = false, holdUntil = 0;
function selectCommune(c, fromUser) {
  selIdx = COMS.indexOf(c);
  const n = (CITY.btCount || BT_COUNT)[c.name] || [], total = n.reduce((a, b) => a + b, 0) || 1;
  $('selNum').textContent = String(selIdx + 1).padStart(2, '0');
  $('selName').textContent = c.name;
  $('selTag').textContent = factOf(c).text;
  $('selStats').innerHTML = `<dt>Superficie</dt><dd>${nf(c.area, 1)} km²</dd><dt>Taille</dt><dd>${c.rank === 1 ? 'la plus grande' : c.rank === COMS.length ? 'la plus petite' : c.rank + 'e / ' + COMS.length}</dd>
    <dt>Bâtiments typés</dt><dd>${nf(total)}</dd><dt>Position</dt><dd>${Math.abs(c.label[1]).toFixed(3)}° N · ${Math.abs(c.label[0]).toFixed(3)}° O</dd>`;
  if (window.villeStats) $('selStats').insertAdjacentHTML('beforeend', window.villeStats(c));
  $('selBars').innerHTML = BTYPES.map((b, i) => n[i] ? `<i style="flex:${n[i]};background:${b.color}" title="${b.label} : ${n[i]}"></i>` : '').join('');
  rings.forEach(r => r.getElement().classList.toggle('on', r._com === c));
  replay($('selCard')); renderTop(); renderSensors();
  if (fromUser) { addLog('zone', `Zone surveillée : ${c.name}.`); SFX.click(); }
}
/* clic sur une commune : la carte zoome dessus (la commune reste affichée, la rotation s'arrête) */
function zoomTo(c) {
  holdUntil = Date.now() + 60000; G.spin = false; userTouched = true;
  const pad = innerWidth > 900 ? { top: 150, bottom: 40, left: 380, right: 60 } : { top: 120, bottom: 60, left: 20, right: 20 };
  const cam = map.cameraForBounds(c.bbox, { padding: pad, maxZoom: 15.2 });
  // vol en arc : la caméra prend de la hauteur puis descend sur la commune en s'inclinant
  // on descend jusqu'au centre de la commune, assez bas pour voir les bâtiments en 3D
  map.flyTo({ center: c.label, zoom: Math.max(cam.zoom, 15.8), pitch: 64, bearing: map.getBearing() + 30, padding: pad, duration: 3200, curve: 1.9, essential: true });
}
function cycle() { clearInterval(selTimer); selTimer = setInterval(() => { if (G.mode == null && !document.hidden && !hoverOn && Date.now() > holdUntil) selectCommune(COMS[(selIdx + 1) % COMS.length]); }, 7000); }

/* ---------- anneaux animés sur chaque commune ---------- */
function addRings() {
  if (rings.length) return;
  rings = COMS.map(c => {
    const el = document.createElement('button'); el.className = 'cring'; el.setAttribute('aria-label', 'Sélectionner ' + c.name);
    el.innerHTML = `<svg viewBox="0 0 80 80" aria-hidden="true"><circle class="r1" cx="40" cy="40" r="20"/><circle class="r2" cx="40" cy="40" r="30"/>
        <path class="tk" d="M40 12v10M40 58v10M12 40h10M58 40h10"/><circle class="r3" cx="40" cy="40" r="2.6"/></svg>
      <b>${c.name}</b><small>${Math.abs(c.label[1]).toFixed(2)}°N · ${Math.abs(c.label[0]).toFixed(2)}°O</small>`;
    el.onclick = e => { e.stopPropagation(); selectCommune(c, true); zoomTo(c); };
    const m = new maplibregl.Marker({ element: el }).setLngLat(c.label).addTo(map); m._com = c; return m;
  });
}
function removeRings() { rings.forEach(r => r.remove()); rings = []; }

/* ---------- entrer / sortir de l'accueil ---------- */
function homeOn() {
  document.body.classList.add('home');
  addRings(); selectCommune(COMS[selIdx]); cycle();
  if (!userTouched) map.fitBounds(ALL_BBOX, { padding: innerWidth > 900 ? { top: 150, bottom: 140, left: 380, right: 90 } : fitPad(),
    pitch: 0, bearing: 0, duration: 2200 });
  if (mapReady) { vis(['com-label'], document.body.classList.contains('dense')); homeLook(); }
}
/* l'accueil respecte le fond choisi ; en satellite, l'image est un peu adoucie de nuit */
function homeLook() {
  if (!mapReady) return;
  applyBasemap(basemap, true);
  if (basemap === 'sat') map.setPaintProperty('sat', 'raster-brightness-max', document.body.classList.contains('home') && theme !== 'light' ? .82 : 1);
}
function homeOff() {
  document.body.classList.remove('home');
  removeRings(); clearInterval(selTimer);
  if (mapReady) { map.setPaintProperty('sat', 'raster-brightness-max', 1); applyBasemap(basemap, true); }
}

/* ---------- boussole et horloge ---------- */
map.on('rotate', () => { $('compass').style.transform = `rotate(${-map.getBearing()}deg)`; });
setInterval(() => { $('liveClock').textContent = new Date().toLocaleTimeString('fr-FR', { timeZone: 'Africa/Abidjan' }); }, 1000);

/* ---------- textes de la page selon la ville ---------- */
function cityTexts() {
  // population : recensement RGPH 2021 (INS, plan.gouv.ci), arrondie
  const POP = { abidjan: "5,6 millions d'habitants", daloa: '420 000 habitants', yamoussoukro: '340 000 habitants', bouake: 'plus de 700 000 habitants' };
  const de = CITY.id === 'abidjan' ? "d'" : 'de ';
  document.title = `À la découverte ${de}${CITY.name}`;
  document.querySelector('.hq-title h1').innerHTML = `<span>À la découverte ${de}</span>${CITY.name}`;
  $('brandName').innerHTML = `<b>À la découverte ${de}</b>${CITY.name}`;
  document.querySelector('.hq-title .kicker').textContent = CITY.kicker;
  document.querySelector('.coords').textContent = `${COMS.length} ${CITY.zones}${POP[CITY.id] ? ' · environ ' + POP[CITY.id] : ''}`;
  $('liveClock').previousElementSibling.textContent = `Heure ${CITY.of} · GMT`;
  $('liveWhereK').textContent = Z.cap;
  if (!CITY.sea) $('liveSea').parentNode.hidden = true;
  $('selCard').querySelector('.hq-kick span').textContent = `${Z.cap} observé${Z.e}`;
  document.querySelector('.mode[data-mode=find] b').textContent = `Trouve ${Z.la} ${CITY.zone}`;
  document.querySelector('.mode[data-mode=find] span').textContent = `Un nom s'affiche : touche ${Z.la} ${CITY.zone} sur la carte.`;
  document.querySelectorAll('#cities [data-city]').forEach(b => b.setAttribute('aria-pressed', b.dataset.city === CITY.id));
}
$('cities').onclick = e => {
  const b = e.target.closest('[data-city]'); if (!b || b.dataset.city === CITY.id) return;
  try { sessionStorage.setItem('aq-city-switch', '1'); } catch (x) { /* rien */ }   // changement de ville : on reste sur la carte
  location.hash = b.dataset.city === 'abidjan' ? '' : b.dataset.city;
  location.reload();
};
cityTexts();

/* ---------- replier / déplier les panneaux de l'accueil (le choix est gardé) ---------- */
function setFold(btn, box, folded, key) {
  box.classList.toggle('folded', folded);
  btn.setAttribute('aria-expanded', !folded);
  btn.querySelector('span').textContent = folded ? 'Déplier' : 'Replier';
  btn.title = folded ? 'Déplier le panneau' : 'Replier le panneau';
  store.set(key, folded ? '1' : '');
}
[['playFold', '.hq-play', 'aq-fold-play'], ['leftFold', '#hqLeft', 'aq-fold-left']].forEach(([id, sel, key]) => {
  const btn = $(id), box = document.querySelector(sel);
  setFold(btn, box, store.get(key) === '1', key);
  btn.onclick = () => { SFX.click(); setFold(btn, box, !box.classList.contains('folded'), key);
    // replier / déplier : la ville est recadrée pour rester entière, sauf si la personne a déjà bougé la carte elle-même
    if (!userTouched && innerWidth <= 900) requestAnimationFrame(() => requestAnimationFrame(() => map.fitBounds(ALL_BBOX, { padding: fitPad(), pitch: 0, bearing: 0, duration: 700 }))); };
});

/* ---------- démarrage ---------- */
$('logFilters').onclick = e => {
  const b = e.target.closest('button[data-f]'); if (!b) return;
  logFilter = b.dataset.f; document.querySelectorAll('#logFilters button').forEach(x => x.classList.toggle('on', x === b)); renderLog();
};
addLog('info', `Centre de contrôle en ligne · ${CITY.name}. Données en direct : Open-Meteo.`);
renderSensors();
map.on('load', () => {
  addTomTom();
  /* la souris (ou le doigt) sur une commune : tout le tableau de bord passe sur cette commune */
  const onHome = () => document.body.classList.contains('home');
  map.on('mousemove', 'com-fill', e => {
    if (!onHome() || !e.features.length) return;
    const c = byId(e.features[0].id); if (!c) return;
    hoverOn = true; if (COMS[selIdx] !== c) selectCommune(c);
  });
  map.on('mouseleave', 'com-fill', () => { if (hoverOn) { hoverOn = false; holdUntil = Date.now() + 15000; } });   // on garde la commune le temps de lire
  map.on('click', 'com-fill', e => {
    if (!onHome() || !e.features.length || window.AQ_PICKING) return;
    const c = byId(e.features[0].id); if (c) { selectCommune(c, true); holdUntil = Date.now() + 15000; }   // clic sur la surface : la fiche change, sans zoom (le zoom se fait sur le repère ou le nom)
  });
  loadWeather(true); loadAirSea(true);
  setInterval(() => loadWeather(false), 10 * 60 * 1000);       // météo : toutes les 10 minutes
  setInterval(() => loadAirSea(false), 30 * 60 * 1000);        // air et mer : toutes les 30 minutes
  setInterval(() => { if (typeof cars !== 'undefined' && cars.length && G.mode == null) { addLog('trafic', `${cars.length} véhicules ${CONFIG.tomtomKey ? 'affichés' : 'simulés'} sur les grands axes.`); renderSensors(); } }, 45000);
});
