// «Твой город» — сцена в стиле «Макет»: тёмная студия, матовые белые и графитовые дома, лайм только акцентом.
// Здесь только мир: свет, остров, здания, рост, камера. Экраны и тексты — в app.js, связь — window.CITY.
// Размер — по контейнеру приложения (.device), а не по окну: в браузере рядом стоит панель прототипа.
import * as THREE from './three.module.min.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { mergeGeometries } from './BufferGeometryUtils.js';
import { buildUni } from './unis.js';

const LIME = '#D4FF00', V3 = THREE.Vector3, PI = Math.PI;
const col = (h) => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const back = (u) => { u = clamp(u); const c = 1.55; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
const FONT = '-apple-system,"SF Pro Display",system-ui,Roboto,sans-serif';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- рендер и студия ---------- */
const canvas = document.getElementById('gl'), host = canvas.parentElement;
let VW = host.clientWidth || 400, VH = host.clientHeight || 800;
export const renderer = (() => { try { return new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { window.dispatchEvent(new Event('city-fail')); throw e; } })();
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 1, 260);
{
  const pm = new THREE.PMREMGenerator(renderer), st = new THREE.Scene(); st.background = col('#050506');
  const soft = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
  soft(14, 8, -8, 12, 7, '#ffffff', 3.2); soft(4, 11, 11, 5, -3, '#c4d4ff', 1.4); soft(12, 3, 0, 4, -13, '#ffffff', 0.7); soft(9, 2, 0, -5, 7, '#ffe0b4', 0.25);
  scene.environment = pm.fromScene(st, 0.03).texture;
}
const key = new THREE.SpotLight('#fff1dc', 0, 120, 0.46, 0.9, 2); key.position.set(-17, 32, 19); key.target.position.set(0, 0, -1);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04; key.shadow.radius = 4; key.shadow.camera.near = 14; key.shadow.camera.far = 64;
const rim = new THREE.DirectionalLight('#c9d8ff', 0), hemi = new THREE.HemisphereLight('#dde6ff', '#0c0c0c', 0); rim.position.set(14, 12, -16);
scene.add(key, key.target, rim, hemi);
const world = new THREE.Group(); scene.add(world);
let power = 0.14, powerTo = 0.14;

/* ---------- материалы ---------- */
const std = (c, r = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: r, ...o });
const phy = (c, r, cc, o = {}) => new THREE.MeshPhysicalMaterial({ color: col(c), roughness: r, clearcoat: cc, clearcoatRoughness: 0.2, ...o });
const M = {
  white: std('#e9e8e4'), gloss: phy('#f2f2ef', 0.25, 0.8), grey: std('#8d8f94', 0.7), graph: std('#303137', 0.55), dark: phy('#17181b', 0.32, 0.6),
  tile: std('#46484c', 0.85), slab: std('#303237', 0.8), lime: phy(LIME, 0.3, 0.7, { emissive: col(LIME), emissiveIntensity: 0.14 }),
  leaf: std('#b9bdb2', 0.9), leaf2: std('#a8c423', 0.85), warm: std('#1b1c1f', 0.35, { emissive: col('#ffc680'), emissiveIntensity: 1.7 }),
  dim: phy('#1c1e22', 0.2, 0.8), skin: std('#efe9e1'), wood: std('#c9a77a', 0.8)
};
const rb = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.05, h / 2.05, d / 2.05));
const cyl = (r, h, n = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
const mesh = (geo, mat, x, y, z, p) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
function roundRect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5); return s; }
const plate = (w, d, h, r, b = 0.03) => { const g = new THREE.ExtrudeGeometry(roundRect(w - b * 2, d - b * 2, r), { depth: h - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 14 }); g.rotateX(-PI / 2); g.translate(0, b, 0); return g; };
function sign(text, h, o = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = `800 92px ${FONT}`; g.font = f; const w = Math.ceil(g.measureText(text).width) + 64; c.width = w; c.height = 140;
  g.font = f; g.fillStyle = o.bg || '#f4f3ef'; g.beginPath(); g.roundRect(0, 0, w, 140, 26); g.fill(); g.fillStyle = o.ink || '#111'; g.textBaseline = 'middle'; g.fillText(text, 32, 74);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(h * w / 140, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, emissive: col('#fff'), emissiveMap: t, emissiveIntensity: 0.35 }));
}

/* ---------- остров: 4 × 6 участков и горы за городом ---------- */
const P = 3.1, COLS = 4, ROWS = 6, px = (c) => (c - (COLS - 1) / 2) * P, pz = (r) => (r - (ROWS - 1) / 2) * P + 1.2;
const W = COLS * P + 1.1, D = ROWS * P + 4.1;
{
  mesh(plate(W, D, 0.9, 1.7, 0.09), M.slab, 0, -0.9, -0.4, world);
  mesh(plate(W - 1.4, D - 1.4, 0.7, 1.5, 0.2), M.dark, 0, -1.55, -0.4, world);
  const e = mesh(plate(W + 0.05, D + 0.05, 0.05, 1.72, 0.01), std('#1a1c05', 0.4, { emissive: col(LIME), emissiveIntensity: 1 }), 0, -0.36, -0.4, world); e.castShadow = false;
  // разметка дорог
  const g = new THREE.BoxGeometry(0.3, 0.012, 0.035), pts = [];
  for (let r = 0; r <= ROWS; r++) for (let x = -W / 2 + 0.7; x < W / 2 - 0.5; x += 0.72) pts.push([x, pz(r) - P / 2, 0]);
  for (let c = 1; c < COLS; c++) for (let z = pz(0) - P / 2 + 0.36; z < pz(ROWS - 1) + P / 2; z += 0.72) pts.push([px(c) - P / 2, z, PI / 2]);
  const im = new THREE.InstancedMesh(g, std('#a5a7ad', 0.9), pts.length), m = new THREE.Matrix4();
  pts.forEach(([x, z, a], i) => { m.makeRotationY(a); m.setPosition(x, 0.006, z); im.setMatrixAt(i, m); }); world.add(im);
  // горы — Заилийский хребет одним силуэтом
  [[-5.1, 1.5, 1.9], [-3.3, 2.5, 2.2], [-1.2, 1.9, 2], [0.8, 3, 2.5], [3, 2.1, 2.1], [4.9, 1.4, 1.8]].forEach(([x, h, r], i) => {
    const z = -D / 2 + 1.05 + (i % 2) * 0.3, n = 5 + (i % 3), a = i * 0.7, b = mesh(new THREE.ConeGeometry(r, h, n), std('#5a5d66', 0.95, { flatShading: true }), x, h / 2, z, world); b.rotation.y = a;
    const k = mesh(new THREE.ConeGeometry(r * 0.41, h * 0.4, n), std('#efeeea', 0.8, { flatShading: true }), x, h * 0.805, z, world); k.rotation.y = a;
  });
}

/* ---------- строитель здания ---------- */
class Kit {
  constructor() { this.g = new THREE.Group(); this.lit = []; this.dim = []; this.drops = []; this.panes = []; this.spin = []; this.warm = M.warm.clone(); this.warm.emissiveIntensity = 0; this.glow = 0; this.glowTo = 0; }
  b(w, h, d, mat, x = 0, y = 0, z = 0, r) { return mesh(rb(w, h, d, r), mat, x, y + h / 2, z, this.g); }
  c(r, h, mat, x = 0, y = 0, z = 0, n, r2) { return mesh(cyl(r, h, n, r2), mat, x, y + h / 2, z, this.g); }
  m(geo, mat, x = 0, y = 0, z = 0) { return mesh(geo, mat, x, y, z, this.g); }
  drop(m) { m.userData.y = m.position.y; this.drops.push(m); return m; }
  // окна сеткой на гранях блока w × d
  win(w, h, d, x, y, z, nx, ny, o = {}) {
    const f = o.f || 'frlb', ww = o.w || (w / nx) * 0.52, wh = o.h || (h / ny) * 0.5, lit = o.lit ?? 0.62;
    const put = (gx, gy, gz, ry) => { const q = new THREE.BoxGeometry(ww, wh, 0.03); q.rotateY(ry); q.translate(gx, gy, gz); (rnd() < lit ? this.lit : this.dim).push(q); };
    for (let j = 0; j < ny; j++) {
      const gy = y + (j + 0.5) * h / ny;
      for (let i = 0; i < nx; i++) { const u = (i + 0.5) / nx - 0.5; if (f.includes('f')) put(x + u * w, gy, z + d / 2, 0); if (f.includes('b')) put(x + u * w, gy, z - d / 2, 0); }
      const nd = Math.max(1, Math.round(nx * d / w));
      for (let i = 0; i < nd; i++) { const u = (i + 0.5) / nd - 0.5; if (f.includes('r')) put(x + w / 2, gy, z + u * d, PI / 2); if (f.includes('l')) put(x - w / 2, gy, z + u * d, PI / 2); }
    }
  }
  done() { for (const [a, mat] of [[this.lit, this.warm], [this.dim, M.dim]]) if (a.length) { const q = new THREE.Mesh(mergeGeometries(a), mat); this.g.add(q); this.panes.push(q); a.forEach((x) => x.dispose()); } return this; }
}
const gable = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; };
function tree(k, x, z, s = 1, lime) { k.c(0.035 * s, 0.3 * s, M.wood, x, 0, z, 8); const t = k.m(new THREE.IcosahedronGeometry(0.24 * s, 2), lime ? M.leaf2 : M.leaf, x, 0.46 * s, z); t.scale.y = 1.15; return t; }
function cottage(k, s = 1, roof = M.graph) {
  k.b(1.35 * s, 0.85 * s, 1.15 * s, M.white, 0, 0, 0); const r = k.m(gable(1.62 * s, 0.68 * s, 1.36 * s), roof, 0, 0.87 * s, 0); k.drop(r);
  k.b(0.17 * s, 0.4 * s, 0.17 * s, M.white, 0.38 * s, 1.15 * s, -0.2 * s, 0.02); k.b(0.26 * s, 0.46 * s, 0.05, M.lime, -0.3 * s, 0, 0.58 * s, 0.02);
  k.win(0.8 * s, 0.6 * s, 1.15 * s, 0.24 * s, 0.2 * s, 0, 2, 1, { f: 'f', w: 0.24 * s, h: 0.28 * s, lit: 1 }); k.win(1.35 * s, 0.6 * s, 0.9 * s, 0, 0.2 * s, 0, 2, 1, { f: 'rl', w: 0.24 * s, h: 0.28 * s, lit: 1 });
}
const B = {
  home(k) { cottage(k, 1.15); tree(k, -0.98, 0.72, 0.9, 1); tree(k, 0.98, -0.75, 1.1); k.b(0.3, 0.03, 0.6, M.grey, -0.35, 0, 0.98, 0.01); },
  friend1(k) { cottage(k, 0.9, M.dark); tree(k, 0.85, 0.7, 0.8); }, friend2(k) { cottage(k, 0.9, M.grey); tree(k, -0.88, 0.6, 0.9, 1); }, friend3(k) { cottage(k, 0.9, M.graph); tree(k, 0.9, 0.55, 1); },
  // корпус вуза-партнёра: две башни с лаймовой гранью и чашей для огонька
  partner(k, n) { k.b(2.2, 0.16, 1.9, M.gloss); k.b(2, 0.6, 1.5, M.white, 0, 0.16, -0.1); k.win(1.9, 0.5, 1.5, 0, 0.2, -0.1, 6, 1, { lit: 0.95 }); for (const x of [-0.56, 0.56]) { const h = x < 0 ? 1.75 : 1.2; k.drop(k.b(0.72, h, 0.95, M.white, x, 0.76, -0.2)); k.win(0.64, h - 0.2, 0.95, x, 0.86, -0.2, 3, x < 0 ? 5 : 3, { lit: 0.9 }); k.drop(k.b(0.07, h + 0.12, 1.02, M.lime, x + (x < 0 ? -0.38 : 0.38), 0.76, -0.2, 0.02)); } k.drop(k.b(0.5, 0.1, 0.7, M.graph, 0, 1.55, -0.2)); k.drop(k.c(0.15, 0.14, M.graph, -0.56, 2.51, -0.2, 24, 0.24)); uniSign(k, n, 0.92); },
  it(k) { k.b(2.1, 0.55, 2, M.white); k.win(2, 0.4, 2, 0, 0.08, 0, 6, 1, { lit: 0.8 }); k.b(1.45, 3.3, 1.45, M.dark, 0, 0.55); k.win(1.4, 3.1, 1.45, 0, 0.68, 0, 5, 10, { lit: 0.55 }); k.drop(k.b(1.05, 0.16, 1.05, M.graph, 0, 3.85)); k.drop(k.c(0.035, 0.9, M.lime, 0.2, 4, 0, 10)); },
  biz(k) { k.b(2, 1.15, 1.8, M.white); k.win(1.9, 1, 1.8, 0, 0.08, 0, 6, 3); k.drop(k.b(1.45, 1.05, 1.35, M.white, 0, 1.15)); k.win(1.4, 0.9, 1.35, 0, 1.24, 0, 5, 3); k.drop(k.b(0.95, 0.8, 0.9, M.graph, 0, 2.2)); k.win(0.9, 0.65, 0.9, 0, 2.27, 0, 3, 2, { lit: 0.8 }); [0.22, 0.38, 0.6].forEach((h, i) => k.drop(k.b(0.17, h, 0.17, M.lime, -0.25 + i * 0.25, 3, 0, 0.02))); },
  law(k) { k.b(2.35, 0.13, 1.95, M.gloss); k.b(2.12, 0.13, 1.72, M.gloss, 0, 0.13); k.b(1.7, 1.05, 1.15, M.white, 0, 0.26, -0.18); for (let i = 0; i < 5; i++) k.drop(k.c(0.085, 1.05, M.gloss, -0.8 + i * 0.4, 0.26, 0.62, 18)); k.drop(k.b(2.05, 0.14, 1.7, M.white, 0, 1.31)); k.drop(k.m(gable(2.12, 0.55, 1.66), M.white, 0, 1.46, 0)); k.drop(k.m(new THREE.TorusGeometry(0.13, 0.035, 10, 28), M.lime, 0, 1.67, 0.88)); k.win(1.4, 0.8, 1.15, 0, 0.36, -0.18, 4, 1, { f: 'fb', lit: 1, h: 0.6 }); },
  med(k) { k.b(2, 1.35, 1.35, M.white, 0.1, 0, -0.25); k.win(1.9, 1.15, 1.35, 0.1, 0.12, -0.25, 6, 3, { lit: 0.7 }); k.drop(k.b(0.95, 2.35, 1.05, M.gloss, -0.6, 0, 0.1)); k.win(0.85, 1.5, 1.05, -0.6, 0.15, 0.1, 3, 4, { f: 'rlb', lit: 0.7 }); k.drop(k.b(0.52, 0.17, 0.09, M.lime, -0.6, 1.72, 0.64, 0.02)); k.drop(k.b(0.17, 0.52, 0.09, M.lime, -0.6, 1.545, 0.64, 0.02)); k.b(0.9, 0.07, 0.55, M.graph, 0.55, 0.52, 0.6); k.b(0.05, 0.52, 0.05, M.graph, 0.92, 0, 0.8); },
  art(k) { [[1.75, 0, M.white], [1.45, 0.42, M.dark], [1.15, 0.86, M.white]].forEach(([s, a, m], i) => { const b = k.drop(k.b(s, 0.78, s, m, -0.12, i * 0.78, -0.12)); b.rotation.y = a; }); k.win(1.4, 0.6, 1.75, -0.12, 0.1, -0.12, 3, 1, { f: 'frl', lit: 0.9 }); const t = k.drop(k.m(new THREE.TorusGeometry(0.34, 0.09, 16, 44), M.lime, 0.86, 0.45, 0.88)); t.rotation.y = 0.5; },
  edu(k) { k.b(2.3, 1.05, 1.1, M.white, 0, 0, -0.2); k.b(2.42, 0.1, 1.22, M.graph, 0, 1.05, -0.2); k.win(2.2, 0.95, 1.1, 0, 0.06, -0.2, 7, 2, { lit: 0.75 }); k.drop(k.b(0.74, 1.85, 0.74, M.gloss, 0, 0, 0.32)); k.drop(k.m(new THREE.ConeGeometry(0.6, 0.55, 4).rotateY(PI / 4), M.graph, 0, 2.12, 0.32)); const f = k.m(cyl(0.23, 0.05, 36).rotateX(PI / 2), M.dark, 0, 1.47, 0.7); f.castShadow = false; k.b(0.03, 0.17, 0.02, M.lime, 0, 1.46, 0.735, 0.005); k.b(0.13, 0.03, 0.02, M.lime, 0.05, 1.455, 0.735, 0.005); k.b(0.3, 0.5, 0.04, M.dark, 0, 0, 0.7, 0.02); },
  sci(k) { k.b(2.1, 0.7, 1.9, M.graph); k.win(2, 0.55, 1.9, 0, 0.06, 0, 6, 1, { lit: 0.8 }); k.drop(k.c(0.82, 0.62, M.white, -0.15, 0.7, 0, 48)); const d = k.drop(k.m(new THREE.SphereGeometry(0.82, 40, 22, 0, PI * 2, 0, PI / 2), M.gloss, -0.15, 1.32, 0)); k.drop(k.m(new THREE.TorusGeometry(0.83, 0.05, 10, 56).rotateX(PI / 2), M.lime, -0.15, 1.32, 0)); const s = k.m(new THREE.SphereGeometry(0.832, 12, 18, PI * 0.16, 0.34, 0.12, PI / 2 - 0.2), M.dim, -0.15, 1.32, 0); s.castShadow = false; const t = k.drop(k.m(cyl(0.12, 0.85, 20), M.graph, 0.1, 2.02, 0.42)); t.rotation.set(0.75, 0, -0.35); k.drop(k.c(0.03, 1.2, M.grey, 0.86, 0.7, -0.6, 8)); void d; },
  eng(k) { for (let f = 0; f < 3; f++) { k.drop(k.b(1.7, 0.09, 1.5, M.grey, 0.12, f * 0.72 + (f ? 0 : 0.02), 0.1, 0.02)); if (f < 2) for (const x of [-0.62, 0.12, 0.86]) for (const z of [-0.55, 0.75]) k.drop(k.b(0.09, 0.66, 0.09, M.white, x, f * 0.72 + 0.08, z, 0.01)); } k.drop(k.b(0.9, 0.6, 0.05, M.white, 0.45, 0.1, 0.84, 0.01)); k.b(0.3, 0.14, 0.3, M.graph, -0.95, 0, -0.85); k.b(0.13, 3.4, 0.13, M.white, -0.95, 0.1, -0.85, 0.02); const j = new THREE.Group(); j.position.set(-0.95, 3.42, -0.85); k.g.add(j); const a = mesh(rb(2.3, 0.1, 0.1, 0.02), M.lime, 0.72, 0, 0, j), c = mesh(rb(0.32, 0.22, 0.2, 0.03), M.graph, -0.5, -0.06, 0, j), l = mesh(new THREE.BoxGeometry(0.015, 1.1, 0.015), M.grey, 1.5, -0.55, 0, j), q = mesh(rb(0.24, 0.16, 0.24, 0.02), M.white, 1.5, -1.15, 0, j); [a, c, l, q].forEach((x) => (x.castShadow = false)); k.spin.push([j, 0.22, true]); },
  library(k, lvl = 2) { const pal = [M.white, M.dark, M.lime, M.graph, M.gloss, M.dark]; let y = 0; for (let i = 0; i < lvl; i++) { const h = 0.46, a = [0.05, -0.12, 0.1, -0.04, 0.14, -0.08][i], g = new THREE.Group(); g.position.y = y; g.rotation.y = a; k.g.add(g); mesh(rb(2.15, 0.055, 1.6, 0.02), pal[i], 0, 0.0275, 0, g); mesh(rb(2.15, 0.055, 1.6, 0.02), pal[i], 0, h - 0.0275, 0, g); mesh(rb(0.07, h, 1.6, 0.03), pal[i], -1.06, h / 2, 0, g); mesh(rb(2, h - 0.1, 1.46, 0.02), M.skin, 0.02, h / 2, 0, g); const w = []; for (let n = 0; n < 7; n++) { const q = new THREE.BoxGeometry(0.15, 0.2, 0.03); q.translate(-0.78 + n * 0.27, h / 2, 0.735); w.push(q); } for (let n = 0; n < 4; n++) { const q = new THREE.BoxGeometry(0.03, 0.2, 0.15); q.translate(1.025, h / 2, -0.5 + n * 0.33); w.push(q); } g.add(new THREE.Mesh(mergeGeometries(w), k.warm)); g.userData.y = y; k.drops.push(g); y += h; } const s = k.drop(k.m(new THREE.IcosahedronGeometry(0.13, 1), M.lime, 0.5, y + 0.2, 0.2)); k.spin.push([s, 0.8]); },
  uniA(k, n) { k.b(2.2, 0.95, 1.2, M.white, 0, 0, -0.15); k.win(2.1, 0.8, 1.2, 0, 0.1, -0.15, 7, 2, { lit: 0.7 }); k.drop(k.b(0.8, 2.1, 0.9, M.gloss, 0, 0, 0.05)); k.win(0.7, 1.15, 0.9, 0, 0.75, 0.05, 3, 3, { lit: 0.85 }); k.drop(k.b(0.95, 0.09, 1.05, M.graph, 0, 2.1, 0.05)); uniSign(k, n, 2.2); },
  uniB(k, n) { for (const s of [-1, 1]) { k.b(0.72, 1.5, 1.7, M.white, s * 0.76); k.win(0.65, 1.35, 1.7, s * 0.76, 0.08, 0, 2, 4, { lit: 0.7 }); } k.drop(k.b(1, 1.1, 0.9, M.dark, 0, 0, -0.35)); k.win(0.9, 1, 0.9, 0, 0.05, -0.35, 4, 3, { f: 'fb', lit: 0.9 }); k.drop(k.b(2.3, 0.1, 1.75, M.graph, 0, 1.5)); tree(k, 0, 0.55, 0.9, 1); uniSign(k, n, 1.62); },
  uniC(k, n) { k.b(2.2, 0.75, 1.7, M.white); k.win(2.1, 0.6, 1.7, 0, 0.08, 0, 7, 1, { lit: 0.75 }); k.drop(k.b(1.7, 0.7, 1.3, M.dark, 0.1, 0.75, -0.05)); k.win(1.6, 0.6, 1.3, 0.1, 0.8, -0.05, 6, 1, { lit: 0.9, h: 0.4 }); k.drop(k.c(0.5, 0.5, M.gloss, -0.3, 1.45, 0, 40)); uniSign(k, n, 1.98); },
  stadium(k) { const L = 5.35, H = 2.45, s = roundRect(L, H, H / 2 - 0.01), h = roundRect(L - 0.75, H - 0.75, (H - 0.75) / 2 - 0.01); s.holes.push(new THREE.Path(h.getPoints(20))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 26 }); g.rotateX(-PI / 2); k.m(g, M.white, 0, 0.03, 0); k.m(plate(L - 0.8, H - 0.8, 0.08, (H - 0.8) / 2 - 0.05), M.graph); const f = k.m(plate(2.5, 0.78, 0.03, 0.12, 0.008), M.leaf2, 0, 0.08, 0); f.castShadow = false; const ln = k.m(new THREE.TorusGeometry(0.17, 0.012, 6, 32).rotateX(PI / 2), M.white, 0, 0.115, 0); ln.castShadow = false; for (const x of [-2.2, 2.2]) for (const z of [-0.98, 0.98]) { k.drop(k.c(0.03, 1.4, M.grey, x, 0.3, z, 8)); const l = k.drop(k.b(0.34, 0.2, 0.06, M.dark, x, 1.65, z, 0.02)); l.rotation.y = x > 0 ? -0.9 : 0.9; const q = new THREE.BoxGeometry(0.28, 0.14, 0.03); q.rotateY((x > 0 ? -0.9 : 0.9) + (z > 0 ? PI : 0)); q.translate(x * 0.985, 1.75, z * 0.955); k.lit.push(q); } },
  kiosk(k) { k.b(1.6, 1, 1, M.white, 0, 0, -0.35); k.b(1.75, 0.1, 1.15, M.graph, 0, 1, -0.35); for (let i = 0; i < 7; i++) { const a = k.drop(k.b(0.228, 0.035, 0.5, i % 2 ? M.dark : M.gloss, -0.684 + i * 0.228, 0.8, 0.32, 0.01)); a.rotation.x = 0.45; } k.win(1.2, 0.6, 1, 0, 0.12, -0.35, 2, 1, { f: 'f', lit: 1, h: 0.42 }); k.drop(k.b(0.5, 0.5, 0.06, M.lime, 0, 1.18, -0.2, 0.06)); [[-0.6, 0.85], [0.6, 0.9]].forEach(([x, z]) => { k.c(0.2, 0.03, M.white, x, 0.24, z, 24); k.c(0.02, 0.75, M.grey, x, 0, z, 8); k.drop(k.m(new THREE.ConeGeometry(0.4, 0.2, 8), M.white, x, 0.82, z)); }); },
  park(k) { const w = k.m(plate(1.15, 0.8, 0.04, 0.36, 0.01), phy('#30343c', 0.06, 1), -0.35, 0, 0.45); w.castShadow = false; [[-0.9, -0.85, 1.35], [-0.2, -0.95, 1.1, 1], [0.55, -0.8, 1.5], [0.98, -0.1, 1.1], [0.35, -0.25, 0.9, 1], [-0.95, -0.15, 1], [0.95, 0.75, 1.25, 1], [0.45, 0.95, 0.8], [-1.02, 0.98, 0.8, 1]].forEach(([x, z, s, l]) => k.drop(tree(k, x, z, s, l))); k.b(0.5, 0.05, 0.16, M.wood, 0.45, 0.14, 0.4, 0.01); k.b(0.05, 0.14, 0.14, M.graph, 0.27, 0, 0.4, 0.01); k.b(0.05, 0.14, 0.14, M.graph, 0.63, 0, 0.4, 0.01); },
  stage(k) { k.b(2.1, 0.22, 1.3, M.dark, 0, 0, -0.35); const a = k.drop(k.m(new THREE.TorusGeometry(0.98, 0.07, 12, 44, PI), M.white, 0, 0.22, -0.72)); void a; k.drop(k.m(new THREE.TorusGeometry(0.98, 0.07, 12, 44, PI), M.white, 0, 0.22, -0.12)); k.drop(k.b(1.35, 0.68, 0.06, M.lime, 0, 0.32, -0.82, 0.03)); for (const x of [-0.85, 0.85]) { k.drop(k.b(0.26, 0.62, 0.26, M.graph, x, 0.22, 0.12, 0.03)); } for (let i = 0; i < 13; i++) { const x = -0.95 + (i % 7) * 0.31 + (i > 6 ? 0.15 : 0), z = i > 6 ? 0.98 : 0.66; k.c(0.06, 0.18, i % 4 ? M.white : M.lime, x, 0, z, 12); k.m(new THREE.SphereGeometry(0.06, 12, 10), M.skin, x, 0.25, z); } for (let i = 0; i < 9; i++) { const u = PI * (i + 0.5) / 9, q = new THREE.SphereGeometry(0.045, 8, 6); q.translate(Math.cos(u) * 0.98, 0.22 + Math.sin(u) * 0.98, -0.03); k.lit.push(q); } },
  global(k) { k.c(0.75, 0.16, M.graph, 0, 0, 0, 40); k.c(0.12, 0.35, M.white, 0, 0.16, 0, 16); const g = new THREE.Group(); g.position.y = 1.42; k.g.add(g); mesh(new THREE.SphereGeometry(0.86, 40, 28), M.dark, 0, 0, 0, g); for (const r of [0, PI / 3, PI * 2 / 3]) { const t = mesh(new THREE.TorusGeometry(0.875, 0.014, 6, 64), M.white, 0, 0, 0, g); t.rotation.y = r; } for (const [y, r] of [[0, 0.875], [0.44, 0.76], [-0.44, 0.76]]) { const t = mesh(new THREE.TorusGeometry(r, 0.014, 6, 64).rotateX(PI / 2), M.white, 0, y, 0, g); void t; } [[0.4, 0.5], [1.5, 0.1], [2.6, 0.7], [4, 0.3]].forEach(([a, u]) => { const y = u * 0.86, q = Math.sqrt(0.7396 - y * y); mesh(new THREE.SphereGeometry(0.065, 12, 10), M.lime, Math.cos(a) * q * 1.03, y, Math.sin(a) * q * 1.03, g); }); g.userData.y = 1.42; k.drops.push(g); k.spin.push([g, 0.25]); },
  creator(k) { k.b(2, 0.12, 2, M.white, 0, 0, 0, 0.04); const p = new THREE.Group(); p.position.set(0.25, 0.1, 0.05); p.rotation.set(0.12, 0.3, -0.26); k.g.add(p); mesh(cyl(0.26, 2.1, 6), M.lime, 0, 1.45, 0, p); mesh(new THREE.ConeGeometry(0.26, 0.42, 6).rotateX(PI), M.wood, 0, 0.2, 0, p); mesh(new THREE.ConeGeometry(0.09, 0.15, 6).rotateX(PI), M.dark, 0, 0.065, 0, p); mesh(cyl(0.27, 0.16, 24), M.graph, 0, 2.55, 0, p); mesh(cyl(0.25, 0.22, 24), M.white, 0, 2.72, 0, p); p.userData.y = 0.1; k.drops.push(p); const c = k.drop(k.b(0.95, 0.75, 0.06, M.gloss, -0.52, 0.32, -0.45, 0.02)); c.rotation.set(-0.15, 0.35, 0); const q = k.m(new THREE.TorusGeometry(0.17, 0.05, 10, 30), M.dark, -0.5, 0.7, -0.4); q.rotation.set(-0.15, 0.35, 0); }
};
function uniSign(k, n, y) { const s = sign(n || 'Вуз', 0.36); s.position.set(0, y + 0.24, 0.55); s.userData.y = s.position.y; k.g.add(s); k.drops.push(s); }

/* ---------- участки ---------- */
export const PLOTS = { sci: [0, 0], it: [1, 0], biz: [2, 0], eng: [3, 0], uniA: [0, 1], law: [1, 1], med: [2, 1], art: [3, 1], uniB: [0, 2], library: [1, 2], home: [2, 2], edu: [3, 2], uniC: [0, 3], stadium: [1.5, 3], kiosk: [3, 3], global: [0, 4], park: [1, 4], stage: [2, 4], creator: [3, 4], partner: [0, 5], friend1: [1, 5], friend2: [2, 5], friend3: [3, 5] };
const tiles = {}, cross = [];
for (const [id, [c, r]] of Object.entries(PLOTS)) {
  const wide = id === 'stadium', t = mesh(plate(wide ? 2.5 + P : 2.5, 2.5, 0.07, 0.34, 0.02), M.tile.clone(), px(c), -0.06, pz(r), world); t.castShadow = false; tiles[id] = t; t.userData.lift = 0;
  const p = new THREE.Group(); p.position.set(px(c), 0.03, pz(r)); world.add(p); for (const a of [PI / 2, PI / 6, -PI / 6]) { const q = mesh(rb(0.34, 0.012, 0.05, 0.005), M.grey, 0, 0, 0, p); q.rotation.y = a; q.castShadow = false; } tiles[id].userData.mark = p; cross.push(p);
}
export const city = new Map();
const BIG = 1.13, anims = []; let dirty = 3;
const focusPos = (id) => { const [c, r] = PLOTS[id]; return new V3(px(c), 0, pz(r)); };
const live = [];

const UNI_PLOTS = new Set(['uniA', 'uniB', 'uniC', 'partner']); // здесь стоят настоящие вузы — модели в unis.js
export function build(id, o = {}) {
  const old = city.get(id); if (old) { if (id === 'library' && o.lvl && o.lvl !== old.lvl) { world.remove(old.k.g); city.delete(id); } else { if (o.on) light(id, true); return old; } }
  const k = new Kit(); if (!(UNI_PLOTS.has(id) && buildUni(k, o.arg, sign, id === 'partner'))) B[id](k, o.arg ?? o.lvl); k.done(); k.g.position.copy(focusPos(id)); k.g.position.y = 0.05; world.add(k.g); k.g.traverse((m) => (m.userData.plot = id));
  const e = { id, k, sz: o.size || 1, lvl: o.lvl, t: calm ? 9 : -(o.delay || 0), dead: false }; city.set(id, e); k.g.visible = false; k.glowTo = o.on === false ? 0.12 : 1; anims.push(e); return e;
}
// пока смены не было, здание стоит маленьким и тёмным; прошёл — вырастает
export function grow(id, sz) { const e = city.get(id); if (!e || Math.abs(e.sz - sz) < 0.01) return; e.sz = sz; if (calm) { e.k.g.scale.setScalar(BIG * sz); dirty = 2; return; } if (!anims.includes(e)) { e.t = 0.3; puff(e.k.g.position, 1); anims.push(e); } }
export function bump(id) { const e = city.get(id); if (!e || calm || anims.includes(e)) return; e.t = 0.42; puff(e.k.g.position, id === 'stadium' ? 1.6 : 0.9); anims.push(e); }
export const light = (id, on) => { const e = city.get(id); if (e) e.k.glowTo = on ? 1 : 0.12; };
export function demolish(id, delay = 0) { const e = city.get(id); if (!e) return; city.delete(id); e.dead = true; e.t = -delay; anims.push(e); }
function stepAnim(e, dt) {
  e.t += dt; if (e.t < 0) return true; const g = e.k.g, G = BIG * e.sz; dirty = Math.max(dirty, 2);
  if (e.dead) { const u = clamp(e.t / 0.35); g.scale.set(G - u * 0.3, Math.max(0.001, G * (1 - ease(u))), G - u * 0.3); if (u >= 1) { world.remove(g); return false; } return true; }
  if (!g.visible) { g.visible = true; if (!calm) puff(g.position, e.id === 'stadium' ? 1.8 : 1); }
  const u = e.t / 0.75, s = back(u); g.scale.set(G * (0.72 + 0.28 * s), Math.max(0.001, G * s), G * (0.72 + 0.28 * s));
  e.k.drops.forEach((m, i) => { const v = clamp((e.t - 0.28 - i * 0.055) / 0.42); m.visible = v > 0; m.position.y = m.userData.y + (1 - ease(v)) ** 2 * 2.1; });
  { const on = e.t > 0.55 + e.k.drops.length * 0.055; e.k.panes.forEach((m) => (m.visible = on)); }
  if (e.t > 0.95 + e.k.drops.length * 0.055) { g.scale.setScalar(G); e.k.drops.forEach((m) => { m.position.y = m.userData.y; m.visible = true; }); return false; } return true;
}
/* пыль и волна при постройке */
const puffs = [], pGeo = new THREE.IcosahedronGeometry(0.12, 1), pMat = std('#d9d8d3', 1), wGeo = new THREE.RingGeometry(0.94, 1, 56).rotateX(-PI / 2);
function puff(p, k) {
  const g = new THREE.Group(); g.position.copy(p); world.add(g); const a = [];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(pGeo, pMat), q = i / 12 * PI * 2; g.add(m); a.push([m, Math.cos(q) * k, Math.sin(q), 0.6 + rnd() * 0.8]); }
  const w = new THREE.Mesh(wGeo, new THREE.MeshBasicMaterial({ color: col(LIME), transparent: true, depthWrite: false })); w.position.y = 0.05; g.add(w); puffs.push({ g, a, w, t: 0, k });
}

/* ---------- Ава ---------- */
const avas = [];
async function avaTex(arch, o) {
  const svg = window.VibeHeroes.figure(arch, o).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="592" height="800" '), img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
  const s = document.createElement('canvas'), c = document.createElement('canvas'); s.width = c.width = 700; s.height = c.height = 900; const sg = s.getContext('2d'), g = c.getContext('2d');
  sg.drawImage(img, 54, 56, 592, 800); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#f1f0ec'; sg.fillRect(0, 0, 700, 900);
  for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; g.drawImage(s, Math.cos(a) * 20, Math.sin(a) * 20); } g.drawImage(s, 0, 0); g.drawImage(img, 54, 56, 592, 800);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function makeAva(h) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.778, h), new THREE.MeshStandardMaterial({ alphaTest: 0.5, side: 2, roughness: 0.65, emissive: col('#fff'), emissiveIntensity: 0.42 })); m.position.y = h / 2 + 0.05; m.castShadow = false; g.add(m); mesh(cyl(h * 0.2, 0.06, 32), M.lime, 0, 0.03, 0, g); g.visible = false; world.add(g); const a = { g, m, h, t: 9 }; avas.push(a); return a; }
const ava = makeAva(2.35), runner = makeAva(1.25); ava.g.position.set(px(2) - 1.45, 0.05, pz(2) + 1.35);
export async function hero(arch, o = {}, jump = true) { const t = await avaTex(arch, o); ava.m.material.map = ava.m.material.emissiveMap = t; ava.m.material.needsUpdate = true; ava.g.visible = true; if (jump) ava.t = 0; }
export const heroOff = () => (ava.g.visible = false);
export async function runnerOn(arch) { if (!arch) { runner.g.visible = false; return; } runner.m.material.map = runner.m.material.emissiveMap = await avaTex(arch, { emo: 'joy', pose: 'cheer' }); runner.m.material.needsUpdate = true; runner.g.visible = true; }

/* ---------- жизнь: машины, самолёт, люди ---------- */
const cars = []; const laps = [[1, 1, 3, 3], [0, 0, 4, 6], [1, 0, 2, 5], [2, 1, 4, 4]];
laps.forEach(([c0, r0, c1, r1], i) => { const g = new THREE.Group(); world.add(g); g.visible = false; const m = [M.gloss, M.lime, M.graph, M.gloss][i]; [mesh(rb(0.44, 0.14, 0.22, 0.05), m, 0, 0.1, 0, g), mesh(rb(0.24, 0.12, 0.19, 0.04), M.dim, -0.02, 0.21, 0, g)].forEach((x) => (x.castShadow = false)); const x0 = px(c0) - P / 2, x1 = px(c1) - P / 2, z0 = pz(r0) - P / 2, z1 = pz(r1) - P / 2, L = 2 * (x1 - x0 + z1 - z0); cars.push({ g, x0: Math.max(x0, -W / 2 + 0.3), x1: Math.min(x1, W / 2 - 0.3), z0, z1, L, s: i * 5, v: 1.1 + i * 0.22 }); });
export const traffic = (n) => cars.forEach((c, i) => (c.g.visible = i < n));
function moveCar(c, dt) { c.s = (c.s + c.v * dt); const a = c.x1 - c.x0, b = c.z1 - c.z0, L = 2 * (a + b); let s = c.s % L, o = 0.13; const g = c.g; if (s < a) { g.position.set(c.x0 + s, 0, c.z0 + o); g.rotation.y = 0; } else if ((s -= a) < b) { g.position.set(c.x1 - o, 0, c.z0 + s); g.rotation.y = -PI / 2; } else if ((s -= b) < a) { g.position.set(c.x1 - s, 0, c.z1 - o); g.rotation.y = PI; } else { s -= a; g.position.set(c.x0 + o, 0, c.z1 - s); g.rotation.y = PI / 2; } }
const planes = [0, 1, 2].map((i) => { const g = new THREE.Group(); [mesh(new THREE.CapsuleGeometry(0.14, 0.75, 6, 16).rotateZ(PI / 2), M.gloss, 0, 0, 0, g), mesh(rb(0.24, 0.035, 1.35, 0.015), M.gloss, 0.02, 0, 0, g), mesh(rb(0.16, 0.3, 0.03, 0.01), M.lime, -0.45, 0.17, 0, g), mesh(rb(0.13, 0.03, 0.5, 0.01), M.gloss, -0.45, 0.04, 0, g)].forEach((m) => (m.castShadow = false)); g.visible = false; world.add(g); return g; });
export const air = (n) => planes.forEach((p, i) => (p.visible = i < n));
const people = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.055, 0.15, 4, 10), M.white, 26); people.count = 0; people.frustumCulled = false; world.add(people);
const walk = Array.from({ length: 26 }, (_, i) => ({ r: 1 + (i * 5) % 5, x: rnd() * 11, v: (rnd() < 0.5 ? -1 : 1) * (0.22 + rnd() * 0.2), o: rnd() < 0.5 ? -0.24 : 0.24 })); export const crowd = (n) => (people.count = n);

/* ---------- вайб города: семь характеров ---------- */
export const MOODS = {
  aktivist: { city: 'Город-фест', line: 'Гирлянды, сцена и толпа до ночи', tint: '#ffb870', plots: ['stage'], cars: 2, crowd: 26, air: 0 },
  starter: { city: 'Город-стартап', line: 'Движение, вывески и огни в офисах', tint: '#e6ecff', plots: ['kiosk'], cars: 4, crowd: 16, air: 0 },
  akadem: { city: 'Город-кампус', line: 'Фонари, книги и свет в окнах допоздна', tint: '#ffdcae', plots: ['library'], cars: 1, crowd: 12, air: 0 },
  creator: { city: 'Арт-квартал', line: 'Каждый угол — чья-то идея', tint: '#ffd2cc', plots: ['creator'], cars: 1, crowd: 14, air: 0 },
  sport: { city: 'Город-стадион', line: 'Дорожка вокруг города и старт в семь утра', tint: '#f1ffd2', plots: ['stadium'], cars: 1, crowd: 20, air: 0 },
  global: { city: 'Город-аэропорт', line: 'Рейсы, языки и люди отовсюду', tint: '#b9d2ff', plots: ['global'], cars: 2, crowd: 18, air: 3 },
  chill: { city: 'Город-парк', line: 'Деревья, пруд и никто не спешит', tint: '#eaffe0', plots: ['park'], cars: 0, crowd: 8, air: 0 }
};
let decor = null, tintTo = col('#fff1dc');
export function mood(arch) {
  if (decor) { live.push({ g: decor, t: 0, out: true }); decor = null; } if (!arch) { traffic(0); air(0); crowd(0); tintTo = col('#fff1dc'); return; }
  const m = MOODS[arch]; tintTo = col(m.tint); traffic(m.cars); air(m.air); crowd(m.crowd);
  const k = new Kit(), g = k.g, X = [], add = (geo, mat, x, y, z) => { const q = mesh(geo, mat, x, y, z, g); q.castShadow = false; return q; }; for (let c = 1; c < COLS; c++) for (let r = 1; r < ROWS; r++) X.push([px(c) - P / 2, pz(r) - P / 2, c, r]);
  const glow = M.warm, dot = new THREE.SphereGeometry(0.085, 10, 8);
  if (arch === 'aktivist') { const pg = cyl(0.028, 1.7, 8); X.forEach(([x, z]) => add(pg, M.grey, x + 0.24, 0.85, z + 0.24)); const bulbs = []; X.forEach(([x, z, c, r]) => { [[1, 0], [0, 1]].forEach(([a, b]) => { if (c + a >= COLS || r + b >= ROWS) return; for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8, q = dot.clone(); q.translate(x + 0.24 + a * P * u, 1.68 - Math.sin(u * PI) * 0.4, z + 0.24 + b * P * u); bulbs.push(q); } }); }); g.add(new THREE.Mesh(mergeGeometries(bulbs), glow)); }
  if (arch === 'starter') X.filter((_, i) => i % 2 === 0).forEach(([x, z], i) => { add(cyl(0.04, 1.5, 8), M.graph, x + 0.24, 0.75, z + 0.24); const s = add(rb(1.05, 0.6, 0.07, 0.04), i % 3 ? M.gloss : M.lime, x + 0.24, 1.7, z + 0.24); s.rotation.y = 0.4; });
  if (arch === 'akadem') { const l = []; X.forEach(([x, z]) => { add(cyl(0.03, 1.1, 8), M.grey, x + 0.23, 0.55, z + 0.23); const q = new THREE.SphereGeometry(0.14, 14, 12); q.translate(x + 0.23, 1.2, z + 0.23); l.push(q); }); g.add(new THREE.Mesh(mergeGeometries(l), glow)); }
  if (arch === 'creator') X.forEach(([x, z], i) => { const s = add([new THREE.TorusKnotGeometry(0.14, 0.045, 48, 8), new THREE.ConeGeometry(0.17, 0.4, 4), new THREE.TorusGeometry(0.17, 0.055, 10, 26), rb(0.26, 0.26, 0.26, 0.02)][i % 4], [M.lime, M.white, M.gloss, M.graph][(i * 3) % 4], x + 0.1, 0.55, z + 0.1); s.scale.setScalar(1.9); s.rotation.set(0.4, i, 0.2); k.spin.push([s, 0.3]); });
  if (arch === 'sport') { const s = roundRect(W - 0.12, ROWS * P + 0.95, 1.6), h = roundRect(W - 0.62, ROWS * P + 0.45, 1.36); s.holes.push(new THREE.Path(h.getPoints(16))); add(new THREE.ShapeGeometry(s, 20).rotateX(-PI / 2), std('#93ad18', 0.9), 0, 0.012, 1.2); for (let i = 0; i < 7; i++) { const q = add(new THREE.CapsuleGeometry(0.07, 0.18, 4, 10), i % 3 ? M.white : M.lime, 0, 0.2, 0); q.userData.run = i / 7; (g.userData.runs ||= []).push(q); } }
  if (arch === 'global') X.forEach(([x, z], i) => { add(cyl(0.03, 1.8, 8), M.grey, x + 0.24, 0.9, z + 0.24); add(rb(0.75, 0.44, 0.03, 0.01), [M.white, M.lime, M.gloss][i % 3], x + 0.63, 1.55, z + 0.24); });
  if (arch === 'chill') X.forEach(([x, z], i) => [[0.28, 0.28], [-0.28, 0.28], [0.28, -0.28], [-0.28, -0.28], [0, 1.3], [1.3, 0]].forEach(([a, b], j) => { const h = 0.24 + ((i * 3 + j) % 4) * 0.05; add(cyl(0.035, 0.36, 6), M.wood, x + a, 0.18, z + b); add(new THREE.IcosahedronGeometry(h, 2), (i + j) % 2 ? M.leaf : M.leaf2, x + a, 0.36 + h * 0.8, z + b); }));
  g.userData.spin = k.spin; world.add(g); decor = g; live.push({ g, t: 0 }); dirty = 3;
}

/* ---------- мэтч: луч от дома к вузу ---------- */
const beams = [];
export function beam(id, delay = 0) {
  const a = focusPos('home').setY(1.7), b = focusPos(id).setY(2.2), m = a.clone().lerp(b, 0.5); m.y += 2.3 + a.distanceTo(b) * 0.12; const c = new THREE.QuadraticBezierCurve3(a, m, b), g = new THREE.TubeGeometry(c, 60, 0.035, 8), t = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col(LIME), transparent: true })), s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: col(LIME) })); g.setDrawRange(0, 0); s.visible = false; world.add(t, s); beams.push({ c, t, s, u: -delay, n: g.index.count, id });
}
export const clearBeams = () => beams.splice(0).forEach((b) => world.remove(b.t, b.s));

/* ---------- знак партнёра: подсветка участка, живой огонёк, мягкий луч ---------- */
const TOP = { partner: [-0.56, 2.72, -0.2], uniA: [0, 2.3, 0.05], uniB: [-0.75, 1.72, -0.5], uniC: [-0.3, 2.08, 0] };
let mark = null;
export function beacon(id) {
  if (mark && mark.id === id) return; if (mark) { world.remove(mark.g); tiles[mark.id].material.emissive.set('#000'); mark = null; } if (!id) return;
  const g = new THREE.Group(), [x, y, z] = (city.get(id) && city.get(id).k.top) || TOP[id] || [0, 2.4, 0]; g.position.copy(focusPos(id)); world.add(g);
  const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 4; c.height = 128; const l = q.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, '#000'); l.addColorStop(0.5, '#4a4a4a'); l.addColorStop(1, '#ffffff'); q.fillStyle = l; q.fillRect(0, 0, 4, 128);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.2, 7.4, 32, 1, true), new THREE.MeshBasicMaterial({ color: col(LIME), alphaMap: new THREE.CanvasTexture(c), transparent: true, opacity: 0.3, depthWrite: false, side: 2, blending: THREE.AdditiveBlending })); beam.position.set(x * BIG, y * BIG + 3.8, z * BIG); g.add(beam);
  const drop = [[0, 0], [0.13, 0.05], [0.17, 0.16], [0.13, 0.31], [0.05, 0.48], [0, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)), fl = new THREE.Group(); fl.position.set(x * BIG, y * BIG, z * BIG); g.add(fl);
  [[1, LIME], [0.58, '#ffffff']].forEach(([k, h]) => { const m = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(drop).getPoints(14), 20), new THREE.MeshBasicMaterial({ color: col(h) })); m.scale.setScalar(k); m.position.y = k < 1 ? 0.02 : 0; m.renderOrder = k < 1 ? 1 : 0; if (k < 1) m.material.depthTest = false; fl.add(m); });
  const ring = new THREE.Mesh(wGeo, new THREE.MeshBasicMaterial({ color: col(LIME), transparent: true, depthWrite: false })); ring.position.y = 0.09; g.add(ring);
  tiles[id].material.emissive.set(LIME); tiles[id].material.emissiveIntensity = 0.32; g.visible = false; mark = { id, g, beam, fl, ring };
}

/* ---------- камера ---------- */
const HOME = { az: 0.42, el: 0.8, x: 0, y: 0.4, z: 0.5, k: 1 }, cam = { az: -0.5, el: 0.3, x: 0, y: 0, z: 0, k: 1.9 }, goal = { ...cam };
let sway = 0, uiH = 0, uiNow = 0, topH = 0, topNow = 0, idle = 0, swing = 0, speed = 2.2;
// сколько экрана снизу занято панелью и сколько сверху — шапкой: город стоит по центру того, что осталось
export const setUI = (h, t = 0) => { uiH = h; topH = t; };
export const viewAll = (o = {}) => { Object.assign(goal, HOME, o); speed = o.speed || 2.2; };
export const viewPlot = (id, k = 0.55, o = {}) => { const p = focusPos(id); Object.assign(goal, HOME, { x: p.x * 0.85, y: 0.9, z: p.z * 0.92, k, el: 0.6 }, o); speed = o.speed || 2.4; };
export const orbit = (on) => (swing = on ? 1 : 0);
const ptr = new Map(); let pinch = null, moved = 0; export let onPick = null; export const pick = (f) => (onPick = f); 
/* осмотр на весь экран: один палец крутит, два приближают к месту между пальцами, двигают и поворачивают.
   Выбранное здание становится осью вращения, соседи, которые его заслоняют, приседают */
export let free = false, focusId = null, onFocus = null, onPinch = null; let spinV = 0, moveT = 0, twist = 0, pinched = false;
export const pinchDo = (f) => (onPinch = f);
let tapFree = null; export const setFree = (v, f, t) => { free = !!v; onFocus = free ? f || null : null; tapFree = free ? t || null : null; spinV = 0; if (!free) focusId = null; };
const TAN = Math.tan(camera.fov * PI / 360);
const fit = () => { const vis = Math.max(240, VH - uiNow - topNow); return Math.max(7.5 / (TAN * camera.aspect), 10.6 / (TAN * vis / VH)); };
const lim = () => (free ? [0.12, 1.3, 0.12, 1.5] : [0.35, 1.5, 0.32, 1.3]);
function tall(e) { if (!e.h || e.hs !== e.sz) { const b = new THREE.Box3().setFromObject(e.k.g); e.h = Math.max(0.6, Math.min(6, b.max.y)); e.hs = e.sz; } return e.h; }
export function focus(id, o = {}) {
  const e = city.get(id); if (!e) return; focusId = id; spinV = 0; const p = focusPos(id), h = tall(e), wide = id === 'stadium' ? 5.6 : 3.5, vis = Math.max(240, VH - uiH - topH);
  goal.x = p.x; goal.z = p.z; goal.y = h * 0.45; speed = o.speed || 3;
  if (!o.keep) { goal.az = cam.az + Math.atan2(Math.sin(0.5 - cam.az), Math.cos(0.5 - cam.az)); // встаём лицом к фасаду коротким путём
    goal.k = clamp(Math.max(wide / (2 * TAN * camera.aspect), h * 1.35 / (2 * TAN * vis / VH)) / fit(), 0.12, 1); goal.el = 0.42; }
}
export const zoomBy = (f) => { const [a, b] = lim(); goal.k = clamp(goal.k * f, a, b); speed = 5; if (free) settle(); };
export const unfocus = () => { focusId = null; spinV = 0; viewAll({ az: goal.az, k: 1.12, speed: 2.6 }); };
/* пальцы отпустили: близко — осью становится ближайшее здание, далеко — снова весь город */
function settle() {
  if (goal.k > 0.72) { if (focusId) { focusId = null; if (onFocus) onFocus(null); } goal.y = 0.4; return; }
  let best = null, bd = 2.4; for (const [id] of city) { const p = focusPos(id), d = Math.hypot(p.x - goal.x, p.z - goal.z); if (d < bd) { bd = d; best = id; } }
  if (best && best !== focusId) { focus(best, { keep: true, speed: 4 }); if (onFocus) onFocus(best); } else if (best) focus(best, { keep: true, speed: 4 });
}
/* сдвиг на экране → сдвиг по земле */
const ground = (x, y) => { const u = 2 * fit() * goal.k * TAN / VH, c = Math.cos(goal.az), s = Math.sin(goal.az), up = 1 / Math.max(0.35, Math.sin(goal.el)); return [u * (x * c + y * up * s), u * (y * up * c - x * s)]; };
const hands = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
function duck(dt) {
  const turn = Math.atan2(Math.sin(cam.az), Math.cos(cam.az)); for (const e of city.values()) if (e.k.name) e.k.name.rotation.y = free ? turn : e.k.name.rotation.y * 0.9;
  if (mark) { const near = free ? clamp((0.75 - cam.k) / 0.4) : 0; mark.fl.scale.multiplyScalar(1 - near * 0.6); mark.beam.visible = near < 0.6; }
  const f = free && focusId ? city.get(focusId) : null, cx = camera.position.x - cam.x, cz = camera.position.z - cam.z, L2 = cx * cx + cz * cz || 1, L = Math.sqrt(L2);
  for (const e of city.values()) {
    let w = 0; if (f && e !== f && !anims.includes(e)) { const p = e.k.g.position, u = ((p.x - cam.x) * cx + (p.z - cam.z) * cz) / L2; if (u > 0.04 && u < 1.15) { const side = Math.abs((p.x - cam.x) * cz - (p.z - cam.z) * cx) / L, ray = cam.y * 0.4 + Math.max(0, u - 1.4 / L) * (camera.position.y - cam.y * 0.4); if (side < 2.5 && ray < tall(e)) w = 1; } }
    e.sq = e.sq || 0; if (Math.abs(w - e.sq) < 0.004) { if (!w && !e.sq) continue; e.sq = w; if (w && e.k.g.scale.y < BIG * e.sz * 0.1) continue; } else e.sq += (w - e.sq) * Math.min(1, dt * 7);
    if (!anims.includes(e)) { e.k.g.scale.y = BIG * e.sz * (1 - 0.93 * e.sq); dirty = Math.max(dirty, 1); }
  }
}
const at = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const ray = new THREE.Raycaster();
/* касания города. На главной сверху лежит прокручиваемый слой, поэтому те же обработчики вешаем и на прозрачное окно над листом:
   палец вбок крутит город, вверх-вниз листает страницу (touch-action: pan-y), короткое касание выбирает здание */
export function touch(el, tapFirst) {
  const flat = el !== canvas; ptr.clear(); pinch = null;
  el.addEventListener('pointerdown', (e) => { if (!ptr.size) { moved = 0; pinched = false; } ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = null; twist = 0; spinV = 0; idle = 0; if (!flat) try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
  el.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], [k0, k1, e0, e1] = lim(); moved += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, [e.clientX, e.clientY]); idle = 0;
    if (ptr.size > 2) return;
    if (ptr.size === 2) {
      const h = hands(); if (pinch) {
        const was = goal.k; goal.k = clamp(was * pinch.d / h.d, k0, k1); pinched = true; speed = 16;
        if (free) {
          const box = canvas.getBoundingClientRect(), mid = ground(h.x - box.left - VW / 2, h.y - box.top - VH / 2 + (uiNow - topNow) / 2), mv = ground(h.x - pinch.x, h.y - pinch.y), z = 1 - goal.k / was;
          goal.x = clamp(goal.x + mid[0] * z - mv[0], -5.6, 5.6); goal.z = clamp(goal.z + mid[1] * z - mv[1], -7.6, 10);
          let da = h.a - pinch.a; if (da > PI) da -= 2 * PI; if (da < -PI) da += 2 * PI; twist += da; if (Math.abs(twist) > 0.16) goal.az += da;
        }
      } pinch = h; return;
    }
    goal.az -= dx * 0.006; if (!flat) goal.el = clamp(goal.el + dy * 0.005, e0, e1); speed = free ? 16 : 9;
    if (free) { const n = performance.now(), v = -dx * 0.006 / Math.max(0.008, (n - moveT) / 1000); spinV = n - moveT < 80 ? spinV * 0.6 + clamp(v, -5, 5) * 0.4 : 0; moveT = n; }
  });
  const up = (e) => {
    const tap = ptr.has(e.pointerId) && moved < 10 && ptr.size === 1; ptr.delete(e.pointerId); pinch = null;
    if (!ptr.size && pinched) { pinched = false; spinV = 0; if (free) settle(); else if (onPinch) onPinch(); return; }
    if (free && performance.now() - moveT > 90) spinV = 0;
    const first = tapFirst || tapFree; if (!tap || e.type !== 'pointerup' || (first && first(e)) || !onPick) return;
    const [ax, ay] = at(e); ray.setFromCamera(new THREE.Vector2(ax / VW * 2 - 1, 1 - ay / VH * 2), camera);
    const h = ray.intersectObjects([...city.values()].map((c) => c.k.g), true)[0]; onPick(h ? h.object.userData.plot : null);
  };
  ['pointerup', 'pointercancel'].forEach((t) => el.addEventListener(t, up));
}
touch(canvas);
/* экран мог перерисоваться под пальцем: отпускание ловим и на окне, иначе касание «залипнет» */
['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, (e) => ptr.delete(e.pointerId)));
let wheelT = 0; canvas.addEventListener('wheel', (e) => { e.preventDefault(); const [a, b] = lim(); goal.k = clamp(goal.k * (1 + e.deltaY * 0.001), a, b); speed = 8; if (free) { clearTimeout(wheelT); wheelT = setTimeout(settle, 220); } }, { passive: false });
const tmp = new V3(); export function screenOf(id, low) { const e = city.get(id); tmp.copy(focusPos(id)); if (low) tmp.z += 1.25; tmp.y = low ? 0 : e ? 2.6 : 1; tmp.project(camera); return [(tmp.x + 1) / 2 * VW, (1 - tmp.y) / 2 * VH]; }

/* ---------- частицы вокруг острова ---------- */
let dust; { const n = 260, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (rnd() - 0.5) * 60; a[i * 3 + 1] = (rnd() - 0.35) * 34; a[i * 3 + 2] = (rnd() - 0.5) * 60; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#c9ccd2', size: 0.09, transparent: true, opacity: 0.5 })); scene.add(dust); }

/* ---------- запуск света: город просыпается ---------- */
let wake = -1; export function wakeUp() { powerTo = 1; wake = 0; } export const instantLight = () => { power = powerTo = 1; wake = 99; };
let dpr = Math.min(devicePixelRatio || 1, 2), slow = 0;
export const info = () => ({ dpr, shadows: renderer.shadowMap.enabled, VW, VH });
function size() { VW = host.clientWidth || VW; VH = host.clientHeight || VH; renderer.setPixelRatio(dpr); renderer.setSize(VW, VH, false); camera.aspect = VW / VH; dirty = 2; } new ResizeObserver(size).observe(host); size();
let last = performance.now(), T = 0;
export function step(dt, draw = true) {
  T += dt; power += (powerTo - power) * Math.min(1, dt * 1.6); key.intensity = 9400 * power; key.color.lerp(tintTo, Math.min(1, dt * 1.5)); rim.intensity = 2 * power; hemi.intensity = 0.75 * power; scene.environmentIntensity = 0.05 + 0.62 * power;
  if (wake >= 0 && wake < 6) { wake += dt; dirty = 2; } world.position.y = calm ? 0 : -(1 - ease(power)) * 1.2;
  for (const [id, t] of Object.entries(tiles)) { const [c, r] = PLOTS[id], has = city.has(id), w = clamp(wake * 2.2 - (Math.hypot(c - 2, r - 2)) * 0.45); t.userData.lift += ((has ? 1 : 0) - t.userData.lift) * Math.min(1, dt * 6); t.scale.setScalar(Math.max(0.001, back(w))); t.position.y = -0.06 + 0.05 * t.userData.lift; const m = t.userData.mark; m.scale.setScalar(Math.max(0.001, w * (1 - t.userData.lift))); }
  for (let i = anims.length - 1; i >= 0; i--) if (!stepAnim(anims[i], dt)) anims.splice(i, 1);
  for (const e of city.values()) { const k = e.k; k.glow += ((e.t > 0.7 ? k.glowTo : 0) - k.glow) * Math.min(1, dt * 2.2); k.warm.emissiveIntensity = k.glow * 1.7; for (const [m, v, sw] of k.spin) m.rotation.y = sw ? Math.sin(T * v) * 1.2 + 0.5 : m.rotation.y + v * dt; }
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt; const u = p.t / 0.95; if (u >= 1) { world.remove(p.g); p.w.material.dispose(); puffs.splice(i, 1); continue; } const e = 1 - (1 - u) ** 3; p.a.forEach(([m, x, z, s]) => { m.position.set(x * (0.7 + e * 1.35), 0.1 + e * 0.35 * s, z * (0.7 + e * 1.35)); m.scale.setScalar(s * (1 - u) ** 1.2 + 0.001); }); p.w.scale.setScalar(0.8 + e * 2.2 * p.k); p.w.material.opacity = (1 - u) * 0.9; }
  for (let i = live.length - 1; i >= 0; i--) { const l = live[i]; l.t += dt; const u = clamp(l.t / (l.out ? 0.35 : 0.8)); l.g.scale.y = Math.max(0.001, l.out ? 1 - u : back(u)); if (u >= 1) { if (l.out) world.remove(l.g); live.splice(i, 1); } }
  if (decor) { (decor.userData.spin || []).forEach(([m, v]) => (m.rotation.y += v * dt)); (decor.userData.runs || []).forEach((m) => { const a = W - 0.4, b = ROWS * P + 0.7, L = 2 * (a + b); let s = ((m.userData.run + T * 0.022) % 1) * L; const y = 0.18 + Math.abs(Math.sin(T * 9 + m.userData.run * 40)) * 0.07; if (s < a) m.position.set(-a / 2 + s, y, 1.2 - b / 2); else if ((s -= a) < b) m.position.set(a / 2, y, 1.2 - b / 2 + s); else if ((s -= b) < a) m.position.set(a / 2 - s, y, 1.2 + b / 2); else m.position.set(-a / 2, y, 1.2 + b / 2 - (s - a)); }); }
  cars.forEach((c) => c.g.visible && moveCar(c, dt)); planes.forEach((p, i) => { if (!p.visible) return; const a = T * 0.22 + i * 2.1, r = 8 + i * 1.3; p.position.set(Math.cos(a) * r, 5.6 + i * 0.9 + Math.sin(T * 0.6 + i) * 0.2, Math.sin(a) * r); p.rotation.set(0.28, -a - PI / 2, 0, 'YXZ'); });
  { const m = new THREE.Matrix4(); for (let i = 0; i < people.count; i++) { const w = walk[i]; w.x = (w.x + w.v * dt + 11.4) % 11.4; m.makeTranslation(w.x - 5.7, 0.14 + Math.abs(Math.sin(T * 6 + i)) * 0.025, pz(w.r) - P / 2 + w.o); people.setMatrixAt(i, m); } people.instanceMatrix.needsUpdate = true; }
  avas.forEach((a) => { if (!a.g.visible) return; a.t += dt; a.g.rotation.y = Math.atan2(camera.position.x - a.g.position.x, camera.position.z - a.g.position.z); const u = clamp(a.t / 0.7); a.m.position.y = a.h / 2 + 0.05 + (a.t < 0.7 ? Math.sin(u * PI) * 0.7 : Math.abs(Math.sin(T * 1.7)) * 0.03); });
  if (runner.g.visible) { const [c, r] = PLOTS.stadium, a = T * 0.9; runner.g.position.set(px(c) + Math.cos(a) * 1.95, 0.1, pz(r) + Math.sin(a) * 0.62); runner.m.position.y = 0.68 + Math.abs(Math.sin(T * 8)) * 0.08; }
  beams.forEach((b) => { b.u += dt / 0.9; if (b.u < 0) return; const u = ease(b.u); b.t.geometry.setDrawRange(0, Math.floor(b.n * u / 3) * 3); b.s.visible = true; b.s.position.copy(b.c.getPoint(b.u < 1 ? u : (b.u * 0.35) % 1)); b.t.material.opacity = b.u < 1 ? 1 : 0.55; });
  if (mark) { const e = city.get(mark.id), on = !!e && e.t > 1; mark.g.visible = on; if (on) { const f = 1 + Math.sin(T * 9) * 0.06 + Math.sin(T * 15.7) * 0.05; mark.fl.scale.set(1.75 / f, 1.75 * f, 1.75 / f); mark.fl.rotation.z = Math.sin(T * 5.3) * 0.07; mark.beam.material.opacity = 0.5 + Math.sin(T * 1.6) * 0.1; const u = calm ? 0.4 : (T * 0.32) % 1; mark.ring.scale.setScalar(1.25 + u * 0.7); mark.ring.material.opacity = (1 - u) * 0.75; } }
  dust.rotation.y += dt * 0.006;
  idle += dt; sway += ((swing && !ptr.size && idle > 1.2 && !calm ? 1 : 0) - sway) * Math.min(1, dt * 0.8); const az = cam.az + Math.sin(T * 0.22) * 0.3 * sway;
  if (free && !ptr.size && Math.abs(spinV) > 0.02) { goal.az += spinV * dt; spinV *= Math.exp(-dt * 3.6); }
  if (free && focusId && !ptr.size && idle > 2.2 && !calm) goal.az += dt * 0.2 * Math.min(1, (idle - 2.2) / 1.5); // витрина: здание само поворачивается
  const f = 1 - Math.exp(-dt * speed); for (const q in cam) cam[q] += (goal[q] - cam[q]) * f; uiNow += (uiH - uiNow) * (1 - Math.exp(-dt * 5)); topNow += (topH - topNow) * (1 - Math.exp(-dt * 5));
  const d = fit() * cam.k, ce = Math.cos(cam.el);
  camera.position.set(cam.x + Math.sin(az) * ce * d, cam.y + Math.sin(cam.el) * d, cam.z + Math.cos(az) * ce * d); camera.lookAt(cam.x, cam.y, cam.z); camera.far = d + 90; camera.near = Math.max(1, d - 60); camera.setViewOffset(VW, VH, 0, (uiNow - topNow) / 2, VW, VH); duck(dt);
  if (dirty > 0) { if (draw) { renderer.shadowMap.needsUpdate = true; dirty--; } } if (draw) renderer.render(scene, camera);
}
let hold = true; export const pause = (v) => { if (hold && !v) { last = performance.now(); dirty = 2; } hold = v; };
function loop(now) { const raw = (now - last) / 1000; last = now; if (!hold) { for (let left = Math.min(1.2, raw); left > 0; left -= 0.05) step(Math.min(0.05, left), left <= 0.05); // слабый телефон теряет кадры, а не темп
    if (raw > 0.032 && raw < 0.3) slow++; else slow = Math.max(0, slow - 0.5); if (slow > 50) { slow = 0; if (dpr > 1.5) { dpr = Math.max(1.5, dpr - 0.25); size(); } else if (key.castShadow) { key.castShadow = false; } else if (dpr > 1) { dpr = 1; size(); } } } if (!hold && frame) frame(); requestAnimationFrame(loop); }
export let frame = null; export const onFrame = (f) => (frame = f);
requestAnimationFrame(loop);
window.CITY = { setFree, focus, unfocus, zoomBy, pinchDo, look: () => ({ ...cam, focusId, goal: { ...goal } }), touch, build, grow, light, bump, demolish, hero, heroOff, runnerOn, traffic, air, crowd, MOODS, mood, beam, clearBeams, beacon, setUI, viewAll, viewPlot, orbit, pick, screenOf, wakeUp, instantLight, step, pause, onFrame, city, PLOTS, info, renderer };
window.dispatchEvent(new Event('city-ready'));
