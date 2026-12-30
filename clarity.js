// Microsoft Clarity : rien n'est chargé tant que le visiteur n'a pas accepté (Loi 25)
(function () {
  var CLE = 'mesure-clarity';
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
  function demander() {
    if (document.getElementById('consentement')) return;
    var b = document.createElement('div');
    b.id = 'consentement'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Témoins');
    b.innerHTML = '<p>Acceptez-vous que Microsoft Clarity enregistre votre navigation sur ce site pour nous aider à l’améliorer ? <a href="/confidentialite.html#temoins">En savoir plus</a></p><div><button type="button" data-choix="non">Refuser</button><button type="button" data-choix="oui">Accepter</button></div>';
    b.addEventListener('click', function (e) {
      var choix = e.target.getAttribute('data-choix'); if (!choix) return;
      ecrire(choix); b.remove();
      if (choix === 'oui') charger(); else if (window.clarity) { window.clarity('consent', false); location.reload(); }
    });
    document.body.appendChild(b);
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-temoins]')) demander(); });
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  if (lire() === 'oui') charger(); else if (lire() !== 'non') demander();
})();
