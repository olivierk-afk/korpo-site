'use strict';
var nav = document.getElementById('nav'), menu = document.getElementById('menu');
// Le service d'où vient le visiteur ajuste les phrases et le formulaire
var sujet = 'general';
var choix = { representants: 'representant', formation: 'formation', trousse: 'trousse', crm: 'crm', rdv: 'rdv' };
function ecrire(zone, cle) {
  zone.querySelectorAll('[data-pour]').forEach(function (e) { e.hidden = e.dataset.pour !== cle; });
}
function afficher() {
  var nom = location.hash.slice(1) || 'accueil';
  if (!document.querySelector('.page#' + nom)) nom = 'accueil';
  document.querySelectorAll('.page').forEach(function (p) { p.classList.toggle('ouverte', p.id === nom); });
  nav.querySelectorAll('a:not(.bouton)').forEach(function (a) { a.classList.toggle('actif', a.hash === '#' + nom); });
  document.getElementById('appel').hidden = nom === 'contact';
  nav.classList.remove('ouvert'); menu.setAttribute('aria-expanded', 'false');
  ecrire(document.getElementById('contact'), sujet);
  ecrire(document.getElementById('appel'), choix[nom] ? nom : 'general');
  if (nom === 'contact') document.querySelector('#formulaire select').value = choix[sujet] || '';
  window.scrollTo({ top: 0, behavior: 'instant' });
}
document.addEventListener('click', function (e) {
  var a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  if (a.hash === '#contact') {
    var page = document.querySelector('.page.ouverte').id;
    sujet = a.dataset.sujet || (choix[page] ? page : 'general');
  }
  history.replaceState(null, '', a.getAttribute('href'));
  afficher();
});
menu.addEventListener('click', function () { menu.setAttribute('aria-expanded', String(nav.classList.toggle('ouvert'))); });
// La demande arrive dans le Pipeline du portail. La clé est publique : elle permet seulement d'envoyer une demande.
var DEMANDE = { url: 'https://fdxqmmudhhofvtuxntqu.supabase.co/rest/v1/rpc/korpo_demande_site', cle: 'sb_publishable_3O9kZKQw37CbTWvqM__9Rw_EneiNPpo' };
var ouvertLe = Date.now(), envoi = false;
document.getElementById('formulaire').addEventListener('submit', function (e) {
  e.preventDefault();
  if (envoi) return;
  var form = e.target, retour = document.getElementById('retour'), bouton = form.querySelector('[type="submit"]'), v = form.elements;
  envoi = bouton.disabled = true;
  retour.textContent = 'Envoi en cours…';
  fetch(DEMANDE.url, { method: 'POST', headers: { apikey: DEMANDE.cle, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: {
    nom: v.nom.value, entreprise: v.entreprise.value, interet: v.interet.value, telephone: v.telephone.value, courriel: v.courriel.value,
    consentement: v.consentement.checked, site_web: v.site_web.value, duree: Date.now() - ouvertLe } }) })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (r) {
      if (r.ok) form.reset();
      retour.textContent = r.ok ? 'Merci ! Votre demande est reçue. Nous vous rappelons bientôt.' : r.message;
    })
    .catch(function () { retour.textContent = 'La demande n’a pas pu partir. Réessayez, ou appelez-nous au 514-718-6809.'; })
    .then(function () { envoi = bouton.disabled = false; });
});
// Animations : le contenu reste visible si elles ne peuvent pas démarrer
var entete = document.querySelector('header'), progres = document.getElementById('progres');
function defilement() {
  var max = document.documentElement.scrollHeight - innerHeight;
  progres.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
  entete.classList.toggle('serre', scrollY > 30);
}
addEventListener('scroll', defilement, { passive: true });
document.addEventListener('pointermove', function (e) {
  var c = e.target.closest && e.target.closest('.carte');
  if (!c) return;
  var r = c.getBoundingClientRect();
  c.style.setProperty('--x', (e.clientX - r.left) + 'px');
  c.style.setProperty('--y', (e.clientY - r.top) + 'px');
});
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  var i;
  document.querySelectorAll('h1').forEach(function (h) {
    i = 0;
    var textes = [], marche = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), n;
    while ((n = marche.nextNode())) textes.push(n);
    textes.forEach(function (t) {
      var f = document.createDocumentFragment();
      t.textContent.split(/(\s+)/).forEach(function (m) {
        if (!m.trim()) { f.append(m); return; }
        var s = document.createElement('span');
        s.className = 'mot'; s.style.setProperty('--i', i++); s.textContent = m; f.append(s);
      });
      t.replaceWith(f);
    });
  });
  var oeil = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vu'); oeil.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.chiffre, section h2, section .sous, .carte, .vide, .ecran, .ligne, details, .fin').forEach(function (el) {
    el.classList.add('revele');
    el.style.setProperty('--d', (Array.prototype.indexOf.call(el.parentNode.children, el) % 4) * 90 + 'ms');
    oeil.observe(el);
  });
  document.documentElement.classList.add('anim');
}
afficher();
defilement();
// Démo du CRM : chaque plan ne décrit que ce qui change par rapport au précédent
(function () {
  var q = function (id) { return document.getElementById('dm-' + id); };
  var large = [1, 440, 250], fiche = [1.15, 715, 200];
  var chapitres = ['Recevoir', 'Suivre', 'Appeler', 'Relancer', 'Soumettre', 'Adapter'];
  var plans = [
    { chap: 0, duree: 2000, titre: 1, texte: '', colonne: 0, absent: 1, montant: 'À évaluer', lignes: 0, curseur: [440, 420], vue: large, titre3: 'Rendez-vous', fiche: '' },
    { chap: 0, duree: 1400, titre: 0, texte: 'Une demande arrive' },
    { chap: 0, duree: 2600, absent: 0, toast: 'Nouvelle demande : Julie Exemple', texte: 'Elle se place dans « Nouveau », avec le type de travaux', vue: [1.25, 180, 190] },
    { chap: 1, duree: 1400, toast: '', texte: 'Glissez-la d’une étape à l’autre', curseur: [96, 176], vue: [1.3, 230, 220] },
    { chap: 1, duree: 600, pris: 1, clic: 1 },
    { chap: 1, duree: 1500, colonne: 1, curseur: [262, 176] },
    { chap: 1, duree: 900, pris: 0, clic: 0 },
    { chap: 1, duree: 3400, fiche: 'fiche', texte: 'Ouvrez la fiche : résumé, travaux et historique', curseur: [640, 180], vue: fiche },
    { chap: 2, duree: 3000, fiche: 'appel', texte: 'Au téléphone, le script et les objections sont là', curseur: [600, 150] },
    { chap: 2, duree: 1400, texte: 'Notez le résultat en un clic', viser: 'pris' },
    { chap: 2, duree: 1800, clic: 1, choisi: 1, colonne: 2, toast: 'Rendez-vous pris ✓' },
    { chap: 3, duree: 3200, clic: 0, toast: '', choisi: 0, fiche: 'message', texte: 'Le message de relance est déjà rempli', curseur: [600, 230] },
    { chap: 3, duree: 1300, viser: 'copier' },
    { chap: 3, duree: 1600, clic: 1, toast: 'Message copié ✓' },
    { chap: 3, duree: 2200, clic: 0, toast: '', modale: 1, texte: 'Puis la prochaine activité, pour ne rien oublier', vue: [1.15, 440, 250] },
    { chap: 3, duree: 1200, curseur: [440, 265], choix: 1 },
    { chap: 3, duree: 1500, modale: 0, suite: '● Courriel · vendredi', vue: fiche },
    { chap: 4, duree: 1800, fiche: 'soumission', lignes: 0, suivi: 0, texte: 'Créez la soumission à partir de la fiche', curseur: [640, 140] },
    { chap: 4, duree: 800, lignes: 1 },
    { chap: 4, duree: 800, lignes: 2 },
    { chap: 4, duree: 2000, lignes: 3, texte: 'Les taxes et le total se calculent seuls' },
    { chap: 4, duree: 1200, viser: 'envoyer' },
    { chap: 4, duree: 1100, clic: 1, suivi: 1, colonne: 3, montant: '9 657,90 $', texte: 'Suivez-la : envoyée, ouverte, lue, acceptée' },
    { chap: 4, duree: 1100, clic: 0, suivi: 2 },
    { chap: 4, duree: 1100, suivi: 3 },
    { chap: 4, duree: 1800, suivi: 4, toast: 'Soumission acceptée ✓' },
    { chap: 4, duree: 3000, toast: '', fiche: '', colonne: 4, vendu: 1, suite: 'Soumission acceptée', curseur: [800, 330], texte: 'Vente conclue : la demande passe à Client', vue: [1.3, 700, 220] },
    { chap: 5, duree: 2600, texte: 'Renommez les colonnes à votre façon', titre3: 'Visite prévue', curseur: [430, 92], vue: [1.3, 440, 190] },
    { chap: 5, duree: 3000, perdu: 1, texte: 'Une vente perdue ? La raison reste notée', vue: large, curseur: [440, 250] },
    { chap: 5, duree: 1400, delai: 1, viser: 'delai' },
    { chap: 5, duree: 2800, perdu: 0, titre: 1, texte: 'Voyez-le avec vos propres clients' }
  ];
  var scene = q('scene'), cadre = scene.parentNode, onglets = q('chapitres'), bouton = q('jouer'), cam = q('cam');
  var calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var i = 0, minuterie = null, voulu = !calme, visible = false;
  function etat(n) { return plans.slice(0, n + 1).reduce(function (a, p) { var r = Object.assign(a, p); if (p.curseur) r.viser = ''; return r; }, {}); }
  function centre(el) {
    var x = el.offsetWidth / 2, y = el.offsetHeight / 2;
    while (el && el !== cam) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return [x, y];
  }
  function la(id, oui) { q(id).classList.toggle('la', !!oui); }
  function montrer(n) {
    i = n;
    var e = etat(n), z = e.vue[0];
    var tx = Math.min(0, Math.max(880 - 880 * z, 440 - e.vue[1] * z)), ty = Math.min(0, Math.max(500 - 500 * z, 250 - e.vue[2] * z));
    cam.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')';
    la('t', e.titre);
    var v = q('v');
    v.classList.add('arrive');
    v.classList.toggle('absent', !!e.absent);
    v.style.left = (20 + e.colonne * 172) + 'px';
    v.classList.toggle('pris', !!e.pris);
    la('p', e.fiche);
    q('p').querySelectorAll('[data-vue]').forEach(function (d) { d.classList.toggle('la', d.dataset.vue === (e.fiche || 'soumission')); });
    q('h').classList.toggle('la', n >= 7);
    q('pris').classList.toggle('choisi', !!e.choisi);
    la('m', e.modale);
    q('choix').classList.toggle('choisi', !!e.choix);
    la('perdu', e.perdu);
    q('delai').classList.toggle('choisi', !!e.delai);
    Array.prototype.forEach.call(q('suivi').children, function (li, k) { li.classList.toggle('ok', k < (e.suivi || 0)); });
    la('toast', e.toast);
    if (e.toast) q('toast').textContent = e.toast;
    q('badge').classList.toggle('vendu', !!e.vendu);
    q('badge').textContent = e.vendu ? '✓ Toiture' : 'Toiture';
    q('montant').textContent = e.montant;
    var montants = [4700, 3200, 500], sous = 0;
    montants.forEach(function (m, k) { var oui = k < e.lignes; q('l' + (k + 1)).classList.toggle('la', oui); if (oui) sous += m; });
    var taxes = Math.round(sous * 5) / 100 + Math.round(sous * 9.975) / 100;
    var argent = function (x) { return x.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, ' ') + ' $'; };
    q('taxes').textContent = argent(taxes);
    q('total').textContent = argent(sous + taxes);

    q('suite').textContent = e.suite || '● Appel aujourd’hui';
    q('titre3').textContent = e.titre3;
    var c = e.viser ? centre(q(e.viser)) : e.curseur;
    q('c').style.translate = c[0] + 'px ' + c[1] + 'px';
    q('c').classList.toggle('clic', !!e.clic);
    q('l').textContent = e.texte || '';
    Array.prototype.forEach.call(onglets.children, function (b, k) { b.classList.toggle('ici', k === e.chap); });
  }
  function planifier() {
    clearTimeout(minuterie);
    bouton.textContent = voulu ? 'Pause' : 'Lecture';
    if (voulu && visible) minuterie = setTimeout(function () { montrer((i + 1) % plans.length); planifier(); }, plans[i].duree);
  }
  chapitres.forEach(function (nom, k) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = nom;
    b.addEventListener('click', function () {
      var debut = plans.findIndex(function (p) { return p.chap === k; });
      // à l'arrêt, on montre le moment le plus parlant du chapitre plutôt que son début
      montrer(voulu ? debut : debut + (k === 0 ? 2 : k === 1 ? 4 : 0)); planifier();
    });
    onglets.append(b);
  });
  bouton.addEventListener('click', function () { voulu = !voulu; planifier(); });
  new ResizeObserver(function () { scene.style.transform = 'scale(' + (cadre.clientWidth / 960) + ')'; }).observe(cadre);
  new IntersectionObserver(function (es) {
    var v = es[0].isIntersecting;
    if (v === visible) return;
    visible = v; planifier();
  }, { threshold: 0.3 }).observe(cadre);
  window.demoPlan = function (n) { voulu = false; montrer(n); planifier(); };
  montrer(calme ? 2 : 0);
  planifier();
})();
