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
  { nom: 'Maçonnerie', de: 7.9, a: 9.3, metier: 'maconnerie' },
  { nom: 'Revêtement', de: 9.3, a: 11.1, metier: 'revetement' },
  { nom: 'Peinture', de: 11.1, a: 13.1, metier: 'peinture' },
  { nom: 'Climatisation', de: 13.1, a: 13.9, metier: 'climatisation' },
  { nom: 'Époxy', de: 13.9, a: 15.3, metier: 'epoxy' },
  { nom: 'Clôture', de: 15.3, a: 16.7, metier: 'cloture' }
];
const FIN = 17.8, borner = x => Math.min(1, Math.max(0, x));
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
    isolant: mat('#f2c4c6'), mur: [mat('#efece4'), mat('#e6e2d8')], bordure: mat('#efece4'), mortier: mat('#b8b0a4'), gypse: mat('#e9e6df'), cadre: mat('#2b2b2e'), porte: mat('#ffd65a', { roughness: 0.6 }), metal: mat('#c9c9cc'), noir: mat('#3a3a3e'),
    vitre: mat('#8fa3ad', { roughness: 0.25, emissive: '#ffc65a', emissiveIntensity: 0 }) };
  // Peinture au pistolet : la couleur avance le long de la façade, puis du mur de côté
  const front = { value: -1 };
  ['#54798a', '#4e7181'].forEach((c, i) => { M.mur[i].onBeforeCompile = s => {
    s.uniforms.front = front; s.uniforms.neuve = { value: new T.Color(c) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLieu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLieu = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLieu; uniform float front; uniform vec3 neuve;')
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat chemin = vLieu.x + ${(L / 2 + P / 2).toFixed(1)} - vLieu.z + 0.22 * sin(vLieu.y * 5.0) + 0.1 * sin(vLieu.y * 13.0);\ndiffuseColor.rgb = mix(neuve, diffuseColor.rgb, smoothstep(front - 0.5, front, chemin));`);
  }; });
  const cube = new T.BoxGeometry(1, 1, 1), pieces = [], lots = [];
  // Beaucoup de petites pièces semblables (briques, planches de clôture), dessinées d'un seul coup
  function lot(matiere, morceaux) {
    const m = new T.InstancedMesh(cube, matiere, morceaux.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    morceaux.forEach((p, i) => { p.q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.angle || 0); p.e = new T.Vector3(...p.taille); m.setColorAt(i, new T.Color(p.couleur)); });
    scene.add(m); lots.push({ m, morceaux, de: Math.min(...morceaux.map(p => p.t)), a: Math.max(...morceaux.map(p => p.t)) + 0.45, vu: null });
  }
  const mx = new T.Matrix4(), lieu = new T.Vector3(), rien = new T.Vector3(0, 0, 0);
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
  // Entrée de garage : un palier et sa pente
  const GX = -2.35, GL = 2.8, GZ = P / 2 + 0.15;
  poser([GL, 0.4, 1.2], [GX, 0.2, GZ + 0.6], M.beton, 0.25, [0, -0.5, 0]);
  const coin = new T.Shape([new T.Vector2(0, 0), new T.Vector2(1.6, 0), new T.Vector2(0, 0.4)]);
  const pente = new T.Mesh(new T.ExtrudeGeometry(coin, { depth: GL, bevelEnabled: false }), M.beton); pente.rotation.y = -Math.PI / 2; pente.position.set(GX + GL / 2, 0, GZ + 1.2);
  pente.castShadow = pente.receiveShadow = true; scene.add(pente); pieces.push({ m: pente, t: 0.25, base: pente.position.clone(), de: new T.Vector3(0, -0.5, 0) });

  // Ouvertures de chaque mur : début, fin, bas, haut (le long du mur, à partir du centre)
  const MURS = [
    { cote: 'z', signe: 1, long: L, brique: true, trous: [[-3.5, -1.2, 0, 2.25, 'garage'], [-0.55, 0.55, 0, 2.2, 'porte'], [1.5, 3.1, 0.95, 2.3]] },
    { cote: 'x', signe: 1, long: P, brique: true, trous: [[-0.9, 0.9, 0.95, 2.3]] },
    { cote: 'z', signe: -1, long: L, trous: [] },
    { cote: 'x', signe: -1, long: P, brique: true, trous: [[-0.8, 0.8, 0.95, 2.3]] }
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
    poser([L + 0.86, 0.24, 0.06], surToit(0, total + 0.02, 0, cote), M.bordure, 4.95, [0, -0.6, 0], [cote * angle, 0, 0]);
    for (const x of [1, -1]) poser([0.06, 0.24, total + 0.04], surToit(x * (L / 2 + 0.42), total / 2, 0, cote), M.bordure, 5.02, [x * 0.8, 0, 0], [cote * angle, 0, 0]);
  }
  poser([L + 0.92, 0.09, 0.34], [0, haut + PENTE + 0.24, 0], M.bardeau[0], 5.0, [0, 0.9, 0]);

  // Portes et fenêtres
  let q = 0;
  for (const mur of MURS) for (const [a, b, bas, ht, porte] of mur.trous) {
    const t = 5.45 + 0.17 * q++, c = (a + b) / 2, l = b - a, h = ht - bas, y = S + (bas + ht) / 2, loin = dehors(mur, 2.2);
    if (porte === 'garage') { // cadre, puis la porte ouverte, roulée au plafond
      for (const u of [a + 0.06, b - 0.06]) poser(dim(mur, 0.12, h, 0.2), surMur(mur, u, y, 0.02), M.bordure, t, loin);
      poser(dim(mur, l, 0.12, 0.2), surMur(mur, c, S + ht - 0.06, 0.02), M.bordure, t, loin);
      poser([l - 0.24, 0.2, 0.06], [c, S + ht - 0.22, P / 2 - 0.08], M.metal, t, loin);
      poser([l - 0.24, 0.06, 2], [c, S + ht - 0.13, P / 2 - 1.15], M.metal, t, loin);
    } else if (porte) {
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

  // Intérieur du garage, fermé en même temps que l'isolation
  const FOND = -1.5, gm = (P / 2 - 0.2 + FOND) / 2, gp = P / 2 - 0.2 - FOND;
  for (const x of [-L / 2 + 0.24, -0.92]) poser([0.05, 2.5, gp], [x, S + 1.25, gm], M.gypse, 7.2, [0, 1.2, 0]);
  poser([2.84, 2.5, 0.05], [GX, S + 1.25, FOND], M.gypse, 7.25, [0, 1.2, 0]);
  poser([2.84, 0.05, gp], [GX, S + 2.5, gm], M.gypse, 7.3, [0, 1.2, 0]);

  // Maçonnerie : le bas des murs, son couronnement, puis la cheminée
  const BAS = H / 12 * 4, rangsB = 8, hb = BAS / rangsB, lb = 0.44, TEINTES = ['#a4553f', '#96493a', '#b0624a', '#8b4335'], briques = [];
  let g = 7; const hasard = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const brique = (taille, pos, t, de) => briques.push({ taille, pos, t, de, couleur: TEINTES[Math.floor(hasard() * 4)] });
  MURS.filter(m => m.brique).forEach((mur, k) => {
    const bout = mur.long / 2 + (mur.cote === 'z' ? 0.12 : 0.03);
    for (const [a, b] of morceaux(mur, -bout + 0.05, bout - 0.05, 0, BAS)) poser(dim(mur, b - a, BAS, 0.05), surMur(mur, (a + b) / 2, S + BAS / 2, 0.035), M.mortier, 7.92 + k * 0.05, [0, 0, 0]);
    for (const [a, b] of morceaux(mur, -bout, bout, BAS, BAS + 0.07)) poser(dim(mur, b - a, 0.07, 0.17), surMur(mur, (a + b) / 2, S + BAS + 0.02, 0.09), M.beton, 8.55 + k * 0.05, [0, 0.6, 0]);
    for (let i = 0; i < rangsB; i++) for (const [a, b] of morceaux(mur, -bout, bout, i * hb, (i + 1) * hb))
      for (let u = a - (i % 2 ? lb / 2 : 0); u < b - 0.04; u += lb) { const d = Math.max(a, u), f = Math.min(b, u + lb); if (f - d > 0.05)
        brique(dim(mur, f - d - 0.022, hb - 0.02, 0.08), surMur(mur, (d + f) / 2, S + (i + 0.5) * hb, 0.075), 7.95 + i * 0.08 + (u + bout) / (2 * bout) * 0.22, dehors(mur, 0.9)); }
  });
  const chx = L / 2 + 0.42, chz = -1.9, chl = 0.62, chp = 0.95, chh = haut + PENTE + 0.55, rc = Math.round(chh / hb), hc = chh / rc;
  for (let i = 0; i < 10; i++) poser([chl - 0.05, chh / 10, chp - 0.05], [chx, chh * (i + 0.5) / 10, chz], M.mortier, 7.95 + i * 0.085, [0, 0.2, 0]);
  for (let i = 0; i < rc; i++) {
    const y = (i + 0.5) * hc, t = 7.92 + i / rc * 0.85, d = i % 2 ? 0.12 : -0.12;
    for (const cote of [1, -1]) {
      for (const [a, b] of [[-chp / 2, d], [d, chp / 2]]) brique([0.07, hc - 0.02, b - a - 0.022], [chx + cote * (chl / 2 - 0.01), y, chz + (a + b) / 2], t, [cote * 0.8, 0, 0]);
      for (const [a, b] of [[-chl / 2, d * 0.7], [d * 0.7, chl / 2]]) brique([b - a - 0.022, hc - 0.02, 0.07], [chx + (a + b) / 2, y, chz + cote * (chp / 2 - 0.01)], t, [0, 0, cote * 0.8]);
    }
  }
  poser([chl + 0.2, 0.12, chp + 0.2], [chx, chh + 0.06, chz], M.beton, 8.65, [0, 0.8, 0]);
  poser([0.26, 0.3, 0.26], [chx, chh + 0.25, chz], M.noir, 8.65, [0, 0.8, 0]);
  lot(mat('#ffffff'), briques);

  // Revêtement : des planches posées du bas vers le haut
  const planches = 12, hp = H / planches;
  MURS.forEach((mur, k) => {
    for (let i = mur.brique ? 4 : 0; i < planches; i++) for (const [a, b] of morceaux(mur, -mur.long / 2 - 0.08, mur.long / 2 + 0.08, i * hp, (i + 1) * hp))
      poser(dim(mur, b - a, hp - 0.018, 0.07), surMur(mur, (a + b) / 2, S + (i + 0.5) * hp, 0.065), M.mur[i % 2], 9.35 + k * 0.08 + Math.max(0, i - 4) * 0.08, dehors(mur, 0.9));
    if (mur.cote === 'x') { const n = Math.floor((PENTE - 0.1) / hp); for (let i = 0; i < n; i++) { const y = (i + 0.5) * hp; poser(dim(mur, largeurPignon(y), hp - 0.018, 0.07), surMur(mur, 0, haut + y, 0.065), M.mur[i % 2], 10.0 + i * 0.05, dehors(mur, 0.9)); } }
  });

  // Climatisation : la thermopompe, à côté de la maison
  const cx = L / 2 + 0.75, cz = 1.95;
  poser([0.75, 0.12, 1.25], [cx, 0.06, cz], M.beton, 13.12, [0, 0.8, 0]);
  poser([0.5, 0.95, 1.1], [cx, 0.6, cz], M.metal, 13.2, [1.8, 0, 0]);
  const ventilateur = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.05, 28), M.noir); ventilateur.rotation.z = Math.PI / 2; ventilateur.position.set(cx + 0.27, 0.62, cz); scene.add(ventilateur);
  pieces.push({ m: ventilateur, t: 13.2, base: ventilateur.position.clone(), de: new T.Vector3(1.8, 0, 0) });
  const pales = [0, 1, 2].map(i => { const m = new T.Mesh(cube, M.metal); m.scale.set(0.03, 0.6, 0.09); m.position.set(cx + 0.31, 0.62, cz); m.rotation.x = i * Math.PI / 3; scene.add(m); pieces.push({ m, t: 13.2, base: m.position.clone(), de: new T.Vector3(1.8, 0, 0) }); return m; });

  // Peinture : le pistolet et son nuage suivent la limite de la nouvelle couleur
  const pistolet = new T.Group(), LONG = L + P, gouttes = new Float32Array(420 * 3);
  const brume = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(gouttes, 3)), new T.PointsMaterial({ color: '#9fd0e4', size: 0.075, transparent: true, opacity: 0.75, depthWrite: false })); brume.frustumCulled = false;
  const bout3 = (geo, matiere, x, y, z) => { const m = new T.Mesh(geo, matiere); m.position.set(x, y, z); return m; };
  const bloc = (l, h, p, matiere, x, y, z) => { const m = bout3(cube, matiere, x, y, z); m.scale.set(l, h, p); return m; };
  pistolet.add(bloc(0.14, 0.18, 0.6, M.metal, 0, 0, 0), bloc(0.12, 0.42, 0.15, M.noir, 0, -0.26, -0.2), bout3(new T.CylinderGeometry(0.17, 0.13, 0.32, 20), M.porte, 0, 0.26, 0), brume);
  scene.add(pistolet);
  function peindre() {
    const x = borner((t - 11.2) / 1.75), s = x * (LONG + 0.6), y = S + 2 + Math.sin(t * 8) * 0.75;
    front.value = x >= 1 ? 99 : s - 0.1;
    pistolet.visible = x > 0 && x < 1; if (!pistolet.visible) return;
    const c = borner((s - L + 0.7) / 1.4), n = c * Math.PI / 2, mur = s < L ? [s - L / 2, P / 2] : [L / 2, P / 2 - (s - L)]; // au coin, le pistolet tourne d'un mur à l'autre
    pistolet.position.set(mur[0] + Math.sin(n) * 1.55, y, mur[1] + Math.cos(n) * 1.55); pistolet.lookAt(mur[0], y, mur[1]);
    for (let i = 0; i < gouttes.length; i += 3) { // un jet en cône, de plus en plus large vers le mur
      const d = Math.sqrt(Math.random()), a = Math.random() * 6.283, l = d * 0.62 * Math.sqrt(Math.random());
      gouttes[i] = Math.cos(a) * l; gouttes[i + 1] = Math.sin(a) * l; gouttes[i + 2] = 0.32 + d * 1.1;
    }
    brume.geometry.attributes.position.needsUpdate = true;
  }

  // Époxy : le plancher du garage et le palier se couvrent du fond vers l'entrée
  const toile = document.createElement('canvas'); toile.width = toile.height = 256;
  const d2 = toile.getContext('2d'); d2.fillStyle = '#66737c'; d2.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { d2.fillStyle = ['#e8e6e0', '#2f363b', '#9fb0b9', '#ffd65a'][i % 9 === 0 ? 3 : i % 3]; d2.fillRect(hasard() * 256, hasard() * 256, 2 + hasard() * 4, 2 + hasard() * 4); }
  const flocons = new T.CanvasTexture(toile); flocons.colorSpace = T.SRGBColorSpace; flocons.wrapS = flocons.wrapT = T.RepeatWrapping; flocons.anisotropy = 8;
  const epoxy = new T.Mesh(cube, new T.MeshStandardMaterial({ map: flocons, roughness: 0.18, metalness: 0.05 })), EL = GZ + 1.2 - FOND - 0.05; epoxy.receiveShadow = true; scene.add(epoxy);
  const rouleau = new T.Group(), manche = bloc(0.05, 0.05, 1.7, M.bois, 0, 0.62, 0.72), tube = bout3(new T.CylinderGeometry(0.11, 0.11, 0.8, 18), M.porte, 0, 0.12, 0); tube.rotation.z = Math.PI / 2; manche.rotation.x = -0.65; rouleau.add(tube, manche); scene.add(rouleau);
  const lampe = new T.PointLight('#fff0d2', 0, 7, 1.4); lampe.position.set(GX, S + 2.1, 0.9); scene.add(lampe);
  function couler() {
    const x = borner((t - 14) / 1.15), l = EL * x;
    epoxy.visible = x > 0; rouleau.visible = x > 0 && x < 1; lampe.intensity = 14 * borner((t - 13.7) / 0.5);
    if (!x) return;
    epoxy.scale.set(GL - 0.12, 0.035, l); epoxy.position.set(GX, S + 0.018, FOND + 0.03 + l / 2);
    flocons.repeat.set(GL / 1.5, l / 1.5); flocons.offset.y = -l / 1.5;
    rouleau.position.set(GX + Math.sin(t * 9) * 0.8, S, FOND + l);
  }

  // Clôture : poteaux, traverses, puis planches
  const cloture = [], CEDRE = ['#bd8750', '#b27c46', '#c6925c'], COINS = [[-4.12, 1.2], [-7.1, 1.2], [-6, -4.2], [6, -4.2], [7.1, -1.05], [4.12, -1.05]];
  COINS.slice(1).forEach(([x2, z2], k) => {
    const [x1, z1] = COINS[k], l = Math.hypot(x2 - x1, z2 - z1), angle = -Math.atan2(z2 - z1, x2 - x1), n = Math.round(l / 0.24), debut = 15.35 + [0, 0.12, 0.24, 0.12, 0][k];
    const sur = f => [x1 + (x2 - x1) * f, z1 + (z2 - z1) * f], de = [0, 1.4, 0];
    for (const y of [0.35, 1.15]) { const [x, z] = sur(0.5); cloture.push({ taille: [l, 0.08, 0.06], pos: [x, y, z], angle, t: debut + 0.1, de, couleur: CEDRE[1] }); }
    const np = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i <= np; i++) { const [x, z] = sur(i / np); cloture.push({ taille: [0.13, 1.6, 0.13], pos: [x, 0.8, z], angle, t: debut + i / np * 0.2, de, couleur: '#8f6236' }); }
    for (let i = 0; i < n; i++) { const [x, z] = sur((i + 0.5) / n); cloture.push({ taille: [l / n - 0.035, 1.38, 0.05], pos: [x + Math.sin(angle) * 0.06, 0.76, z + Math.cos(angle) * 0.06], angle, t: debut + 0.2 + i / n * 0.45, de, couleur: CEDRE[Math.floor(hasard() * 3)] }); }
  });
  lot(mat('#ffffff'), cloture);

  let t = 0, montree = -1;
  function dessiner() {
    for (const p of pieces) {
      const x = Math.min(1, Math.max(0, (t - p.t) / 0.55));
      p.m.visible = x > 0;
      if (x > 0) p.m.position.copy(p.base).addScaledVector(p.de, 1 - doux(x));
    }
    for (const o of lots) {
      const { m, morceaux } = o, vu = Math.min(o.a, Math.max(o.de, t)); // rien à refaire avant et après son étape
      m.visible = t > o.de; if (vu === o.vu) continue; o.vu = vu;
      morceaux.forEach((p, i) => { const x = borner((t - p.t) / 0.45), k = 1 - doux(x); lieu.set(p.pos[0] + p.de[0] * k, p.pos[1] + p.de[1] * k, p.pos[2] + p.de[2] * k); m.setMatrixAt(i, mx.compose(lieu, p.q, x > 0 ? p.e : rien)); });
      m.instanceMatrix.needsUpdate = true;
    }
    peindre(); couler();
    M.vitre.emissiveIntensity = 1.1 * borner((t - 16.7) / 0.9);
    pales.forEach((m, i) => { m.rotation.x = i * Math.PI / 3 + t * 5; });
    const a = 0.95 - 0.42 * doux(Math.min(1, t / FIN)), r = 25; // la caméra tourne lentement autour du chantier
    camera.position.set(Math.sin(a) * r, 8.4, Math.cos(a) * r); camera.lookAt(0, 2.45, 0);
    rendu.render(scene, camera);
    const e = t >= 16.7 ? -1 : ETAPES.findIndex(s => t < s.a);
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
