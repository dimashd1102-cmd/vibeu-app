/* Герои VibeU — 7 архетипов вайб-теста в полный рост: эмоции и позы.
   Причёски, фирменные лица и одежда взяты из прототипа (продукт/прототип/app.js, функция avatar) —
   при правке аватара в приложении переносить сюда, чтобы герои в роликах совпадали с героями в приложении.
   Использование: VibeHeroes.figure(arch, {emo, pose}) → SVG-строка, VibeHeroes.head(arch, emo) → голова. */
(function () {
const STAR = '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>';
const AV_HAIR = {
  aktivist: '<path d="M78 110 83 70l17 15 9-31 19 23 16-27 12 29 17-14 5 45q-49-24-98 0z" fill="#111"/>',
  starter: '<path d="M79 106q0-48 49-48t49 48z" fill="#111"/><rect x="150" y="93" width="64" height="14" rx="7" fill="#111"/><circle cx="128" cy="57" r="5" fill="#111"/><path d="M97 93q31-11 62 0" fill="none" stroke="#D4FF00" stroke-width="5" stroke-linecap="round"/>',
  akadem: '<path d="M78 114q-4-56 50-56t50 56q-12-28-46-32-36 6-54 32z" fill="#111"/><g fill="none" stroke="#111" stroke-width="5" stroke-linecap="round"><circle cx="110" cy="118" r="15"/><circle cx="146" cy="118" r="15"/><path d="M125 118h6M95 115l-15-4M161 115l15-4"/></g>',
  creator: '<path d="M82 106q8-32 46-36 38 2 46 36-20-20-46-22-28 4-46 22z" fill="#111"/><ellipse cx="124" cy="72" rx="60" ry="21" transform="rotate(-9 124 72)" fill="#111"/><circle cx="131" cy="47" r="7" fill="#111"/>',
  sport: '<path d="M80 102q4-44 48-44t48 44q-48-18-96 0z" fill="#111"/><path d="M79 99q49-20 98 0v15q-49-20-98 0z" fill="#D4FF00" stroke="#111" stroke-width="5" stroke-linejoin="round"/>',
  global: '<path d="M82 106q4-42 46-42t46 42q-46-16-92 0z" fill="#111"/><path d="M71 124q0-68 57-68t57 68" fill="none" stroke="#111" stroke-width="10" stroke-linecap="round"/><rect x="59" y="108" width="24" height="38" rx="12" fill="#111"/><rect x="173" y="108" width="24" height="38" rx="12" fill="#111"/><rect x="68" y="118" width="6" height="18" rx="3" fill="#D4FF00"/><rect x="182" y="118" width="6" height="18" rx="3" fill="#D4FF00"/>',
  chill: '<g fill="#111"><circle cx="91" cy="86" r="20"/><circle cx="113" cy="69" r="22"/><circle cx="143" cy="69" r="22"/><circle cx="166" cy="86" r="20"/><circle cx="79" cy="106" r="12"/><circle cx="178" cy="106" r="12"/></g>'
};
const avLine = (d, sw = 5.5, c = '#111') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const AV_DOTS = '<circle cx="110" cy="118" r="5.5"/><circle cx="146" cy="118" r="5.5"/>';
/* лицо: [глаза, брови и рот] — у каждого архетипа своя эмоция */
const AV_FACE = {
  aktivist: [AV_DOTS, avLine('M101 103q9-7 18 0M137 103q9-7 18 0', 5) + '<path d="M111 136h34q-2 17-17 17t-17-17z" fill="#111"/>'],
  starter: [AV_DOTS, avLine('M101 104h17M138 102l17-6', 5) + avLine('M113 141q15 8 30-5')],
  akadem: [AV_DOTS, avLine('M117 142q11 6 22 0')],
  creator: ['<circle cx="110" cy="118" r="5.5"/>' + avLine('M139 119q7-7 14 0', 5), avLine('M112 138q16 13 32 0')],
  sport: [AV_DOTS, avLine('M101 102l17 5M155 102l-17 5', 5) + avLine('M114 140q14 7 28 0')],
  global: [AV_DOTS, avLine('M101 104q9-5 18 0M137 104q9-5 18 0', 5) + avLine('M109 136q19 17 38 0')],
  chill: [avLine('M103 118q7 6 14 0M139 118q7 6 14 0', 5), avLine('M114 139q14 9 28 0')]
};
function avOutfit(arch, fill) {
  const w = (d, sw = 6, c = '#fff') => avLine(d, sw, c);
  switch (arch) {
    case 'aktivist': return w('M100 186q28 22 56 0') + w('M118 205v19M138 205v19', 5);
    case 'starter': return w('M104 184l24 24 24-24', 6, fill) + w('M128 211v45', 4);
    case 'akadem': return '<path d="M103 182l25 22-17 13zM153 182l-25 22 17 13z" fill="#fff" stroke="#111" stroke-width="4" stroke-linejoin="round"/>';
    case 'creator': return w('M104 184q24 14 48 0', 8) + w('M68 219h120M56 241h144', 6);
    case 'sport': return w('M105 183l23 21 23-21', 8, fill) + w('M66 216l14-20M190 216l-14-20', 7);
    case 'global': return w('M92 190v66M164 190v66', 12, '#9A9A94') + w('M107 184q21 14 42 0', 5);
    default: return w('M100 186q28 22 56 0') + w('M118 205v17M138 205v17', 5) + w('M96 256q2-21 32-21t32 21', 5);
  }
}

/* ---------- эмоции: [глаза, брови и рот]. «Фирменная» — лицо архетипа из приложения ---------- */
const L = avLine;
const EMO = {
  base:  { name: 'Фирменная' },
  joy:   { name: 'Радость', f: [L('M102 120q8-10 16 0M138 120q8-10 16 0', 5.5), '<path d="M109 134h38q-2 21-19 21t-19-21z" fill="#111"/>'] },
  wow:   { name: 'Вау', f: ['<circle cx="110" cy="118" r="7.5"/><circle cx="146" cy="118" r="7.5"/>', L('M100 99q10-8 20 0M136 99q10-8 20 0', 5) + '<ellipse cx="128" cy="145" rx="8" ry="10" fill="#111"/>'] },
  think: { name: 'Думает', f: ['<circle cx="106" cy="114" r="5.5"/><circle cx="142" cy="114" r="5.5"/>', L('M101 104q9-4 18 0M137 98q9-5 18 2', 5) + L('M117 143q10-4 22 1')] },
  wink:  { name: 'Хитрый', f: ['<circle cx="110" cy="118" r="5.5"/>' + L('M139 119q7-6 14 0', 5), L('M101 104q9-5 18 0M137 106h18', 5) + L('M113 139q17 10 32-5')] },
  meh:   { name: 'Ну такое', f: [L('M103 119h14M139 119h14', 5.5), L('M102 108h16M138 108h16', 4.5) + L('M114 144q7-5 14 0t14 0')] },
  panic: { name: 'Паника', f: ['<circle cx="110" cy="119" r="4"/><circle cx="146" cy="119" r="4"/>', L('M101 100l17 6M155 100l-17 6', 5) + '<path d="M114 148q0-12 14-12t14 12z" fill="#111"/>'] }
};

/* ---------- позы: точки руки [плечо, локоть, кисть]; cross — рука поверх тела ---------- */
const STAND_L = [[74, 206], [44, 254], [48, 298]], STAND_R = [[182, 206], [212, 254], [208, 298]];
const POSE = {
  stand: { name: 'Стоит', l: STAND_L, r: STAND_R },
  wave:  { name: 'Машет', l: STAND_L, r: [[178, 206], [218, 186], [228, 128]] },
  cheer: { name: 'Празднует', l: [[78, 206], [44, 168], [36, 110]], r: [[178, 206], [212, 168], [220, 110]] },
  think: { name: 'Думает', l: STAND_L, r: [[178, 206], [198, 252], [154, 180]], cross: true },
  point: { name: 'Показывает', l: STAND_L, r: [[178, 206], [216, 222], [254, 204]] },
  shrug: { name: 'Пожимает плечами', l: [[78, 206], [42, 242], [28, 206]], r: [[178, 206], [214, 242], [228, 206]] }
};

const ARCH = [
  { id: 'aktivist', name: 'Движ-активист', tag: 'Ты не ждёшь движа. Ты его запускаешь', str: ['Собирать людей', 'Договариваться', 'Не теряться перед толпой'], role: 'Зовёт всех на день открытых дверей, ведёт рубрики про студжизнь и клубы' },
  { id: 'starter', name: 'Стартапер', tag: 'Видишь проблему — видишь возможность', str: ['Замечать возможности', 'Быстро решать', 'Убеждать'], role: 'Про карьеру, стажировки и деньги: что даст вуз, кроме пар' },
  { id: 'akadem', name: 'Академ-бро', tag: 'Сначала разобраться, потом спорить', str: ['Глубоко копать', 'Проверять факты', 'Держать фокус'], role: 'Разбирает цифры и правила: ЕНТ, гранты, проходные — всё с источником' },
  { id: 'creator', name: 'Креатор', tag: 'Делаешь не как все — и это видно', str: ['Придумывать с нуля', 'Чувствовать стиль', 'Замечать детали'], role: 'Атмосфера, кампусы, творческие профессии и пробы' },
  { id: 'sport', name: 'Спортик', tag: 'Результат — это повторения, а не настроение', str: ['Дисциплина', 'Держать удар', 'Играть за команду'], role: 'Дорожная карта и серии: шаг за шагом до поступления' },
  { id: 'global', name: 'Глобал', tag: 'Твой город — точка старта, а не предел', str: ['Открытость новому', 'Находить общий язык', 'Привыкать к новому месту'], role: 'Обмены, языки, международные программы вузов' },
  { id: 'chill', name: 'Чилл-баланс', tag: 'Делаешь дело и не выгораешь', str: ['Спокойствие под давлением', 'Свой ритм', 'Трезвый взгляд'], role: 'Снимает панику: «спокойно, вот план» перед ЕНТ и дедлайнами' }
];

function faceParts(arch, emo) {
  const e = EMO[emo];
  return e && e.f ? e.f : (AV_FACE[arch] || AV_FACE.chill);
}
function headSvg(arch, emo) {
  const a = AV_FACE[arch] ? arch : 'chill', f = faceParts(a, emo);
  return '<g class="hd"><circle cx="80" cy="120" r="9" fill="#fff" stroke="#111" stroke-width="6"/><circle cx="176" cy="120" r="9" fill="#fff" stroke="#111" stroke-width="6"/><rect x="80" y="62" width="96" height="104" rx="46" fill="#fff" stroke="#111" stroke-width="6"/>'
    + '<circle cx="98" cy="136" r="7" fill="#E6E6E1"/><circle cx="158" cy="136" r="7" fill="#E6E6E1"/><g class="av-eyes" fill="#111">' + f[0] + '</g>' + f[1] + '</g>' + AV_HAIR[a];
}
function arm(p, cross) {
  const d = 'M' + p.map((q) => q.join(' ')).join('L');
  const under = cross ? '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>' : '';
  const h = p[2];
  return under + '<path d="' + d + '" fill="none" stroke="#111" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + h[0] + '" cy="' + h[1] + '" r="13" fill="#fff" stroke="#111" stroke-width="6"/>';
}
let uid = 0;
/* Герой в полный рост. opts: emo (ключ EMO), pose (ключ POSE), pin (значок-звёздочка, по умолчанию да) */
function figure(arch, opts) {
  opts = opts || {};
  const a = AV_FACE[arch] ? arch : 'chill', p = POSE[opts.pose] || POSE.stand, id = 'hc' + (++uid);
  const torso = 'M64 300V246c0-44 28-66 64-66s64 22 64 66v54q0 10-10 10H74q-10 0-10-10z';
  const pin = opts.pin === false ? '' : '<g transform="translate(78 222) scale(1.15)" fill="none" stroke="#D4FF00" stroke-width="3.4" stroke-linecap="round">' + STAR + '</g>';
  return '<svg viewBox="0 0 296 400" role="img" aria-label="' + ((ARCH.find((x) => x.id === a) || {}).name || 'Герой') + '"><g transform="translate(20 0)">'
    + '<g class="legs" stroke="#111" stroke-width="30" stroke-linecap="round"><path d="M108 296L106 368M148 296L150 368"/></g>'
    + '<rect x="82" y="362" width="42" height="24" rx="12" fill="#fff" stroke="#111" stroke-width="6"/><rect x="132" y="362" width="42" height="24" rx="12" fill="#fff" stroke="#111" stroke-width="6"/>'
    + arm(p.l)
    + (p.cross ? '' : arm(p.r))
    + '<defs><clipPath id="' + id + '"><path d="' + torso + '"/></clipPath></defs>'
    + '<path d="' + torso + '" fill="#111"/><g clip-path="url(#' + id + ')">' + avOutfit(a, '#D4FF00') + '</g>' + pin
    + '<path d="M112 150v32q16 10 32 0v-32z" fill="#fff" stroke="#111" stroke-width="6" stroke-linejoin="round"/>'
    + (p.cross ? arm(p.r, true) : '')
    + headSvg(a, opts.emo)
    + '</g></svg>';
}
/* Только голова — для сторис, стикеров и пузырей */
function head(arch, emo) {
  return '<svg viewBox="50 30 170 146" role="img" aria-label="' + ((ARCH.find((x) => x.id === arch) || {}).name || 'Герой') + '">' + headSvg(arch, emo) + '</svg>';
}
window.VibeHeroes = { ARCH, EMO, POSE, figure, head };
})();
