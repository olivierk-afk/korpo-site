// La maison de l'accueil : elle se bâtit une seule fois, dans l'ordre d'un vrai chantier, puis s'arrête.
// Chargée par site.js seulement quand l'accueil est affiché.
import * as T from './three/three.module.min.js';

const L = 8, P = 6, H = 2.8, PENTE = 2.3, DEB = 0.55; // largeur, profondeur, murs, hauteur du toit, débord
export const ETAPES = [
  { nom: 'Fondation', de: 0, a: 0.8 },
  { nom: 'Charpente', de: 0.8, a: 3.4 },
  { nom: 'Toiture', de: 3.4, a: 5.4, metier: 'toiture' },
  { nom: 'Portes et fenêtres', de: 5.4, a: 6.6, metier: 'fenetres' },
  { nom: 'Isolation', de: 6.6, a: 7.9, metier: 'isolation' },
  { nom: 'Revêtement', de: 7.9, a: 9.9, metier: 'revetement' },
  { nom: 'Climatisation', de: 9.9, a: 10.8, metier: 'climatisation' }
];
const FIN = 12;
const doux = x => 1 - Math.pow(1 - x, 3);

export function creer(cadre, { calme, surEtape }) {
  const rendu = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap;
  cadre.append(rendu.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 1, 80);
  scene.add(new T.HemisphereLight('#ffffff', '#55524c', 1.7));
  const soleil = new T.DirectionalLight('#fff1d2', 2.7);
  soleil.position.set(9, 13, 11); soleil.castShadow = true; soleil.shadow.mapSize.set(1024, 1024);
  Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 40 }); soleil.shadow.normalBias = 0.04;
  scene.add(soleil);

  const mat = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const M = { sol: mat('#2c2c2f'), beton: mat('#a9a7a1'), bois: mat('#d9a866'), pontage: mat('#c79a5e'), bardeau: [mat('#5f5e65'), mat('#696870')],
    isolant: mat('#f2c4c6'), mur: [mat('#efece4'), mat('#e6e2d8')], cadre: mat('#2b2b2e'), porte: mat('#ffd65a', { roughness: 0.6 }), metal: mat('#c9c9cc'), noir: mat('#3a3a3e'),
    vitre: mat('#8fa3ad', { roughness: 0.25, emissive: '#ffc65a', emissiveIntensity: 0 }) };
  const cube = new T.BoxGeometry(1, 1, 1), pieces = [];
  // Chaque pièce arrive à son heure, en glissant depuis « dx, dy, dz »
  function poser(taille, pos, matiere, t, [dx, dy, dz] = [0, 1.2, 0], tourne) {
    const m = new T.Mesh(cube, matiere);
    m.scale.set(...taille); m.position.set(...pos); if (tourne) m.rotation.set(...tourne);
    m.castShadow = m.receiveShadow = true; scene.add(m);
    pieces.push({ m, t, base: m.position.clone(), de: new T.Vector3(dx, dy, dz) });
    return m;
  }

  // Sol et fondation
  const sol = new T.Mesh(new T.CylinderGeometry(7.6, 7.6, 0.12, 72), M.sol); sol.position.y = -0.06; sol.receiveShadow = true; scene.add(sol);
  poser([L + 0.3, 0.4, P + 0.3], [0, 0.2, 0], M.beton, 0.1, [0, -0.5, 0]);
  const S = 0.4;

  // Ouvertures de chaque mur : début, fin, bas, haut (le long du mur, à partir du centre)
  const MURS = [
    { cote: 'z', signe: 1, long: L, trous: [[-3.1, -1.5, 0.95, 2.3], [-0.55, 0.55, 0, 2.2, 'porte'], [1.5, 3.1, 0.95, 2.3]] },
    { cote: 'x', signe: 1, long: P, trous: [[-0.9, 0.9, 0.95, 2.3]] },
    { cote: 'z', signe: -1, long: L, trous: [] },
    { cote: 'x', signe: -1, long: P, trous: [[-0.8, 0.8, 0.95, 2.3]] }
  ];
  const surMur = (mur, u, y, recul) => mur.cote === 'z' ? [u, y, mur.signe * (P / 2 + recul)] : [mur.signe * (L / 2 + recul), y, u];
  const dim = (mur, l, h, e) => mur.cote === 'z' ? [l, h, e] : [e, h, l];
  const dehors = (mur, d) => mur.cote === 'z' ? [0, 0, mur.signe * d] : [mur.signe * d, 0, 0];
  // Morceaux d'une bande [u0, u1] à la hauteur [y0, y1], sans les ouvertures
  function morceaux(mur, u0, u1, y0, y1) {
    let libres = [[u0, u1]];
    for (const [a, b, bas, haut] of mur.trous) if (y1 > bas + 0.02 && y0 < haut - 0.02)
      libres = libres.flatMap(([c, d]) => b <= c || a >= d ? [[c, d]] : [[c, a], [b, d]].filter(([x, y]) => y - x > 0.03));
    return libres;
  }

  // Charpente : lisses, montants, sablières, puis fermes
  MURS.forEach((mur, k) => {
    const t = 0.8 + k * 0.12;
    for (const [a, b] of morceaux(mur, -mur.long / 2, mur.long / 2, 0, 0.1)) poser(dim(mur, b - a, 0.1, 0.16), surMur(mur, (a + b) / 2, S + 0.05, -0.12), M.bois, t);
    const n = Math.round(mur.long / 0.66);
    for (let i = 0; i <= n; i++) {
      const u = -mur.long / 2 + 0.05 + (mur.long - 0.1) * i / n, trou = mur.trous.find(([a, b]) => u > a - 0.04 && u < b + 0.04);
      const bouts = trou ? [[0.1, trou[2]], [trou[3], H - 0.1]].filter(([a, b]) => b - a > 0.15) : [[0.1, H - 0.1]];
      for (const [a, b] of bouts) poser(dim(mur, 0.09, b - a, 0.15), surMur(mur, u, S + (a + b) / 2, -0.12), M.bois, t + 0.15 + i * 0.045);
    }
    for (const [a, b, bas, haut] of mur.trous) for (const u of [a - 0.05, b + 0.05]) poser(dim(mur, 0.09, H - 0.2, 0.15), surMur(mur, u, S + H / 2, -0.12), M.bois, t + 0.5);
    poser(dim(mur, mur.long, 0.1, 0.16), surMur(mur, 0, S + H - 0.05, -0.12), M.bois, t + 0.8);
  });
  const haut = S + H, angle = Math.atan2(PENTE, P / 2), versant = Math.hypot(P / 2, PENTE), total = versant + DEB;
  poser([L + 0.5, 0.2, 0.08], [0, haut + PENTE - 0.06, 0], M.bois, 2.0);
  // Un point du versant, à la distance s du faîte et à l'épaisseur e au-dessus du chevron
  const surToit = (x, s, e, cote) => [x, haut + PENTE - Math.sin(angle) * s + Math.cos(angle) * e, cote * (Math.cos(angle) * s + Math.sin(angle) * e)];
  for (let i = 0; i <= 10; i++) for (const cote of [1, -1]) {
    poser([0.08, 0.16, total], surToit(-L / 2 + 0.06 + (L - 0.12) * i / 10, total / 2, 0, cote), M.bois, 2.15 + i * 0.07, [0, 1.6, 0], [cote * angle, 0, 0]);
    if (cote === 1) poser([0.08, 0.12, P], [-L / 2 + 0.06 + (L - 0.12) * i / 10, haut + 0.06, 0], M.bois, 2.05 + i * 0.07, [0, 1.6, 0]);
  }

  // Toiture : pontage, puis bardeaux du bas vers le faîte
  for (const cote of [1, -1]) {
    poser([L + 0.8, 0.05, total], surToit(0, total / 2, 0.11, cote), M.pontage, 3.45 + (cote < 0 ? 0.12 : 0), [0, 1.8, 0], [cote * angle, 0, 0]);
    const rangs = 11, r = total / rangs;
    for (let i = 0; i < rangs; i++) poser([L + 0.9, 0.05, r + 0.09], surToit(0, total - r * (i + 0.5), 0.17, cote), M.bardeau[i % 2], 3.85 + i * 0.1, [0, 0.9, 0], [cote * angle + cote * -0.06, 0, 0]);
  }
  for (const cote of [1, -1]) { // bordures du toit
    poser([L + 0.86, 0.24, 0.06], surToit(0, total + 0.02, 0, cote), M.mur[0], 4.95, [0, -0.6, 0], [cote * angle, 0, 0]);
    for (const x of [1, -1]) poser([0.06, 0.24, total + 0.04], surToit(x * (L / 2 + 0.42), total / 2, 0, cote), M.mur[0], 5.02, [x * 0.8, 0, 0], [cote * angle, 0, 0]);
  }
  poser([L + 0.92, 0.09, 0.34], [0, haut + PENTE + 0.24, 0], M.bardeau[0], 5.0, [0, 0.9, 0]);

  // Portes et fenêtres
  let q = 0;
  for (const mur of MURS) for (const [a, b, bas, ht, porte] of mur.trous) {
    const t = 5.45 + 0.17 * q++, c = (a + b) / 2, l = b - a, h = ht - bas, y = S + (bas + ht) / 2, loin = dehors(mur, 2.2);
    if (porte) {
      poser(dim(mur, l, h, 0.1), surMur(mur, c, y, -0.02), M.cadre, t, loin);
      poser(dim(mur, l - 0.18, h - 0.1, 0.1), surMur(mur, c, y - 0.04, 0.02), M.porte, t, loin);
      poser(dim(mur, 0.07, 0.07, 0.1), surMur(mur, c + 0.32, y - 0.05, 0.09), M.cadre, t, loin);
      poser(dim(mur, 1.7, 0.2, 0.8), surMur(mur, c, 0.1, 0.55), M.beton, t, [0, -0.4, 0]);
    } else {
      poser(dim(mur, l - 0.14, h - 0.14, 0.05), surMur(mur, c, y, 0), M.vitre, t, loin);
      for (const u of [a + 0.05, c, b - 0.05]) poser(dim(mur, 0.09, h, 0.16), surMur(mur, u, y, 0.02), M.cadre, t, loin);
      for (const v of [bas + 0.05, ht - 0.05]) poser(dim(mur, l, 0.09, 0.16), surMur(mur, c, S + v, 0.02), M.cadre, t, loin);
    }
  }

  // Isolation : des panneaux entre les ouvertures, puis les pignons
  const largeurPignon = y => P * (1 - y / PENTE); // à la hauteur y au-dessus des murs
  MURS.forEach((mur, k) => {
    const bords = [...new Set([-mur.long / 2, mur.long / 2, ...mur.trous.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b);
    let i = 0;
    for (let j = 0; j < bords.length - 1; j++) {
      const a = bords[j], b = bords[j + 1], trou = mur.trous.find(x => x[0] === a), n = trou ? 1 : Math.max(1, Math.round((b - a) / 1.2));
      const bandes = trou ? [[0, trou[2]], [trou[3], H]].filter(([c, d]) => d - c > 0.1) : [[0, H]];
      for (let p = 0; p < n; p++) for (const [c, d] of bandes) {
        const l = (b - a) / n;
        poser(dim(mur, l - 0.03, d - c - 0.02, 0.07), surMur(mur, a + l * (p + 0.5), S + (c + d) / 2, -0.01), M.isolant, 6.62 + k * 0.1 + i++ * 0.05, dehors(mur, 1.1));
      }
    }
    if (mur.cote === 'x') for (let p = 0; p < 6; p++) { const h = (PENTE - 0.15) / 6, y = h * (p + 0.5); poser(dim(mur, largeurPignon(y), h - 0.02, 0.07), surMur(mur, 0, haut + y, -0.01), M.isolant, 7.1 + p * 0.05, dehors(mur, 1.1)); }
  });

  // Revêtement : des planches posées du bas vers le haut
  const planches = 12, hp = H / planches;
  MURS.forEach((mur, k) => {
    for (let i = 0; i < planches; i++) for (const [a, b] of morceaux(mur, -mur.long / 2 - 0.08, mur.long / 2 + 0.08, i * hp, (i + 1) * hp))
      poser(dim(mur, b - a, hp - 0.018, 0.07), surMur(mur, (a + b) / 2, S + (i + 0.5) * hp, 0.065), M.mur[i % 2], 7.95 + k * 0.08 + i * 0.09, dehors(mur, 0.9));
    if (mur.cote === 'x') { const n = Math.floor((PENTE - 0.1) / hp); for (let i = 0; i < n; i++) { const y = (i + 0.5) * hp; poser(dim(mur, largeurPignon(y), hp - 0.018, 0.07), surMur(mur, 0, haut + y, 0.065), M.mur[i % 2], 9.05 + i * 0.07, dehors(mur, 0.9)); } }
  });

  // Climatisation : la thermopompe, à côté de la maison
  const cx = L / 2 + 0.75, cz = 1.95;
  poser([0.75, 0.12, 1.25], [cx, 0.06, cz], M.beton, 9.92, [0, 0.8, 0]);
  poser([0.5, 0.95, 1.1], [cx, 0.6, cz], M.metal, 10.02, [1.8, 0, 0]);
  const ventilateur = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.05, 28), M.noir); ventilateur.rotation.z = Math.PI / 2; ventilateur.position.set(cx + 0.27, 0.62, cz); scene.add(ventilateur);
  pieces.push({ m: ventilateur, t: 10.02, base: ventilateur.position.clone(), de: new T.Vector3(1.8, 0, 0) });
  const pales = [0, 1, 2].map(i => { const m = new T.Mesh(cube, M.metal); m.scale.set(0.03, 0.6, 0.09); m.position.set(cx + 0.31, 0.62, cz); m.rotation.x = i * Math.PI / 3; scene.add(m); pieces.push({ m, t: 10.02, base: m.position.clone(), de: new T.Vector3(1.8, 0, 0) }); return m; });

  let t = 0, montree = -1;
  function dessiner() {
    for (const p of pieces) {
      const x = Math.min(1, Math.max(0, (t - p.t) / 0.55));
      p.m.visible = x > 0;
      if (x > 0) p.m.position.copy(p.base).addScaledVector(p.de, 1 - doux(x));
    }
    M.vitre.emissiveIntensity = 1.1 * Math.min(1, Math.max(0, (t - 10.9) / 0.9));
    pales.forEach((m, i) => { m.rotation.x = i * Math.PI / 3 + t * 5; });
    const a = 0.95 - 0.42 * doux(Math.min(1, t / FIN)), r = 25; // la caméra tourne lentement autour du chantier
    camera.position.set(Math.sin(a) * r, 8.4, Math.cos(a) * r); camera.lookAt(0, 2.45, 0);
    rendu.render(scene, camera);
    const e = t >= 10.8 ? -1 : ETAPES.findIndex(s => t < s.a);
    if (e !== montree) { montree = e; surEtape(e < 0 ? null : ETAPES[e]); }
  }

  // Le temps n'avance que si la maison est à l'écran
  let visible = false, image = 0, avant = 0, arret = null, pause = 0;
  function avancer(ici) {
    image = 0;
    const dt = Math.min(0.05, (ici - avant) / 1000); avant = ici;
    if (pause > 0) { pause -= dt; if (pause <= 0) arret = null; }
    else { t = Math.min(arret ?? FIN, t + dt); dessiner(); if (arret !== null && t >= arret) pause = 2.6; }
    lancer();
  }
  function lancer() { if (!image && visible && !calme && (t < FIN || pause > 0)) { image = requestAnimationFrame(avancer); } }
  function demarrer() { if (!image) avant = performance.now(); lancer(); }
  new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) demarrer(); else { cancelAnimationFrame(image); image = 0; } }, { threshold: 0.15 }).observe(cadre);
  new ResizeObserver(() => {
    const l = cadre.clientWidth, h = cadre.clientHeight; if (!l || !h) return;
    rendu.setSize(l, h, false); camera.aspect = l / h;
    camera.fov = 2 * Math.atan(Math.tan(T.MathUtils.degToRad(13.5)) * Math.max(1, 1.28 / camera.aspect)) * 180 / Math.PI; // toute la maison reste visible dans un cadre étroit
    camera.updateProjectionMatrix(); dessiner();
  }).observe(cadre);
  if (calme) t = FIN;
  return {
    pieces: pieces.length,
    // Refait une étape, s'y arrête un moment, puis termine la maison
    montrer(metier) { const s = ETAPES.find(x => x.metier === metier); pause = 0; if (calme) { t = s.a - 0.001; dessiner(); return; } t = s.de; arret = s.a - 0.001; dessiner(); demarrer(); },
    aller(x) { t = x; dessiner(); }
  };
}
