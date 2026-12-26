// La maison de l'accueil : une vente chez le client, puis la maison se bâtit une seule fois, un métier à la fois, et s'arrête.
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
const FIN = 17.8, INTRO = 7.4, borner = x => Math.min(1, Math.max(0, x));
const doux = x => 1 - Math.pow(1 - x, 3);
const adouci = x => x * x * (3 - 2 * x);
// Durée de chaque étape à l'écran : le temps d'approcher la caméra, puis celui du travail
let DUREE = INTRO;
for (const s of ETAPES) { s.u = DUREE; DUREE += s.metier ? 0.8 + (s.a - s.de) * 1.15 : s.a - s.de; s.v = DUREE; }
DUREE += 2.6;
function chantier(u) {
  if (u <= INTRO) return Math.min(0, u - INTRO);
  for (const s of ETAPES) if (u < s.v) { const x = u - s.u, l = s.a - s.de; if (!s.metier) return s.de + x; return x < 0.8 ? s.de + x / 0.8 * 0.12 * l : s.de + 0.12 * l + (x - 0.8) / (s.v - s.u - 0.8) * 0.88 * l; }
  const f = ETAPES[ETAPES.length - 1]; return Math.min(FIN, f.a + (u - f.v) / 2.4 * (FIN - f.a));
}

export function creer(cadre, { calme, surEtape }) {
  const rendu = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap;
  cadre.append(rendu.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 1, 80);
  scene.add(new T.HemisphereLight('#ffffff', '#55524c', 1.7));
  const soleil = new T.DirectionalLight('#fff1d2', 2.7);
  soleil.position.set(9, 13, 11); soleil.castShadow = true; soleil.shadow.mapSize.setScalar(cadre.clientWidth > 700 ? 2048 : 1024);
  Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 40 }); soleil.shadow.normalBias = 0.04; soleil.shadow.radius = 3;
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

  // Avant le chantier : le représentant visite le client dans sa vieille maison, puis ressort avec une vente
  rendu.localClippingEnabled = true;
  const ras = [new T.Plane(new T.Vector3(0, 1, 0), 0)], vieux = c => mat(c, { clippingPlanes: ras });
  const V = { mur: vieux('#b5ab9b'), toit: vieux('#6b5648'), tache: vieux('#57463b'), cadre: vieux('#ded8cb'), porte: vieux('#7d3b32'), dalle: vieux('#8f8d88'), fond: vieux('#d8c3a0'), vitre: vieux('#59656c') };
  V.vitre.emissive.set('#ffc65a'); V.fond.emissive.set('#ffb84a');
  const ancienne = new T.Group(), AV = 2.2, solide = m => { m.traverse(o => { o.castShadow = o.receiveShadow = true; }); return m; };
  ancienne.add(bloc(6, 0.15, 4.4, V.dalle, 0, 0.075, 0), bloc(1.7, 0.1, 0.8, V.dalle, 0, 0.05, 2.6),
    bloc(2.5, 2.4, 0.14, V.mur, -1.75, 1.35, AV - 0.07), bloc(2.5, 2.4, 0.14, V.mur, 1.75, 1.35, AV - 0.07), bloc(1, 0.35, 0.14, V.mur, 0, 2.375, AV - 0.07),
    bloc(0.14, 2.4, 4.4, V.mur, 2.93, 1.35, 0), bloc(0.14, 2.4, 4.4, V.mur, -2.93, 1.35, 0), bloc(6, 2.4, 0.14, V.mur, 0, 1.35, -AV + 0.07), bloc(5.7, 2.4, 0.05, V.fond, 0, 1.35, 0.75),
    bloc(0.09, 2.1, 0.2, V.cadre, -0.54, 1.2, AV - 0.05), bloc(0.09, 2.1, 0.2, V.cadre, 0.54, 1.2, AV - 0.05), bloc(1.17, 0.09, 0.2, V.cadre, 0, 2.24, AV - 0.05));
  for (const x of [-1.75, 1.75]) ancienne.add(bloc(1.3, 1.1, 0.06, V.cadre, x, 1.5, AV + 0.01), bloc(1.12, 0.92, 0.06, V.vitre, x, 1.5, AV + 0.03), bloc(0.06, 0.94, 0.07, V.cadre, x, 1.5, AV + 0.04));
  ancienne.add(bloc(0.06, 1.1, 1.3, V.cadre, 3.01, 1.5, 0), bloc(0.06, 0.92, 1.12, V.vitre, 3.03, 1.5, 0), bloc(0.07, 0.94, 0.06, V.cadre, 3.04, 1.5, 0));
  const pignon = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-AV, 0), new T.Vector2(AV, 0), new T.Vector2(0, 1.7)]), { depth: 6, bevelEnabled: false }), V.mur);
  pignon.rotation.y = Math.PI / 2; pignon.position.set(-3, 2.55, 0); ancienne.add(pignon);
  const av = Math.atan2(1.7, AV), lv = 3.2, pan = (l, p, x, s, matiere, e, cote) => { const m = bloc(l, 0.1, p, matiere, x, 4.27 - Math.sin(av) * s + e, cote * Math.cos(av) * s); m.rotation.x = cote * av; return m; };
  for (const cote of [1, -1]) ancienne.add(pan(6.7, lv, 0, lv / 2, V.toit, 0.06, cote));
  ancienne.add(pan(1.1, 0.7, -1.7, 1.2, V.tache, 0.08, 1), pan(0.8, 0.5, 1.2, 2.1, V.tache, 0.08, 1), pan(0.6, 0.6, 2.4, 0.8, V.tache, 0.08, 1));
  for (let i = 0; i < 4; i++) ancienne.add(bloc(1.1, 0.05, 0.72, V.dalle, 0, 0.025, 3.55 + i * 0.95));
  const battant = new T.Group(); battant.position.set(-0.49, 0.15, AV - 0.02); battant.add(bloc(0.98, 2.04, 0.07, V.porte, 0.49, 1.02, 0), bloc(0.07, 0.07, 0.1, V.cadre, 0.86, 1, 0.05)); ancienne.add(battant);
  scene.add(solide(ancienne));

  // Le représentant : des formes simples, avec des hanches et des épaules qui pivotent. Casque, veste de sécurité, jeans et bottes
  const R = { chemise: mat('#34506f'), veste: mat('#ff7a1f'), bande: mat('#f1f0ea', { roughness: 0.4 }), jeans: mat('#4a6380'), peau: mat('#f3cdb2', { emissive: '#f3cdb2', emissiveIntensity: 0.12 }), cheveux: mat('#7a5636'), botte: mat('#b98a4e'), semelle: mat('#2b2b2e'), casque: mat('#ffd65a', { roughness: 0.45 }), papier: mat('#ffffff') };
  const capsule = (r, h, matiere, x, y, z) => bout3(new T.CapsuleGeometry(r, h, 6, 18), matiere, x, y, z), plat = m => { m.scale.z = 0.78; return m; };
  const rep = new T.Group(), membre = (x, y, ...formes) => { const g3 = new T.Group(); g3.position.set(x, y, 0); g3.add(...formes); rep.add(g3); return g3; };
  const jambes = [-0.12, 0.12].map(x => membre(x, 0.82, capsule(0.095, 0.52, R.jeans, 0, -0.36, 0), capsule(0.1, 0.1, R.botte, 0, -0.66, 0), bloc(0.17, 0.11, 0.3, R.botte, 0, -0.74, 0.05), bloc(0.18, 0.035, 0.32, R.semelle, 0, -0.805, 0.05)));
  rep.add(plat(capsule(0.2, 0.36, R.chemise, 0, 1.08, 0)), plat(bout3(new T.CylinderGeometry(0.222, 0.215, 0.5, 28), R.veste, 0, 1.07, 0)), plat(bout3(new T.SphereGeometry(0.222, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), R.veste, 0, 1.3, 0)));
  for (const y of [0.94, 1.09]) rep.add(plat(bout3(new T.CylinderGeometry(0.227, 0.227, 0.045, 28), R.bande, 0, y, 0)));
  for (const x of [-0.11, 0.11]) for (const z of [1, -1]) rep.add(bloc(0.045, 0.24, 0.02, R.bande, x, 1.22, z * 0.152));
  rep.add(bloc(0.02, 0.48, 0.02, R.semelle, 0, 1.07, 0.172), capsule(0.075, 0.08, R.peau, 0, 1.48, 0), plat(bout3(new T.CylinderGeometry(0.095, 0.11, 0.07, 20), R.chemise, 0, 1.46, 0)));
  const bras = [-0.28, 0.28].map(x => membre(x, 1.32, capsule(0.072, 0.42, R.chemise, 0, -0.22, 0), bout3(new T.SphereGeometry(0.068, 16, 12), R.peau, 0, -0.55, 0)));
  bras[0].add(bloc(0.05, 0.36, 0.27, R.papier, -0.02, -0.55, 0.06));
  const visiere = bout3(new T.CylinderGeometry(0.2, 0.2, 0.025, 28), R.casque, 0, 1.735, 0.045); visiere.scale.z = 1.15;
  const cheveux = bout3(new T.SphereGeometry(0.174, 24, 16), R.cheveux, 0, 1.655, -0.022); cheveux.scale.y = 0.92;
  rep.add(bout3(new T.SphereGeometry(0.165, 24, 18), R.peau, 0, 1.64, 0.012), cheveux, visiere, bout3(new T.SphereGeometry(0.19, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), R.casque, 0, 1.735, 0), bloc(0.05, 0.03, 0.3, R.casque, 0, 1.915, 0));
  for (const x of [-0.055, 0.055]) rep.add(bout3(new T.SphereGeometry(0.017, 10, 8), R.semelle, x, 1.645, 0.168));
  scene.add(solide(rep)); rep.traverse(o => { if (o.material === R.peau) o.receiveShadow = false; }); // le visage reste clair sous le casque

  // Le « +1 », au-dessus de sa tête
  const carton = document.createElement('canvas'); carton.width = 320; carton.height = 200;
  const d3 = carton.getContext('2d'); d3.fillStyle = '#ffd65a'; d3.beginPath(); d3.roundRect(6, 6, 308, 188, 94); d3.fill();
  d3.fillStyle = '#1b1b1d'; d3.font = '700 142px Outfit, system-ui, sans-serif'; d3.textAlign = 'center'; d3.textBaseline = 'middle'; d3.fillText('+1', 154, 108);
  const image1 = new T.CanvasTexture(carton); image1.colorSpace = T.SRGBColorSpace;
  const plusUn = new T.Sprite(new T.SpriteMaterial({ map: image1, depthTest: false, transparent: true })); plusUn.renderOrder = 9; scene.add(plusUn);

  const entre = (a, b) => adouci(borner((u - a) / (b - a)));
  // Distance à la rue au fil du temps : arrive, entre, ressort, s'arrête, repart
  const PAS = [[0, 7], [1.9, 3.45], [2.2, 3.45], [2.85, 1.35], [4.3, 1.35], [5.35, 4], [6.3, 4], [7.5, 6.9]];
  const marche = x => { for (let i = 1; i < PAS.length; i++) if (x < PAS[i][0]) { const [a, p] = PAS[i - 1], [b, r] = PAS[i]; return p + (r - p) * borner((x - a) / (b - a)); } return 6.9; };
  function visite() {
    ancienne.visible = u < INTRO + 0.2; rep.visible = u < INTRO + 0.1 && !(u > 3.2 && u < 3.95); plusUn.visible = u > 4.8 && u < INTRO;
    if (!ancienne.visible) return;
    ancienne.position.y = -4.6 * Math.pow(borner((u - 6.5) / 1.05), 2);
    battant.rotation.y = -1.75 * (entre(1.75, 2.15) - entre(2.85, 3.2) + entre(3.95, 4.3) - entre(5.05, 5.45));
    const dedans = entre(2.5, 3) - entre(5.6, 6.3); V.vitre.emissiveIntensity = 1.15 * dedans; V.fond.emissiveIntensity = 0.35 * dedans;
    const z = marche(u), vite = Math.min(1, Math.abs(marche(u + 0.09) - marche(u - 0.09)) / 0.22), cadence = Math.sin(z * 4.3) * vite, joie = entre(5.35, 5.65) - entre(6.05, 6.35);
    rep.position.set(0, 0.13 * borner((3.15 - z) / 0.3) + Math.abs(Math.cos(z * 4.3)) * 0.035 * vite + Math.abs(Math.sin((u - 5.4) * 7)) * 0.16 * joie, z);
    rep.rotation.y = u < 3.5 ? Math.PI : 0;
    jambes[0].rotation.x = cadence * 0.6; jambes[1].rotation.x = -cadence * 0.6; bras[0].rotation.x = -cadence * 0.25; bras[1].rotation.x = cadence * 0.55 - joie * 2.9; bras[1].rotation.z = joie * 0.5;
    const la = borner(u / 0.35) * (1 - borner((u - 7) / 0.45));
    for (const k in R) { R[k].transparent = la < 1; R[k].opacity = la; }
    const n = borner((u - 4.8) / 0.45), gros = n < 1 ? 1 + 2.2 * Math.pow(n - 1, 3) + 1.2 * Math.pow(n - 1, 2) : 1; // surgit un peu trop gros, puis se place
    plusUn.scale.set(1.12 * gros, 0.7 * gros, 1); plusUn.position.set(0, 2.42 + 0.12 * n + 0.25 * entre(5.3, 7), z); plusUn.material.opacity = 1 - borner((u - 6.7) / 0.5);
  }

  // Une prise de vue : angle, élévation, distance, puis le point regardé (x, y, z). Chacune glisse de « p » à « q »
  const LARGE = [0.6, 0.234, 25.7, 0, 2.45, 0];
  const VUES = {
    toiture: [[0.95, 0.42, 18, 0, 4, 0.4], [0.5, 0.5, 15.5, 0, 4.2, 0.8]],
    fenetres: [[0.05, 0.12, 14, -0.6, 1.8, 2.6], [0.6, 0.14, 14, 1.4, 1.8, 2]],
    isolation: [[0.8, 0.14, 15, 1.4, 2.3, 1], [0.45, 0.14, 14, 0.4, 2.2, 1.6]],
    maconnerie: [[0.35, 0.1, 11.5, 1.2, 1.3, 2.8], [1.1, 0.16, 15, 3.4, 2.9, 0]],
    revetement: [[0.85, 0.12, 14.5, 2, 2.4, 1.4], [0.3, 0.1, 13.5, 0.6, 2.2, 2.4]],
    peinture: [[-0.2, 0.1, 12.5, -2, 2, 2.6], [1.05, 0.12, 13, 3.2, 2.1, 0.4]],
    climatisation: [[1.2, 0.2, 8.5, 4.6, 1, 1.9], [0.85, 0.16, 7, 4.7, 0.8, 1.95]],
    epoxy: [[0.3, 0.24, 12, -2.2, 1.3, 2.6], [-0.05, 0.27, 9, -2.35, 1, 2.6]],
    cloture: [[0.5, 0.26, 14, 4.9, 1.2, -1.2], [0.95, 0.24, 11.5, 5.4, 1, -1.6]]
  };
  const prises = [{ u: 0, p: [0.85, 0.17, 13.5, 0, 1.7, 3.8], q: [0.5, 0.13, 10.5, 0, 1.75, 2.9] }, { u: INTRO - 0.95, p: [0.95, ...LARGE.slice(1)], q: [0.75, ...LARGE.slice(1)] }];
  for (const s of ETAPES) if (s.metier) prises.push({ u: s.u - 0.3, p: VUES[s.metier][0], q: VUES[s.metier][1] });
  prises.push({ u: DUREE - 2.3, p: LARGE, q: LARGE });
  const melange = (p, q, x) => p.map((v, i) => v + (q[i] - v) * x);
  const glisse = (i, x) => melange(prises[i].p, prises[i].q, adouci(borner(x)));
  function vue() {
    let i = prises.length - 1; while (i && u < prises[i].u) i--;
    const s = prises[i], ici = glisse(i, (u - s.u) / ((prises[i + 1]?.u ?? DUREE) - s.u));
    return i ? melange(glisse(i - 1, 1), ici, adouci(borner((u - s.u) / 1.25))) : ici;
  }

  let u = 0, t = 0, montree = -1, posee = null, depart = null, reste = 0; // u : temps du film ; t : avancement du chantier
  function dessiner() {
    t = chantier(u);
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
    visite(); peindre(); couler();
    M.vitre.emissiveIntensity = 1.1 * borner((t - 16.7) / 0.9);
    pales.forEach((m, i) => { m.rotation.x = i * Math.PI / 3 + t * 5; });
    posee = vue(); if (reste > 0) posee = melange(depart, posee, adouci(1 - reste)); // après un clic, la caméra se rend au métier sans sauter
    const [a, e, r, x, y, z] = posee;
    camera.position.set(x + Math.sin(a) * Math.cos(e) * r, y + Math.sin(e) * r, z + Math.cos(a) * Math.cos(e) * r); camera.lookAt(x, y, z);
    rendu.render(scene, camera);
    const n = t >= 16.7 ? -1 : ETAPES.findIndex(s => t < s.a);
    if (n !== montree) { montree = n; surEtape(n < 0 ? null : ETAPES[n]); }
  }

  // Le temps n'avance que si la maison est à l'écran ; il part quand on en voit au moins la moitié
  let visible = false, commence = false, image = 0, avant = 0, arret = null, pause = 0;
  function avancer(ici) {
    image = 0;
    const dt = Math.min(0.1, Math.max(0, ici - avant) / 1000); avant = ici;
    if (pause > 0) { pause -= dt; if (pause <= 0) arret = null; }
    else { reste = Math.max(0, reste - dt / 1.1); u = Math.min(arret ?? DUREE, u + dt); dessiner(); if (arret !== null && u >= arret) pause = 2.2; }
    lancer();
  }
  function lancer() { if (!image && visible && !calme && (u < DUREE || pause > 0)) { image = requestAnimationFrame(avancer); } }
  function demarrer() { if (!image) avant = performance.now(); lancer(); }
  new IntersectionObserver(es => { const vu = es[es.length - 1].intersectionRatio; visible = vu >= (commence ? 0.15 : 0.5); if (visible) { commence = true; demarrer(); } else { cancelAnimationFrame(image); image = 0; } }, { threshold: [0, 0.15, 0.5] }).observe(cadre);
  new ResizeObserver(() => {
    const l = cadre.clientWidth, h = cadre.clientHeight; if (!l || !h) return;
    rendu.setSize(l, h, false); camera.aspect = l / h;
    camera.fov = 2 * Math.atan(Math.tan(T.MathUtils.degToRad(13.5)) * Math.max(1, 1.28 / camera.aspect)) * 180 / Math.PI; // toute la maison reste visible dans un cadre étroit
    camera.updateProjectionMatrix(); dessiner();
  }).observe(cadre);
  if (calme) u = DUREE;
  return {
    pieces: pieces.length, duree: DUREE, etapes: ETAPES,
    get temps() { return u; },
    // Refait une étape, s'y arrête un moment, puis termine la maison
    montrer(metier) { const s = ETAPES.find(x => x.metier === metier); pause = 0; commence = true; if (calme) { u = s.v - 0.01; dessiner(); return; } depart = posee; reste = depart ? 1 : 0; u = s.u; arret = s.v - 0.01; visible = true; dessiner(); demarrer(); },
    aller(x) { u = x; reste = 0; dessiner(); }
  };
}
