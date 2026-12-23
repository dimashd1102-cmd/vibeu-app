// Здания вузов: у каждого свой узнаваемый силуэт по фото главного корпуса (решение основателя 23.12.2026).
// Макет, а не копия: пропорции и главные приметы — колонны, купол, шпиль, портал, цвет фасада.
// Всё собрано в несколько сеток на здание (геометрия слита по материалам), чтобы тянул слабый телефон.
import * as THREE from './three.module.min.js';
import { mergeGeometries } from './BufferGeometryUtils.js';

const PI = Math.PI;
/* короткое имя из data/universities.json (app.js убирает « University») → id */
const NAMES = { META: 'meta', NU: 'nu', 'КБТУ': 'kbtu', 'КазНУ': 'kaznu', Satbayev: 'satbayev', AITU: 'aitu', 'ЕНУ': 'enu', KIMEP: 'kimep', 'Нархоз': 'narxoz', ALT: 'alt', AlmaU: 'almau', DMUK: 'dmuk', 'Туран': 'turan', MNU: 'mnu', SDU: 'sdu', 'МУИТ': 'iitu', 'МУА': 'amu', 'КазНМУ': 'kaznmu', 'КазНПУ': 'kaznpu', 'КазНУИ': 'kaznui', 'КарУ им. Букетова': 'buketov', 'ЮКУ им. Ауэзова': 'auezov', 'ВКТУ': 'ektu' };
export const uniId = (n) => { const s = String(n || ''), t = s.split('|'); return (t[1] && MODELS[t[1]] ? t[1] : null) || NAMES[t[0]] || NAMES[t[0].replace(' University', '')] || (MODELS[t[0]] ? t[0] : null); };

const mats = {};
const tone = (c, r = 0.72) => (mats[c + r] ||= new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: r }));
const glassM = (c) => (mats['g' + c] ||= new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.16, metalness: 0.35 }));
const C = {
  sand: '#d9c8a4', cream: '#e8dec6', ochre: '#dba53a', brown: '#94796a', brick: '#74493b', pink: '#dfa995', white: '#ecebe6', conc: '#c9c7c0', grey: '#8d8f94', graph: '#34363c', black: '#1a1b1e',
  gold: '#c89a3c', copper: '#a8703a', red: '#c22a26', blue: '#2a5bb0', maroon: '#6d3f40', bronze: '#5b3a2a', sage: '#7da58c', mint: '#dfe8dc'
};
const GL = { blue: '#1f4f8c', deep: '#16305c', teal: '#1d5561', dark: '#20262e', green: '#2f7a68' };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* сборщик: складывает детали в стопки по материалам; part() — слой, который прилетает сверху при постройке */
class Lot {
  constructor(k) { this.k = k; this.a = new Map(); this.mx = new THREE.Matrix4(); this.walls = []; this.solid = []; this.seen = []; }
  add(geo, mat, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo; if (geo.index) geo.dispose(); g.clearGroups();
    if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); g.applyMatrix4(this.mx);
    if (typeof mat === 'string') mat = tone(mat); if (!this.a.has(mat)) this.a.set(mat, []); this.a.get(mat).push(g); return this;
  }
  at(x, y, z, ry, f) { const o = this.mx.clone(); this.mx.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); f(); this.mx.copy(o); return this; }
  box(w, h, d, m, x = 0, y = 0, z = 0, ry = 0) {
    const t = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).premultiply(this.mx); this.solid.push({ inv: t.clone().invert(), w: w / 2, h, d: d / 2 });
    if (h > 0.4 && w > 0.3 && d > 0.3) for (const [l, a, o] of [[w, 0, d / 2], [w, PI, d / 2], [d, PI / 2, w / 2], [d, -PI / 2, w / 2]]) this.walls.push({ m: t.clone().multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeTranslation(0, 0, o)), l, h });
    return this.add(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, ry);
  }
  cyl(r, h, m, x = 0, y = 0, z = 0, n = 14, r2 = r) { return this.add(new THREE.CylinderGeometry(r2, r, h, n), m, x, y + h / 2, z); }
  /* план [[x,z]…] поднять на высоту h */
  plan(p, h, m, y = 0) {
    if (h > 0.4) { let sq = 0; p.forEach(([x, z], i) => { const q = p[(i + 1) % p.length]; sq += x * q[1] - q[0] * z; }); p.forEach(([x, z], i) => { const q = p[(i + 1) % p.length], dx = q[0] - x, dz = q[1] - z, l = Math.hypot(dx, dz); if (l < 0.09) return; const a = Math.atan2(dz, -dx) + (sq > 0 ? 0 : PI); this.walls.push({ m: this.mx.clone().multiply(new THREE.Matrix4().makeRotationY(a).setPosition((x + q[0]) / 2, y, (z + q[1]) / 2)), l, h, arc: 1 }); }); }
    const s = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-PI / 2); return this.add(g, m, 0, y, 0); }
  /* профиль фасада [[x,y]…] толщиной d, передняя грань на z */
  face(p, d, m, x = 0, y = 0, z = 0) { const s = p instanceof THREE.Shape ? p : new THREE.Shape(p.map(([a, b]) => new THREE.Vector2(a, b))); return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }), m, x, y, z - d); }
  gable(w, h, d, m, x, y, z) { return this.face([[-w / 2, 0], [w / 2, 0], [0, h]], d, m, x, y, z); }
  /* окно или светящаяся панель; ry — куда смотрит */
  pane(w, h, x, y, z, ry = 0, lit = 0.6) { const g = new THREE.BoxGeometry(w, h, 0.03); g.rotateY(ry); g.translate(x, y, z); g.applyMatrix4(this.mx); this.seen.push(new THREE.Vector3(x, y, z).applyMatrix4(this.mx)); (rnd() < lit ? this.k.lit : this.k.dim).push(g); return this; }
  /* сетка окон на передней грани шириной w */
  wins(w, h, x, y, z, nx, ny, o = {}) { const ww = o.w || w / nx * 0.5, wh = o.h || h / ny * 0.55; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) this.pane(ww, wh, x + ((i + 0.5) / nx - 0.5) * w, y + (j + 0.5) * h / ny, z, 0, o.lit ?? 0.6); return this; }
  /* окна на боку: s = 1 — справа, −1 — слева */
  side(d, h, x, y, z, n, ny, o = {}) { for (let j = 0; j < ny; j++) for (let i = 0; i < n; i++) this.pane(o.w || d / n * 0.5, o.h || h / ny * 0.55, x, y + (j + 0.5) * h / ny, z + ((i + 0.5) / n - 0.5) * d, PI / 2, o.lit ?? 0.6); return this; }
  /* стеклянная стена: полотно, переплёт, часть ячеек светится */
  curtain(w, h, x, y, z, nx, ny, o = {}) {
    const m = o.mul || C.graph; this.box(w, h, 0.05, glassM(o.g || GL.blue), x, y, z - 0.025);
    for (let i = 0; i <= nx; i++) this.box(0.018, h, 0.02, m, x + (i / nx - 0.5) * w, y, z + 0.008); for (let j = 0; j <= ny; j++) this.box(w, 0.018, 0.02, m, x, y + j / ny * h - 0.009, z + 0.008);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (rnd() < (o.lit ?? 0.3)) this.pane(w / nx * 0.8, h / ny * 0.78, x + ((i + 0.5) / nx - 0.5) * w, y + (j + 0.5) * h / ny, z - 0.008, 0, 1); return this;
  }
  /* прямоугольник с полукруглым верхом */
  arch(w, h, d, m, x, y, z) { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, PI); s.closePath(); return this.face(s, d, m, x, y, z); }
  flag(x, y, z, h = 0.5) { this.cyl(0.012, h, C.grey, x, y, z, 6); return this.box(0.17, 0.09, 0.012, '#3fa9c4', x + 0.09, y + h - 0.1, z); }
  steps(w, d, x, z, n = 2, m = C.conc) { for (let i = 0; i < n; i++) this.box(w - i * 0.08, 0.05, d - i * 0.1, m, x, i * 0.05, z - i * 0.05); return this; }
  /* город можно обойти кругом: на глухих стенах, которых нет на фото, ставим спокойные окна.
     Стену пропускаем, если на ней уже есть окна или она закрыта соседним объёмом */
  around() {
    const v = new THREE.Vector3(), hid = (x, y, z, m) => [0.012, 0.05, 0.12].some((o) => { v.set(x, y, z + o).applyMatrix4(m); return this.solid.some((b) => { const q = v.clone().applyMatrix4(b.inv); return Math.abs(q.x) < b.w - 0.002 && Math.abs(q.z) < b.d - 0.002 && q.y > 0 && q.y < b.h; }); });
    const seen = this.seen.slice();
    for (const f of this.walls) {
      if (f.m.elements[10] > 0.9) continue; // лицевую сторону делали по фото: глухая — значит так и есть
      const inv = f.m.clone().invert(); if (seen.some((p) => { const q = p.clone().applyMatrix4(inv); return Math.abs(q.z) < 0.09 && Math.abs(q.x) < f.l / 2 && q.y > 0 && q.y < f.h; })) continue;
      const n = Math.max(1, Math.round((f.l - 0.06) / 0.27)), ny = Math.max(1, Math.round((f.h - 0.1) / 0.3)), sx = f.l / n, sy = (f.h - 0.08) / ny, w = Math.min(0.15, sx * 0.55), h = Math.min(0.17, sy * 0.56);
      for (let j = 0; j < ny; j++) for (let i = 0; i < n; i++) {
        const x = (i + 0.5 - n / 2) * sx, y = 0.05 + (j + 0.5) * sy; if ([[0, 0], [w / 2, 0], [-w / 2, 0], [0, h / 2], [0, -h / 2]].some(([a, b]) => hid(x + a, y + b, 0, f.m))) continue;
        const g = new THREE.BoxGeometry(w, h, 0.03); g.translate(x, y, 0); g.applyMatrix4(f.m); (rnd() < 0.42 ? this.k.lit : this.k.dim).push(g);
      }
    } return this;
  }
  part(drop = true) {
    const g = new THREE.Group(); for (const [m, l] of this.a) { const q = new THREE.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], m); q.castShadow = q.receiveShadow = true; g.add(q); } this.a.clear(); this.k.g.add(g);
    if (drop) { g.userData.y = 0; this.k.drops.push(g); } return this;
  }
}
const arcPlan = (cx, cz, r0, r1, a0, a1, n = 14) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.sin(a) * r1, cz + Math.cos(a) * r1]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.sin(a) * r0, cz + Math.cos(a) * r0]); } return p; };
/* рисованная вставка: мозаика, логотип */
function canvasMat(key, w, h, draw) { if (mats[key]) return mats[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (mats[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: new THREE.Color('#fff'), emissiveMap: t, emissiveIntensity: 0.18 })); }
function pic(k, mat, w, h, x, y, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.userData.y = y; k.g.add(m); k.drops.push(m); return m; }

/* Каждая модель: участок x ±1.05, z −1…0.8; спереди на z ≈ 1 стоит табличка с именем. Возвращает верх [x, y, z] — туда садится огонёк партнёра */
const MODELS = {
  // бежевый камень, башня со щитом, синяя полоса стекла, красный портал
  meta(u, k) {
    u.box(2.14, 1.42, 0.9, C.sand, 0, 0, -0.35).box(2.16, 0.3, 0.92, C.white, 0, 1.42, -0.35).box(2.2, 0.04, 0.96, C.conc, 0, 1.4, -0.35).box(2.2, 0.05, 0.96, C.white, 0, 1.72, -0.35).part(false);
    for (const x of [-0.95, -0.67, 0.62, 0.9]) { u.wins(0.25, 1.3, x, 0.08, 0.11, 2, 5, { w: 0.095, h: 0.14 }); u.box(0.035, 0.62, 0.03, C.red, x, 0.72, 0.105); u.wins(0.25, 0.2, x, 1.47, 0.12, 2, 1, { w: 0.095, h: 0.13 }); }
    u.side(0.8, 1.6, 1.08, 0.08, -0.35, 4, 6); u.wins(0.3, 0.25, -0.67, 0.05, 0.11, 1, 1);
    u.box(0.86, 2, 0.95, C.sand, 0, 0, -0.27).box(0.9, 0.05, 1, C.white, 0, 2, -0.27).box(0.74, 0.14, 0.8, C.conc, 0, 2.05, -0.27).box(0.9, 0.05, 1, C.white, 0, 2.19, -0.27).part();
    u.box(0.15, 1.42, 0.03, glassM(GL.deep), -0.2, 0.45, 0.215).box(0.035, 1.42, 0.05, C.ochre, -0.105, 0.45, 0.215); for (let i = 0; i < 9; i++) u.pane(0.12, 0.1, -0.2, 0.53 + i * 0.158, 0.225, 0, 0.5);
    u.box(1.02, 0.13, 0.34, C.red, -0.12, 0.36, 0.34).box(0.07, 0.38, 0.3, C.red, -0.59, 0, 0.34).box(0.07, 0.38, 0.3, C.red, 0.35, 0, 0.34).part();
    for (let i = 0; i < 4; i++) u.pane(0.17, 0.26, -0.42 + i * 0.2, 0.17, 0.215, 0, 1);
    const s = new THREE.Shape(); s.moveTo(-0.13, 0.17); s.lineTo(0.13, 0.17); s.lineTo(0.13, -0.05); s.quadraticCurveTo(0.12, -0.17, 0, -0.2); s.quadraticCurveTo(-0.12, -0.17, -0.13, -0.05); s.closePath();
    const w = s.clone(); u.face(s, 0.03, C.red, 0.17, 1.6, 0.24); u.box(0.05, 0.05, 0.012, C.white, 0.12, 1.62, 0.245).box(0.05, 0.05, 0.012, C.white, 0.21, 1.62, 0.245).box(0.05, 0.05, 0.012, C.white, 0.12, 1.53, 0.245).box(0.05, 0.05, 0.012, C.white, 0.21, 1.53, 0.245).part(); void w;
    return [0, 2.26, -0.27];
  },
  // белая ротонда с медным куполом и золотыми решётками, крылья с башенками
  nu(u) {
    for (const s of [-1, 1]) { u.box(0.56, 0.78, 0.55, C.white, s * 0.62, 0, -0.35).box(0.6, 0.06, 0.6, C.conc, s * 0.62, 0.78, -0.35); u.wins(0.5, 0.66, s * 0.62, 0.08, -0.07, 4, 3, { lit: 0.7 }); u.box(0.32, 0.92, 0.72, C.white, s * 0.92, 0, -0.32).box(0.36, 0.06, 0.76, C.conc, s * 0.92, 0.92, -0.32); u.box(0.18, 0.7, 0.03, glassM(GL.blue), s * 0.92, 0.1, 0.045); u.add(new THREE.SphereGeometry(0.15, 18, 8, 0, PI * 2, 0, PI / 2), C.copper, s * 0.92, 0.98, -0.32); }
    u.side(0.6, 0.8, 1.085, 0.08, -0.32, 3, 3); u.cyl(0.66, 0.08, C.conc, 0, 0, -0.1, 36).part(false);
    u.cyl(0.5, 1.02, C.white, 0, 0.08, -0.1, 36); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.4; if (i < 8) u.box(0.17, 0.44, 0.03, tone(C.gold, 0.4), Math.sin(a + 0.2) * 0.505, 0.52, -0.1 + Math.cos(a + 0.2) * 0.505, a + 0.2); if (i < 8) u.pane(0.14, 0.26, Math.sin(a + 0.2) * 0.51, 0.27, -0.1 + Math.cos(a + 0.2) * 0.51, a + 0.2, 1); u.cyl(0.042, 1, C.white, Math.sin(a) * 0.58, 0.08, -0.1 + Math.cos(a) * 0.58, 10); } u.part();
    u.cyl(0.67, 0.2, C.white, 0, 1.08, -0.1, 40).cyl(0.7, 0.04, C.conc, 0, 1.28, -0.1, 40).cyl(0.47, 0.1, C.white, 0, 1.32, -0.1, 32).part();
    const d = new THREE.SphereGeometry(0.44, 32, 12, 0, PI * 2, 0, PI / 2); d.scale(1, 0.85, 1); u.add(d, tone(C.copper, 0.38), 0, 1.42, -0.1); u.cyl(0.05, 0.08, C.gold, 0, 1.78, -0.1, 12).cyl(0.012, 0.3, C.gold, 0, 1.84, -0.1, 6).part();
    return [0, 2.1, -0.1];
  },
  // бывший Дом правительства: белая колоннада во весь фасад и тяжёлый карниз
  kbtu(u) {
    u.box(2.12, 0.98, 1.05, C.sand, 0, 0, -0.42).box(2.18, 0.07, 1.11, C.brown, 0, 0.98, -0.42); for (const s of [-1, 1]) u.wins(0.28, 0.86, s * 0.89, 0.06, 0.11, 2, 4, { w: 0.075, h: 0.12 }); u.side(0.95, 0.86, 1.065, 0.06, -0.42, 6, 4, { w: 0.075, h: 0.12 }); u.steps(1.75, 0.36, 0, 0.58, 3).part(false);
    u.box(1.42, 1.24, 0.9, C.sand, 0, 0, -0.22).box(0.17, 1.24, 0.28, C.sand, -0.7, 0, 0.32).box(0.17, 1.24, 0.28, C.sand, 0.7, 0, 0.32); u.wins(1.16, 1, 0, 0.16, 0.235, 8, 4, { w: 0.06, h: 0.13, lit: 0.8 }); u.part();
    for (let i = 0; i < 8; i++) u.cyl(0.045, 1, C.white, -0.54 + i * 0.154, 0.15, 0.4, 12).box(0.12, 0.06, 0.12, C.cream, -0.54 + i * 0.154, 1.13, 0.4); u.part();
    u.box(1.6, 0.14, 0.95, C.sand, 0, 1.19, 0).box(1.7, 0.07, 1.05, C.brown, 0, 1.33, 0).box(1.5, 0.11, 0.85, C.sand, 0, 1.4, -0.02).part(); u.flag(0, 1.5, -0.1, 0.5).part();
    return [0, 1.6, -0.3];
  },
  // ректорат: белая башня с золотым орнаментом, низкие корпуса по бокам
  kaznu(u) {
    u.box(0.78, 0.62, 0.8, C.cream, -0.7, 0, -0.4).box(0.82, 0.05, 0.84, C.gold, -0.7, 0.62, -0.4).box(0.62, 0.42, 0.03, '#2b6f9e', -0.7, 0.12, 0.015).add(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 20), C.white, -0.52, 0.33, 0.035, 0, PI / 2);
    u.box(0.82, 0.55, 0.55, C.white, 0.7, 0, -0.5).box(0.86, 0.04, 0.6, C.conc, 0.7, 0.55, -0.5); u.wins(0.72, 0.5, 0.7, 0.04, -0.22, 6, 3, { lit: 0.7 }); u.side(0.5, 0.5, 1.115, 0.04, -0.5, 3, 3).part(false);
    const H = 2.75; u.box(0.86, H, 0.56, C.white, 0, 0, -0.15).box(0.1, H + 0.1, 0.62, C.white, -0.45, 0, -0.15).box(0.1, H + 0.1, 0.62, C.white, 0.45, 0, -0.15); for (const s of [-1, 1]) { u.box(0.045, H - 0.1, 0.02, C.gold, s * 0.45, 0.1, 0.17); u.box(0.02, H - 0.1, 0.06, C.gold, s * 0.505, 0.1, 0.09).box(0.02, H - 0.1, 0.06, C.gold, s * 0.505, 0.1, -0.39); } u.side(0.3, 2.3, 0.505, 0.3, -0.15, 1, 11, { w: 0.09, h: 0.09 }); u.part();
    for (let j = 0; j < 12; j++) { u.box(0.78, 0.035, 0.09, C.white, 0, 0.42 + j * 0.165, 0.17); for (let i = 0; i < 6; i++) u.pane(0.085, 0.085, -0.31 + i * 0.124, 0.51 + j * 0.165, 0.135, 0, 0.55); } for (let i = 0; i < 7; i++) u.box(0.022, 1.98, 0.08, C.brown, -0.372 + i * 0.124, 0.42, 0.165);
    u.box(0.78, 0.26, 0.05, C.gold, 0, 2.43, 0.16); for (let i = 0; i < 3; i++) u.box(0.17, 0.17, 0.03, C.brown, -0.24 + i * 0.24, 2.475, 0.185); u.part();
    u.box(0.9, 0.06, 0.4, C.conc, 0, 0.32, 0.34).box(0.05, 0.32, 0.05, C.white, -0.36, 0, 0.48).box(0.05, 0.32, 0.05, C.white, 0.36, 0, 0.48); u.wins(0.7, 0.28, 0, 0.02, 0.14, 4, 1, { lit: 1, h: 0.22 }); u.part();
    return [0, 2.88, -0.15];
  },
  // длинная пластина с глубокими ячейками и острый стеклянный вход
  satbayev(u) {
    const H = 1.62, z = -0.3, nx = 17, ny = 9, w = 1.86; u.box(2.16, H, 0.4, C.conc, 0, 0, z).box(0.14, H + 0.06, 0.52, C.white, -1.03, 0, z).box(0.14, H + 0.06, 0.52, C.white, 1.03, 0, z).box(2.2, 0.07, 0.5, C.white, 0, H, z).part(false);
    for (let j = 0; j <= ny; j++) u.box(w + 0.05, 0.035, 0.1, C.white, 0, 0.14 + j * 0.16, z + 0.24); for (let i = 0; i <= nx; i++) u.box(0.028, 1.44, 0.13, C.white, (i / nx - 0.5) * w, 0.14, z + 0.25); u.wins(w, 1.44, 0, 0.14, z + 0.2, nx, ny, { w: 0.05, h: 0.07, lit: 0.55 }); u.part();
    u.box(1.2, 0.3, 0.34, C.white, 0, 0, 0.12).box(1.26, 0.04, 0.4, C.conc, 0, 0.3, 0.12); u.wins(1.1, 0.26, 0, 0.02, 0.295, 8, 1, { h: 0.17, lit: 0.9 }); for (const s of [-1, 1]) u.box(0.16, 0.52, 0.16, C.white, s * 0.23, 0, 0.36);
    u.face([[-0.16, 0], [0.16, 0], [0.16, 0.42], [0, 0.72], [-0.16, 0.42]], 0.18, glassM(GL.green), 0, 0, 0.44).box(0.02, 0.7, 0.02, C.white, 0, 0, 0.445).box(0.32, 0.02, 0.02, C.white, 0, 0.4, 0.445).part();
    u.box(1.5, 0.07, 0.03, C.blue, 0, H + 0.12, z + 0.18); for (let i = 0; i < 9; i++) u.box(0.012, 0.13, 0.012, C.grey, -0.68 + i * 0.17, H + 0.05, z + 0.16); u.part();
    return [0, 1.85, -0.3];
  },
  // корпус ЭКСПО: дуга из стекла под широким белым навесом
  aitu(u) {
    const cx = 0, cz = 1.75, A = 0.44, fl = 3; u.plan(arcPlan(cx, cz, 2.05, 2.62, PI - A, PI + A), 1.42, glassM(GL.teal)).part(false);
    for (let f = 0; f <= fl; f++) u.plan(arcPlan(cx, cz, 2.02, 2.64, PI - A - 0.01, PI + A + 0.01), 0.045, C.white, f * 0.46); const n = 14; for (let i = 0; i <= n; i++) { const a = PI - A + 2 * A * i / n; u.box(0.02, 1.4, 0.03, C.grey, cx + Math.sin(a) * 2.04, 0, cz + Math.cos(a) * 2.04, a); } for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const a = PI - A + 2 * A * (i + 0.5) / n; u.pane(0.105, 0.3, cx + Math.sin(a) * 2.045, 0.25 + f * 0.46, cz + Math.cos(a) * 2.045, a, 0.5); } u.part();
    // стеклянный вход со «схемой»
    u.box(0.74, 1.12, 0.5, glassM(GL.deep), -0.42, 0, 0.02).box(0.78, 0.05, 0.54, C.white, -0.42, 1.12, 0.02); const L = '#58c6d8'; for (const [w, h, x, y] of [[0.22, 0.016, -0.62, 0.3], [0.016, 0.24, -0.51, 0.3], [0.17, 0.016, -0.43, 0.54], [0.016, 0.2, -0.35, 0.36], [0.2, 0.016, -0.25, 0.36], [0.016, 0.3, -0.68, 0.45], [0.26, 0.016, -0.55, 0.75]]) u.box(w, h, 0.012, L, x, y, 0.278); u.add(new THREE.TorusGeometry(0.1, 0.022, 6, 24), C.white, -0.3, 0.86, 0.28); u.pane(0.16, 0.26, -0.16, 0.14, 0.27, 0, 1); u.part();
    // навес
    u.plan(arcPlan(cx, cz, 1.32, 2.72, PI - A - 0.05, PI + A + 0.05), 0.07, C.white, 1.5); for (let i = 0; i < 9; i++) { const a = PI - A + 2 * A * i / 8; u.box(0.025, 0.05, 1.25, C.conc, cx + Math.sin(a) * 2, 1.565, cz + Math.cos(a) * 2, a); } for (const r of [1.5, 1.75, 2, 2.3]) u.plan(arcPlan(cx, cz, r, r + 0.03, PI - A, PI + A), 0.05, C.conc, 1.565); for (const a of [-0.36, 0.05, 0.36]) u.cyl(0.035, 1.5, C.white, cx + Math.sin(PI + a) * 1.42, 0, cz + Math.cos(PI + a) * 1.42, 10); u.part();
    return [0, 1.66, -0.5];
  },
  // розово-бежевый блок, золотая галерея над входом, мостик через воду
  enu(u) {
    const P = '#c9ab97'; u.box(0.62, 1.12, 0.9, P, -0.74, 0, -0.45).box(0.66, 1.2, 0.9, P, 0.72, 0, -0.45).box(0.9, 1, 0.6, C.cream, 0, 0, -0.6); u.side(0.8, 1, 1.055, 0.1, -0.45, 5, 4); u.box(2.1, 0.04, 0.94, C.conc, 0, 1.18, -0.47).part(false);
    u.curtain(0.82, 0.62, 0, 0.02, -0.26, 6, 3, { g: GL.deep, lit: 0.55 }); u.cyl(0.05, 0.64, C.cream, -0.14, 0, -0.02, 12).cyl(0.05, 0.64, C.cream, 0.14, 0, -0.02, 12); u.box(0.94, 0.34, 0.5, tone('#d8b25a'), 0, 0.66, -0.2).box(1.02, 0.05, 0.58, C.cream, 0, 0.64, -0.18).box(1.02, 0.07, 0.58, C.cream, 0, 0.99, -0.18); u.wins(0.86, 0.3, 0, 0.68, 0.055, 9, 1, { h: 0.17, lit: 0.85 }); u.part();
    for (let j = 0; j < 3; j++) u.box(0.36 - j * 0.06, 0.035, 0.015, C.blue, 0.72, 0.98 - j * 0.08, 0.005).box(0.22, 0.03, 0.015, C.blue, -0.74, 0.96 - j * 0.07, 0.005); u.flag(0.05, 1.22, -0.45, 0.42).part();
    u.box(2.2, 0.03, 0.42, glassM('#24506a'), 0, 0, 0.52).box(2.2, 0.06, 0.05, C.white, 0, 0, 0.29).box(2.2, 0.06, 0.05, C.white, 0, 0, 0.75);
    const s = new THREE.Shape(); s.moveTo(-0.42, 0); s.quadraticCurveTo(0, 0.34, 0.42, 0); s.lineTo(0.32, 0); s.quadraticCurveTo(0, 0.22, -0.32, 0); s.closePath(); u.add(new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.12), C.white, -0.42, 0.04, 0.52, PI / 2); for (const x of [-0.54, -0.3]) for (let i = 0; i < 5; i++) { const t = (i - 2) / 2; u.box(0.012, 0.1, 0.012, C.black, x, 0.2 - t * t * 0.13, 0.52 + t * 0.32); } u.part();
    return [0, 1.3, -0.4];
  },
  // угловой белый корпус с башенкой и шпилем — тот, что на логотипе
  kimep(u) {
    const W = '#e9eae6', R = '#b9c0c4', wing = (s) => u.at(0, 0, 0.28, s * PI / 5.6, () => { const x = s * 0.66; u.box(1.24, 0.96, 0.52, W, x, 0, -0.26).box(1.28, 0.05, 0.58, C.conc, x, 0.94, -0.26); u.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.3, 0), new THREE.Vector2(0.3, 0), new THREE.Vector2(0, 0.2)]), { depth: 1.26, bevelEnabled: false }).translate(0, 0, -0.63), R, x, 0.98, -0.26, PI / 2); u.wins(1.14, 0.88, x, 0.04, 0.01, 9, 4, { w: 0.06, h: 0.12, lit: 0.65 }); for (let i = 0; i < 4; i++) u.box(0.035, 0.7, 0.03, C.white, x + (i - 1.5) * 0.254 + 0.01, 0.24, 0.01); u.box(1.26, 0.03, 0.03, C.white, x, 0.23, 0.01); });
    wing(1); wing(-1); u.part(false);
    u.cyl(0.36, 1.12, W, 0, 0, 0.12, 8).cyl(0.4, 0.06, C.conc, 0, 1.12, 0.12, 8); for (let i = 0; i < 3; i++) { const a = (i - 1) * PI / 4 + PI / 8 * 0; for (let j = 0; j < 4; j++) u.pane(0.1, 0.14, Math.sin(a) * 0.345, 0.2 + j * 0.24, 0.12 + Math.cos(a) * 0.345, a, 0.8); } u.part();
    u.cyl(0.25, 0.12, W, 0, 1.18, 0.12, 8); for (let i = 0; i < 8; i++) { const a = i * PI / 4; u.box(0.05, 0.32, 0.05, C.white, Math.sin(a) * 0.19, 1.3, 0.12 + Math.cos(a) * 0.19, a); } u.cyl(0.13, 0.32, C.grey, 0, 1.3, 0.12, 8).cyl(0.26, 0.05, C.white, 0, 1.62, 0.12, 8).part();
    u.cyl(0.2, 0.2, R, 0, 1.67, 0.12, 8, 0.07).cyl(0.06, 0.1, W, 0, 1.87, 0.12, 8).cyl(0.055, 0.42, R, 0, 1.97, 0.12, 8, 0.004).part();
    return [0, 2.4, 0.12];
  },
  // белая лента, мозаика во весь фасад, бюст перед входом
  narxoz(u, k) {
    u.box(0.95, 1.55, 0.5, C.conc, 0.5, 0, -0.75).box(1, 0.05, 0.55, C.white, 0.5, 1.55, -0.75); u.wins(0.85, 1.4, 0.5, 0.08, -0.485, 6, 6); u.side(0.4, 1.4, 0.985, 0.08, -0.75, 2, 6); u.box(2.04, 0.94, 0.7, C.conc, 0, 0, -0.14).part(false);
    u.curtain(1.98, 0.24, 0, 0.02, 0.2, 14, 1, { g: GL.teal, lit: 0.6 }); u.box(2.12, 0.07, 0.86, C.white, 0, 0.27, -0.1); u.box(2.06, 0.18, 0.04, glassM(GL.dark), 0, 0.34, 0.225); for (let i = 0; i < 16; i++) u.pane(0.1, 0.13, -0.96 + i * 0.128, 0.43, 0.235, 0, 0.45); u.box(2.12, 0.05, 0.86, C.white, 0, 0.52, -0.1).box(2.1, 0.34, 0.8, C.conc, 0, 0.57, -0.13).box(2.16, 0.2, 0.86, C.white, 0, 0.9, -0.12).part();
    pic(k, canvasMat('narxoz', 1024, 170, (g, w, h) => { g.fillStyle = '#e6dcc3'; g.fillRect(0, 0, w, h); const band = (r, c, l) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(w / 2, -60, r, 0.12, PI - 0.12); g.stroke(); }; band(420, '#2b469c', 34); band(380, '#d9a63e', 24); band(345, '#2f59c2', 30); band(300, '#e9c77a', 22); band(262, '#23387e', 24); g.fillStyle = '#c9a04a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2 + (i - 4.6) * 32, 40 + Math.abs(i - 4) * 12); g.lineTo(w / 2 + (i - 3.6) * 32, 40 + Math.abs(i - 4) * 12); g.fill(); g.fillStyle = i % 2 ? '#c9a04a' : '#8f8a7c'; } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#2b469c' : '#3d3f55'; const x = w / 2 + s * (345 + i * 34); g.beginPath(); g.ellipse(x, 98, 11, 56, 0, 0, PI * 2); g.fill(); g.beginPath(); g.arc(x, 30, 11, 0, PI * 2); g.fill(); } for (let i = 0; i < 26; i++) { g.fillStyle = ['#2b469c', '#d9a63e', '#7e8db8'][i % 3]; g.fillRect((i * 137) % w, 118 + (i * 29) % 40, 26, 8); } }), 2.06, 0.32, 0, 0.73, 0.275);
    u.box(0.09, 0.09, 0.02, C.red, -0.66, 0.955, 0.315).box(0.34, 0.06, 0.02, C.red, -0.42, 0.97, 0.315).box(0.09, 0.09, 0.02, C.red, 0.22, 0.955, 0.315).box(0.34, 0.06, 0.02, C.red, 0.46, 0.97, 0.315); u.box(0.36, 0.05, 0.3, C.brown, 0.62, 0, 0.62).box(0.13, 0.3, 0.13, C.brown, 0.62, 0.05, 0.62).box(0.13, 0.08, 0.08, C.black, 0.62, 0.35, 0.62).add(new THREE.IcosahedronGeometry(0.055, 1), C.black, 0.62, 0.48, 0.62); u.flag(-0.1, 1.1, -0.2, 0.4).part();
    return [-0.5, 1.12, -0.2];
  },
  // низкий бетонный корпус с тяжёлым козырьком и синими буквами, сзади учебная пластина
  alt(u, k) {
    u.box(2.06, 1.5, 0.42, C.conc, 0, 0, -0.76).box(2.12, 0.05, 0.48, C.white, 0, 1.5, -0.76); for (let j = 0; j < 6; j++) u.box(2.02, 0.03, 0.06, C.white, 0, 0.75 + j * 0.14, -0.53); for (let i = 0; i < 15; i++) u.box(0.03, 0.72, 0.07, C.maroon, -0.98 + i * 0.14, 0.75, -0.53); u.wins(2, 0.7, 0, 0.76, -0.55, 14, 5, { w: 0.07, h: 0.07 }); u.side(0.36, 1.4, 1.035, 0.06, -0.76, 2, 7); u.box(2, 0.62, 0.86, C.grey, 0, 0, -0.1).part(false);
    u.wins(1.94, 0.24, 0, 0.02, 0.335, 12, 1, { h: 0.19, w: 0.12, lit: 0.8 }); u.box(2.1, 0.2, 0.98, '#a9a39a', 0, 0.26, -0.08); for (let i = 0; i < 5; i++) if (i !== 2) u.pane(0.2, 0.17, -0.84 + i * 0.42, 0.55, 0.34, 0, 0.75); for (let i = 0; i < 6; i++) u.box(0.09, 0.22, 0.05, '#a9a39a', -1 + i * 0.4, 0.44, 0.36); u.box(0.44, 0.27, 0.05, C.black, 0, 0.44, 0.41).box(0.38, 0.21, 0.01, glassM('#4a3b2c'), 0, 0.47, 0.437); u.box(2.16, 0.22, 1.02, '#d8d4c8', 0, 0.66, -0.07).part();
    pic(k, canvasMat('alt', 512, 128, (g, w, h) => { g.fillStyle = '#d8d4c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2746b8'; g.font = '900 118px -apple-system,"SF Pro Display",system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText('ALT', 6, 70); g.fillRect(262, 34, 240, 12); g.fillRect(262, 60, 210, 12); g.fillRect(262, 86, 240, 12); }), 0.84, 0.2, 0, 0.77, 0.445);
    return [0, 1.62, -0.76];
  },
  // синий стеклянный куб на углу, кремовые крылья с синими поясами
  almau(u, k) {
    const BL = '#2c56b4', wing = (s) => u.at(0, 0, 0.14, s * PI / 6, () => { const x = s * 0.72; u.box(1.24, 0.9, 0.56, C.cream, x, 0, -0.28).box(1.26, 0.13, 0.58, glassM(GL.teal), x, 0.9, -0.28).box(1.3, 0.05, 0.64, BL, x, 1.03, -0.28).box(1.22, 0.03, 0.56, C.conc, x, 1.075, -0.28); for (let j = 0; j < 3; j++) { u.box(1.24, 0.13, 0.03, glassM(GL.dark), x, 0.12 + j * 0.27, 0.005); for (let i = 0; i < 7; i++) u.pane(0.12, 0.11, x + (i - 3) * 0.17, 0.185 + j * 0.27, 0.012, 0, 0.5); if (j) u.box(1.26, 0.05, 0.05, BL, x, j * 0.27 - 0.02, 0.01); } });
    wing(1); wing(-1); u.part(false);
    u.at(0.72, 0, -0.27, PI / 6, () => { u.box(0.3, 1.24, 0.16, BL, 0, 0, 0.02); u.curtain(0.22, 1.1, 0, 0.04, 0.12, 2, 7, { g: GL.teal }); }); u.part();
    u.box(0.86, 1.04, 0.5, glassM(GL.blue), 0, 0.1, 0.12); u.curtain(0.72, 0.84, 0, 0.22, 0.4, 5, 5, { g: GL.blue, mul: '#9db6e6', lit: 0.3 }); u.box(0.09, 1.16, 0.12, BL, -0.41, 0, 0.36).box(0.09, 1.16, 0.12, BL, 0.41, 0, 0.36).box(0.92, 0.1, 0.12, BL, 0, 1.08, 0.36).box(0.92, 0.07, 0.12, BL, 0, 0.17, 0.36); u.pane(0.26, 0.14, 0, 0.09, 0.4, 0, 1); u.part();
    u.face([[-0.46, 0], [0.46, 0], [0, 0.2]], 0.1, BL, 0, 1.18, 0.42).face([[-0.4, 0], [0.4, 0], [0, 0.17]], 0.4, C.conc, 0, 1.18, 0.32); u.part(); pic(k, canvasMat('almau', 320, 150, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#d5222a'; g.textAlign = 'center'; g.font = '900 92px -apple-system,"SF Pro Display",system-ui,sans-serif'; g.fillText('ALMA', w / 2, 82, 300); g.font = '800 44px -apple-system,"SF Pro Display",system-ui,sans-serif'; g.fillText('UNIVERSITY', w / 2, 130, 290); }), 0.5, 0.235, 0, 1.5, 0.36).material.transparent = true;
    return [0, 1.62, -0.1];
  },
  // тёмный кирпич, высокие окна вразбежку, белый щит с красным знаком на крыше
  dmuk(u, k) {
    const K = tone(C.brick, 0.9); u.box(0.5, 0.86, 1.5, K, -0.82, 0, -0.25).box(0.5, 0.86, 1.5, K, 0.82, 0, -0.25).box(0.54, 0.04, 1.54, C.graph, -0.82, 0.86, -0.25).box(0.54, 0.04, 1.54, C.graph, 0.82, 0.86, -0.25); u.side(1.36, 0.8, 1.075, 0.04, -0.25, 8, 3, { w: 0.09, h: 0.17 }); for (const s of [-1, 1]) u.wins(0.42, 0.8, s * 0.82, 0.04, 0.505, 3, 3, { w: 0.08, h: 0.17 }); u.part(false);
    u.box(1.18, 1.06, 1, K, 0, 0, 0.02).box(1.22, 0.05, 1.04, C.graph, 0, 1.06, 0.02); for (let r = 0; r < 2; r++) { let x = -0.52; for (const w of r ? [0.2, 0.1, 0.24, 0.1, 0.16, 0.24] : [0.1, 0.24, 0.1, 0.2, 0.24, 0.16]) { u.box(w - 0.03, 0.28, 0.02, glassM('#3f6e93'), x + w / 2 - 0.01, 0.38 + r * 0.33, 0.525); if (rnd() < 0.5) u.pane(w - 0.05, 0.25, x + w / 2 - 0.01, 0.52 + r * 0.33, 0.522, 0, 1); x += w; } }
    for (let i = 0; i < 6; i++) if (i < 5) u.pane(0.13, 0.26, -0.4 + i * 0.2, 0.15, 0.51, 0, 0.9); for (let i = 0; i < 6; i++) u.box(0.06, 0.32, 0.1, K, -0.5 + i * 0.2, 0, 0.53); u.part();
    u.box(0.86, 0.34, 0.05, C.white, 0, 1.12, 0.4); for (const x of [-0.3, 0.3]) u.box(0.03, 0.3, 0.2, C.grey, x, 1.1, 0.3); u.part();
    pic(k, canvasMat('dmuk', 512, 190, (g, w, h) => { g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4161c'; g.beginPath(); g.moveTo(98, 14); g.quadraticCurveTo(150, 60, 122, 104); g.quadraticCurveTo(160, 120, 126, 176); g.quadraticCurveTo(84, 170, 52, 150); g.quadraticCurveTo(30, 104, 66, 92); g.quadraticCurveTo(106, 70, 98, 14); g.fill(); g.fillStyle = '#17181b'; g.font = '800 46px -apple-system,"SF Pro Display",system-ui,sans-serif'; g.fillText('DE MONTFORT', 172, 86, 326); g.fillText('UNIVERSITY', 172, 136, 280); }), 0.84, 0.31, 0, 1.29, 0.43);
    return [0, 1.5, 0.3];
  },
  // длинная бетонная пластина с частыми рёбрами, синее панно справа
  turan(u, k) {
    u.box(2.14, 1.02, 0.55, C.conc, 0, 0, -0.35).box(2.22, 0.1, 0.66, C.white, 0, 1.02, -0.33); u.side(0.5, 0.9, 1.075, 0.08, -0.35, 3, 4).part(false);
    for (let j = 0; j < 4; j++) { u.box(1.72, 0.035, 0.05, C.white, -0.19, 0.27 + j * 0.24, -0.05); } u.wins(1.68, 0.72, -0.19, 0.29, -0.065, 20, 3, { w: 0.05, h: 0.15 }); for (let i = 0; i <= 20; i++) u.box(0.022, 0.75, 0.1, C.white, -1.03 + i * 0.084, 0.27, -0.03); u.wins(1.7, 0.2, -0.19, 0.03, -0.07, 14, 1, { h: 0.13, lit: 0.8 }); u.part();
    u.box(0.36, 0.98, 0.06, '#d8d6cf', 0.87, 0.03, -0.05); u.box(0.72, 0.16, 0.3, C.conc, 0, 1.12, -0.35).box(0.95, 0.09, 0.03, '#2f6fb3', 0, 1.16, -0.1).box(0.5, 0.06, 0.2, C.graph, -0.1, 0.24, 0.02).part();
    pic(k, canvasMat('turan', 160, 240, (g, w, h) => { g.fillStyle = '#1f73bd'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(36, 40, 88, 26); g.fillRect(67, 40, 26, 66); g.beginPath(); g.moveTo(36, 84); g.lineTo(36, 118); g.quadraticCurveTo(36, 160, 80, 160); g.quadraticCurveTo(124, 160, 124, 118); g.lineTo(124, 84); g.lineTo(104, 84); g.lineTo(104, 118); g.quadraticCurveTo(104, 140, 80, 140); g.quadraticCurveTo(56, 140, 56, 118); g.lineTo(56, 84); g.fill(); g.fillRect(36, 184, 88, 14); }), 0.27, 0.41, 0.87, 0.62, -0.015);
    u.steps(0.8, 0.5, -0.1, 0.25, 3); u.box(0.44, 0.26, 0.1, '#8a3b32', 0.62, 0.03, 0.42).box(0.28, 0.03, 0.01, C.cream, 0.62, 0.17, 0.475).box(0.18, 0.025, 0.01, C.cream, 0.62, 0.11, 0.475).part();
    return [0, 1.3, -0.35];
  },
  // охра, фронтон, белый портик с шестью колоннами и цветными полотнами
  mnu(u) {
    const O = tone(C.ochre, 0.8); for (const s of [-1, 1]) { u.box(0.74, 0.7, 0.6, O, s * 0.72, 0, -0.4).box(0.78, 0.06, 0.66, C.white, s * 0.72, 0.7, -0.4).box(0.76, 0.03, 0.62, C.white, s * 0.72, 0.24, -0.4); u.wins(0.66, 0.64, s * 0.72, 0.03, -0.085, 6, 3, { w: 0.05, h: 0.11 }); } u.side(0.52, 0.64, 1.105, 0.03, -0.4, 4, 3, { w: 0.05, h: 0.11 }); u.steps(1.1, 0.5, 0, 0.42, 3, C.white).part(false);
    u.box(0.9, 1.22, 0.75, O, 0, 0, -0.3).box(0.96, 0.05, 0.81, C.white, 0, 1.22, -0.3); u.wins(0.82, 0.34, 0, 0.86, 0.085, 7, 2, { w: 0.055, h: 0.1 }); for (let i = 0; i < 4; i++) u.box(0.03, 0.34, 0.03, C.white, -0.43 + i * 0.287, 0.86, 0.085); u.side(0.65, 1.1, 0.455, 0.06, -0.3, 4, 5, { w: 0.055, h: 0.1 }); u.gable(0.96, 0.2, 0.81, C.white, 0, 1.27, 0.105).gable(0.76, 0.14, 0.02, O, 0, 1.29, 0.125).part();
    for (let i = 0; i < 6; i++) u.cyl(0.032, 0.62, C.white, -0.35 + i * 0.14, 0.14, 0.34, 12); ['#b5332f', '#31549e', '#c0502f', '#7a3c86', '#b5332f'].forEach((c, i) => u.box(0.07, 0.26, 0.012, c, -0.28 + i * 0.14, 0.48, 0.335)); u.wins(0.7, 0.3, 0, 0.15, 0.085, 5, 1, { h: 0.24, lit: 1 }); u.part();
    u.box(0.84, 0.06, 0.34, C.white, 0, 0.76, 0.24).gable(0.86, 0.16, 0.34, C.white, 0, 0.82, 0.42).gable(0.62, 0.1, 0.02, O, 0, 0.84, 0.435).flag(0, 1.45, -0.3, 0.35).part();
    return [0, 1.5, -0.3];
  },
  // стеклянный куб в белой раме, графитовый блок и портал на красных колоннах
  sdu(u) {
    u.box(0.4, 0.78, 0.7, C.graph, -0.36, 0, -0.3); u.face([[-0.34, 0], [0.34, 0], [0.34, 0.5], [-0.2, 0.62]], 0.7, C.white, -0.78, 0, 0.02).box(0.36, 0.13, 0.02, glassM(GL.deep), -0.78, 0.26, 0.03).box(0.3, 0.5, 0.5, C.graph, -0.92, 0, -0.5); u.box(0.3, 0.14, 0.4, C.grey, -0.3, 0.78, -0.4); u.pane(0.3, 0.1, -0.78, 0.33, 0.028, 0, 0.8).part(false);
    u.plan(arcPlan(0.7, -0.35, 0, 0.42, -0.25, PI * 0.62, 12).slice(0, 14), 0.56, glassM(GL.blue)).plan(arcPlan(0.7, -0.35, 0, 0.45, -0.27, PI * 0.62, 12).slice(0, 14), 0.1, C.white, 0.56); for (let i = 0; i < 9; i++) { const a = -0.15 + i * 0.22; u.box(0.014, 0.56, 0.014, '#9db6d6', 0.7 + Math.sin(a) * 0.425, 0, -0.35 + Math.cos(a) * 0.425, a); if (i < 8) u.pane(0.075, 0.2, 0.7 + Math.sin(a + 0.11) * 0.42, 0.17 + (i % 2) * 0.24, -0.35 + Math.cos(a + 0.11) * 0.42, a + 0.11, 0.6); } u.part();
    u.box(0.84, 0.98, 0.7, C.white, 0.22, 0, -0.18); u.curtain(0.74, 0.76, 0.22, 0.02, 0.19, 7, 5, { g: GL.blue, mul: '#86a6cc', lit: 0.3 }); u.box(0.88, 0.05, 0.1, C.white, 0.22, 0.95, 0.18).box(0.05, 0.98, 0.1, C.white, -0.18, 0, 0.18).box(0.05, 0.98, 0.1, C.white, 0.62, 0, 0.18).box(0.6, 0.06, 0.02, '#2f8fc4', 0.22, 0.85, 0.2).part();
    u.box(0.62, 0.07, 0.42, C.white, 0.22, 0.46, 0.38); for (const x of [-0.02, 0.1, 0.34, 0.46]) u.cyl(0.026, 0.46, '#9c4a35', x, 0, 0.52, 10); u.face([[-0.18, 0], [0.18, 0], [0, 0.18]], 0.02, C.grey, 0.22, 0.53, 0.56); u.pane(0.22, 0.28, 0.22, 0.16, 0.2, 0, 1); u.flag(-0.36, 0, 0.5, 0.62).flag(-0.5, 0, 0.44, 0.56).part();
    return [0.22, 1.05, -0.2];
  },
  // зелёный выпуклый фасад между двумя стеклянными башнями-цилиндрами, шатёр у входа
  iitu(u) {
    for (const s of [-1, 1]) { u.box(0.52, 1.86, 0.8, C.mint, s * 0.78, 0, -0.4); for (let j = 0; j < 6; j++) u.box(0.535, 0.035, 0.815, C.sage, s * 0.78, 0.28 + j * 0.28, -0.4); u.box(0.56, 0.08, 0.84, '#a9cdb9', s * 0.78, 1.86, -0.4); u.wins(0.3, 1.7, s * 0.86, 0.06, 0.012, 2, 6, { w: 0.09, h: 0.15 }); } u.side(0.7, 1.7, 1.045, 0.06, -0.4, 3, 6, { w: 0.09, h: 0.14 }); u.box(1.06, 2.05, 0.55, C.mint, 0, 0, -0.55).box(1.12, 0.06, 0.6, '#a9cdb9', 0, 2.05, -0.55).part(false);
    u.plan(arcPlan(0, -0.62, 0, 0.72, -0.62, 0.62, 12).slice(0, 14), 1.72, C.sage); for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.23; u.pane(0.09, 0.07, Math.sin(a) * 0.722, 0.42 + j * 0.24, -0.62 + Math.cos(a) * 0.722, a, 0.6); } u.plan(arcPlan(0, -0.62, 0, 0.75, -0.62, 0.62, 12).slice(0, 14), 0.07, '#a9cdb9', 1.72).part();
    for (const s of [-1, 1]) { const x = s * 0.5; u.cyl(0.17, 1.9, glassM(GL.teal), x, 0, 0.02, 20); for (let j = 0; j < 8; j++) u.cyl(0.176, 0.02, '#a9cdb9', x, 0.24 + j * 0.23, 0.02, 20); for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { const a = (i - 1.2) * 0.55; u.pane(0.06, 0.15, x + Math.sin(a) * 0.17, 0.36 + j * 0.23, 0.02 + Math.cos(a) * 0.17, a, 0.4); } u.cyl(0.2, 0.05, '#a9cdb9', x, 1.9, 0.02, 20).cyl(0.17, 0.12, '#8fbfa6', x, 1.95, 0.02, 20, 0.05).cyl(0.012, 0.26, C.grey, x, 2.05, 0.02, 6); } u.part();
    u.cyl(0.52, 0.26, C.sage, 0, 0, 0.36, 10).cyl(0.55, 0.05, '#a9cdb9', 0, 0.26, 0.36, 10).cyl(0.47, 0.2, glassM(GL.dark), 0, 0.31, 0.36, 10, 0.2).cyl(0.21, 0.04, C.white, 0, 0.51, 0.36, 10); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 10; u.box(0.03, 0.27, 0.03, C.white, Math.sin(a) * 0.52, 0, 0.36 + Math.cos(a) * 0.52, a); if (Math.cos(a) > 0) u.pane(0.17, 0.13, Math.sin(a + PI / 10) * 0.5, 0.13, 0.36 + Math.cos(a + PI / 10) * 0.5, a + PI / 10, 0.9); } u.part();
    return [0, 2.14, -0.55];
  },
  // гигантский портал: каменные пилоны, ферма, синее стекло в глубине
  amu(u) {
    const S = '#d9c3a3'; for (const s of [-1, 1]) { u.box(0.42, 1.25, 0.7, S, s * 0.86, 0, -0.5); u.wins(0.32, 1.15, s * 0.9, 0.05, -0.135, 2, 5, { w: 0.08, h: 0.12 }); u.box(0.5, 1.86, 0.9, S, s * 0.5, 0, -0.2).box(0.12, 1.66, 0.94, glassM(GL.deep), s * 0.72, 0.06, -0.22); for (let j = 0; j < 6; j++) u.pane(0.11, 0.13, s * 0.46, 0.3 + j * 0.24, 0.265, 0, 0.65); } u.side(0.6, 1.1, 1.075, 0.05, -0.5, 3, 5).part(false);
    u.curtain(0.54, 1.22, 0, 0.3, -0.08, 5, 6, { g: GL.blue, lit: 0.35 }); u.box(0.54, 0.04, 0.4, C.conc, 0, 1.05, 0.02).add(new THREE.BoxGeometry(0.5, 0.03, 0.5), glassM('#8a6a3a'), 0, 0.42, 0.18, 0, 0.55); u.wins(0.46, 0.3, 0, 0.02, -0.06, 4, 1, { lit: 1, h: 0.24 }); u.part();
    const g = new THREE.Shape([[-0.78, 0], [0.78, 0], [0.78, 0.3], [0.5, 0.3], [0, 0.52], [-0.5, 0.3], [-0.78, 0.3]].map(([a, b]) => new THREE.Vector2(a, b))); u.face(g, 0.9, S, 0, 1.76, 0.25).box(1.46, 0.02, 0.03, C.brown, 0, 1.76, 0.265).box(1.46, 0.02, 0.03, C.brown, 0, 1.6, 0.265).box(0.5, 0.17, 0.9, S, 0, 1.6, -0.2); for (let i = 0; i < 12; i++) u.add(new THREE.BoxGeometry(0.02, 0.2, 0.02), C.brown, -0.66 + i * 0.12, 1.69, 0.265, 0, 0, i % 2 ? 0.6 : -0.6);
    u.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 24), C.white, 0, 2.08, 0.26, 0, PI / 2).add(new THREE.TorusGeometry(0.1, 0.015, 6, 24), C.gold, 0, 2.08, 0.275).box(0.7, 0.045, 0.02, C.white, 0, 1.88, 0.258); u.flag(0, 2.26, -0.2, 0.3).part();
    return [0, 2.3, -0.2];
  },
  // розовый двор: корпус с фронтоном в глубине и два крыла с высокими белыми колоннами
  kaznmu(u) {
    const K = tone(C.pink, 0.85); u.box(1.3, 0.68, 0.42, K, 0, 0, -0.78).box(1.34, 0.05, 0.46, C.white, 0, 0.68, -0.78).box(1.32, 0.03, 0.44, C.white, 0, 0.42, -0.78); u.wins(1.2, 0.24, 0, 0.45, -0.56, 9, 1, { h: 0.14 }); u.wins(1.2, 0.38, 0, 0.03, -0.56, 9, 1, { h: 0.24 }); for (let i = 0; i < 6; i++) u.box(0.035, 0.4, 0.03, C.white, -0.5 + i * 0.2, 0.03, -0.55); u.gable(0.6, 0.2, 0.46, C.white, 0, 0.73, -0.54).gable(0.44, 0.13, 0.02, K, 0, 0.75, -0.525).flag(0, 0.92, -0.75, 0.26).part(false);
    for (const s of [-1, 1]) { u.box(0.4, 0.86, 1.36, K, s * 0.84, 0, -0.18).box(0.5, 0.07, 1.42, C.white, s * 0.81, 0.86, -0.18); u.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.26, 0), new THREE.Vector2(0.26, 0), new THREE.Vector2(0, 0.16)]), { depth: 1.42, bevelEnabled: false }), '#c9cdd0', s * 0.81, 0.93, -0.89); for (let i = 0; i < 6; i++) u.box(0.07, 0.82, 0.07, C.white, s * 0.6, 0.04, 0.42 - i * 0.24); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) u.pane(0.1, 0.22, s * 0.635, 0.25 + j * 0.36, 0.3 - i * 0.24, PI / 2, 0.75); u.wins(0.32, 0.76, s * 0.84, 0.05, 0.505, 2, 2, { w: 0.09, h: 0.2 }); for (const x of [-0.17, 0, 0.17]) u.box(0.05, 0.84, 0.04, C.white, s * 0.84 + x, 0.02, 0.515); } u.side(1.26, 0.76, 1.045, 0.05, -0.18, 7, 2, { w: 0.09, h: 0.2 }); for (let i = 0; i < 8; i++) u.box(0.03, 0.84, 0.05, C.white, 1.05, 0.02, 0.45 - i * 0.18); u.part();
    u.box(0.86, 0.02, 1.1, C.cream, 0, 0, 0.05).cyl(0.14, 0.05, C.white, 0, 0.02, -0.25, 20); for (const x of [-0.34, 0.34]) for (let i = 0; i < 4; i++) u.cyl(0.05, 0.17, '#5c7a4a', x, 0.02, 0.45 - i * 0.22, 8, 0.005); u.part();
    return [0, 0.98, -0.78];
  },
  // коричневая дуга на всю ширину, арочное окно в центре, синяя строка по верху
  kaznpu(u) {
    const cz = -1.75, A = 0.52, R = 2, B = tone('#b09a86', 0.85), at = (a, r) => [Math.sin(a) * r, cz + Math.cos(a) * r]; u.plan(arcPlan(0, cz, 1.32, R, -A, A, 20), 1.02, B).plan(arcPlan(0, cz, 1.3, R + 0.07, -A - 0.01, A + 0.01, 20), 0.2, tone('#c2ad98', 0.85), 1.02).plan(arcPlan(0, cz, 1.36, R - 0.06, -A, A, 20), 0.12, glassM(GL.dark), 1.22).plan(arcPlan(0, cz, 1.3, R + 0.03, -A - 0.01, A + 0.01, 20), 0.05, tone('#c2ad98', 0.85), 1.34).part(false);
    const n = 17; for (let i = 0; i <= n; i++) { const a = -A + 2 * A * i / n, [x, z] = at(a, R + 0.02); if (Math.abs(a) > 0.09) u.box(0.035, 1, 0.05, tone('#9a8371', 0.85), x, 0.02, z, a); if (i < n) { const b = a + A / n, [p, q] = at(b, R + 0.005); if (Math.abs(b) > 0.09) for (let j = 0; j < 4; j++) u.pane(0.06, 0.13, p, 0.15 + j * 0.245, q, b, 0.55); u.pane(0.08, 0.07, ...((t) => [t[0], 1.12, t[1]])(at(b, R + 0.075)), b, 0.5); } } u.part();
    u.arch(0.32, 0.84, 0.06, C.cream, 0, 0.1, R + cz + 0.06).arch(0.24, 0.76, 0.02, glassM(GL.blue), 0, 0.12, R + cz + 0.075); for (let j = 0; j < 4; j++) u.box(0.24, 0.012, 0.01, C.cream, 0, 0.26 + j * 0.15, R + cz + 0.08); u.box(0.012, 0.76, 0.01, C.cream, 0, 0.12, R + cz + 0.08); u.steps(0.7, 0.44, 0, 0.5, 3, C.brown); u.part();
    u.plan(arcPlan(0, cz, R - 0.04, R - 0.01, -0.42, 0.42, 16), 0.1, C.blue, 1.4); for (const x of [-0.55, 0.55]) u.box(0.62, 0.09, 0.09, '#5c7a4a', x, 0, 0.62); u.part();
    return [0, 1.5, -0.1];
  },
  // «Шабыт»: синий стеклянный наклонный конус со срезанной крышей
  kaznui(u) {
    const n = 48, a = 1.06, b = 0.82, z0 = -0.12, top = 0.76, H = (x) => 0.62 + (x / (a * top) + 1) / 2 * 1.12, sh = 0.06, P = (t, v) => { const c = Math.cos(t), s = Math.sin(t), xt = c * a * top + sh, yt = H(c * a * top), k = 1 + (top - 1) * v; return [c * a * k + sh * v, yt * v, z0 + s * b * k]; };
    const v = [], ring = (f0, f1) => { for (let i = 0; i < n; i++) { const t0 = i / n * PI * 2, t1 = (i + 1) / n * PI * 2, A = f0(t0), B = f0(t1), Cc = f1(t1), D = f1(t0); v.push(...A, ...D, ...B, ...B, ...D, ...Cc); } }, geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.splice(0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.computeVertexNormals(); return g; };
    const inn = (t, q, dy) => { const p = P(t, 1), cx = sh; return [cx + (p[0] - cx) * q, H(Math.cos(t) * a * top * q) + dy, z0 + (p[2] - z0) * q]; };
    ring((t) => P(t, 0), (t) => P(t, 1)); u.add(geo(), glassM('#1f58a6')); u.box(1.9, 0.05, 0.3, C.conc, 0, 0, 0.6).part(false);
    ring((t) => P(t, 0.985), (t) => inn(t, 1.02, 0.035)); ring((t) => inn(t, 1.02, 0.035), (t) => inn(t, 0.8, 0.03)); ring((t) => inn(t, 0.8, 0.03), (t) => inn(t, 0.78, -0.14)); u.add(geo(), C.white); ring((t) => inn(t, 0.79, -0.1), (t) => inn(t, 0.001, -0.1)); u.add(geo(), glassM(GL.dark));
    const line = (p, q, r, m) => { const d = new THREE.Vector3().subVectors(new THREE.Vector3(...q), new THREE.Vector3(...p)), L = d.length(), g = new THREE.BoxGeometry(r, L, r); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); u.add(g, m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); };
    for (let i = 0; i < 30; i++) { const t = i / 30 * PI * 2; line(P(t, 0), P(t, 1), 0.013, '#7ea6dc'); } for (const q of [0.25, 0.5, 0.75]) for (let i = 0; i < 30; i++) line(P(i / 30 * PI * 2, q), P((i + 1) / 30 * PI * 2, q), 0.011, '#7ea6dc'); u.part();
    for (let j = 0; j < 4; j++) for (let i = 0; i < 30; i++) { if (rnd() > 0.34) continue; const t = (i + 0.5) / 30 * PI * 2, q = (j + 0.5) / 4, p = P(t, q), g = new THREE.BoxGeometry(0.11, 0.09 + H(p[0]) * 0.05, 0.02); g.rotateX(-0.18); g.rotateY(PI / 2 - t); g.translate(...p); u.k.lit.push(g); }
    for (let i = 0; i < 7; i++) u.cyl(0.008, 0.34, C.white, -0.75 + i * 0.25, 0.05, 0.68, 5).box(0.09, 0.05, 0.008, [C.red, '#3fa9c4', C.gold, C.white][i % 4], -0.7 + i * 0.25, 0.32, 0.68); u.part();
    return [0.55, 1.75, -0.12];
  },
  // длинный корпус с рёбрами, каменные пилоны ступенями и башня с красными буквами
  buketov(u, k) {
    const S = tone('#d3ccc2', 0.85); u.box(1.3, 0.82, 0.5, S, -0.42, 0, -0.35).box(1.34, 0.05, 0.56, C.graph, -0.42, 0.82, -0.35).box(0.42, 0.34, 0.5, S, -0.86, 0, 0.05); u.wins(1.1, 0.72, -0.36, 0.06, -0.09, 13, 3, { w: 0.045, h: 0.15 }); for (let i = 0; i <= 13; i++) u.box(0.03, 0.76, 0.06, S, -0.91 + i * 0.0846, 0.04, -0.07); u.part(false);
    [[0.3, 1.02, 0.2], [0.49, 1.08, 0.24], [0.66, 1.14, 0.28]].forEach(([x, h, z]) => { u.box(0.15, h, 0.75, S, x, 0, z - 0.45).box(0.03, h - 0.06, 0.4, glassM(GL.dark), x + 0.09, 0, -0.3).box(0.17, 0.03, 0.77, C.graph, x, h, z - 0.45); }); u.part();
    u.box(0.32, 1.52, 0.86, S, 0.9, 0, -0.18).box(0.34, 0.03, 0.88, C.graph, 0.9, 1.52, -0.18).box(0.015, 1.3, 0.06, glassM(GL.dark), 1.063, 0.08, 0); for (let j = 0; j < 7; j++) u.pane(0.05, 0.1, 1.067, 0.2 + j * 0.18, 0, PI / 2, 0.6); u.part();
    u.add(new THREE.SphereGeometry(0.1, 16, 8, 0, PI * 2, 0, PI / 2.4), C.white, 0.94, 1.66, -0.4, 0, -2.2).cyl(0.012, 0.12, C.grey, 0.94, 1.53, -0.42, 6); u.part();
    pic(k, canvasMat('kargu', 384, 120, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(56, 60, 46, 0, PI * 2); g.fill(); g.font = '900 104px -apple-system,"SF Pro Display",system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText('КарУ', 118, 66, 258); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(56, 60, 25, 0.5, PI * 1.8); g.stroke(); }), 0.56, 0.175, 0.82, 1.66, 0.22).material.transparent = true;
    return [0, 1.76, -0.3];
  },
  // бежевый фасад с белыми пилястрами, полукруглый аттик и памятник Ауэзову
  auezov(u) {
    for (const s of [-1, 1]) { u.box(0.32, 0.92, 0.6, C.maroon, s * 0.92, 0, -0.42).box(0.36, 0.05, 0.66, C.cream, s * 0.92, 0.92, -0.42); u.wins(0.26, 0.86, s * 0.92, 0.03, -0.105, 2, 4, { w: 0.07, h: 0.12 }); } u.side(0.55, 0.86, 1.085, 0.03, -0.42, 3, 4, { w: 0.07, h: 0.12 }); u.box(1.56, 1.04, 0.78, C.cream, 0, 0, -0.3).part(false);
    u.wins(1.5, 1, 0, 0.02, 0.105, 7, 4, { w: 0.105, h: 0.15, lit: 0.6 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) u.box(0.14, 0.02, 0.03, C.white, -0.643 + i * 0.2143, 0.05 + j * 0.25, 0.105); for (let i = 0; i < 8; i++) u.box(0.045, 1.02, 0.05, C.white, -0.75 + i * 0.2143, 0, 0.11); u.part();
    const s = new THREE.Shape(); s.moveTo(-0.78, 0); s.lineTo(0.78, 0); s.lineTo(0.78, 0.14); s.lineTo(0.34, 0.14); s.lineTo(0.34, 0.18); s.lineTo(0.15, 0.18); s.absarc(0, 0.18, 0.15, 0, PI); s.lineTo(-0.34, 0.18); s.lineTo(-0.34, 0.14); s.lineTo(-0.78, 0.14); s.closePath(); u.box(1.66, 0.05, 0.88, C.white, 0, 1.04, -0.3).face(s, 0.5, C.cream, 0, 1.09, 0.1).box(1.1, 0.05, 0.02, tone('#a8893f', 0.5), 0, 1.13, 0.11).add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 18), C.gold, 0, 1.33, 0.11, 0, PI / 2).flag(0, 1.42, -0.1, 0.32).part();
    const Z = tone(C.bronze, 0.45); u.box(0.26, 0.24, 0.24, '#7c5148', 0, 0, 0.56).box(0.06, 0.2, 0.07, Z, -0.04, 0.24, 0.56).box(0.06, 0.2, 0.07, Z, 0.04, 0.24, 0.56).box(0.18, 0.24, 0.1, Z, 0, 0.42, 0.56).box(0.09, 0.05, 0.09, Z, 0.05, 0.54, 0.6).add(new THREE.IcosahedronGeometry(0.055, 1), Z, 0, 0.72, 0.56).part();
    return [0, 1.45, -0.2];
  },
  // белый портик в три яруса с арками и дугой на вершине, по бокам зеркальное стекло
  ektu(u) {
    for (const s of [-1, 1]) { u.box(0.62, 0.92, 0.62, C.graph, s * 0.74, 0, -0.42); u.curtain(0.56, 0.8, s * 0.74, 0.04, -0.09, 5, 5, { g: GL.teal, mul: '#a8bcc4', lit: 0.3 }); u.box(0.68, 0.07, 0.7, C.white, s * 0.74, 0.88, -0.4).box(0.06, 0.9, 0.08, C.white, s * 1.03, 0, -0.08); } u.side(0.55, 0.8, 1.055, 0.04, -0.42, 3, 4).part(false);
    u.box(0.98, 1.22, 0.72, C.white, 0, 0, -0.3); const Y = '#e6dcae'; for (const x of [-0.31, 0, 0.31]) { const w = x ? 0.18 : 0.3; u.arch(w, 0.44, 0.03, tone(Y, 0.35), x, 0.36, 0.085).arch(w, 0.32, 0.03, tone(Y, 0.35), x, 0.84, 0.085); u.pane(w * 0.7, 0.15, x, 0.48, 0.08, 0, 1).pane(w * 0.7, 0.13, x, 0.94, 0.08, 0, 1); } for (const x of [-0.45, -0.19, 0.19, 0.45]) u.cyl(0.036, 1.18, C.white, x, 0, 0.17, 12); u.box(1.04, 0.05, 0.3, C.white, 0, 0.8, 0.06); u.part();
    const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.quadraticCurveTo(0, 0.26, -0.3, 0); u.box(1.08, 0.07, 0.86, C.white, 0, 1.2, -0.22).box(1.3, 0.05, 0.6, C.conc, 0, 1.15, -0.4).face(s, 0.4, C.white, 0, 1.27, 0.2).add(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16), C.gold, 0, 1.325, 0.21, 0, PI / 2).box(0.76, 0.13, 0.26, C.white, 0, 0.24, 0.3).box(0.6, 0.06, 0.03, C.black, 0, 0.4, 0.22); for (const x of [-0.32, 0.32]) u.box(0.05, 0.24, 0.05, C.white, x, 0, 0.4); u.pane(0.4, 0.18, 0, 0.11, 0.085, 0, 1); u.steps(0.9, 0.3, 0, 0.45, 1, '#a5584a'); u.flag(0, 1.38, -0.1, 0.3).part();
    return [0, 1.42, -0.2];
  }
};

/* поставить модель вуза на участок; false — модели нет, строится обычный кампус */
export function buildUni(k, name, sign, ground) {
  const id = uniId(name); if (!id) return false; const t = String(name).split('|')[0], u = new Lot(k); seed = 11 + id.length * 97 + id.charCodeAt(0) * 13;
  k.top = MODELS[id](u, k); if (u.a.size) u.part(); u.around();
  const s = sign(t, 0.34); s.geometry.computeBoundingBox(); const w = s.geometry.boundingBox.max.x * 2, q = Math.min(1, 1.9 / w); s.scale.setScalar(q); const [tx, ty, tz] = k.top;
  // имя — над крышей: у земли его закрывает соседний дом. Перед участком партнёра соседей нет, там табличка стоит у входа, а наверху огонёк
  if (ground) { s.position.set(0, 0.06 + 0.16 * q, 1.0); s.rotation.x = -0.22; } else { s.position.set(tx * 0.5, ty + 0.06 + 0.17 * q, tz + 0.25); k.top = [tx, ty + 0.42 * q, tz]; k.name = s; }
  s.userData.y = s.position.y; k.g.add(s); k.drops.push(s); return true;
}
export const UNI_IDS = Object.keys(MODELS);
