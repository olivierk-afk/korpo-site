// Page des publicités : le formulaire de rappel. Même réception que le formulaire du site (Pipeline du portail).
(function () {
  var DEMANDE = { url: 'https://fdxqmmudhhofvtuxntqu.supabase.co/rest/v1/rpc/korpo_demande_site', cle: 'sb_publishable_3O9kZKQw37CbTWvqM__9Rw_EneiNPpo' };
  var MESURE = { url: 'https://omdpayumodhxqgnwltpx.supabase.co/rest/v1/rpc/noter_visite_site', cle: 'sb_publishable_9TEJ-OAs37EqNIJAdF5o9w_aavDGy8V' };
  var MESURER = /(^|\.)korposolutions\.com$/.test(location.hostname) && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl;
  var ouvertLe = Date.now(), envoi = false;
  var q = new URLSearchParams(location.search), FACEBOOK = q.get('utm_source') === 'facebook' || q.has('fbclid');
  try { if (FACEBOOK) sessionStorage.setItem('pub-facebook', '1'); FACEBOOK = FACEBOOK || sessionStorage.getItem('pub-facebook') === '1'; } catch (e) {}
  function noter(evenement) {  // statistiques du site : aucun témoin, aucun identifiant
    if (!MESURER) return;
    var h = '';
    try { h = new URL(document.referrer).hostname; } catch (e) {}
    fetch(MESURE.url, { method: 'POST', keepalive: true, headers: { apikey: MESURE.cle, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_page: location.pathname.toLowerCase(), p_evenement: evenement, p_provenance: FACEBOOK || /facebook\.com|fb\.me/.test(h) ? 'facebook' : 'direct' }) }).catch(function () {});
  }
  noter('visite');
  document.getElementById('f').addEventListener('submit', function (e) {
    e.preventDefault();
    if (envoi) return;
    var form = e.target, v = form.elements, retour = document.getElementById('retour'), bouton = form.querySelector('[type="submit"]'), numero = v.telephone.value;
    envoi = bouton.disabled = true; retour.textContent = 'Envoi en cours…';
    fetch(DEMANDE.url, { method: 'POST', headers: { apikey: DEMANDE.cle, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: {
      nom: v.nom.value, entreprise: v.entreprise.value, interet: 'representant', telephone: numero, courriel: v.courriel.value,
      consentement: v.consentement.checked, site_web: v.site_web.value, message: 'Page des publicités.', duree: Date.now() - ouvertLe,
      provenance: FACEBOOK ? 'facebook' : undefined } }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (r) {
        if (r.ok) { noter('demande-envoyee'); if (window.fbq) window.fbq('track', 'Lead'); form.reset(); }  // Lead : seulement avec l'accord du visiteur
        retour.textContent = r.ok ? 'Merci ! Votre demande est reçue. On vous rappelle au ' + numero + '.' : r.message;
      })
      .catch(function () { retour.textContent = 'La demande n’a pas pu partir. Réessayez, ou écrivez-nous à info@korposolutions.com.'; })
      .then(function () { envoi = bouton.disabled = false; });
  });
})();
