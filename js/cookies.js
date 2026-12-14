/* =====================================================================
   COOKIES DE STATISTIQUES · Google Analytics seulement après « Accepter »
   - aucun choix : bandeau affiché, rien n'est chargé ;
   - « Refuser » : rien n'est chargé ;
   - AQ_COOKIES() rouvre le bandeau (lien « Cookies » en bas de l'accueil).
   Le choix est redemandé au bout de 6 mois.
   ===================================================================== */
(() => {
  const ID = 'G-0SR27C60F3', K = 'aq-cookies', SITE = /erwangeo\.com$/.test(location.hostname);
  const read = () => { try { const v = JSON.parse(localStorage.getItem(K) || 'null'); return v && Date.now() - v.t < 183 * 864e5 ? v.ok : null; } catch (e) { return null; } };
  let ok = read(), on = false;
  window.dataLayer = window.dataLayer || []; function gtag() { dataLayer.push(arguments); }
  window.AQ_EV = (n, p) => { if (!on) return; try { gtag('event', n, p || {}); } catch (e) { /* rien */ } };
  function start() {
    if (on || !SITE) return; on = true;
    const g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.appendChild(g);
    gtag('js', new Date()); gtag('config', ID);
  }
  function stop() {                                  // choix retiré : on efface les cookies déjà posés
    window['ga-disable-' + ID] = true; on = false;
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^_ga/.test(n)).forEach(n => {
      ['', '; domain=' + location.hostname, '; domain=.' + location.hostname.split('.').slice(-2).join('.')].forEach(d => { document.cookie = n + '=; Max-Age=0; path=/' + d; }); });
  }
  function choose(v) {
    const was = ok; ok = v; try { localStorage.setItem(K, JSON.stringify({ ok: v, t: Date.now() })); } catch (e) { /* rien */ }
    const b = document.getElementById('aqCook'); if (b) b.remove();
    if (v) { window['ga-disable-' + ID] = false; start(); } else if (was) stop();
  }
  function ask() {
    if (document.getElementById('aqCook')) return;
    const b = document.createElement('div'); b.id = 'aqCook'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Cookies de statistiques');
    b.innerHTML = '<p><b>Cookies de statistiques</b><span>Acceptez-vous que Google Analytics compte les visites ? Cela nous aide à améliorer l’application. Tout fonctionne aussi si vous refusez.</span> <a href="/confidentialite.html" target="_blank" rel="noopener">Confidentialité</a></p><div><button type="button" data-v="0">Refuser</button><button type="button" data-v="1">Accepter</button></div>';
    b.addEventListener('click', e => { const t = e.target.closest('button[data-v]'); if (t) choose(t.dataset.v === '1'); });
    document.body.appendChild(b);
  }
  window.AQ_COOKIES = ask;
  if (ok) start();
  else if (ok === null && (SITE || window.AQ_COOK_TEST)) { const go = () => setTimeout(ask, 1200); document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go(); }
})();
