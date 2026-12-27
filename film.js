// La vidéo du CRM : dessinée par le navigateur, pilotée comme un lecteur vidéo.
// L'image ne dépend que du temps : on peut donc avancer, reculer et revoir sans décalage.
//   data-a="1.2"  apparaît à 1,2 s de la scène    data-z="3"  disparaît à 3 s
//   data-c="2.1"  le curseur vient cliquer à 2,1 s
//   data-pas="0:0 2.4:1"  étapes d'un déplacement (variable --pas)
//   data-compte="0 51150 .4 1.8"  nombre qui monte, de .4 s à 1.8 s
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const MENU = [
  ic('<path d="M5 20v-8M12 20V4M19 20v-5"/>'),
  ic('<path d="M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v6h-4z"/>'),
  ic('<path d="M6 3h8l4 4v14H6zM9 12h6M9 16h6"/>'),
  ic('<path d="M3 18h18M5 18v-3a7 7 0 0 1 14 0v3M10 9V6h4v3"/>'),
  ic('<path d="M4 6h16v15H4zM4 10h16M8 3v4M16 3v4"/>'),
  ic('<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>'),
  ic('<path d="M16 7c-.6-1.600-2-2.500-4-2.500-2.300 0-4 1.200-4 3.200 0 4.600 8.500 2 8.500 7 0 2.200-1.900 3.500-4.500 3.500-2.300 0-4-1-4.500-3M12 2v20"/>'),
  ic('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>')
];
const tete = (titre, bouton) => `<div class="f-tete"><b>${titre}</b>${bouton ? `<em>${bouton}</em>` : ''}</div>`;
const carte = (nom, travail, prix) => `<div class="f-carte"><b>${nom}</b><small>${travail}</small><strong>${prix}</strong></div>`;

// duree en secondes, menu = page allumée dans le menu, dit = sous-titres [à partir de, texte]
const SCENES = [
  { duree: 2.6, base: 3.4, plein: 1, dit: [], html: `<div class="f-titre"><small>CRM Korpo</small><b>Un client, du premier appel au dernier paiement</b></div>` },

  { duree: 5, base: 7, menu: 1, dit: [[0, 'Une demande arrive : elle se place dans « Nouveau »'], [3.2, 'Après l’appel, glissez-la à l’étape suivante']], html: `${tete('Pipeline', '+ Nouveau lead')}
    <div class="f-colonnes"><div><h6>Nouveau</h6></div><div><h6>Rendez-vous</h6>${carte('Marc Exemple', 'Isolation', '6 200 $')}</div><div><h6>Soumission</h6>${carte('Sophie Exemple', 'Revêtement', '14 500 $')}</div>
      <div class="f-carte f-julie" data-a=".7" data-pas="0:0 4.300:1" data-c="3.900"><b>Julie Exemple</b><small>Toiture · Laval</small><i data-z="4.500">Appeler aujourd’hui</i><i class="vert" data-a="4.500">Visite jeudi, 9 h</i></div></div>
    <div class="f-toast" data-a="1.100" data-z="3">Nouvelle demande : Julie Exemple</div>` },

  { duree: 5, menu: 1, dit: [[0, 'Les relances sont déjà écrites : courriels et textos']], html: `${tete('Relances')}
    <div class="f-extra"><small>Marc Exemple</small><b>Suivi de soumission</b><p><span>Courriel prêt à envoyer</span><strong>6 200 $</strong></p><ol><li data-a=".6">Jour 1 · premier contact</li><li data-a="1.500">Jour 6 · petit suivi</li><li data-a="2.400">Jour 11 · êtes-vous là ?</li></ol></div>
    <div class="f-toast" data-a="3.300">Courriel envoyé à Marc Exemple</div>` },

  { duree: 4.4, menu: 4, dit: [[0, 'Vos rendez-vous, avec l’heure de début et de fin']], html: `${tete('Rendez-vous', '+ Rendez-vous')}
    <div class="f-facture"><div class="f-papier"><b>Jeudi</b>
      <p data-a=".3"><span>Julie Exemple · toiture</span><b>9 h à 10 h</b></p><p data-a=".9"><span>Marc Exemple · isolation</span><b>13 h à 14 h</b></p><p data-a="1.500"><span>Sophie Exemple · revêtement</span><b>16 h à 17 h</b></p></div></div>
    <div class="f-toast" data-a="2.400">Texto de confirmation prêt à envoyer</div>` },

  { duree: 7, base: 7.6, menu: 2, dit: [[0, 'Montez la soumission et choisissez l’équipe'], [3.4, 'Le vrai coût de vos employés donne votre marge']], html: `${tete('Soumission nº 1001')}
    <div class="f-toast" data-a=".2" data-z="2.400">4 styles de soumission au choix</div>
    <div class="f-deux"><div class="f-papier"><b>Julie Exemple</b><small>Toiture, 18 carrés</small>
      <p data-a=".5"><span>Bardeaux et membrane</span><b>4 700 $</b></p><p data-a="1"><span>Main-d’œuvre</span><b>3 200 $</b></p><p data-a="1.500"><span>Conteneur</span><b>500 $</b></p>
      <p class="taxe" data-a="2"><span>TPS et TVQ</span><b>1 257,90 $</b></p><p class="total" data-a="2"><span>Total</span><b>9 657,90 $</b></p></div>
      <div class="f-interne"><small>Visible par vous seulement</small><div class="f-choix" data-c="2.900"><i style="background:#2f7fe0"></i>Équipe Nord <span>3 personnes</span></div>
      <p data-a="3.500"><span>3 jours, 72 h</span><b>2 520 $</b></p><p data-a="3.900"><span>Matériaux et conteneur</span><b>2 840 $</b></p>
      <div class="f-marge" data-a="4.500"><span>Votre marge</span><b><span data-compte="0 36 4.500 5.700"></span> %</b><u><s data-large="36" data-a="4.600"></s></u></div></div></div>` },

  { duree: 6.6, base: 7.4, plein: 2, dit: [[0, 'Le client signe sur place ou de son téléphone'], [3.6, 'La demande de dépôt est déjà écrite : envoyez-la par texto']], html: `<div class="f-tels"><div class="f-tel"><b>Votre soumission</b><p><span>Total</span><strong>9 657,90 $</strong></p><p><span>Dépôt de 20 %</span><strong>1 931,58 $</strong></p>
      <div class="f-signe"><svg viewBox="0 0 200 60" fill="none" stroke="#1b1b1d" stroke-width="3" stroke-linecap="round"><path pathLength="1" data-a=".8" d="M14 42c14-34 26-38 26-20 0 14-14 26-20 18 8-10 26-14 34-16-4 10-2 14 4 10s8-10 12-10-4 14 4 12 8-14 14-12-4 14 6 12c14-4 18-20 32-18-10 2-14 16-4 16s14-12 20-14c0 8 2 12 10 10 10-3 16-8 32-10"/></svg></div>
      <button type="button" tabindex="-1" data-c="2.500"><span data-z="2.700">Signer et accepter</span><span class="ok" data-a="2.700">Signée ✓</span></button></div>
      <div class="f-tel f-textos"><b>Messages</b><div class="f-bulle" data-a="3.800">Bonjour Julie, merci ! Le dépôt est de 1 931,58 $, par virement Interac. Inscrivez le nº 1001 dans le message.</div><div class="f-bulle moi" data-a="5.200">C’est envoyé !</div><div class="f-recu" data-a="6">Dépôt reçu ✓ 1 931,58 $</div></div></div>` },

  { duree: 4.8, base: 6, menu: 4, dit: [[0, 'Vente signée : placez le chantier au calendrier'], [3, 'Équipes, sous-traitants, météo et congés sur la même page']], html: `${tete('Calendrier', '+ À l’horaire')}
    <div class="f-cal"><div class="f-jours"><span></span><b>Lun<small>☀ 19°</small></b><b>Mar<small>☀ 21°</small></b><b>Mer<small>☁ 18°</small></b><b>Jeu<small>☂ 14°</small></b><b>Ven<small>☀ 17°</small></b></div>
      <div class="f-rang"><span><i style="background:#2f7fe0"></i>Équipe Nord</span></div><div class="f-rang"><span><i style="background:#ee7030"></i>Équipe Sud</span><u style="--d:0;--n:4" class="orange">Duplex Démo</u></div><div class="f-rang"><span><i style="background:#6a4fe0"></i>Électro Démo<small>Sous-traitant</small></span><u style="--d:3;--n:2" class="mauve">Panneau</u></div>
      <div class="f-pose" data-pas="0:0 2.200:1" data-c="1.500">Toiture Julie Exemple<small>3 jours, 3 personnes</small></div></div>` },

  { duree: 5, base: 6, menu: 5, dit: [[0, 'L’équipe pointe de son téléphone, même sans réseau'], [3, 'Vous voyez qui est où, et depuis quand']], html: `${tete('Carte des chantiers')}
    <div class="f-terrain"><div class="f-carte-ville"><svg viewBox="0 0 520 320" preserveAspectRatio="xMidYMid slice"><rect width="520" height="320" fill="#e4e8df"/><path d="M0 250c90-40 150 20 250-10s170-60 270-30v110H0z" fill="#bcd6e6"/><path d="M-10 70l540 60M120-10l-30 340M330-10l40 340M-10 190l540-40" stroke="#fff" stroke-width="13"/><path d="M220-10l10 340M-10 20l540 30" stroke="#fff" stroke-width="6"/></svg>
      <span class="f-rep" style="left:24%;top:36%;--c:#ee7030">Équipe Sud</span><span class="f-rep" data-a="2.300" style="left:62%;top:26%;--c:#2f7fe0">Équipe Nord</span>
      <div class="f-info" data-a="3.200"><b>Toiture Julie Exemple</b><small>3 personnes, jour 1 sur 3</small><strong>Depuis <span data-compte="0 134 3.300 5.300" data-format="heures"></span></strong></div></div>
      <div class="f-tel petit"><b>Bonjour Samuel</b><small>Toiture, Laval</small><button type="button" tabindex="-1" data-c="1.700"><span data-z="1.900">Commencer</span><span class="ok" data-a="1.900">Au travail ✓</span></button></div></div>` },

  { duree: 3.8, base: 5, menu: 3, dit: [[0, 'Un imprévu ? Le client approuve l’extra avant les travaux']], html: `${tete('Toiture Julie Exemple')}
    <div class="f-extra"><small>Extra nº 1</small><b>Contreplaqué à remplacer</b><p><span>3 feuilles, pose comprise</span><strong>285 $</strong></p><ol><li data-a=".9">Envoyé au client</li><li data-a="1.900">Ouvert</li><li data-a="2.900">Approuvé et signé</li></ol></div>
    <div class="f-toast" data-a="3.100">Extra accepté : ajouté à la facture</div>` },

  { duree: 4.8, base: 6, menu: 7, dit: [[0, 'Les heures réelles mettent votre profit à jour'], [3.2, 'Vous savez quels chantiers rapportent']], html: `${tete('Rentabilité')}
    <div class="f-renta"><div class="f-profit"><small>Marge du chantier</small><b><span data-compte="0 3275 1.800 3.200" data-format="argent"></span></b><span>38 % du revenu, 36 % prévus</span></div>
      <div class="f-barres"><p><span>Revenu</span><u><s data-large="100" data-a=".3"></s></u><b>8 685 $</b></p><p><span>Main-d’œuvre, 70 h</span><u><s class="gris" data-large="28" data-a=".7"></s></u><b>2 450 $</b></p><p><span>Matériaux</span><u><s class="gris" data-large="30" data-a="1.100"></s></u><b>2 570 $</b></p><p><span>Conteneur</span><u><s class="gris" data-large="4.500" data-a="1.500"></s></u><b>390 $</b></p><p><span>Marge</span><u><s class="vert" data-large="38" data-a="1.900"></s></u><b>3 275 $</b></p></div></div>` },

  { duree: 5.4, base: 6.6, menu: 6, dit: [[0, 'Chantier fini : la facture se prépare toute seule'], [3, 'Extra ajouté, dépôt déjà déduit']], html: `${tete('Facture nº 3001')}
    <div class="f-facture"><div class="f-papier"><b>Julie Exemple</b>
      <p data-a=".4"><span>Travaux</span><b>8 400,00 $</b></p><p data-a=".8"><span>Extra : contreplaqué</span><b>285,00 $</b></p><p class="taxe" data-a="1.200"><span>TPS et TVQ</span><b>1 300,58 $</b></p><p class="moins" data-a="1.900"><span>Dépôt reçu</span><b>− 1 931,58 $</b></p><p class="total" data-a="2.500"><span>Reste à payer</span><b>8 054,00 $</b></p></div>
      <button type="button" class="f-envoi" tabindex="-1" data-c="3.900"><span data-z="4.100">Envoyer au client</span><span class="ok" data-a="4.100">Envoyée ✓</span></button><div class="f-tampon" data-a="5.100">Payée</div></div>` },

  { duree: 5.6, base: 4.6, menu: 0, dit: [[0, 'Et toute votre entreprise, d’un coup d’œil']], html: `${tete('Tableau de bord')}
    <div class="f-toast" data-a="2.800">Alerte : soumission signée par Julie Exemple</div>
    <div class="f-bord"><div class="f-cases"><p data-a=".2"><small>Clients à suivre</small><b>6</b></p><p data-a=".4"><small>En soumission</small><b>55 k$</b></p><p data-a=".6"><small>Chantiers en cours</small><b>3</b></p><p data-a=".8"><small>À recevoir</small><b>73 k$</b></p></div>
      <div class="f-objectif"><small>Ventes du mois</small><b><span data-compte="0 51150 .600 2.400" data-format="argent"></span></b><u><s data-large="68" data-a=".700"></s></u><span>68 % de votre objectif de 75 000 $</span></div></div>` }
];
const DUREE = Math.round(SCENES.reduce((s, x) => s + x.duree, 0));
const FORMATS = {
  entier: n => String(Math.round(n)),
  argent: n => Math.round(n).toLocaleString('fr-CA') + ' $',
  heures: n => Math.floor(n / 60) + ' h ' + String(Math.round(n) % 60).padStart(2, '0')
};

export function creer(racine) {
  const q = s => racine.querySelector(s);
  const image = q('.film-image'), jouer = q('.film-jouer'), piste = q('.film-piste'), temps = q('.film-temps'), plein = q('.film-plein'), grand = q('.film-grand'), fin = q('.film-fin');
  const plateau = document.createElement('div');
  plateau.className = 'f-plateau'; plateau.setAttribute('aria-hidden', 'true');
  plateau.innerHTML = `<div class="f-app"><div class="f-menu">${MENU.map(x => `<i>${x}</i>`).join('')}</div>${SCENES.map(s => `<div class="f-s${s.plein ? ' f-plein' + s.plein : ''}">${s.html}</div>`).join('')}
    <svg class="f-curseur" viewBox="0 0 20 20"><path d="M3 2l13 7-6 1.500-3 6z" fill="#fff" stroke="#111" stroke-width="1.300"/></svg></div><p class="f-dit"></p>`;
  image.prepend(plateau);
  const app = plateau.firstChild, menu = app.firstChild, curseur = app.lastChild, dit = plateau.lastChild;
  let debut = 0;
  const scenes = SCENES.map((s, i) => {
    const el = app.children[i + 1], de = debut; debut += s.duree;
    const tous = sel => [...el.querySelectorAll(sel)];
    return { ...s, el, de, a: de + s.duree,
      bouge: tous('[data-a],[data-z]').map(e => [e, e.dataset.a ? +e.dataset.a : -1, e.dataset.z ? +e.dataset.z : Infinity]),
      pas: tous('[data-pas]').map(e => [e, e.dataset.pas.split(' ').map(p => p.split(':').map(Number))]),
      clics: tous('[data-c]').map(e => [+e.dataset.c, e]).sort((x, y) => x[0] - y[0]),
      comptes: tous('[data-compte]').map(e => [e, ...e.dataset.compte.split(' ').map(Number), FORMATS[e.dataset.format || 'entier']]) };
  });
  app.querySelectorAll('[data-large]').forEach(e => e.style.setProperty('--large', e.dataset.large + '%'));
  let t = 0, joue = false, boucle = 0, avant = 0, commence = false, repos = 0;

  const min = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function centre(e) {
    const a = e.getBoundingClientRect(), b = app.getBoundingClientRect(), z = b.width / app.offsetWidth || 1;
    return [(a.left - b.left + a.width * .62) / z, (a.top - b.top + a.height * .6) / z];
  }
  function dessiner() {
    const ici = scenes.find(s => t < s.a) || scenes[scenes.length - 1], l = (t - ici.de) * ((ici.base || ici.duree) / ici.duree);
    scenes.forEach(s => s.el.classList.toggle('la', s === ici));
    ici.bouge.forEach(([e, a, z]) => e.classList.toggle('la', l >= a && l < z));
    ici.pas.forEach(([e, p]) => e.style.setProperty('--pas', p.filter(x => l >= x[0]).pop()[1]));
    ici.comptes.forEach(([e, de, a, t0, t1, f]) => { const k = Math.min(1, Math.max(0, (l - t0) / (t1 - t0))); e.textContent = f(de + (a - de) * (1 - (1 - k) ** 3)); });
    app.classList.toggle('sans-menu', !!ici.plein);
    [...menu.children].forEach((e, i) => e.classList.toggle('la', i === ici.menu));
    const vise = ici.clics.filter(([c]) => l >= c - 1).pop();
    curseur.classList.toggle('la', !!vise && l < vise[0] + 1.1);
    if (vise) { const [x, y] = centre(vise[1]); curseur.style.translate = x + 'px ' + y + 'px'; curseur.classList.toggle('clic', Math.abs(l - vise[0]) < .16); }
    const phrase = (ici.dit.filter(d => l >= d[0]).pop() || [0, ''])[1];
    if (dit.textContent !== phrase) dit.textContent = phrase;
    piste.value = t; piste.style.setProperty('--fait', t / DUREE * 100 + '%');
    piste.setAttribute('aria-valuetext', min(t) + ' sur ' + min(DUREE));
    temps.textContent = min(t) + ' / ' + min(DUREE);
    fin.hidden = t < DUREE;
  }
  function etat() {
    racine.classList.toggle('joue', joue);
    jouer.setAttribute('aria-label', joue ? 'Pause' : t >= DUREE ? 'Revoir la vidéo' : 'Lire la vidéo');
    grand.hidden = joue || t >= DUREE;
    racine.classList.toggle('commence', commence);
  }
  function image1(ms) {
    if (!joue) return;
    t = Math.min(DUREE, t + Math.max(0, ms - avant) / 1000); avant = ms;
    dessiner();
    if (t >= DUREE) return arreter();
    boucle = requestAnimationFrame(image1);
  }
  function lire() {
    if (joue) return;
    if (t >= DUREE) aller(0);
    commence = joue = true; etat(); mesurer(); avant = performance.now(); boucle = requestAnimationFrame(image1);
  }
  function arreter() { joue = false; cancelAnimationFrame(boucle); etat(); }
  // Avancer ou reculer : l'image saute, sans rejouer les mouvements
  function aller(x) {
    t = Math.min(DUREE, Math.max(0, x)); commence = true;
    etat(); plateau.classList.add('saute'); dessiner(); void plateau.offsetWidth;
    clearTimeout(repos); repos = setTimeout(() => plateau.classList.remove('saute'), 60);
  }
  function mesurer() {
    const L = image.clientWidth, H = image.clientHeight; if (!L) return;
    const haut = L < 600 && H >= L * .9;
    plateau.classList.toggle('etroit', haut);
    const w = haut ? 400 : 960, h = haut ? 520 : 570, z = Math.min(L / w, H / h);
    plateau.style.transform = `translate(${(L - w * z) / 2}px,${(H - h * z) / 2}px) scale(${z})`;
    dessiner();
  }
  piste.max = DUREE;
  const bascule = () => joue ? arreter() : lire();
  [jouer, grand].forEach(b => b.addEventListener('click', bascule));
  q('.film-revoir').addEventListener('click', lire);
  plateau.addEventListener('click', bascule);
  piste.addEventListener('input', () => aller(+piste.value));
  racine.addEventListener('keydown', e => {
    if (e.target === piste || e.target.closest('a,button') && e.key === ' ') return;
    if (e.key === ' ') { e.preventDefault(); bascule(); }
    if (e.key === 'ArrowRight') aller(t + 5);
    if (e.key === 'ArrowLeft') aller(t - 5);
  });
  // L'iPhone ne permet pas le plein écran hors d'une vraie vidéo : le bouton n'y apparaît pas
  if (document.fullscreenEnabled) plein.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : racine.requestFullscreen().catch(() => {}));
  else plein.hidden = true;
  new ResizeObserver(mesurer).observe(image);
  let vu = false;
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (vu && !v) arreter(); vu = v; }, { threshold: .15 }).observe(image);
  document.addEventListener('visibilitychange', () => { if (document.hidden) arreter(); });
  dessiner(); etat(); commence = false; racine.classList.remove('commence');
  return { lire, arreter, aller, duree: DUREE, get temps() { return t; }, get joue() { return joue; } };
}
