// Microsoft Clarity et pixel Meta : rien n'est chargé tant que le visiteur n'a pas accepté (Loi 25)
(function () {
  var CLE = 'consentement-v2', PIXEL = '1215603527594551';  // nouvelle clé : l'ancien accord ne couvrait pas la publicité
  function lire() { try { return localStorage.getItem(CLE); } catch (e) { return null; } }
  function ecrire(v) { try { localStorage.setItem(CLE, v); } catch (e) {} }
  function charger() {
    if (window.clarity || !/(^|\.)korposolutions\.com$/.test(location.hostname)) return;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', '1019oj86zfc');
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  }
  // Pages vues et demandes envoyées seulement : ni événements automatiques, ni données de formulaire
  function pixel() {
    if (window.fbq || !/(^|\.)korposolutions\.com$/.test(location.hostname)) return;
    (function (f, b, e, v, n, t, s) {
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = true; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('set', 'autoConfig', false, PIXEL);
    window.fbq('init', PIXEL);
    window.fbq('track', 'PageView');
  }
  function oublier() {  // témoins du pixel, effacés au refus
    ['_fbp', '_fbc'].forEach(function (n) { ['', '; domain=.korposolutions.com'].forEach(function (d) { document.cookie = n + '=; max-age=0; path=/' + d; }); });
  }
  function demander() {
    if (document.getElementById('consentement')) return;
    var b = document.createElement('div');
    b.id = 'consentement'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Témoins');
    b.innerHTML = '<p>Nous utilisons des témoins et enregistrons votre navigation pour améliorer le site et nos publicités. <a href="/confidentialite.html#temoins">En savoir plus</a></p><div><button type="button" data-choix="non">Refuser</button><button type="button" data-choix="oui">Accepter</button></div>';
    b.addEventListener('click', function (e) {
      var choix = e.target.getAttribute('data-choix'); if (!choix) return;
      ecrire(choix); b.remove();
      if (choix === 'oui') { charger(); pixel(); return; }
      oublier();
      if (window.clarity || window.fbq) { if (window.clarity) window.clarity('consent', false); if (window.fbq) window.fbq('consent', 'revoke'); location.reload(); }
    });
    document.body.appendChild(b);
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-temoins]')) demander(); });
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  if (lire() === 'oui') { charger(); pixel(); } else if (lire() !== 'non') demander();
})();
