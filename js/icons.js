/* =====================================================================
   ICÔNES DESSINÉES (trait fin, style instrument de cartographie)
   ICON('nom') renvoie un <svg> ; dans la page, <i data-ic="nom"></i>
   est remplacé automatiquement.
   ===================================================================== */
const ICONS = {
  target:   '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>',
  plane:    '<path d="M12 2.5c.8 0 1.4.9 1.4 2.1v4.6l7.6 4.3v1.9l-7.6-2.3v4.6l2.4 1.8v1.1L12 19.7l-3.8.9v-1.1l2.4-1.8v-4.6L3 15.4v-1.9l7.6-4.3V4.6c0-1.2.6-2.1 1.4-2.1z"/>',
  survey:   '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3l6 6M10.5 7.5v6M7.5 10.5h6"/>',
  compass:  '<circle cx="12" cy="12" r="9"/><path d="M12 5.5l2.4 6.5-2.4 6.5-2.4-6.5z"/><path d="M12 2v1.5M12 20.5V22M2 12h1.5M20.5 12H22"/>',
  layers:   '<path d="M12 3.5l9 4.8-9 4.8-9-4.8z"/><path d="M3 12.5l9 4.8 9-4.8"/><path d="M3 16.6l9 4.8 9-4.8"/>',
  satellite:'<path d="M9.2 9.2l3.6-3.6 5.6 5.6-3.6 3.6z"/><path d="M8 4.5L4.5 8l2.6 2.6L10.6 7.1zM16.9 13.4l-3.5 3.5 2.6 2.6 3.5-3.5z"/><path d="M5 15.5a3.5 3.5 0 0 0 3.5 3.5M3 15.5A5.5 5.5 0 0 0 8.5 21"/>',
  route:    '<circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="5.5" r="2"/><path d="M8 18.5h6.5a3.25 3.25 0 0 0 0-6.5h-5a3.25 3.25 0 0 1 0-6.5H16"/>',
  sun:      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  moon:     '<path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z"/>',
  sound:    '<path d="M4 9.5h3.5L12.5 5v14l-5-4.5H4z"/><path d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2"/>',
  mute:     '<path d="M4 9.5h3.5L12.5 5v14l-5-4.5H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',
  bulb:     '<path d="M9.3 17.5h5.4M10.2 20.5h3.6M12 3.5a5.8 5.8 0 0 0-3.4 10.5c.6.5 1 1.2 1 2v.5h4.8V16c0-.8.4-1.5 1-2A5.8 5.8 0 0 0 12 3.5z"/>',
  clue:     '<path d="M5 3.5h10l4 4v13H5z"/><path d="M15 3.5v4h4M8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
  close:    '<path d="M6 6l12 12M18 6L6 18"/>',
  ruler:    '<path d="M3.5 16.5l13-13 4 4-13 13z"/><path d="M7.5 12.5l1.8 1.8M10.5 9.5l1.8 1.8M13.5 6.5l1.8 1.8"/>',
  cube:     '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  label:    '<path d="M3.5 12.5V4h8.5l9 9-8.5 8.5z"/><circle cx="8" cy="8.5" r="1.4"/>',
  recenter: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/>',
  thermo:   '<path d="M10 14.2V5a2 2 0 0 1 4 0v9.2a4 4 0 1 1-4 0z"/><path d="M12 9v7.5"/>',
  wind:     '<path d="M3 8.5h10.5a3 3 0 1 0-3-3M3 12.5h15a3 3 0 1 1-3 3M3 16.5h6.5"/>',
  drop:     '<path d="M12 3.5c3 4.2 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.8 6-11z"/>',
  air:      '<path d="M3 9.5c3-2.5 6-2.5 9 0s6 2.5 9 0M3 14.5c3-2.5 6-2.5 9 0s6 2.5 9 0"/><circle cx="7" cy="5" r=".9"/><circle cx="15" cy="4.5" r=".9"/><circle cx="11" cy="19" r=".9"/><circle cx="18" cy="19.5" r=".9"/>',
  wave:     '<path d="M2.5 10c2.4-2.8 4.8-2.8 7.2 0s4.8 2.8 7.2 0 3.6-1.9 4.6-1.2M2.5 15.5c2.4-2.8 4.8-2.8 7.2 0s4.8 2.8 7.2 0 3.6-1.9 4.6-1.2"/>',
  sunrise:  '<path d="M3 18.5h18M7 18.5a5 5 0 0 1 10 0M12 4.5v4.5M9.5 7L12 4.5 14.5 7M5 12.2l1.6 1.2M19 12.2l-1.6 1.2"/>',
  building: '<path d="M4.5 21V7l6-3v17M10.5 21V10l9 2.6V21M2.5 21h19"/><path d="M7.5 9.5v.01M7.5 13v.01M7.5 16.5v.01M14 15v.01M17 15v.01M14 18v.01M17 18v.01"/>',
  signal:   '<circle cx="12" cy="12" r="1.8"/><path d="M8.4 8.4a5.1 5.1 0 0 0 0 7.2M15.6 8.4a5.1 5.1 0 0 1 0 7.2M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13"/>',
  journal:  '<path d="M5 3.5h12.5v17H5z"/><path d="M8.5 8h6M8.5 11.5h6M8.5 15h3.5"/>',
  alert:    '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.2v.01"/>',
  flag:     '<path d="M5 21V3.5"/><path d="M5 4h13l-2.5 4.5L18 13H5"/><path d="M9 4v9M13 4v9M5 8.5h11.5"/>',
  bus:      '<rect x="4.5" y="3.5" width="15" height="15" rx="3"/><path d="M4.5 11h15M4.5 7.5h15"/><circle cx="8.5" cy="15" r="1"/><circle cx="15.5" cy="15" r="1"/><path d="M7 18.5V21M17 18.5V21"/>',
  chevron:  '<path d="M6 9.5l6 6 6-6"/>',
  arrow:    '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
  replay:   '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 3.5v4h4"/>',
  star:     '<path d="M12 3.2l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.7l-5.4 3 1.2-6-4.5-4.2 6.1-.7z"/>',
  pin:      '<path d="M12 21.5s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0c0 5-6.5 11.2-6.5 11.2z"/><circle cx="12" cy="10.2" r="2.3"/>',
  cloud:    '<path d="M7 18.5h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.1 10 4.3 4.3 0 0 0 7 18.5z"/>',
  cloudsun: '<path d="M8 19h9.5a3.5 3.5 0 0 0 .5-7 5.5 5.5 0 0 0-10.4-.6A3.8 3.8 0 0 0 8 19z"/><path d="M5 4.5l1 1.4M2.5 9h1.7M9.5 2.5v1.7"/>',
  rain:     '<path d="M7 15.5h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.1 7 4.3 4.3 0 0 0 7 15.5z"/><path d="M8.5 18.5l-1 2.5M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5"/>',
  storm:    '<path d="M7 15.5h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.1 7 4.3 4.3 0 0 0 7 15.5z"/><path d="M12.5 15l-2 3.5h3l-2 3.5"/>',
  fog:      '<path d="M4 9h16M3 13h18M5 17h14"/>'
};
/* Logo : la flèche du nord dessine un « A », la vague de la lagune en fait la barre (orange, blanc, vert) */
const LOGO = '<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="11" fill="#0b1d26" stroke="#c8834a" stroke-width="1.4"/><path d="M24 8 10 39l14-8z" fill="#f77f00"/><path d="M24 8l14 31-14-8z" fill="#efe8d9"/><path d="M8 27q4-5 8 0t8 0 8 0 8 0" fill="none" stroke="#009e60" stroke-width="3.4" stroke-linecap="round"/></svg>';
/* Emblèmes des modes de jeu : pictogrammes originaux en deux tons (encre + accent) */
const EMBLEMS = {
  'm-find': '<svg class="emb" viewBox="0 0 48 48" aria-hidden="true"><path class="e-ink" d="M6 14 19 9l2 13-12 5z"/><path class="e-acc" d="M22 9l17 3-3 13-12-3z"/><path class="e-ink" d="M9 30l13-5 13 3 4 12-25 1z"/><circle class="e-dot e-pin" cx="30" cy="17" r="3"/></svg>',
  'm-sky': '<svg class="emb" viewBox="0 0 48 48" aria-hidden="true"><path class="e-line" d="M6 41Q9 23 25 21"/><g class="e-plane"><path class="e-acc" d="M43 9 20 18l9 5z"/><path class="e-ink" d="M43 9 29 23l4 9z"/></g><path class="e-line" d="M8 45h30"/></svg>',
  'm-mission': '<svg class="emb" viewBox="0 0 48 48" aria-hidden="true"><g class="e-glass"><circle class="e-ring" cx="21" cy="21" r="12"/><path class="e-ring" style="stroke-width:5" d="M31 31l10 10"/></g><path class="e-acc e-star" d="M21 14.5 22.65 18.73 27.18 18.99 23.66 21.87 24.82 26.26 21 23.8 17.18 26.26 18.34 21.87 14.82 18.99 19.35 18.73z"/></svg>',
  'm-explore': '<svg class="emb" viewBox="0 0 48 48" aria-hidden="true"><circle class="e-ring" cx="24" cy="24" r="17"/><path class="e-ring" style="stroke-width:2" d="M24 2v3M24 43v3M2 24h3M43 24h3"/><g class="e-needle"><path class="e-acc" d="M24 9l5.5 15h-11z"/><path class="e-ink" d="M24 39l5.5-15h-11z"/></g><circle class="e-dot" cx="24" cy="24" r="2.2"/></svg>',
  'm-race': '<svg class="emb" viewBox="0 0 48 48" aria-hidden="true"><path class="e-ring" d="M11 6v38"/><g class="e-flag"><path class="e-acc" d="M13 8h27l-5 9 5 9H13z"/><path class="e-chk" d="M13 8h6v6h-6zM25 8h6v6h-6zM19 14h6v6h-6zM31 14h3.5v6H31zM13 20h6v6h-6zM25 20h6v6h-6z"/></g><path class="e-line e-speed" d="M19 35h22M25 41h16"/></svg>'
};
function ICON(name, cls = '') {
  if (EMBLEMS[name]) return EMBLEMS[name];
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
}
function paintIcons(root = document) { root.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = ICON(el.dataset.ic); }); root.querySelectorAll('[data-logo]').forEach(el => { el.innerHTML = LOGO; }); }
paintIcons();
