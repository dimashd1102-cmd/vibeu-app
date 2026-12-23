/* Живые сцены VibeU: 50 сцен к вопросам смен, 24 сцены профессий, 72 момента дня, плитки «Поступления».
   Всё рисуется кодом: SVG + CSS-анимации (стили — в app.css, раздел «Живые сцены»). Картинок и чужих файлов нет.
   VibeScenes.shift(id, шаг, {arch, res, sel, al, total, n}) · .prof(id, arch) · .moment(id, i) · .tile(имя, arch) */
(function () {
const K = '#111', W = '#fff', Y = '#D4FF00', G = '#C4C4BC', D = '#EDEDE8';
const F = (f, sw, s) => `fill="${f}" stroke="${s || K}" stroke-width="${sw == null ? 4 : sw}" stroke-linejoin="round" stroke-linecap="round"`;
const r = (x, y, w, h, q, f, sw) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q || 0}" ${F(f || W, sw)}/>`;
const c = (x, y, q, f, sw) => `<circle cx="${x}" cy="${y}" r="${q}" ${F(f || W, sw)}/>`;
const e = (x, y, a, b, f, sw) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" ${F(f || W, sw)}/>`;
const p = (d, f, sw, s) => `<path d="${d}" ${F(f || W, sw, s)}/>`;
const l = (d, sw, s) => `<path d="${d}" ${F('none', sw || 4, s)}/>`;
const t = (x, y, s, z, f, a) => `<text x="${x}" y="${y}" font-size="${z || 16}" fill="${f || K}" text-anchor="${a || 'middle'}">${s}</text>`;
const st = (dl, du) => (dl || du) ? ` style="${dl ? `--d:${dl}s;` : ''}${du ? `--t:${du}s` : ''}"` : '';
const an = (inner, cls, dl, du) => `<g class="m ${cls}"${st(dl, du)}>${inner}</g>`;
const at = (x, y, s, inner, cls, dl, du) => `<g transform="translate(${x} ${y})${s && s !== 1 ? ` scale(${s})` : ''}">${cls ? an(inner, cls, dl, du) : inner}</g>`;
const star = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s || 1})"><path d="M0-9v18M-7.8-4.5l15.6 9M-7.8 4.5l15.6-9" fill="none" stroke="${col || K}" stroke-width="4" stroke-linecap="round"/></g>`;
const VH = () => window.VibeHeroes;

/* ---------- герой: фигура по пояс и форма профессии ---------- */
const ACC = {
  helmet: p('M70 104q0-60 58-60t58 60z', Y, 6) + l('M112 48v34M144 48v34', 5) + r(58, 98, 140, 14, 7, W, 6),
  cap: p('M78 104q-4-52 50-52t50 52q-50-18-100 0z', Y, 6) + l('M88 84q40-14 80 0', 4),
  steth: l('M96 186q-4 48 32 48t32-48', 7, Y) + c(128, 240, 9, W, 5),
  coat: p('M64 304V246c0-34 18-54 42-62l8 60-12 60z', W, 5) + p('M192 304V246c0-34-18-54-42-62l-8 60 12 60z', W, 5) + l('M80 262h16', 4),
  tie: p('M120 186h16l-4 12 10 48-14 16-14-16 10-48z', Y, 4),
  vest: p('M70 304V240l22-48 14 0-4 112zM186 304V240l-22-48-14 0 4 112z', Y, 5) + l('M72 262h30M154 262h30', 6, W),
  beret: p('M76 88q4-40 58-42 48 0 50 30 0 16-54 16-40 0-54-4z', Y, 6) + l('M134 46l4-12', 6),
  bucket: p('M92 96l8-44q28-10 56 0l8 44z', Y, 6) + p('M66 108q62-34 124 0q-62-14-124 0z', Y, 6),
  goggles: r(84, 78, 88, 26, 13, W, 6) + l('M128 80v22', 5) + l('M94 90h14M140 90h14', 4, Y),
  headset: l('M72 126q0-72 56-72t56 72', 9) + r(62, 110, 22, 36, 11, Y, 6) + r(172, 110, 22, 36, 11, Y, 6) + l('M74 146q4 18 34 16', 5),
  badge: l('M104 184l24 44 24-44', 5, Y) + r(114, 226, 28, 34, 5, W, 5) + l('M122 240h12M122 249h12', 3),
  cam: p('M70 100q4-52 58-52t58 52q-30-12-58-12t-58 12z', Y, 6) + p('M180 92q30 2 34 16-20 4-40-2z', Y, 6),
  none: ''
};
function me(x, y, w, o) {
  if (!VH()) return '';
  const svg = VH().figure(o.arch || 'akadem', { emo: o.emo, pose: o.pose, pin: !o.acc || /cap|helmet|beret|bucket|goggles|headset|cam/.test(o.acc) });
  const acc = String(o.acc || 'none').split('+').map((k) => ACC[k] || '').join('');
  const body = svg.replace(/^<svg[^>]*>/, '').replace(/<\/g><\/svg>$/, acc + '</g>'), h = w * 262 / 296;
  return `<g transform="translate(${x} ${y})"><g class="m brt ob"><svg x="0" y="0" width="${w}" height="${h}" viewBox="0 34 296 262">${body}</svg></g></g>`;
}
const OTH = ['global', 'sport', 'creator', 'aktivist', 'chill', 'starter', 'akadem'];
const oth = (o, n) => OTH.filter((a) => a !== o.arch)[n % 6];
const hd = (o, n, x, y, w, emo, cls, dl) => VH() ? at(x, y, 1, VH().head(oth(o, n), emo).replace('<svg ', `<svg width="${w}" height="${w * 146 / 170}" x="${-w / 2}" y="${-w * 73 / 170}" `).replace(/ role="img" aria-label="[^"]*"/, ''), cls || 'bob', dl) : '';
/* человек с плечами: голова на чёрном корпусе */
const man = (o, n, x, y, w, emo, cls, dl) => `<path d="M${x - w * 0.46} ${y + w * 0.92}q0-${w * 0.6} ${w * 0.46}-${w * 0.6}t${w * 0.46} ${w * 0.6}z" fill="${K}"/>` + hd(o, n, x, y, w, emo, cls || 'bob', dl);

/* ---------- предметы: центр в (0,0), размер около 80 ---------- */
const lines = (x, y, ws, gap, col, h) => ws.map((w, i) => `<rect class="m typ ol" style="--d:${(i * 0.18).toFixed(2)}s" x="${x}" y="${y + i * (gap || 10)}" width="${w}" height="${h || 4}" rx="2" fill="${(Array.isArray(col) ? col[i % col.length] : col) || K}"/>`).join('');
const hand = (len, cls, sw, col) => `<g class="m ${cls}"><circle r="${len}" fill="none"/>${l(`M0 0V${-len}`, sw || 4, col)}</g>`;
const mag = (cls, dl) => at(0, 0, 1, c(0, 0, 18, 'rgba(255,255,255,.55)', 5) + l('M13 13l16 16', 8), cls, dl);
const P = {
  screen: (x) => l('M0 38v14M-22 54h44', 6) + r(-62, -46, 124, 84, 10, K) + (x == null ? P._code() : x),
  _code: () => lines(-50, -34, [34, 58, 44, 70, 30, 52], 11, [Y, W, W, Y, W, W]),
  laptop: (x) => r(-46, -38, 92, 60, 8, K) + (x == null ? lines(-36, -28, [26, 48, 38, 56], 11, [Y, W, W, Y]) : x) + p('M-60 24h120l-8 14h-104z', W),
  phone: (x) => r(-25, -44, 50, 88, 11, W) + l('M-7-36h14', 3) + (x == null ? r(-17, -26, 34, 30, 5, Y, 3) + lines(-15, 12, [30, 20], 8) + r(-15, 28, 30, 9, 4, K, 0) : x),
  doc: (x) => p('M-30-42h42l18 18v66h-60z', W) + p('M12-42v18h18z', D) + (x == null ? lines(-20, -16, [34, 40, 28, 40, 22], 11) : x),
  chart: () => r(-46, -38, 92, 76, 10, W) + [22, 36, 28, 50].map((h, i) => `<rect class="m gro ob" style="--d:${i * 0.15}s" x="${-34 + i * 18}" y="${28 - h}" width="12" height="${h}" rx="3" fill="${i === 3 ? Y : K}" stroke="${K}" stroke-width="3"/>`).join(''),
  line: () => r(-46, -38, 92, 76, 10, W) + l('M-34 22h68M-34 22v-48', 3) + `<path class="drw" d="M-32 12l16-14 14 8 16-24 18 6" ${F('none', 5)} pathLength="100"/>` + an(c(32, -12, 6, Y, 3), 'pul'),
  drop20: () => r(-58, -44, 116, 88, 12, W) + l('M-44 30h88M-44 30v-60', 3) + `<path class="drw" d="M-42-22l22 6 18-2 16 28 24 12" ${F('none', 6)} pathLength="100"/>` + an(r(4, -40, 48, 22, 11, K, 0) + t(28, -24, '−20%', 14, Y), 'pul'),
  db: () => [18, 0, -18].map((y, i) => an(p(`M-30 ${y - 6}v12q30 14 60 0v-12`, i === 1 ? Y : W) + e(0, y - 6, 30, 9, i === 1 ? Y : W), 'bob', i * 0.15)).join(''),
  shield: () => an(p('M0-42l34 12v24q0 32-34 48q-34-16-34-48v-24z', Y, 5) + l('M-14 0l10 11 18-22', 7), 'pul'),
  lock: () => l('M-16-6v-14a16 16 0 0 1 32 0v14', 7) + r(-28, -8, 56, 44, 10, Y) + c(0, 10, 5, K, 0) + l('M0 12v10', 5),
  phish: () => at(0, 14, 1, r(-32, -20, 64, 42, 7, W) + l('M-30-16l30 22 30-22', 4), 'wig ot') + l('M8-60v36a10 10 0 0 1-20 0', 5) + c(8, -62, 4, K, 0),
  bug: () => an(e(0, 0, 15, 19, Y) + l('M0-18v36M-15-6l-12-7M-16 4h-13M-14 12l-11 9M15-6l12-7M16 4h13M14 12l11 9', 4) + c(0, -21, 7, K, 0), 'wig'),
  cup: () => l('M-10-24q-6-8 0-16M8-24q-6-8 0-16', 4) .replace('<path', '<path class="m stm"') + p('M-26-14h48v26q0 18-18 18h-12q-18 0-18-18z', W) + l('M22-6h8q8 0 8 9t-8 9h-9', 4) + c(-2, 6, 7, Y, 3),
  clock: () => c(0, 0, 34, W, 5) + l('M0-28v4M28 0h-4M0 28v-4M-28 0h4', 4) + hand(16, 'spn', 5) + hand(24, 'spq', 4, K) + c(0, 0, 4, Y, 3),
  bulb: () => an(l('M-34-16l-9-4M34-16l9-4M0-48v-9M-24-38l-6-7M24-38l6-7', 4), 'bli') + p('M-14 18q0-10-7-17a26 26 0 1 1 42 0q-7 7-7 17z', Y) + l('M-11 26h22M-7 34h14', 5),
  coins: () => [0, 1, 2, 3].map((i) => an(e(0, 24 - i * 13, 26, 9, i % 2 ? W : Y), 'drp', i * 0.14)).join('') + an(c(30, -26, 13, Y) + star(30, -26, 0.8), 'flo'),
  coin: () => an(c(0, 0, 26, Y, 5) + star(0, 0, 1.4), 'flp'),
  bag: () => an(p('M-12-26q-26 18-26 42 0 20 38 20t38-20q0-24-26-42z', Y, 5) + l('M-14-26h28M-10-28l-5-12h30l-5 12', 5) + star(0, 8, 1.5), 'pul'),
  piggy: () => an(p('M-36 2q2-26 34-26 28 0 34 18l10 2v16l-10 4q-4 8-10 10v10h-12v-7h-22v7h-12v-12q-12-8-12-22z', W, 5) + c(18, -4, 3, K, 0) + l('M-12-14h18', 5), 'bob') + an(c(-2, -38, 9, Y, 4), 'drp'),
  mega: () => an(p('M-30-10h16l34-22v56l-34-22h-16z', Y, 5) + p('M-20 4l6 24h12l-6-22', W, 4), 'wig') + an(l('M30-16l12-8M32-2h14M30 12l12 8', 5), 'bli'),
  heart: () => an(p('M0 28q-34-22-34-42a17 17 0 0 1 34-7 17 17 0 0 1 34 7q0 20-34 42z', Y, 5), 'pul'),
  like: () => at(0, 0, 1, p('M-34-24h68a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8h-24l-10 13-10-13h-24a8 8 0 0 1-8-8v-26a8 8 0 0 1 8-8z', K, 0) + at(-14, -2, 0.42, P.heart()) + t(14, 5, '250', 17, W), 'flo'),
  sneaker: () => p('M-46 8q2-26 8-30 12 10 22 2l30 22q26 2 32 14v10h-92z', Y, 5) + p('M-48 18h96q0 12-10 12h-78q-8 0-8-12z', W, 5) + l('M-8-8l-9 9M2-1l-9 9M12 6l-7 7', 4),
  sole: () => at(0, -4, 1, p('M-46 8q2-26 8-30 12 10 22 2l30 22q26 2 32 14v10h-92z', Y, 5) + l('M-8-8l-9 9M2-1l-9 9M12 6l-7 7', 4)) + `<g class="m flap ol">${p('M-48 20h96q0 12-10 12h-78q-8 0-8-12z', W, 5)}</g>`,
  rocket: () => an(p('M0-46q22 20 22 48l-6 18h-32l-6-18q0-28 22-48z', W, 5) + c(0, -8, 9, Y, 4) + p('M-20 4l-14 16v12l16-8zM20 4l14 16v12l-16-8z', Y, 4), 'shk') + an(p('M-9 24q9 28 18 0z', Y, 4), 'fir ot'),
  chat: () => an(p('M-38-32h60a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10h-36l-14 12v-12h-10a10 10 0 0 1-10-10v-24a10 10 0 0 1 10-10z', W), 'flo') + [0, 1, 2].map((i) => an(c(-22 + i * 14, -10, 4, K, 0), 'dot', i * 0.2)).join('') + an(p('M4 18h30a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8h-4v8l-10-8h-16a8 8 0 0 1-8-8v-12a8 8 0 0 1 8-8z', Y), 'flo', 0.5),
  pencil: () => an(p('M-30 30l6-20 40-40 14 14-40 40z', Y, 5) + l('M8-22l14 14M-24 10l14 14', 4), 'wig'),
  bezier: () => `<path class="drw" d="M-40 26c6-60 70-60 78 0" ${F('none', 6)} pathLength="100"/>` + l('M-40-30h78', 3) + r(-47, 19, 14, 14, 3, Y) + r(31, 19, 14, 14, 3, Y) + an(c(-1, -19, 7, W), 'pul') + c(-40, -30, 5, K, 0) + c(38, -30, 5, K, 0),
  palette: () => p('M0-36c26 0 42 14 42 34 0 14-12 16-22 14-10-1-14 6-8 14 4 8-2 12-12 12-26 0-42-18-42-38s16-36 42-36z', W, 5) + [[-20, -10, Y], [-4, -20, K], [16, -14, G], [-18, 12, D]].map((x, i) => an(c(x[0], x[1], 7, x[2], 3), 'pul', i * 0.2)).join(''),
  logos: () => [-34, 0, 34].map((x, i) => an(r(x - 15, -24, 30, 48, 5, i === 1 ? Y : W) + (i === 0 ? c(x, -4, 8, K, 0) : i === 1 ? star(x, -4, 0.9) : p(`M${x - 8} 4l8-16 8 16z`, K, 0)) + l(`M${x - 7} 14h14`, 3), 'bob', i * 0.2)).join(''),
  ruler: () => an(r(-46, -13, 92, 26, 5, Y) + l('M-34-13v10M-22-13v15M-10-13v10M2-13v15M14-13v10M26-13v15M38-13v10', 3), 'wig'),
  scales: () => l('M0-40v72M-18 34h36', 5) + `<g class="m tlt"><circle r="42" cy="-30" fill="none"/>${l('M-38-30h76', 5)}${l('M-38-30l-13 30h26zM38-30l-13 30h26z', 3)}${p('M-53 0h30q-3 13-15 13t-15-13z', Y)}${p('M23 0h30q-3 13-15 13t-15-13z', Y)}</g>` + c(0, -42, 5, Y),
  gavel: () => `<g class="m hit" style="transform-origin:90% 90%">${at(0, 0, 1, `<g transform="rotate(-35)">${r(-34, -24, 42, 24, 5, Y)}${l('M-14 0v44', 9)}</g>`)}</g>` + r(-34, 30, 50, 10, 5, W),
  stamp: () => an(p('M-10-34h20l-3 26h14v14h-42v-14h14z', Y, 5), 'stm2') + l('M-32 34h64', 4) + an(l('M-14 26l8 6 16-12', 5), 'bli'),
  key: () => an(c(-18, 0, 16, Y, 5) + c(-18, 0, 5, W, 4) + l('M-2 0h38v12M22 0v10', 6), 'wig'),
  brief: () => l('M-12-22v-10h24v10', 5) + r(-40, -22, 80, 54, 9, K) + l('M-40 2h80', 3, W) + r(-8, -4, 16, 14, 4, Y, 3),
  court: () => p('M-44-14l44-26 44 26z', Y, 5) + [-28, -9, 10, 28].map((x) => r(x - 4, -12, 9, 36, 2, W)).join('') + r(-44, 24, 88, 12, 3, W),
  mic: () => an(r(-12, -40, 24, 44, 12, Y, 5), 'pul') + l('M-22-8a22 22 0 0 0 44 0M0 14v20M-16 36h32', 5),
  building: () => r(-32, -44, 64, 84, 6, W) + [-28, -10, 8, 26].map((y, j) => [-18, 0, 18].map((x, i) => `<rect class="m win" style="--d:${((i * 3 + j * 5) % 7) * 0.35}s" x="${x - 6}" y="${y - 6}" width="12" height="11" rx="2" fill="${(i + j) % 2 ? Y : K}"/>`).join('')).join(''),
  crane: () => l('M-20 40v-78h62M-20-38l-16 14M-20-20l18-18M-32 40h26', 5) + `<g class="m swg ot">${l('M28-38v30', 3)}${r(14, -8, 28, 20, 3, Y)}</g>`,
  plan: () => r(-46, -34, 92, 68, 6, K) + l('M-34-22h40v26h26v18h-66zM-34 0h22M6 4v18M-8-22v12', 3, Y).replace('<path', '<path class="drw" pathLength="100"') ,
  brick: () => [[-32, 18], [2, 18], [-15, 0], [19, 0], [-32, -18], [2, -18]].map((b, i) => an(r(b[0], b[1], 32, 16, 3, i % 3 ? W : Y), 'drp', i * 0.14)).join(''),
  ball: () => an(c(0, 0, 26, W, 5) + l('M-26 0q26-18 52 0M0-26v52M-18-18q8 18 0 36M18-18q-8 18 0 36', 3), 'jmp'),
  door: () => r(-24, -40, 48, 80, 5, Y, 5) + c(12, 2, 4, K, 0) + r(-14, -30, 28, 22, 3, W),
  pump: () => p('M-10 36l16-56 16 56z', W, 5) + `<g class="m nod">${`<circle r="44" cx="6" cy="-20" fill="none"/>`}${l('M-34-20h78', 8)}${p('M-46-32h14v28q-10 0-14-28z', Y)}${r(34, -28, 16, 18, 3, K)}</g>` + l('M-40 36h84', 5) + `<g class="m bob">${l('M-39 0v34', 4)}</g>`,
  oil: () => an(p('M0-40q28 34 28 52a28 28 0 0 1-56 0q0-18 28-52z', K, 5) + l('M-12 14q2 12 14 12', 5, Y), 'drp2'),
  robot: () => an(r(-28, -30, 56, 40, 12, Y, 5) + c(-11, -10, 5, K, 0) + c(11, -10, 5, K, 0) + l('M0-30v-12', 4) + c(0, -45, 5, W), 'bob') + r(-22, 14, 44, 18, 6, W) + an(c(-13, 36, 7, K, 0) + c(13, 36, 7, K, 0), 'shk') + `<g class="m wig or">${l('M-28 20l-16-14', 6)}</g><g class="m wig ol">${l('M28 20l16-14', 6)}</g>`,
  solder: () => r(-40, 12, 60, 22, 4, W) + l('M-30 12v-8M-18 12v-8M-6 12v-8M6 12v-8', 4) + p('M-2 0l34-42 10 8-34 40z', Y, 4) + an(l('M-6-10l-8-8M-10-2h-10M2-14v-10', 4), 'bli') + `<path class="m stm" d="M-14-22q-6-8 0-16" ${F('none', 4)}/>`,
  chip: () => l('M-16-38v10M0-38v10M16-38v10M-16 28v10M0 28v10M16 28v10M-38-16h10M-38 0h10M-38 16h10M28-16h10M28 0h10M28 16h10', 5) + r(-28, -28, 56, 56, 8, K) + an(star(0, 0, 1.6, Y), 'spq'),
  camera: () => an(r(-40, -20, 62, 46, 9, K), 'bob') + an(p('M24-6l20-12v42l-20-12z', Y, 4), 'bob') + `<g class="m spq">${c(-20, -32, 13, W)}${l('M-20-42v20M-30-32h20', 3)}</g><g class="m spq">${c(8, -34, 10, W)}${l('M8-42v16M0-34h16', 3)}</g>` + an(c(-28, -8, 5, Y, 0), 'bli'),
  clapper: () => r(-38, -12, 76, 46, 6, K) + lines(-28, 2, [40, 26], 12, W) + `<g class="m clp" style="transform-origin:0% 100%">${r(-38, -30, 76, 16, 4, W)}${l('M-26-30l-8 16M-6-30l-8 16M14-30l-8 16M34-30l-8 16', 6)}</g>`,
  timeline: () => r(-52, -30, 104, 60, 8, K) + r(-42, -20, 40, 12, 3, Y, 0) + r(2, -20, 34, 12, 3, W, 0) + r(-30, -3, 50, 12, 3, W, 0) + r(-42, 14, 26, 9, 3, Y, 0) + r(-10, 14, 46, 9, 3, W, 0) + `<g class="m scn2">${l('M-40-34v64', 4, Y)}</g>`,
  gamepad: () => an(p('M-28-20h56q18 2 20 30 0 18-12 18-8 0-16-14h-40q-8 14-16 14-12 0-12-18 2-28 20-30z', W, 5) + l('M-24-6v14M-31 1h14', 5) + c(18, -4, 5, Y, 3) + c(28, 5, 5, K, 0), 'wig'),
  boss: () => an(p('M-30 30v-44h12v-12h36v12h12v44h-12v-10h-10v10h-16v-10h-10v10z', K, 0) + r(-14, -12, 10, 10, 0, Y, 0) + r(6, -12, 10, 10, 0, Y, 0) + l('M-14-26v-12M14-26v-12', 6), 'jmp'),
  level: () => r(-50, -34, 100, 68, 8, D) + p('M-50 18h26v-12h22v-14h24v14h28v28h-100z', K, 0) + an(c(-34, 8, 7, Y, 3), 'run') + l('M38-8v-20h12', 4),
  board: (x) => r(-56, -40, 112, 74, 7, K) + (x == null ? t(0, -8, '2x + 6 = 14', 17, W) + an(t(0, 18, 'x = ?', 18, Y), 'pul') : x) + r(-30, 34, 60, 7, 3, W, 3),
  books: () => [[22, W], [6, Y], [-10, W], [-26, D]].map((b, i) => an(r(-36 + (i % 2) * 5, b[0], 66, 15, 4, b[1]) + l(`M${-24 + (i % 2) * 5} ${b[0] + 2}v11`, 3), 'drp', i * 0.12)).join(''),
  check: () => P.doc(lines(-8, -14, [30, 30, 30], 15) + [0, 1, 2].map((i) => `<path class="drw" style="--d:${0.3 + i * 0.35}s" d="M-22 ${-13 + i * 15}l4 5 7-9" ${F('none', 4)} pathLength="100"/>`).join('')),
  chairs: () => p('M-44-14q0-12 12-12t12 12v22h18v14h-42z', Y, 5) + l('M-40 24v10M-8 24v10', 5) + p('M44-14q0-12-12-12t-12 12v22h-18v14h42z', W, 5) + l('M40 24v10M8 24v10', 5),
  brain: () => an(p('M-4-32c-16-6-28 4-28 14-12 6-12 22-2 28 0 14 14 22 30 16zM4-32c16-6 28 4 28 14 12 6 12 22 2 28 0 14-14 22-30 16z', Y, 5) + l('M-20-10q8 2 8 10M20-10q-8 2-8 10M-18 12h8M18 12h-8', 4), 'pul'),
  play: () => r(-46, -32, 92, 60, 10, K) + an(p('M-10-18l24 14-24 14z', Y, 0), 'pul') + r(-36, 16, 72, 5, 2, '#555', 0) + `<rect class="m typ ol" x="-36" y="16" width="44" height="5" rx="2" fill="${Y}"/>`,
  puzzle: () => p('M-36-30h26a8 8 0 1 1 14 0h2v24a8 8 0 1 0 0 14v22h-42z', W, 5) + an(p('M16-30h24v60h-24v-22a8 8 0 1 0 0-14z', Y, 5), 'nud'),
  cards: () => [[-28, -8, W], [0, 0, Y], [28, 8, W]].map((b, i) => an(r(b[0] - 17, -26 + b[1], 34, 46, 6, b[2]) + l(`M${b[0] - 9} ${-14 + b[1]}h18M${b[0] - 9} ${-4 + b[1]}h12`, 3), 'drp', i * 0.2)).join(''),
  flask: () => p('M-10-40h20M-7-40v26l-25 44q-5 12 8 12h48q13 0 8-12l-25-44v-26', W, 5) + p('M-20 12h40l10 18q4 8-6 8h-48q-10 0-6-8z', Y, 0) + [[-8, 26], [8, 20], [2, 32]].map((b, i) => an(c(b[0], b[1], 4, W, 3), 'bub', i * 0.5)).join(''),
  micro: () => l('M-26 36h56M-8 36q30-4 30-34 0-14-12-20', 6) + `<g transform="rotate(-28)">${r(-18, -40, 20, 46, 6, Y, 5)}${r(-14, 6, 12, 12, 3, W)}</g>` + r(-30, 18, 32, 7, 3, W) + an(l('M-22-34l-9-7M-30-20h-11', 4), 'bli'),
  dna: () => [-32, -16, 0, 16, 32].map((y, i) => `<g class="m dna" style="--d:${i * 0.18}s">${l(`M-22 ${y}h44`, 3)}${c(-22, y, 7, Y)}${c(22, y, 7, W)}</g>`).join(''),
  bottle: () => r(-8, -42, 16, 12, 3, K) + p('M-9-28h18v8q11 4 11 16v34q0 8-8 8h-24q-8 0-8-8v-34q0-12 11-16z', W, 5) + p('M-17 8h34v20q0 6-6 6h-22q-6 0-6-6z', Y, 0) + r(-16, -6, 32, 12, 2, W, 3),
  fish: () => an(p('M-30 0q20-24 46 0q-26 24-46 0z', Y, 4) + p('M-28 0l-16-12v24z', Y, 4) + c(6, -4, 3, K, 0), 'swm'),
  leaf: () => an(p('M-26 28q-14-52 52-60 6 62-52 60zM-26 28q10-28 32-40', Y, 5), 'wig ob'),
  wind: () => ['M-40-14h54a12 12 0 1 0-12-12', 'M-40 4h72', 'M-40 22h46a11 11 0 1 1-11 11'].map((d, i) => `<path class="drw lp" style="--d:${i * 0.3}s" d="${d}" ${F('none', 6)} pathLength="100"/>`).join(''),
  river: () => p('M-60-30q40 16 60 0t60 0v60h-120z', Y, 5) + [0, 1].map((i) => `<path class="m drf" style="--d:${i * 0.6}s" d="M-44 ${-4 + i * 18}q11-8 22 0t22 0 22 0" ${F('none', 4)}/>`).join(''),
  mount: () => p('M-54 36l34-58 18 28 14-20 40 50z', W, 5) + p('M-20-22l-12 20 9-3 6 7 8-8z', Y, 4) + l('M34-26v-14l14 6-14 6', 4),
  pick: () => `<g class="m hit" style="transform-origin:80% 90%">${l('M24 34L-6-18', 8)}${p('M-34-6q8-28 46-30-26 10-38 34z', Y, 5)}</g>` + p('M-46 36l12-18 18 2 8 16z', W, 5) + an(l('M-38 8l-7-7M-24 4v-9', 4), 'bli'),
  core: () => [[-30, W], [-14, Y], [2, D], [18, K]].map((b, i) => an(r(-14, b[0], 28, 15, 4, b[1]), 'drp', i * 0.14)).join('') + l('M24-28v60M20-14h8M20 2h8M20 18h8', 3),
  map: () => p('M-46-26l30-10 32 10 30-10v62l-30 10-32-10-30 10z', W, 5) + l('M-16-36v62M16-26v62', 3) + `<path class="drw" d="M-36 14q18-26 34-10t36-20" ${F('none', 4)} stroke-dasharray="6 6" pathLength="100"/>` + an(p('M30-14q-11-13-11-20a11 11 0 0 1 22 0q0 7-11 20z', Y, 4), 'jmp'),
  bed: () => l('M-46-18v50M46 8v24M-46 20h92', 6) + p('M-44 6q6-12 18-10h60q12 0 12 14v8h-90z', Y, 5) + c(-28, -8, 11, W) + `<path class="drw lp" d="M-10-26h12l5-10 8 20 6-10h16" ${F('none', 4)} pathLength="100"/>`,
  ecg: () => r(-52, -34, 104, 68, 10, K) + `<path class="drw lp" d="M-42 4h20l7-20 11 36 10-24 5 8h32" ${F('none', 5, Y)} pathLength="100"/>`,
  syringe: () => `<g transform="rotate(40)">${an(l('M0-46v14M-10-46h20', 5) + r(-11, -32, 22, 46, 4, W) + p('M-9-10h18v22h-18z', Y, 0) + l('M0 14v24M-8 14h16', 4), 'nud')}</g>`,
  sciss: () => `<g class="m wig">${l('M-14-38l24 52M14-38l-24 52', 6)}${c(-15, 24, 11, Y, 5)}${c(15, 24, 11, Y, 5)}</g>`,
  thermo: () => an(r(-8, -44, 16, 62, 8, W) + c(0, 26, 15, Y, 5) + `<rect class="m gro ob" x="-3" y="-24" width="6" height="48" rx="3" fill="${K}"/>`, 'wig'),
  steth: () => l('M-22-38v20q0 20 20 20t20-20v-20M-2 2v14q0 20 18 20 16 0 16-16', 6) + an(c(32, 14, 11, Y, 5), 'pul'),
  pill: () => an(`<g transform="rotate(-35)">${r(-34, -14, 68, 28, 14, W, 5)}${p('M0-14h20a14 14 0 0 1 0 28h-20z', Y, 5)}</g>`, 'flo'),
  shelf: () => l('M-46 0h92M-46 38h92', 6) + [[-36, -26, Y], [-12, -20, W], [10, -28, W], [-30, 14, W], [-4, 8, Y], [20, 16, W]].map((b, i) => an(r(b[0], b[1], 18, (b[1] < 0 ? -2 : 36) - b[1], 4, b[2]) + r(b[0] + 4, b[1] - 6, 10, 6, 2, K, 0), 'bob', i * 0.15)).join(''),
  calc: () => r(-28, -40, 56, 80, 9, W, 5) + r(-20, -32, 40, 16, 4, K, 0) + t(14, -19, '1,5', 13, Y, 'end') + [0, 1, 2].map((j) => [0, 1, 2].map((i) => an(r(-19 + i * 14, -8 + j * 15, 10, 10, 3, (i + j * 3) === 8 ? Y : D, 2), 'win2', (i * 2 + j * 3) * 0.2)).join('')).join(''),
  sheet: () => r(-46, -34, 92, 68, 7, W) + p('M-46-34h92v14h-92z', Y) + l('M-46-4h92M-46 13h92M-16-20v54M14-20v54', 3) + an(r(-15, -3, 28, 15, 2, Y, 3), 'cel'),
  star: () => an(star(0, 0, 3.4), 'spq'),
  sun: () => c(0, 0, 18, Y, 5) + an(l('M0-28v-10M0 28v10M-28 0h-10M28 0h10M-20-20l-7-7M20-20l7-7M-20 20l-7 7M20 20l7 7', 5), 'spq'),
  gears: () => an(c(0, 0, 20, Y, 5) + l('M0-20v-9M0 20v9M-20 0h-9M20 0h9M-14-14l-6-6M14 14l6 6M14-14l6-6M-14 14l-6 6', 8) + c(0, 0, 7, W), 'spn'),
  cal: () => r(-34, -32, 68, 68, 9, W, 5) + p('M-34-23a9 9 0 0 1 9-9h50a9 9 0 0 1 9 9v9h-68z', Y, 5) + l('M-16-40v14M16-40v14', 5) + an(t(0, 24, '10:00', 19), 'pul'),
  target: () => c(0, 0, 32, W, 5) + c(0, 0, 20, Y, 5) + c(0, 0, 7, K, 0) + an(l('M6-6l32-32M30-38h8v8', 5), 'nud'),
  runner: () => an(c(8, -30, 9, W, 5) + l('M4-18l-8 22 14 10-4 22M-4 4l-16 14M2-14l18 8M0-14l-16 6', 7), 'run'),
  team: () => '',
  truck: () => an(r(-44, -20, 52, 40, 5, W, 5) + p('M8-8h20l14 14v14h-34z', Y, 5) + star(-18, 0, 1.2) + an(l('M12-14h12', 6), 'bli'), 'shk') + an(c(-24, 24, 9, K, 0) + c(24, 24, 9, K, 0), 'shk'),
  hands: () => an(p('M-46-12l22-10 30 14-8 12-18-6v22l-26-8z', W, 5), 'nud') + an(p('M46-12l-22-10-30 14 26 22 26-2z', Y, 5), 'nud2')
};
const ic = (k, x, y, s, cls, dl, du) => P[k] ? at(x, y, s, P[k](), cls, dl, du) : '';

/* ---------- общие куски сцен ---------- */
const bubble = (x, y, w, h, inner, cls, dl, tail) => at(x, y, 1, r(-w / 2, -h / 2, w, h, Math.min(18, h / 2), W) + `<path d="M${tail === 'r' ? w / 2 - 26 : -w / 2 + 14} ${h / 2 - 2}l${tail === 'r' ? 14 : -4} 14 ${tail === 'r' ? 0 : 16}-14z" fill="${W}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><rect x="${tail === 'r' ? w / 2 - 24 : -w / 2 + 14}" y="${h / 2 - 6}" width="12" height="6" fill="${W}"/>` + inner, cls || 'flo', dl);
const say = (x, y, s, o) => { o = o || {}; const z = o.z || 18, w = o.w || s.length * z * 0.62 + 26; return bubble(x, y, w, z + 20, t(0, z * 0.36, s, z), o.cls, o.dl, o.tail); };
const desk = (y, f) => `<path d="M-4 ${y}h368v60h-368z" ${F(f || W)}/>`;
const tag = (x, y, s, o) => { o = o || {}; const w = o.w || s.length * 9.6 + 22; return at(x, y, 1, r(-w / 2, -15, w, 30, 15, o.f || K, o.f ? 4 : 0) + t(0, 6, s, 16, o.f ? K : Y), o.cls || 'pul', o.dl); };
const sky = [[40, 26], [92, 14], [300, 22], [338, 52], [22, 72], [250, 12], [346, 96]].map((q, i) => `<g class="m bli"${st(i * 0.35)}>${star(q[0], q[1], 0.42, W)}</g>`).join('');
const DECO = { lime: '', paper: `<circle cx="236" cy="96" r="86" fill="${Y}"/>`, night: `<circle cx="196" cy="104" r="112" fill="${Y}"/>${sky}` };
const BG = { lime: Y, paper: D, night: K };
/* отклик на ответ: сработало — звёзды, мимо — «!» */
const FX = {
  ok: () => `<g class="fx">${[[34, 30], [92, 16], [176, 24], [262, 16], [330, 34], [342, 96], [18, 98]].map((q, i) => at(q[0], q[1], 1, star(0, 0, 1.15), 'spk', i * 0.05)).join('')}</g>`,
  bad: () => `<g class="fx">${at(28, 30, 1, c(0, 0, 18, Y, 4) + t(0, 9, '!', 26, K), 'brs')}</g>`, mid: () => ''
};
const wrap = (bg, inner, st0, h) => `<svg viewBox="0 0 360 ${h || 180}" preserveAspectRatio="xMidYMid slice"><rect width="360" height="${h || 180}" fill="${BG[bg]}"/>${DECO[bg]}${inner}${st0 && FX[st0] ? FX[st0]() : ''}</svg>`;

/* мини-игра «раскидай»: столбики растут под пальцем */
function split(o, icons, acc) {
  const al = o.al || [0, 0, 0, 0], tot = o.total || 10, h = Math.min(15, 104 / tot), left = tot - al.reduce((a, b) => a + b, 0);
  return me(-34, 62, 134, Object.assign({}, o, { acc, emo: o.res ? o.emo : left ? 'think' : 'joy', pose: left ? 'point' : 'cheer' }))
    + icons.map((k, i) => { const x = 138 + i * 62; let s = ''; for (let j = 0; j < al[i]; j++) { const b = r(x - 21, 132 - (j + 1) * h, 42, h - 1, 4, j % 2 ? W : Y, 3); s += j === al[i] - 1 && o.last === i ? `<g class="fx"><g class="m drp">${b}</g></g>` : b; }
      return s + r(x - 27, 132, 54, 44, 10, W) + ic(k, x, 154, 0.42) + (al[i] ? '' : l(`M${x - 14} 124h28`, 4)); }).join('');
}
/* мини-игра «по порядку»: выбранные шаги встают на дорожку */
function order(o, icons, acc, extra) {
  const sel = o.sel || [], n = icons.length, x0 = n > 3 ? 146 : 160, gap = n > 3 ? 60 : 78;
  return me(-30, 44, 154, Object.assign({}, o, { acc, emo: o.res ? o.emo : sel.length === n ? 'joy' : 'think', pose: sel.length ? 'point' : 'think' })) + (extra || '')
    + l(`M${x0} 128H${x0 + gap * (n - 1)}`, 6) + icons.map((_, i) => { const x = x0 + i * gap, k = sel[i];
      return k == null ? at(x, 128, 1, c(0, 0, 22, W) + t(0, 7, i + 1, 20, G), i === sel.length ? 'pul' : '') : `<g class="${i === sel.length - 1 ? 'fx' : ''}">${at(x, 128, 1, c(0, 0, 25, Y, 5) + ic(icons[k], 0, 0, 0.42), 'brs')}</g>`; }).join('');
}
/* мини-игра «найди»: лупа ходит по предмету */
const spot = (o, acc, thing) => me(-28, 38, 160, Object.assign({}, o, { acc, emo: o.res ? o.emo : 'think', pose: 'think' })) + thing + (o.res ? '' : at(244, 84, 1.25, mag(), 'srch'));

/* ---------- сцены первых 10 смен ---------- */
const who = (o, emo, pose, acc) => Object.assign({}, o, { emo: o.res ? o.emo : emo, pose: o.res === 'ok' ? 'cheer' : o.res === 'bad' ? 'shrug' : pose, acc });
const SHIFT = {
  marketer: { bg: ['lime', 'paper', 'paper', 'lime', 'paper'], s: [
    (o) => me(-8, 34, 166, who(o, 'wink', 'point', 'badge')) + r(196, 128, 124, 52, 8, W) + ic('sneaker', 258, 96, 1.15, 'bob') + say(204, 34, '?', { w: 44 }) + an(l('M190 84l-12-6M326 84l12-6M258 46v-13', 5), 'bli') + star(320, 40, 1),
    (o) => split(o, ['mega', 'like', 'target', 'runner'], 'badge'),
    (o) => [0, 1, 2].map((i) => at(176 + i * 66, 74, 1, l('M0-56v14', 3) + r(-28, -44, 56, 78, 6, i === 1 ? Y : W) + (i === 0 ? at(0, -8, 0.42, P.sneaker()) + l('M-14 20h28', 4) : i === 1 ? star(0, -10, 1.6) + l('M-14 20h20', 4) : t(0, 4, 'WOW', 18) + l('M-10 20h20', 4)), 'swg ot', i * 0.3)).join('') + me(-14, 34, 166, who(o, 'meh', 'shrug', 'badge')) + at(278, 146, 0.6, P.pencil()),
    (o) => order(o, ['chat', 'gears', 'doc'], 'badge', ic('sole', 190, 58, 0.95) + say(284, 40, '1 ★', { dl: 0.3 }) + say(318, 82, '!!!', { z: 14, dl: 0.7 })),
    (o) => ic('piggy', 222, 96, 1.35) + tag(222, 156, '1,5 млн ₸') + ic('coin', 318, 60, 0.7, 'flo', 0.4) + me(-8, 34, 166, who(o, 'think', 'think', 'badge')) + say(150, 28, 'куда?', { z: 15 })
  ] },
  programmer: { bg: ['night', 'paper', 'lime', 'paper', 'night'], s: [
    (o) => me(2, 34, 166, who(o, 'panic', 'shrug', 'headset')) + at(256, 92, 1.65, P.phone(c(0, -12, 12, Y, 3) + l('M-4-12h8', 3) + `<g class="m jit">${r(-19, 14, 38, 14, 6, K, 0)}${t(0, 24.2, 'Оплатить', 6.4, Y)}</g>`)) + `<g class="m tap">${at(292, 142, 0.9, p('M-8 26l-14-16q-4-8 6-8l6 6v-30q0-8 7-8t7 8v18l16 4q8 2 6 10l-4 18z', W, 4))}</g>`,
    (o) => spot(o, 'headset', at(240, 82, 1.45, P.screen(lines(-50, -34, [40, 34, 62, 12, 70], 13, [Y, W, W, W, Y]))) + at(292, 66, 1, c(0, 0, 19, W, 4) + at(0, 1, 0.5, P.bug()), 'crw')),
    (o) => me(-8, 34, 166, who(o, 'think', 'think', 'headset')) + r(168, 46, 170, 72, 14, K) + t(253, 94, 'pri<tspan fill="#D4FF00" class="swp1">s</tspan>e', 40, W) + an(c(254, 82, 24, 'none', 5), 'pul') + ic('bug', 204, 146, 0.62, 'crw'),
    (o) => order(o, ['bug', 'phone', 'chat', 'palette'], 'headset', ic('clock', 206, 54, 1) + tag(284, 54, '3 часа')),
    (o) => me(-6, 34, 166, who(o, 'think', 'stand', 'headset')) + man(o, 0, 292, 104, 78, 'base') + ic('cal', 186, 70, 0.95) + say(270, 32, 'Успеем?', { z: 16, tail: 'r' })
  ] },
  surgeon: { bg: ['night', 'paper', 'paper', 'lime', 'lime'], s: [
    (o) => ic('truck', 262, 104, 1.5) + an(l('M168 78h22M160 98h26M168 118h20', 5), 'bli') + me(-8, 34, 166, who(o, 'wow', 'point', 'cap+steth')) + at(208, 40, 0.55, P.ecg()),
    (o) => order(o, ['ecg', 'bed', 'phone'], 'cap+steth', hd(o, 1, 174, 58, 62, 'panic', 'shkh') + hd(o, 2, 246, 58, 62, 'meh', 'bob', 0.3) + hd(o, 5, 318, 58, 62, 'wink', 'bob', 0.6)),
    (o) => man(o, 0, 222, 104, 82, 'panic', 'shkh') + man(o, 1, 306, 104, 82, 'panic', 'shkh', 0.2) + say(196, 30, '!?', { dl: 0.2 }) + say(300, 28, 'Что с ним?', { z: 14, dl: 0.6, tail: 'r' }) + me(-14, 34, 166, who(o, 'base', 'stand', 'cap+steth')),
    (o) => spot(o, 'cap', at(250, 0, 1, l('M0-4v22', 5) + p('M-34 34q34-34 68 0z', W, 5), 'swg ot') + r(146, 118, 206, 18, 9, W) + [0, 1, 2, 3].map((i) => r(158 + i * 22, 86 - (i % 2) * 6, 18, 30, 4, W)).join('') + ic('sciss', 268, 86, 0.7) + ic('syringe', 320, 88, 0.62) + tag(196, 158, o.res ? '14 из 15' : 'счёт: ?')),
    (o) => `<svg x="196" y="18" width="130" height="78" viewBox="0 0 130 78" style="overflow:hidden"><rect width="130" height="78" rx="10" fill="${W}"/>${at(66, 56, 1, P.sun(), 'rse')}</svg>` + r(196, 18, 130, 78, 10, 'none') + l('M261 18v78', 4) + desk(146) + at(208, 124, 0.62, P.books()) + ic('cup', 312, 124, 0.85) + me(-10, 34, 166, who(o, 'meh', 'stand', 'cap+steth')) + an(t(150, 40, 'z', 22) + t(166, 26, 'z', 16), 'flo')
  ] },
  designer: { bg: ['lime', 'paper', 'paper', 'lime', 'paper'], s: [
    (o) => me(-10, 34, 166, who(o, 'think', 'think', 'beret')) + r(176, 88, 104, 82, 8, W) + `<g class="m bli">${l('M196 108v26', 4)}</g>` + ic('pencil', 262, 134, 0.72) + ic('cup', 320, 134, 1) + say(238, 40, 'современно, но с душой', { z: 13, w: 176 }) + at(338, 84, 0.4, P.heart()),
    (o) => split(o, ['bulb', 'bezier', 'chat', 'ruler'], 'beret'),
    (o) => spot(o, 'beret', r(156, 26, 192, 118, 10, W) + p('M156 36a10 10 0 0 1 10-10h172a10 10 0 0 1 10 10v24h-192z', Y) + t(252, 52, 'ЖЫЛЫ', 24) + lines(174, 76, [92, 118, 70], 19, K, 6) + (o.res ? t(330, 122, '= 800', 14, K, 'end') : '') + l('M192 144v24M312 144v24', 5)),
    (o) => man(o, 2, 306, 100, 84, 'wink') + r(150, 34, 112, 104, 10, W) + at(206, 92, 1, c(0, 0, 21, Y, 5) + star(0, 0, 1.3), 'big') + say(290, 30, 'Побольше!', { z: 15, tail: 'r' }) + ic('coin', 246, 150, 0.5) + me(-18, 34, 166, who(o, 'meh', 'shrug', 'beret')),
    (o) => ic('doc', 214, 88, 1.35, 'bob') + at(252, 38, 1, l('M0 0v14', 4) + r(-30, 14, 60, 30, 8, K, 0) + t(0, 35, '0 ₸', 18, Y), 'swg ot') + man(o, 2, 314, 104, 76, 'wink') + me(-10, 34, 166, who(o, 'think', 'stand', 'beret'))
  ] },
  lawyer: { bg: ['lime', 'paper', 'paper', 'paper', 'lime'], s: [
    (o) => man(o, 1, 272, 96, 104, 'panic', 'shkh') + say(196, 34, 'Засудить!', { z: 16 }) + an(l('M330 40l12-10M338 62h14M206 78l-12 6', 5), 'bli') + me(-14, 34, 166, who(o, 'base', 'stand', 'tie')),
    (o) => spot(o, 'tie', at(244, 90, 1.75, P.doc())),
    (o) => [214, 308].map((x, i) => at(x, 114, 0.92, l('M0-46v88M-22 42h44', 5) + p('M-40-44q40-40 80 0z', i ? W : Y, 5) + e(0, 10, 28, 7, W), 'bob', i * 0.4)).join('') + tag(262, 24, 'разрешение?', { f: W }) + me(-14, 34, 166, who(o, 'think', 'think', 'tie')),
    (o) => order(o, ['chat', 'scales', 'doc', 'hands'], 'tie', ic('scales', 236, 58, 1)),
    (o) => man(o, 0, 214, 92, 72, 'meh') + man(o, 3, 314, 92, 72, 'base') + desk(136) + ic('scales', 264, 106, 0.82) + me(-18, 34, 166, who(o, 'base', 'point', 'tie'))
  ] },
  architect: { bg: ['paper', 'paper', 'lime', 'paper', 'lime'], s: [
    (o) => p('M168 148V70h54V38l36-14 36 14v32h54v78z', W, 5) + p('M222 148V40l36-14 36 14v108z', Y, 5) + l('M258 26v122M222 74h72M222 110h72', 4) + ic('sciss', 330, 44, 0.75) + tag(196, 40, '−1/5') + l('M150 148h210', 5) + me(-20, 34, 166, who(o, 'panic', 'shrug', 'helmet')),
    (o) => split(o, ['ball', 'bulb', 'door', 'shield'], 'helmet'),
    (o) => p('M150 112h212v72h-212z', W, 5) + `<path class="m drf" d="M160 132q14-9 28 0t28 0 28 0 28 0 28 0 28 0" ${F('none', 4)}/><path d="M160 156q14-9 28 0t28 0 28 0 28 0 28 0 28 0" ${F('none', 4, G)}/>` + `<g class="m snk">${at(262, 74, 0.95, P.building())}</g>` + an(l('M206 92l-12-8M318 92l12-8', 5), 'bli') + me(-18, 34, 166, who(o, 'wow', 'stand', 'helmet')),
    (o) => spot(o, 'helmet', [0, 1].map((j) => [0, 1, 2].map((i) => r(158 + i * 64, 22 + j * 66, 54, 56, 6, W) + `<rect class="m win" style="--d:${(i * 2 + j) * 0.4}s" x="${166 + i * 64}" y="${30 + j * 66}" width="38" height="40" rx="3" fill="${(i + j) % 2 ? Y : G}"/>` + l(`M${185 + i * 64} ${30 + j * 66}v40`, 3)).join('')).join('') + tag(300, 162, '= ?', { w: 54 })),
    (o) => r(178, 86, 160, 66, 5, W, 5) + `<path class="drw" pathLength="100" d="M190 86q68-76 136 0" ${F(Y, 5)}/>` + l('M258 48v38M224 60l68 26M292 60l-68 26', 4) + c(258, 60, 11, W, 4) + [196, 226, 278, 308].map((x, i) => `<rect class="m win" style="--d:${i * 0.4}s" x="${x}" y="104" width="16" height="18" rx="3" fill="${K}"/>`).join('') + r(249, 116, 20, 36, 3, K) + hd(o, 0, 206, 158, 38, 'joy', 'jmp') + hd(o, 1, 312, 158, 38, 'joy', 'jmp', 0.3) + me(-20, 34, 166, who(o, 'joy', 'think', 'helmet'))
  ] },
  teacher: { bg: ['paper', 'lime', 'paper', 'paper', 'lime'], s: [
    (o) => at(256, 48, 0.95, P.board()) + hd(o, 0, 190, 140, 60, 'joy', 'jmp') + hd(o, 1, 250, 146, 60, 'wink', 'jmp', 0.25) + hd(o, 2, 312, 140, 60, 'joy', 'jmp', 0.5) + `<g class="m fly">${p('M150 80l34-14-10 26-9-8z', W, 4)}</g>` + me(-20, 34, 166, who(o, 'panic', 'shrug', 'tie')),
    (o) => order(o, ['bulb', 'board', 'pencil', 'check'], 'tie', at(240, 52, 0.92, P.board())),
    (o) => hd(o, 0, 184, 62, 58, 'panic', 'bob') + hd(o, 1, 184, 132, 58, 'think', 'bob', 0.3) + hd(o, 2, 308, 62, 58, 'meh', 'bob', 0.2) + hd(o, 5, 308, 132, 58, 'meh', 'bob', 0.5) + l('M246 24v132', 4) + an(t(224, 56, '?', 28) + t(222, 132, '?', 24), 'bli') + an(t(346, 40, 'z', 20) + t(350, 108, 'z', 18), 'flo') + me(-28, 38, 160, who(o, 'think', 'think', 'tie')),
    (o) => split(o, ['books', 'bulb', 'chat', 'phone'], 'tie'),
    (o) => man(o, 3, 306, 98, 86, 'think') + at(212, 92, 1.2, P.doc(lines(-20, -14, [34, 40, 26], 12) + an(c(8, 28, 15, Y) + t(8, 35, '3', 20), 'pul'))) + say(272, 30, '+1 балл?', { z: 16, tail: 'r' }) + me(-18, 34, 166, who(o, 'think', 'stand', 'tie'))
  ] },
  ecologist: { bg: ['paper', 'paper', 'lime', 'paper', 'lime'], s: [
    (o) => p('M140 98q40-14 74 0t74 0 76 0v84h-224z', Y, 5) + [0, 1].map((i) => `<path class="m drf" style="--d:${i * 0.6}s" d="M168 ${122 + i * 26}q14-9 28 0t28 0 28 0 28 0 28 0" ${F('none', 4)}/>`).join('') + `<g class="m awy">${at(262, 132, 0.8, P.fish())}</g><g class="m awy" style="--d:.9s">${at(232, 158, 0.55, P.fish())}</g>` + say(296, 40, 'Где рыба?', { z: 16, tail: 'r' }) + l('M196 96V44M196 44q26 0 26 22', 4) + me(-20, 34, 166, who(o, 'think', 'think', 'bucket')),
    (o) => order(o, ['map', 'bottle', 'thermo', 'chart'], 'bucket', at(240, 52, 0.98, P.map())),
    (o) => spot(o, 'bucket', p('M140 66q36-12 70 0t70 0 84 0v72h-224z', W, 5) + [176, 226, 276, 326].map((x, i) => at(x, 48, 1, l('M0 4v30', 4) + c(0, -10, 15, i === 2 && o.res ? K : Y) + t(0, -4, i + 1, 16, i === 2 && o.res ? Y : K), 'bob', i * 0.2)).join('') + [170, 200, 224, 250, 332].map((x, i) => an(c(x, 116 - (i % 2) * 14, 5, W, 3), 'bub', i * 0.35)).join('')),
    (o) => p('M196 100V58l26 14V58l26 14V58l26 14v28z', W, 5) + r(286, 30, 16, 70, 3, W, 5) + [0, 1].map((i) => an(c(296 + i * 10, 18, 9, W), 'rs2', i * 0.8)).join('') + r(262, 100, 98, 14, 4, K) + p('M150 134q36-12 70 0t70 0 72 0v48h-212z', Y, 5) + `<g class="m fall">${p('M268 114v22q9 8 18 0v-22z', W, 4)}</g>` + `<path class="m drf" d="M166 156q14-9 28 0t28 0 28 0 28 0 28 0" ${F('none', 4)}/>` + p('M206 84a13 13 0 0 1 24-6l-11 10z', Y, 4) + me(-22, 34, 166, who(o, 'wow', 'point', 'bucket')),
    (o) => at(206, 88, 1.25, P.doc(lines(-20, -30, [22], 10) + at(-2, 10, 0.4, P.chart()))) + at(296, 84, 1.05, P.map(), 'bob', 0.3) + ic('pencil', 254, 146, 0.65) + me(-16, 34, 166, who(o, 'wink', 'stand', 'bucket'))
  ] },
  founder: { bg: ['lime', 'paper', 'paper', 'paper', 'night'], s: [
    (o) => man(o, 0, 306, 94, 88, 'wink') + ic('bag', 176, 126, 0.98) + tag(168, 40, '20 млн ₸') + at(238, 62, 0.92, c(0, 0, 24, W, 5) + `<g class="m nud">${p('M0 0V-24A24 24 0 0 1 14 19.4z', Y, 5)}</g>`) + t(238, 104, '40%', 17) + me(-20, 34, 166, who(o, 'wow', 'stand', 'badge')),
    (o) => man(o, 5, 294, 96, 98, 'meh', 'shkh') + at(208, 98, 1, c(0, 0, 30, W, 6) + c(0, 0, 8, Y, 5) + l('M0-8v-20M-8 3l-18 8M8 3l18 8', 6), 'wig') + say(270, 28, 'Контроль — наш!', { z: 14, tail: 'r' }) + me(-22, 34, 166, who(o, 'think', 'shrug', 'badge')),
    (o) => order(o, ['chat', 'star', 'gears', 'mega'], 'badge', `<g class="m rac">${at(190, 40, 0.62, `<g transform="rotate(90)">${P.rocket()}</g>`)}</g><g class="m rac" style="--d:.5s">${at(170, 82, 0.62, `<g transform="rotate(90)">${P.rocket()}</g>`)}</g>` + l('M340 18v80', 5)),
    (o) => split(o, ['laptop', 'mega', 'check', 'piggy'], 'badge'),
    (o) => ic('rocket', 262, 96, 1.45, 'lft') + an(l('M212 60v24M314 50v24M206 116v16M322 108v16', 5, W), 'bli') + man(o, 0, 324, 128, 58, 'wink') + say(196, 34, 'Ну что?', { z: 16 }) + me(-6, 34, 166, who(o, 'wink', 'point', 'badge'))
  ] },
  analyst: { bg: ['paper', 'lime', 'paper', 'paper', 'lime'], s: [
    (o) => at(254, 88, 1.45, P.drop20()) + me(-16, 34, 166, who(o, 'wow', 'think', 'badge')),
    (o) => spot(o, 'badge', r(152, 20, 198, 132, 10, W, 5) + p('M152 30a10 10 0 0 1 10-10h178a10 10 0 0 1 10 10v14h-198z', K, 0) + [0, 1, 2, 3].map((j) => l(`M152 ${70 + j * 27}h198`, 3)).join('') + l('M222 44v108M292 44v108', 3) + [0, 1, 2, 3].map((j) => lines(164, 54 + j * 27, [40 - (j % 2) * 10], 1, K, 6) + lines(234, 54 + j * 27, [44 - (j % 3) * 8], 1, G, 6) + t(322, 63 + j * 27, [24, 31, o.res ? 250 : 42, 19][j], 15)).join('')),
    (o) => at(218, 92, 1.5, P.phone(r(-17, -26, 34, 24, 4, D, 3) + l('M-20-40l12 16-7 10 14 14-4 12', 3) + `<g class="m jit">${r(-16, 14, 32, 13, 5, K, 0)}${t(0, 23.5, 'Оплата', 7.5, Y)}</g>`)) + at(308, 84, 1, l('M-20-4a22 22 0 0 1 40-8M20 4a22 22 0 0 1-40 8M20-24v13h-13M-20 24V11h13', 6), 'spq') + me(-16, 34, 166, who(o, 'think', 'point', 'badge')),
    (o) => split(o, ['calc', 'chart', 'target', 'chat'], 'badge'),
    (o) => at(206, 76, 1.05, P.drop20()) + l('M206 122v22M182 146h48', 5) + man(o, 1, 318, 108, 76, 'meh') + say(310, 40, 'Кто?', { z: 17, tail: 'r' }) + me(-18, 34, 166, who(o, 'base', 'point', 'badge'))
  ] }
};

/* ---------- ещё 14 смен (24.12): те же кубики — герой в форме, предметы, собеседник ----------
   ch — разговор или решение: a и b — предметы, x.man — кто рядом, x.say — реплика; sp — «найди»: строки на листе, x.k — предмет в углу */
const ch = (acc, a, b, x) => (o) => { x = x || {}; const m = x.man != null;
  return (m ? man(o, x.man, 302, 104, 80, x.me || 'base', x.mc) + (a ? ic(a, 206, 104, 0.95, 'bob') : '') : ic(a, 232, 102, 1.35, x.ac || 'bob') + (b ? ic(b, 318, 60, 0.72, 'flo', 0.4) : ''))
    + me(-10, 34, 166, who(o, x.emo || 'think', x.pose || 'think', acc)) + (x.tag ? tag(m ? 206 : 232, 162, x.tag) : '') + (x.say ? say(m ? 236 : 222, 28, x.say, { z: 15, tail: m ? 'r' : '' }) : ''); };
const sp = (acc, k, head, w) => (o) => spot(o, acc, r(156, 20, 190, 134, 10, W, 5) + p('M156 30a10 10 0 0 1 10-10h170a10 10 0 0 1 10 10v18h-190z', K, 0) + t(170, 40, head, 14, Y, 'start') + lines(170, 64, w || [108, 140, 92, 126, 74], 17, K, 7) + at(326, 144, 0.62, P[k]()));
const or = (acc, icons, x) => (o) => order(o, icons, acc, x ? x(o) : '');
const sl = (acc, icons) => (o) => split(o, icons, acc);
const two = (a, b) => () => ic(a, 206, 58, 0.95, 'bob') + ic(b, 296, 58, 0.85, 'flo', 0.3);
Object.assign(SHIFT, {
  cybersecurity: { bg: ['night', 'paper', 'lime', 'paper', 'night'], s: [
    ch('headset', 'phish', 'lock', { emo: 'panic', pose: 'point', ac: 'jit' }), sp('headset', 'phish', 'Входящие'), or('headset', ['lock', 'db', 'bug', 'key'], two('screen', 'shield')),
    ch('headset', 'sheet', 'clock', { tag: '300 пациентов' }), ch('headset', 'shield', '', { man: 1, me: 'think', say: 'А если снова?' })] },
  pediatrician: { bg: ['lime', 'paper', 'paper', 'lime', 'paper'], s: [
    ch('steth', 'chairs', '', { man: 2, me: 'panic', mc: 'shkh', say: 'Уже час ждём!' }), or('steth', ['hands', 'steth', 'thermo', 'chat'], (o) => hd(o, 5, 212, 58, 66, 'panic', 'shkh') + ic('ball', 296, 62, 0.8, 'bob')), sp('steth', 'heart', 'Вес по месяцам'),
    ch('steth', 'syringe', '', { man: 3, me: 'meh', say: 'В чате пишут…' }), sl('steth', ['bed', 'truck', 'sheet', 'phone'])] },
  pharmacist: { bg: ['paper', 'lime', 'paper', 'paper', 'night'], s: [
    sp('coat', 'pill', 'Рецепт'), ch('coat', 'pill', '', { man: 4, me: 'meh', say: 'Ну продайте!' }), sl('coat', ['chat', 'truck', 'cal', 'shelf']),
    ch('coat', 'shelf', '', { man: 2, me: 'think', say: 'А что дешевле?' }), ch('coat', 'thermo', 'phone', { emo: 'wow', tag: '+11 °C', ac: 'jit' })] },
  petroleum_engineer: { bg: ['night', 'paper', 'night', 'paper', 'lime'], s: [
    ch('helmet+vest', 'pump', 'clock', { tag: 'вдвое медленнее' }), sl('helmet+vest', ['line', 'calc', 'pump', 'chat']), sp('helmet+vest', 'oil', 'Приборы · 04:00'),
    or('helmet+vest', ['mega', 'pump', 'lock', 'sheet'], two('oil', 'clock')), ch('helmet+vest', 'phone', '', { man: 2, me: 'meh', say: 'Когда продолжим?' })] },
  robotics_engineer: { bg: ['paper', 'lime', 'night', 'paper', 'lime'], s: [
    or('goggles', ['mega', 'lock', 'robot', 'check'], two('robot', 'key')), ch('goggles', 'robot', 'gears', { emo: 'think', ac: 'jit' }), sp('goggles', 'chip', 'box · gripper', [92, 86, 92, 84, 124]),
    ch('goggles', 'truck', 'clock', { tag: '2 часа', emo: 'wow' }), ch('goggles', 'gears', '', { man: 0, me: 'wink', say: 'Чтоб не повторялось' })] },
  advocate: { bg: ['paper', 'night', 'paper', 'paper', 'lime'], s: [
    ch('tie', 'brief', '', { man: 3, me: 'meh', say: 'Сразу допрос!' }), ch('tie', 'chat', '', { man: 0, me: 'panic', mc: 'shkh', say: 'Я не брал…' }), sp('tie', 'clock', 'Материалы дела'),
    or('tie', ['camera', 'chat', 'doc', 'court'], two('camera', 'clock')), ch('tie', 'phone', '', { man: 5, me: 'think', say: 'Расскажи в сети!' })] },
  notary: { bg: ['paper', 'lime', 'paper', 'paper', 'lime'], s: [
    sp('tie', 'stamp', 'Договор'), ch('tie', 'key', '', { man: 2, me: 'meh', say: 'Она не против!' }), ch('tie', 'doc', '', { man: 5, me: 'think', say: 'Да-да…', emo: 'meh' }),
    or('tie', ['check', 'doc', 'chat', 'pencil'], two('stamp', 'key')), ch('tie', 'cal', 'clock', { tag: '14 человек', emo: 'wow' })] },
  financial_analyst: { bg: ['paper', 'lime', 'paper', 'paper', 'lime'], s: [
    ch('tie', 'doc', 'gears', { tag: 'окупится быстро?' }), ch('tie', 'line', '', { man: 0, me: 'joy', say: 'Продажи +9 млн ₸!' }), sp('tie', 'calc', 'Расчёт'),
    sl('tie', ['coins', 'bag', 'truck', 'hands']), ch('tie', 'coins', '', { man: 3, me: 'think', say: 'Покупаем?' })] },
  videographer: { bg: ['paper', 'lime', 'paper', 'paper', 'lime'], s: [
    or('cam', ['doc', 'camera', 'play', 'clapper'], two('camera', 'sun')), ch('cam', 'camera', '', { man: 1, me: 'wink', emo: 'panic', pose: 'point', say: 'Щёлк!' }), sl('cam', ['clapper', 'timeline', 'mic', 'palette']),
    ch('cam', 'timeline', 'mic', { tag: 'чей это трек?' }), ch('cam', 'play', '', { man: 2, me: 'wow', say: 'Где тётя?' })] },
  game_designer: { bg: ['night', 'lime', 'paper', 'paper', 'night'], s: [
    sp('headset', 'gamepad', 'Начали → прошли'), ch('headset', 'boss', 'gamepad', { tag: 'Айдахар', emo: 'wow' }), sl('headset', ['boss', 'gears', 'bulb', 'gamepad']),
    ch('headset', 'coins', '', { man: 3, me: 'wink', say: 'Продадим меч?' }), ch('headset', 'gamepad', '', { man: 5, me: 'think', say: 'Куда нажимать?' })] },
  psychologist: { bg: ['lime', 'paper', 'paper', 'lime', 'paper'], s: [
    ch('none', 'chairs', '', { man: 3, me: 'panic', say: 'Паникуют!' }), or('none', ['check', 'lock', 'heart', 'puzzle'], two('chairs', 'cup')), ch('none', 'door', '', { man: 2, me: 'think', say: 'Что рассказала?' }),
    ch('none', 'brain', '', { man: 0, me: 'meh', say: 'Плохо сплю…', emo: 'base' }), sl('none', ['chat', 'chairs', 'hands', 'cup'])] },
  methodist: { bg: ['paper', 'lime', 'paper', 'paper', 'lime'], s: [
    ch('headset', 'cards', '', { man: 3, me: 'joy', say: 'Здесь всё важное!', tag: '80 слайдов' }), ch('headset', 'phone', 'mic', { tag: 'впервые онлайн' }), or('headset', ['target', 'puzzle', 'pencil', 'hands'], two('phone', 'play')),
    sp('headset', 'cards', 'Задания урока'), ch('headset', 'phone', '', { man: 4, me: 'joy', say: 'Диктую код…', emo: 'panic' })] },
  biotechnologist: { bg: ['lime', 'paper', 'paper', 'lime', 'paper'], s: [
    or('coat+goggles', ['check', 'flask', 'dna', 'thermo'], two('flask', 'micro')), ch('coat+goggles', 'flask', 'bug', { emo: 'wow', ac: 'jit', tag: 'контроль скис' }), sp('coat+goggles', 'flask', 'pH по часам'),
    ch('coat+goggles', 'micro', 'dna', { tag: '2 из 3' }), sl('coat+goggles', ['shield', 'flask', 'truck', 'doc'])] },
  geologist: { bg: ['paper', 'lime', 'paper', 'night', 'paper'], s: [
    ch('bucket+vest', 'mount', 'map', { pose: 'point' }), sl('bucket+vest', ['pick', 'map', 'target', 'mount']), or('bucket+vest', ['core', 'camera', 'pick', 'flask'], two('core', 'sun')),
    ch('bucket+vest', 'core', 'clock', { tag: '200 метров', emo: 'meh' }), sp('bucket+vest', 'core', 'Медь, % на метр')] }
});
const EMO_R = { ok: 'joy', bad: 'panic', mid: 'base' };
function shift(id, i, o) {
  const s = SHIFT[id]; if (!s || !s.s[i]) return '';
  o = Object.assign({ arch: 'akadem' }, o); o.emo = EMO_R[o.res] || 'base';
  return wrap(s.bg[i], s.s[i](o), o.res);
}

/* ---------- 24 профессии: герой в форме и три предмета; день — утро, день, вечер ---------- */
const PROF = {
  frontend: ['headset', 'joy', 'screen', 'phone', 'palette', 'chat laptop', 'screen palette', 'phone bug'],
  data_analyst: ['badge', 'think', 'line', 'db', 'chart', 'db laptop', 'chart line', 'chat chart'],
  cybersecurity: ['headset', 'wink', 'shield', 'lock', 'screen', 'screen lock', 'bug shield', 'phish chat'],
  surgeon: ['cap+steth', 'base', 'ecg', 'sciss', 'syringe', 'bed check', 'sciss clock', 'truck ecg'],
  pediatrician: ['steth', 'joy', 'thermo', 'heart', 'steth', 'thermo syringe', 'chat heart', 'check laptop'],
  pharmacist: ['coat', 'wink', 'shelf', 'pill', 'doc', 'pill chat', 'shelf thermo', 'check pill'],
  architect: ['helmet', 'think', 'building', 'plan', 'ruler', 'plan pencil', 'building chat', 'crane check'],
  petroleum_engineer: ['helmet+vest', 'base', 'pump', 'oil', 'line', 'line laptop', 'gears chat', 'pump oil'],
  robotics_engineer: ['goggles', 'joy', 'robot', 'chip', 'solder', 'solder chip', 'laptop gears', 'robot star'],
  lawyer: ['tie', 'base', 'scales', 'doc', 'brief', 'doc pencil', 'chat scales', 'brief court'],
  advocate: ['tie', 'think', 'court', 'gavel', 'brief', 'chat key', 'books doc', 'mic court'],
  notary: ['tie', 'wink', 'stamp', 'doc', 'key', 'check doc', 'chat pencil', 'stamp key'],
  marketer: ['badge', 'joy', 'mega', 'like', 'line', 'line cup', 'bulb logos', 'like coins'],
  founder: ['badge', 'wink', 'rocket', 'bag', 'chat', 'chat cal', 'bag hands', 'phone chat'],
  financial_analyst: ['tie', 'think', 'sheet', 'calc', 'coins', 'sheet calc', 'books line', 'check coins'],
  graphic_designer: ['beret', 'joy', 'bezier', 'palette', 'logos', 'palette cup', 'logos pencil', 'doc clock'],
  videographer: ['cam', 'joy', 'camera', 'clapper', 'timeline', 'camera sun', 'timeline palette', 'play chat'],
  game_designer: ['headset', 'wink', 'gamepad', 'boss', 'level', 'level pencil', 'gamepad bug', 'boss gears'],
  teacher: ['tie', 'joy', 'board', 'books', 'pencil', 'board clock', 'books check', 'chat bulb'],
  psychologist: ['none', 'base', 'chairs', 'brain', 'heart', 'chairs chat', 'brain heart', 'chat cup'],
  methodist: ['headset', 'think', 'play', 'cards', 'puzzle', 'cards pencil', 'line play', 'puzzle bulb'],
  biotechnologist: ['coat+goggles', 'wow', 'flask', 'dna', 'micro', 'flask micro', 'chart dna', 'books bulb'],
  ecologist: ['bucket', 'joy', 'river', 'leaf', 'bottle', 'bottle wind', 'micro flask', 'doc leaf'],
  geologist: ['bucket+vest', 'wink', 'mount', 'pick', 'core', 'pick mount', 'core micro', 'map laptop']
};
const PBG = { it: 'night', med: 'lime', eng: 'paper', law: 'lime', biz: 'paper', art: 'lime', edu: 'paper', sci: 'paper' };
function prof(id, arch, dir) {
  const s = PROF[id]; if (!s) return '';
  const night = PBG[dir] === 'night', bg = night ? K : PBG[dir] === 'paper' ? D : Y;
  const deco = (night ? sky : '') + (bg === Y ? '' : `<circle cx="180" cy="142" r="128" fill="${Y}"/>`) + (bg === Y ? `<circle cx="180" cy="142" r="128" fill="${W}" opacity=".45"/>` : '');
  return `<svg viewBox="0 0 360 240" preserveAspectRatio="xMidYMid slice"><rect width="360" height="240" fill="${bg}"/>${deco}`
    + me(74, 52, 214, { arch, emo: s[1], pose: 'wave', acc: s[0] }) + [[2, 62, 84, 0.95], [3, 304, 172, 0.9], [4, 60, 188, 0.8]].map((q, k) => (night ? c(q[1], q[2], 50 * q[3] + 6, Y, 0) : '') + ic(s[q[0]], q[1], q[2], night ? q[3] * 0.74 : q[3], 'bob', 0.2 + k * 0.35)).join('') + '</svg>';
}
function moment(id, i) {
  const s = PROF[id]; if (!s || !s[5 + i]) return '';
  const [a, b] = s[5 + i].split(' '), bg = [D, Y, K][i] || D;
  const lum = i === 0 ? `<g class="m rse">${c(170, 32, 15, Y)}</g>` : i === 1 ? '' : `<circle cx="96" cy="74" r="62" fill="${Y}"/>` + [[22, 22], [176, 20], [186, 104], [14, 98]].map((q, k) => `<g class="m bli"${st(k * 0.4)}>${star(q[0], q[1], 0.4, W)}</g>`).join('');
  return `<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice"><rect width="200" height="130" fill="${bg}"/>${lum}${ic(a, 84, 72, 1)}${i === 2 ? c(160, 90, 30, Y, 0) : ''}${ic(b, i === 2 ? 160 : 158, i === 2 ? 90 : 92, i === 2 ? 0.44 : 0.58, 'flo', 0.4)}</svg>`;
}

/* ---------- плитки «Поступления» ---------- */
const TILE = {
  pair: (o) => [Y, 300, an(r(24, 30, 88, 88, 18, W, 5) + (o.a ? t(68, 93, o.a, 52) : ic('pencil', 68, 74, 0.9)), 'nud') + an(r(188, 30, 88, 88, 18, K, 0) + (o.b ? t(232, 93, o.b, 52, Y) : at(232, 74, 0.8, P.palette())), 'nud2') + at(150, 74, 1, l('M-12 0h24M0-12v24', 8), 'pul')],
  move: (o) => [D, 200, `<path d="M-4 112h208v40h-208z" fill="${K}"/><path class="m drf" d="M-20 124h30m20 0h30m20 0h30m20 0h30m20 0h30" stroke="${Y}" stroke-width="4"/>` + at(150, 66, 0.92, P.building()) + `<g class="m drv">${at(66, 88, 0.92, r(-34, -14, 58, 30, 6, Y, 5) + p('M24-6h12l10 12v10h-22z', W, 5) + r(-24, -32, 24, 18, 3, W) + r(2, -28, 16, 14, 3, W) + c(-18, 20, 8, W) + c(26, 20, 8, W))}</g>`],
  compare: (o) => [D, 200, at(100, 76, 1.05, l('M0-34v76M-22 44h44', 6) + `<g class="m tlt"><circle r="66" cy="-34" fill="none"/>${l('M-58-34h116', 6)}${at(-58, -4, 1, l('M0-30v14', 3) + p('M-24-2h48l-24-16z', Y) + r(-20, -2, 40, 22, 2, W) + l('M-10 2v14M0 2v14M10 2v14', 3))}${at(58, -4, 1, l('M0-30v14', 3) + r(-18, -14, 36, 34, 4, K) + star(0, 3, 1, Y))}</g>`)],
  mini: (o) => [K, 300, `<circle cx="206" cy="66" r="70" fill="${Y}"/>` + at(206, 64, 1.1, P.board(t(0, -10, '3 задачи', 19, W) + an(t(0, 18, '5 минут', 17, Y), 'pul'))) + at(70, 70, 1, P.clock()) + [[24, 24], [122, 20], [118, 112], [22, 112]].map((q, k) => `<g class="m bli"${st(k * 0.4)}>${star(q[0], q[1], 0.5, W)}</g>`).join('')],
  radar: (o) => [K, 300, at(150, 74, 1, [58, 40, 22].map((q) => `<circle r="${q}" fill="none" stroke="${Y}" stroke-width="3" opacity="${0.35 + (58 - q) / 90}"/>`).join('') + `<g class="m spn"><circle r="58" fill="none"/><path d="M0 0L0-58A58 58 0 0 1 41-41z" fill="${Y}" opacity=".55"/></g>` + [[-26, -18], [18, 26], [34, -16]].map((q, k) => an(c(q[0], q[1], 6, W, 0), 'bli', k * 0.5)).join('') + c(0, 0, 6, Y, 0))]
};
/* один предмет на прозрачном фоне */
const prop = (k) => P[k] ? `<svg viewBox="-64 -64 128 128">${P[k]()}</svg>` : '';
function tile(name, o) {
  const f = TILE[name]; if (!f) return ''; const [bg, w, inner] = f(o || {});
  return `<svg viewBox="0 0 ${w} 148" preserveAspectRatio="xMidYMid slice"><rect width="${w}" height="148" fill="${bg}"/>${inner}</svg>`;
}

/* перерисовка экрана не должна дёргать сцену: анимации продолжаются с того же места, заново играет только .fx */
let cur = { k: null, t0: 0 };
function sync(el, key) {
  if (!el || !el.getAnimations) return;
  if (cur.k !== key) { cur = { k: key, t0: performance.now() }; return; }
  const dt = performance.now() - cur.t0;
  try { el.getAnimations({ subtree: true }).forEach((a) => { const n = a.effect && a.effect.target; if (n && !n.closest('.fx')) a.currentTime = dt; }); } catch (x) { /* старый браузер — сцена просто начнётся сначала */ }
}
window.VibeScenes = { shift, prof, moment, tile, prop, sync, P, SHIFT, PROF, TILE };
})();
