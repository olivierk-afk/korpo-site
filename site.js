'use strict';
var nav = document.getElementById('nav'), menu = document.getElementById('menu');
// Le service d'où vient le visiteur ajuste les phrases et le formulaire
var sujet = 'general', calculs = {};
var choix = { representants: 'representant', formation: 'formation', crm: 'crm', rdv: 'rdv', calcul: 'representant', plan: 'representant' };
function ecrire(zone, cle) {
  zone.querySelectorAll('[data-pour]').forEach(function (e) { e.hidden = e.dataset.pour !== cle; });
}
function afficher() {
  var nom = location.hash.slice(1) || 'accueil';
  if (!document.querySelector('.page#' + nom)) nom = 'accueil';
  document.querySelectorAll('.page').forEach(function (p) { p.classList.toggle('ouverte', p.id === nom); });
  nav.querySelectorAll('a:not(.bouton)').forEach(function (a) { a.classList.toggle('actif', a.hash === '#' + nom); });
  var appel = document.getElementById('appel');
  appel.hidden = nom === 'contact';
  ecrire(appel, appel.querySelector('[data-pour="' + nom + '"]') ? nom : 'general');
  nav.classList.remove('ouvert'); menu.setAttribute('aria-expanded', 'false');
  ecrire(document.getElementById('contact'), sujet);
  var rappel = document.getElementById('mon-calcul'); rappel.hidden = !calculs[sujet];
  if (!rappel.hidden) rappel.textContent = calculs[sujet].phrase;
  barreAppel();
  if (nom === 'contact') document.querySelector('#formulaire select').value = choix[sujet] || '';
  window.scrollTo({ top: 0, behavior: 'instant' });
}
// Sur téléphone : « Appeler » et « Réserver » restent au bas de l'écran, sauf quand un bouton semblable est déjà visible
var barre = document.getElementById('barre-appel');
function barreAppel() {
  var page = document.querySelector('.page.ouverte');
  var dejaLa = [document.getElementById('premier'), document.getElementById('appel')].some(function (x) { var r = x.getBoundingClientRect(); return r.height > 0 && r.bottom > 68 && r.top < innerHeight - 30; });
  barre.hidden = !page || page.id === 'contact' || dejaLa || window.scrollY < 260 || nav.classList.contains('ouvert');
}
window.addEventListener('scroll', barreAppel, { passive: true });
window.addEventListener('resize', barreAppel);
document.addEventListener('click', function (e) {
  var a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  if (a.hash === '#contact') {
    var page = document.querySelector('.page.ouverte').id;
    sujet = a.dataset.sujet || (choix[page] ? page : 'general');
  }
  if (a.hash !== (location.hash || '#accueil')) history.pushState(null, '', a.getAttribute('href'));
  afficher();
});
// Le bouton « Retour » du téléphone ramène à la page précédente du site
window.addEventListener('popstate', afficher);
menu.addEventListener('click', function () { menu.setAttribute('aria-expanded', String(nav.classList.toggle('ouvert'))); barreAppel(); });
// La demande arrive dans le Pipeline du portail. La clé est publique : elle permet seulement d'envoyer une demande.
var DEMANDE = { url: 'https://fdxqmmudhhofvtuxntqu.supabase.co/rest/v1/rpc/korpo_demande_site', cle: 'sb_publishable_3O9kZKQw37CbTWvqM__9Rw_EneiNPpo' };
var ouvertLe = Date.now(), envoi = false;
function demander(v, interet, message) {
  return fetch(DEMANDE.url, { method: 'POST', headers: { apikey: DEMANDE.cle, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: {
    nom: v.nom.value, entreprise: v.entreprise.value, interet: interet, telephone: v.telephone.value, courriel: v.courriel.value,
    consentement: v.consentement.checked, site_web: v.site_web.value, message: message, duree: Date.now() - ouvertLe } }) })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
}
document.getElementById('formulaire').addEventListener('submit', function (e) {
  e.preventDefault();
  if (envoi) return;
  var form = e.target, retour = document.getElementById('retour'), bouton = form.querySelector('[type="submit"]'), v = form.elements;
  envoi = bouton.disabled = true;
  retour.textContent = 'Envoi en cours…';
  var numero = v.telephone.value, message = 'Meilleur moment : ' + v.moment.value + '.' + (calculs[sujet] ? '\n' + calculs[sujet].note : '');
  demander(v, v.interet.value, message)
    .then(function (r) {
      if (r.ok) form.reset();
      retour.textContent = r.ok ? 'Merci ! Votre demande est reçue. On vous rappelle au ' + numero + '.' : r.message;
    })
    .catch(function () { retour.textContent = 'La demande n’a pas pu partir. Réessayez, ou appelez-nous au 514-718-6809.'; })
    .then(function () { envoi = bouton.disabled = false; });
});
// Débloquer une trousse : les coordonnées d'abord, le téléchargement ensuite. Une seule fois ouvre les trois.
(function () {
  var TROUSSES = { suivi: ['Le suivi des soumissions', 'le-suivi-des-soumissions'], visite: ['De la visite au dépôt', 'de-la-visite-au-depot'], route: ['Des ventes sur la route', 'des-ventes-sur-la-route'] };
  var fenetre = document.getElementById('debloquer'), form = document.getElementById('trousse-form'), prete = document.getElementById('trousse-prete');
  var retour = document.getElementById('trousse-retour'), voulue = 'suivi', enCours = false;
  function lien(cle, texte, classe) {
    var a = document.createElement('a');
    a.href = 'trousses/' + TROUSSES[cle][1] + '.pdf'; a.download = 'Korpo - ' + TROUSSES[cle][0] + '.pdf'; a.className = classe; a.textContent = texte;
    return a;
  }
  function ouvrirTout() {
    var liens = document.getElementById('trousse-liens');
    liens.replaceChildren(lien(voulue, 'Télécharger « ' + TROUSSES[voulue][0] + ' »', 'bouton'));
    Object.keys(TROUSSES).forEach(function (cle) {
      if (cle !== voulue) liens.append(lien(cle, TROUSSES[cle][0], 'bouton vide2'));
      document.querySelectorAll('[data-trousse="' + cle + '"]').forEach(function (b) {
        b.parentNode.classList.add('ouverte-trousse');
        b.replaceWith(lien(cle, 'Télécharger', b.className));
      });
    });
    form.hidden = true; prete.hidden = false; prete.focus();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-trousse]'), voir = e.target.closest('[data-voir]');
    if (voir) document.getElementById(voir.dataset.voir).closest('section').scrollIntoView({ behavior: 'smooth' });
    if (b) { voulue = b.dataset.trousse; document.getElementById('trousse-nom').textContent = '« ' + TROUSSES[voulue][0] + ' », gratuite. Le téléchargement est immédiat.'; retour.textContent = ''; fenetre.showModal(); }
    if (e.target === fenetre || e.target.closest('[data-fermer]')) fenetre.close();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (enCours) return;
    var bouton = form.querySelector('[type="submit"]');
    enCours = bouton.disabled = true; retour.textContent = 'Un instant…';
    demander(form.elements, 'trousse', 'Trousse débloquée : ' + TROUSSES[voulue][0] + '.')
      .then(function (r) { if (r.ok) { form.reset(); ouvrirTout(); } else retour.textContent = r.message; })
      .catch(function () { retour.textContent = 'La demande n’a pas pu partir. Réessayez, ou appelez-nous au 514-718-6809.'; })
      .then(function () { enCours = bouton.disabled = false; });
  });
})();
// Le coût des soumissions perdues : perdues × montant moyen × marge × part récupérable
(function () {
  var zone = document.getElementById('calcul'), champs = zone.querySelectorAll('input');
  var argent = function (n) { return Math.round(n).toLocaleString('fr-CA') + ' $'; };
  function calculer() {
    var v = {};
    champs.forEach(function (c) {
      v[c.name] = Number(c.value);
      c.parentNode.querySelector('output').textContent = c.name === 'montant' ? argent(v.montant) : c.value + (c.name === 'perdues' ? '' : ' %');
    });
    var mois = v.perdues * v.montant * v.marge / 100 * v.part / 100;
    document.getElementById('calcul-mois').textContent = argent(mois);
    calculs.calcul = { phrase: 'Votre calcul : ' + argent(mois) + ' de marge par mois à aller chercher. C’est une estimation.',
      note: 'Calcul fait sur le site : ' + v.perdues + ' soumissions perdues par mois à ' + argent(v.montant) + ', marge de ' + v.marge + ' %, ' + v.part + ' % récupérable = ' + argent(mois) + ' par mois.' };
    document.getElementById('calcul-an').textContent = argent(mois * 12) + ' par année';
  }
  zone.addEventListener('input', calculer);
  calculer();
})();
// Combien de visites par semaine : chantiers voulus ÷ taux de signature
(function () {
  var zone = document.getElementById('plan'), champs = zone.querySelectorAll('input');
  var argent = function (n) { return Math.round(n).toLocaleString('fr-CA') + ' $'; };
  function calculer() {
    var v = {};
    champs.forEach(function (c) { v[c.name] = Number(c.value); c.parentNode.querySelector('output').textContent = c.name === 'montant' ? argent(v.montant) : c.value; });
    var visites = Math.ceil(v.chantiers / (v.signees / 10) * 12 / 52), ventes = argent(v.chantiers * v.montant), mot = visites + (visites > 1 ? ' visites' : ' visite');
    document.getElementById('plan-visites').textContent = mot;
    document.getElementById('plan-ventes').textContent = 'pour ' + ventes + ' de ventes par mois';
    calculs.plan = { phrase: 'Votre plan : environ ' + mot + ' par semaine pour ' + ventes + ' de ventes par mois. C’est une estimation.',
      note: 'Calcul fait sur le site : ' + v.chantiers + ' chantiers de plus par mois à ' + argent(v.montant) + ', ' + v.signees + ' soumissions signées sur 10 = environ ' + mot + ' par semaine.' };
  }
  zone.addEventListener('input', calculer);
  calculer();
})();
// La maison en 3D de l'accueil : chargée après le reste, seulement si l'appareil le permet
function batirMaison() {
  var bloc = document.getElementById('chantier'), cadre = document.getElementById('maison'), metiers = document.getElementById('metiers');
  function sansMaison() { bloc.classList.add('sans-maison'); }
  try { if (!document.createElement('canvas').getContext('webgl2')) return sansMaison(); } catch (e) { return sansMaison(); }
  if (navigator.connection && navigator.connection.saveData) return sansMaison();
  var guet = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    guet.disconnect();
    import('./maison.js?v=10').then(function (m) {
      var maison = m.creer(cadre, { calme: matchMedia('(prefers-reduced-motion: reduce)').matches, surEtape: function (s) {
        metiers.querySelectorAll('button').forEach(function (b) { b.classList.toggle('ici', !!s && s.metier === b.dataset.metier); });
      } });
      metiers.classList.remove('attend');
      metiers.addEventListener('click', function (e) { var b = e.target.closest('[data-metier]'); if (b) maison.montrer(b.dataset.metier); });
      window.maison3d = maison;
    }).catch(sansMaison);
  });
  guet.observe(cadre);
}
if (document.readyState === 'complete') batirMaison(); else window.addEventListener('load', batirMaison);
afficher();
// La vidéo du CRM : chargée quand on s'en approche, lancée seulement quand on la demande
(function () {
  var racine = document.getElementById('film'), film = null;
  function charger() {
    return film ? Promise.resolve(film) : import('./film.js?v=10').then(function (m) { return film || (film = window.film = m.creer(racine)); });
  }
  function lire() { charger().then(function (f) { f.lire(); }); }
  racine.addEventListener('click', function (e) { if (!film && e.target.closest('.film-grand,.film-jouer')) lire(); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-film]')) return;
    racine.scrollIntoView({ behavior: 'smooth', block: 'center' }); lire();
  });
  new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); charger(); } }, { rootMargin: '300px' }).observe(racine);
})();
