// La maison de l'accueil : une vente chez le client, puis la maison se bâtit une seule fois, un métier à la fois, et s'arrête.
// Chargée par site.js seulement quand l'accueil est affiché.
import * as T from './three/three.module.min.js';

const L = 8, P = 6, H = 2.8, PENTE = 2.3, DEB = 0.55; // largeur, profondeur, murs, hauteur du toit, débord
// Une étape avec « duree » a sa propre horloge : le reste du chantier attend pendant ce temps
export const ETAPES = [
  { nom: 'Excavation', de: 0, a: 0, metier: 'excavation', duree: 3.1 },
  { nom: 'Fondation', de: 0, a: 0.8 },
  { nom: 'Charpente', de: 0.8, a: 3.4 },
  { nom: 'Toiture', de: 3.4, a: 5.4, metier: 'toiture' },
  { nom: 'Portes et fenêtres', de: 5.4, a: 6.6, metier: 'fenetres' },
  { nom: 'Isolation d’entretoit', de: 6.6, a: 7.9, metier: 'entretoit' },
  { nom: 'Plomberie', de: 7.9, a: 7.9, metier: 'plomberie', duree: 3.6 },
  { nom: 'Électricité', de: 7.9, a: 7.9, metier: 'electricite', duree: 2.5 },
  { nom: 'Cuisine et salle de bain', de: 7.9, a: 7.9, metier: 'cuisine', duree: 3.3 },
  { nom: 'Maçonnerie', de: 7.9, a: 9.3, metier: 'maconnerie', lire: 1.5 },
  { nom: 'Revêtement', de: 9.3, a: 11.1, metier: 'revetement' },
  { nom: 'Peinture', de: 11.1, a: 13.1, metier: 'peinture' },
  { nom: 'Gouttières', de: 13.1, a: 13.1, metier: 'gouttieres', duree: 2.3 },
  { nom: 'Climatisation', de: 13.1, a: 13.9, metier: 'climatisation' },
  { nom: 'Époxy', de: 13.9, a: 15.3, metier: 'epoxy' },
  { nom: 'Pavage', de: 15.3, a: 15.3, metier: 'pavage', duree: 2.7 },
  { nom: 'Clôture', de: 15.3, a: 16.7, metier: 'cloture' },
  { nom: 'Aménagement paysager', de: 16.7, a: 16.7, metier: 'paysager', duree: 2.6 }
];
const FIN = 17.8, INTRO = 7.4, borner = x => Math.min(1, Math.max(0, x));
const doux = x => 1 - Math.pow(1 - x, 3);
const adouci = x => x * x * (3 - 2 * x);
// Durée de chaque étape à l'écran : un court temps pour lire le nom du service, puis celui du travail
const LIRE = 0.5;
let DUREE = INTRO;
for (const s of ETAPES) { s.u = DUREE; DUREE += s.duree || (s.metier ? Math.max(2.4, (s.lire || LIRE) + (s.a - s.de) * 1.15) : s.a - s.de); s.v = DUREE; }
DUREE += 2.6;
function chantier(u) {
  if (u <= INTRO) return Math.min(0, u - INTRO);
  for (const s of ETAPES) if (u < s.v) { const x = u - s.u, l = s.a - s.de; if (s.duree) return s.a; if (!s.metier) return s.de + x; const lu = s.lire || LIRE; return x < lu ? s.de + x / lu * 0.08 * l : s.de + 0.08 * l + (x - lu) / (s.v - s.u - lu) * 0.92 * l; }
  const f = ETAPES[ETAPES.length - 1]; return Math.min(FIN, f.a + (u - f.v) / 2.4 * (FIN - f.a));
}

export function creer(cadre, { calme, services, traits }) {
  const rendu = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap;
  cadre.append(rendu.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.25, 80);
  scene.add(new T.HemisphereLight('#ffffff', '#55524c', 1.7));
  const soleil = new T.DirectionalLight('#fff1d2', 2.7);
  soleil.position.set(9, 13, 11); soleil.castShadow = true; soleil.shadow.mapSize.setScalar(cadre.clientWidth > 700 ? 2048 : 1024);
  Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 40 }); soleil.shadow.normalBias = 0.04; soleil.shadow.radius = 3;
  scene.add(soleil);

  const mat = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const M = { sol: mat('#2c2c2f'), beton: mat('#a9a7a1'), bois: mat('#d9a866'), pontage: mat('#c79a5e'), bardeau: [mat('#5f5e65'), mat('#696870')],
    membrane: mat('#dfe3e4'), mur: [mat('#efece4'), mat('#e6e2d8')], bordure: mat('#efece4'), mortier: mat('#b8b0a4'), gypse: mat('#e9e6df'), cadre: mat('#2b2b2e'), porte: mat('#ffd65a', { roughness: 0.6 }), metal: mat('#c9c9cc'), noir: mat('#3a3a3e'),
    vitre: mat('#8fa3ad', { roughness: 0.25, emissive: '#ffc65a', emissiveIntensity: 0 }) };
  // Le pan de toit de devant devient transparent pendant qu'on isole l'entretoit
  const devant = { pontage: M.pontage.clone(), bardeau: M.bardeau.map(x => x.clone()) }, panDevant = [];
  for (const m of [devant.pontage, ...devant.bardeau]) m.transparent = true;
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
  let propre = null; // l'étape à horloge propre dont on prépare les pièces
  function lot(matiere, morceaux, forme = cube) {
    const m = new T.InstancedMesh(forme, matiere, morceaux.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    morceaux.forEach((p, i) => { p.q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.angle || 0); p.e = new T.Vector3(...p.taille); m.setColorAt(i, new T.Color(p.couleur)); });
    scene.add(m); lots.push({ e: propre, m, morceaux, de: Math.min(...morceaux.map(p => p.t)), a: Math.max(...morceaux.map(p => p.t)) + 0.45, vu: null });
    return m;
  }
  const mx = new T.Matrix4(), lieu = new T.Vector3(), rien = new T.Vector3(0, 0, 0);
  // Chaque pièce arrive à son heure, en glissant depuis « dx, dy, dz »
  function poser(taille, pos, matiere, t, [dx, dy, dz] = [0, 1.2, 0], tourne) {
    const m = new T.Mesh(cube, matiere);
    m.scale.set(...taille); m.position.set(...pos); if (tourne) m.rotation.set(...tourne);
    m.castShadow = m.receiveShadow = true; scene.add(m);
    pieces.push({ e: propre, m, t, base: m.position.clone(), de: new T.Vector3(dx, dy, dz) });
    return m;
  }
  // Un tuyau, un fil ou une bande qui s'allonge d'un point à l'autre
  const rondin = new T.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2), bandes = [];
  function tirer(p1, p2, l, h, matiere, t, d = 0.5, forme = rondin) {
    const m = new T.Mesh(forme, matiere), a = new T.Vector3(...p1), b = new T.Vector3(...p2); m.position.copy(a); m.lookAt(b); m.scale.set(l, h, 0.001); m.castShadow = m.receiveShadow = true; scene.add(m);
    bandes.push({ e: propre, m, a, b, t, d, long: a.distanceTo(b) }); return m;
  }

  // Sol et fondation
  const TX = 4.1, TZ = 3.1, disque = new T.Shape().absarc(0, 0, 7.6, 0, Math.PI * 2), trou = new T.Path(); trou.moveTo(-TX, -TZ); trou.lineTo(-TX, TZ); trou.lineTo(TX, TZ); trou.lineTo(TX, -TZ); trou.closePath(); disque.holes.push(trou);
  const sol = new T.Mesh(new T.ExtrudeGeometry(disque, { depth: 0.12, bevelEnabled: false, curveSegments: 72 }).rotateX(-Math.PI / 2), M.sol); sol.position.y = -0.12; sol.receiveShadow = true; scene.add(sol);
  const terre = mat('#6b4d36', { roughness: 1 }), fond = new T.Mesh(cube, M.sol); fond.scale.set(TX * 2, 0.1, TZ * 2); fond.receiveShadow = true; scene.add(fond);
  for (const c of [1, -1]) for (const [l, p, x, z] of [[TX * 2, 0.1, 0, c * (TZ + 0.05)], [0.1, TZ * 2, c * (TX + 0.05), 0]]) { const m = new T.Mesh(cube, terre); m.scale.set(l, 0.9, p); m.position.set(x, -0.575, z); m.receiveShadow = true; scene.add(m); }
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
    const N = cote > 0 ? devant : M, pose = (...a) => { const m = poser(...a); if (cote > 0) { m.renderOrder = 1 + panDevant.length; panDevant.push(m); } };
    pose([L + 0.8, 0.05, total], surToit(0, total / 2, 0.11, cote), N.pontage, 3.45 + (cote < 0 ? 0.12 : 0), [0, 1.8, 0], [cote * angle, 0, 0]);
    const rangs = 11, r = total / rangs;
    for (let i = 0; i < rangs; i++) pose([L + 0.9, 0.05, r + 0.09], surToit(0, total - r * (i + 0.5), 0.17, cote), N.bardeau[i % 2], 3.85 + i * 0.1, [0, 0.9, 0], [cote * angle + cote * -0.06, 0, 0]);
    // bordures du toit
    poser([L + 0.86, 0.24, 0.06], surToit(0, total + 0.02, 0, cote), M.bordure, 4.95, [0, -0.6, 0], [cote * angle, 0, 0]);
    for (const x of [1, -1]) poser([0.06, 0.24, total + 0.04], surToit(x * (L / 2 + 0.42), total / 2, 0, cote), M.bordure, 5.02, [x * 0.8, 0, 0], [cote * angle, 0, 0]);
  }
  poser([L + 0.92, 0.09, 0.34], [0, haut + PENTE + 0.24, 0], M.bardeau[0], 5.0, [0, 0.9, 0]);

  // Portes et fenêtres
  let q = 0; const entree = new T.Group();
  for (const mur of MURS) for (const [a, b, bas, ht, porte] of mur.trous) {
    const t = 5.45 + 0.17 * q++, c = (a + b) / 2, l = b - a, h = ht - bas, y = S + (bas + ht) / 2, loin = dehors(mur, 2.2);
    if (porte === 'garage') { // cadre, puis la porte ouverte, roulée au plafond
      for (const u of [a + 0.06, b - 0.06]) poser(dim(mur, 0.12, h, 0.2), surMur(mur, u, y, 0.02), M.bordure, t, loin);
      poser(dim(mur, l, 0.12, 0.2), surMur(mur, c, S + ht - 0.06, 0.02), M.bordure, t, loin);
      poser([l - 0.24, 0.2, 0.06], [c, S + ht - 0.22, P / 2 - 0.08], M.metal, t, loin);
      poser([l - 0.24, 0.06, 2], [c, S + ht - 0.13, P / 2 - 1.15], M.metal, t, loin);
    } else if (porte) {
      for (const x of [a + 0.045, b - 0.045]) poser([0.09, h, 0.16], surMur(mur, x, y, -0.02), M.cadre, t, loin);
      poser([l, 0.09, 0.16], surMur(mur, c, S + ht - 0.045, -0.02), M.cadre, t, loin);
      const feuille = new T.Mesh(cube, M.porte), poignee = new T.Mesh(cube, M.cadre); feuille.scale.set(l - 0.18, h - 0.1, 0.08); feuille.position.set((l - 0.18) / 2, 0, 0); poignee.scale.set(0.07, 0.07, 0.22); poignee.position.set(l - 0.3, -0.05, 0); for (const m of [feuille, poignee]) m.castShadow = m.receiveShadow = true;
      entree.add(feuille, poignee); entree.position.set(...surMur(mur, a + 0.09, y - 0.04, 0.02)); scene.add(entree); pieces.push({ e: null, m: entree, t, base: entree.position.clone(), de: new T.Vector3(...loin) });
      poser(dim(mur, 1.7, 0.2, 0.8), surMur(mur, c, 0.1, 0.55), M.beton, t, [0, -0.4, 0]);
    } else {
      poser(dim(mur, l - 0.14, h - 0.14, 0.05), surMur(mur, c, y, 0), M.vitre, t, loin);
      for (const u of [a + 0.05, c, b - 0.05]) poser(dim(mur, 0.09, h, 0.16), surMur(mur, u, y, 0.02), M.cadre, t, loin);
      for (const v of [bas + 0.05, ht - 0.05]) poser(dim(mur, l, 0.09, 0.16), surMur(mur, c, S + v, 0.02), M.cadre, t, loin);
    }
  }

  // Les murs se ferment avant la toiture : des panneaux entre les ouvertures, puis les pignons
  const largeurPignon = y => P * (1 - y / PENTE); // à la hauteur y au-dessus des murs
  MURS.forEach((mur, k) => {
    const bords = [...new Set([-mur.long / 2, mur.long / 2, ...mur.trous.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b);
    let i = 0;
    for (let j = 0; j < bords.length - 1; j++) {
      const a = bords[j], b = bords[j + 1], trou = mur.trous.find(x => x[0] === a), n = trou ? 1 : Math.max(1, Math.round((b - a) / 1.2));
      const bandes = trou ? [[0, trou[2]], [trou[3], H]].filter(([c, d]) => d - c > 0.1) : [[0, H]];
      for (let p = 0; p < n; p++) for (const [c, d] of bandes) {
        const l = (b - a) / n;
        poser(dim(mur, l - 0.03, d - c - 0.02, 0.07), surMur(mur, a + l * (p + 0.5), S + (c + d) / 2, -0.01), M.membrane, 2.55 + k * 0.06 + i++ * 0.02, dehors(mur, 1.1));
      }
    }
    if (mur.cote === 'x') for (let p = 0; p < 6; p++) { const h = (PENTE - 0.15) / 6, y = h * (p + 0.5); poser(dim(mur, largeurPignon(y), h - 0.02, 0.07), surMur(mur, 0, haut + y, -0.01), M.membrane, 2.75 + p * 0.03, dehors(mur, 1.1)); }
  });

  // Intérieur du garage, fermé en même temps que les murs
  const FOND = -1.5, gm = (P / 2 - 0.2 + FOND) / 2, gp = P / 2 - 0.2 - FOND;
  for (const x of [-L / 2 + 0.24, -0.92]) poser([0.05, 2.5, gp], [x, S + 1.25, gm], M.gypse, 2.7, [0, 1.2, 0]);
  poser([2.84, 2.5, 0.05], [GX, S + 1.25, FOND], M.gypse, 2.72, [0, 1.2, 0]);
  poser([2.84, 0.05, gp], [GX, S + 2.5, gm], M.gypse, 2.75, [0, 1.2, 0]);

  // Isolation de l'entretoit : un plafond, puis un épais tapis de laine soufflée d'un bout à l'autre
  poser([L - 0.4, 0.05, P - 0.4], [0, haut - 0.02, 0], M.gypse, 2.8, [0, 0.6, 0]);
  let gl = 11; const auHasard = () => (gl = (gl * 16807) % 2147483647) / 2147483647, laine = [], LA = 6.85, LB = 7.45;
  for (let i = 0; i < 44; i++) for (let j = 0; j < 27; j++) {
    const x = -L / 2 + 0.33 + i * 0.1705, z = -2.35 + j * 0.181, r = 0.24 + auHasard() * 0.17;
    laine.push({ taille: [r, r * 0.9, r * 1.1], pos: [x + (auHasard() - 0.5) * 0.12, haut + 0.14 + auHasard() * 0.13, z + (auHasard() - 0.5) * 0.12], angle: auHasard() * 3, t: LA + (LB - LA) * i / 43 + auHasard() * 0.05, de: [0, 0.75, 0], couleur: ['#f4c3c8', '#f0b5bc', '#f8d3d6'][Math.floor(auHasard() * 3)] });
  }
  const tapis = lot(mat('#ffffff', { roughness: 1, flatShading: true }), laine, new T.IcosahedronGeometry(0.62, 0));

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

  // Entretoit : le boyau souffle la laine d'un bout à l'autre pendant que le toit de devant s'efface
  const boyau = new T.Group(), flocs = new Float32Array(260 * 3), arc = new T.CatmullRomCurve3([[0, 0, 0], [0.12, 0.45, 0], [0.05, 0.85, -0.2], [-0.3, 1.0, -0.5]].map(p => new T.Vector3(...p)));
  const neige = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(flocs, 3)), new T.PointsMaterial({ color: '#ffdfe2', size: 0.1, transparent: true, opacity: 0.9, depthWrite: false })); neige.frustumCulled = false;
  boyau.add(new T.Mesh(new T.TubeGeometry(arc, 24, 0.09, 10), M.noir), bout3(new T.CylinderGeometry(0.1, 0.14, 0.24, 16), M.porte, -0.01, -0.06, 0), neige); scene.add(boyau);
  function isoler() {
    const ouvert = Math.max(adouci(borner((t - 6.58) / 0.22)) * (1 - adouci(borner((t - 7.62) / 0.26))), vitrine), x = (t - LA) / (LB - LA);
    for (const m of [devant.pontage, ...devant.bardeau]) { m.depthWrite = !ouvert; m.opacity = 1 - 0.93 * ouvert; }
    for (const m of panDevant) m.castShadow = ouvert < 0.5; tapis.visible = tapis.visible && ouvert > 0; // caché sous le toit fermé : rien à dessiner
    boyau.visible = x > 0 && x < 1; if (!boyau.visible) return;
    boyau.position.set(-L / 2 + 0.5 + x * (L - 1), haut + 1.05, 0.55 + Math.sin(t * 16) * 0.5);
    for (let i = 0; i < flocs.length; i += 3) { const d = Math.random(), a = Math.random() * 6.283, l = d * 0.5 * Math.sqrt(Math.random()); flocs[i] = Math.cos(a) * l; flocs[i + 1] = -0.15 - d * 0.7; flocs[i + 2] = Math.sin(a) * l; }
    neige.geometry.attributes.position.needsUpdate = true;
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

  // ---------- Excavation : une pelle creuse, la terre s'empile à côté ----------
  const jaune = mat('#f0b429', { roughness: 0.55 }), pelle = new T.Group(), tourelle = new T.Group(), fleche = new T.Group(), balancier = new T.Group(), godet = new T.Group(), tas = new T.Mesh(new T.IcosahedronGeometry(1, 2), terre);
  tourelle.position.y = 0.42; fleche.position.set(0.5, 0.3, -0.12); balancier.position.x = 2; godet.position.x = 1.45;
  godet.add(bloc(0.4, 0.09, 0.5, M.noir, 0.16, -0.1, 0), bloc(0.09, 0.36, 0.5, M.noir, 0, 0.05, 0), bloc(0.36, 0.3, 0.05, M.noir, 0.16, 0.03, 0.24), bloc(0.36, 0.3, 0.05, M.noir, 0.16, 0.03, -0.24));
  balancier.add(bloc(1.5, 0.17, 0.15, jaune, 0.72, 0, 0), godet); fleche.add(bloc(2.1, 0.26, 0.2, jaune, 1, 0, 0), balancier);
  tourelle.add(bloc(1.5, 0.42, 1.1, jaune, -0.1, 0.24, 0), bloc(0.62, 0.72, 0.5, M.cadre, 0.2, 0.78, 0.28), bloc(0.5, 0.46, 0.52, mat('#a9c0cb', { roughness: 0.2 }), 0.24, 0.84, 0.29), bloc(0.3, 0.5, 1.1, M.noir, -0.8, 0.3, 0), fleche);
  pelle.add(bloc(2, 0.36, 0.38, M.noir, 0, 0.2, 0.46), bloc(2, 0.36, 0.38, M.noir, 0, 0.2, -0.46), tourelle); pelle.position.set(-5.75, 0, 0.5); tas.position.set(-5.45, -0.05, -2.45);
  for (const x of [pelle, tas]) { x.traverse(o => { o.castShadow = o.receiveShadow = true; }); scene.add(x); }
  function creuser() {
    const E = ETAPES[0], x = u - E.u, n = borner((x - 0.55) / 2.3), part = borner((u - E.v) / 0.5), la = doux(borner(x / 0.45)) * (1 - part);
    fond.position.y = -0.052 - 0.75 * n; fond.material = n > 0 ? terre : M.sol;
    pelle.visible = x > 0 && la > 0; tas.visible = n > 0.12 && t < 0.9; if (!pelle.visible && !tas.visible) return;
    pelle.scale.setScalar(Math.max(0.001, la)); const k = (1 - Math.cos(n * Math.PI * 4)) / 2, s = adouci(k); // deux allers-retours entre le trou et le tas
    tourelle.rotation.y = 1.4 * s; fleche.rotation.z = 0.2 + 0.5 * s; balancier.rotation.z = -1.6 - 0.25 * s; godet.rotation.z = -0.5 + 1.1 * borner((k - 0.8) / 0.2) - 0.5 * (1 - k);
    const g = adouci(borner((n - 0.12) / 0.75)) * (1 - borner((t - 0.15) / 0.6)); tas.scale.set(0.95 * g + 0.001, 0.8 * g + 0.001, 0.95 * g + 0.001);
  }

  // ---------- À l'intérieur : plomberie, puis électricité, puis cuisine et salle de bain ----------
  const ZM = -2.74, chaude = mat('#d8503f', { roughness: 0.4 }), froide = mat('#3f86c9', { roughness: 0.4 }), drain = mat('#e8e8e6', { roughness: 0.5 }), fil = mat('#ffd65a', { roughness: 0.5 }), blanc = mat('#fbfaf6', { roughness: 0.35 });
  propre = 'plomberie';
  tirer([3.35, S + 0.28, ZM], [-0.7, S + 0.2, ZM], 0.06, 0.06, drain, 1.15, 0.6);
  for (const [y, m, t0] of [[0.62, froide, 1.35], [0.78, chaude, 1.5]]) {
    tirer([3.35, S + y, ZM], [-0.55, S + y, ZM], 0.032, 0.032, m, t0, 0.8); const d = m === chaude ? 0.09 : -0.09;
    tirer([2 + d, S + y, ZM], [2 + d, S + 1.25, ZM], 0.032, 0.032, m, t0 + 0.45, 0.35); tirer([-0.1 + d, S + y, ZM], [-0.1 + d, S + (m === chaude ? 1.05 : 2.05), ZM], 0.032, 0.032, m, t0 + 0.7, 0.5);
  }
  for (const x of [2, -0.1]) tirer([x, S + 0.24, ZM], [x, S + 1.1, ZM], 0.05, 0.05, drain, 1.7, 0.4);
  poser([1.5, 0.52, 0.12], [-0.08, S + 0.28, -1.72], blanc, 2.2, [0, 0, 1.4]); poser([1.5, 0.52, 0.12], [-0.08, S + 0.28, -2.6], blanc, 2.2, [0, 0, 1.4]); // la baignoire
  for (const x of [-0.77, 0.61]) poser([0.12, 0.52, 0.8], [x, S + 0.28, -2.16], blanc, 2.2, [0, 0, 1.4]); poser([1.3, 0.2, 0.8], [-0.08, S + 0.12, -2.16], blanc, 2.2, [0, 0, 1.4]);
  propre = 'electricite';
  poser([0.42, 0.62, 0.1], [3.3, S + 1.6, ZM], M.metal, 0.3, [0, 0, 1]); poser([0.34, 0.54, 0.03], [3.3, S + 1.6, ZM + 0.06], M.noir, 0.3, [0, 0, 1]);
  tirer([3.3, S + 1.9, ZM], [3.3, S + 2.5, ZM], 0.022, 0.022, fil, 0.55, 0.2); tirer([3.3, S + 2.5, ZM], [-0.45, S + 2.5, ZM], 0.022, 0.022, fil, 0.75, 0.6);
  for (const [x, y] of [[2.55, 1.3], [1.35, 1.3], [0.4, 1.45], [-0.45, 1.9]]) { const t0 = 0.75 + (3.3 - x) / 3.75 * 0.6; tirer([x, S + 2.5, ZM], [x, S + y, ZM], 0.022, 0.022, fil, t0, 0.3); poser([0.13, 0.19, 0.09], [x, S + y, ZM + 0.02], blanc, t0 + 0.25, [0, 0, 0.5]); }
  const ampoule = mat('#fff1cf', { emissive: '#ffd98a', emissiveIntensity: 0 });
  for (const x of [1.45, 2.45]) { tirer([x, haut - 0.05, -1.35], [x, S + 2.12, -1.35], 0.014, 0.014, M.noir, 1.2, 0.3); poser([0.3, 0.13, 0.3], [x, S + 2.08, -1.35], M.noir, 1.3, [0, 0.4, 0]); poser([0.2, 0.07, 0.2], [x, S + 1.99, -1.35], ampoule, 1.3, [0, 0.4, 0]); }
  poser([0.1, 0.42, 0.3], [L / 2 + 0.1, S + 1.5, -1.75], M.metal, 1.2, [0.8, 0, 0]); tirer([L / 2 + 0.12, S + 1.7, -1.75], [L / 2 + 0.12, haut + 0.5, -1.75], 0.035, 0.035, M.metal, 1.2, 0.4); // le compteur, dehors
  propre = 'cuisine';
  const armoire = mat('#35566a', { roughness: 0.6 }), comptoir = mat('#f1ede4', { roughness: 0.3 }), tuile = mat('#cfdcd9', { roughness: 0.35 }), planche = mat('#b98955', { roughness: 0.6 });
  for (let i = 0; i < 9; i++) poser([4.62, 0.03, 0.6], [1.45, S + 0.015, -2.48 + i * 0.62], planche, 0.1 + i * 0.03, [0, 0.5, 0]);
  poser([1.7, 2.74, 0.05], [-0.13, S + 1.39, -2.68], tuile, 0.35, [0, 1, 0]); poser([3.02, 2.74, 0.05], [2.27, S + 1.39, -2.68], M.gypse, 0.35, [0, 1, 0]);
  poser([0.07, 2.74, 1.5], [0.74, S + 1.39, -1.95], M.gypse, 0.5, [0, 1, 0]);
  for (const [p, z, h, y] of [[1.85, -1.83, 2.74, 1.39], [1.85, 1.83, 2.74, 1.39], [1.9, 0, 0.93, 0.48], [1.9, 0, 0.44, 2.54]]) poser([0.05, h, p], [L / 2 - 0.22, S + y, z], M.gypse, 0.5, [0, 1, 0]);
  for (const [x, l] of [[1.13, 0.62], [2.42, 0.78]]) { poser([l, 0.82, 0.56], [x, S + 0.45, -2.36], armoire, 0.85, [0, 0, 1.3]); poser([l * 0.6, 0.03, 0.03], [x, S + 0.72, -2.06], M.metal, 0.85, [0, 0, 1.3]); }
  poser([0.58, 0.84, 0.58], [1.74, S + 0.45, -2.35], M.metal, 0.95, [0, 0, 1.3]); poser([0.46, 0.4, 0.02], [1.74, S + 0.4, -2.05], M.noir, 0.95, [0, 0, 1.3]); poser([0.54, 0.02, 0.5], [1.74, S + 0.91, -2.35], M.noir, 1.12, [0, 0.6, 0]);
  for (const [x, l] of [[1.13, 0.64], [2.42, 0.8]]) poser([l, 0.05, 0.62], [x, S + 0.88, -2.35], comptoir, 1.05, [0, 0.6, 0]);
  poser([0.42, 0.012, 0.32], [2.42, S + 0.912, -2.32], M.metal, 1.2, [0, 0.5, 0]); poser([0.035, 0.26, 0.035], [2.42, S + 1.03, -2.55], M.metal, 1.25, [0, 0.5, 0]); poser([0.035, 0.035, 0.2], [2.42, S + 1.16, -2.46], M.metal, 1.25, [0, 0.5, 0]);
  for (const [x, l] of [[1.13, 0.62], [2.42, 0.78]]) { poser([l, 0.7, 0.34], [x, S + 1.85, -2.48], armoire, 1.2, [0, 0, 1]); poser([l * 0.5, 0.03, 0.03], [x, S + 1.56, -2.3], M.metal, 1.2, [0, 0, 1]); }
  poser([0.58, 0.32, 0.4], [1.74, S + 2.02, -2.45], M.metal, 1.3, [0, 0, 1]); poser([0.66, 1.85, 0.62], [3.32, S + 0.95, -2.33], M.metal, 1.35, [0, 0, 1.3]); for (const y of [0.6, 1.45]) poser([0.03, 0.5, 0.03], [3.07, S + y, -2.0], M.noir, 1.35, [0, 0, 1.3]);
  tirer([-0.1, S + 1.95, -2.64], [-0.1, S + 1.95, -2.3], 0.03, 0.03, M.metal, 1.3, 0.2); poser([0.26, 0.05, 0.26], [-0.1, S + 1.92, -2.28], M.metal, 1.4, [0, 0.4, 0]); poser([0.05, 0.6, 0.42], [0.68, S + 1.2, -1.55], M.porte, 1.5, [0, 0.6, 0]);
  propre = null;
  const plafonnier = new T.PointLight('#ffe9c4', 0, 9, 1.3); plafonnier.position.set(1.5, S + 2, -0.4); scene.add(plafonnier);

  // ---------- Gouttières ----------
  propre = 'gouttieres';
  for (const cote of [1, -1]) {
    const [, y, z] = surToit(0, total + 0.02, -0.02, cote), g2 = cote * 0.1, t0 = cote > 0 ? 0.4 : 0.7; tirer([L / 2 + 0.46, y, z + g2], [-L / 2 - 0.46, y, z + g2], 0.17, 0.15, M.cadre, t0, 0.8, cube);
    for (const x of [L / 2 - 0.03, -L / 2 + 0.03]) { const t1 = t0 + 0.75, zm = cote * (P / 2 + 0.2); tirer([x, y - 0.05, z + g2], [x, y - 0.4, zm], 0.055, 0.055, M.cadre, t1, 0.15); tirer([x, y - 0.38, zm], [x, 0.22, zm], 0.055, 0.055, M.cadre, t1 + 0.13, 0.4); tirer([x, 0.24, zm], [x, 0.08, zm + cote * 0.4], 0.055, 0.055, M.cadre, t1 + 0.5, 0.12); }
  }
  // ---------- Pavage : l'asphalte de l'entrée et les pavés jusqu'à la porte ----------
  propre = 'pavage';
  const asphalte = mat('#3d3d42', { roughness: 0.95 }), ZA = GZ + 1.2, ZB = ZA + 1.6, ZC = 6.65, paves = [];
  tirer([GX, S + 0.02, ZA], [GX, 0.03, ZB], GL, 0.05, asphalte, 0.45, 0.9, cube); tirer([GX, 0.025, ZB - 0.02], [GX, 0.025, ZC], GL, 0.05, asphalte, 1.35, 0.4, cube);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) paves.push({ taille: [0.255, 0.06, 0.235], pos: [-0.405 + j * 0.27, 0.03, 4.1 + i * 0.25], t: 0.6 + i * 0.09 + j * 0.02, de: [0, 0.8, 0], couleur: ['#b9b2a6', '#a39c90', '#c7c0b4'][Math.floor(hasard() * 3)] });
  lot(mat('#ffffff'), paves);
  const compacteur = new T.Group(), tambour = bout3(new T.CylinderGeometry(0.3, 0.3, 1.5, 26), M.metal, 0, 0.3, 0.45); tambour.rotation.z = Math.PI / 2;
  const roues = bout3(new T.CylinderGeometry(0.3, 0.3, 1.2, 22), M.noir, 0, 0.3, -0.5); roues.rotation.z = Math.PI / 2; compacteur.add(tambour, roues, bloc(1.05, 0.42, 1.3, jaune, 0, 0.62, -0.1), bloc(0.5, 0.36, 0.3, M.noir, 0, 0.95, -0.35), bloc(0.06, 0.4, 0.06, M.noir, 0, 1, 0.12));
  compacteur.traverse(o => { o.castShadow = true; }); scene.add(compacteur);
  function paver() {
    const x = horloge('pavage'), n = borner((x - 0.5) / 1.35), f = borner((x - 2) / 0.35); compacteur.visible = x > 0.25 && f < 1; if (!compacteur.visible) return;
    const z = ZA + 0.5 + n * (ZC - ZA - 1), pente2 = z < ZB; compacteur.position.set(GX, pente2 ? S * (1 - (z - ZA) / 1.6) + 0.04 : 0.05, z); compacteur.rotation.x = pente2 ? Math.atan(0.25) : 0; compacteur.scale.setScalar(Math.max(0.001, doux(borner((x - 0.25) / 0.3)) * (1 - f)));
  }
  // ---------- Aménagement paysager : le gazon s'étend, puis les arbustes, les fleurs et l'arbre ----------
  propre = 'paysager';
  const gazon = new T.Mesh(new T.CircleGeometry(7.56, 72).rotateX(-Math.PI / 2), mat('#5d8a45', { roughness: 1 })); gazon.position.y = 0.008; gazon.receiveShadow = true; scene.add(gazon);
  const feuilles = [], touffe = (x, z, r, y, t0, c) => feuilles.push({ taille: [r, r * 0.92, r], pos: [x, y ?? r * 0.75, z], angle: hasard() * 3, t: t0, de: [0, 0.7, 0], couleur: c || ['#3f6b35', '#4a7a3c', '#567f3a'][Math.floor(hasard() * 3)] });
  for (let i = 0; i < 6; i++) touffe(1.25 + i * 0.46, 3.62 + (i % 2) * 0.12, 0.3, null, 0.8 + i * 0.06); for (let i = 0; i < 4; i++) touffe(4.75, 0.6 - i * 0.42, 0.26, null, 1 + i * 0.05);
  for (let i = 0; i < 9; i++) touffe(0.78 + (i % 2) * 0.13, 4.15 + i * 0.27, 0.13, 0.14, 1.1 + i * 0.05, ['#ffd65a', '#e8738a', '#f4f1e8'][i % 3]);
  for (const [x, y, z, r] of [[-5.45, 1.75, 3.2, 0.85], [-5.0, 2.15, 3.35, 0.66], [-5.75, 2.35, 3.0, 0.7], [-5.35, 2.75, 3.2, 0.55]]) touffe(x, z, r, y, 1.35 + y * 0.08); touffe(3.9, 5, 0.42, null, 1.3); touffe(4.4, 4.7, 0.3, null, 1.35);
  lot(mat('#ffffff', { roughness: 1, flatShading: true }), feuilles, new T.IcosahedronGeometry(1, 1)); poser([0.2, 1.5, 0.2], [-5.45, 0.75, 3.2], M.bois, 1.2, [0, 1, 0]);
  propre = null;
  const debuts = Object.fromEntries(ETAPES.filter(s => s.duree).map(s => [s.metier, s])), horloge = e => { const s = debuts[e]; return Math.max(0, Math.min(s.v - s.u, u - s.u)); };
  function planter() { const x = adouci(borner((horloge('paysager') - 0.2) / 1)); gazon.visible = x > 0; if (x) gazon.scale.set(x, 1, x); }
  function eclairer() { const e = horloge('electricite'); const on = borner((e - 1.75) / 0.25); ampoule.emissiveIntensity = 1.6 * on; plafonnier.intensity = 2.5 * borner(horloge('plomberie') / 1) + 4 * on; }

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

  // La caméra montre toujours la maison au complet. Elle tourne très lentement, dans un seul sens, et s'approche à peine de chaque service
  // Une prise de vue : élévation, distance, puis le point regardé (x, y, z)
  const LARGE = [0.234, 25.7, 0, 2.45, 0];
  const VUES = {
    toiture: [0.31, 23, 0.2, 2.9, 0], entretoit: [0.35, 23.5, 0, 2.8, 0], fenetres: [0.21, 22.5, 0.4, 2.4, 0], maconnerie: [0.21, 22.5, 0.5, 2.7, 0], revetement: [0.21, 22.5, 0, 2.5, 0],
    excavation: [0.36, 22.5, -0.6, 1.2, 0], gouttieres: [0.23, 21.5, 0.8, 2.5, 0.4], pavage: [0.3, 20.5, -0.8, 1.7, 1.2], paysager: [0.29, 24, 0, 2.1, 0],
    // Dedans : on entre par la porte, l'angle est fixe et la vue plus large (les trois derniers chiffres)
    plomberie: [0.07, 4.75, 1.1, S + 1.2, -2.5, 1, -0.23, 1.62], electricite: [0.05, 4.7, 1.35, S + 1.3, -2.5, 1, -0.27, 1.58], cuisine: [0.08, 4.8, 1.3, S + 1.18, -2.5, 1, -0.25, 1.6],
    peinture: [0.21, 22.5, 0.3, 2.5, 0], climatisation: [0.22, 22, 0.8, 2.3, 0], epoxy: [0.24, 22, -0.6, 2.2, 0], cloture: [0.26, 24.5, 0, 2.3, 0]
  };
  const prises = [{ u: INTRO - 0.9, v: LARGE }, ...ETAPES.filter(s => s.metier).map(s => ({ u: s.u - 0.5, v: VUES[s.metier] })), { u: DUREE - 2.6, v: LARGE }];
  const melange = (p, q, x) => p.map((v, i) => v + (q[i] - v) * x);
  const plein = v => v.length > 5 ? v : [...v, 0, 0, 1];
  // L'angle suit la lente rotation dehors ; dedans, il vise le fond de la pièce
  const cadrer = (angle, [e, r, x, y, z, w, fixe, f]) => [angle * (1 - w) + fixe * w, e, r, x, y, z, f, w];
  function vue() {
    let p = melange(plein([0.15, 13.2, 0, 1.7, 3.6]), plein([0.14, 11.6, 0, 1.75, 3]), adouci(borner(u / (INTRO - 0.9))));
    for (const s of prises) { if (u <= s.u) break; p = melange(p, plein(s.v), adouci(borner((u - s.u) / 2))); }
    return cadrer(0.5 + 0.2 * adouci(borner((u - INTRO) / (DUREE - INTRO))), p);
  }

  // Une ligne relie chaque service à sa place sur la maison. Elle arrive avec son étape et reste jusqu'à la fin
  const ANCRES = {
    toiture: surToit(-1.6, 0.6, 0.2, 1), entretoit: surToit(-1.1, 2.3, 0.2, 1), fenetres: [L / 2 + 0.1, S + 1.6, 0.35], maconnerie: [chx, chh - 0.5, chz + 0.45], revetement: [-0.87, S + 1.75, P / 2 + 0.1],
    peinture: [L / 2 + 0.1, haut + 0.55, 0.5], climatisation: [cx, 1.05, cz], epoxy: [GX - 0.3, S + 0.05, GZ + 0.5], excavation: [4.3, 0.05, 3.3], plomberie: [0, S + 1.7, P / 2 + 0.1], electricite: [L / 2 + 0.15, S + 1.5, -1.75], cuisine: [1.75, S + 1.7, P / 2 + 0.1], gouttieres: [L / 2 + 0.3, haut - 0.33, 3.5], pavage: [GX + 0.7, 0.08, 6.1], paysager: [-5.5, 2.2, 3.3], cloture: [5.9, 1.1, -1.05]
  };
  const etroit = matchMedia('(max-width: 920px)'), SVG = 'http://www.w3.org/2000/svg', scene2 = services.parentElement, point = new T.Vector3();
  const reperes = [...services.querySelectorAll('[data-metier]')].map(b => {
    const g = document.createElementNS(SVG, 'g'), ligne = document.createElementNS(SVG, 'polyline'), rond = document.createElementNS(SVG, 'circle');
    ligne.setAttribute('pathLength', '1'); rond.setAttribute('r', '4.5'); g.append(ligne, rond); traits.append(g);
    return { b, g, ligne, rond, s: ETAPES.find(s => s.metier === b.dataset.metier), ancre: ANCRES[b.dataset.metier], la: false, x: 0, y: 0, l: 0, h: 0 };
  });
  function mesurer() { for (const r of reperes) { const a = r.b.getBoundingClientRect(), o = scene2.getBoundingClientRect(); r.x = a.left - o.left; r.y = a.top - o.top; r.l = a.width; r.h = a.height; } }
  function reperer() {
    const l = cadre.clientWidth, h = cadre.clientHeight, dx = cadre.offsetLeft, dy = cadre.offsetTop, milieu = scene2.clientWidth / 2;
    const dedans = posee[7] > 0.25; traits.classList.toggle('dedans', dedans);
    for (const r of reperes) {
      if (!r.la && u >= r.s.u + 0.15) { r.la = true; r.b.classList.add('la'); r.g.classList.add('la'); }
      const ici = u >= r.s.u && u < r.s.v; r.b.classList.toggle('ici', ici); r.g.classList.toggle('ici', ici); r.g.classList.toggle('choisi', choisi === r.s.metier);
      if (!r.la || dedans) continue; // de l'intérieur, les lignes n'ont plus de sens
      point.set(...r.ancre).project(camera);
      const x = (dx + (point.x + 1) / 2 * l).toFixed(1), y = (dy + (1 - point.y) / 2 * h).toFixed(1), cy = r.y + r.h / 2, gauche = r.x < milieu;
      r.ligne.setAttribute('points', etroit.matches ? `${r.x + r.l / 2},${cy < dy ? r.y + r.h - 8 : r.y + 8} ${x},${y}` : gauche ? `${r.x + r.l},${cy} ${r.x + r.l + 26},${cy} ${x},${y}` : `${r.x},${cy} ${r.x - 26},${cy} ${x},${y}`);
      r.rond.setAttribute('cx', x); r.rond.setAttribute('cy', y);
    }
  }

  let zoom = 1; // plus grand à l'intérieur ; dehors, toute la maison reste visible dans un cadre étroit
  function ouvrir() { camera.fov = 2 * Math.atan(Math.tan(T.MathUtils.degToRad(13.5)) * Math.max(1, 1.28 / camera.aspect) * zoom) * 180 / Math.PI; camera.updateProjectionMatrix(); }
  let u = 0, t = 0, posee = null, depart = null, reste = 0, choisi = null, vitrine = 0; // u : temps du film ; t : avancement du chantier ; vitrine : toit ouvert à la demande
  function dessiner() {
    t = chantier(u);
    posee = vue(); if (choisi) posee = cadrer(posee[7] ? 0.7 : posee[0], plein(VUES[choisi])); if (reste > 0) posee = melange(depart, posee, adouci(1 - reste)); // après un clic, la caméra glisse sans sauter
    for (const p of pieces) {
      const x = Math.min(1, Math.max(0, ((p.e ? horloge(p.e) : t) - p.t) / 0.55));
      p.m.visible = x > 0;
      if (x > 0) p.m.position.copy(p.base).addScaledVector(p.de, 1 - doux(x));
    }
    for (const b of bandes) { const x = borner(((b.e ? horloge(b.e) : t) - b.t) / b.d); b.m.visible = x > 0; if (x > 0 && b.x !== x) { b.x = x; b.m.scale.z = b.long * x; b.m.position.lerpVectors(b.a, b.b, x / 2); } }
    entree.rotation.y = 1.75 * adouci(borner((posee[7] - 0.35) / 0.4));
    for (const o of lots) {
      const { m, morceaux } = o, t = o.e ? horloge(o.e) : chantier(u), vu = Math.min(o.a, Math.max(o.de, t)); // rien à refaire avant et après son étape
      m.visible = t > o.de; if (vu === o.vu) continue; o.vu = vu;
      morceaux.forEach((p, i) => { const x = borner((t - p.t) / 0.45), k = 1 - doux(x); lieu.set(p.pos[0] + p.de[0] * k, p.pos[1] + p.de[1] * k, p.pos[2] + p.de[2] * k); m.setMatrixAt(i, mx.compose(lieu, p.q, x > 0 ? p.e : rien)); });
      m.instanceMatrix.needsUpdate = true;
    }
    visite(); creuser(); peindre(); couler(); isoler(); paver(); planter(); eclairer();
    M.vitre.emissiveIntensity = 1.1 * borner((t - 16.7) / 0.9);
    pales.forEach((m, i) => { m.rotation.x = i * Math.PI / 3 + t * 5; });
    const [a, e, r, x, y, z, f] = posee; if (f !== zoom) { zoom = f; ouvrir(); }
    camera.position.set(x + Math.sin(a) * Math.cos(e) * r, y + Math.sin(e) * r, z + Math.cos(a) * Math.cos(e) * r); camera.lookAt(x, y, z);
    rendu.render(scene, camera); reperer();
  }

  // Le temps n'avance que si la maison est à l'écran ; il part quand on en voit au moins la moitié
  let visible = false, commence = false, image = 0, avant = 0;
  function avancer(ici) {
    image = 0;
    const dt = Math.min(0.1, Math.max(0, ici - avant) / 1000); avant = ici;
    const but = choisi === 'entretoit' ? 1 : 0; reste = Math.max(0, reste - dt / 1.6); vitrine += Math.max(-dt / 0.8, Math.min(dt / 0.8, but - vitrine)); u = Math.min(DUREE, u + dt); dessiner();
    lancer();
  }
  function lancer() { if (!image && visible && !calme && (u < DUREE || reste > 0 || vitrine !== (choisi === 'entretoit' ? 1 : 0))) { image = requestAnimationFrame(avancer); } }
  function demarrer() { if (!image) avant = performance.now(); lancer(); }
  new IntersectionObserver(es => { const vu = es[es.length - 1].intersectionRatio; visible = vu >= (commence ? 0.15 : 0.5); if (visible) { commence = true; demarrer(); } else { cancelAnimationFrame(image); image = 0; } }, { threshold: [0, 0.15, 0.5] }).observe(cadre);
  new ResizeObserver(() => {
    const l = cadre.clientWidth, h = cadre.clientHeight; if (!l || !h) return;
    rendu.setSize(l, h, false); camera.aspect = l / h;
    ouvrir(); mesurer(); dessiner();
  }).observe(cadre);
  document.fonts?.ready.then(() => { mesurer(); dessiner(); });
  rendu.compileAsync?.(scene, camera).catch(() => {}); // tout est prêt d'avance : pas de saccade quand un nouveau matériau apparaît
  if (calme) u = DUREE;
  return {
    pieces: pieces.length, duree: DUREE, etapes: ETAPES,
    get temps() { return u; },
    // Le visiteur a choisi un service (ou l'a refermé). Pendant la construction, rien ne bouge : la caméra s'approche seulement une fois la maison finie
    choisir(metier) { if (u < DUREE) return; choisi = VUES[metier] ? metier : null; if (calme) { vitrine = choisi === 'entretoit' ? 1 : 0; dessiner(); return; } depart = posee; reste = 1; demarrer(); },
    aller(x) { u = x; reste = 0; dessiner(); }
  };
}
