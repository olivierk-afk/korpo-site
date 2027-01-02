'use strict';
// Chaque sujet a sa page. Elles viennent de source/site.txt : voir source/decouper.pl.
var nav = document.getElementById('nav'), menu = document.getElementById('menu'), page = document.querySelector('.page').id;
// Les anciennes adresses (korposolutions.com/#crm) mènent aux nouvelles pages
var PAGES = { representants: 'representants', formation: 'formation', crm: 'crm', resultats: 'resultats', apropos: 'a-propos', contact: 'contact' };
if (page === 'accueil' && Object.hasOwn(PAGES, location.hash.slice(1))) location.replace(PAGES[location.hash.slice(1)] + '.html');
// Les calculs suivent le visiteur jusqu'au formulaire, le temps de sa visite
var memoire = {
  lire: function (cle) { try { return JSON.parse(sessionStorage.getItem('korpo-' + cle)); } catch (e) { return null; } },
  garder: function (cle, v) { try { sessionStorage.setItem('korpo-' + cle, JSON.stringify(v)); } catch (e) { /* navigation privée : la demande part sans le calcul */ } }
};
// Sur téléphone : « Appeler » et « Réserver » restent au bas de l'écran, sauf quand un bouton semblable est déjà visible
var barre = document.getElementById('barre-appel');
function barreAppel() {
  if (!barre) return;
  var dejaLa = [document.getElementById('premier'), document.getElementById('appel')].some(function (x) { var r = x && x.getBoundingClientRect(); return r && r.height > 0 && r.bottom > 68 && r.top < innerHeight - 30; });
  barre.hidden = dejaLa || window.scrollY < 260 || nav.classList.contains('ouvert');
}
window.addEventListener('scroll', barreAppel, { passive: true });
window.addEventListener('resize', barreAppel);
menu.addEventListener('click', function () { menu.setAttribute('aria-expanded', String(nav.classList.toggle('ouvert'))); barreAppel(); });
// Au retour en arrière, le téléphone peut ressortir la page avec le menu encore ouvert
window.addEventListener('pageshow', function () { nav.classList.remove('ouvert'); menu.setAttribute('aria-expanded', 'false'); barreAppel(); });
document.addEventListener('click', function (e) {
  var voir = e.target.closest('[data-voir]');
  if (voir) document.getElementById(voir.dataset.voir).closest('section').scrollIntoView({ behavior: 'smooth' });
});
// Statistiques du site, gardées au Canada dans la base du CRM. Aucun témoin, aucun identifiant de visiteur.
var MESURE = { url: 'https://omdpayumodhxqgnwltpx.supabase.co/rest/v1/rpc/noter_visite_site', cle: 'sb_publishable_9TEJ-OAs37EqNIJAdF5o9w_aavDGy8V' };
var MESURER = /(^|\.)korposolutions\.com$/.test(location.hostname) && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl;
// D'où vient la visite : gardé le temps de l'onglet, pour que les clics des pages suivantes gardent la même source
var PROVENANCE = (function () {
  var h = '';
  try { h = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
  if (h && !/(^|\.)korposolutions\.com$/.test(h)) h = /(^|\.)google\./.test(h) ? 'google' : /(^|\.)(facebook\.com|fb\.me)$/.test(h) ? 'facebook' : h;
  else h = '';
  try { h = h || sessionStorage.getItem('provenance') || 'direct'; sessionStorage.setItem('provenance', h); } catch (e) {}
  return h || 'direct';
})();
function noter(evenement) {
  if (evenement === 'demande-envoyee' && window.fbq) window.fbq('track', 'Lead');  // seulement avec l'accord du visiteur
  if (!MESURER) return;
  fetch(MESURE.url, { method: 'POST', keepalive: true, headers: { apikey: MESURE.cle, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_page: location.pathname.toLowerCase(), p_evenement: evenement, p_provenance: PROVENANCE }) }).catch(function () {});
}
noter('visite');
// Les clics qui comptent : seulement le nom du bouton, jamais ce que le visiteur écrit
var CLICS = [['a[href*="inscription.html"]', 'essai-crm'], ['a[href*="voir.html?visite"]', 'demo-crm'], ['a[href^="contact.html"]', 'vers-contact'], ['.film-grand', 'video-crm'], ['[data-trousse]', 'trousse-ouverte'], ['a[href^="mailto:"]', 'courriel']];
document.addEventListener('click', function (e) {
  CLICS.forEach(function (c) { if (e.target.closest(c[0])) noter(c[1]); });
}, true);
// La demande arrive dans le Pipeline du portail. La clé est publique : elle permet seulement d'envoyer une demande.
var DEMANDE = { url: 'https://fdxqmmudhhofvtuxntqu.supabase.co/rest/v1/rpc/korpo_demande_site', cle: 'sb_publishable_3O9kZKQw37CbTWvqM__9Rw_EneiNPpo' };
var ouvertLe = Date.now(), envoi = false;
// Arrivée par une publicité ou un lien Facebook : retenu le temps de l'onglet. L'identifiant fbclid n'est ni gardé ni envoyé.
var PUB_FACEBOOK = (function () {
  var q = new URLSearchParams(location.search), oui = q.get('utm_source') === 'facebook' || q.has('fbclid');
  try { if (oui) sessionStorage.setItem('pub-facebook', '1'); oui = oui || sessionStorage.getItem('pub-facebook') === '1'; } catch (e) {}
  return oui;
})();
function demander(v, interet, message) {
  return fetch(DEMANDE.url, { method: 'POST', headers: { apikey: DEMANDE.cle, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: {
    nom: v.nom.value, entreprise: v.entreprise.value, interet: interet, telephone: v.telephone.value, courriel: v.courriel.value,
    consentement: v.consentement.checked, site_web: v.site_web.value, message: message, duree: Date.now() - ouvertLe,
    provenance: PUB_FACEBOOK ? 'facebook' : undefined } }) })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
}
// Le service d'où vient le visiteur ajuste les phrases et le formulaire
if (page === 'contact') (function () {
var choix = { representants: 'representant', formation: 'formation', crm: 'crm', rdv: 'rdv', calcul: 'representant', plan: 'representant' };
var sujet = new URLSearchParams(location.search).get('sujet');
if (!Object.hasOwn(choix, sujet || '')) sujet = 'general';
document.querySelectorAll('#contact [data-pour]').forEach(function (e) { e.hidden = e.dataset.pour !== sujet; });
var calcul = memoire.lire(sujet), rappel = document.getElementById('mon-calcul'), formulaire = document.getElementById('formulaire');
rappel.hidden = !calcul;
if (calcul) rappel.textContent = calcul.phrase;
formulaire.elements.interet.value = choix[sujet] || '';
formulaire.addEventListener('submit', function (e) {
  e.preventDefault();
  if (envoi) return;
  var form = e.target, retour = document.getElementById('retour'), bouton = form.querySelector('[type="submit"]'), v = form.elements;
  envoi = bouton.disabled = true;
  retour.textContent = 'Envoi en cours…';
  var numero = v.telephone.value, message = 'Meilleur moment : ' + v.moment.value + '.' + (calcul ? '\n' + calcul.note : '');
  demander(v, v.interet.value, message)
    .then(function (r) {
      if (r.ok) noter('demande-envoyee');
      if (r.ok) form.reset();
      retour.textContent = r.ok ? 'Merci ! Votre demande est reçue. On vous rappelle au ' + numero + '.' : r.message;
    })
    .catch(function () { retour.textContent = 'La demande n’a pas pu partir. Réessayez, ou écrivez-nous à info@korposolutions.com.'; })
    .then(function () { envoi = bouton.disabled = false; });
});
})();
// Formation en ligne : le seul moment où l'on parle à quelqu'un, à la demande du visiteur
// Formation en ligne : le même formulaire sert à être rappelé ou averti à l'ouverture
var AVERTIR = false;
if (document.getElementById('rappel-form')) (function () {
  var bloc = document.querySelector('#rappel details'), form = document.getElementById('rappel-form');
  function mode(avertir) {
    AVERTIR = avertir;
    document.getElementById('rappel-titre').textContent = avertir ? 'La formation ouvre bientôt' : 'Vous préférez parler à quelqu’un ?';
    bloc.querySelector('summary').textContent = avertir ? 'Me prévenir à l’ouverture' : 'J’aimerais qu’on me rappelle';
    form.querySelector('[type="submit"]').textContent = avertir ? 'Me prévenir' : 'Me rappeler';
    document.getElementById('rappel-accord').textContent = 'J’accepte que Korpo Solutions utilise ces renseignements pour ' + (avertir ? 'm’avertir à l’ouverture.' : 'me rappeler.');
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href$="#rappel"]');
    if (a) { mode(a.hasAttribute('data-avertir')); bloc.open = true; }
  });
  if (location.hash === '#rappel') bloc.open = true;
})();
if (document.getElementById('rappel-form')) document.getElementById('rappel-form').addEventListener('submit', function (e) {
  e.preventDefault();
  if (envoi) return;
  var form = e.target, retour = document.getElementById('rappel-retour'), bouton = form.querySelector('[type="submit"]');
  envoi = bouton.disabled = true; retour.textContent = 'Envoi en cours…';
  demander(form.elements, 'formation', AVERTIR ? 'Formation en ligne : veut être averti à l’ouverture (pas un rappel).' : 'Formation en ligne : veut être rappelé.')
    .then(function (r) { if (r.ok) { noter('demande-envoyee'); form.reset(); } retour.textContent = r.ok ? 'Merci ! Votre demande est reçue.' : r.message; })
    .catch(function () { retour.textContent = 'La demande n’a pas pu partir. Réessayez, ou écrivez-nous à info@korposolutions.com.'; })
    .then(function () { envoi = bouton.disabled = false; });
});
// Débloquer une trousse ou la suite d'un guide : les coordonnées d'abord. Une seule fois ouvre tout.
if (document.getElementById('debloquer')) (function () {
  var TROUSSES = { suivi: ['Le suivi des soumissions', 'le-suivi-des-soumissions'], visite: ['De la visite au dépôt', 'de-la-visite-au-depot'], route: ['Des ventes sur la route', 'des-ventes-sur-la-route'] };
  var fenetre = document.getElementById('debloquer'), form = document.getElementById('trousse-form'), prete = document.getElementById('trousse-prete');
  var retour = document.getElementById('trousse-retour'), voulue = 'suivi', guide = null, enCours = false;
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
    document.querySelectorAll('.suite').forEach(function (s) { s.classList.remove('fermee'); s.inert = false; });
    document.querySelectorAll('[data-pour-suite]').forEach(function (c) { c.hidden = true; });
    form.hidden = true; prete.hidden = false;
  }
  function preparer(titre, aide) {
    document.getElementById('debloquer-titre').textContent = document.getElementById('debloquer-bouton').textContent = titre;
    document.getElementById('trousse-nom').textContent = aide; retour.textContent = ''; fenetre.showModal();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-trousse]');
    if (b) { voulue = b.dataset.trousse; guide = null; preparer('Débloquer ma trousse', '« ' + TROUSSES[voulue][0] + ' », gratuite. Le téléchargement est immédiat.'); }
    var s = e.target.closest('[data-suite]');
    if (s) { guide = document.querySelector('h1').textContent; preparer('Lire la suite gratuitement', 'La suite s’ouvre tout de suite, sur cette page.'); }
    if (e.target === fenetre || e.target.closest('[data-fermer]')) fenetre.close();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (enCours) return;
    var bouton = form.querySelector('[type="submit"]');
    enCours = bouton.disabled = true; retour.textContent = 'Un instant…';
    demander(form.elements, 'trousse', guide ? 'Guide débloqué : ' + guide + '.' : 'Trousse débloquée : ' + TROUSSES[voulue][0] + '.')
      .then(function (r) { if (r.ok) { noter('trousse-envoyee'); form.reset(); ouvrirTout(); memoire.garder('trousses', true); if (guide) { fenetre.close(); document.querySelector('.suite').focus(); } else prete.focus(); } else retour.textContent = r.message; })
      .catch(function () { retour.textContent = 'La demande n’a pas pu partir. Réessayez, ou écrivez-nous à info@korposolutions.com.'; })
      .then(function () { enCours = bouton.disabled = false; });
  });
  if (memoire.lire('trousses')) ouvrirTout();
})();
// Le calculateur de la formation : vos ventes au taux de conversion actuel, comparées à notre taux de 41 %
if (document.getElementById('calcul')) (function () {
  var zone = document.getElementById('calcul'), champs = zone.querySelectorAll('input');
  var argent = function (n) { return Math.round(n).toLocaleString('fr-CA') + ' $'; };
  function calculer() {
    var v = {};
    champs.forEach(function (c) {
      v[c.name] = Number(c.value);
      c.parentNode.querySelector('output').textContent = c.name === 'montant' ? argent(v.montant) : c.value + (c.name === 'soumissions' ? '' : ' %');
    });
    var mois = Math.round(v.soumissions * v.montant * Math.max(0, 41 - v.conversion) / 100), marge = mois * v.marge / 100;
    var vous = 'Calcul fait sur le site : ' + v.soumissions + ' soumissions par mois à ' + argent(v.montant) + ', marge de ' + v.marge + ' %, conversion de ' + v.conversion + ' %';
    document.getElementById('calcul-titre').textContent = mois ? 'À 41 %, notre taux, il vous manque chaque mois' : 'Vous êtes à notre taux de 41 % ou mieux';
    document.getElementById('calcul-mois').textContent = argent(mois);
    document.getElementById('calcul-marge').textContent = mois ? 'en ventes, dont ' + argent(marge) + ' de marge' : 'de ventes manquantes par mois';
    document.getElementById('calcul-an').textContent = argent(mois * 12) + ' de ventes par année';
    memoire.garder('calcul', { phrase: mois ? 'Votre calcul : ' + argent(mois) + ' de ventes de plus par mois à 41 % de conversion. C’est une estimation.' : 'Votre calcul : vous convertissez à ' + v.conversion + ' %. C’est une estimation.',
      note: vous + (mois ? '. À 41 % : ' + argent(mois) + ' de ventes et ' + argent(marge) + ' de marge de plus par mois.' : '.') });
  }
  zone.addEventListener('input', calculer);
  calculer();
})();
// Combien de visites par semaine : chantiers voulus ÷ taux de signature
if (document.getElementById('plan')) (function () {
  var zone = document.getElementById('plan'), champs = zone.querySelectorAll('input');
  var argent = function (n) { return Math.round(n).toLocaleString('fr-CA') + ' $'; };
  function calculer() {
    var v = {};
    champs.forEach(function (c) { v[c.name] = Number(c.value); c.parentNode.querySelector('output').textContent = c.name === 'montant' ? argent(v.montant) : c.value; });
    var visites = Math.ceil(v.chantiers / (v.signees / 10) * 12 / 52), ventes = argent(v.chantiers * v.montant), mot = visites + (visites > 1 ? ' visites' : ' visite');
    document.getElementById('plan-visites').textContent = mot;
    document.getElementById('plan-ventes').textContent = 'pour ' + ventes + ' de ventes par mois';
    memoire.garder('plan', { phrase: 'Votre plan : environ ' + mot + ' par semaine pour ' + ventes + ' de ventes par mois. C’est une estimation.',
      note: 'Calcul fait sur le site : ' + v.chantiers + ' chantiers de plus par mois à ' + argent(v.montant) + ', ' + v.signees + ' soumissions signées sur 10 = environ ' + mot + ' par semaine.' });
  }
  zone.addEventListener('input', calculer);
  calculer();
})();
// La maison en 3D de l'accueil : chargée après le reste, seulement si l'appareil le permet
function batirMaison() {
  var bloc = document.getElementById('chantier'), cadre = document.getElementById('maison'), services = document.getElementById('services'), texte = document.getElementById('service-texte');
  function sansMaison() { bloc.classList.add('sans-maison'); }
  try { if (!document.createElement('canvas').getContext('webgl2')) return sansMaison(); } catch (e) { return sansMaison(); }
  if (navigator.connection && navigator.connection.saveData) return sansMaison();
  var guet = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    guet.disconnect();
    import('./maison.js?v=71').then(function (m) {
      var maison = m.creer(cadre, { calme: matchMedia('(prefers-reduced-motion: reduce)').matches, services: services, traits: document.getElementById('traits') });
      // Une touche ouvre la description du service, une deuxième la referme
      function choisir(metier) {
        bloc.querySelectorAll('[data-metier]').forEach(function (b) { b.setAttribute('aria-expanded', String(b.dataset.metier === metier)); });
        texte.querySelectorAll('[data-service]').forEach(function (d) { d.hidden = d.dataset.service !== metier; });
        texte.hidden = !metier; maison.choisir(metier);
        if (metier) texte.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      bloc.addEventListener('click', function (e) { var b = e.target.closest('[data-metier]'); if (b) choisir(b.getAttribute('aria-expanded') === 'true' ? null : b.dataset.metier); });
      document.getElementById('service-fermer').addEventListener('click', function () { var b = bloc.querySelector('[aria-expanded=true]'); choisir(null); if (b) b.focus({ preventScroll: true }); });
      window.maison3d = maison;
    }).catch(sansMaison);
  });
  guet.observe(cadre);
}
if (document.getElementById('maison')) { if (document.readyState === 'complete') batirMaison(); else window.addEventListener('load', batirMaison); }
// La vidéo du CRM : chargée quand on s'en approche, lancée seulement quand on la demande
if (document.getElementById('film')) (function () {
  var racine = document.getElementById('film'), film = null;
  function charger() {
    return film ? Promise.resolve(film) : import('./film.js?v=71').then(function (m) { return film || (film = window.film = m.creer(racine)); });
  }
  function lire() { charger().then(function (f) { f.lire(); }); }
  racine.addEventListener('click', function (e) { if (!film && e.target.closest('.film-grand,.film-jouer')) lire(); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-film]')) return;
    racine.scrollIntoView({ behavior: 'smooth', block: 'center' }); lire();
  });
  new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); charger(); } }, { rootMargin: '300px' }).observe(racine);
})();
// L'intro du téléphone : tout suit le défilement, dans les deux sens. Décidée par intro.js avant l'affichage
if (document.documentElement.classList.contains('intro')) (function () {
  var racine = document.documentElement, zone = document.getElementById('intro-logo'), dessin = document.querySelector('#intro-scene>svg'), cercle = dessin.querySelector('circle'), bas = document.querySelector('.intro-bas');
  var lettres = [].slice.call(document.querySelectorAll('.intro-mot b')), poutres = [].slice.call(dessin.querySelectorAll('polygon')), image = document.querySelector('.marque img'), attente = 0;
  function borner(x) { return Math.min(1, Math.max(0, x)); }
  function doux(x) { return x * x * (3 - 2 * x); }
  // Chaque poutre part de la hauteur du mot, éparpillée d'un bord à l'autre
  var departs = poutres.map(function (p, i) { var a = i * 2.4; return { x: Math.cos(a) * 120, y: Math.sin(a) * 105 - 20, r: (i % 2 ? 1 : -1) * (70 + i * 13) }; });
  function placer() {
    attente = 0;
    var h = innerHeight, l = innerWidth, s = Math.max(0, scrollY) / (zone.offsetHeight / 1.85), vol = doux(borner((s - 0.86) / 0.56));
    racine.classList.toggle('intro-finie', s >= 1.42);
    if (s >= 1.42) { try { sessionStorage.setItem('intro', '1'); } catch (e) {} return; }
    bas.style.opacity = 1 - borner(s / 0.14); bas.style.visibility = s > 0.14 ? 'hidden' : '';
    lettres.forEach(function (b, i) { var x = borner((s - 0.03 - i * 0.02) / 0.4), y = doux(x), d = i - 2; b.style.transform = 'translate(' + d * -14 * y + 'vw,' + (Math.sin(x * Math.PI) * -9 + y * (6 + (i % 2) * 5)) + 'vh) rotate(' + (i % 2 ? 1 : -1) * 120 * y + 'deg) scale(' + (1 - 0.65 * y) + ')'; b.style.opacity = 1 - borner((x - 0.5) / 0.5); });
    poutres.forEach(function (p, i) { var x = borner((s - 0.12 - i * 0.026) / 0.34), k = 1 - doux(x), o = departs[i]; p.style.opacity = borner(x / 0.3); p.style.transform = 'translate(' + o.x * k + 'px,' + o.y * k + 'px) rotate(' + o.r * k + 'deg)'; });
    cercle.style.opacity = borner((s - 0.7) / 0.14);
    var grand = Math.min(l * 0.86, 360), but = image.getBoundingClientRect(), taille = grand + (but.width - grand) * vol, x0 = (l - grand) / 2, y0 = h * 0.44 - grand / 2;
    dessin.style.transform = 'translate(' + (x0 + (but.left - x0) * vol) + 'px,' + (y0 + (but.top - y0) * vol) + 'px) scale(' + taille / 240 + ')';
  }
  function demander() { if (!attente) attente = requestAnimationFrame(placer); }
  addEventListener('scroll', demander, { passive: true }); addEventListener('resize', demander); placer();
  document.getElementById('intro-passer').addEventListener('click', function () { scrollTo({ top: zone.offsetHeight - 68, behavior: 'smooth' }); });
})();
// En défilant, les blocs sous l'écran apparaissent un à un. Rien n'est caché si le visiteur préfère moins de mouvement
if (window.IntersectionObserver && !matchMedia('(prefers-reduced-motion: reduce)').matches) (function () {
  var grilles = '.trois-prix,.gains,.avis,.services,.seul,.trousses,.cartes-prix,.inclus,.prix,.lignes', blocs = [];
  document.querySelectorAll('main section,main .tarifs,main .trois-prix,main .deux-prix').forEach(function (s) {
    if (s.closest('.suite,dialog')) return;
    [].forEach.call(s.children, function (b) {
      if (b.matches('dialog,.suite,[hidden]')) return;
      if (b.matches(grilles)) [].forEach.call(b.children, function (c, i) { blocs.push([c, Math.min(i, 5) * 0.09]); }); else blocs.push([b, 0]);
    });
  });
  function finir(b) { b.classList.remove('a-venir', 'venu'); b.style.removeProperty('--attend'); }
  var guet = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      guet.unobserve(e.target);
      if (e.boundingClientRect.bottom < 0) return finir(e.target); // sauté d'un coup
      e.target.classList.add('venu'); setTimeout(finir, 1500, e.target);
    });
  }, { rootMargin: '99999px 0px 0px 0px' });
  blocs.forEach(function (x) { if (x[0].getBoundingClientRect().top < innerHeight) return; x[0].style.setProperty('--attend', x[1] + 's'); x[0].classList.add('a-venir'); guet.observe(x[0]); });
})();
