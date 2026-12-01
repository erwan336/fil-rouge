/* =====================================================================
   COMPTEUR DE VISITES · GoatCounter (gratuit, sans cookies, sans bandeau à faire accepter)
   Rien ne se passe tant que CONFIG.goatcounter est vide (voir js/config.js).
   - chaque ouverture de la page est comptée ;
   - le total s'affiche dans le bandeau « en direct » si, dans les réglages
     GoatCounter, l'affichage public du compteur est autorisé.
   ===================================================================== */
(() => {
  const code = String((typeof CONFIG !== 'undefined' && CONFIG.goatcounter) || '').trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(code)) return;
  const base = `https://${code}.goatcounter.com`;
  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = base + '/count';
  document.head.appendChild(s);
  fetch(base + '/counter/TOTAL.json', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(j => {
      if (!j || j.count == null) return;
      document.getElementById('liveVisits').textContent = String(j.count).replace(/,/g, ' ');
      document.getElementById('visitsBox').hidden = false;
    })
    .catch(() => { /* compteur public désactivé ou hors ligne : on n'affiche rien */ });
})();
