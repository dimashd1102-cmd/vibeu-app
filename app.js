/* VibeU — рабочий прототип мини-приложения. Ванильный JS, без сборки.
   Данные: window.VU_DATA (собирается из data/*.json скриптом build.py).
   В Telegram (позже): window.Telegram.WebApp — тема, BackButton, хаптика.
   Экономика: опыт (XP) — только за реальные дела: уровень и Ава.
              вайбы — за дела дня: открывают добавку (вторую смену). Не продаются и на призы не меняются. */
(function () {
'use strict';
const D = window.VU_DATA || {};
const APP = document.getElementById('app');
const TG = window.Telegram && window.Telegram.WebApp;
const IN_TG = !!(TG && TG.initData);
const KEY = 'vibeu-proto-v2';
const BOT_URL = 'https://t.me/vibeu_bot';
/* имя берём из Telegram только для приветствия на экране: никуда не отправляем и не сохраняем */
/* Перед запуском школьникам оба флага — false.
   DEMO — блок «Режим проверки» на главной. PARTNER_DEMO — вуз-партнёр «пример»: корпус с огоньком и плашка (решение основателя 23.12: в демо показываем, у школьников — после договора). */
const DEMO = true, PARTNER_DEMO = true;
const money = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
const EXTRA_COST = 80; /* вторая смена за день, вайбов */
const TG_NAME = (() => { try { return IN_TG && TG.initDataUnsafe && TG.initDataUnsafe.user ? String(TG.initDataUnsafe.user.first_name || '').slice(0, 20) : ''; } catch (e) { return ''; } })();
/* слой эффектов: тосты, конфетти, вайбы, экран уровня — живёт вне перерисовки экрана */
const FX = document.createElement('div'); FX.className = 'fx'; APP.parentNode.appendChild(FX);

/* ---------------- справочники ---------------- */
const SUBJECTS = [
  { id: 'math', n: 'Математика', d: ['it', 'eng', 'sci', 'biz'] },
  { id: 'phys', n: 'Физика', d: ['eng', 'sci'] },
  { id: 'inf', n: 'Информатика', d: ['it'] },
  { id: 'chem', n: 'Химия', d: ['med', 'sci'] },
  { id: 'bio', n: 'Биология', d: ['med', 'sci'] },
  { id: 'geo', n: 'География', d: ['sci', 'biz'] },
  { id: 'hist', n: 'История Казахстана', d: ['law', 'edu'] },
  { id: 'law', n: 'Право', d: ['law'] },
  { id: 'kaz', n: 'Казахский язык', d: ['edu', 'law'] },
  { id: 'lit', n: 'Русский язык и литература', d: ['edu', 'art', 'law'] },
  { id: 'eng', n: 'Английский', d: ['biz', 'law', 'edu'] },
  { id: 'art', n: 'Рисование', d: ['art'] },
  { id: 'music', n: 'Музыка', d: ['art', 'edu'] },
  { id: 'trud', n: 'Труд', d: ['eng', 'art'] },
  { id: 'pe', n: 'Физра', d: ['edu', 'med'] }
];
const CITIES = ['Алматы', 'Астана', 'Шымкент', 'Караганда', 'Другой город', 'Село или посёлок'];
const VIBE7 = [
  ['studlife', 'Студжизнь'], ['atmosphere', 'Атмосфера'], ['campus', 'Кампус'],
  ['international', 'Международность'], ['career', 'Карьера'], ['load', 'Лёгкая нагрузка'], ['money', 'Доступность']
];
const ACC = [
  null,
  { name: 'низкая', hint: 'Это черновик. Пройди карточки интересов — станет точнее.' },
  { name: 'средняя', hint: 'Уже неплохо. Пройди 2 пробы профессий — профиль станет точным.' },
  { name: 'высокая', hint: 'Профиль точный. Он всё равно меняется вместе с тобой.' }
];
const LEVELS = ['Новичок', 'Исследователь', 'Пробователь', 'Навигатор', 'Стратег', 'Профи', 'Легенда'];
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const TYPE_N = { news: 'Новость', event: 'Событие', deadline: 'Дедлайн', olympiad: 'Олимпиада', summer: 'Летняя школа', grant: 'Гранты' };

const FRIENDS = [{ id: 'ayan', name: 'Аян', arch: 'starter', sample: true }, { id: 'dana', name: 'Дана', arch: 'creator', sample: true }, { id: 'timur', name: 'Тимур', arch: 'akadem', sample: true }];
/* Вайб-дуэт: роль архетипа в команде — для названия пары («Фаундер и дизайнер»). По фану, не рекомендация */
const DUO_ROLE = { aktivist: 'организатор', starter: 'фаундер', akadem: 'аналитик', creator: 'дизайнер', sport: 'капитан', global: 'дипломат', chill: 'медиатор' };
/* Ссылка дуэта: duo_<архетип>_<3 направления>_<имя в base64url>. Только то, что видно в карточке, — без ответов теста.
   Telegram пропускает в start-параметре до 64 символов [A-Za-z0-9_-] */
const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => { try { return decodeURIComponent(escape(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')))); } catch (e) { return ''; } };

/* аналитика: события копим в S.ev; когда у бота появится приёмник, укажем EVENT_URL — уйдут туда без имени и контактов */
const EVENT_URL = null;
/* бот узнаёт, что человек вышел, только если тот открыл приложение с меткой тестера (?t=1). Остальные ничего не отправляют */
const BOT_API = 'https://vibeu-bot.dimashd1102.workers.dev/e';
/* Pro куплен, а не открыт режимом проверки: иначе бот никогда не спросит основателя про Pro */
const ownPro = () => !!S.pro && !(DEMO && S.demoAll);
/* что бот знает о человеке: только то, что нужно, чтобы написать по делу. Имени, школы и контактов здесь нет */
function botSnap() {
  const on = !!S.onboarded, r = S.route.name, h = S.hold && byId(PROBES, S.hold.id), p = on ? probeOfDay() : null, vd = vibeDone(S.vibe) || on;
  const e = S.ent.days[today()], bad = e && e.last ? e.last.ids.filter((id, i) => { const q = entQ(id); return q && q.c !== e.last.a[i]; }).length : 0;
  const top = on ? ranked(uniDir()).find((m) => !promo(m.u)) : null, lit = on ? litDirs() : new Set(), fresh = on ? PROBES.find((x) => !S.probes[x.id] && !lit.has(probeDir(x))) : null, g = String(S.profile.grade || '10'), road = on ? roadItems(g) : [], step = road.find((t) => !S.road[t.id]);
  let rad = 0, pair = ''; if (on && S.profile.ent && GR && !ownPro()) { const f = radarFree(); rad = f.all.filter((x) => !f.rows.includes(x)).length; pair = pairName(myPair()) || ''; }
  return {
    onb: on, ob: on || !S.ob || !['vibe', 'cards', 'match', 'reveal', 'dirs', 'shift', 'shiftres', 'offer'].includes(S.ob.step) ? '' : S.ob.step, obLeft: vd ? 0 : Math.max(1, VQ.length - arr(S.vibe && S.vibe.a).length),
    arch: vd ? myArch().id : '', pro: ownPro(), g, on: S.notify !== false, coins: S.coins, streak: streak(), day: Object.keys(S.days || {}).sort().pop() || '',
    hold: h ? h.id : '', left: h ? h.steps.length - (S.hold.i + 1) : 0, next: p && !S.probes[p.id] ? p.id : '', shifts: newShifts(),
    bad, err: bad > 3 && !ownPro() && !e.open ? bad - 3 : 0, ent: String(S.profile.ent || ''), rad, pair, uni: top ? top.u.id : '', uniName: top ? uShort(top.u) : '',
    step: step ? clean(step.title) : '', roadDone: road.filter((t) => S.road[t.id]).length, roadAll: road.length, duo: on ? duoCode() : '', build: fresh ? fresh.id : '', locks: S.locks || 0,
    proFrom: S.payWhat === 'probe' || r === 'probe' ? 'probe' : r === 'ent' ? 'ent' : r === 'radar' ? 'radar' : r === 'prof' ? 'prof' : ['uni', 'compare'].includes(r) ? 'uni' : S.proFrom || ''
  };
}
function ping(e, m) {
  try {
    if (!IN_TG || !S.tester || !TG.initData || !navigator.sendBeacon) return;
    navigator.sendBeacon(BOT_API, JSON.stringify({ d: TG.initData, e, m: m || '', s: botSnap() }));
  } catch (err) { console.warn('bot ping', err); /* бот не должен ломать приложение, но и молчать об ошибке нельзя */ }
}
function track(n, p) {
  try {
    if (!S.uid) S.uid = Math.random().toString(36).slice(2, 10);
    const e = { t: Date.now(), n, p: p || null };
    S.ev = (Array.isArray(S.ev) ? S.ev : []).concat([e]).slice(-300); save();
    if (EVENT_URL && navigator.sendBeacon) navigator.sendBeacon(EVENT_URL, JSON.stringify(Object.assign({ uid: S.uid }, e)));
  } catch (err) { /* аналитика не должна ломать приложение */ }
}
const CLASSMIX = { aktivist: 5, starter: 3, akadem: 6, creator: 4, sport: 4, global: 2, chill: 4 };

/* ---------------- иконки (линейные, 2 px) ---------------- */
const P = {
  bus: '<rect x="4" y="3.5" width="16" height="14" rx="3"/><path d="M4 11h16M8 17.5V20M16 17.5V20"/><circle cx="8" cy="14.3" r=".6"/><circle cx="16" cy="14.3" r=".6"/>',
  food: '<path d="M4 12h16a8 8 0 0 1-16 0zM9 4c-1 1.5 1 2.5 0 4M13 4c-1 1.5 1 2.5 0 4"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  bed: '<path d="M3 19v-9M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11.5" r="1.8"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  bag: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18"/>',
  uni: '<path d="M3 9.5 12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18"/>',
  path: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  star: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
  heart: '<path d="M12 20s-7.5-4.4-7.5-10A4.5 4.5 0 0 1 12 7.3 4.5 4.5 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  share: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.4-5.3 3.6-8.3.4 1.9 1.4 3 2.6 3.6C11.6 7 13 4.8 15 3c.2 3.4 3.5 5.6 3.5 11.2 0 4-2.7 6.8-6.5 6.8z"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  split: '<path d="M12 21v-7M12 14 6 8M12 14l6-6M6 3v5h5M18 3v5h-5"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20M12 8.5S10.5 4 8 4.5 7 8.5 12 8.5zM12 8.5s1.5-4.5 4-4 1 4-4 4z"/>',
  play: '<path d="M8 5.5v13l10-6.5z"/>',
  ext: '<path d="M7 17 17 7M9 7h8v8"/>',
  expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  doc: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.5" r="1"/><circle cx="18" cy="14" r="1"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 21h7M9.5 17h5v4h-5z"/>',
  tower: '<rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M9.5 7h1M13.5 7h1M9.5 11h1M13.5 11h1M9.5 15h1M13.5 15h1M3 21h18"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  insta: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/>',
  send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
  scale2: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  // направления
  it: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  med: '<path d="M6 3v5a4 4 0 0 0 8 0V3M10 12v3a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="11" r="2"/>',
  eng: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L3.5 17.5l3 3 5.7-5.7a4 4 0 0 0 5.3-5.3l-2.4 2.4-2.6-.4-.4-2.6z"/>',
  law: '<path d="M12 4v16M7 20h10M5 7h14M5 7l-2.5 6a3 3 0 0 0 5 0zM19 7l-2.5 6a3 3 0 0 0 5 0z"/>',
  biz: '<path d="M4 20V4M4 20h16M7.5 15l4-4 3 3L20 8.5M15.5 8.5H20V13"/>',
  art: '<path d="M14.5 4.5 19.5 9.5 10 19H5v-5zM12.5 6.5l5 5"/>',
  edu: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
  sci: '<path d="M9.5 3h5M10.5 3v6L5 18.5A1.7 1.7 0 0 0 6.5 21h11a1.7 1.7 0 0 0 1.5-2.5L13.5 9V3M7.5 15h9"/>'
};
const ic = (n, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
const starSvg = (w = 3) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" aria-hidden="true">${P.star}</svg>`;
const starIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.3 6.3L12 16.8 6.4 20l1.3-6.3L2.9 9.4l6.4-.7z"/></svg>';
const coinSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#D4FF00" stroke="#111" stroke-width="1.5"/><g stroke="#111" stroke-width="2.4" stroke-linecap="round"><path d="M12 6.5v11M7.2 9.2l9.6 5.6M7.2 14.8l9.6-5.6"/></g></svg>';
const coin = (n) => `<span class="coinv"><span class="coin">${coinSvg}</span>${typeof n === 'number' ? money(n) : n}</span>`;

/* ---------------- аватар (слои: bg, body, outfit, head, hair, item, level) ----------------
   Образ = архетип (причёска, лицо, одежда) + сфера (предмет) + уровень (узор, звезда, рамка).
   Только палитра бренда: лайм, чёрный, белый, серые. Плоско, без градиентов. */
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
function avatar(arch, sphere, bg, lvl) {
  const fill = bg === 'white' ? '#FFFFFF' : '#D4FF00';
  const a = AV_FACE[arch] ? arch : 'chill';
  const f = AV_FACE[a];
  const stars = lvl >= 2 ? `<g fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" opacity=".16"><g transform="translate(26 84) scale(1.1)">${P.star}</g><g transform="translate(204 44) scale(1.3)">${P.star}</g></g>` : '';
  const frame = lvl >= 4 ? '<rect x="9" y="9" width="238" height="238" rx="48" fill="none" stroke="#111" stroke-width="6"/>' : '';
  const pin = lvl >= 3 ? `<g transform="translate(64 208) scale(1.25)" fill="none" stroke="#D4FF00" stroke-width="3.4" stroke-linecap="round">${P.star}</g>` : '';
  const item = P[sphere] ? `<g id="item"><circle cx="198" cy="198" r="38" fill="#FFFFFF" stroke="#111" stroke-width="6"/><g transform="translate(174 174) scale(2)" fill="none" stroke="#111" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${P[sphere]}</g></g>` : '';
  const lv = lvl > 1 ? `<g id="level" transform="translate(22 22)"><circle cx="20" cy="20" r="20" fill="#111"/><text x="20" y="27" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="20" fill="#D4FF00">${lvl}</text></g>` : '';
  return `<svg viewBox="0 0 256 256" role="img" aria-label="Аватар"><g id="bg"><rect width="256" height="256" rx="56" fill="${fill}"/>${stars}${frame}</g>
  <g class="av-fig"><g id="body"><path d="M44 256c0-50 36-76 84-76s84 26 84 76z" fill="#111"/><path d="M112 150v28q16 10 32 0v-28z" fill="#fff" stroke="#111" stroke-width="6" stroke-linejoin="round"/></g>
  <g id="outfit">${avOutfit(a, fill)}${pin}</g>
  <g id="head"><circle cx="80" cy="120" r="9" fill="#fff" stroke="#111" stroke-width="6"/><circle cx="176" cy="120" r="9" fill="#fff" stroke="#111" stroke-width="6"/><rect x="80" y="62" width="96" height="104" rx="46" fill="#fff" stroke="#111" stroke-width="6"/>
    <circle cx="98" cy="136" r="7" fill="#E6E6E1"/><circle cx="158" cy="136" r="7" fill="#E6E6E1"/><g class="av-eyes" fill="#111">${f[0]}</g>${f[1]}</g>
  <g id="hair">${AV_HAIR[a]}</g></g>${item}${lv}</svg>`;
}

/* ---------------- состояние ---------------- */
function fresh() {
  return {
    v: 4, theme: null, route: { name: 'bot', p: {} }, back: [], onboarded: false, startedAt: null,
    profile: { grade: null, city: null, subjects: [], money: null, ent: null },
    vibe: { i: 0, a: [], ord: [] }, 
    snap: {}, paid: {},
    probes: {}, probeRun: null, probeDay: {}, pod: {}, road: {}, proof: {}, custom: [], favs: [], follow: [], umatch: { likes: [], skips: [], done: false }, seen: {},
    xp: 0, coins: 0, runs: {}, gameBest: 0, weekBest: null,
    cards: {}, ob: { step: 'intro', i: 0 }, fit: {}, first: null, three: null, m0: null, look: null, known: null, extra: {}, hold: null, demoDay: 0, demoLook: null,
    quests: {}, qrun: null, badges: {}, days: {}, compared: false, rankBefore: null,
    pro: false, proPlan: null, notify: null, ent: { days: {}, seen: {}, run: null }, prizes: {}, report: false, guided: false, daily: {}, chat: [], dirFilter: null, uniTab: 'for', uniCity: null, uniQ: '',
    feedF: 'my', questF: 'all', roadGrade: null, payPick: 'sub'
  };
}
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = fresh(); }
/* миграция старых сохранений: всё, что уже сделано, считаем оплаченным — награда выдаётся один раз */
if (!S.paid || typeof S.paid !== 'object') S.paid = {};
if (!S.snap || typeof S.snap !== 'object') S.snap = {};
if (!S.proof || typeof S.proof !== 'object') S.proof = {};
/* 23.12: вход и главная переделаны под город — старый прогресс откладываем в сторону и начинаем с нового входа */
if (S.v !== 4) { try { localStorage.setItem(KEY + '-до-города', JSON.stringify(S)); } catch (e) {} const old = S; S = fresh(); S.theme = old.theme; S.friends = old.friends; S.duoIn = old.duoIn; S.uid = old.uid; S.pro = !!old.pro; }
/* в режиме проверки по умолчанию открыто всё; переключатель — в «Режиме проверки» на главной */
if (!S.ent || typeof S.ent !== 'object') S.ent = { days: {}, seen: {}, run: null };
if (!S.prizes || typeof S.prizes !== 'object') S.prizes = {};
if (DEMO && S.demoAll === undefined) { S.demoAll = true; S.pro = true; S.proPlan = 'pass'; S.report = true; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ---------------- утилиты ---------------- */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* служебные пометки авторов «[проверить …]» школьнику не показываем */
const clean = (s) => String(s == null ? '' : s).replace(/\s*\[проверить[^\]]*\]/gi, '').replace(/\s+([.,;:!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
const escc = (s) => esc(clean(s));
const arr = (x) => Array.isArray(x) ? x : [];
const T = D.tests || {};
const ENTRY = D.entry || {}, SREDA = D.sreda || {};
/* первый вход 2.0: 8 ситуаций из 12 и 24 карточки интересов (data/entry.json) */
const VQ = arr(ENTRY.vibe_ids).map((id) => arr(T.vibe && T.vibe.questions).find((q) => q.id === id)).filter(Boolean);
const CARDS = arr(ENTRY.cards);
const ARCH = arr(T.vibe && T.vibe.archetypes);


const ITYPES = arr(T.interests && T.interests.types);
const DIRS = arr(D.directions);
const PROFS = arr(D.professions);
const PROBES = arr(D.probes);
const UNIS = arr(D.universities);
const ROAD = D.roadmap || {};
const DAILY = D.daily || {};
const MEDIA = D.media || {};
const UT = D.unitexts || {};
const GR = D.grants || null; /* грант-радар: правила, пороги, ГОП, минимальные баллы по грантам */
const LIV = D.living || null; /* переезд: общаги, бюджет студента по городам */
const NEWS = arr(D.news).filter((n) => n && n.uni).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
const byId = (list, id) => list.find((x) => x.id === id);
const localDay = (d) => { const x = d ? new Date(d) : new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const today = () => localDay();
const dayIdx = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
const cap1 = (s) => s ? s[0].toUpperCase() + s.slice(1) : '';
const low1 = (s) => !s ? '' : /^[A-ZА-ЯЁ]{2}/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
function fmtDate(iso) { if (!iso) return ''; const m = String(iso).match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[3]} ${MONTHS[+m[2] - 1]}` : String(iso); }
function host(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return url; } }
function haptic(k) {
  try {
    if (IN_TG) { const h = TG.HapticFeedback; k === 'ok' ? h.notificationOccurred('success') : k === 'bad' ? h.notificationOccurred('warning') : k === 'tap' ? h.impactOccurred('light') : h.selectionChanged(); }
    else if (navigator.vibrate) navigator.vibrate(k === 'ok' ? [12, 40, 12] : 8);
  } catch (e) {}
}
/* тосты идут очередью: награда, значок и уровень не затирают друг друга */
const toastQ = []; let toastOn = false;
function toast(text, icon = 'check') {
  if (toastQ.some((t) => t[0] === text)) return;
  toastQ.push([text, icon]); if (!toastOn) nextToast();
}
function nextToast() {
  const t = toastQ.shift(); if (!t) { toastOn = false; return; }
  toastOn = true;
  const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status');
  el.innerHTML = (t[1] === 'coin' ? `<span class="coin">${coinSvg}</span>` : ic(t[1])) + `<span>${esc(t[0])}</span>`; FX.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); nextToast(); }, 200); }, toastQ.length ? 1500 : 2500);
}
function confetti() {
  const box = document.createElement('div'); box.className = 'confetti';
  for (let k = 0; k < 22; k++) {
    const i = document.createElement('i'); const a = Math.random() * Math.PI * 2; const r = 110 + Math.random() * 190;
    i.style.left = '50%'; i.style.top = '38%'; i.style.setProperty('--x', Math.cos(a) * r + 'px'); i.style.setProperty('--y', Math.sin(a) * r + 60 + 'px');
    i.style.setProperty('--s', (0.6 + Math.random() * 0.8).toFixed(2));
    i.style.animationDelay = (Math.random() * 140) + 'ms'; i.className = k % 3 === 0 ? 'k' : ''; i.innerHTML = k % 4 === 1 ? '<b></b>' : starSvg(3.5);
    box.appendChild(i);
  }
  FX.appendChild(box); setTimeout(() => box.remove(), 1500);
}
/* вайбы летят к счётчику, если он есть на экране */
function flyCoins(n) {
  const dev = FX.getBoundingClientRect(); const target = APP.querySelector('[data-cnt="coins"]');
  const tr = target ? target.getBoundingClientRect() : null;
  const tx = tr ? tr.left + tr.width / 2 - dev.left : dev.width - 60, ty = tr ? tr.top + tr.height / 2 - dev.top : 40;
  const cnt = Math.max(3, Math.min(8, Math.round((n || 10) / 8)));
  for (let k = 0; k < cnt; k++) {
    const c = document.createElement('span'); c.className = 'flycoin'; c.innerHTML = coinSvg;
    const sx = dev.width / 2 + (Math.random() - 0.5) * 90, sy = dev.height * 0.56 + (Math.random() - 0.5) * 50;
    c.style.left = sx + 'px'; c.style.top = sy + 'px'; c.style.setProperty('--tx', (tx - sx) + 'px'); c.style.setProperty('--ty', (ty - sy) + 'px'); c.style.animationDelay = k * 55 + 'ms';
    FX.appendChild(c); setTimeout(() => c.remove(), 1000 + k * 55);
  }
  if (target) setTimeout(() => { target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump'); }, 620);
}
/* счётчики плавно докручиваются до нового значения */
const shown = {};
function runCounters() {
  APP.querySelectorAll('[data-cnt]').forEach((el) => {
    const k = el.dataset.cnt, to = Number(el.dataset.to) || 0, from = shown[k] == null ? to : shown[k];
    shown[k] = to; const out = el.querySelector('.cntv') || el;
    if (from === to) { out.textContent = to; return; }
    const t0 = performance.now(), dur = 700;
    const tick = (t) => { if (!document.body.contains(out)) return; const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); out.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
}
/* буфер обмена в части браузеров закрыт — тогда копируем через скрытое поле */
function copy(text) {
  const old = () => { try { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); } catch (e) {} };
  try { navigator.clipboard.writeText(text).catch(old); } catch (e) { old(); }
}
function shareLink(text, url) {
  const u = url || BOT_URL;
  if (IN_TG) { try { TG.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(text)); return true; } catch (e) {} }
  copy(text + ' ' + u); return false;
}
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const code4 = () => 'VIBE-' + Math.random().toString(36).slice(2, 6).toUpperCase();

/* ответы тестов: пока идёт перепрохождение, профиль считается по последнему завершённому набору */
const vibeDone = (v) => !!v && arr(v.a).filter((x) => x != null).length >= VQ.length && VQ.length > 0;
const vibeA = () => (vibeDone(S.vibe) || !S.snap.vibe) ? S.vibe.a : S.snap.vibe;
const cardsFull = (c) => CARDS.length > 0 && CARDS.every((x) => c && c[x.id] != null);
const cardsA = () => (cardsFull(S.cards) || !S.snap.cards) ? S.cards : S.snap.cards;


/* ---------------- расчёт профиля ---------------- */
const ARCH_N = {}; VQ.forEach((q) => q.options.forEach((o) => { ARCH_N[o.archetype] = (ARCH_N[o.archetype] || 0) + 1; }));
function archScores() {
  /* делим на число появлений архетипа в тесте (8 или 9), чтобы никто не выигрывал за счёт частоты */
  const c = {}; vibeA().forEach((ai, qi) => { const q = VQ[qi]; if (ai == null || !q || !q.options[ai]) return; const a = q.options[ai].archetype; c[a] = (c[a] || 0) + 1; });
  return Object.entries(c).map(([k, v]) => [k, v / (ARCH_N[k] || 1)]).sort((x, y) => y[1] - x[1]);
}
const myArch = () => { const s = archScores(); return byId(ARCH, s[0] ? s[0][0] : null) || ARCH[0] || { id: 'chill', name: '—', strengths: [], directions: {}, vibe: {} }; };
const secondArch = () => { const s = archScores(); return s[1] ? byId(ARCH, s[1][0]) : null; };
const archTie = () => { const s = archScores(); return s[1] && Math.abs(s[0][1] - s[1][1]) < 0.001; };
function riasec() {
  const r = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 }, n = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
  const cs = cardsA(); CARDS.forEach((c) => { if (cs[c.id] == null) return; r[c.type] += cs[c.id]; n[c.type] += 2; });
  Object.keys(r).forEach((k) => { r[k] = n[k] ? r[k] / n[k] : 0; });
  return r;
}
const interestsDone = () => cardsFull(cardsA());
/* направления считают интересы; архетип только разводит ничью — он подбирает вуз. Пройденная смена двигает по отметке «зашло / не моё» */
function dirRank() {
  const sc = {}, a = myArch(), r = riasec();
  DIRS.forEach((d) => { const w = d.riasec || {}; let x = 0, t = 0; Object.keys(w).forEach((k) => { x += (r[k] || 0) * w[k]; t += w[k]; }); sc[d.id] = (t ? 3 * x / t : 0) + (((a && a.directions) || {})[d.id] || 0) * 0.003; });
  S.profile.subjects.forEach((sid) => { const x = byId(SUBJECTS, sid); x && x.d.forEach((k) => { if (k in sc) sc[k] += 0.2; }); });
  Object.keys(S.probes).forEach((pid) => { const pr = byId(PROBES, pid), pf = pr && byId(PROFS, pr.profession), f = S.fit[pid]; if (pf && pf.direction in sc) sc[pf.direction] += f === 1 ? 0.5 : f === -1 ? -0.4 : 0.15; });
  if (S.first && S.first.dir in sc) sc[S.first.dir] += S.first.fit === 1 ? 0.2 : S.first.fit === -1 ? -0.2 : 0;
  return DIRS.map((d) => ({ d, s: sc[d.id] })).sort((x, y) => y.s - x.s).map((x) => x.d);
}
function accLevel() { return !interestsDone() ? 1 : Object.keys(S.probes).length >= 2 ? 3 : 2; }
const level = () => 1 + Math.floor(S.xp / 100);
const levelName = () => LEVELS[Math.min(level() - 1, LEVELS.length - 1)];
const sphere = () => { const r = dirRank(); return r[0] ? r[0].id : 'it'; };
const myAva = (bg) => avatar(myArch().id, sphere(), bg, level());
/* что открывает уровень: детали аватара */
const LVL_PERK = { 2: 'Узор на фоне аватара', 3: 'Звезда на одежде аватара', 4: 'Рамка аватара' };
function lvlUp(before) {
  const now = level(); if (now <= before) return;
  setTimeout(() => {

    const perks = []; for (let l = before + 1; l <= now; l++) if (LVL_PERK[l]) perks.push(LVL_PERK[l]);

    const el = document.createElement('div'); el.className = 'lvlup';
    el.innerHTML = `<div class="lvlcard"><p class="cap">Новый уровень</p><div class="ava-xl pop">${myAva('lime')}</div><p class="display mt12">${now}</p><p class="h3">${esc(levelName())}</p>
      ${perks.length ? `<ul class="lvlperks">${perks.map((x) => `<li>${ic('check', 3)}<span>${esc(x)}</span></li>`).join('')}</ul>` : ''}<button class="mainbtn mt16" data-a="lvlok">Дальше</button></div>`;
    FX.querySelectorAll('.lvlup').forEach((x) => x.remove()); FX.appendChild(el); confetti(); haptic('ok');
  }, 1200);
}
function reward(xp, coins, why) {
  const lv = level();
  S.xp += xp || 0; S.coins += coins || 0; markActive(); save();
  const parts = []; if (xp) parts.push(`+${xp} опыта`); if (coins) parts.push(`+${coins} ${plural(coins, 'вайб', 'вайба', 'вайбов')}`);
  if (parts.length) toast(parts.join(' · ') + (why ? ' · ' + why : ''), coins ? 'coin' : 'bolt');
  if (coins) setTimeout(() => flyCoins(coins), 80);
  lvlUp(lv);
}
/* множители: сезон (data/seasons.json) и возвращение после 3 дней. Выше ×2 не бывает и друг с другом не складываются */
const SEASONS = arr(D.seasons), BACK_GAP = 3;
const seasonNow = () => SEASONS.find((q) => q.from <= today() && today() <= q.to) || null;
const backOn = () => !!(S.comeback && !S.comeback.used && S.comeback.till >= today());
function multOf(deed) { const q = seasonNow(); return q && q.deed === deed ? q.x : deed !== 'road' && backOn() ? 2 : 1; }
/* сколько вайбов даст дело сейчас; pay — дело сделано, бонус за возвращение истрачен */
const DEED = { shift: 15, ent: 15, road: 30 };
function deedCoins(deed, pay) { const x = multOf(deed), q = seasonNow(); if (pay && x > 1 && !(q && q.deed === deed)) { S.comeback.used = today(); save(); } return DEED[deed] * x; }
function addDays(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return localDay(d); }
/* заметили перерыв — включаем бонус на три дня */
function noteVisit(force) {
  if (!S.onboarded) return;
  const last = S.seenDay || Object.keys(S.days || {}).sort().pop();
  if (force || (last && addDays(last, BACK_GAP) <= today())) S.comeback = { d: today(), till: addDays(today(), 2), used: 0 };
  S.seenDay = today(); save();
}
function multLine() {
  const q = seasonNow(), what = { shift: 'смену профессии', ent: 'разминку ЕНТ', road: 'каждый шаг плана' };
  if (q && !(q.deed === 'shift' && !newShifts())) return `<button class="xline mt8" data-a="${q.deed === 'ent' ? 'trainer' : q.deed === 'road' ? 'tab' : 'pod'}" data-v="${q.deed === 'road' ? 'path' : ''}"><b class="xbig">×${q.x}</b><span class="grow"><b>${esc(q.name)}</b><span>${DEED[q.deed] * q.x} вайбов за ${what[q.deed]}, до ${fmtDate(q.to)}</span></span>${ic('chev', 2.4)}</button>`;
  if (backOn()) return `<div class="xline mt8"><b class="xbig">×2</b><span class="grow"><b>С возвращением</b><span>30 вайбов за первую смену или разминку, до ${fmtDate(S.comeback.till)}</span></span></div>`;
  return '';
}

/* награда за дело выдаётся один раз: повторная отметка шага или пересдача теста вайбы не накручивает */
function rewardOnce(key, xp, coins, why) { if (S.paid[key]) return false; S.paid[key] = today(); reward(xp, coins, why); return true; }
function markActive() { S.days[today()] = 1; }
function streak() { let n = 0; const d = new Date(); if (!S.days[localDay(d)]) d.setDate(d.getDate() - 1); while (S.days[localDay(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }

/* Вузы для тебя (решение основателя 14.12): сначала фильтр — у вуза есть специальности под твоё направление
   и его профессии, потом порядок — по совпадению вайба вуза с твоим архетипом. */
const PROF_RX = {}; PROFS.forEach((p) => { try { if (p.programKeys) PROF_RX[p.id] = new RegExp(p.programKeys, 'iu'); } catch (e) { /* битый шаблон — профессия просто не матчится */ } });
/* программы вуза, которые ведут к профессиям направления d. Список программ в карточке неполный (5–6 штук),
   поэтому направление, которое hunter отметил у вуза, тоже засчитывается */
function uniSpecs(u, d) {
  const profs = PROFS.filter((p) => p.direction === d && PROF_RX[p.id]);
  const progs = arr(u.programs).filter((g) => profs.some((p) => PROF_RX[p.id].test(g)));
  return { progs, ok: progs.length > 0 || arr(u.directions).includes(d) };
}
/* мэтч «твой вайб ↔ вайб вуза»: проверенные факты о среде вуза (data/sreda.json) под твой первый и второй архетип.
   3 и больше — сильный мэтч, 1–2 — есть мэтч, 0 — другой вайб или данных пока нет. Процентов не показываем */
const sreda = (u, a) => arr((SREDA[u.id] || {})[a]);
const sredaKeys = (u) => Object.keys(SREDA[u.id] || {}).filter((k) => byId(ARCH, k) && sreda(u, k).length);
/* мэтч вайбов: 2 — у вуза есть факты под твой главный вайб, 1 — под второй, 3 — под оба. Число фактов не складываем:
   иначе «сильный мэтч» значил бы «мы больше знаем о вузе» (фактчек 23.12) */
function vibeFit(u) { const b = secondArch(); return (sreda(u, myArch().id).length ? 2 : 0) + (b && sreda(u, b.id).length ? 1 : 0); }
const vibeWord = (m) => m.vibe >= 3 ? 'сильный мэтч' : m.vibe >= 1 ? 'есть мэтч' : sredaKeys(m.u).length ? 'другой вайб' : 'вайб собираем';
const vibeOk = (v) => v >= 1;
function matchWhy(m, short) {
  const hit = [myArch(), secondArch()].filter((a) => a && sreda(m.u, a.id).length), ks = sredaKeys(m.u), dot = (t) => /[.!?]$/.test(t) ? t : t + '.';
  if (hit.length) return (short ? '' : `<b>${hit.map((a) => esc(a.name)).join(' и ')}.</b> `) + esc(dot(sreda(m.u, hit[0].id)[0].short));
  return ks.length ? `Пока знаем про другое: ${ks.map((k) => esc(byId(ARCH, k).name)).join(', ')}.` : 'Вайб этого вуза ещё собираем.';
}
/* три вуза города: программы главного направления, внутри — по вайбу; третье место — более сильному мэтчу второго направления */
function matchTop(n) {
  const [d0, d1] = dirRank().map((d) => d.id), a = ranked(d0), b = ranked(d1).filter((m) => m.vibe > 0 && !a.some((x) => x.u.id === m.u.id));
  const out = a.slice(0, n - 1), third = [a[n - 1], b[0]].filter(Boolean).sort((x, y) => y.vibe - x.vibe)[0];
  if (third) out.push(third); return out.length < n ? out.concat(ranked().filter((m) => !out.some((x) => x.u.id === m.u.id))).slice(0, n) : out;
}
function uniMatch(u, only) {
  const top = dirRank().slice(0, 3).map((d) => d.id), dirs = only ? [only] : top;
  let di = -1, sp = null;
  for (let i = 0; i < dirs.length && di < 0; i++) { const x = uniSpecs(u, dirs[i]); if (x.ok) { di = i; sp = x; } }
  const dir = di >= 0 ? dirs[di] : arr(u.directions)[0];
  return {
    u, dir, dirOk: di >= 0, di: di < 0 ? 9 : only ? Math.max(0, top.indexOf(only)) : di, progs: sp ? sp.progs : [],
    vibe: vibeFit(u),
    stop: S.profile.money === 'grant' && u.grant === false ? 1 : 0, /* нужен грант, а грантов нет — в конец */
    far: tier(u) === 3 && S.profile.city !== u.city ? 1 : 0 /* основатель 13.12: региональные — в конце, если ты не из этого города */
  };
}
/* Основатель 13.12: сначала вузы, которые на слуху; региональные (tier 3) — в конце списка */
const tier = (u) => u.tier || 1;
/* Партнёр заметен (огонёк, луч, плашка) и стоит первым во вкладке «Все», но на подбор не влияет:
   «Для тебя» и мэтч решают программы и вайб (23.12). Сейчас META — пример для презентации */
const promo = (u) => PARTNER_DEMO && !!(u && u.promo);
const byVibe = (a, b) => a.stop - b.stop || a.far - b.far || b.vibe - a.vibe;
/* only = id направления: только вузы с его специальностями. Без only — все вузы: группы по твоим направлениям, внутри — по вайбу */
function ranked(only) {
  const all = UNIS.map((u) => uniMatch(u, only));
  return only ? all.filter((m) => m.dirOk).sort(byVibe) : all.sort((a, b) => a.di - b.di || byVibe(a, b));
}
/* направление во вкладке «Для тебя»: выбранное из твоего топ-3, по умолчанию — главное */
function uniDir() { const top = dirRank().slice(0, 3).map((d) => d.id); return top.includes(S.uniDir) ? S.uniDir : top[0]; }
const progLine = (m) => m.progs.length ? `<p class="cap mt8 progs">${ic('check', 3)}<span>Есть: ${m.progs.slice(0, 3).map(esc).join(' · ')}</span></p>` : '';
/* минимальный балл на грант: сначала из grants.json (последний год по ГОП направления), иначе — старое поле passScores */
function grLast(uid, code) { return arr(GR && GR.scores).filter((x) => x.uni === uid && x.group === code && x.general).sort((a, b) => b.year - a.year)[0] || null; }
function passFor(u, dir) {
  if (GR) {
    const best = arr(GR.groups).filter((g) => g.dir === dir).map((g) => grLast(u.id, g.code)).filter(Boolean).sort((a, b) => a.general - b.general)[0];
    /* старые passScores (Univision 2025) фактчек 16.12 признал ненадёжными — при наличии grants.json их не берём */
    return best ? { value: best.general, year: best.year, source: best.source, group: best.group } : null;
  }
  const ps = u.passScores || {}; return ps[dir] || ps[Object.keys(ps)[0]] || null;
}
/* Грант-радар. Пары профильных предметов ЕНТ — названия как в ЕНТ, а не школьные */
const ENT_SUBJ = { math: 'Математика', phys: 'Физика', inf: 'Информатика', chem: 'Химия', bio: 'Биология', geo: 'География', hist: 'Всемирная история', law: 'Основы права', kaz: 'Казахский язык', lit: 'Литература', eng: 'Иностранный язык', art: 'Творческий экзамен' };
const SUBJ_ORDER = Object.keys(ENT_SUBJ);
const pairKey = (a) => arr(a).slice().sort((x, y) => (SUBJ_ORDER.indexOf(x) + 99) % 99 - (SUBJ_ORDER.indexOf(y) + 99) % 99 || String(x).localeCompare(String(y))).join('+');
const pairName = (k) => String(k || '').split('+').map((x) => ENT_SUBJ[x] || x).join(' + ');
function grPairs() {
  const n = {}; arr(GR && GR.groups).forEach((g) => { const k = pairKey(g.subjects); if (k && arr(GR.scores).some((x) => x.group === g.code && x.general)) n[k] = (n[k] || 0) + 1; });
  return Object.keys(n);
}
function myPair() {
  const ps = grPairs(); if (S.profile.pair && ps.includes(S.profile.pair)) return S.profile.pair;
  for (const d of dirRank().map((x) => x.id)) { const g = arr(GR && GR.groups).find((x) => x.dir === d && ps.includes(pairKey(x.subjects))); if (g) return pairKey(g.subjects); }
  return ps[0] || null;
}
/* строки радара: вуз × ГОП с этой парой предметов, последний год и история */
function grRows(pair) {
  const out = [];
  arr(GR && GR.groups).filter((g) => pairKey(g.subjects) === pair).forEach((g) => {
    const by = {}; arr(GR.scores).filter((x) => x.group === g.code && x.general).forEach((x) => { (by[x.uni] = by[x.uni] || []).push(x); });
    Object.keys(by).forEach((uid) => { const u = byId(UNIS, uid); if (!u) return; const h = by[uid].sort((a, b) => b.year - a.year); out.push({ u, g, last: h[0], hist: h }); });
  });
  return out;
}
const zone = (d) => d >= 5 ? { w: 'реально', cls: 'ok' } : d >= -5 ? { w: 'на грани', cls: 'mid' } : { w: 'пока далеко', cls: 'far' };
/* порог для поступления: медицина и педагогика — свои, национальные вузы — свой, иначе общий */
function grThreshold(u, g) {
  /* по фактчеку 16.12: 75 — только «Право» B049; педагогика — группы B001–B020; медицина для приёма 2027 —
     «Медицина» и «Стоматология» 90, остальные медгруппы (BM…, фармация B085) 80; B072 — не здравоохранение */
  const t = arr(GR && GR.thresholds); const f = (id) => t.find((x) => x.id === id);
  const code = String((g && g.code) || ''), num = parseInt(code.replace(/\D/g, ''), 10);
  if (/медицина|стоматолог/i.test((g && g.name) || '') && /^BM/.test(code)) return f('med2027') || null;
  if (/^BM/.test(code) || code === 'B085') return f('health2027') || f('health') || null;
  if (code === 'B049') return f('law') || null;
  if (/^B\d/.test(code) && num >= 1 && num <= 20) return f('pedagogy') || null;
  return (u && /национал/i.test(u.type || '') && f('national')) || f('general') || null;
}
function chance(u, dir) {
  const ent = Number(S.profile.ent); if (!ent) return null;
  if (u.grant === false) return { w: 'нет грантов', cls: '' };
  if (u.grant == null && !Object.keys(u.passScores || {}).length) return { w: 'уточняем', cls: '' };
  const p = passFor(u, dir); if (!p || !p.value) return { w: 'нет данных', cls: '' };
  const d = ent - p.value; return d >= 10 ? { w: 'высокий', cls: 'ok', p } : d >= 0 ? { w: 'средний', cls: 'ok', p } : { w: 'низкий', cls: '', p };
}
const myUnis = () => S.follow.length ? S.follow : ranked().slice(0, 3).map((m) => m.u.id);

/* коллекция профессий */
const tried = (p) => !!(p.probe && S.probes[p.probe]);
const collCount = () => PROFS.filter((p) => S.seen[p.id] || tried(p)).length;
function collSorted() { const r = dirRank().map((d) => d.id); return PROFS.slice().sort((a, b) => r.indexOf(a.direction) - r.indexOf(b.direction)); }
function collCard(p) {
  const st = tried(p) ? 'tried' : S.seen[p.id] ? 'seen' : '';
  return `<button class="cc ${st}" data-a="prof" data-v="${p.id}" aria-label="${esc(st ? p.name : 'Закрытая карта')}">${st ? ic(p.direction) : ic('lock')}<span>${st ? esc(p.name) : 'Открой карту'}</span></button>`;
}

/* проба дня */
function probeOfDay() {
  const t = today(); const n = PROBES.length; if (!n) return null;
  if (!S.pod[t] || !byId(PROBES, S.pod[t])) {
    /* сначала смены из твоих направлений, которых ещё не было */
    const rk = dirRank().map((d) => d.id), pick = PROBES.filter((p) => !S.probes[p.id]).sort((a, b) => rk.indexOf(probeDir(a)) - rk.indexOf(probeDir(b)))[0];
    S.pod[t] = (pick || PROBES[dayIdx() % n]).id;
  }
  return byId(PROBES, S.pod[t]);
}
/* смены: 1 в день, в первый день 2; ещё одна — за вайбы */
const freeProbeUsed = () => (S.probeDay[today()] || 0) >= 1 + (S.m0 && S.m0.d === today() ? 1 : 0) + (S.extra[today()] || 0);
/* забег: 3 попытки в день и по одной за дело (смена, шаг плана) */
const runsLeft = () => Math.max(0, 3 + (S.probeDay[today()] || 0) + Object.values(S.road).filter((d) => d === today()).length + (entDay().done || 0) - (S.runs[today()] || 0));
const weekKey = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return localDay(d); };
const weekBest = () => S.weekBest && S.weekBest.w === weekKey() ? S.weekBest.v : 0;
function untilMidnight() { const n = new Date(); const m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.floor((m - n) / 1000); return [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map((x) => String(x).padStart(2, '0')).join(':'); }

/* квесты дня */
const newShifts = () => PROBES.filter((p) => !S.probes[p.id]).length;
function dailyQuests() {
  const d = S.daily[today()] || {};
  return [
    /* новые смены кончились — третьим делом становится разминка, иначе бонус дня не закрыть */
    newShifts() || (S.probeDay[today()] || 0) > 0 ? { id: 'probe', n: 'Пройди пробу дня', r: '+30 опыта', done: (S.probeDay[today()] || 0) > 0, a: 'pod' } : { id: 'ent', n: 'Сделай разминку ЕНТ', r: `+${deedCoins('ent')} вайбов`, done: !!entDay().done, a: 'trainer' },
    { id: 'dil', n: 'Ответь на дилемму дня', r: '+5 вайбов', done: !!d.dil, a: 'dilemma' },
    { id: 'news', n: 'Загляни в новости своих вузов', r: '+5 вайбов', done: !!d.news, a: 'digest' }
  ];
}
function checkDailyBonus() {
  const d = S.daily[today()] || (S.daily[today()] = {});
  if (!d.bonus && dailyQuests().every((q) => q.done)) { d.bonus = 1; S.coins += 5; save(); setTimeout(() => { confetti(); toast('Все дела дня закрыты · +5 вайбов', 'coin'); flyCoins(5); if (!APP.querySelector('.scrim')) render(); }, 900); }
}
function dailyNews() { const d = S.daily[today()] || (S.daily[today()] = {}); if (!d.news) { d.news = 1; S.coins += 5; markActive(); save(); setTimeout(() => toast('+5 вайбов · новости дня', 'coin'), 300); checkDailyBonus(); } }

/* значки */
const BADGES = [
  ['start', 'Первый шаг', 'Прошёл первый вход', () => S.onboarded],
  ['probe1', 'Пробник', 'Первая проба профессии', () => Object.keys(S.probes).length >= 1],
  ['coll5', 'Коллекционер', 'Открой 5 профессий', () => collCount() >= 5],
  ['int', 'Свой вайб', '24 карточки интересов', () => interestsDone()],
  ['follow3', 'Следопыт', 'Следи за 3 вузами', () => S.follow.length >= 3],
  ['friend', 'Командный', 'Сравни вайб с другом', () => !!S.compared],
  ['quest', 'В поле', 'Выполни квест', () => Object.values(S.quests).some((q) => q && q.done)],
  ['lights3', 'Строитель', 'Зажги свет в 3 направлениях', () => litDirs().size >= 3],
  ['game', 'Бегун', 'Набери 30 очков в забеге', () => S.gameBest >= 30],
  ['plan3', 'План в деле', 'Сделай 3 шага плана', () => Object.keys(S.road).length >= 3],
  ['streak7', 'Неделя огня', '7 дней подряд', () => streak() >= 7]
];
function checkBadges() {
  if (!S.onboarded) return;
  const got = BADGES.filter((b) => !S.badges[b[0]] && b[3]());
  if (!got.length) return;
  got.forEach((b) => { S.badges[b[0]] = today(); }); save();
  got.forEach((b) => toast('Новый значок: ' + b[1], 'trophy'));
}

/* друзья */
function archTopDirs(a) { return Object.entries((a && a.directions) || {}).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k]) => k); }
const friendDirs = (f) => arr(f.dirs).length ? f.dirs : archTopDirs(byId(ARCH, f.arch));
const friendName = (f) => (f && f.name) || 'Друг';
const friendBy = (id) => arr(S.friends).find((x) => x.id === id) || byId(FRIENDS, id);
function duoCode() { return ['duo', myArch().id, dirRank().slice(0, 3).map((d) => d.id).join('-'), b64u((TG_NAME || '').slice(0, 10))].join('_'); }
function duoParse(code) {
  const m = String(code || '').match(/^duo_([a-z]+)_([a-z]+(?:-[a-z]+)*)_([A-Za-z0-9_-]*)$/);
  if (!m || !byId(ARCH, m[1])) return null;
  const dirs = m[2].split('-').filter((d) => byId(DIRS, d)).slice(0, 3);
  const name = unb64u(m[3]).replace(/[<>"'&]/g, '').slice(0, 20);
  return { id: m[0].slice(0, 64), arch: m[1], dirs, name, at: today() };
}
const duoLink = () => IN_TG ? BOT_URL + '?start=' + duoCode() : location.origin + location.pathname + '?duo=' + duoCode();
function compat(f) {
  const a = myArch(), b = byId(ARCH, f.arch) || {};
  const same = a.id === b.id;
  const cd = dirRank().slice(0, 4).map((d) => d.id).filter((id) => friendDirs(f).includes(id));
  const common = cd.map((id) => (byId(DIRS, id) || {}).name).filter(Boolean);
  /* общий вуз — по направлениям и вайбу, без платного места: «Партнёр» не влияет на подбор */
  const uni = cd.length ? ranked().slice().sort((x, y) => x.di - y.di || x.stop - y.stop || x.far - y.far || y.vibe - x.vibe).map((m) => m.u).find((u) => cd.some((d) => uniSpecs(u, d).ok)) : null;
  const ra = DUO_ROLE[a.id] || 'свой человек', rb = DUO_ROLE[b.id] || 'свой человек';
  return {
    title: same ? 'Вы на одной волне' : `${cap1(ra)} и ${rb}`,
    pair: `${a.name} + ${b.name}`,
    text: same ? 'Вам легко вместе, но спорить почти не о чем. Для проекта позовите третьего — с другим вайбом.' : `Твоя сильная сторона — ${low1(arr(a.strengths)[0] || 'своя')}. ${friendName(f)}: ${low1(arr(b.strengths)[0] || 'своя')}. В одной команде вы закрываете то, что у другого проседает.`,
    common, uni
  };
}

/* разбор «почему тебе» */
function whyYou(p) {
  const d = byId(DIRS, p.direction) || {}; const a = myArch(); const out = [];
  out.push(`Твой вайб — ${a.name}. ${cap1(arr(a.strengths)[0] || '')} — то, что пригодится в профессии «${p.name}».`);
  const liked = (() => { const w = d.riasec || {}, best = Object.keys(w).sort((x, y) => w[y] - w[x])[0], cs = cardsA(); return CARDS.filter((c) => c.type === best && cs[c.id] === 2).slice(0, 2); })();
  if (liked.length) out.push(`Твои отметки: ${liked.map((c) => '«' + c.text + '»').join(' и ')}. Это прямо про это направление.`);
  const subj = S.profile.subjects.map((id) => byId(SUBJECTS, id)).filter((s) => s && s.d.includes(p.direction)).map((s) => s.n);
  if (subj.length) out.push(`Твои любимые предметы — ${subj.join(', ')} — здесь профильные.`);
  if (interestsDone()) { const r = riasec(); const w = d.riasec || {}; const k = Object.keys(r).sort((x, y) => r[y] * (w[y] || 0) - r[x] * (w[x] || 0))[0]; const t = byId(ITYPES, k); if (t) out.push(`По карточкам интересов в тебе сильный «${t.name}» — в этой работе он нужен каждый день.`); }
  else out.push('Пройди карточки интересов — разбор станет точнее.');
  out.push(`С чего начать: прокачай ${arr(p.skills).slice(0, 2).map(low1).join(' и ') || 'базовые навыки'}. Первый шаг — проба профессии и задание из дорожной карты.`);
  return out;
}

/* квесты: платформа и партнёры */
const MATH_Q = [
  { q: 'Найди 15% от 240.', o: ['36', '32', '24', '40'], c: 0 },
  { q: 'Реши уравнение: 3x − 7 = 11. Чему равен x?', o: ['4', '6', '5', '3'], c: 1 },
  { q: 'Скорость 60 км/ч. Сколько км проедешь за 2 часа 30 минут?', o: ['120', '140', '150', '160'], c: 2 }
];
const ENG_Q = [
  { q: 'She ___ to school every day.', o: ['go', 'goes', 'going', 'gone'], c: 1 },
  { q: 'I have lived here ___ 2020.', o: ['for', 'from', 'since', 'at'], c: 2 },
  { q: 'If I ___ more time, I would travel.', o: ['had', 'have', 'will have', 'has'], c: 0 },
  { q: 'Choose the synonym of «huge».', o: ['tiny', 'enormous', 'quick', 'quiet'], c: 1 },
  { q: 'They ___ football when it started to rain.', o: ['play', 'are playing', 'played', 'were playing'], c: 3 }
];
function uniQuiz(u) {
  const nm = u.short || u.name; const qs = [];
  if (u.founded) { const f = Number(u.founded); if (f) qs.push({ q: `В каком году основан ${nm}?`, o: shuffle([f, f + 8, f - 11, f + 19]).map(String), a: String(f) }); }
  const progs = arr(u.programs);
  if (progs.length) { const right = progs[0]; const others = shuffle([...new Set(UNIS.filter((x) => x.id !== u.id).flatMap((x) => arr(x.programs)).filter((p) => !progs.includes(p)))]).slice(0, 3); if (others.length >= 2) qs.push({ q: `Какая программа есть в ${nm}?`, o: shuffle([right].concat(others)), a: right }); }
  if (u.dorm === true || u.dorm === false) qs.push({ q: `Есть ли у ${nm} общежитие?`, o: ['Да', 'Нет'], a: u.dorm ? 'Да' : 'Нет' });
  const cities = [...new Set(UNIS.map((x) => x.city))].filter((c) => c !== u.city);
  qs.push({ q: `В каком городе ${nm}?`, o: shuffle([u.city].concat(shuffle(cities).slice(0, 3))), a: u.city });
  return qs.slice(0, 3).map((x) => ({ q: x.q, o: x.o, c: x.o.indexOf(x.a) }));
}
function questList() {
  const r = ranked(); const u = r[0] && r[0].u;
  const up = (n) => n.eventDate && n.eventDate >= today() && ['event', 'olympiad', 'summer'].includes(n.type);
  const ev = NEWS.find((n) => up(n) && myUnis().includes(n.uni)) || NEWS.find(up);
  const evU = ev && byId(UNIS, ev.uni);
  const L = [];
  if (u) L.push({ id: 'campus-' + u.id, kind: 'vibeu', icon: 'uni', title: `Разведка кампуса: ${u.short || u.name}`, time: 'за неделю', desc: `Сходи в ${u.short || u.name}: на день открытых дверей или просто погуляй по кампусу. Не получается дойти — найди виртуальный тур или видео студентов.`, steps: ['Найди, где учатся по твоему направлению', 'Узнай про общежитие и стоимость', 'Посмотри, какие клубы есть у студентов'], check: { type: 'quiz', qs: () => uniQuiz(u), pass: 2 }, xp: 50, coins: 60 });
  if (ev && evU) L.push({ id: 'event-' + ev.id, kind: 'vibeu', icon: 'cal', title: `Сходи: ${ev.title}`, time: 'до ' + fmtDate(ev.eventDate), desc: ev.text, steps: ['Запишись, если нужна регистрация', 'Сходи и задай один вопрос преподавателю или студенту', 'Вернись и сдай мини-тест про вуз'], check: { type: 'quiz', qs: () => uniQuiz(evU), pass: 2 }, xp: 60, coins: 30 });
  L.push({ id: 'student', kind: 'vibeu', icon: 'people', title: 'Спроси студента', time: 'за неделю', desc: 'Найди студента вуза из своего шортлиста: знакомые, старшие братья и сёстры, соцсети вуза. Задай три вопроса и запиши ответы.', steps: ['Что удивило на первом курсе?', 'Сколько часов в неделю реально уходит на учёбу?', 'Что бы ты выбрал(а) на моём месте?'], check: { type: 'text', ph: ['Ответ на вопрос 1', 'Ответ на вопрос 2', 'Ответ на вопрос 3'] }, xp: 40, coins: 50 });
  L.push({ id: 'probes3', kind: 'vibeu', icon: 'play', title: 'Неделя профессий: 3 пробы', time: 'за неделю', desc: 'Пройди 3 пробы профессий — и посмотри, как сдвинется твой топ направлений.', check: { type: 'auto', fn: () => Object.keys(S.probes).length >= 3, prog: () => Math.min(3, Object.keys(S.probes).length) + ' / 3', go: ['Пройти пробу', 'tab', 'profs'] }, xp: 60, coins: 80 });
  L.push({ id: 'mock', kind: 'vibeu', icon: 'doc', title: 'Первый пробник ЕНТ', time: 'в этом месяце', desc: 'Напиши пробное ЕНТ — в школе, в центре подготовки или онлайн — и введи балл. Покажем шансы на грант в твоих вузах.', check: { type: 'auto', fn: () => !!S.profile.ent, prog: () => S.profile.ent ? 'балл введён' : 'балл не введён', go: ['Ввести балл пробника', 'tab', 'unis'] }, xp: 50, coins: 60 });
  L.push({ id: 'p-ent', kind: 'partner', partner: 'Центр подготовки к ЕНТ', icon: 'doc', title: 'Мини-пробник: 3 задачи по математике', time: '5 минут', desc: 'Разминка перед настоящим пробником. Реши 3 задачи — центр-партнёр подарит скидку на курс.', check: { type: 'quiz', qs: () => MATH_Q, pass: 2 }, xp: 20, coins: 40, prize: 'Скидка 20% на курс ЕНТ' });
  L.push({ id: 'p-ielts', kind: 'partner', partner: 'Школа английского', icon: 'globe', title: 'Экспресс-тест английского', time: '3 минуты', desc: '5 вопросов — и ориентир по уровню. Точный уровень покажет школа на пробном уроке.', check: { type: 'quiz', qs: () => ENG_Q, pass: 3 }, xp: 20, coins: 40, prize: 'Пробный урок IELTS' });
  L.push({ id: 'p-it', kind: 'partner', partner: 'IT-компания', icon: 'it', title: 'Страница о себе за выходные', time: 'выходные', desc: 'Сделай простую страницу о себе — на конструкторе сайтов или кодом — и пришли ссылку. Авторов лучших работ компания позовёт на экскурсию в офис.', check: { type: 'text', ph: ['Ссылка на твой проект'], url: true }, xp: 80, coins: 100, prize: 'Экскурсия в IT-офис' });
  L.push({ id: 'p-uni', kind: 'partner', partner: 'Вуз-партнёр', icon: 'uni', title: 'Найди 3 факта о студжизни', time: 'за неделю', desc: 'Изучи соцсети вуза-партнёра и найди 3 факта о студенческой жизни: клубы, ивенты, общежитие.', check: { type: 'text', ph: ['Факт 1', 'Факт 2', 'Факт 3'] }, xp: 30, coins: 50, prize: 'Мерч вуза' });
  return L;
}
const qstate = (q) => S.quests[q.id] || {};
const questDone = (q) => !!qstate(q).done;

/* ---------------- навигация ---------------- */
let lastKey = '', navDir = '';
const rootRoute = () => S.onboarded ? { name: 'app', p: { tab: 'home' } } : { name: IN_TG ? 'start' : 'bot', p: {} };
function go(name, p = {}, opt = {}) {
  if (!opt.replace) S.back.push(S.route);
  if (S.back.length > 40) S.back.shift();
  S.route = { name, p }; navDir = 'fwd'; save(); render();
}
function goBack() {
  if (FX.querySelector('.lvlup')) { A.lvlok(); return; }
  if (APP.querySelector('.scrim')) { closeSheet(); return; }
  const r = SCREENS[S.route.name] && SCREENS[S.route.name].back;
  if (r && r() === true) return;
  S.route = S.back.pop() || rootRoute(); navDir = 'back'; save(); render();
}
function home(tab) { S.back = []; S.route = { name: 'app', p: { tab: tab || 'home' } }; navDir = 'tab'; save(); render(); }

/* ---------------- части интерфейса ---------------- */

const accBars = (l) => `<span class="acc" aria-hidden="true">${[1, 2, 3].map((k) => `<i class="${k <= l ? 'on' : ''}"></i>`).join('')}</span>`;
const prog = (i, n) => `<div class="prog"><div class="bar"><i style="width:${Math.round(i / n * 100)}%"></i></div><span class="cap">${i} / ${n}</span></div>`;
const coinPill = (cls) => `<span class="streak coinpill ${cls || ''}" data-cnt="coins" data-to="${S.coins}"><span class="coin">${coinSvg}</span><span class="cntv">${S.coins}</span></span>`;
const partnerTag = (sample) => `<span class="partner">${ic('flame')}Партнёр${sample ? ' · пример' : ''}</span>`;
const photoOf = (u) => (MEDIA[u.id] && MEDIA[u.id].photo) || null;
const logoOf = (u) => (MEDIA[u.id] && MEDIA[u.id].logo) || null;
function uniLogo(u, cls) {
  const l = logoOf(u);
  return `<span class="ulogo ${cls || ''} ${l ? (l.dark ? 'dk' : '') : 'txt'}">${l ? `<img src="${esc(l.file)}" alt="Логотип ${esc(u.short || u.name)}" loading="lazy">` : esc(u.short || '')}</span>`;
}
function uniPhoto(u, big, link) {
  const pf = photoOf(u);
  const ph = pf ? `<img src="${esc(pf.file)}" alt="${esc(u.short || u.name)}" loading="lazy">` : '';
  const fav = S.favs.includes(u.id);
  return `<div class="ph" ${big ? 'style="aspect-ratio:4/3"' : ''}><span class="phs">${starSvg(2.5)}</span><span class="phn">${esc(u.short || u.name)}</span>${ph}${big || !pf ? '' : uniLogo(u, 'onph')}${link ? `<button class="phlink" data-a="uni" data-v="${u.id}" aria-label="Открыть ${esc(u.short || u.name)}"></button>` : ''}
  <button class="fav ${fav ? 'on' : ''}" data-a="fav" data-v="${u.id}" aria-label="${fav ? 'Убрать из шортлиста' : 'В шортлист'}">${ic('heart')}</button></div>`;
}
function uniCard(m) {
  const u = m.u, ch = chance(u, m.dir), dir = byId(DIRS, m.dir);
  return `<div class="uni ${promo(u) ? 'part' : ''}">${uniPhoto(u, false, true)}
  <button class="ub" style="display:block;width:100%;text-align:left" data-a="uni" data-v="${u.id}">
    ${promo(u) ? `<p style="margin-bottom:6px">${partnerTag(true)}</p>` : ''}<p class="lbl">${esc(u.name)}</p>${UT[u.id] && UT[u.id].tagline ? `<p class="bs mt4">${esc(UT[u.id].tagline)}</p>` : ''}<p class="cap mt4">${esc(u.city)} · ${esc(u.type || '')}</p>
    <div class="match">
      <span class="mt ${m.dirOk ? 'ok' : ''}">${ic(m.dir || 'uni')} ${esc(dir ? dir.name : 'Направление')}</span>
      <span class="mt ${vibeOk(m.vibe) ? 'ok' : ''}">${cap1(vibeWord(m))}</span>
      <span class="mt ${ch ? ch.cls : ''}">${ch ? 'Грант: ' + ch.w : 'Грант: введи балл'}</span>${u.dorm ? '<span class="mt">Общага</span>' : ''}
    </div>${progLine(m)}${vibeOk(m.vibe) ? `<p class="cap mt4">${matchWhy(m)}</p>` : ''}</button></div>`;
}
const scoreBox = (hero) => `<div class="${hero ? 'hero' : 'card'}">
  <p class="h3">${S.profile.ent ? 'Твой балл пробника: ' + esc(S.profile.ent) : 'Знаешь балл пробного ЕНТ?'}</p>
  <p class="bs mt4">${S.profile.ent ? 'Обновляй после каждого пробника — шансы пересчитаются.' : 'Введи — покажем шанс на грант в каждом вузе.'}</p>
  <div class="score mt12"><label class="sr" for="ent">Балл пробника из 140</label><input id="ent" inputmode="numeric" maxlength="3" placeholder="из 140" value="${esc(S.profile.ent || '')}"><button data-a="ent">Показать</button></div>
  <p class="note mt8">Это оценка по проходным баллам прошлых лет, а не гарантия.</p></div>`;
function dirItem(d, i) {
  const profs = arr(d.professions).map((id) => byId(PROFS, id)).filter(Boolean).slice(0, 3).map((p) => p.name).join(', ');
  return `<button class="dir ${i === 0 ? 'first' : ''}" data-a="dir" data-v="${d.id}"><span class="num">${i + 1}</span><span class="grow">
  <span class="lbl" style="display:block">${esc(d.name)}</span><span class="bs" style="display:block;margin-top:4px;color:var(--text-2)">${esc(profs || d.desc)}</span>
  ${d.entSubjects ? `<span class="cap" style="display:block;margin-top:6px">ЕНТ: ${esc(d.entSubjects)}</span>` : ''}</span></button>`;
}
function roadItems(grade) {
  const all = arr(ROAD[grade]);
  if (String(grade) === '9') { const top = dirRank().slice(0, 2).map((d) => d.id); return all.filter((t) => !t.direction || top.includes(t.direction)); }
  return all;
}
/* Шаги «Моего пути» (16.12, основатель: «тыкаю галочку — коины даются, а сделал ли — не проверяет»).
   1) Что видно в самом приложении — засчитываем сами по факту: тесты, балл пробника, шортлист.
   2) Дела вне приложения — сдаёшь отчёт: что сделал и что понял (+ фото по желанию). Пустой отчёт и копипаст не принимаем,
      больше 3 шагов в день не засчитываем. Без отчёта — ни опыта, ни вайбов. */
const testsDone = () => vibeDone({ a: vibeA() }) && interestsDone();
const ROAD_AUTO = {
  r9_gen_1: { ok: testsDone, how: 'Засчитаем сами, когда пройдёшь вайб-тест и карточки', a: 'tab', v: 'path', go: 'Пройди тесты внизу «Моего пути»' },
  r10_1: { ok: () => !!S.profile.pair, how: 'Засчитаем, когда выберешь пару в грант-радаре', a: 'radar', go: 'Выбери пару предметов в грант-радаре' },
  r10_2: { ok: () => Number(S.profile.ent) > 0, how: 'Засчитаем, когда вобьёшь балл пробника', a: 'radar', go: 'Вбей балл пробника в грант-радаре' },
  r10_3: { ok: () => S.favs.length >= 5, how: 'Засчитаем, когда в шортлисте будет 5+ вузов', a: 'tab', v: 'unis', go: 'Добавь вузы в шортлист' },
  r11_3: { ok: () => arr(S.entHist).length >= 3, how: 'Засчитаем после 3 пробников в грант-радаре', a: 'radar', go: 'Вбивай каждый пробник в грант-радар' }
};
const ROAD_DAY_MAX = 3;
const proofsToday = () => Object.values(S.proof).filter((x) => x && x.d === today()).length;
function roadTask(id) { let t; ['9', '10', '11'].forEach((k) => { t = t || arr(ROAD[k]).find((x) => x.id === id); }); return t || S.custom.find((x) => x.id === id); }
function roadList(list, limit) {
  if (limit) list = list.filter((t) => !S.road[t.id]).slice(0, limit);
  const firstOpen = list.findIndex((t) => !S.road[t.id]);
  return `<div class="road">${list.map((t, i) => { const done = !!S.road[t.id], au = ROAD_AUTO[t.id], pr = S.proof[t.id];
    const rew = S.paid['road:' + t.id] ? (done ? (pr ? 'сдано · в карьерном паспорте' : 'сделано') : 'награда уже получена') : `+${t.xp || 10} опыта · +${deedCoins('road')} вайбов${au ? '' : ' · +10 за фото'}`;
    return `<div class="rs ${done ? 'done' : i === firstOpen ? 'now' : ''}"><span class="dot">${ic('check', 3)}</span>
    <div class="rc"><div class="grow"><p class="lbl">${escc(t.title)}</p>${t.desc ? `<p class="bs mt4">${escc(t.desc)}</p>` : ''}<p class="cap mt8">${escc(t.when || '')}${clean(t.when) ? ' · ' : ''}${rew}</p>
      ${!done ? `<button class="rsub ${au && !au.ok() ? 'auto' : ''}" data-a="road" data-v="${t.id}">${au ? (au.ok() ? `${ic('check', 3)}<span>Готово — забрать награду</span>` : `${ic('bolt', 2.5)}<span>${esc(au.how)}</span>`) : `${ic('check', 3)}<span>Сдать шаг</span>`}</button>` : pr ? `<button class="textbtn sm mt8" data-a="road" data-v="${t.id}">Мой отчёт</button>` : ''}</div>
    ${done ? `<span class="chk" aria-label="Сделано"><i>${ic('check', 3)}</i></span>` : ''}</div></div>`; }).join('') || '<p class="empty">Здесь пока пусто.</p>'}</div>`;
}
/* отчёт по шагу: проверки на «отписку» */
const words = (x) => String(x || '').trim().split(/\s+/).filter((w) => /[a-zа-яёәғқңөұүһі0-9]{2,}/i.test(w)).length;
function proofIssue(what, learn) {
  const w = String(what || '').trim(), l = String(learn || '').trim();
  if (words(w) < 5) return 'Расскажи, что сделал, хотя бы в 5 словах';
  if (words(l) < 3) return 'Что понял про себя — хотя бы 3 слова';
  if (/(.)\1{4,}/.test(w + l)) return 'Похоже на набор букв — напиши по-человечески';
  if (w.toLowerCase() === l.toLowerCase()) return 'Ответы одинаковые — это два разных вопроса';
  if (Object.values(S.proof).some((x) => x && x.what && x.what.trim().toLowerCase() === w.toLowerCase())) return 'Этот текст уже был в другом шаге — опиши именно этот';
  return '';
}
/* ответы в квесте: по-человечески, разные, а ссылка — это ссылка */
function answersIssue(vals, url) {
  if (url) return /^(https?:\/\/)?([a-zа-яё0-9-]+\.)+[a-zа-яё]{2,}(\/\S*)?$/i.test(vals[0]) ? '' : 'Нужна ссылка: например, mysite.kz или страница в конструкторе';
  const low = vals.map((x) => x.toLowerCase().replace(/\s+/g, ' '));
  const k = vals.findIndex((x) => words(x) < 3); if (k >= 0) return `Ответ ${k + 1}: напиши хотя бы 3 слова`;
  if (low.some((x) => /(.)\1{3,}/.test(x) || new Set(x.split(' ')).size < 3)) return 'Похоже на набор букв. Напиши по-человечески';
  if (new Set(low).size < low.length) return 'Ответы одинаковые, а вопросы разные';
  return '';
}
function proofSheet(t) {
  const pr = S.proof[t.id];
  if (pr) return sheet(`<p class="cap">Мой отчёт · ${esc(fmtDate(pr.d))}</p><p class="h3 mt4">${escc(t.title)}</p>
    ${pr.img ? `<img class="pfimg mt12" src="${pr.img}" alt="Фото к шагу">` : ''}
    <p class="cap mt12">Что сделал</p><p class="bs mt4">${esc(pr.what)}</p><p class="cap mt12">Что понял</p><p class="bs mt4">${esc(pr.learn)}</p>
    <button class="textbtn sm mt16" data-a="unroad" data-v="${t.id}">Снять отметку</button><p class="cap mt4">Награду второй раз не дадим — так честно для всех.</p>`);
  sheet(`<p class="cap">Сдать шаг</p><p class="h3 mt4">${escc(t.title)}</p>
    <p class="bs mt8" style="color:var(--text-2)">Галочку просто так не ставим. Пара строк — и забирай награду. Отчёт ляжет в карьерный паспорт: в 11 классе из него соберёшь мотивационное письмо.</p>
    <label class="cap mt16" for="pf-what" style="display:block">Что ты сделал?</label><textarea id="pf-what" class="pfin mt4" rows="3" maxlength="600" placeholder="Где был, что делал, сколько времени ушло"></textarea>
    <label class="cap mt12" for="pf-learn" style="display:block">Что понял про себя?</label><textarea id="pf-learn" class="pfin mt4" rows="2" maxlength="400" placeholder="Зашло или нет? Что удивило? Хочешь ещё?"></textarea>
    <label class="pfphoto mt12" for="pf-img">${ic('share', 2)}<span><b>Фото или скрин</b> — по желанию, +10 вайбов</span><input id="pf-img" type="file" accept="image/*" hidden></label>
    <img id="pf-prev" class="pfimg mt8" alt="" hidden>
    <p class="cap mt8">Фото видишь только ты. Лицо не нужно — подойдёт сертификат, результат, место.</p>
    <p class="pferr mt8" id="pf-err" aria-live="polite"></p>
    <button class="mainbtn mt12" data-a="proof" data-v="${t.id}" id="pf-go" disabled>Сдать шаг</button>`);
  const f = document.getElementById('pf-img');
  if (f) f.addEventListener('change', () => { const file = f.files && f.files[0]; if (!file) return; const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 480 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); const url = cv.toDataURL('image/jpeg', 0.7), pv = document.getElementById('pf-prev'); if (pv) { pv.src = url; pv.hidden = false; pv.dataset.url = url; } }; im.src = rd.result; }; rd.readAsDataURL(file); });
}
/* новость партнёра закреплена первой, с пометкой */
function withPartner(list, max) {
  const pu = partnerUni(); if (!pu) return list;
  const own = NEWS.filter((n) => n.uni === pu.id); if (!own.length) return list;
  return [own[0]].concat(S.feedF === 'my' && !max ? own.slice(1, 2) : [], list.filter((n) => n !== own[0] && !(S.feedF === 'my' && !max && n === own[1]))).slice(0, max || 999);
}
function newsItem(n) {
  const u = byId(UNIS, n.uni) || {};
  const when = n.eventDate ? fmtDate(n.eventDate) : fmtDate(n.date);
  return `<button class="news" data-a="news" data-v="${n.id}">${uniLogo(u)}<span class="grow"><span class="cap" style="display:block">${esc(TYPE_N[n.type] || 'Новость')} · ${when}${n.place ? ' · ' + esc(n.place) : ''}</span><span class="lbl" style="display:block;margin-top:4px">${esc(n.title)}</span>${promo(u) ? `<span style="display:block;margin-top:6px">${partnerTag(true)}</span>` : ''}</span></button>`;
}
function questCard(q) {
  const st = qstate(q), done = questDone(q);
  return `<button class="quest ${done ? 'done' : ''} k-${q.kind}" data-a="quest" data-v="${q.id}">
    <span class="row" style="gap:8px">${q.kind === 'partner' ? `<span class="cap">${esc(q.partner)}</span>${partnerTag(true)}` : '<span class="cap">Квест VibeU</span>'}<span class="grow"></span><span class="cap">${done ? 'выполнен' : st.started ? 'в процессе' : esc(q.time || '')}</span></span>
    <span class="row mt8" style="align-items:flex-start"><span class="pic">${done ? ic('check', 2.5) : ic(q.icon || 'flag')}</span><span class="grow"><span class="lbl" style="display:block">${esc(q.title)}</span>
    <span class="qr">${q.xp ? `<span class="mt">+${q.xp} опыта</span>` : ''}<span class="mt">${coin('+' + q.coins)}</span>${q.prize ? `<span class="mt ok">${ic('gift')} ${esc(q.prize)}</span>` : ''}</span></span></span></button>`;
}

/* ---------------- экраны ---------------- */
const SCREENS = {};

/* Бот */
SCREENS.bot = {
  render(p) {
    const later = p.later;
    const follow = myUnis().map((id) => byId(UNIS, id)).filter(Boolean);
    const fn = NEWS.filter((n) => myUnis().includes(n.uni)).slice(0, 2);
    const up = NEWS.filter((n) => n.eventDate && n.eventDate >= today() && myUnis().includes(n.uni)).length;
    const msgs = later ? [
      ['day', 'Понедельник'],
      ['in', `<b>Дайджест недели</b>\n${up ? up + ' событ. в твоих вузах' : 'Новости твоих вузов'} (${follow.map((u) => esc(u.short || u.name)).join(', ')}), новая проба профессии и квест «Разведка кампуса».`, ['Открыть дайджест', 'digest']],
      ...fn.map((n) => ['in', `<b>${esc((byId(UNIS, n.uni) || {}).short || '')}</b>: ${esc(n.title)}${n.eventDate ? '\nКогда: ' + fmtDate(n.eventDate) : ''}`, ['Подробнее', 'news:' + n.id]]),
      ['day', 'Сегодня'],
      ['in', 'Проба дня открылась: «' + esc((probeOfDay() || {}).title || 'день из жизни профессии') + '». 3 минуты.', ['Пройти пробу', 'tab:home']],
      ['in', 'В твоём городе новое место: загляни, что построилось.', ['В мой город', 'tab:home']],
      ['in', 'Шаг плана на эту неделю: «' + escc((roadItems(S.profile.grade || '10').find((t) => !S.road[t.id]) || {}).title || 'первый шаг дорожной карты') + '».', ['Открыть план', 'tab:path']],
      ['in', 'Уведомления можно выключить в любой момент: /settings']
    ] : [
      ['day', 'Сегодня'],
      ['out', '/start'],
      ['in', 'Йоу. Я <b>VibeU</b> — навигатор будущего для 9–11 классов.\n\nЗа 10 минут разберёмся:\n· кто ты по вайбу\n· кем тебе зайдёт работать\n· куда поступать\n· что делать уже сейчас\n\nА дальше — твой город, который растёт от дел, забег и новости твоих вузов. Без скучных анкет.']
    ];
    const extra = later ? [] : S.chat;
    const rows = msgs.concat(extra).map((m, i) => {
      if (m[0] === 'day') return `<div class="day">${m[1]}</div>`;
      const btn = m[2] ? `<div class="kb"><button class="go" data-a="botgo" data-v="${esc(m[2][1])}">${esc(m[2][0])}</button></div>` : '';
      return `<div class="msg ${m[0]}" style="animation-delay:${later ? i * 100 : i < 3 ? i * 350 : 0}ms">${m[0] === 'in' ? m[1] : esc(m[1])}<small>${new Date().toTimeString().slice(0, 5)}</small></div>${btn}`;
    }).join('');
    const kb = later ? '' : `<div class="kb" style="animation-delay:900ms"><button class="go" data-a="open">Открыть VibeU</button><button data-a="ask" data-v="free">А это бесплатно?</button><button data-a="ask" data-v="who">А вы кто вообще?</button></div>`;
    return {
      raw: true,
      html: `<header class="tg" style="justify-content:flex-start;gap:8px">${S.onboarded || later ? `<button class="tg-b" data-a="back" aria-label="Назад">${ic('back')}</button>` : '<span style="width:8px"></span>'}
        <span class="botava"><img src="icon.svg" alt="" width="40" height="40" style="border-radius:12px"></span>
        <span><b style="display:block;font:600 16px/20px var(--vu-font)">VibeU</b><span class="cap">бот</span></span></header>
        <div class="chat" id="chat">${rows}${kb}</div>
        <div class="composer"><button class="menu" data-a="cmds">Меню</button><span class="fake">Сообщение</span></div>`
    };
  }
};
const BOT_ANSWERS = {
  free: 'Да. Результат, профиль, план, квесты, город, забег и новости вузов — бесплатно. Pro — для тех, кто хочет понять, как дойти до цели: полный разбор «почему тебе», все пробы сразу, все вузы под тебя и сравнение.',
  who: 'Мы делаем то, чего не хватало нам в 10 классе: честный навигатор без давления. Результаты — ориентир, а не приговор. Твои контакты никому не продаём и вузам не передаём.',
  '/terms': 'Условия: VibeU даёт ориентиры, а не гарантии поступления. Подписка — 450 Stars каждые 30 дней, продлевается сама, отменить можно в любой момент. Полный текст — по ссылке в приложении.',
  '/paysupport': 'Проблема с оплатой? Напиши сюда, что случилось, — ответим в течение суток. Поддержка Telegram с покупками в VibeU не помогает, пиши нам. Если что-то пошло не так по нашей вине, вернём Stars.',
  '/help': 'Команды: /start — открыть VibeU, /terms — условия, /paysupport — помощь с оплатой, /settings — уведомления.',
  '/settings': 'Уведомления включены. Пишу не чаще раза в день, с 15:00 до 20:30. Выключить можно командой /settings в чате с ботом.'
};

/* Интро — вау-экран */
/* ================= ТВОЙ ГОРОД: вход и главный экран =================
   Сцену рисует city/world.js (window.CITY). Здесь — что в городе стоит, экраны входа, обучалка, «Мой месяц».
   Если 3D не поднялся (старый телефон), все экраны работают без сцены: C() просто пропускает команды. */
const DEV = document.getElementById('device'), PINS = document.getElementById('pins');
let cityScene = '', runId = 0;
const C = (f) => { if (window.CITY) { try { return f(window.CITY); } catch (e) { console.error(e); } } };
const later = (ms, f) => { const r = runId; setTimeout(() => { if (r === runId) f(); }, ms); };
const SHORT = { it: 'IT', med: 'Медицина', eng: 'Инженерия', law: 'Право', biz: 'Бизнес', art: 'Дизайн', edu: 'Образование', sci: 'Наука' };
const TYPE_DIR = { R: 'eng', I: 'sci', A: 'art', S: 'edu', E: 'biz', C: 'law' };
const SPOTS = ['uniA', 'uniB', 'uniC'];
const VIBE_CITY = { aktivist: ['Город-фест', 'stage', 'гирлянды, сцена и толпа до ночи'], starter: ['Город-стартап', 'kiosk', 'движение, вывески и огни в офисах'], akadem: ['Город-кампус', 'library', 'фонари, книги и свет в окнах допоздна'], creator: ['Арт-квартал', 'creator', 'каждый угол — чья-то идея'], sport: ['Город-стадион', 'stadium', 'дорожка вокруг города и старт в семь утра'], global: ['Город-аэропорт', 'global', 'рейсы, языки и люди отовсюду'], chill: ['Город-парк', 'park', 'деревья, пруд и никто не спешит'] };
const cityName = (a) => (VIBE_CITY[a] || VIBE_CITY.chill)[0];
const uShort = (u) => String(u.short || u.name).replace(' University', '');
const partnerUni = () => UNIS.find(promo) || null;
const lookNow = () => S.demoLook || S.look || myArch().id;
const probeForDir = (d) => { const list = PROBES.filter((p) => { const f = byId(PROFS, p.profession); return f && f.direction === d; }); return list[0] || null; };
const litDirs = () => { const l = new Set(Object.keys(S.probes).map((id) => { const p = byId(PROBES, id), f = p && byId(PROFS, p.profession); return f && f.direction; }).filter(Boolean)); if (S.first) l.add(S.first.dir); return l; };
const myThree = () => { if (!Array.isArray(S.three) || !S.three.length) S.three = matchTop(3).map((m) => m.u.id); return S.three.map((id) => byId(UNIS, id)).filter(Boolean); };

/* что должно стоять в городе прямо сейчас — считаем из дел, отдельно не храним */
const STEPS_ORD = ['intro', 'meet', 'vibe', 'reveal', 'cards', 'dirs', 'match', 'shift', 'shiftres', 'offer', 'tour', 'done'];
function cityWant() {
  const w = {}, on = S.onboarded, past = (s) => on || STEPS_ORD.indexOf(S.ob.step) >= STEPS_ORD.indexOf(s), dd = S.demoDay || 0;
  if (!past('meet')) return w;
  w.home = {};
  vibeA().forEach((ai, qi) => { const o = ai != null && VQ[qi] && VQ[qi].options[ai]; if (o && VIBE_CITY[o.archetype]) { const p = VIBE_CITY[o.archetype][1]; w[p] = p === 'library' ? { lvl: 1 } : {}; } });
  const cs = cardsA(); CARDS.forEach((c) => { if (cs[c.id] > 0 && TYPE_DIR[c.type]) w[TYPE_DIR[c.type]] = { on: false, size: 0.72 }; });
  if (past('dirs')) {
    const lit = litDirs(), first = S.ob.step === 'dirs' && !on;
    dirRank().slice(0, 3).forEach((d) => { w[d.id] = { on: first, size: first ? 0.86 : 0.72 }; });
    lit.forEach((d) => { w[d] = { on: true, size: 1 }; });
  }
  if (past('match')) {
    const three = myThree(), pu = partnerUni();
    if (on || S.ob.step !== 'match' || S.ob.i > 0) { three.forEach((u, i) => { w[SPOTS[i]] = { arg: uShort(u) }; }); if (pu && !three.includes(pu)) w.partner = { arg: uShort(pu) }; }
  }
  if (on || (past('tour') && S.ob.i >= 1)) w.library = { lvl: Math.max(1, Math.min(6, 1 + arr(S.entHist).length + (S.profile.pair ? 1 : 0))) };
  if (on || (past('tour') && S.ob.i >= 3)) w.stadium = {};
  if (on) w.kiosk = {};
  arr(S.friends).slice(0, 3).forEach((f, i) => { w['friend' + (i + 1)] = {}; });
  if (dd >= 7) { w.friend1 = {}; w.friend2 = {}; w.library = { lvl: Math.max(3, w.library.lvl) }; dirRank().slice(0, 2).forEach((d) => { w[d.id] = { on: true, size: 1 }; }); }
  if (dd >= 30) { DIRS.forEach((d) => { w[d.id] = { on: true, size: 1 }; }); ['friend3', 'park', 'kiosk', 'stage', 'global', 'creator'].forEach((k) => { w[k] = {}; }); w.library = { lvl: 6 }; }
  return w;
}
const markUni = () => { const pu = partnerUni(); if (!pu) return null; const i = myThree().indexOf(pu); return i >= 0 ? SPOTS[i] : 'partner'; };
/* приводим сцену к cityWant(); hold — новые здания, которые покажем отдельно, с камерой */
function citySync(o = {}) {
  return C((W) => {
    const w = cityWant(), hold = o.hold || []; let i = 0;
    [...W.city.keys()].forEach((k) => { if (!w[k]) W.demolish(k, i++ * 0.04); }); i = 0;
    Object.keys(w).forEach((k) => {
      if (hold.includes(k)) return; const x = w[k], e = W.city.get(k), si = SPOTS.indexOf(k);
      if (e && si >= 0 && e.arg !== x.arg) { W.demolish(k); W.build(k, { arg: x.arg, delay: 0.4 }).arg = x.arg; return; }
      if (e && (k !== 'library' || e.lvl === x.lvl)) { W.light(k, x.on !== false); W.grow(k, x.size || 1); return; }
      const n = W.build(k, { arg: x.arg, lvl: x.lvl, on: x.on !== false, size: x.size || 1, delay: o.fast ? 0.15 + i * 0.06 : (o.delay || 0) + i * 0.12 }); if (n) n.arg = x.arg; i++;
    });
    const m = w[markUni()] ? markUni() : null; W.beacon(m);
  });
}
/* подписи над зданиями; те, что с действием, — нажимаются */
let pinList = [];
function pins(list) {
  PINS.innerHTML = ''; pinList = arr(list).map(([id, text, o = {}]) => { const e = document.createElement(o.a ? 'button' : 'div'); e.className = 'cpin ' + (o.cls || ''); if (o.a) { e.dataset.a = o.a; e.dataset.v = o.v || ''; } e.innerHTML = (o.ic ? ic(o.ic) : '') + `<span>${esc(text)}</span><i></i>`; PINS.appendChild(e); return [id, e]; });
}
function placePins() {
  const W = window.CITY; if (!W || !pinList.length) return; const vw = DEV.clientWidth, top = pinTop();
  const at = pinList.map(([id, e]) => { const low = e.classList.contains('part'), [x, y] = W.screenOf(id, low), w = e.offsetWidth / 2 + 6; return { e, w, x: Math.max(w, Math.min(vw - w, x)), y: Math.max(top, low ? y + e.offsetHeight + 6 : y) }; }).sort((a, b) => b.y - a.y);
  at.forEach((p, i) => { at.slice(0, i).forEach((q) => { if (Math.abs(p.x - q.x) < p.w + q.w - 4 && Math.abs(p.y - q.y) < 36) p.y = q.y - 36; }); p.e.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.y)}px) translate(-50%,-100%)`; });
}
const pinTop = () => { const h = APP.querySelector('.hud,.c-top'); return h ? h.offsetTop + h.offsetHeight + 40 : 90; };
const cityUI = () => C((W) => { const tb = APP.querySelector('.hud,.c-top'), top = tb ? Math.max(0, tb.offsetTop + tb.offsetHeight - 14) : 0, p = APP.querySelector('.c-panel'), h = APP.querySelector('.csheet'), H = DEV.clientHeight; if (h) W.setUI(H - APP.querySelector('.cscroll').offsetTop - APP.querySelector('.cspace').offsetHeight - 14, top); else if (p) W.setUI(Math.min(p.offsetHeight, H * 0.68) - 10, top); });
const say = (emo, h, t) => `<div class="c-who">${window.VibeHeroes ? window.VibeHeroes.head(myArch().id, emo) : ''}<div><p class="c-h2" style="margin:0 0 4px">${h}</p><p class="c-p" style="margin:0">${t}</p></div></div>`;
const cbtn = (a, t, cls, v) => `<button class="c-btn ${cls || ''}" data-a="${a}" data-v="${v || ''}">${t}</button>`;
const cdots = (i, n) => `<div class="c-dots" role="img" aria-label="Шаг ${i} из ${n}">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'on' : ''}"></i>`).join('')}</div>`;

/* ---------- шаги входа: html — панель, scene — что делает город ---------- */
const OB = {
  intro: {
    bare: true,
    html: () => `<p class="c-h1">Здесь будет твой город</p><p class="c-p">Он строится из того, какой ты: твой вайб, твои профессии, твои вузы.</p>${S.duoIn && friendBy(S.duoIn) ? `<p class="c-p"><b>${esc(friendName(friendBy(S.duoIn)))}</b> уже построил свой и зовёт сравнить вайбы.</p>` : ''}${cbtn('obgo', 'Построить мой город', '', 'meet')}<p class="c-sm" style="text-align:center">Около 10 минут. Бесплатно и без регистрации.</p>`,
    scene: (W) => { W.viewAll({ k: 1.25, speed: 0.6 }); W.orbit(true); }
  },
  meet: {
    html: () => { const p = S.profile, ok = p.grade && p.city; return `<p class="c-h2">Это твоё место. В каком ты классе?</p><div class="c-row">${['9', '10', '11'].map((g) => `<button class="c-opt ${p.grade === g ? 'on' : ''}" data-a="obset" data-v="grade:${g}">${g} класс</button>`).join('')}</div>
      <p class="c-h3">Где живёшь?</p><div class="c-chips">${CITIES.map((c) => `<button class="c-opt ${p.city === c ? 'on' : ''}" data-a="obset" data-v="city:${c}">${c}</button>`).join('')}</div>
      <p class="c-h3">Как планируешь учиться?</p><div class="c-row">${[['grant', 'На грант'], ['any', 'Можно платно'], ['unknown', 'Не решили']].map(([v, n]) => `<button class="c-opt ${p.money === v ? 'on' : ''}" data-a="obset" data-v="money:${v}">${n}</button>`).join('')}</div>
      <button class="c-btn" style="margin-top:14px" data-a="obgo" data-v="vibe" ${ok ? '' : 'disabled'}>${ok ? 'Дальше' : 'Выбери класс и город'}</button><p class="c-sm">Имя, телефон и школу не спрашиваем.</p>`; },
    scene: (W) => { W.wakeUp(); W.viewAll({ k: 1, speed: 0.9 }); W.orbit(true); citySync({ delay: 1 }); }
  },
  vibe: {
    html: (i) => { const q = VQ[i]; if (!S.vibe.ord[i]) { S.vibe.ord[i] = shuffle(q.options.map((_, k) => k)); save(); } return `${cdots(i + 1, VQ.length)}<p class="c-h2">${esc(q.situation)}</p><div class="c-opts">${S.vibe.ord[i].map((k) => q.options[k] ? `<button class="c-opt" data-a="obvibe" data-v="${k}">${esc(q.options[k].text)}</button>` : '').join('')}</div>${i ? '' : '<p class="c-sm">Правильных ответов нет. Выбирай, как поступишь ты.</p>'}`; },
    scene: (W, i) => { citySync(); W.viewAll({ k: 0.76, speed: 1.6 }); W.crowd(i * 2); }
  },
  reveal: {
    bare: () => !S.ob.i,
    html: (i) => { if (!i) return '<p class="c-h2">Собираем твой вайб…</p>'; const a = myArch(), b = secondArch(), n = archCount(a.id), m = VIBE_CITY[a.id]; return `<p class="c-h1">Ты — ${esc(a.name)}</p><p class="c-p">${esc(a.tagline)}. <b>${n} из ${VQ.length} ответов</b> об этом${b ? `, а ещё в тебе есть ${esc(b.name)}` : ''}.</p><p class="c-p">У тебя сложился <b>${low1(m[0])}</b>: ${m[2]}.</p>${S.ob.redo ? cbtn('obgo', 'Сверить с вузами', '', 'match') : cbtn('obgo', 'Дальше: что тебе интересно', '', 'cards')}${cbtn('share', 'Показать друзьям', 'link')}`; },
    scene: (W, i) => { citySync(); const a = myArch().id; W.hero(a, { emo: 'joy', pose: 'cheer' }); if (!i) { W.viewPlot('home', 0.5, { speed: 2 }); return; } W.mood(a); W.viewAll({ speed: 1.3 }); },
    auto: (i) => { if (!i) later(1400, () => { S.ob.i = 1; haptic('ok'); save(); render(); confetti(); }); }
  },
  cards: {
    html: (i) => { const c = CARDS[i]; return `${cdots(i + 1, CARDS.length)}<p class="c-h2" style="min-height:54px">${esc(c.text)}</p><div class="c-row"><button class="c-opt" data-a="obcard" data-v="2">Нравится</button><button class="c-opt" data-a="obcard" data-v="1">Так себе</button><button class="c-opt" data-a="obcard" data-v="0">Не моё</button></div>`; },
    scene: (W, i) => { citySync(); W.viewAll({ k: 0.82, z: -1, speed: 1.6 }); }
  },
  dirs: {
    html: () => { const top = dirRank().slice(0, 5); return `<p class="c-h2">Сюда тебя тянет</p><div class="c-list">${top.map((d, i) => `<div><strong>${esc(d.name)}<em class="${i ? '' : 'hit'}">${i ? i < 3 ? 'тоже подходит' : 'запасной вариант' : 'ближе всего'}</em></strong><p>${i < 3 ? (whyDir(d) ? esc(whyDir(d)) + ' ' : '') + 'На ЕНТ: ' + esc(d.entSubjects) : esc(arr(d.professions).map((x) => byId(PROFS, x)).filter(Boolean).slice(0, 3).map((x, k) => k ? low1(x.name) : x.name).join(', '))}</p></div>`).join('')}</div>${cbtn('obgo', 'Найти вузы с моим вайбом', '', 'match')}<p class="c-sm">Точность средняя. Пройдёшь две смены в профессиях — станет высокой.</p>`; },
    scene: (W) => { citySync(); W.viewAll({ z: -3.4, k: 0.72, speed: 1.6 }); pins(dirRank().slice(0, 3).map((d, i) => [d.id, SHORT[d.id] || d.name, { cls: i ? '' : 'lime' }])); }
  },
  match: {
    html: (i) => {
      const a = myArch(), b = secondArch();
      if (!i) return `<p class="c-h2">Сверяем вайбы</p><div class="c-match"><span class="me">${esc(a.name)}</span>${starSvg(3)}<span>${UNIS.length} ${plural(UNIS.length, 'вуз', 'вуза', 'вузов')}</span></div>`;
      const ms = myThree().map((u) => uniMatch(u));
      return `<p class="c-h2">${ms.every((m) => m.vibe > 0) ? 'Твой вайб совпал с этими вузами' : 'Вузы для тебя'}</p><div class="c-list">${ms.map((m) => `<button data-a="obuni" data-v="${m.u.id}"><strong><span>${esc(m.u.short || m.u.name)}, ${esc(m.u.city)}${promo(m.u) ? ' ' + partnerTag(true) : ''}</span><em class="${m.vibe > 0 ? 'hit' : ''}">${vibeWord(m)}</em></strong><p>${matchWhy(m)} Учат: ${dirRank().slice(0, 3).filter((d) => uniSpecs(m.u, d.id).ok).map((d) => d.id === 'it' ? 'IT' : low1(SHORT[d.id])).join(', ')}.</p></button>`).join('')}</div>${S.ob.redo ? cbtn('obend', 'В мой город') : cbtn('obgo', 'Попробовать профессию', '', 'shift')}<p class="c-sm">Вайб вуза собран по проверенным фактам: учёба, кампус, клубы, обмены, рейтинги. Это ориентир, а не вердикт.${partnerUni() && !myThree().includes(partnerUni()) ? ` Корпус с огоньком — вуз-партнёр ${esc(uShort(partnerUni()))} (пример), на подбор он не влияет.` : ''}</p>`;
    },
    scene: (W, i) => {
      if (!i) { S.three = null; const t = myThree(); SPOTS.forEach((k) => W.demolish(k)); citySync(); W.viewAll({ k: 0.9 }); t.forEach((u, n) => { const e = W.build(SPOTS[n], { arg: uShort(u), delay: 0.7 + n * 0.75 }); if (e) e.arg = uShort(u); W.beam(SPOTS[n], 0.7 + n * 0.75); }); return; }
      citySync({ delay: 0.5 }); W.viewPlot('uniB', 0.68, { x: -2.2, z: -1.2, el: 0.62, az: 0.5, speed: 1.4 }); if (cityWant().partner) pins([['partner', 'Партнёр', { cls: 'part', ic: 'flame' }]]);
    },
    auto: (i) => { if (!i) later(3400, () => { S.ob.i = 1; haptic('ok'); save(); render(); }); }
  },
  shift: {
    html: () => { const p = firstProbe(), st = p.steps[p.k]; return `<p class="c-h2">${esc(st.text)}</p><p class="c-p">${esc(p.pr.intro)}</p><div class="c-opts">${st.options.map((o, i) => `<button class="c-opt" data-a="obshift" data-v="${i}">${esc(o.text)}</button>`).join('')}</div>`; },
    scene: (W) => { W.clearBeams(); citySync(); const d = dirRank()[0].id; W.viewPlot(d, 0.55); }
  },
  shiftres: {
    html: () => { const p = firstProbe(), o = p.steps[p.k].options[S.ob.i] || {}; return `<p class="c-h2">Вот что вышло</p><p class="c-p">${esc(o.result)}</p><p class="c-p"><b>Здание зажглось.</b> Это твоя первая смена: ${esc((byId(PROFS, p.pr.profession) || {}).name || '').toLowerCase()}. Зашло?</p><div class="c-two">${cbtn('obfit', 'Да, ещё хочу', '', '1')}${cbtn('obfit', 'Не моё', 'alt', '-1')}</div>`; },
    scene: (W) => { citySync(); const d = S.first ? S.first.dir : dirRank()[0].id; W.viewPlot(d, 0.5); pins([[d, 'Первая смена есть', { cls: 'lime' }]]); }
  },
  offer: {
    html: () => say('wink', 'Город твой. Показать, что где?', 'Восемь остановок, меньше минуты. За прогулку — 20 вайбов.') + cbtn('obguide', 'Показать') + cbtn('obend', 'Сам разберусь', 'link', 'skip'),
    scene: (W) => { citySync(); W.viewAll(); W.hero(myArch().id, { emo: 'wink', pose: 'wave' }); }
  }
};
/* первая смена во входе — первое решение настоящей пробы главного направления */
function firstProbe() { const d = S.first ? S.first.dir : dirRank()[0].id, pr = probeForDir(d) || PROBES[0], k = Math.max(0, pr.steps.findIndex((s) => stepKind(s) === 'choice')); return { pr, steps: pr.steps, k }; }
const archCount = (id) => vibeA().reduce((n, ai, qi) => n + (ai != null && VQ[qi] && VQ[qi].options[ai] && VQ[qi].options[ai].archetype === id ? 1 : 0), 0);
/* «почему это направление»: какие карточки понравились */
function whyDir(d) {
  const cs = cardsA(), w = d.riasec || {}, best = Object.keys(w).sort((a, b) => w[b] - w[a])[0], l = CARDS.filter((c) => cs[c.id] === 2 && c.type === best).slice(0, 2);
  return l.length ? `Тебе зашло: ${l.map((c) => low1(c.text)).join(', ')}.` : '';
}
function obStep() { return OB[S.ob.step] || (['tour', 'done'].includes(S.ob.step) && !S.onboarded ? OB.offer : OB.intro); }
function obGo(step, i) { runId++; S.ob.step = step; S.ob.i = i || 0; save(); navDir = 'fwd'; render(); }
SCREENS.start = {
  back() {
    const o = S.ob; runId++;
    if (o.step === 'vibe' && o.i > 0) { o.i--; S.vibe.a.length = o.i; } else if (o.step === 'cards' && o.i > 0) { o.i--; delete S.cards[CARDS[o.i].id]; }
    else if (o.redo) { A.obend(); return true; } else if (o.step === 'vibe') o.step = 'meet'; else if (o.step === 'meet') o.step = 'intro'; else return true;
    navDir = 'back'; save(); render(); return true;
  },
  render() {
    const o = S.ob, st = obStep(), bare = typeof st.bare === 'function' ? st.bare() : st.bare;
    return { city: true, back: o.redo || ['meet', 'vibe'].includes(o.step) || (o.step === 'cards' && o.i > 0), close: true, key: 'start-' + o.step + '-' + o.i,
      layout: `<div class="c-top"><span class="c-logo" role="img" aria-label="vibeU*"></span>${STEPS_ORD.indexOf(o.step) > 3 || (o.step === 'reveal' && o.i) ? `<span class="c-chip">${esc(cityName(myArch().id))}</span>` : ''}</div><div class="c-fill"></div><div class="c-panel ${bare ? 'bare' : ''} {E}">${st.html(o.i || 0)}</div>` };
  },
  after(fresh) { if (!fresh) return; delete APP.dataset.busy; const o = S.ob, st = obStep(), i = o.i || 0; pins([]); C((W) => { W.pick(() => {}); st.scene(W, i); }); if (st.auto) st.auto(i); }
};

/* ---------- главный экран: город ---------- */
const PLACES = {
  home: () => ['Твой дом', 'Здесь живёт Ава. Она растёт вместе с твоим уровнем.', 'Мой путь', 'tab', 'path'],
  library: () => ['Библиотека', `Тренажёр ЕНТ, грант-радар и пара предметов. ${S.profile.ent ? 'Новый пробник — ещё этаж.' : 'Введёшь балл пробника — библиотека вырастет.'}`, 'К поступлению', 'tab', 'adm'],
  stadium: () => ['Стадион', `Вайб-забег. Осталось попыток сегодня: ${runsLeft()}.`, 'На старт', 'game', ''],
  stage: () => ['Площадь', 'Здесь твои друзья. Друг прошёл тест по твоей ссылке — в городе появился его дом.', 'К друзьям', 'friends', ''],
  kiosk: () => ['Магазин', 'Меняй вайбы на добавку: вторая смена, вторая разминка, призы партнёров.', 'В магазин', 'shop', ''],
  global: () => ['Переезд', 'Сколько стоит жить студенту в другом городе и какие там общаги.', 'Посчитать', 'city', ''],
  creator: () => ['Мастерская', 'Карточка с твоим вайбом для сторис.', 'Сделать карточку', 'share', ''],
  park: () => ['Парк', 'Итоги твоей недели: пробы, шаги, квесты.', 'Посмотреть', 'week', '']
};
function placeInfo(id) {
  if (/^friend/.test(id)) { const f = arr(S.friends)[+id.slice(6) - 1]; return f ? ['Дом друга', `Здесь живёт ${friendName(f)}.`, 'Сравнить вайб', 'compat', f.id] : ['Дом друга', 'Позови друга — здесь появится его дом.', 'Позвать', 'invite', '']; }
  const si = SPOTS.indexOf(id), u = si >= 0 ? myThree()[si] : id === 'partner' ? partnerUni() : null;
  if (u) { const m = uniMatch(u); return [u.name, `${promo(u) ? partnerTag(true) + '<br>' : ''}${matchWhy(m)}`, 'Открыть вуз', 'uni', u.id]; }
  const d = byId(DIRS, id);
  if (d) { const lit = litDirs().has(id); return [d.name, lit ? 'Свет горит: смена в этом направлении у тебя есть.' : 'Пока темно. Пройди здесь смену — здание вырастет и зажжётся.', lit ? 'Смотреть профессии' : 'К сменам', 'dir', id]; }
  return PLACES[id] ? PLACES[id]() : null;
}
/* что нового построилось с прошлого захода на главную */
function cityNews() {
  const w = cityWant(), now = {}, k0 = S.known || {}, out = []; Object.keys(w).forEach((k) => { now[k] = [w[k].arg || '', w[k].lvl || 0, w[k].on === false ? 0 : 1].join('|'); if (S.known && k0[k] !== now[k] && !S.demoDay) out.push(k); });
  if (!S.demoDay) { S.known = now; save(); } return out;
}
const NEWS_T = (id) => { const x = placeInfo(id); return /^friend/.test(id) ? 'Друг рядом' : byId(DIRS, id) ? `${SHORT[id]}: свет горит` : id === 'library' ? 'Новый этаж' : SPOTS.includes(id) ? 'Новый мэтч' : (x || ['Построено'])[0]; };
function homePins() {
  const l = [], lit = litDirs(), d = dirRank()[0], pu = markUni(), three = myThree();
  if (d) l.push([d.id, lit.has(d.id) ? SHORT[d.id] : 'Профессии', { a: 'place', v: d.id }]);
  l.push(['library', 'ЕНТ', { a: 'place', v: 'library' }], ['stadium', 'Забег', { a: 'place', v: 'stadium' }], ['kiosk', 'Магазин', { a: 'place', v: 'kiosk' }]);
  const main = SPOTS.find((k, i) => three[i] && k !== pu); if (main) l.push([main, 'Вузы', { a: 'place', v: main }]);
  if (pu) l.push([pu, `${uShort(partnerUni())} · Партнёр`, { a: 'place', v: pu, cls: 'part', ic: 'flame' }]);
  return l;
}
function homeScene(fresh) {
  if (!fresh) return; runId++;
  const news = cityNews();
  C((W) => {
    const first = W.city.size === 0; if (first) W.instantLight();
    W.clearBeams(); W.orbit(true); citySync({ fast: true, hold: news.length && !first ? news.slice(0, 1) : [] });
    const look = lookNow(); if (homeScene.look !== look) { homeScene.look = look; W.mood(look); W.hero(look, { emo: 'joy', pose: 'wave' }); }
    W.runnerOn('sport'); W.viewAll({ speed: 1.6, k: 0.96 }); pins(homePins());
    W.pick((id) => { if (S.route.name !== 'app') return; if (id) { W.bump(id); haptic('sel'); A.place(id); } else A.cityview(); });
    W.pinchDo(() => { if (S.route.name === 'app') A.cityview('pinch'); });
    if (news.length && !first) { const id = news[0]; later(500, () => { W.viewPlot(id, 0.6, { speed: 2 }); pins([[id, NEWS_T(id), { cls: 'lime' }]]); later(450, () => { citySync(); haptic('ok'); }); later(2900, () => { W.viewAll({ speed: 1.4, k: 0.96 }); pins(homePins()); }); }); }
  });
}
const demoCard = () => DEMO ? `<div class="card mt24 demo"><p class="lbl">Режим проверки</p><p class="cap mt4">Временный блок. Перед запуском школьникам выключим его одной строкой.</p>
  <div class="seg mt12">${[[0, 'Как есть'], [7, 'Неделя'], [30, 'Месяц']].map(([d, t]) => `<button class="${(S.demoDay || 0) === d ? 'on' : ''}" data-a="demoday" data-v="${d}">${t}</button>`).join('')}</div>
  <p class="cap mt12">Примерь вайб города</p><div class="chips scrollx mt8">${ARCH.map((a) => `<button class="chip ${lookNow() === a.id ? 'on' : ''}" data-a="demolook" data-v="${a.id}">${cityName(a.id)}</button>`).join('')}</div>
  <p class="cap mt12">Доступ</p><div class="seg mt8">${[[1, 'Всё открыто'], [0, 'Как у школьника']].map(([v, t]) => `<button class="${!!S.demoAll === !!v ? 'on' : ''}" data-a="demoall" data-v="${v}">${t}</button>`).join('')}</div>
  <button class="subbtn" data-a="democoins">Добавить 200 вайбов</button><button class="subbtn" data-a="month">Экран «Мой месяц»</button><button class="subbtn" data-a="reset">Пройти вход заново</button></div>` : '';

/* ---------- «Мой месяц» ---------- */
const monthReady = () => S.m0 && S.m0.d && (Date.now() - new Date(S.m0.d)) >= 30 * 864e5;
SCREENS.month = {
  render() {
    const demo = !monthReady(), m0 = S.m0 || { dirs: dirRank().slice(0, 3).map((d) => d.id), arch: myArch().id }, since = m0.d || today();
    const inM = (d) => typeof d === 'string' && d >= since, pr = Object.values(S.probes).filter(inM).length, st = Object.values(S.road).filter(inM).length, days = Object.keys(S.days).filter(inM).length;
    const a = myArch(), alt = { creator: 'starter', starter: 'aktivist', aktivist: 'global', global: 'akadem', akadem: 'chill', chill: 'creator', sport: 'aktivist' }[a.id], b = demo ? byId(ARCH, (secondArch() || {}).id || alt) : a;
    const now = dirRank().slice(0, 3).map((d) => d.id), up = demo ? now[1] : now.find((d, i) => i < arr(m0.dirs).indexOf(d) || !arr(m0.dirs).includes(d)), old = myThree().map((u) => u.id);
    const nu = ranked(up || now[0]).filter((m) => !old.includes(m.u.id)).slice(0, 2);
    const stat = demo ? [[6, 'смен в профессиях'], [9, 'шагов плана'], [18, 'дней в городе']] : [[pr, plural(pr, 'смена', 'смены', 'смен')], [st, plural(st, 'шаг плана', 'шага плана', 'шагов плана')], [days, plural(days, 'день в городе', 'дня в городе', 'дней в городе')]];
    return { city: true, back: true, key: 'month', layout: `<div class="c-top"><span class="c-logo" role="img" aria-label="vibeU*"></span><span class="c-chip">${esc(cityName(b.id))}</span></div><div class="c-fill"></div><div class="c-panel {E}"><p class="c-h2">Месяц в твоём городе</p>
      ${b.id !== a.id ? `<div class="c-match"><span>${esc(a.name)}</span>${ic('chev')}<span class="me">${esc(b.name)}</span></div>` : `<p class="c-p"><b>Вайб прежний: ${esc(a.name)}.</b> Дел пока мало, чтобы говорить о сдвиге.</p>`}
      <div class="c-stat">${stat.map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join('')}</div>
      <div class="c-list">${up ? `<div><strong>Сейчас тебе ближе: ${esc(SHORT[up])}</strong><p>${demo ? 'Три смены из шести — здесь, две из них с отметкой «зашло».' : 'Так сдвинули направления твои смены и отметки «зашло / не моё».'}</p></div>` : `<div><strong>Направления прежние</strong><p>Ближе всего всё ещё ${esc(SHORT[now[0]])}.</p></div>`}
      ${nu.length ? `<div><strong>Присмотрись к вузам</strong><p>${nu.map((m) => `${esc(m.u.short || m.u.name)}, ${esc(m.u.city)}: ${matchWhy(m, true)}`).join('<br>')}</p></div>` : ''}</div>
      ${cbtn('share', 'Поделиться')}${cbtn('back', 'В город', 'link')}${demo ? '<p class="c-sm">Это пример месяца: цифры и сдвиг вайба условные. Вузы подобраны по твоим ответам.</p>' : ''}</div>` };
  },
  after(fresh) { if (!fresh) return; runId++; C((W) => { homeScene.look = null; const chip = APP.querySelector('.c-chip'); void chip; W.pick(() => {}); citySync({ fast: true }); const b = !monthReady() ? ((secondArch() || {}).id || myArch().id) : myArch().id; W.mood(b); W.hero(b, { emo: 'wow', pose: 'cheer' }); W.viewPlot('home', 0.7); pins([['home', 'Твой месяц', { cls: 'lime' }]]); }); }
};
window.addEventListener('city-ready', () => { window.CITY.onFrame(placePins); homeScene.look = null; lastKey = ''; render(); });
new ResizeObserver(() => cityUI()).observe(DEV);

/* Предметы и планы — правка профиля после входа */
SCREENS.about = {
  render() {
    const pr = S.profile;
    return { back: true, html: `<div class="pad {E}"><p class="h1">О тебе</p><p class="bs mt8" style="color:var(--text-2)">От этого зависят шаги плана и порядок вузов.</p>
      <p class="sec"><span class="h3">Класс</span></p><div class="seg">${['9', '10', '11'].map((g) => `<button class="${pr.grade === g ? 'on' : ''}" data-a="grade" data-v="${g}">${g} класс</button>`).join('')}</div>
      <p class="sec"><span class="h3">Где живёшь</span></p><div class="chips">${CITIES.map((c) => `<button class="chip ${pr.city === c ? 'on' : ''}" data-a="mycity" data-v="${c}">${c}</button>`).join('')}</div>
      <p class="sec"><span class="h3">Какие предметы заходят</span><span class="cap">до 4</span></p><div class="chips">${SUBJECTS.map((s) => `<button class="chip ${pr.subjects.includes(s.id) ? 'on' : ''}" data-a="subj" data-v="${s.id}">${s.n}</button>`).join('')}</div>
      <p class="sec"><span class="h3">Как планируешь учиться</span></p><div class="stack">${[['grant', 'Только на грант'], ['any', 'Можно и платно'], ['unknown', 'Пока не обсуждали']].map(([v, n]) => `<button class="opt ${pr.money === v ? 'on' : ''}" data-a="money" data-v="${v}"><span class="ck">${ic('check', 3)}</span>${n}</button>`).join('')}</div>
      <p class="note mt16">Имя, телефон и школу не спрашиваем. Ответы хранятся на твоём устройстве.</p></div>`, main: { text: 'Готово', a: 'back' } };
  }
};

/* Вуз-матч: свайпы вузов. Вправо — «Зайдёт» (следишь за новостями, вуз в мэтчах), влево — «Мимо» */
function umDeck() { const m = S.umatch; return ranked().filter((x) => !m.likes.includes(x.u.id) && !m.skips.includes(x.u.id)); }
function umCard(x, top) {
  const u = x.u, t = UT[u.id] || {}, pf = photoOf(u), dir = byId(DIRS, x.dir);
  const by = arr(t.beyond).slice(0, 2);
  return `<div class="sw uc ${top ? 'top' : 'next'}" ${top ? 'id="swcard"' : ''}>
    <div class="ucph">${pf ? `<img src="${esc(pf.file)}" alt="" draggable="false">` : `<span class="phs">${starSvg(3)}</span>`}${uniLogo(u, 'onph')}
      ${top ? '<span class="stamp yes">Зайдёт</span><span class="stamp no">Мимо</span>' : ''}${promo(u) ? `<span class="ucpro">${partnerTag(true)}</span>` : ''}</div>
    <div class="ucb"><p class="uct">${esc(u.short || u.name)}</p>${t.tagline ? `<p class="ucs">${esc(t.tagline)}</p>` : ''}
      <div class="ucm"><span>${esc(u.city)}</span>${x.dirOk && dir ? `<span class="ok">${esc(dir.name)}</span>` : ''}<span>${cap1(vibeWord(x))}</span>${u.dorm ? '<span>Общага</span>' : ''}</div>
      ${by.length ? `<ul class="ucl">${by.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}</div></div>`;
}
SCREENS.umatch = {
  back() {
    const m = S.umatch, last = m.hist && m.hist.pop(); if (!last) return false;
    m.likes = m.likes.filter((x) => x !== last); m.skips = m.skips.filter((x) => x !== last); save(); render(); return true;
  },
  render() {
    const deck = umDeck(), total = UNIS.length, seen = total - deck.length;
    if (!deck.length) return SCREENS.umres.render();
    return { back: true, key: 'umatch',
      html: `<div class="qwrap">${prog(seen + 1, total)}<p class="cap mt16">Вуз-матч · свайпни: вправо — зайдёт, влево — мимо</p>
        <div class="deck ud">${deck[1] ? umCard(deck[1], false) : ''}${umCard(deck[0], true)}</div>
        <div class="swbtns three"><button class="no" data-a="um" data-v="0" aria-label="Мимо">${ic('close')} Мимо</button><button class="no" data-a="uni" data-v="${deck[0].u.id}" aria-label="Подробнее">${ic('eye')}</button><button class="yes" data-a="um" data-v="1">${ic('heart')} Зайдёт</button></div>
        <p class="note mt12">Порядок — под твой профиль. «Зайдёт» = следишь за новостями вуза в боте. Шортлист собираешь в конце.</p></div>`
    };
  },
  after() { bindSwipe(umAnswer); }
};
function umAnswer(like) {
  const deck = umDeck(), x = deck[0]; if (!x) return; const m = S.umatch, el = document.getElementById('swcard');
  haptic(like ? 'ok' : 'sel');
  (like ? m.likes : m.skips).push(x.u.id); (m.hist = m.hist || []).push(x.u.id);
  if (like && !S.follow.includes(x.u.id)) S.follow.push(x.u.id);
  if (el) { el.style.transition = ''; el.style.transform = `translateX(${like ? 460 : -460}px) rotate(${like ? 24 : -24}deg)`; el.style.opacity = 0; }
  if (like && m.likes.length === 1 && !m.firstToast) { m.firstToast = 1; setTimeout(() => toast('Первый мэтч — новости вуза будут в боте', 'heart'), 260); }
  setTimeout(() => {
    if (umDeck().length === 0 && !m.done) { m.done = true; reward(20, 20, 'вуз-матч'); setTimeout(confetti, 200); }
    save(); lastKey = ''; render();
  }, 240);
}
SCREENS.umres = {
  render() {
    const m = S.umatch, likes = m.likes.map((id) => byId(UNIS, id)).filter(Boolean);
    return { back: true, key: 'umres', surface: 'lime',
      html: `<div class="pad {E}"><p class="cap" style="color:#111">Вуз-матч</p><p class="h1 mt8" style="color:#111">${likes.length ? `Мэтчей: ${likes.length}` : 'Пока без мэтчей'}</p>
        <p class="bs mt8" style="color:#111">${likes.length ? 'За этими вузами ты теперь следишь: события и дни открытых дверей придут в бот. Выбери до 3 в шортлист — для них посчитаем шанс на грант.' : 'Ничего не зашло — нормально. Пройди тест интересов или открой вкладку «Все»: там все вузы списком.'}</p>
        <div class="stack mt16">${likes.map((u) => { const f = S.favs.includes(u.id); return `<div class="umrow">${uniLogo(u)}<button class="grow ub" style="text-align:left" data-a="uni" data-v="${u.id}"><span class="lbl" style="display:block">${esc(u.short || u.name)}</span><span class="cap" style="display:block;margin-top:2px">${esc(u.city)}${(UT[u.id] || {}).tagline ? ' · ' + esc(UT[u.id].tagline) : ''}</span></button><button class="umfav ${f ? 'on' : ''}" data-a="fav" data-v="${u.id}" aria-label="${f ? 'Убрать из шортлиста' : 'В шортлист'}">${ic('heart')}</button></div>`; }).join('')}</div>
        <button class="subbtn mt16" style="color:#111" data-a="umreset">Свайпнуть заново</button></div>`,
      main: { text: 'К моим вузам', a: 'umfavs' }
    };
  }
};

/* 5 направлений */
SCREENS.dirres = {
  render() {
    const l = accLevel(), top = dirRank().slice(0, 5);
    return {
      back: true,
      html: `<div class="pad {E}"><p class="h1 mt8">Твои 5 направлений</p>
        <div class="card mt16"><div class="row"><span class="grow lbl">Точность профиля: ${ACC[l].name}</span>${accBars(l)}</div><p class="bs mt8" style="color:var(--text-2)">${ACC[l].hint}</p></div>
        <div class="stack mt16">${top.map(dirItem).join('')}</div>
        <p class="note mt16">Это черновик, а не приговор. «Попробовал — не зашло» тоже результат.</p></div>`,
      main: { text: 'Смотреть профессии', a: 'tab', v: 'profs' }
    };
  }
};

/* ---------- приложение: 4 вкладки ---------- */
SCREENS.app = {
  render(p) {
    const tab = p.tab || 'home';
    return Object.assign({ tabs: tab, key: 'app-' + tab }, TABS[tab]());
  }
};
const TABS = {};
/* Главная. Порядок блоков — от «что сделать сейчас» к «что можно, если есть время»:
   шапка → следующий шаг → сегодня (3 дела дня) → твои направления → расти и играй → коллекция → вузы → по фану → Pro */
function nextStep() {
  const pod = probeOfDay(), g = String(S.profile.grade || '10');
  if (monthReady() && !S.m0.seen) return { k: 'Прошёл месяц', t: 'Твой месяц в городе', d: 'Твои дела, что стало ближе и на какие вузы посмотреть.', btn: 'Открыть', a: 'month' };
  const duo = S.duoIn && friendBy(S.duoIn); if (duo && !S.paid['duo:' + duo.id]) return { k: 'Друг рядом', t: `${friendName(duo)} ждёт сравнения`, d: 'Его дом уже стоит в твоём городе. Посмотри, какой у вас дуэт.', btn: 'Сравнить вайбы', a: 'compat', v: duo.id };
  if (S.hold && byId(PROBES, S.hold.id) && (S.pro || !freeProbeUsed())) return { k: 'Смена ждёт тебя', t: 'Доиграй смену', d: `${byId(PROBES, S.hold.id).title}. Дальше — второе решение, место сохранили.`, btn: 'Продолжить', a: 'probe', v: S.hold.id };
  if (pod && !S.probes[pod.id] && (S.pro || !freeProbeUsed())) return { k: 'Следующий шаг · 3 минуты', t: 'Проживи смену', d: `${pod.title}. Решения, последствия и мини-игры — проверь, твоё ли это.`, btn: 'Начать смену', a: 'probe', v: pod.id, r: `+30 опыта · +${deedCoins('shift')} вайбов · здание зажжётся` };
  if (g !== '9' && !entDay().done) return { k: 'Следующий шаг · 7 минут', t: 'Разминка ЕНТ', d: '15 вопросов: математическая грамотность, чтение, история Казахстана. Ошибки сразу разберём.', btn: S.ent.run && S.ent.run.d === today() ? 'Продолжить' : 'Начать разминку', a: 'trainer', r: `+${deedCoins('ent')} вайбов · +1 попытка в забеге` };
  if (!S.profile.ent && g !== '9') return { k: 'Следующий шаг · 1 минута', t: 'Узнай шанс на грант', d: 'Введи балл пробного ЕНТ — покажем оценку по каждому вузу.', btn: 'Ввести балл', a: GR ? 'radar' : 'tab', v: 'unis' };
  if (!S.umatch.done && umDeck().length) return { k: 'Следующий шаг · 2 минуты', t: 'Собери свои вузы', d: 'Вуз-матч: листай вузы с фото — зайдёт или мимо. Мэтчи попадут в твою ленту.', btn: 'Листать вузы', a: 'umatch', r: '+20 опыта · +20 вайбов' };
  const step = roadItems(g).find((t) => !S.road[t.id]);
  if (step) return { k: `Шаг плана · ${g} класс`, t: clean(step.title), d: clean(step.desc), btn: 'Открыть план', a: 'tab', v: 'path', r: `+${step.xp || 10} опыта · +${deedCoins('road')} вайбов` };
  return null;
}
const blk = (id, t, d, link) => `<div class="blk" id="${id}"><h2>${t}</h2>${link || ''}<p>${d}</p></div>`;
const bt = (a, v, cls, inner) => `<button class="bt ${cls || ''}" data-a="${a}" data-v="${v || ''}">${inner}</button>`;
const stars = (n) => Array.from({ length: n }, () => starSvg(3)).join('');
let demoOpen = false;
TABS.home = () => {
  const a = myArch(), dIdx = dayIdx(), dd = S.daily[today()] || {};
  const fact = arr(DAILY.facts)[dIdx % (arr(DAILY.facts).length || 1)];
  const poll = arr(DAILY.polls)[dIdx % (arr(DAILY.polls).length || 1)];
  const pod = probeOfDay(), dq = dailyQuests(), dqn = dq.filter((q) => q.done).length;
  const quests = questList().filter((q) => !questDone(q)).length;
  const feed = withPartner(NEWS.filter((x) => myUnis().includes(x.uni)), 2);
  const ns = nextStep(), top = dirRank().slice(0, 3), st = streak(), e = entDay(), run = S.ent.run && S.ent.run.d === today() ? S.ent.run : null;
  const inHero = ns && pod && ns.a === 'probe' && ns.v === pod.id ? 'probe' : ns && ns.a === 'trainer' ? 'ent' : '';
  const left = dq.filter((q) => q.id !== inHero), shiftsDone = PROBES.filter((p) => S.probes[p.id]).length;
  const DQ = { probe: ['play', 'Проба дня', multOf('shift') > 1 ? `3 минуты, +${deedCoins('shift')} вайбов` : '3 минуты, +30 опыта'], ent: ['bolt', 'Разминка ЕНТ', `15 вопросов, +${deedCoins('ent')} вайбов`], dil: ['split', 'Дилемма дня', '+5 вайбов'], news: ['bell', 'Новости вузов', '+5 вайбов'] };
  const pics = umDeck().concat(ranked()).map((m) => m.u).filter((u, i, l) => photoOf(u) && l.indexOf(u) === i).slice(0, 3);
  const mc = byId(LIV_CITIES(), moveId()), qn = ENT.length ? 15 : 0, qd = e.done ? qn : run ? run.a.length : 0;
  return {
    city: true,
    layout: `<div class="hud"><button class="hud-me" data-a="tab" data-v="path" aria-label="Мой путь"><span class="ava">${myAva('lime')}</span><span><b>${esc(cityName(lookNow()))}</b><small>${esc(a.name)} · ур. ${level()}</small></span></button>
      <span class="grow"></span>${coinPill()}<span class="streak ${S.days[today()] ? 'hot' : ''}" aria-label="Серия дней">${ic('flame')} ${st}</span></div>
      <div class="scroll cscroll"><div class="cspace" aria-hidden="true"></div><button class="cityopen" data-a="cityview">${ic('expand')} Осмотреть</button><div class="csheet"><div class="grab"></div><div class="pad home {E}">

      <div class="blk first" id="b-day"><h2>Сегодня</h2><span class="dots3" role="img" aria-label="Сделано ${dqn} из 3">${dq.map((q) => `<i class="${q.done ? 'on' : ''}"></i>`).join('')}</span><p>${dqn === 3 ? `Все три дела закрыты. Серия: ${st} ${plural(st, 'день', 'дня', 'дней')}` : `${dqn} из 3 дел дня`}</p></div>
      ${ns ? `<button class="hero hnow" data-a="${ns.a}" data-v="${ns.v || ''}"><span class="hnow-t"><span class="cap">${esc(ns.k.replace('Следующий шаг · ', ''))}</span><span class="h2">${esc(ns.t)}</span><span class="bs">${esc(String(ns.d).split('. ')[0].replace(/\.$/, ''))}</span><span class="hnow-b">${esc(ns.btn)} ${ic('chev', 2.6)}</span></span><span class="hnow-f" aria-hidden="true">${window.VibeHeroes ? window.VibeHeroes.figure(a.id, { emo: 'joy', pose: 'wave' }) : ''}</span></button>` : ''}
      ${multLine()}
      <div class="bento mt8">${left.map((q, i) => bt(q.id === 'dil' ? 'dilemma' : q.a, '', (q.done ? 'done ' : '') + (left.length === 3 && !i ? 'w ' : '') + 'sm', `${ic(q.done ? 'check' : DQ[q.id][0], q.done ? 2.6 : 2)}<b>${DQ[q.id][1]}</b><span>${q.done ? 'готово' : DQ[q.id][2]}</span>`)).join('')}</div>

      ${blk('b-adm', 'Поступить', 'ЕНТ, грант и жизнь в новом городе', '<button class="textbtn sm" data-a="tab" data-v="adm">Всё</button>')}
      <div class="bento">
        ${bt('trainer', '', 'w', `<span class="bt-h"><b>Тренажёр ЕНТ</b>${ic('chev', 2.4)}</span><span>${e.done ? `Сегодня ${e.score} из ${e.total}. Разбор ошибок внутри` : run ? `Ты на вопросе ${qd + 1} из ${run.ids.length}` : 'Разминка дня: 15 вопросов за 7 минут'}</span><span class="q15" aria-hidden="true">${Array.from({ length: qn }, (_, i) => `<i class="${i < qd ? 'on' : ''}"></i>`).join('')}</span>`)}
        ${bt('radar', '', '', `<b>Грант-радар</b><span class="big">${S.profile.ent ? esc(S.profile.ent) : '?'}</span><span>${S.profile.ent ? 'твой балл: на какие вузы хватает' : 'введи балл — увидишь шанс'}</span>`)}
        ${bt('city', moveId(), '', `<b>Переезд</b><span class="big word">${mc ? esc(mc.name || mc.id) : 'Город'}</span><span>бюджет на месяц и общаги</span>`)}
      </div>

      ${blk('b-prof', 'Кем стать', 'Куда тебя тянет и какие профессии рядом', '<button class="textbtn sm" data-a="tab" data-v="profs">Всё</button>')}
      <div class="bento">
        ${bt('mydirs', '', 'w dirs', `<span class="bt-h"><i class="dir1">${ic(top[0].id)}</i>${ic('chev', 2.4)}</span><span class="cap">Ближе всего</span><b class="xl">${esc(top[0].name)}</b><span>Ещё подходят: ${top.slice(1).map((d) => esc(low1(d.name))).join(', ')}</span>`)}
        ${bt('tab', 'profs', '', `<b>Смены</b><span class="big">${shiftsDone}<small>/${PROBES.length}</small></span><span>проживи день в профессии</span>`)}
        ${bt('coll', '', '', `<b>Коллекция</b><span class="big">${collCount()}<small>/${PROFS.length}</small></span><span>карты профессий</span>`)}
      </div>

      ${blk('b-uni', 'Вузы', 'Где учиться и что там происходит', '<button class="textbtn sm" data-a="newsall">Все новости</button>')}
      <button class="hmatch" data-a="umatch"><span class="hmatch-p" aria-hidden="true">${pics.map((u) => `<img src="${esc(photoOf(u).file)}" alt="" loading="lazy">`).join('')}</span><span class="hmatch-t"><span class="grow"><b>Вуз-матч</b><span>${umDeck().length ? 'Листай вузы с фото: зайдёт или мимо' : `Мэтчей: ${S.umatch.likes.length}. Посмотри свой список`}</span></span><i>${ic('heart')}</i></span></button>
      ${feed.length ? `<div class="stack mt8">${feed.map(newsItem).join('')}</div>` : `<div class="card mt8"><p class="bs">Жми «Следить» у вуза — здесь появятся его новости и события.</p></div>`}

      ${blk('b-play', 'Играть', 'Передохни и собери вайбы')}
      <div class="bento">
        ${bt('game', '', 'w run', `<span class="track" aria-hidden="true"><i class="rn">${window.VibeHeroes ? window.VibeHeroes.head(a.id, 'joy') : ''}</i>${stars(4)}</span><span class="bt-h"><b>Вайб-забег</b>${ic('chev', 2.4)}</span><span>${runsLeft() ? `Попыток сегодня: ${runsLeft()}` : 'Попытки кончились, завтра снова три'}${weekBest() ? ` · рекорд недели ${weekBest()}` : ''}</span>`)}
        ${bt('quests', '', '', `<b>Квесты</b><span class="big">${quests}</span><span>${plural(quests, 'задание', 'задания', 'заданий')} в реальной жизни</span>`)}
        ${bt('friends', '', '', `<b>Друзья</b><span class="big">${arr(S.friends).length || '+'}</span><span>${arr(S.friends).length ? 'живут в твоём городе' : 'сравни вайб с другом'}</span>`)}
        ${bt('shop', '', 'w shopb', `<span class="coin">${coinSvg}</span><span class="grow"><b>Магазин</b><span>${S.coins} ${plural(S.coins, 'вайб', 'вайба', 'вайбов')}: вторая смена, разминка и призы</span></span>${ic('chev', 2.4)}`)}
      </div>
      ${poll ? `<div class="card pollc mt8"><span class="cap">Кринж или база?</span><p class="lbl mt4">${esc(poll.text)}</p>
        <div class="ab mt12">${[['k', 'Кринж'], ['b', 'База']].map(([k, nn]) => `<button class="${dd.poll === k ? 'on' : ''}" data-a="poll" data-v="${k}">${nn}</button>`).join('')}</div>
        ${dd.poll && poll.take ? `<p class="bs dnote">${esc(poll.take)}</p>` : ''}</div>` : ''}
      ${fact ? `<p class="factd"><b>Факт дня.</b> ${esc(fact.text)}</p>` : ''}

      ${S.pro ? '' : `<button class="procard mt24" data-a="paywall"><span class="grow"><span class="cap" style="display:block;color:#9A9A94">VibeU Pro</span><span class="lbl" style="display:block;margin-top:4px">Кто ты — уже понятно. Pro покажет, как туда дойти.</span></span><span class="badge lime-b">Смотреть</span></button>`}
      ${DEMO ? `<button class="textbtn sm demot mt24" data-a="demoopen">${demoOpen ? 'Скрыть режим проверки' : 'Режим проверки'}</button>${demoOpen ? demoCard() : ''}` : ''}
    </div></div></div>`
  };
};
/* дилемма дня — в шторке: вопрос, два ответа, после ответа — о чём он говорит */
function dilSheet() {
  const dil = arr(DAILY.dilemmas)[dayIdx() % (arr(DAILY.dilemmas).length || 1)], dd = S.daily[today()] || {}; if (!dil) return;
  sheet(`<p class="cap">Дилемма дня</p><p class="h2 mt4">${esc(dil.q)}</p><div class="ab big mt16">${['a', 'b'].map((k) => `<button class="${dd.dil === k ? 'on' : ''}" data-a="dil" data-v="${k}">${esc(dil[k])}</button>`).join('')}</div>${dd.dil ? `<p class="bs mt16">${esc((dd.dil === 'a' ? dil.an : dil.bn) || 'Засчитано. Дилеммы помогают понять, что тебе важно в работе.')}</p><button class="mainbtn mt16" data-a="closesheet">Готово</button>` : ''}`);
}

/* ---------- город на весь экран ---------- */
let cvId = null;
const cvName = (id) => { const i = SPOTS.indexOf(id), u = i >= 0 ? myThree()[i] : id === 'partner' ? partnerUni() : null; return u ? uShort(u) : SHORT[id] || (placeInfo(id) || [''])[0]; };
const cvList = () => (window.CITY ? [...new Set(['partner', ...SPOTS, ...dirRank().map((d) => d.id), 'home', 'library', 'stadium', 'kiosk', ...window.CITY.city.keys()])].filter((id) => window.CITY.city.has(id) && placeInfo(id)) : []);
SCREENS.cityview = {
  render() {
    if (cvId && window.CITY && !window.CITY.city.has(cvId)) cvId = null;
    const x = cvId && placeInfo(cvId);
    return { city: true, back: true, key: 'cityview', layout: `<div class="c-top"><span class="c-chip">${esc(cityName(lookNow()))}</span></div><div class="c-fill"></div>
      <div class="cvz"><button data-a="cvz" data-v="0.7" aria-label="Приблизить">${ic('plus', 2.4)}</button><button data-a="cvz" data-v="1.43" aria-label="Отдалить">${ic('minus', 2.4)}</button><button data-a="cvall" aria-label="Показать весь город" ${cvId ? '' : 'disabled'}>${ic('back', 2.4)}</button></div>
      <div class="c-panel cv">${x ? `<p class="c-h2">${esc(x[0])}</p><p class="c-p">${x[1]}</p>${cbtn('placego', esc(x[2]), '', esc(x[3] + '|' + (x[4] || '')))}` : '<p class="c-h2">Осмотрись</p><p class="c-p">Крути пальцем во все стороны, приближай двумя. Нажми на здание, и камера облетит его вокруг.</p>'}
        <div class="cv-l">${cvList().map((id) => `<button class="${id === cvId ? 'on' : ''}" data-a="cvgo" data-v="${id}">${esc(cvName(id))}</button>`).join('')}</div></div>` };
  },
  after(first) {
    const l = APP.querySelector('.cv-l'), on = l && l.querySelector('.on'); if (on) l.scrollLeft = on.offsetLeft - l.clientWidth / 2 + on.offsetWidth / 2;
    if (!first) return; runId++;
    C((W) => {
      const from = S.route.p.from; if (!W.city.size) { W.instantLight(); citySync({ fast: true }); W.mood(lookNow()); }
      W.clearBeams(); W.orbit(false); W.setFree(true, (id) => { cvId = id; if (S.route.name === 'cityview') { haptic('sel'); cvPins(); render(); } }, tapPin);
      W.pick((id) => { if (id && placeInfo(id)) A.cvgo(id); });
      if (cvId) W.focus(cvId); else if (from === 'pinch') W.zoomBy(1); else W.viewAll({ k: 1.12, el: 0.66, speed: 2 });
      cvPins();
    });
  }
};
/* вблизи подпись только у выбранного здания — и то в панели, чтобы не закрывать фасад */
const cvPins = () => pins(cvId ? [] : homePins().map(([id, t, o]) => [id, t, Object.assign({}, o, { a: 'cvgo' })]));

/* ---------- обучение поверх приложения ---------- */
const GUIDE = [
  { tab: 'home', sel: '.cspace', emo: 'joy', h: 'Это твой город', t: 'Он растёт от твоих дел: прожил смену — здание выросло, совпал с вузом — появился корпус. Кнопка «Осмотреть» открывает его на весь экран.' },
  { tab: 'home', sel: '.hnow', emo: 'wink', h: 'Начинай отсюда', t: 'Здесь всегда одно дело на сейчас. Рядом ещё два коротких: закрой все три — серия продлится.' },
  { tab: 'home', sel: '#b-adm + .bento', emo: 'think', h: 'Блок «Поступить»', t: 'Разминка ЕНТ на каждый день, шанс на грант по твоему баллу и цена жизни в другом городе.' },
  { tab: 'home', sel: '#b-play + .bento', emo: 'wow', h: 'Блок «Играть»', t: 'Забег, квесты и друзья. Вайбы копятся за дела, а в магазине меняются на вторую смену и призы.' },
  { tab: 'profs', sel: '.pcards', emo: 'joy', h: 'Профессии', t: 'Не читай про работу — проживи смену. Три минуты, пять решений, и видно, твоё или нет.' },
  { tab: 'unis', sel: '.seg', emo: 'wink', h: 'Вузы по вайбу', t: 'Сначала вузы, где есть твоя специальность и совпал вайб. Рядом новости, все вузы и твой список.' },
  { tab: 'adm', sel: '.hero,.scroll .card', emo: 'think', h: 'Поступление', t: 'Всё до зачисления в одном месте: тренажёр, грант-радар, пара предметов, переезд и шаги твоего класса.' },
  { tab: 'path', sel: '.scroll .card', emo: 'joy', h: 'Мой путь', t: 'Уровень, план по классам и профессиональный отчёт. Обучение можно открыть отсюда ещё раз.' }
];
let gAt = -1, gRun = 0;
const gEl = () => document.getElementById('guide');
function guideStart() {
  if (gAt >= 0) return; closeSheet(); gAt = 0; gRun++; track('guide_start', {});
  const g = document.createElement('div'); g.id = 'guide'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Обучение');
  g.innerHTML = '<button class="g-hole" data-a="gnext" aria-label="Дальше"></button><div class="g-fin" aria-hidden="true"><svg viewBox="0 0 48 48"><circle class="g-rp" cx="17" cy="12" r="10"/><path d="M13 14a4 4 0 0 1 8 0v12l11 2.6a6 6 0 0 1 4.6 6.6L35.500 43H20.500l-9-11.500a3.600 3.600 0 0 1 1.500-5.500z"/></svg></div><div class="g-card"></div>';
  DEV.appendChild(g); if (S.route.name !== 'app' || S.route.p.tab !== 'home') home('home'); guideShow(true);
}
function guideShow(first) {
  const g = gEl(), s = GUIDE[gAt], run = ++gRun; if (!g || !s) return;
  const wait = (ms, f) => setTimeout(() => { if (run === gRun && gEl()) f(); }, ms), card = g.querySelector('.g-card'), fin = g.querySelector('.g-fin');
  card.classList.remove('in');
  const show = () => {
    const el = APP.querySelector(s.sel), sc = APP.querySelector('.scroll'), H = DEV.clientHeight, D0 = DEV.getBoundingClientRect(), tb = APP.querySelector('.tabbar'), bot = tb ? tb.getBoundingClientRect().top - D0.top : H;
    card.innerHTML = `<div class="g-top">${window.VibeHeroes ? window.VibeHeroes.head(myArch().id, s.emo) : ''}<div><p class="g-h">${s.h}</p><p class="g-t">${s.t}</p></div></div><div class="g-d" role="img" aria-label="Шаг ${gAt + 1} из ${GUIDE.length}">${GUIDE.map((_, i) => `<i class="${i <= gAt ? 'on' : ''}"></i>`).join('')}</div><div class="g-b">${gAt < GUIDE.length - 1 ? '<button data-a="gskip">Пропустить</button>' : ''}<button class="go" data-a="gnext">${gAt < GUIDE.length - 1 ? 'Дальше' : 'Готово'}</button></div>`;
    const ch = card.offsetHeight;
    if (sc && el) { sc.scrollTop = 0; const r = el.getBoundingClientRect(), y = r.top - D0.top, topMin = (APP.querySelector('.hud') ? 72 : 12), h = Math.min(r.height, bot - ch - topMin - 40); if (s.sel !== '.cspace') sc.scrollTop = Math.max(0, y + h - (bot - ch - 32)); }
    const pad = s.sel === '.cspace' ? 0 : 6; let t = 0, h = 0;
    const place = () => {
    const cur = APP.querySelector(s.sel), r = cur ? cur.getBoundingClientRect() : { top: D0.top, left: D0.left, width: D0.width, height: 200 };
    t = Math.max(8, r.top - D0.top - pad); const l = Math.max(6, r.left - D0.left - pad), w = Math.min(D0.width - 12, r.width + pad * 2), room = bot - ch - 28; h = Math.max(48, Math.min(r.height + pad * 2 - Math.max(0, 8 - (r.top - D0.top - pad)), room - t));
    const hole = g.querySelector('.g-hole'); Object.assign(hole.style, { top: t + 'px', left: l + 'px', width: w + 'px', height: h + 'px' });
    card.style.top = Math.min(bot - ch - 10, t + h + 14) + 'px'; };
    const hl = g.querySelector('.g-hole'); if (first) hl.style.transition = 'none'; place(); if (first) { void hl.offsetWidth; hl.style.transition = ''; }
    card.classList.add('in'); g.classList.add('on'); wait(420, place);
    fin.classList.remove('go'); fin.style.opacity = 0;
    if (s.sel === '.cspace') { fin.style.opacity = 1; fin.classList.add('swipe'); Object.assign(fin.style, { left: '50%', top: t + h * 0.55 + 'px' }); C((W) => { W.viewPlot(dirRank()[0].id, 0.62, { speed: 1.5 }); wait(2200, () => W.viewPlot('uniB', 0.66, { speed: 1.3 })); wait(4600, () => W.viewAll({ speed: 1.3, k: 0.96 })); }); } else fin.classList.remove('swipe');
  };
  const tab = APP.querySelector('.tab.on'), here = tab && tab.dataset.v;
  if (here !== s.tab) { /* палец сам нажимает нужную вкладку — видно, где она */
    const b = APP.querySelector(`.tab[data-v="${s.tab}"]`), D0 = DEV.getBoundingClientRect(); if (!b) return;
    const r = b.getBoundingClientRect(); g.classList.remove('on'); fin.classList.remove('swipe'); fin.style.opacity = 1; Object.assign(fin.style, { left: r.left - D0.left + r.width / 2 + 'px', top: r.top - D0.top + 16 + 'px' });
    wait(620, () => { fin.classList.add('go'); haptic('sel'); }); wait(860, () => { home(s.tab); wait(280, show); });
  } else wait(first ? 350 : 60, show);
}
function guideEnd(done) {
  gAt = -1; gRun++; const g = gEl(); if (g) g.remove(); S.guided = true; track(done ? 'guide_done' : 'guide_skip', {});
  if (done && !S.paid.tour) { S.paid.tour = today(); S.coins += 20; toast('+20 вайбов за обучение', 'coin'); } else if (!done) toast('Обучение можно открыть в «Мой путь»', 'path');
  save(); home('home'); if (done) { haptic('ok'); setTimeout(confetti, 250); }
}

/* Профессии: пробы — карточками-«сменами», профессии — картами коллекции */
const probeDir = (pr) => { const pf = byId(PROFS, pr.profession); return pf ? pf.direction : 'biz'; };
const stepKind = (st) => (st && st.kind) || 'choice';
const probeGames = (pr) => arr(pr.steps).filter((s) => stepKind(s) !== 'choice').length;
function probeCard(pr) {
  const done = S.probes[pr.id]; const locked = !S.pro && !done && freeProbeUsed();
  const parts = String(pr.title || '').split(': '); const g = probeGames(pr);
  return `<button class="pcard ${done ? 'done' : ''}" data-a="probe" data-v="${pr.id}">
    <span class="pc-top"><i>${ic(probeDir(pr))}</i><span class="pc-st">${done ? ic('check', 2.5) : locked ? ic('lock') : '3 мин'}</span></span>
    <b>${esc(parts[0])}</b><span class="pc-s">${esc(parts.slice(1).join(': ') || pr.role || '')}</span>
    <span class="pc-k">${done ? 'Пройдено · лаймовая карта' : `${arr(pr.steps).length} решений${g ? ' · ' + g + ' ' + plural(g, 'мини-игра', 'мини-игры', 'мини-игр') : ''}`}</span></button>`;
}
TABS.profs = () => {
  const rank = dirRank().map((d) => d.id); const top = dirRank().slice(0, 5);
  const f = S.dirFilter || (top[0] && top[0].id);
  const list = PROFS.filter((p) => !f || f === 'all' || p.direction === f);
  const probes = PROBES.slice().sort((x, y) => (!!S.probes[x.id] - !!S.probes[y.id]) || rank.indexOf(probeDir(x)) - rank.indexOf(probeDir(y)));
  const doneN = PROBES.filter((p) => S.probes[p.id]).length;
  return {
    html: `<div class="pad {E}"><p class="h1">Профессии</p><p class="bs mt8" style="color:var(--text-2)">Не читай про работу — проживи смену. Три минуты, пять решений, и видно, твоё ли это.</p>
      <p class="sec"><span class="h3">Пробы</span><span class="cap">${doneN} из ${PROBES.length} · ${S.pro ? 'все открыты' : freeProbeUsed() ? 'первая сцена бесплатно' : '1 в день бесплатно'}</span></p>
      <div class="pcards">${probes.map(probeCard).join('')}</div>
      <button class="card row mt16" style="width:100%;text-align:left" data-a="coll"><span class="pic">${ic('star')}</span><span class="grow"><span class="lbl" style="display:block">Коллекция: ${collCount()} из ${PROFS.length}</span><span class="bar mt8" style="display:block"><i style="width:${collCount() / (PROFS.length || 1) * 100}%"></i></span></span><span class="chev">${ic('chev')}</span></button>
      <p class="sec"><span class="h3">Карты профессий</span><span class="cap">открой — и она в коллекции</span></p>
      <div class="chips scrollx">${top.map((d) => `<button class="chip ${f === d.id ? 'on' : ''}" data-a="dirf" data-v="${d.id}">${esc(d.name)}</button>`).join('')}<button class="chip ${f === 'all' ? 'on' : ''}" data-a="dirf" data-v="all">Все</button></div>
      <div class="stack mt16">${list.map((p) => `<button class="prof" data-a="prof" data-v="${p.id}"><span class="pic ${tried(p) ? 'lime' : ''}">${ic(p.direction)}</span><span class="grow" style="min-width:0"><span class="lbl" style="display:block">${esc(p.name)}</span><span class="cap clamp2" style="margin-top:2px">${esc(p.what)}</span></span>${tried(p) ? `<span class="badge lime-b">${ic('check')}</span>` : S.seen[p.id] ? `<span class="chev">${ic('chev')}</span>` : '<span class="badge">новая</span>'}</button>`).join('') || '<p class="empty">В этом направлении пока пусто</p>'}</div>
    </div>`
  };
};
/* список вузов вынесен отдельно: поиск обновляет только его, поле ввода не теряет фокус */
const partnerPin = () => { const pu = partnerUni(); return pu ? `<div class="mt16">${uniCard(uniMatch(pu, uniDir()))}</div>` : ''; };
function uniListHTML() {
  const t = S.uniTab; let list = t === 'for' ? ranked(uniDir()) : ranked();
  if (t === 'fav') list = list.filter((m) => S.favs.includes(m.u.id));
  if (t === 'all') list = UNIS.map(uniMatch).sort((a, b) => promo(b.u) - promo(a.u) || tier(a.u) - tier(b.u) || a.u.name.localeCompare(b.u.name, 'ru'));
  if (S.uniCity) list = list.filter((m) => m.u.city === S.uniCity);
  const q = t === 'all' ? String(S.uniQ || '').trim().toLowerCase() : '';
  if (q) list = list.filter((m) => [m.u.name, m.u.short, m.u.city].concat(arr(m.u.programs)).join(' ').toLowerCase().includes(q));
  let locked = '';
  /* партнёр — первым и на вкладке, которая открывается сразу (основатель, 23.12). Подбор под ним не меняется */
  if (t === 'for') { const pu = partnerUni(); if (pu) list = list.filter((m) => m.u.id !== pu.id); }
  if (t === 'for' && !S.pro && list.length > 3) {
    const rest = list.slice(3); list = list.slice(0, 3);
    locked = `<button class="lockcard" data-a="paywall"><span class="blurnames">${rest.slice(0, 8).map((m) => esc(m.u.short || m.u.name)).join(' · ')}</span>
      <span class="lockover">${ic('lock')}<b>Ещё ${rest.length} ${plural(rest.length, 'вуз', 'вуза', 'вузов')} в твоём порядке</b><span>Порядок под твой профиль и сравнение — в Pro. Все вузы списком — во вкладке «Все».</span></span></button>`;
  }
  const empty = t === 'fav' ? ['Шортлист пока пуст', 'Жми на сердечко у вуза — он появится здесь. Или собери шортлист через Вуз-матч.'] : q ? ['Ничего не нашли', 'Попробуй название, город или программу — например, «дизайн».'] : ['В этом городе пока пусто', 'Выбери «Все города» — список станет длиннее.'];
  return list.map((m) => uniCard(m)).join('') + locked || `<div class="empty"><p class="lbl">${empty[0]}</p><p class="bs mt8">${empty[1]}</p></div>`;
}
TABS.unis = () => {
  const t = S.uniTab;
  const cities = [...new Set(UNIS.map((u) => u.city))];
  const segs = `<div class="seg mt16">${[['for', 'По вайбу'], ['feed', 'Новости'], ['all', 'Все'], ['fav', 'Мои ' + S.favs.length]].map(([k, n]) => `<button class="${t === k ? 'on' : ''}" data-a="unitab" data-v="${k}">${n}</button>`).join('')}</div>`;
  if (t === 'feed') {
    let list = NEWS;
    if (S.feedF === 'my') list = list.filter((n) => myUnis().includes(n.uni));
    if (S.feedF !== 'events') list = withPartner(list);
    if (S.feedF === 'events') list = list.filter((n) => n.eventDate && n.eventDate >= today()).sort((a, b) => a.eventDate.localeCompare(b.eventDate));
    return {
      key: 'app-unis-feed',
      html: `<div class="pad {E}"><p class="h1">Вузы по вайбу</p>${segs}
        <div class="chips mt12">${[['my', 'Мои вузы'], ['events', 'Ближайшие'], ['all', 'Все вузы']].map(([k, n]) => `<button class="chip ${S.feedF === k ? 'on' : ''}" data-a="feedf" data-v="${k}">${n}</button>`).join('')}</div>
        <button class="hero row mt16" style="width:100%;text-align:left" data-a="digest"><span class="grow"><span class="cap" style="display:block">Главное за неделю</span><span class="h3" style="display:block;margin-top:4px">Дайджест недели</span></span>${ic('chev')}</button>
        <div class="stack mt16">${list.map(newsItem).join('') || `<div class="empty"><p class="lbl">Пока тихо</p><p class="bs mt8">Подпишись на вузы — жми «Следить» в карточке вуза.</p></div>`}</div>
        <p class="note mt16">Новости и события — из официальных источников вузов, ссылка в каждой карточке.</p></div>`
    };
  }
  const ud = byId(DIRS, uniDir()), udProfs = PROFS.filter((p) => ud && p.direction === ud.id).map((p) => p.name.toLowerCase());
  const head = { for: ud ? `Только вузы, где учат на «${ud.name}»${udProfs.length ? ' — ' + udProfs.join(', ') : ''}. Порядок — по мэтчу с твоим вайбом «${myArch().name}».` : 'Подобрали под твоё направление и вайб.', all: `Все ${UNIS.length} ${plural(UNIS.length, 'вуз', 'вуза', 'вузов')}: сначала те, что на слуху.`, fav: 'Твой шортлист: за этими вузами следим и считаем шанс на грант.' }[t] || '';
  return {
    key: 'app-unis-' + t,
    html: `<div class="pad {E}"><p class="h1">Вузы по вайбу</p>${segs}
      ${t === 'for' ? partnerPin() : ''}<p class="bs mt16" style="color:var(--text-2)">${head}</p>
      ${t === 'for' ? `<div class="chips scrollx mt12" aria-label="Твои направления">${dirRank().slice(0, 3).map((d, i) => `<button class="chip ${uniDir() === d.id ? 'on' : ''}" data-a="unidir" data-v="${d.id}">${ic(d.id)} ${esc(d.name)}${i === 0 ? ' · главное' : ''}</button>`).join('')}</div>` : ''}
      ${t === 'all' ? `<label class="search mt12">${ic('search')}<span class="sr">Поиск вуза</span><input id="uq" type="search" placeholder="Название, город или программа" value="${esc(S.uniQ || '')}" autocomplete="off"></label>` : ''}
      <div class="chips scrollx mt12"><button class="chip ${!S.uniCity ? 'on' : ''}" data-a="unicity" data-v="">Все города</button>${cities.map((c) => `<button class="chip ${S.uniCity === c ? 'on' : ''}" data-a="unicity" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      ${t === 'for' ? `<button class="umhero mt16" data-a="umatch"><span class="umst">${ic('heart')}</span><span class="grow"><span class="lbl" style="display:block">Вуз-матч</span><span class="cap" style="display:block;margin-top:2px;color:inherit;opacity:.7">${umDeck().length ? `Листай ${umDeck().length} ${plural(umDeck().length, 'вуз', 'вуза', 'вузов')}: зайдёт или мимо` : `Мэтчей: ${S.umatch.likes.length} — посмотреть`}</span></span>${ic('chev')}</button>` : ''}
      ${t === 'fav' && S.favs.length >= 2 ? `<button class="mainbtn mt16" data-a="compare">${ic('scale2')} Сравнить вузы бок о бок${S.pro ? '' : ' · Pro'}</button>` : ''}
      <div class="stack mt16" style="gap:12px" id="unilist">${uniListHTML()}</div>
      <p class="note mt16">«По вайбу»: сначала отбираем вузы со специальностями под направление, потом ставим по мэтчу вайба. Вуз-партнёр закреплён сверху и помечен огоньком — это платное место. На порядок остальных он не влияет.</p></div>`
  };
};
TABS.path = () => {
  const a = myArch(), g = S.roadGrade || S.profile.grade || '10', l = accLevel();
  const xpIn = S.xp % 100;
  const passport = Object.keys(S.road).map((id) => { const t = roadTask(id); return t ? { t: clean(t.title), id, pr: S.proof[id] } : null; }).filter(Boolean)
    .concat(Object.keys(S.probes).map((id) => ({ t: 'Проба: ' + ((byId(PROBES, id) || {}).title || id) })))
    .concat(questList().filter(questDone).map((q) => ({ t: 'Квест: ' + q.title })));
  const tests = [
    ['Вайб-тест', VQ.length + ' ситуаций', vibeDone({ a: vibeA() }), 'redo-vibe'],
    ['Карточки интересов', CARDS.length + ' занятий', interestsDone(), 'redo-cards'],
    ['О тебе', 'класс, город, предметы', S.profile.subjects.length > 0, 'about']
  ];
  return {
    html: `<div class="pad {E}">
      <div class="row"><span class="ava l bobbing">${myAva('lime')}</span><div class="grow"><p class="cap">Мой путь</p><p class="h2 mt4">${esc(a.name)}</p><p class="cap mt4">${esc(S.profile.grade || '—')} класс${S.profile.city ? ' · ' + esc(S.profile.city) : ''}</p><button class="textbtn sm mt4" data-a="share">Поделиться вайбом</button></div></div>
      <div class="card mt16"><div class="row"><span class="lbl grow">Уровень ${level()} · ${levelName()}</span><span class="cap"><span data-cnt="xp" data-to="${xpIn}">${xpIn}</span> / 100 опыта</span></div><div class="bar mt8"><i style="width:${xpIn}%"></i></div>
        <div class="row mt12" style="gap:8px;flex-wrap:wrap">${coinPill('onbg')}<span class="streak onbg">${ic('flame')} ${streak()} ${plural(streak(), 'день', 'дня', 'дней')}</span><span class="streak onbg">${ic('bulb')} ${litDirs().size} / 8</span></div>
        <p class="cap mt12">Опыт — только за реальные дела: пробы, квесты, шаги плана. От уровня растёт Ава: ур. 2 — узор, ур. 3 — звезда, ур. 4 — рамка. Вайбы открывают вторую смену за день.</p></div>
      <p class="sec"><span class="h3">Значки</span><span class="cap">${Object.keys(S.badges).length} / ${BADGES.length}</span></p>
      <div class="badges">${BADGES.map((b) => `<div class="bdg ${S.badges[b[0]] ? 'on' : ''}"><i>${S.badges[b[0]] ? ic('trophy') : ic('lock')}</i><b>${b[1]}</b><span>${b[2]}</span></div>`).join('')}</div>
      <p class="sec"><span class="h3">Дорожная карта</span></p>
      <div class="seg">${['9', '10', '11'].map((k) => `<button class="${g === k ? 'on' : ''}" data-a="roadg" data-v="${k}">${k} класс</button>`).join('')}</div>
      <div class="mt16">${roadList(roadItems(g))}</div>
      ${S.custom.length ? `<p class="sec"><span class="h3">Мои события</span></p>${roadList(S.custom)}` : ''}
      <p class="sec"><span class="h3">Карьерный паспорт</span><span class="cap">${passport.length}</span></p>
      ${passport.length ? `<div class="stack">${passport.map((x) => `<${x.pr ? `button data-a="road" data-v="${x.id}"` : 'div'} class="list-item" style="text-align:left">${x.pr && x.pr.img ? `<img class="pfthumb" src="${x.pr.img}" alt="">` : `<span class="num">${ic('check', 2.5)}</span>`}<span class="grow"><span class="bs" style="display:block">${esc(x.t)}</span>${x.pr ? `<span class="cap pfline">«${esc(x.pr.learn)}»</span>` : ''}</span>${x.pr ? `<span class="chev">${ic('chev')}</span>` : ''}</${x.pr ? 'button' : 'div'}>`).join('')}</div>` : `<div class="card"><p class="bs">Тут соберётся всё, что ты реально сделал: пробы, квесты, курсы, олимпиады. В 11 классе пригодится для мотивационных писем.</p></div>`}
      <p class="sec"><span class="h3">Тесты</span><span class="row" style="gap:8px"><span class="cap">точность: ${ACC[l].name}</span>${accBars(l)}</span></p>
      <div class="stack">${tests.map(([n, d, done, act]) => `<button class="list-item" data-a="${act}"><span class="num">${done ? ic('check', 2.5) : ic('play')}</span><span class="grow"><span class="lbl" style="display:block">${n}</span><span class="cap" style="display:block;margin-top:2px">${done ? 'Пройден · можно заново' : d}</span></span><span class="chev">${ic('chev')}</span></button>`).join('')}</div>
      <p class="sec"><span class="h3">Отчёт и магазин</span></p>
      <button class="list-item" data-a="report"><span class="num">${ic('doc')}</span><span class="grow"><span class="lbl" style="display:block">Профессиональный отчёт</span><span class="cap" style="display:block;margin-top:2px">${hasReport() ? 'Открыт · кто ты, 10 профессий, вузы и план' : 'Кто ты, 10 профессий, вузы и план · 500 Stars'}</span></span><span class="chev">${ic('chev')}</span></button>
      <button class="list-item mt8" data-a="shop"><span class="num">${ic('gift')}</span><span class="grow"><span class="lbl" style="display:block">Магазин</span><span class="cap" style="display:block;margin-top:2px">На что потратить вайбы · у тебя ${S.coins}</span></span><span class="chev">${ic('chev')}</span></button>
      <button class="list-item mt8" data-a="gift"><span class="num">${ic('gift')}</span><span class="grow"><span class="lbl" style="display:block">Ввести подарочный код</span><span class="cap" style="display:block;margin-top:2px">Если доступ купил родитель</span></span><span class="chev">${ic('chev')}</span></button>
      <p class="sec"><span class="h3">Настройки</span></p>
      <div class="stack">${li('bulb', 'Обучение', 'Что где находится · меньше минуты', 'guide')}${li('cal', 'Итоги недели', 'Твои дела за 7 дней и куда сдвинулся профиль', 'week')}<button class="list-item" data-a="botlater"><span class="num">${ic('bell')}</span><span class="grow lbl">Уведомления в боте: ${S.notify === false ? 'выкл' : 'вкл'}</span><span class="chev">${ic('chev')}</span></button>
      <div class="list-item"><span class="num">${ic('globe')}</span><span class="grow lbl">Язык: русский</span></div></div>
      <p class="note mt24">VibeU даёт ориентиры, а не вердикты. Шанс на грант — оценка, а не гарантия. Твои контакты не продаём и не передаём вузам и партнёрам.</p>
    </div>`
  };
};

/* ---------- Поступление ---------- */
const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00A0');
const hasReport = () => !!(S.report || (S.pro && S.proPlan === 'pass'));
const moveId = () => (LIV_CITIES().length ? (cityOf(byId(UNIS, myUnis()[0])) || LIV_CITIES()[0]).id : '');
const li = (icon, t, d, a, v, tag) => `<button class="list-item" data-a="${a}" data-v="${v || ''}"><span class="num">${ic(icon)}</span><span class="grow"><span class="lbl" style="display:block">${t}</span><span class="cap" style="display:block;margin-top:2px">${d}</span>${tag ? `<span style="display:block;margin-top:6px">${tag}</span>` : ''}</span><span class="chev">${ic('chev')}</span></button>`;
/* плитка с живой картинкой */
const tl = (pic, cls, t, sub, a, v, extra, o) => `<button class="tl ${cls}" data-a="${a}" data-v="${v || ''}">${VS() ? scn(VS().tile(pic, o)) : ''}<span class="tl-t"><b>${t}</b><span>${sub}</span>${extra || ''}</span></button>`;
/* «Математика + Информатика» → М и И; творческий экзамен — рисунок */
const pairAB = (p0) => { const x = String(pairName(p0)).split('+').map((q) => q.trim()); return x.length === 2 ? { a: x[0][0].toUpperCase(), b: x[1][0].toUpperCase() } : {}; };
TABS.adm = () => {
  const g = String(S.profile.grade || '10'), d = entDay(), run = S.ent.run && S.ent.run.d === today() ? S.ent.run : null, pair = GR && grPairs().length ? myPair() : null;
  const pent = questList().find((q) => q.id === 'p-ent'), rules = rulesSorted();
  const ev = NEWS.filter((n) => n.eventDate && n.eventDate >= today()).sort((a, b) => a.eventDate.localeCompare(b.eventDate)).slice(0, 4);
  const steps = roadItems(g).filter((t) => !S.road[t.id]).slice(0, 3);
  return {
    html: `<div class="pad {E}"><p class="h1">Поступление</p><p class="bs mt8" style="color:var(--text-2)">Тренажёр ЕНТ, шанс на грант, пара предметов и переезд — всё, что нужно до зачисления.</p>
      ${ENT.length ? `<div class="hero nstep mt16"><span class="nstar">${starSvg(2.4)}</span><p class="cap">Тренажёр ЕНТ · 7 минут</p><p class="h2 mt4">${d.done ? `Сегодня: ${d.score} из ${d.total}` : run ? `Вопрос ${run.a.length + 1} из ${run.ids.length}` : 'Разминка дня: 15 вопросов'}</p>
        <p class="bs mt8">${d.done ? (S.pro || d.extra >= d.done ? 'Можно ещё одну: вопросы будут другие.' : 'Завтра будут новые вопросы.') : 'Математическая грамотность, чтение и история Казахстана — три обязательных предмета.'}</p>
        <button class="mainbtn dark mt16" data-a="trainer">${d.done ? 'Разбор и вторая разминка' : run ? 'Продолжить' : 'Начать разминку'} ${ic('chev')}</button>
        ${d.done ? '' : `<p class="cap mt8 nrew">+${deedCoins('ent')} вайбов · +1 попытка в забеге</p>`}</div>${entWeek()}` : ''}
      <p class="sec"><span class="h3">Грант-радар</span>${S.profile.ent ? '<button class="textbtn sm" data-a="radar">Открыть</button>' : ''}</p>
      ${S.profile.ent && GR ? radarHero() : scoreBox(false)}
      <div class="bento mt12">
        ${S.profile.ent ? '' : tl('radar', 'w', 'Как работает грант-радар', 'Введи балл — увидишь, куда его хватает', 'radar')}
        ${pair ? tl('pair', 'w', 'Пара предметов', `${S.profile.pair ? 'Твоя' : 'Под твоё направление'}: ${esc(pairName(pair))}`, 'radar', '', '', pairAB(pair)) : ''}
        ${tl('move', '', 'Переезд', 'Сколько стоит жить и какие общаги', 'city', moveId())}
        ${tl('compare', '', 'Сравнить вузы', S.favs.length >= 2 ? 'Твой шортлист бок о бок' : 'Добавь два вуза в шортлист', S.favs.length >= 2 ? 'compare' : 'unitabfav')}
        ${pent ? tl('mini', 'w', esc(pent.title), esc(pent.time || ''), 'quest', 'p-ent', partnerTag(true)) : ''}
      </div>
      ${steps.length ? `<p class="sec"><span class="h3">Твои шаги · ${esc(g)} класс</span><button class="textbtn sm" data-a="tab" data-v="path">Весь план</button></p>${roadList(steps)}` : ''}
      ${rules.length ? `<p class="sec"><span class="h3">Как дают гранты</span><span class="cap">листай →</span></p><div class="fcards scrollx">${rules.slice(0, 5).map(ruleCard).join('')}</div>` : ''}
      ${ev.length ? `<p class="sec"><span class="h3">Ближайшее в вузах</span><button class="textbtn sm" data-a="newsall">Все</button></p><div class="stack">${ev.map(newsItem).join('')}</div>` : ''}
      <p class="note mt16">Шанс на грант — оценка по прошлым годам, а не гарантия.</p></div>`
  };
};

/* ---------- Тренажёр ЕНТ: 15 вопросов в день, свои вопросы (data/ent_mr.json, data/ent_h.json) ---------- */
const ENT = arr(D.ent);
const ENT_S = { math: 'Математическая грамотность', read: 'Грамотность чтения', hist: 'История Казахстана' };
const entQ = (id) => ENT.find((q) => q.id === id);
function entDay(make) { const k = today(), e = S.ent.days[k]; if (e || !make) return e || {}; return (S.ent.days[k] = { done: 0 }); }
const entCan = () => { const d = entDay(); return S.pro || (d.done || 0) < 1 + (d.extra || 0); };
/* сначала вопросы, которых ещё не было; чтение — целым текстом с четырьмя вопросами */
function entPick() {
  const seen = S.ent.seen, sh = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const by = (k) => sh(ENT.filter((q) => q.s === k)).sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0));
  const texts = {}; ENT.filter((q) => q.s === 'read').forEach((q) => { (texts[q.text] = texts[q.text] || []).push(q); });
  const read = sh(Object.values(texts)).sort((a, b) => (seen[a[0].id] || 0) - (seen[b[0].id] || 0))[0] || [];
  return by('math').slice(0, 5).concat(read.slice(0, 4), by('hist').slice(0, 6)).map((q) => q.id);
}
function entStart() {
  if (!entCan()) { render(); return; }
  S.ent.run = { d: today(), ids: entPick(), a: [], cur: null }; haptic('tap'); save(); render(); track('ent_start', {});
}
function entAnswer(k) {
  const r = S.ent.run; if (!r || r.cur != null) return; r.cur = k; const q = entQ(r.ids[r.a.length]); haptic(k === q.c ? 'ok' : 'sel'); save(); render();
}
function entNext() {
  const r = S.ent.run; if (!r || r.cur == null) return; const q = entQ(r.ids[r.a.length]); S.ent.seen[q.id] = (S.ent.seen[q.id] || 0) + 1; r.a.push(r.cur); r.cur = null;
  if (r.a.length < r.ids.length) { save(); render(); return; }
  const ok = r.ids.filter((id, i) => entQ(id).c === r.a[i]).length, d = entDay(1), first = !d.done;
  d.done = (d.done || 0) + 1; d.score = ok; d.total = r.ids.length; d.last = { ids: r.ids, a: r.a }; d.open = 0; S.ent.run = null; save(); render();
  track('ent_done', { score: ok }); if (first) { reward(0, deedCoins('ent', 1), 'разминка'); checkDailyBonus(); } if (ok >= 12) setTimeout(confetti, 150);
}
function entWeek() {
  const l = []; for (let i = 6; i >= 0; i--) { const dt = new Date(); dt.setDate(dt.getDate() - i); const e = S.ent.days[localDay(dt)]; l.push([['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][dt.getDay()], e && e.done ? e.score : null, e && e.total, i === 0]); }
  return `<div class="card entw mt12">${l.map(([n, v, t, now]) => `<span class="${now ? 'now' : ''}"><i>${v == null ? '' : `<b style="height:${Math.max(12, Math.round(v / (t || 15) * 100))}%"></b>`}</i><em>${v == null ? '·' : v}</em><small>${n}</small></span>`).join('')}</div>`;
}
SCREENS.ent = {
  render() {
    const r = S.ent.run && S.ent.run.d === today() ? S.ent.run : null, d = entDay();
    if (!ENT.length) return { back: true, html: '<div class="pad {E}"><p class="h1">Тренажёр ЕНТ</p><div class="card mt16"><p class="bs">Вопросы не загрузились. Закрой приложение и открой ещё раз.</p></div></div>' };
    if (r) {
      const i = r.a.length, q = entQ(r.ids[i]), ans = r.cur != null, ok = ans && r.cur === q.c, par = PARTNER_DEMO && i === 4;
      return { back: true, key: 'ent-' + i, html: `<div class="qwrap {E}">${prog(i + 1, r.ids.length)}<div class="row mt16" style="gap:8px;flex-wrap:wrap"><span class="cap">${ENT_S[q.s]} · ${esc(q.topic)}</span>${par ? partnerTag(true) : ''}</div>
        ${par ? '<p class="cap mt4">Так выглядит вопрос от центра подготовки</p>' : ''}
        ${q.text ? `<div class="card mt12 enttext"><p class="bs">${esc(q.text)}</p></div>` : ''}<p class="qtitle sm">${esc(q.t)}</p>
        <div class="stack">${q.o.map((o, k) => `<button class="opt entopt ${ans ? (k === q.c ? 'right' : k === r.cur ? 'wrong' : 'dim') : ''}" data-a="entans" data-v="${k}" ${ans ? 'disabled' : ''}><span class="ck">${ans && k === r.cur && !ok ? ic('close', 3) : ic('check', 3)}</span>${esc(o)}</button>`).join('')}</div>
        ${ans ? `<p class="lbl mt16">${ok ? 'Верно' : 'Мимо. Разбор — в конце разминки'}</p>` : ''}</div>`,
        main: ans ? { text: i + 1 < r.ids.length ? 'Дальше' : 'Итог', a: 'entnext' } : null };
    }
    if (d.done && d.last) return entResult(d);
    return { back: true, key: 'ent-0', html: `<div class="pad {E}"><p class="cap">Тренажёр ЕНТ</p><p class="h1 mt4">Разминка дня</p><p class="body mt8">15 вопросов за 7 минут. Можно прерваться и продолжить позже.</p>
        <div class="stack mt16">${[['math', 5], ['read', 4], ['hist', 6]].map(([k, n]) => `<div class="list-item"><span class="num">${n}</span><span class="grow"><span class="lbl" style="display:block">${ENT_S[k]}</span><span class="cap" style="display:block;margin-top:2px">${{ math: 'Проценты, таблицы, логика — без формул', read: 'Один текст и четыре вопроса', hist: 'От древности до независимости' }[k]}</span></span></div>`).join('')}</div>
        ${entWeek()}<p class="note mt16">Вопросы свои, по темам обязательных предметов ЕНТ. Это тренировка, а не пробный экзамен: балл ЕНТ по ней не считаем.</p></div>`, main: { text: 'Начать разминку', a: 'entstart' } };
  }
};
function entResult(d) {
  const L = d.last.ids.map((id, i) => ({ q: entQ(id), a: d.last.a[i] })).filter((x) => x.q), bad = L.filter((x) => x.a !== x.q.c), all = S.pro || d.open, show = all ? bad : bad.slice(0, 3), rest = bad.length - show.length;
  const sub = Object.keys(ENT_S).map((k) => { const l = L.filter((x) => x.q.s === k); return [k, l.filter((x) => x.a === x.q.c).length, l.length]; }).filter((x) => x[2]), weak = sub.slice().sort((a, b) => a[1] / a[2] - b[1] / b[2])[0];
  const can = entCan(), ok = S.coins >= EXTRA_COST;
  return { back: true, key: 'ent-res-' + d.done, html: `<div class="pad {E}"><p class="cap">Разминка ЕНТ · ${fmtDate(today())}</p><p class="h1 mt4">${d.score} из ${d.total}</p>
      <div class="card stack mt16" style="gap:12px">${sub.map(([k, v, t]) => `<div><div class="row"><span class="bs grow">${ENT_S[k]}</span><b class="cap">${v} из ${t}</b></div><div class="bar mt4"><i style="width:${v / t * 100}%"></i></div></div>`).join('')}</div>
      ${bad.length ? `<p class="bs mt12">Больше всего ошибок: <b>${ENT_S[weak[0]].toLowerCase()}</b>.</p><p class="sec"><span class="h3">Разбор ошибок</span><span class="cap">${show.length} из ${bad.length}</span></p>` : '<div class="hero mt16"><p class="h3">Без ошибок</p><p class="bs mt4">Все ответы верные.</p></div>'}
      <div class="stack" style="gap:10px">${show.map((x) => `<div class="card"><p class="cap">${ENT_S[x.q.s]} · ${esc(x.q.topic)}</p><p class="lbl mt4">${esc(x.q.t)}</p><p class="bs mt8">Твой ответ: ${esc(x.q.o[x.a])}</p><p class="bs mt4"><b>Верно: ${esc(x.q.o[x.q.c])}</b></p><p class="bs mt8" style="color:var(--text-2)">${esc(x.q.e)}</p></div>`).join('')}
      ${rest > 0 ? `<div class="card"><p class="lbl">Ещё ${rest} ${plural(rest, 'разбор', 'разбора', 'разборов')}</p><p class="bs mt4">Завтра будут новые вопросы и новые три разбора.</p><button class="mainbtn mt12" data-a="entopen" ${ok ? '' : 'disabled'}>${ok ? `Открыть за ${EXTRA_COST} вайбов` : `Не хватает ${EXTRA_COST - S.coins} вайбов`}</button><button class="subbtn" data-a="paywall">Все разборы — в Pro</button></div>` : ''}</div>
      ${can ? '' : `<div class="card mt12"><p class="lbl">Вторая разминка сегодня</p><p class="bs mt4">Другие 15 вопросов. Завтра — снова бесплатно.</p><button class="mainbtn mt12" data-a="entmore" ${ok ? '' : 'disabled'}>${ok ? `Открыть за ${EXTRA_COST} вайбов` : `Не хватает ${EXTRA_COST - S.coins} вайбов`}</button><button class="subbtn" data-a="paywall">Без лимита — в Pro</button></div>`}
      <button class="subbtn mt12" data-a="radar">Грант-радар: вбить балл настоящего пробника</button></div>`,
    main: can ? { text: 'Ещё 15 вопросов', a: 'entstart' } : { text: 'К поступлению', a: 'tab', v: 'adm' } };
}

/* ---------- Магазин: вайбы открывают добавку и призы партнёров, скинов нет ---------- */
const PRIZES = [
  { id: 'ent', name: 'Скидка 20% на курс подготовки к ЕНТ', price: 1500, by: 'Центр подготовки к ЕНТ' },
  { id: 'ielts', name: 'Пробный урок IELTS', price: 800, by: 'Школа английского' },
  { id: 'merch', name: 'Мерч и экскурсия по кампусу', price: 2000, by: 'Вуз-партнёр' },
  { id: 'tour', name: 'Экскурсия в офис IT-компании', price: 2000, by: 'IT-компания' }
];
/* что сейчас можно купить: '' — продаём, иначе причина, почему продавать нечего */
const entBad = (d) => d.last ? d.last.ids.filter((id, i) => { const q = entQ(id); return q && q.c !== d.last.a[i]; }).length : 0;
const noShift = () => !newShifts() ? 'все пройдены' : S.pro ? 'без лимита' : !freeProbeUsed() ? 'free' : '';
const noMore = () => S.pro ? 'без лимита' : entCan() || S.ent.run ? 'free' : '';
const noOpen = () => { const d = entDay(); return !d.done ? 'free' : !entBad(d) ? 'ошибок нет' : S.pro || d.open || entBad(d) <= 3 ? 'открыты' : ''; };
SCREENS.shop = {
  render() {
    const free = (a, t) => `<button class="textbtn sm" data-a="${a}">${t}</button>`;
    const buy = (a, price, off) => off ? `<span class="cap">${off}</span>` : `<button class="minibtn ${S.coins >= price ? 'go' : ''}" data-a="${a}">${coin(price)}</button>`;
    const row = (icon, t, sub, right) => `<div class="prize"><span class="pic">${ic(icon)}</span><span class="grow"><span class="lbl" style="display:block">${t}</span><span class="cap" style="display:block;margin-top:2px">${sub}</span></span>${right}</div>`;
    return { back: true, key: 'shop', html: `<div class="pad {E}"><p class="h1">Магазин</p><p class="bs mt8" style="color:var(--text-2)">Вайбы даём за дела: смены, разминки, шаги плана. Здесь их тратят.</p><div class="row mt12">${coinPill()}</div>
      <p class="sec"><span class="h3">Добавка на сегодня</span></p><div class="stack" style="gap:10px">
        ${row('play', 'Ещё одна смена', 'Проба профессии сверх дневной', noShift() === 'free' ? free('pod', S.extra[today()] ? 'К смене' : 'Есть бесплатная') : buy('shopshift', EXTRA_COST, noShift()))}
        ${row('bolt', 'Вторая разминка ЕНТ', 'Другие 15 вопросов', noMore() === 'free' ? free('trainer', entDay().extra ? 'К разминке' : 'Есть бесплатная') : buy('entmore', EXTRA_COST, noMore()))}
        ${row('bulb', 'Все разборы ошибок', 'За сегодняшнюю разминку', noOpen() === 'free' ? free('trainer', 'К разминке') : buy('entopen', EXTRA_COST, noOpen()))}</div>
      ${PARTNER_DEMO ? `<p class="sec"><span class="h3">Призы партнёров</span></p><div class="stack" style="gap:10px">${PRIZES.map((z) => { const got = S.prizes[z.id]; return `<div class="prize ${got ? 'got' : ''}"><span class="pic">${ic('gift')}</span><span class="grow"><span class="cap">${esc(z.by)}</span> ${partnerTag(true)}<span class="lbl" style="display:block;margin-top:4px">${esc(z.name)}</span>${got ? `<span class="cap" style="display:block;margin-top:4px">Код-пример: <b>${esc(got)}</b></span>` : ''}</span>${got ? `<span class="badge lime-b">${ic('check')}</span>` : `<button class="minibtn ${S.coins >= z.price ? 'go' : ''}" data-a="redeem" data-v="${z.id}">${coin(z.price)}</button>`}</div>`; }).join('')}</div>` : ''}
      <p class="sec"><span class="h3">За Stars</span></p><div class="stack" style="gap:10px">
        ${li('star', 'VibeU Pro', '450 Stars каждые 30 дней · без лимитов', 'paywall', 'sub')}
        ${li('flag', 'Пропуск «до ЕНТ»', '1 800 Stars · 6 месяцев по цене 4, отчёт внутри', 'paywall', 'pass')}
        ${li('doc', 'Профессиональный отчёт', hasReport() ? 'Открыт' : '500 Stars · один раз', 'report')}</div>
      <p class="note mt16">Попытки в забеге не продаём ни за вайбы, ни за Stars.${PARTNER_DEMO ? ' Призы с пометкой «пример» показывают, как это работает с партнёрами. Приз выдаём кодом — контакты партнёрам не передаём.' : ''}</p></div>` };
  }
};

/* ---------- Профессиональный отчёт (ответ основателя № 10) ---------- */
function topProfs(n) {
  const rank = dirRank().map((d) => d.id), out = [];
  for (let k = 0; out.length < n && k < 12; k++) rank.slice(0, 5).forEach((d, i) => { const l = PROFS.filter((p) => p.direction === d); if (l[k] && k < 4 - Math.min(i, 3) + 1) out.push(l[k]); });
  return out.slice(0, n).sort((a, b) => rank.indexOf(a.direction) - rank.indexOf(b.direction));
}
SCREENS.report = {
  render() {
    const a = myArch(), b = secondArch(), own = hasReport(), dirs = dirRank().slice(0, 3), g = String(S.profile.grade || '10'), l = accLevel(), ps = topProfs(10);
    const rs = riasec(), it = Object.keys(rs).map((k) => [byId(ITYPES, k), rs[k]]).filter((x) => x[0]).sort((x, y) => y[1] - x[1]);
    const ms = ranked().slice(0, 5), pair = GR && grPairs().length ? myPair() : null, steps = roadItems(g).filter((t) => !S.road[t.id]).slice(0, 5);
    const sec = (n, t, h) => `<p class="sec"><span class="h3">${n}. ${t}</span></p>${h}`;
    const body = sec(2, 'Интересы', `<div class="card stack" style="gap:10px">${interestsDone() ? it.map(([t, v]) => `<div class="cm"><span>${esc(t.name)}</span><span class="cbar"><i class="me" style="width:${Math.round(v * 100)}%"></i></span><b class="cap">${Math.round(v * 100)}%</b></div>`).join('') : '<p class="bs">Пройди карточки интересов в «Моём пути» — здесь появится график.</p>'}</div>`)
      + sec(3, 'Направления', `<div class="stack">${dirs.map((d, i) => `<div class="card"><p class="cap">${i + 1} место</p><p class="lbl mt4">${esc(d.name)}</p><p class="bs mt4">${esc(d.desc || '')}</p>${d.entSubjects ? `<p class="cap mt8">ЕНТ: ${esc(d.entSubjects)}</p>` : ''}</div>`).join('')}</div>`)
      + sec(4, `${ps.length} профессий под тебя`, `<div class="stack">${ps.map((p, i) => `<button class="list-item" data-a="prof" data-v="${p.id}"><span class="num">${i + 1}</span><span class="grow"><span class="lbl" style="display:block">${esc(p.name)}</span><span class="cap" style="display:block;margin-top:2px">${esc((byId(DIRS, p.direction) || {}).name || '')} · прокачать: ${esc(arr(p.skills).slice(0, 2).map(low1).join(', '))}</span></span><span class="chev">${ic('chev')}</span></button>`).join('')}</div>`)
      + sec(5, 'Вузы по вайбу', `<div class="stack">${ms.map((m) => `<button class="list-item" data-a="uni" data-v="${m.u.id}">${uniLogo(m.u)}<span class="grow"><span class="lbl" style="display:block">${esc(m.u.short || m.u.name)}</span><span class="cap" style="display:block;margin-top:2px">${esc(m.u.city)} · ${vibeWord(m)}</span><span class="bs" style="display:block;margin-top:4px">${matchWhy(m, true)}</span></span></button>`).join('')}</div>`)
      + sec(6, 'ЕНТ и грант', `<div class="card">${pair ? `<p class="lbl">Пара предметов: ${esc(pairName(pair))}</p>` : ''}<p class="bs mt4">${S.profile.ent ? `Балл пробника ${esc(S.profile.ent)}. По твоим вузам — ${esc(radarSummary())}.` : 'Балла пробника ещё нет. Введи его в грант-радаре — здесь появится оценка по вузам.'}</p><button class="subbtn mt12" data-a="radar">Открыть грант-радар</button></div>`)
      + sec(7, `План: ${esc(g)} класс`, `<div class="stack">${steps.map((t, i) => `<div class="list-item"><span class="num">${i + 1}</span><span class="grow"><span class="lbl" style="display:block">${esc(clean(t.title))}</span><span class="cap" style="display:block;margin-top:2px">${esc(clean(t.desc))}</span></span></div>`).join('') || '<div class="card"><p class="bs">Все шаги этого класса сделаны.</p></div>'}</div>`);
    return { back: true, key: 'report', html: `<div class="pad {E}"><p class="cap">${fmtDate(today())} · ${esc(g)} класс · точность: ${ACC[l].name}</p><p class="h1 mt4">Профессиональный отчёт</p>
      <p class="bs mt8" style="color:var(--text-2)">Собран по твоим ответам, сменам и шагам. Обновляется сам. Можно показать родителям или классному руководителю.</p>
      ${sec(1, 'Кто ты', `<div class="hero row"><span class="ava l">${myAva('lime')}</span><div class="grow"><p class="h2">${esc(a.name)}</p>${b ? `<p class="cap mt4">Второй вайб — ${esc(b.name)}</p>` : ''}</div></div><div class="card mt8"><p class="bs">${esc(a.description || a.tagline || '')}</p><p class="lbl mt12">Сильные стороны</p><div class="chips mt8">${arr(a.strengths).map((x) => `<span class="chip" style="display:inline-flex;align-items:center">${esc(x)}</span>`).join('')}</div></div>`)}
      ${own ? body : `<div class="lockwrap repcut mt16"><div class="blur" aria-hidden="true" inert>${body}</div></div><div class="card mt12"><p class="lbl">Дальше в отчёте</p><p class="bs mt4">Интересы, 3 направления, ${ps.length} профессий, вузы по вайбу, ЕНТ и план на класс.</p></div>`}
      <p class="note mt16">Это ориентир, а не диагноз и не вердикт: отчёт помогает выбрать, что проверить дальше. Психологическую консультацию он не заменяет.</p></div>`,
      main: own ? null : { text: 'Открыть отчёт — 500 Stars', a: 'paywall', v: 'report' } };
  }
};

/* Коллекция */
SCREENS.coll = {
  render() {
    return {
      back: true,
      html: `<div class="pad {E}"><p class="h1">Коллекция профессий</p><p class="bs mt8" style="color:var(--text-2)">${collCount()} из ${PROFS.length} открыто. Открой карточку — профессия изучена. Пройди пробу — получишь лаймовую карту.</p>
        <div class="bar mt12"><i style="width:${collCount() / (PROFS.length || 1) * 100}%"></i></div>
        <div class="collgrid mt16">${collSorted().map(collCard).join('')}</div></div>`
    };
  }
};

/* Квесты */
SCREENS.quests = {
  render() {
    const all = questList(); const f = S.questF;
    const list = all.filter((q) => f === 'all' || q.kind === f);
    const open = list.filter((q) => !questDone(q)), done = list.filter(questDone);
    return {
      back: true,
      html: `<div class="pad {E}"><p class="h1">Квесты</p><p class="bs mt8" style="color:var(--text-2)">Реальные дела, которые приближают к выбору: сходить в вуз, спросить студента, решить задание партнёра. За них — опыт и вайбы.</p>
        <div class="seg mt16">${[['all', 'Все'], ['vibeu', 'VibeU'], ['partner', 'Партнёры']].map(([k, n]) => `<button class="${f === k ? 'on' : ''}" data-a="questf" data-v="${k}">${n}</button>`).join('')}</div>
        <div class="stack mt16" style="gap:10px">${open.map(questCard).join('') || '<p class="empty">Все квесты выполнены.</p>'}</div>
        ${done.length ? `<p class="sec"><span class="h3">Выполнено</span></p><div class="stack" style="gap:10px">${done.map(questCard).join('')}</div>` : ''}
        <p class="note mt16">Квесты партнёров помечены «Партнёр». В прототипе это примеры — без настоящих брендов. Контакты партнёрам не передаём: приз выдаём кодом.</p></div>`
    };
  }
};
SCREENS.quest = {
  back() { const r = S.qrun; if (r && r.id === S.route.p.id && r.step === 'check' && !r.result && !r.ans.length) { r.step = 'info'; save(); render(); return true; } },
  render(p) {
    const q = questList().find((x) => x.id === p.id); if (!q) return { back: true, html: '<p class="empty">Квест закончился</p>' };
    const st = qstate(q);
    if (!S.qrun || S.qrun.id !== q.id) S.qrun = { id: q.id, step: 'info', ans: [], result: null };
    const r = S.qrun;
    const head = `<div class="row" style="gap:8px">${q.kind === 'partner' ? `<span class="cap">${esc(q.partner)}</span>${partnerTag(true)}` : '<span class="cap">Квест VibeU</span>'}</div>`;
    const rewards = `<div class="qr mt12">${q.xp ? `<span class="mt">+${q.xp} опыта</span>` : ''}<span class="mt">${coin('+' + q.coins)}</span>${q.prize ? `<span class="mt ok">${ic('gift')} ${esc(q.prize)}</span>` : ''}</div>`;
    if (st.done) {
      return { back: true, surface: 'lime', key: 'qdone-' + q.id,
        html: `<div class="result {E}"><p class="cap" style="color:#111">Квест выполнен</p><p class="display mt4">${esc(q.title)}</p>${rewards}
          ${st.code ? `<div class="card mt24"><p class="cap" style="color:#111">Твой код на приз</p><p class="h1 mt4" style="letter-spacing:.04em">${esc(st.code)}</p><p class="bs mt8">Покажи его партнёру. Контакты мы не передаём — приз только по коду.</p></div>` : ''}
          <p class="note mt16">Запись — в карьерном паспорте во вкладке «Мой путь».</p></div>`,
        main: { text: 'К квестам', a: 'quests' } };
    }
    if (r.step === 'info') {
      const auto = q.check.type === 'auto';
      let main;
      if (auto) main = q.check.fn() ? { text: 'Забрать награду', a: 'qclaim', v: q.id } : { text: q.check.go[0], a: q.check.go[1], v: q.check.go[2] };
      else main = { text: st.started ? (q.check.type === 'quiz' ? 'Сдать квест: мини-тест' : 'Сдать квест') : 'Беру квест', a: st.started ? 'qcheck' : 'qstart', v: q.id };
      return { back: true, key: 'q-' + q.id,
        html: `<div class="pad {E}">${head}<p class="h1 mt12">${esc(q.title)}</p><p class="body mt8">${esc(q.desc)}</p>${rewards}
          ${arr(q.steps).length ? `<p class="sec"><span class="h3">${q.id === 'student' ? 'Вопросы студенту' : 'Что сделать'}</span></p><div class="stack">${q.steps.map((s, i) => `<div class="list-item"><span class="num">${i + 1}</span><span class="bs grow">${esc(s)}</span></div>`).join('')}</div>` : ''}
          ${auto ? `<div class="card mt16"><div class="row"><span class="lbl grow">Прогресс</span><span class="cap">${esc(q.check.prog())}</span></div></div>` : ''}
          ${q.check.type === 'quiz' && !st.started ? '<p class="bs mt16" style="color:var(--text-2)">В конце — мини-тест. Сдашь — награда твоя.</p>' : ''}
          <p class="cap mt16">Срок: ${esc(q.time || 'без срока')}</p></div>`,
        main };
    }
    if (q.check.type === 'quiz') {
      if (!r.qs) { r.qs = q.check.qs(); save(); }
      const qs = r.qs;
      if (r.result) {
        const ok = r.result.score >= q.check.pass;
        return { back: true, key: 'qres-' + q.id + r.result.score,
          html: `<div class="pad {E}">${head}<p class="h1 mt12">${ok ? 'Засчитано!' : 'Почти!'}</p><p class="body mt8">${r.result.score} из ${qs.length} верно. ${ok ? '' : `Нужно хотя бы ${q.check.pass}. Загляни в карточку вуза и попробуй ещё раз.`}</p>
            <div class="stack mt16">${qs.map((x, i) => `<div class="card"><p class="lbl">${esc(x.q)}</p><p class="bs mt4">${r.ans[i] === x.c ? 'Верно' : 'Правильно'}: ${esc(x.o[x.c])}</p></div>`).join('')}</div></div>`,
          main: ok ? { text: 'Забрать награду', a: 'qclaim', v: q.id } : { text: 'Ещё раз', a: 'qretry', v: q.id } };
      }
      const i = r.ans.length, x = qs[i];
      return { back: true, key: 'qq-' + q.id + i,
        html: `<div class="qwrap {E}">${prog(i + 1, qs.length)}<p class="cap mt16">${esc(q.title)}</p><p class="qtitle" style="margin-top:8px">${esc(x.q)}</p>
          <div class="stack">${x.o.map((o, k) => `<button class="opt" data-a="qans" data-v="${k}"><span class="ck">${ic('check', 3)}</span>${esc(o)}</button>`).join('')}</div></div>` };
    }
    return { back: true, key: 'qt-' + q.id,
      html: `<div class="pad {E}">${head}<p class="h1 mt12">Сдать квест</p><p class="body mt8">${esc(q.title)}</p>
        <div class="stack mt16">${q.check.ph.map((ph, i) => `<label class="fld"><span class="cap">${esc(arr(q.steps)[i] || ph)}</span><textarea id="qt${i}" rows="2" placeholder="${esc(ph)}"></textarea></label>`).join('')}</div><p class="bs mt8" id="qt-err" role="alert" style="font-weight:600"></p>
        <p class="note mt12">В прототипе ответы никуда не уходят. В боте их увидит только модератор квеста.</p></div>`,
      main: { text: 'Отправить', a: 'qtext', v: q.id } };
  }
};

/* Друзья */
const friendItem = (f) => { const b = byId(ARCH, f.arch) || {}; return `<button class="list-item" data-a="compat" data-v="${esc(f.id)}"><span class="ava">${avatar(f.arch, friendDirs(f)[0], 'lime', 2)}</span><span class="grow"><span class="lbl" style="display:block">${esc(friendName(f))}</span><span class="cap" style="display:block;margin-top:2px">${esc(b.name || '')}</span></span><span class="badge lime-b">Сравнить</span></button>`; };
SCREENS.friends = {
  render() {
    const a = myArch(); const max = Math.max(...Object.values(CLASSMIX)); const real = arr(S.friends).slice().reverse();
    return {
      back: true,
      html: `<div class="pad {E}"><p class="h1">Друзья и класс</p><p class="bs mt8" style="color:var(--text-2)">Кинь другу ссылку: он пройдёт вайб-тест за 3 минуты, и вы увидите свой вайб-дуэт.</p>
        <button class="mainbtn mt16" data-a="invite">${ic('send')} Сравнить вайб с другом</button>
        <p class="sec"><span class="h3">Друзья</span>${real.length ? `<span class="cap">${real.length}</span>` : '<span class="badge">пример</span>'}</p>
        <div class="stack">${(real.length ? real : FRIENDS).map(friendItem).join('')}</div>
        ${real.length ? '' : '<p class="cap mt8">Когда друг пройдёт тест по твоей ссылке, он появится здесь вместо примеров. Чтобы ты тоже увидел его в списке, пусть пришлёт свою ссылку в ответ.</p>'}
        <p class="sec"><span class="h3">Вайб твоего класса</span><span class="badge">пример</span></p>
        <div class="card stack" style="gap:10px">${ARCH.map((x) => { const c = CLASSMIX[x.id] || 0; return `<div class="cm"><span>${esc(x.name)}${x.id === a.id ? ' · ты' : ''}</span><span class="cbar"><i class="${x.id === a.id ? 'me' : ''}" style="width:${c / max * 100}%"></i></span><b class="cap">${c}</b></div>`; }).join('')}
          <p class="cap">Так будет выглядеть класс, когда пройдут хотя бы 5 человек. Имён не показываем — только вайбы.</p></div></div>`
    };
  }
};
SCREENS.compat = {
  render(p) {
    const f = friendBy(p.id) || FRIENDS[0]; const b = byId(ARCH, f.arch) || {}; const c = compat(f);
    const pr = PROBES.find((x) => { const pf = byId(PROFS, x.profession); return pf && dirRank().slice(0, 3).some((d) => d.id === pf.direction); }) || PROBES[0];
    return {
      surface: 'lime', back: true, key: 'compat-' + f.id,
      html: `<div class="result {E}"><p class="cap" style="color:#111">Ваш вайб-дуэт · по фану</p>
        <div class="pair mt16"><span class="ava l pop">${myAva('white')}</span><span class="plus">+</span><span class="ava l pop">${avatar(f.arch, friendDirs(f)[0], 'white', 2)}</span></div>
        <p class="cap mt16" style="color:#111">Ты и ${esc(friendName(f))} · ${esc(c.pair)}</p>
        <p class="display mt4">${esc(c.title)}</p><p class="body mt12">${esc(c.text)}</p>
        ${c.common.length ? `<p class="h3 mt24">Вам обоим может зайти</p><div class="strengths mt12">${c.common.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
        ${c.uni ? `<button class="card mt16 row" style="width:100%;text-align:left" data-a="uni" data-v="${c.uni.id}"><span class="grow"><span class="cap" style="display:block">Вуз, где учат вам обоим</span><span class="lbl" style="display:block;margin-top:4px">${esc(c.uni.name)}</span></span>${ic('chev')}</button>` : ''}
        ${pr ? `<div class="card mt12"><p class="lbl">Идея: пройдите вместе пробу «${esc(pr.title)}»</p><p class="bs mt4">Сравните решения — спорим, будут разные?</p></div>` : ''}
        <p class="note mt16">${f.sample ? 'Это пример друга. ' : ''}Дуэт — по фану: ориентир, а не приговор дружбе. Друг видит только твой вайб и направления, ответы теста — нет.</p></div>`,
      main: { text: f.sample ? 'Позвать настоящего друга' : 'Поделиться дуэтом', a: f.sample ? 'invite' : 'duoshare', v: f.id }, sub: { text: 'Назад к друзьям', a: 'friends' }
    };
  },
  after() {
    const f = friendBy(S.route.p.id); if (!S.compared) { S.compared = true; save(); }
    if (f && !f.sample && !S.paid['duo:' + f.id]) { track('duo_compare', { a: myArch().id, b: f.arch }); setTimeout(() => rewardOnce('duo:' + f.id, 10, 30, 'вайб-дуэт'), 400); }
  }
};

/* Итоги недели */
SCREENS.week = {
  render() {
    const since = localDay(Date.now() - 6 * 864e5); const inW = (d) => typeof d === 'string' && d >= since;
    const pr = Object.values(S.probes).filter(inW).length, st = Object.values(S.road).filter(inW).length, days = Object.keys(S.days).filter(inW).length;
    const qd = Object.values(S.quests).filter((q) => q && inW(q.done)).length;
    const top = dirRank()[0] || {};
    const stats = [[plural(pr, 'проба профессии', 'пробы профессий', 'проб профессий'), pr], [plural(st, 'шаг плана', 'шага плана', 'шагов плана'), st], [plural(qd, 'квест', 'квеста', 'квестов'), qd], [plural(days, 'день в VibeU', 'дня в VibeU', 'дней в VibeU'), days]];
    return {
      surface: 'lime', back: true, key: 'week',
      html: `<div class="result {E}"><p class="cap" style="color:#111">Итоги недели</p><p class="display mt4">Твоя неделя</p>
        <div class="stats mt16">${stats.map(([n, v]) => `<div class="card"><p class="display">${v}</p><p class="bs mt4">${n}</p></div>`).join('')}</div>
        <div class="card mt12"><p class="cap" style="color:#111">Сейчас ты</p><p class="h3 mt4">${esc(myArch().name)} · ур. ${level()}</p><p class="bs mt8">Топ-направление: <b>${esc(top.name || '')}</b>. Свет горит в ${litDirs().size} из 8 направлений. Коллекция: ${collCount()} из ${PROFS.length}.</p></div>
        <p class="note mt16">Итоги приходят в бот каждое воскресенье. Делись — пусть друзья тоже посчитают свою неделю.</p></div>`,
      main: { text: 'Поделиться итогами', a: 'copylink' }, sub: { text: 'Закрыть', a: 'back' }
    };
  }
};

/* Дайджест недели */
SCREENS.digest = {
  render() {
    const mine = myUnis(); const tops = dirRank().slice(0, 3).map((x) => x.id);
    const soon = NEWS.filter((n) => n.eventDate && n.eventDate >= today()).sort((a, b) => a.eventDate.localeCompare(b.eventDate));
    const mySoon = soon.filter((n) => mine.includes(n.uni)).slice(0, 4);
    const pu = partnerUni(), pn = pu ? NEWS.filter((n) => n.uni === pu.id).slice(0, 2) : [];
    const fresh = NEWS.filter((n) => mine.includes(n.uni) && !mySoon.includes(n) && !pn.includes(n)).slice(0, 3);
    const other = soon.filter((n) => !mine.includes(n.uni) && arr(n.directions).some((d) => tops.includes(d))).slice(0, 3);
    const sec = (t, l) => l.length ? `<p class="sec"><span class="h3">${t}</span></p><div class="stack">${l.map(newsItem).join('')}</div>` : '';
    return {
      back: true, key: 'digest',
      html: `<div class="pad {E}"><p class="cap">Дайджест недели · ${fmtDate(today())}</p><p class="h1 mt4">Что происходит в твоих вузах</p>
        <p class="bs mt8" style="color:var(--text-2)">${S.follow.length ? 'Слежу за' : 'Подобрал по профилю'}: ${mine.map((id) => esc((byId(UNIS, id) || {}).short || id)).join(', ')}.${S.follow.length ? '' : ' Жми «Следить» в карточке вуза — будет точнее.'}</p>
        ${sec('Новости партнёра', pn)}${sec('Ближайшее в твоих вузах', mySoon)}${sec('Новости твоих вузов', fresh)}${sec('Может зайти — по твоему направлению', other)}
        ${!mySoon.length && !fresh.length && !other.length ? '<div class="empty"><p class="lbl">На этой неделе тихо</p></div>' : ''}
        <p class="note mt16">Каждый пункт — со ссылкой на официальный источник.</p></div>`
    };
  }
};

/* Сравнение вузов */
SCREENS.compare = {
  render() {
    const us = S.favs.slice(0, 2).map((id) => byId(UNIS, id)).filter(Boolean);
    if (us.length < 2) return { back: true, html: '<p class="empty">Закинь в шортлист хотя бы 2 вуза — и сравним</p>' };
    const ms = us.map(uniMatch);
    /* строка: название сверху, два значения под ним; win — индекс победителя (лаймом) */
    const row = (n, f, win) => `<div class="c2"><p class="c2l">${n}</p><div class="c2v">${[0, 1].map((i) => `<span class="${win === i ? 'win' : ''}">${f(us[i], ms[i])}</span>`).join('')}</div></div>`;
    const better = (a, b, hi = true) => a == null || b == null || a === b ? -1 : (hi ? a > b : a < b) ? 0 : 1;
    const dormP = (u) => { const d = dormOf(u); return d && d.has && d.price ? (Number(d.price.min) || Number(d.price.max)) : null; };

    const ch = us.map((u, i) => chance(u, ms[i].dir)), rank = { 'реально': 3, 'на грани': 2, 'пока далеко': 1 };
    const grp = (t) => `<p class="c2g">${t}</p>`;
    return {
      back: true,
      html: `<div class="pad {E}"><p class="h1">Баттл вузов</p><p class="bs mt8" style="color:var(--text-2)">Лаймом — кто сильнее в строке. Решаешь всё равно ты.</p>
        <div class="c2head mt16">${us.map((x) => `<div class="ch">${uniLogo(x)}<b>${esc(x.short || x.name)}</b><span class="cap">${esc(x.city)} · ${esc(x.type || '')}</span></div>`).join('<span class="vs">vs</span>')}</div>
        <div class="card mt12">
          ${grp('Для тебя')}
          ${row('Мэтч с твоим вайбом', (u, m) => vibeWord(m), better(ms[0].vibe, ms[1].vibe))}
          ${row('Чем живёт вуз', (u) => sredaKeys(u).map((k) => esc(byId(ARCH, k).name)).join(', ') || 'собираем')}
          ${row('Шанс на грант', (u, m, i) => { const c = chance(u, m.dir); return c ? c.w : 'вбей балл'; }, better(ch[0] && rank[ch[0].w], ch[1] && rank[ch[1].w]))}
          ${row('Госгранты', (u) => u.grant ? 'есть' : u.grant === false ? 'нет' : 'уточняем')}
          ${grp('Деньги и быт')}
          ${row('Учёба в год', (u) => esc(u.price ? u.price.text : 'уточняем'))}
          ${row('Общага', (u) => esc(dormShort(dormOf(u))), better(dormP(us[0]), dormP(us[1]), false))}
          ${LIV ? row('Жизнь в месяц', (u) => esc(kbudget(cityOf(u)))) : ''}
</div>
        <p class="note mt12">Цифры — с годом и источником в карточке вуза. Шанс — оценка, а не гарантия. Мэтч — по фактам о среде вуза, дальше его уточнят студенты.</p></div>`
    };
  }
};

/* Грант-радар: Free — 3 вуза и «не хватает N баллов», Pro — все вузы с парой предметов, «что если», динамика пробников.
   Показываем только после балла пробника (решение основателя). Это оценка по прошлым годам, а не гарантия */
const radarScore = () => Math.min(140, (Number(S.profile.ent) || 0) + (S.pro ? (S.radarPlus || 0) : 0));
/* числа покороче: 114 000 → 114 тыс., 184 500 → 184,5 тыс. — читается с первого взгляда */
const kt = (n) => { n = Number(n) || 0; if (n < 1000) return String(n); const k = Math.round(n / 100) / 10; return String(k).replace('.', ',') + ' тыс.'; };
const krng = (a, b) => a && b && a !== b ? `${String(Math.round(a / 100) / 10).replace('.', ',')}–${kt(b)}` : kt(a || b);
const firstSent = (s) => { s = clean(s); const m = s.match(/^.{20,}?[.!?](\s|$)/); return m ? m[0].trim() : s; };
const srcA = (x) => x && x.source ? `<a href="${esc(x.source)}" target="_blank" rel="noopener">${x.year ? esc(x.year) + ' · ' : ''}${esc(host(x.source))}</a>` : '';
/* «текст покороче + подробнее»: короткое поле автора, а полный текст с источником — по тапу */
function moreText(short, full, src) {
  const s = clean(short), f = clean(full);
  if (!s || s === f) return `${f ? `<p class="bs">${esc(f)}</p>` : ''}${src ? `<p class="src mt8">${src}</p>` : ''}`;
  return `<p class="bs">${esc(s)}</p><details class="more mt4"><summary class="textbtn sm">Подробнее</summary><p class="cap mt4">${esc(f)}</p>${src ? `<p class="src mt4">${src}</p>` : ''}</details>`;
}

/* Радар: центр — ты, кольца — «реально», «на грани», «пока далеко». Луч крутится, точка вспыхивает, когда он проходит */
const RAD = { c: 150, r1: 44, r2: 92, r3: 136 };
function radarPos(d) {
  if (d >= 5) return RAD.r1 - Math.min(d - 5, 30) / 30 * 26 - 4;
  if (d >= -5) return RAD.r1 + 6 + (5 - d) / 10 * (RAD.r2 - RAD.r1 - 12);
  return RAD.r2 + 8 + Math.min(-d - 5, 40) / 40 * (RAD.r3 - RAD.r2 - 16);
}
function radarSVG(labeled, ghosts, score) {
  const n = labeled.length, T = 4.2, blips = [];
  const put = (r, i, k, lab) => {
    const d = score - r.last.general, rr = radarPos(d), z = zone(d).cls;
    const ang = lab ? -60 + i * (360 / Math.max(n, 1)) + (n === 1 ? 0 : 0) : (i * 137.5 + 23) % 360;
    const a = ang * Math.PI / 180, x = RAD.c + rr * Math.cos(a), y = RAD.c + rr * Math.sin(a);
    const delay = (((ang + 90) % 360 + 360) % 360) / 360 * T;
    if (!lab) return `<circle class="rb ghost" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" style="animation-delay:${delay.toFixed(2)}s"/>`;
    const right = Math.cos(a) >= -0.2, name = esc(r.u.short || r.u.name);
    return `<g class="rbl ${z}" data-a="uni" data-v="${r.u.id}" role="button" aria-label="${name}: ${zone(d).w}"><circle class="rping" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" style="animation-delay:${delay.toFixed(2)}s"/><circle class="rb" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" style="animation-delay:${delay.toFixed(2)}s"/>
      <text x="${(x + (right ? 11 : -11)).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${right ? 'start' : 'end'}">${name}</text></g>`;
  };
  labeled.forEach((r, i) => blips.push(put(r, i, n, true)));
  ghosts.forEach((r, i) => blips.unshift(put(r, i, ghosts.length, false)));
  const wedge = Array.from({ length: 14 }, (_, i) => { const a0 = (-90 - i * 4) * Math.PI / 180, a1 = (-90 - (i + 1) * 4) * Math.PI / 180, R = RAD.r3;
    return `<path d="M150 150 L${(150 + R * Math.cos(a0)).toFixed(1)} ${(150 + R * Math.sin(a0)).toFixed(1)} A${R} ${R} 0 0 0 ${(150 + R * Math.cos(a1)).toFixed(1)} ${(150 + R * Math.sin(a1)).toFixed(1)} Z" fill="#D4FF00" fill-opacity="${(0.34 * (1 - i / 14)).toFixed(3)}"/>`; }).join('');
  return `<svg class="radar" viewBox="0 0 300 300" aria-hidden="false" role="img" aria-label="Грант-радар: твои вузы по удалённости от гранта">
    <circle cx="150" cy="150" r="${RAD.r3}" class="rz far"/><circle cx="150" cy="150" r="${RAD.r2}" class="rz mid"/><circle cx="150" cy="150" r="${RAD.r1}" class="rz ok"/>
    <path d="M150 ${150 - RAD.r3}V${150 + RAD.r3}M${150 - RAD.r3} 150H${150 + RAD.r3}" class="rx"/>
    <text class="rl" x="150" y="${150 - RAD.r1 + 12}">реально</text><text class="rl" x="150" y="${150 - RAD.r2 + 12}">на грани</text><text class="rl" x="150" y="${150 - RAD.r3 + 12}">пока далеко</text>
    <g class="rsweep" style="animation-duration:${T}s">${wedge}<path d="M150 150V${150 - RAD.r3}" stroke="#D4FF00" stroke-width="2"/></g>
    ${blips.join('')}
    <circle cx="150" cy="150" r="21" class="rme"/><text class="rmev" x="150" y="155">${esc(score)}</text></svg>`;
}
function radarCard() {
  const score = radarScore(), f = radarFree(), ghosts = f.all.filter((r) => !f.rows.includes(r)).slice(0, 18);
  const lab = S.pro ? f.rows.concat(f.all.filter((r) => !f.rows.includes(r) && S.follow.concat(S.favs).includes(r.u.id))).slice(0, 6) : f.rows;
  const c = { ok: 0, mid: 0, far: 0 }; f.rows.forEach((r) => { c[zone(score - r.last.general).cls]++; });
  const line = [c.ok && `<span class="rk ok">${c.ok} — реально</span>`, c.mid && `<span class="rk mid">${c.mid} — на грани</span>`, c.far && `<span class="rk far">${c.far} — пока далеко</span>`].filter(Boolean).join('');
  return `<div class="radarcard"><div class="radarwrap">${radarSVG(lab, S.pro ? [] : ghosts, score)}</div>
    <div class="rkeys">${line}</div>${!S.pro && ghosts.length ? `<p class="rghost">Серые точки — ещё ${f.all.length - f.rows.length} ${plural(f.all.length - f.rows.length, 'программа', 'программы', 'программ')} с твоими предметами. Видно в Pro</p>` : ''}</div>`;
}
function radarRowHTML(r, score, pro) {
  const d = score - r.last.general, z = zone(d), thr = grThreshold(r.u, r.g), low = thr && thr.total && score < thr.total;
  const pct = (v) => Math.max(2, Math.min(100, v / 140 * 100)).toFixed(1);
  const hist = pro && r.hist.length > 1 ? ' · раньше: ' + r.hist.slice(1, 3).map((h) => `${esc(h.general)} (${esc(h.year)})${host(h.source || '') !== host(r.last.source || '') ? '*' : ''}`).join(', ') : '';
  return `<button class="rrow ${z.cls}" data-a="uni" data-v="${r.u.id}">
    <span class="rtop">${uniLogo(r.u)}<span class="grow"><span class="lbl" style="display:block">${esc(r.u.short || r.u.name)}</span><span class="cap rprog">${esc(r.g.name)}</span></span>
      <span class="rgap"><b>${d >= 0 ? '+' + d : '−' + (-d)}</b><span>${d >= 0 ? 'запас' : 'до гранта'}</span></span></span>
    <span class="rbar"><i style="width:${pct(score)}%"></i><em style="left:${pct(r.last.general)}%"></em></span>
    <span class="rmeta"><span>ты <b>${esc(score)}</b></span><span>минимум на грант в ${esc(r.last.year)} — <b>${esc(r.last.general)}</b></span></span>
    ${low ? `<span class="cap warn">Сначала добери порог для поступления — ${esc(thr.total)}</span>` : ''}
    ${r.last.note ? `<span class="cap">${escc(r.last.note)}</span>` : ''}
    <span class="src">${esc(r.g.code)} · общий конкурс${r.last.grants ? ` · грантов: ${esc(r.last.grants)}` : ''}${hist} · ${esc(host(r.last.source || ''))}</span></button>`;
}
function radarFree() {
  const rows = grRows(myPair()), mine = myUnis(), score = radarScore(), near = (r) => Math.abs(score - r.last.general);
  const m = rows.filter((r) => mine.includes(r.u.id)).sort((a, b) => near(a) - near(b));
  const seen = {}, uniq = (list) => list.filter((r) => !seen[r.u.id] && (seen[r.u.id] = 1)); /* в бесплатном — разные вузы */
  return { mine: m.length > 0, rows: uniq(m.length ? m : rows.slice().sort((a, b) => near(a) - near(b))).slice(0, 3), all: rows };
}
function radarLists() {
  const score = radarScore(), f = radarFree(), pair = myPair();
  const rest = f.all.filter((r) => !f.rows.includes(r));
  const head = (t, c) => `<p class="sec"><span class="h3">${t}</span>${c ? `<span class="cap">${c}</span>` : ''}</p>`;
  let html = head(f.mine ? 'Твои вузы на радаре' : 'Ближе всего к твоему баллу') + `<div class="stack">${f.rows.map((r) => radarRowHTML(r, score, S.pro)).join('')}</div>`;
  if (!f.mine) html += '<p class="cap mt8">Закинь вузы в шортлист — радар будет ловить их первыми.</p>';
  if (!rest.length) return html;
  const star = S.pro && f.all.some((r) => r.hist.some((h) => host(h.source || '') !== host(r.last.source || ''))) ? '<p class="cap mt8">* Прошлый год — из другого источника, сравнивать годы в лоб нельзя.</p>' : '';
  if (S.pro) return html + head('Все вузы с этими предметами', rest.length) + `<div class="stack">${rest.sort((a, b) => b.last.general - a.last.general).map((r) => radarRowHTML(r, score, true)).join('')}</div>` + star;
  return html + `<button class="lockcard mt12" data-a="radarpro" data-v="all"><span class="blurnames">${rest.slice(0, 8).map((r) => esc(r.u.short || r.u.name)).join(' · ')}</span>
    <span class="lockover">${ic('lock')}<b>Ещё ${rest.length} ${plural(rest.length, 'программа', 'программы', 'программ')} на радаре</b><span>Все вузы с парой «${esc(pairName(pair))}», баллы прошлых лет и «а если поднажать» — в Pro</span></span></button>`;
}
const plusText = () => { const p = S.radarPlus || 0, e = Number(S.profile.ent) || 0; return p ? `${e} + ${p} = <b>${radarScore()}</b> — радар уже пересканил` : 'Двигай ползунок: сколько баллов докинешь к профильным'; };
function radarSummary() {
  const f = radarFree(), score = radarScore(); if (!f.rows.length) return 'Где у тебя реальные шансы';
  const c = { ok: 0, mid: 0, far: 0 }; f.rows.forEach((r) => { c[zone(score - r.last.general).cls]++; });
  return [c.ok && `реально: ${c.ok}`, c.mid && `на грани: ${c.mid}`, c.far && `далеко: ${c.far}`].filter(Boolean).join(' · ');
}
const radarHero = () => `<button class="hero row" style="width:100%;text-align:left" data-a="radar"><span class="grow"><span class="cap" style="display:block">Грант-радар · твой балл ${esc(S.profile.ent)}</span><span class="h3" style="display:block;margin-top:4px">${cap1(radarSummary())}</span><span class="cap" style="display:block;margin-top:4px">Сколько баллов не хватает до гранта в твоих вузах</span></span>${ic('chev')}</button>`;
/* правила гранта — карточки-свайпы, как сторис: крючок, суть, «подробнее» */
const rulesSorted = () => arr(GR && GR.rules).map((r, i) => ({ r, o: r.ord || 100 + i })).sort((a, b) => a.o - b.o).map((x) => x.r);
/* без крючка автора: заголовок — первая фраза, текст — остальное */
const restSent = (s) => clean(s).slice(firstSent(s).length).trim();
const ruleBody = (r) => r.title ? moreText(r.short || '', r.text, srcA(r)) : moreText('', restSent(r.text) || '', srcA(r));
const ruleCard = (r, i) => `<div class="fcard ${i === 0 ? 'lime' : ''}"><span class="fnum">${String(i + 1).padStart(2, '0')}</span><p class="ftitle">${esc(clean(r.title) || firstSent(r.text))}</p>${ruleBody(r)}</div>`;
function thrHTML(score) {
  const ts = arr(GR && GR.thresholds); if (!ts.length) return '';
  const pct = (v) => Math.max(0, Math.min(100, v)).toFixed(1); /* шкала 0–100: все пороги до 90, выше — «ты» у края */
  const marks = [...new Set(ts.map((t) => t.total))].sort((a, b) => a - b);
  return `<p class="sec"><span class="h3">Сколько надо, чтобы вообще поступить</span></p>
    <div class="card"><div class="tscale"><span class="tend">0</span><span class="tend r">100+</span>${marks.map((v) => `<i class="${score && score >= v ? 'on' : ''}" style="left:${pct(v)}%"></i>`).join('')}${score ? `<b style="left:${pct(score)}%"><span>ты ${esc(score)}</span></b>` : ''}</div>
    <p class="cap mt8">${score ? 'Лаймовые пороги ты уже перепрыгнул. Это минимум для поступления — для гранта нужно больше.' : 'Это минимум для поступления, а не для гранта. Вбей балл — подсветим, что уже проходишь.'}</p>
    <div class="stack mt12" style="gap:2px">${ts.map((t) => { const ok = score && score >= t.total; return `<div class="trw ${ok ? 'ok' : ''}"><span class="tnum">${esc(t.total)}</span><span class="grow"><span class="lbl" style="display:block">${esc(clean(t.short) || clean(t.label).replace(/^Порог для /, ''))}</span>${moreText(t.tip || '', t.note || '', srcA(t))}</span></div>`; }).join('')}</div></div>`;
}
SCREENS.radar = {
  render() {
    const ent = Number(S.profile.ent) || 0, pairs = grPairs(), pair = myPair(), h = arr(S.entHist).slice(-8);
    if (!GR || !pairs.length) return { back: true, html: `<div class="pad {E}"><p class="h1">Грант-радар</p><div class="card mt16"><p class="bs">Собираем минимальные баллы по грантам.</p></div></div>` };
    const maxH = Math.max(...h.map((x) => x.v), 1), rules = rulesSorted();
    return {
      back: true, key: 'radar',
      html: `<div class="pad {E}"><p class="h1">Грант-радар</p>
        <p class="bs mt8" style="color:var(--text-2)">Сканим твои вузы: где твой балл уже тянет на грант, а где надо поднажать.</p>
        ${ent ? `<div class="mt16">${radarCard()}</div>` : `<div class="radarcard off mt16"><div class="radarwrap">${radarSVG([], [], '?')}</div><p class="rghost">Радар выключен. Вбей балл пробника — и он начнёт сканить.</p></div>`}
        <div class="hero mt12"><p class="h3">${ent ? 'Твой пробник: ' + esc(ent) : 'Вбей балл пробного ЕНТ'}</p><p class="bs mt4">${ent ? 'Написал новый пробник? Вбивай — радар пересканит.' : 'Без реального балла шансы не считаем. Так честнее.'}</p>
          <div class="score mt12"><label class="sr" for="ent">Балл пробника из 140</label><input id="ent" inputmode="numeric" maxlength="3" placeholder="из 140" value="${esc(S.profile.ent || '')}"><button data-a="ent">${ent ? 'Обновить' : 'Включить'}</button></div></div>
        <p class="sec"><span class="h3">Твои профильные</span></p>
        <div class="chips scrollx">${pairs.map((k) => `<button class="chip ${k === pair ? 'on' : ''}" data-a="pair" data-v="${esc(k)}">${esc(pairName(k))}</button>`).join('')}</div>
        ${ent ? `${S.pro ? `<div class="card mt16"><p class="lbl">А если поднажать?</p><label class="sr" for="plus">Сколько баллов добавить</label><input type="range" id="plus" class="range mt12" min="0" max="30" step="1" value="${S.radarPlus || 0}"><p class="cap mt8" id="plusv">${plusText()}</p></div>`
          : `<div class="lockwrap mt16"><div class="blur card" aria-hidden="true"><p class="lbl">А если +10 к профильным?</p><p class="bs mt8">Вуз 1: на грани → реально · Вуз 2: далеко → на грани</p></div><button class="lockover2" data-a="radarpro" data-v="whatif">${ic('lock')} «А если поднажать» — в Pro</button></div>`}
        <div id="radarlist">${radarLists()}</div>
        <p class="sec"><span class="h3">Как растёт твой балл</span></p>
        ${S.pro ? (h.length > 1 ? `<div class="card"><div class="ehist">${h.map((x) => `<span class="eb"><b>${esc(x.v)}</b><i style="height:${Math.round(x.v / maxH * 100)}%"></i><em>${esc(fmtDate(x.d))}</em></span>`).join('')}</div><p class="cap mt8">${h[h.length - 1].v - h[0].v >= 0 ? '+' : ''}${h[h.length - 1].v - h[0].v} с первого пробника</p></div>` : '<div class="card"><p class="bs">Напишешь следующий пробник — нарисуем, как растёшь.</p></div>')
          : `<div class="lockwrap"><div class="blur card" aria-hidden="true"><div class="ehist">${[78, 84, 83, 91, 97].map((v) => `<span class="eb"><b>${v}</b><i style="height:${v}%"></i><em> </em></span>`).join('')}</div></div><button class="lockover2" data-a="radarpro" data-v="hist">${ic('lock')} График пробников — в Pro</button></div>`}
        ` : ''}
        ${rules.length ? `<p class="sec"><span class="h3">Как дают гранты</span><span class="cap">листай →</span></p><div class="fcards scrollx">${rules.slice(0, 5).map(ruleCard).join('')}</div>${rules.length > 5 ? `<details class="more mt8"><summary class="textbtn">Ещё ${rules.length - 5} — квоты, сроки, равные баллы</summary><div class="stack mt8">${rules.slice(5).map((r, i) => `<div class="card"><p class="lbl">${esc(clean(r.title) || firstSent(r.text))}</p><div class="mt4">${ruleBody(r)}</div></div>`).join('')}</div></details>` : ''}` : ''}
        ${thrHTML(ent)}
        <p class="note mt16">Это оценка, а не гарантия: минимальный балл каждый год свой — он зависит от числа грантов и конкурса. Считаем по общему конкурсу без квот, данные — grantkz.com по спискам МНВО. Нашёл ошибку — пиши в бот.</p></div>`
    };
  }
};

/* Переезд: общага и бюджет студента в городе вуза. Бесплатно — честные цифры с источниками;
   Pro и родитель — калькулятор первого года. Жильё партнёров — только с пометкой «Партнёр», бронь по коду, без контактов */
const HOUSING = [{ id: 'hostel-sample', cities: ['almaty', 'astana'], name: 'Жильё от партнёров', text: 'Здесь появятся хостелы и общежития рядом с кампусами — с проверенными условиями', sample: true }];
const LIV_CITIES = () => arr(LIV && LIV.cities);
const cityOf = (u) => u && LIV && LIV.uniCity && LIV.uniCity[u.id] ? byId(LIV_CITIES(), LIV.uniCity[u.id]) : null;
const dormOf = (u) => (u && LIV && LIV.dorms && LIV.dorms[u.id]) || null;
const tg = (n) => Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/ |,/g, ' ');
const rng = (a, b, unit) => (a && b && a !== b ? `${tg(a)}–${tg(b)}` : tg(a || b)) + (unit ? ' ' + unit : ' ₸');
const hasNum = (x) => !!(x && (x.min || x.max));
const livItem = (c, k) => arr(c && c.items).find((x) => x.k === k && hasNum(x)) || null;
/* бюджет города: у оценочных городов (по прожиточному минимуму) — с пометкой «оценка» */
const budget = (c) => c && hasNum(c.total) ? (c.total.estimate ? '≈ ' : '') + rng(c.total.min, c.total.max) : '';
const srcLine = (x) => x && x.source ? `<p class="src mt4">${esc(x.year || '')}${x.year ? ' · ' : ''}<a href="${esc(x.source)}" target="_blank" rel="noopener">${esc(host(x.source))}</a></p>` : '';
function dormText(d) {
  if (!d || d.has == null) return 'Про общагу уточняем';
  if (!d.has) return 'Общежития нет';
  const old = d.year && Number(d.year) < new Date().getFullYear() ? `, цена ${d.year} года` : ''; /* фактчек 16.12: старая цена — с годом */
  const pr = d.price && (d.price.min || d.price.max) ? ` · ${rng(d.price.min, d.price.max, d.price.unit || '₸/мес')}${old}` : ' · цену уточняем';
  return 'Общага есть' + pr;
}
function dormShort(d, noUnit) {
  if (!d || d.has == null) return 'уточняем';
  if (!d.has) return 'нет';
  return d.price && (d.price.min || d.price.max) ? krng(d.price.min, d.price.max) + (noUnit ? '\u00a0₸' : '\u00a0₸/мес') + (d.year && Number(d.year) < new Date().getFullYear() ? ` (${d.year})` : '') : 'есть, цену уточняем';
}
const kbudget = (c) => c && hasNum(c.total) ? (c.total.estimate ? '≈ ' : '') + krng(c.total.min, c.total.max) + '\u00a0₸' : '—';
const LIV_IC = { room: 'home', hostel: 'bed', transport: 'bus', food: 'food', mobile: 'phone' };
const LIV_N = { room: 'Комната', hostel: 'Хостел / койко-место', transport: 'Проезд', food: 'Еда', mobile: 'Связь' };
/* куда уходят деньги: жильё (от хостела до комнаты), еда, проезд, связь — по середине вилок */
function moneyBar(c) {
  const mid = (x) => x ? ((Number(x.min) || 0) + (Number(x.max) || Number(x.min) || 0)) / 2 : 0;
  const h = [livItem(c, 'hostel'), livItem(c, 'room')].filter(Boolean);
  const parts = [['Жильё', h.length ? (Math.min(...h.map((x) => x.min || x.max)) + Math.max(...h.map((x) => x.max || x.min))) / 2 : 0, 'a'], ['Еда', mid(livItem(c, 'food')), 'b'], ['Проезд', mid(livItem(c, 'transport')), 'c'], ['Связь', mid(livItem(c, 'mobile')), 'd']].filter((x) => x[1] > 0);
  const sum = parts.reduce((a, x) => a + x[1], 0); if (!sum) return '';
  return `<div class="mbar">${parts.map(([n, v, k]) => `<i class="${k}" style="flex:${v.toFixed(0)}"></i>`).join('')}</div>
    <div class="mleg">${parts.map(([n, v, k]) => `<span><i class="${k}"></i>${n} <b>${Math.round(v / sum * 100)}%</b></span>`).join('')}</div>`;
}
function housingHTML(c) {
  const hs = HOUSING.filter((h) => c && h.cities.includes(c.id)); if (!hs.length) return '';
  return hs.map((h) => `<button class="card mt12 row" style="width:100%;text-align:left;gap:12px" data-a="housing" data-v="${h.id}"><span class="num">${ic('home')}</span><span class="grow"><span class="row" style="gap:6px;flex-wrap:wrap"><span class="lbl">${esc(h.name)}</span>${partnerTag(h.sample)}</span><span class="cap" style="display:block;margin-top:2px">${esc(h.text)}</span></span>${ic('chev')}</button>`).join('');
}
function uniLifeHTML(u) {
  const c = cityOf(u), d = dormOf(u); if (!c && !d) return '';
  return `<p class="sec"><span class="h3">Жизнь в городе</span>${c ? `<span class="cap">${esc(c.name)}</span>` : ''}</p>
    <div class="card"><div class="lifetiles"><div class="lt"><span class="lti">${ic('bed')}</span><span class="cap">Общага</span><b>${esc(dormShort(d, true))}</b>${d && d.has && d.price && (d.price.min || d.price.max) ? '<span class="cap">в месяц</span>' : ''}</div>
      ${budget(c) ? `<div class="lt"><span class="lti">${ic('bag')}</span><span class="cap">Жизнь${c.total.estimate ? ', оценка' : ''}</span><b>${esc(kbudget(c))}</b><span class="cap">в месяц, без учёбы</span></div>` : ''}</div>
      ${d && (d.note || d.priority) ? `<details class="more mt8"><summary class="textbtn sm">Что за общага</summary>${d.priority ? `<p class="cap mt4">Кому в первую очередь: ${escc(d.priority)}</p>` : ''}${d.note ? `<p class="cap mt4">${escc(d.note)}</p>` : ''}${srcLine(d)}</details>` : srcLine(d)}
      ${c ? `<button class="textbtn" data-a="city" data-v="${c.id}">Куда уходят деньги + калькулятор первого года</button>` : ''}</div>
    ${housingHTML(c)}`;
}
function firstYear(c) {
  const k = S.moveHome || 'dorm', trips = S.moveTrips == null ? 2 : S.moveTrips, ticket = S.moveTicket == null ? 0 : S.moveTicket;
  const mid = (x) => x ? ((Number(x.min) || 0) + (Number(x.max) || Number(x.min) || 0)) / 2 : 0;
  const dorms = UNIS.filter((u) => cityOf(u) === c).map(dormOf).filter((d) => d && d.has && d.price && (d.price.min || d.price.max));
  /* общага: сначала вуз, за которым ты следишь, в этом городе (не платное место), иначе медиана по вузам с известной ценой */
  const mineD = arr(S.follow).map((id) => byId(UNIS, id)).filter((u) => u && cityOf(u) === c).map((u) => ({ u, d: dormOf(u) })).find((x) => x.d && x.d.has && x.d.price && (x.d.price.min || x.d.price.max));
  const dm = dorms.map((d) => mid(d.price)).sort((a, b) => a - b);
  const dormMid = mineD ? mid(mineD.d.price) : dm.length ? (dm.length % 2 ? dm[(dm.length - 1) / 2] : (dm[dm.length / 2 - 1] + dm[dm.length / 2]) / 2) : 0;
  const dormBy = mineD ? (mineD.u.short || mineD.u.name) : '';
  const home = k === 'dorm' ? dormMid : k === 'hostel' ? mid(livItem(c, 'hostel')) : mid(livItem(c, 'room'));
  const life = mid(livItem(c, 'food')) + mid(livItem(c, 'transport')) + mid(livItem(c, 'mobile'));
  const month = home + life, deposit = k === 'room' ? home : 0, year = month * 10 + deposit + trips * ticket;
  const r1000 = (x) => Math.round(x / 1000) * 1000;
  return { month: r1000(month), year: r1000(year), deposit, home, life, noHome: !home, dormBy, kind: k };
}
const calcHTML = (c) => { if (!livItem(c, 'food')) return '<p class="bs">Для этого города пока мало данных — посчитаем, когда соберём цены на жильё и еду.</p>'; const r = firstYear(c); return `<div class="life"><span class="cap">В месяц</span><b>≈ ${tg(r.month)} ₸</b></div><div class="life mt8"><span class="cap">Первый год, 10 месяцев${r.deposit ? ' + залог' : ''}${(S.moveTrips == null ? 2 : S.moveTrips) && (S.moveTicket || 0) ? ' + дорога домой' : ''}</span><b>≈ ${tg(r.year)} ₸</b></div>${r.noHome ? '<p class="cap mt8">Цену жилья этого вида в городе уточняем — в сумме её пока нет.</p>' : r.kind === 'dorm' ? `<p class="cap mt8">Общага — ${r.dormBy ? 'по цене ' + esc(r.dormBy) : 'середина цен вузов, где цена известна; в госвузах обычно дешевле'}.</p>` : ''}`; };
SCREENS.city = {
  render(p) {
    const cs = LIV_CITIES(); const c = byId(cs, p.id) || cs[0];
    if (!c) return { back: true, html: `<div class="pad {E}"><p class="h1">Переезд</p><div class="card mt16"><p class="bs">Собираем цены на жильё и жизнь в городах.</p></div></div>` };
    const unis = UNIS.filter((u) => cityOf(u) === c);
    const items = arr(c.items).filter(hasNum);
    return {
      back: true, key: 'city-' + c.id,
      html: `<div class="pad {E}"><p class="h1">Переезд</p><p class="bs mt8" style="color:var(--text-2)">Сколько реально стоит жить студентом — кроме платы за учёбу.</p>
        <div class="chips scrollx mt12">${cs.map((x) => `<button class="chip ${x === c ? 'on' : ''}" data-a="city" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>
        ${budget(c) ? `<div class="hero mt16"><p class="cap">${esc(c.name)} · в месяц, без учёбы</p><p class="chance mt4">${kbudget(c)}</p>
          <p class="bs mt8">${c.total.estimate ? 'Оценка по прожиточному минимуму: точных цен на жильё и еду тут пока нет.' : 'Крыша, еда, проезд и связь. Меньше — если повезёт с общагой.'}</p>${c.total.note ? `<details class="more mt8"><summary class="textbtn sm" style="color:#111">Как посчитали</summary><p class="cap mt4">${escc(c.total.short || c.total.note)}</p>${c.total.short ? `<p class="cap mt4">${escc(c.total.note)}</p>` : ''}</details>` : ''}</div>`
          : `<div class="card mt16"><p class="bs">${c.total && c.total.note ? escc(c.total.short || c.total.note) : 'Бюджет города пока не считаем — мало данных.'}</p></div>`}
        ${items.length ? `<p class="sec"><span class="h3">Куда уходят деньги</span></p><div class="card">${moneyBar(c)}
          <div class="stack mt12" style="gap:0">${items.map((x) => `<div class="mrow"><span class="lti">${ic(LIV_IC[x.k] || 'bag')}</span><span class="grow"><span class="row" style="gap:8px;align-items:baseline"><span class="lbl grow">${esc(LIV_N[x.k] || x.label)}</span><b class="mval">${krng(x.min, x.max)}\u00a0₸</b></span>
            ${moreText(x.short || '', x.short ? (x.note || '') : '', '')}${x.short ? '' : x.note ? `<details class="more"><summary class="textbtn sm">Откуда цифры</summary><p class="cap mt4">${escc(x.note)}</p></details>` : ''}${srcLine(x)}</span></div>`).join('')}</div></div>` : ''}
        ${unis.length ? `<p class="sec"><span class="h3">Общаги вузов</span><span class="cap">${esc(c.name)}</span></p><div class="stack">${unis.map((u) => `<button class="list-item" data-a="uni" data-v="${u.id}">${uniLogo(u)}<span class="grow"><span class="lbl" style="display:block">${esc(u.short || u.name)}</span><span class="cap" style="display:block;margin-top:2px">${esc(dormOf(u) && dormOf(u).has === false ? 'Общаги нет' : 'Общага: ' + dormShort(dormOf(u)))}</span></span><span class="chev">${ic('chev')}</span></button>`).join('')}</div>` : ''}
        ${housingHTML(c)}
        <p class="sec"><span class="h3">Сколько выйдет за первый курс</span>${S.pro ? '' : '<span class="badge">Pro</span>'}</p>
        ${S.pro ? `<div class="card"><p class="cap">Где жить</p><div class="chips mt8">${[['dorm', 'Общага'], ['hostel', 'Хостел'], ['room', 'Комната']].map(([k, n]) => `<button class="chip ${(S.moveHome || 'dorm') === k ? 'on' : ''}" data-a="movehome" data-v="${k}">${n}</button>`).join('')}</div>
            <div class="row mt12" style="gap:8px"><label class="grow cap" for="trips">Сколько раз за год домой</label><input class="mini" id="trips" inputmode="numeric" maxlength="2" value="${esc(S.moveTrips == null ? 2 : S.moveTrips)}"></div>
            <div class="row mt8" style="gap:8px"><label class="grow cap" for="ticket">Билет туда-обратно, ₸</label><input class="mini" id="ticket" inputmode="numeric" maxlength="7" placeholder="0" value="${esc(S.moveTicket || '')}"></div>
            <div class="mt16" id="calcout">${calcHTML(c)}</div><p class="cap mt8">Без платы за учёбу. Покажи родителям — разговор пойдёт легче.</p></div>`
          : `<div class="lockwrap"><div class="blur card" aria-hidden="true"><div class="life"><span class="cap">В месяц</span><b>≈ 000 000 ₸</b></div><div class="life mt8"><span class="cap">Первый год</span><b>≈ 0 000 000 ₸</b></div></div><button class="lockover2" data-a="movepro">${ic('lock')} Посчитать первый курс — в Pro</button></div>`}
        <p class="note mt16">Цены — ориентир, они меняются каждый год. Жильё с пометкой «Партнёр» — платное размещение, бронь по коду, твои контакты партнёру не передаём.</p></div>`
    };
  }
};

/* Профессия */
SCREENS.prof = {
  render(p) {
    const pf = byId(PROFS, p.id) || {}; const d = byId(DIRS, pf.direction) || {};
    const unis = UNIS.filter((u) => arr(u.directions).includes(pf.direction)).slice(0, 4);
    const probe = pf.probe && byId(PROBES, pf.probe);
    const why = whyYou(pf), near = PROFS.filter((x) => x.direction === pf.direction && x.id !== pf.id).slice(0, 2);
    return {
      back: true, key: 'prof-' + pf.id,
      html: `<div class="jb {E}">${VS() ? scn(VS().prof(pf.id, myArch().id, pf.direction), 'jb-hero') : ''}<div class="pad">
        <div class="row" style="gap:8px;flex-wrap:wrap"><span class="badge">${ic(pf.direction)} ${esc(d.name || '')}</span>${tried(pf) ? '<span class="badge lime-b">Лаймовая карта</span>' : '<span class="badge">В коллекции</span>'}</div>
        <p class="jb-n mt12">${esc(pf.name)}</p><p class="body mt8">${esc(pf.what)}</p>
        <div class="jb-why mt16"><span class="jb-face" aria-hidden="true">${window.VibeHeroes ? window.VibeHeroes.head(myArch().id, 'wink') : ''}</span><div class="grow"><div class="row"><span class="lbl grow">Почему тебе может подойти</span>${S.pro ? '<span class="badge lime-b">Pro</span>' : ''}</div>
          <p class="bs mt8">${esc(why[0])}</p></div></div>
          ${S.pro ? `<div class="jb-more">${why.slice(1).map((x) => `<p class="bs">${esc(x)}</p>`).join('')}</div>` : `<div class="lockwrap jb-more"><div class="blur" aria-hidden="true">${why.slice(1).map((x) => `<p class="bs">${esc(x)}</p>`).join('')}</div><button class="lockover2" data-a="paywall">${ic('lock')} Полный разбор под твой профиль — в Pro</button></div>`}
        <p class="sec"><span class="h3">День из жизни</span><span class="cap">листай →</span></p><div class="jb-day scrollx">${arr(pf.day).map((x, i) => `<div class="jb-m">${VS() ? scn(VS().moment(pf.id, i)) : ''}<p class="cap">${['Утро', 'День', 'Вечер', 'Ночь'][i] || ''}</p><p class="lbl">${escc(x)}</p></div>`).join('')}</div>
        <p class="sec"><span class="h3">Что прокачать</span></p><div class="jb-sk">${arr(pf.skills).map((x, i) => `<div class="${i === 1 ? 'on' : ''}"><span>${starSvg(2.6)}</span><b>${esc(x)}</b></div>`).join('')}</div>
        <p class="sec"><span class="h3">Деньги и ЕНТ</span></p><div class="stack" style="gap:8px">
          <div class="jb-f lime-f"><div class="grow"><p class="cap">Зарплата</p><p class="h3 mt4">${escc(pf.salary || '—')}</p><p class="cap mt8">ориентир, данные проверяются</p></div>${VS() ? scn(VS().prop('coins'), 'jb-p') : ''}</div>
          <div class="jb-f dark-f"><div class="grow"><p class="cap">Предметы ЕНТ</p><p class="h3 mt4">${esc(pf.entSubjects || d.entSubjects || '—')}</p></div>${VS() ? scn(VS().prop('books'), 'jb-p') : ''}</div></div>
        <p class="sec"><span class="h3">Где учиться</span>${unis.length > 1 ? '<span class="cap">листай →</span>' : ''}</p>${unis.length ? `<div class="jb-day scrollx">${unis.map((u) => { const ph = photoOf(u); return `<button class="jb-u" data-a="uni" data-v="${u.id}"><span class="jb-ph">${ph ? `<img src="${esc(ph.file)}" alt="" loading="lazy">` : uniLogo(u, 'big')}</span><b>${esc(u.short || u.name)}</b><span class="cap">${esc(u.city)}</span></button>`; }).join('')}</div>` : '<p class="bs">Вузы для этой профессии ещё подбираем.</p>'}
        ${near.length ? `<p class="sec"><span class="h3">Рядом по духу</span></p><div class="bento">${near.map((x) => `<button class="tl" data-a="prof" data-v="${x.id}">${VS() ? scn(VS().prof(x.id, myArch().id, x.direction)) : ''}<span class="tl-t"><b>${esc(x.name)}</b></span></button>`).join('')}</div>` : ''}</div></div>`,
      main: probe ? { text: tried(pf) ? 'Пройти пробу ещё раз' : 'Проживи смену — 3 минуты', a: 'probe', v: probe.id } : null
    };
  }
};

/* живые сцены — city/scenes.js; если файл не загрузился, экраны работают без картинок */
const VS = () => window.VibeScenes;
const scn = (svg, cls, id) => svg ? `<div class="scn ${cls || ''}" ${id ? `id="${id}"` : ''} aria-hidden="true">${svg}</div>` : '';
/* сработал ответ или нет: по мини-игре или по сумме шкал */
const resKind = (res) => { if (!res) return ''; if (res.ok != null) return res.ok ? 'ok' : 'bad'; const n = Object.values(res.fx || {}).reduce((a, b) => a + Number(b || 0), 0); return n > 0 ? 'ok' : n < 0 ? 'bad' : 'mid'; };
const HEAD_EMO = { ok: 'joy', bad: 'panic', mid: 'think' };

/* Проба профессии — симулятор смены: три шкалы, выборы с последствиями и мини-игры
   kind: choice (выбор), spot (найди проблему), split (распредели ресурс), order (расставь по порядку) */
const itemText = (x) => typeof x === 'string' ? x : (x && (x.text || x.name)) || '';
function probeMeters(pr, r) {
  const v = {}; arr(pr.meters).forEach((m) => { v[m.id] = 3; });
  arr(r && r.res).forEach((x) => { if (x && x.fx) Object.entries(x.fx).forEach(([k, d]) => { if (k in v) v[k] = Math.max(0, Math.min(5, v[k] + Number(d || 0))); }); });
  return v;
}
function metersHTML(pr, r, fx) {
  const ms = arr(pr.meters); if (!ms.length) return '';
  const v = probeMeters(pr, r);
  return `<div class="meters">${ms.map((m) => { const d = fx && Number(fx[m.id] || 0); return `<div class="meter ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}"><span class="mn">${esc(m.name)}${d ? `<b>${d > 0 ? '+' : '−'}${Math.abs(d)}</b>` : ''}</span><span class="mbar">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= v[m.id] ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('')}</div>`;
}
function probeStepHTML(st, r) {
  const kind = stepKind(st), res = r.res[r.i], pk = r.picks[r.i];
  if (kind === 'spot') {
    return `<div class="spot ${st.mono ? 'mono' : ''}">${arr(st.lines).map((ln, k) => `<button class="sline ${res ? (k === st.answer ? 'right' : pk === k ? 'wrong' : 'dim') : ''}" data-a="${res ? 'noop' : 'pspot'}" data-v="${k}"><span class="ln">${res && k === st.answer ? ic('check', 3) : k + 1}</span><span class="lt">${esc(ln)}</span></button>`).join('')}</div>`;
  }
  if (kind === 'split') {
    const al = res ? pk : (r.tmp || arr(st.items).map(() => 0)); const left = st.total - al.reduce((s, x) => s + x, 0);
    return `<div class="split"><p class="left ${left === 0 ? 'zero' : ''}">${res ? 'Распределено' : 'Осталось раскидать'}: <b>${res ? st.total : left}</b> ${esc(st.unit || '')}</p>
      ${arr(st.items).map((it, k) => `<div class="srow ${res && res.top === k ? 'top' : ''}"><div class="row"><span class="lbl grow">${esc(it.name)}</span>${res ? '' : `<button class="pm" data-a="psplit" data-v="${k}:-1" ${al[k] <= 0 ? 'disabled' : ''} aria-label="Меньше">−</button>`}<b class="sv">${al[k]}</b>${res ? '' : `<button class="pm" data-a="psplit" data-v="${k}:1" ${left <= 0 ? 'disabled' : ''} aria-label="Больше">+</button>`}</div><span class="sbar"><i style="width:${al[k] / st.total * 100}%"></i></span></div>`).join('')}</div>`;
  }
  if (kind === 'order') {
    const ord = (r.ord && r.ord[r.i]) || arr(st.items).map((_, k) => k), sel = res ? pk : (r.tmp || []);
    return `<div class="order">${ord.map((idx) => { const pos = sel.indexOf(idx); const cls = res ? (pos === idx ? 'right' : 'wrong') : pos >= 0 ? 'on' : ''; return `<button class="oitem ${cls}" data-a="${res ? 'noop' : 'porder'}" data-v="${idx}"><span class="on">${pos >= 0 ? pos + 1 : ''}</span><span class="grow">${esc(itemText(st.items[idx]))}</span>${res && pos !== idx ? `<span class="cap">лучше ${idx + 1}-м</span>` : ''}</button>`; }).join('')}</div>`;
  }
  return `<div class="stack">${arr(st.options).map((o, k) => `<button class="opt ${pk === k ? 'on' : ''} ${res && pk !== k ? 'dim' : ''}" data-a="${res ? 'noop' : 'pans'}" data-v="${k}"><span class="ck">${ic('check', 3)}</span>${esc(o.text)}</button>`).join('')}</div>`;
}
const STEP_HINT = { spot: 'Тапни по строке с проблемой', split: 'Жми + и −, пока не раскидаешь всё', order: 'Тапай по порядку: что первым, что вторым' };
function probeInit() {
  const r = S.probeRun, pr = r && byId(PROBES, r.id), st = pr && pr.steps[r.i]; if (!r) return; r.tmp = null; r.last = -1; if (!st) return;
  const k = stepKind(st);
  if (k === 'split') r.tmp = arr(st.items).map(() => 0);
  if (k === 'order') { const base = arr(st.items).map((_, i) => i); let o = shuffle(base), guard = 0; while (o.every((x, i) => x === i) && base.length > 1 && guard++ < 20) o = shuffle(base); r.ord = r.ord || {}; r.ord[r.i] = o; r.tmp = []; }
}
SCREENS.probe = {
  back() { const r = S.probeRun; if (r && r.i > 0 && r.i < 99 && !r.res[r.i]) { r.i--; r.res.length = r.i; r.picks.length = r.i; probeInit(); navDir = 'back'; save(); render(); return true; } },
  render(p) {
    const pr = byId(PROBES, p.id); if (!pr) return { back: true, html: '<div class="empty"><p class="lbl">Проба не найдена</p></div>' };
    if (!S.probeRun || S.probeRun.id !== pr.id || !Array.isArray(S.probeRun.res)) S.probeRun = { id: pr.id, i: -1, picks: [], res: [], ord: {}, tmp: null };
    const r = S.probeRun, n = pr.steps.length, g = probeGames(pr);
    if (r.i === -1) {
      return { surface: 'carbon', back: true, key: 'probe-intro-' + pr.id,
        html: `<div class="stagehead {E}">${VS() ? scn(VS().prof(pr.profession, myArch().id, probeDir(pr)), 'jb-in') : `<span class="pbig">${ic(probeDir(pr), 1.6)}</span>`}<span class="timepill mt16" style="background:var(--vu-lime);color:#111">${ic('play')} Проба профессии · 3 мин</span>
          <p class="display mt16" style="color:var(--vu-lime)">${esc(pr.title)}</p>${pr.role ? `<p class="h3 mt12">${esc(pr.role)}</p>` : ''}<p class="body mt12">${esc(pr.intro)}</p>
          ${arr(pr.meters).length ? `<div class="mprev mt24"><p class="cap">За сменой следят три шкалы</p>${metersHTML(pr, { res: [] })}</div>` : ''}
          <p class="cap mt16">${n} решений${g ? `, из них ${g} ${plural(g, 'мини-игра', 'мини-игры', 'мини-игр')}` : ''}. Правильных ответов нет — есть последствия.</p></div>`,
        main: { text: 'Начать смену', a: 'pstart' } };
    }
    if (r.i >= n) {
      const types = {}; r.res.forEach((x) => { if (x && x.type) types[x.type] = (types[x.type] || 0) + 1; });
      const tt = Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => byId(ITYPES, k)).filter(Boolean);
      const games = pr.steps.map((s, i) => stepKind(s) !== 'choice' && r.res[i] && r.res[i].ok != null ? r.res[i].ok : null).filter((x) => x != null);
      return { surface: 'lime', key: 'probe-end-' + pr.id,
        html: `<div class="result {E}"><p class="cap" style="color:#111">Смена закрыта</p><p class="display mt4">${esc(pr.title)}</p>
          ${arr(pr.meters).length ? `<div class="card mt16"><p class="cap" style="color:#111">Итог смены</p>${metersHTML(pr, r)}${games.length ? `<p class="bs mt12">Мини-игры: ${games.filter(Boolean).length} из ${games.length} с первого раза.</p>` : ''}</div>` : ''}
          <p class="body mt16">${esc(pr.outro)}</p>
          ${tt.length ? `<p class="h3 mt24">Что в тебе сработало</p><div class="stack mt12">${tt.map((t) => `<div class="card"><p class="lbl">${esc(t.name)}</p><p class="bs mt4">${esc(t.desc)}</p></div>`).join('')}</div>` : ''}
          <p class="note mt24">Проба — не тест на профпригодность. Это способ почувствовать работу изнутри.</p></div>`,
        main: { text: S.probes[pr.id] ? 'Готово' : 'Забрать награду', a: 'pdone' } };
    }
    const st = pr.steps[r.i], kind = stepKind(st), res = r.res[r.i];
    let main = null;
    if (res) main = { text: r.i + 1 < n ? 'Дальше' : 'Итог смены', a: 'pnext' };
    else if (kind === 'split') main = { text: 'Готово', a: 'psplitok', disabled: arr(r.tmp).reduce((s, x) => s + x, 0) !== st.total };
    else if (kind === 'order') main = { text: 'Готово', a: 'porderok', disabled: arr(r.tmp).length < arr(st.items).length };
    const rk = resKind(res), scene = VS() ? VS().shift(pr.id, r.i, { arch: myArch().id, res: rk, sel: kind === 'order' ? (res ? r.picks[r.i] : r.tmp) : null, al: kind === 'split' ? (res ? r.picks[r.i] : r.tmp) : null, total: st.total, last: r.last }) : '';
    const label = res ? (res.label || (res.ok === true ? 'В точку' : res.ok === false ? 'Почти' : 'Последствие')) : '';
    return { back: true, key: 'probe-' + pr.id + '-' + r.i,
      html: `<div class="qwrap pstep {E}"><div class="pdots" aria-label="Шаг ${r.i + 1} из ${n}">${pr.steps.map((_, k) => `<i class="${k < r.i ? 'done' : k === r.i ? 'now' : ''}"></i>`).join('')}</div>
        ${scn(scene, 'sh' + (!res && (kind === 'split' || kind === 'order') ? ' stick' : ''), 'scn')}
        ${metersHTML(pr, r, res && res.fx)}
        <p class="cap mt16">${esc(pr.role || pr.title)} · решение ${r.i + 1} из ${n}</p><p class="qtitle sm">${esc(st.text)}</p>
        ${!res && STEP_HINT[kind] ? `<p class="hint">${ic('bolt')} ${STEP_HINT[kind]}</p>` : ''}
        ${probeStepHTML(st, r)}
        ${res ? `<div class="inv mt16 pop pres" id="pres">${window.VibeHeroes ? `<span class="pres-h" aria-hidden="true">${window.VibeHeroes.head(myArch().id, HEAD_EMO[rk])}</span>` : ''}<div class="grow"><p class="cap" style="color:inherit;opacity:.6">${esc(label)}</p><p class="body mt4">${esc(res.text || '')}</p></div></div>` : ''}</div>`,
      main };
  },
  after() { const sc = document.getElementById('scn'), pr0 = S.probeRun; if (sc && pr0 && VS()) VS().sync(sc, pr0.id + '-' + pr0.i); const el = document.getElementById('pres'); if (el && el.dataset.s !== '1') { el.dataset.s = '1'; setTimeout(() => { try { el.scrollIntoView({ behavior: 'smooth', block: 'end' }); } catch (e) {} }, 60); } }
};

SCREENS.uni = {
  render(p) {
    const u = byId(UNIS, p.id); if (!u) return { back: true, html: '<p class="empty">Вуз не найден</p>' };
    const m = uniMatch(u), ch = chance(u, m.dir);
    const pass = passFor(u, m.dir); const fol = S.follow.includes(u.id);
    const news = NEWS.filter((n) => n.uni === u.id);
    const pf = photoOf(u); const t = UT[u.id] || {};
    const links = [[u.instagram, 'insta', 'Instagram'], [u.telegram, 'send', 'Telegram'], [u.site, 'globe', 'Сайт']].filter((x) => x[0]);
    return { back: true,
      html: `<div>${uniPhoto(u, true)}${pf ? `<p class="credit">Фото: ${esc(pf.author || '')}, ${esc(pf.license || '')}, <a href="${esc(pf.page)}" target="_blank" rel="noopener">${/wikimedia|wikipedia/.test(pf.page) ? 'Wikimedia Commons' : esc(host(pf.page))}</a></p>` : ''}</div>
        <div class="pad {E}">
        <div class="uhead mt8">${uniLogo(u, 'big')}<div class="grow"><p class="h1">${esc(u.name)}</p><p class="cap mt4">${esc(u.city)} · ${esc(u.type || '')}${u.founded ? ' · с ' + esc(u.founded) + ' года' : ''}</p></div></div>
        ${promo(u) ? `<p class="note mt12">${partnerTag(true)} ${esc(u.promo.note || '')}</p>` : ''}
        ${t.tagline ? `<p class="h3 mt16">${esc(t.tagline)}</p>` : ''}${t.about ? `<p class="body mt8">${esc(t.about)}</p>` : ''}
        ${t.forWho ? `<p class="forwho mt12">${ic('heart')}<span>${esc(t.forWho)}</span></p>` : ''}
        <div class="links mt12"><button class="follow ${fol ? 'on' : ''}" data-a="follow" data-v="${u.id}">${ic('bell')} ${fol ? 'Слежу' : 'Следить'}</button>${links.map(([url, i, n]) => `<a class="follow" href="${esc(url)}" target="_blank" rel="noopener">${ic(i)} ${n}</a>`).join('')}</div>
        <div class="match"><span class="mt ${m.dirOk ? 'ok' : ''}">${ic(m.dir || 'uni')} ${esc((byId(DIRS, m.dir) || {}).name || '')}</span><span class="mt ${vibeOk(m.vibe) ? 'ok' : ''}">${cap1(vibeWord(m))}</span>${u.dorm ? '<span class="mt">Общага есть</span>' : u.dorm === false ? '<span class="mt">Без общаги</span>' : ''}${u.grant ? '<span class="mt">Есть гранты</span>' : ''}</div>${progLine(m)}
        <div class="hero mt24"><p class="cap">Шанс на грант · ${esc((byId(DIRS, m.dir) || {}).name || '')}</p>
          ${ch ? `<p class="chance mt4 pop">${cap1(ch.w)}</p>${ch.p ? `<p class="bs mt8">Твой балл — ${esc(S.profile.ent)}. Минимальный балл на грант в ${esc(ch.p.year || 'прошлом году')} — ${esc(ch.p.value)}.</p>` : ''}` : `<p class="h3 mt4">Вбей балл пробника — посчитаем</p>`}
          <div class="score mt12"><label class="sr" for="ent">Балл пробника из 140</label><input id="ent" inputmode="numeric" maxlength="3" placeholder="из 140" value="${esc(S.profile.ent || '')}"><button data-a="ent">Пересчитать</button></div>
          <p class="note mt8" style="color:#111">Это оценка, а не гарантия.${pass && pass.year ? ` Год: ${esc(pass.year)}.` : ''}${pass && pass.source ? ` Источник: <a href="${esc(pass.source)}" target="_blank" rel="noopener">${esc(host(pass.source))}</a>` : ''}</p>
          ${GR ? `<button class="textbtn" style="color:#111" data-a="radar">Открыть грант-радар</button>` : ''}</div>
        ${arr(t.beyond).length ? `<p class="sec"><span class="h3">Что получишь, кроме пар</span></p><div class="beyond">${t.beyond.map((x) => `<div class="by"><span class="bstar">${starSvg(3)}</span><span>${esc(x)}</span></div>`).join('')}</div>` : ''}
        ${news.length ? `<p class="sec"><span class="h3">Новости и события</span>${fol ? '' : `<button class="textbtn" style="padding:0;min-height:0" data-a="follow" data-v="${u.id}">Следить</button>`}</p><div class="stack">${news.slice(0, 4).map(newsItem).join('')}</div>` : ''}
        <p class="sec"><span class="h3">Вайб вуза</span><span class="cap">${vibeWord(m)}</span></p>
        ${sredaKeys(u).length ? `<div class="card stack" style="gap:14px">${sredaKeys(u).sort((x, y) => (y === myArch().id) - (x === myArch().id)).map((k) => `<div><p class="lbl">${esc(byId(ARCH, k).name)}${k === myArch().id ? ' <span class="badge lime-b">твой вайб</span>' : ''}</p>${sreda(u, k).map((f) => `<p class="bs mt4">${esc(f.short)}</p>`).join('')}</div>`).join('')}<p class="cap">Собрано по проверенным фактам о вузе. Это ориентир, а не вердикт.</p></div>` : '<div class="card"><p class="bs">Вайб этого вуза ещё собираем: по фактам о среде и ответам студентов.</p></div>'}
        ${arr(u.programs).length ? `<p class="sec"><span class="h3">Программы</span></p><div class="chips">${arr(u.programs).map((x) => `<span class="chip" style="display:inline-flex;align-items:center;height:auto;min-height:36px;padding:8px 14px">${esc(x)}</span>`).join('')}</div>` : ''}
        ${u.admission ? `<p class="sec"><span class="h3">Поступление</span></p><div class="card"><p class="bs">${esc(u.admission.text)}</p>${u.admission.source ? `<p class="src mt8">${esc(u.admission.year || '')} · <a href="${esc(u.admission.source)}" target="_blank" rel="noopener">${esc(host(u.admission.source))}</a></p>` : ''}</div>` : ''}
        <p class="sec"><span class="h3">Деньги</span></p>
        <div class="card"><p class="lbl">${u.price ? esc(u.price.text) : 'Цену уточняем'}</p>${u.price && u.price.source ? `<p class="src mt4">${u.price.year ? esc(u.price.year) + ' · ' : ''}<a href="${esc(u.price.source)}" target="_blank" rel="noopener">${esc(host(u.price.source))}</a></p>` : ''}
          <p class="bs mt8">${u.grant ? 'Есть госгранты.' : u.grant === false ? 'Госгрантов нет.' : 'Про гранты уточняем у вуза.'} ${LIV ? '' : u.dorm ? 'Общежитие есть.' : u.dorm === false ? 'Общежития нет.' : ''}</p></div>
        ${uniLifeHTML(u)}
        ${arr(u.facts).length ? `<p class="sec"><span class="h3">Фишки вуза</span><span class="cap">${u.facts.length > 1 ? 'листай →' : ''}</span></p><div class="fcards scrollx">${arr(u.facts).map((f, i) => `<div class="fcard ${i === 0 ? 'lime' : ''}"><span class="fnum">${String(i + 1).padStart(2, '0')} / ${String(u.facts.length).padStart(2, '0')}</span>${f.title ? `<p class="ftitle">${esc(clean(f.title))}</p>` : ''}${moreText(f.title ? (f.short || '') : '', clean(f.title ? f.text : (f.short || f.text)), f.source ? `<a href="${esc(f.source)}" target="_blank" rel="noopener">${esc(host(f.source))}</a>` : '')}</div>`).join('')}</div>` : ''}
        <button class="list-item mt24" data-a="quests"><span class="num">${ic('flag')}</span><span class="grow"><span class="lbl" style="display:block">Квест: разведка кампуса</span><span class="cap" style="display:block;margin-top:2px">Сходи в вуз, разузнай всё, сдай мини-тест — +60 вайбов</span></span><span class="chev">${ic('chev')}</span></button>
        ${arr(t.sources).length ? `<p class="sec"><span class="h3">Источники</span></p><p class="src">${t.sources.map((x) => `<a href="${esc(x)}" target="_blank" rel="noopener">${esc(host(x))}</a>`).join(' · ')}</p>` : ''}
        ${logoOf(u) ? `<p class="note mt12">Логотип — собственность вуза, показан для узнавания. ${promo(u) ? 'Пример платного места в списке: такие места всегда помечены «Партнёр». Оценки, факты и минусы не продаются.' : 'VibeU не представляет вуз и не получает от него денег за этот порядок.'}</p>` : ''}
        <p class="note mt8">Цифры — с годом и источником. Нашёл ошибку — напиши в бот, поправим.</p></div>`,
      main: { text: S.favs.includes(u.id) ? 'В шортлисте' : 'В шортлист', a: 'fav', v: u.id }
    };
  }
};

/* Мини-игра «Вайб-забег» */
const gameBoard = () => { const wb = weekBest(), rows = [{ n: 'Ты', v: wb, me: 1 }, { n: 'Аян', v: 64 }, { n: 'Дана', v: 41 }].sort((a, b) => b.v - a.v);
  return `<div class="row mt12" style="gap:8px"><span class="streak">Неделя: ${wb}</span><span class="streak">Рекорд: ${S.gameBest}</span></div>
        <p class="sec"><span class="h3">Таблица недели</span><span class="badge">пример</span></p>
        <div class="stack">${rows.map((x, i) => `<div class="list-item"><span class="num">${i + 1}</span><span class="grow lbl">${x.n}</span><b class="lbl" ${x.me ? 'style="color:var(--vu-lime)"' : ''}>${x.v}</b></div>`).join('')}</div>`; };
SCREENS.game = {
  render() {
    const left = runsLeft();
    return { surface: 'carbon', back: true, key: 'game',
      html: `<div class="pad"><p class="cap">Стадион</p><p class="h1 mt4" style="color:var(--vu-lime)">Вайб-забег</p>
        <p class="bs mt8" style="color:var(--text-2)">Беги мимо кампусов, лови звёзды, перепрыгивай дедлайны. Тап — прыжок, ещё тап в воздухе — двойной.</p>
        <div class="gamebox mt16"><canvas id="gc" width="736" height="440" aria-label="Игровое поле"></canvas><div class="gover" id="gover">${left ? `<p class="h2">На старт</p><p class="bs mt8">Попыток сегодня: ${left}</p><button class="mainbtn mt16" style="width:auto;padding:0 32px" data-a="gstart">Старт</button>` : runsOut()}</div></div>
        <div id="gboard">${gameBoard()}</div>
        <button class="mainbtn mt16" data-a="invite">${ic('send')} Позвать друга</button>
        <p class="cap mt12">В понедельник счёт с нуля. Попытки не продаём: ещё одну даёт каждое дело — смена, разминка ЕНТ или шаг плана.</p></div>` };
  },
  after() { GAME.init(); }
};
const runsOut = () => `<p class="h2">На сегодня всё</p><p class="bs mt8">Завтра снова 3 попытки. Ещё одну даст любое дело.</p><button class="mainbtn mt16" style="width:auto;padding:0 32px" data-a="pod">Пройти смену</button>`;
const GAME = {
  W: 736, H: 440, G: 360,
  init() {
    this.cv = document.getElementById('gc'); if (!this.cv) return;
    this.cx = this.cv.getContext('2d'); this.running = false;
    const img = new Image();
    img.onload = () => { if (!this.running) this.draw(); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(myAva('lime').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '));
    this.ava = img;
    this.bld = this.makeCity(); this.obs = []; this.coins = []; this.t = 0; this.y = 0; this.score = 0; this.got = 0; this.sp = 6;
    this.draw();
    this.cv.addEventListener('pointerdown', (e) => { if (!this.running) return; e.preventDefault(); this.jump(); });
    if (!this.keyBound) { document.addEventListener('keydown', (e) => { if (GAME.running && (e.code === 'Space' || e.code === 'ArrowUp')) { e.preventDefault(); GAME.jump(); } }); this.keyBound = true; }
  },
  makeCity() { const names = UNIS.map((u) => u.short || u.name); this.names = names; this.ni = 0; const b = []; for (let i = 0; i < 6; i++) b.push(this.bldg(i * 175)); return b; },
  bldg(x) { return { x, w: 120 + Math.random() * 30, h: 110 + Math.random() * 120, n: this.names[this.ni++ % (this.names.length || 1)] || 'Кампус' }; },
  start() {
    if (!runsLeft()) { const g = document.getElementById('gover'); if (g) g.innerHTML = runsOut(); return; }
    S.runs[today()] = (S.runs[today()] || 0) + 1; save();
    const o = document.getElementById('gover'); if (o) o.style.display = 'none';
    Object.assign(this, { running: true, t: 0, sp: 6, y: 0, vy: 0, jumps: 0, obs: [], coins: [], got: 0, score: 0, last: performance.now() });
    this.bld = this.makeCity();
    haptic('tap');
    requestAnimationFrame((ts) => this.loop(ts));
  },
  jump() { if (this.jumps < 2) { this.vy = this.jumps ? -14 : -16.5; this.jumps++; haptic('sel'); } },
  loop(ts) {
    if (!this.running) return;
    if (!document.body.contains(this.cv)) { this.running = false; return; }
    const dt = Math.min(2, (ts - this.last) / 16.7); this.last = ts;
    const { W, G } = this;
    this.t += dt; this.sp = 6 + this.t / 420; this.score = Math.floor(this.t / 10) + this.got * 2;
    this.vy += 0.85 * dt; this.y += this.vy * dt; if (this.y > 0) { this.y = 0; this.vy = 0; this.jumps = 0; }
    this.bld.forEach((b) => { b.x -= this.sp * 0.35 * dt; });
    if (this.bld[0].x + this.bld[0].w < 0) { const lb = this.bld[this.bld.length - 1]; this.bld.shift(); this.bld.push(this.bldg(lb.x + 175)); }
    const lastO = this.obs[this.obs.length - 1];
    if ((!lastO || lastO.x < W - 280) && Math.random() < 0.025 * dt) this.obs.push({ x: W + 20, w: 34, h: 40 + Math.random() * 34, k: Math.random() < 0.5 ? 'дедлайн' : 'прокраст.' });
    if (Math.random() < 0.03 * dt) this.coins.push({ x: W + 20, y: G - 40 - Math.random() * 140 });
    this.obs.forEach((o) => { o.x -= this.sp * dt; }); this.coins.forEach((c) => { c.x -= this.sp * dt; });
    this.obs = this.obs.filter((o) => o.x > -60); this.coins = this.coins.filter((c) => c.x > -40 && !c.taken);
    const px = 110, py = G + this.y - 64;
    for (const c of this.coins) { if (Math.abs(c.x - (px + 32)) < 36 && Math.abs(c.y - (py + 32)) < 40) { c.taken = true; this.got++; haptic('sel'); } }
    for (const o of this.obs) { if (px + 54 > o.x + 4 && px + 10 < o.x + o.w - 4 && py + 60 > G - o.h + 6) { this.end(); return; } }
    this.draw();
    requestAnimationFrame((t2) => this.loop(t2));
  },
  draw() {
    const c = this.cx; if (!c) return; const { W, H, G } = this;
    c.fillStyle = '#111'; c.fillRect(0, 0, W, H);
    this.bld.forEach((b) => {
      c.fillStyle = '#1C1C1C'; c.fillRect(b.x, G - b.h, b.w, b.h);
      c.fillStyle = 'rgba(212,255,0,.28)'; for (let yy = G - b.h + 16; yy < G - 20; yy += 26) for (let xx = b.x + 14; xx < b.x + b.w - 20; xx += 24) c.fillRect(xx, yy, 10, 12);
      c.fillStyle = '#9A9A94'; c.font = '600 18px system-ui,sans-serif'; c.fillText(b.n, b.x + 8, G - b.h - 10);
    });
    c.fillStyle = '#D4FF00'; c.fillRect(0, G, W, 4);
    c.fillStyle = '#2E2E2E'; for (let i = 0; i < 14; i++) c.fillRect(((i * 60 - this.t * this.sp) % W + W) % W, G + 22, 28, 4);
    this.coins.forEach((k) => { c.fillStyle = '#D4FF00'; c.beginPath(); c.arc(k.x, k.y, 13, 0, 7); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(k.x, k.y - 7); c.lineTo(k.x, k.y + 7); c.moveTo(k.x - 6, k.y - 3.5); c.lineTo(k.x + 6, k.y + 3.5); c.moveTo(k.x - 6, k.y + 3.5); c.lineTo(k.x + 6, k.y - 3.5); c.stroke(); });
    this.obs.forEach((o) => { c.fillStyle = '#fff'; c.fillRect(o.x, G - o.h, o.w, o.h); c.fillStyle = '#111'; c.font = '800 22px system-ui,sans-serif'; c.fillText('!', o.x + o.w / 2 - 4, G - o.h + 28); c.fillStyle = '#9A9A94'; c.font = '600 13px system-ui,sans-serif'; c.fillText(o.k, o.x - 10, G - o.h - 8); });
    const py = G + this.y - 64;
    if (this.ava && this.ava.complete && this.ava.naturalWidth) c.drawImage(this.ava, 110, py, 64, 64); else { c.fillStyle = '#D4FF00'; c.fillRect(110, py, 64, 64); }
    c.fillStyle = '#fff'; c.font = '800 28px system-ui,sans-serif'; c.fillText(String(this.score), 24, 44);
    c.fillStyle = '#D4FF00'; c.font = '700 22px system-ui,sans-serif'; c.textAlign = 'right'; c.fillText('звёзд: ' + this.got, W - 24, 44); c.textAlign = 'left';
  },
  end() {
    this.running = false; haptic('ok');
    const rec = this.score > weekBest(); if (rec) S.weekBest = { w: weekKey(), v: this.score }; if (this.score > S.gameBest) S.gameBest = this.score; markActive(); save();
    const gb = document.getElementById('gboard'); if (gb) gb.innerHTML = gameBoard();
    const o = document.getElementById('gover'), left = runsLeft();
    if (o) { o.style.display = 'flex'; o.innerHTML = left ? `<p class="h2">Финиш: ${this.score}</p><p class="bs mt8">${rec ? 'Новый рекорд недели. ' : ''}Попыток осталось: ${left}</p><button class="mainbtn mt16" style="width:auto;padding:0 32px" data-a="gstart">Ещё раз</button>` : `<p class="h2">Финиш: ${this.score}</p>` + runsOut().replace(/^<p.*?<\/p>/, ''); }
    checkBadges();
  }
};

/* Оплата — лаймовый экран */
SCREENS.paywall = {
  render(p) {
    const pick = p.focus && !p.touched ? p.focus : S.payPick;
    const plans = [
      ['sub', 'VibeU Pro', 'Каждые 30 дней, продлевается сам, отменить можно в любой момент', 450],
      ['pass', 'Пропуск «до ЕНТ»', '6 месяцев по цене 4 · отчёт внутри', 1800],
      ['report', 'Профессиональный отчёт', 'Один раз · кто ты, профессии, вузы, план', 500]
    ];
    const cur = plans.find((x) => x[0] === pick) || plans[0];
    const rows = [
      ['Вайб-тест, 5 направлений, 3 вуза', '✓', '✓'],
      ['Вайб-дуэт с друзьями', '✓', '✓'],
      ['Дорожная карта, квесты, город, забег', '✓', '✓'],
      ['Новости и дайджест вузов', '✓', '✓'],
      ['Пробы профессий', '1 в день', 'все сразу'],
      ['Разминка ЕНТ', '15 вопросов, 3 разбора', 'без лимита'],
      ['Разбор «почему тебе подходит»', 'начало', 'полностью'],
      ['Вузы в порядке под тебя', 'топ-3', 'все'],
      ['Шортлист вузов', '3', 'без лимита'],
      ['Сравнение вузов бок о бок', '—', '✓'],
      ['Грант-радар', 'до 3 вузов', 'все + «что если»'],
      ['Переезд: бюджет города', '✓', '✓'],
      ['Калькулятор первого года', '—', '✓']
    ];
    return { surface: 'lime', close: true, key: 'paywall',
      html: `<div class="pad {E}" style="padding-top:16px"><span class="badge ink">VibeU Pro</span>
        <p class="h1 mt16">Бесплатно — узнаёшь, кто ты.</p><p class="h1">Pro — понимаешь, как туда дойти.</p>
        <div class="ptable mt24"><div class="pr head"><span></span><b>Free</b><b>Pro</b></div>${rows.map(([n, f, pr]) => `<div class="pr"><span>${n}</span><b>${f}</b><b class="pro">${pr}</b></div>`).join('')}</div>
        <div class="stack mt24">${plans.map(([id, n, d, pr]) => `<button class="paycard ${pick === id ? 'on' : ''}" data-a="paypick" data-v="${id}"><span class="radio"></span><span class="grow"><span class="lbl" style="display:block">${n}</span><span class="cap" style="display:block;margin-top:2px;color:#111;opacity:.7">${d}</span></span><span class="pr"><b>${starIcon}${num(pr)}</b></span></button>`).join('')}</div>
        <p class="bs mt16" style="text-align:center"><button class="textbtn" data-a="gift">У меня подарочный код</button></p>
        <p class="cap mt8" style="text-align:center;color:#111">Оплата — Telegram Stars. Подписку можно отменить в любой момент.<br><button class="textbtn" style="font-size:13px" data-a="botcmd" data-v="/terms">Условия</button> · <button class="textbtn" style="font-size:13px" data-a="botcmd" data-v="/paysupport">Поддержка</button></p></div>`,
      main: { text: `${cur[0] === 'sub' ? 'Оформить' : 'Купить'} за ${num(cur[3])} Stars`, a: 'pay', v: cur[0] }
    };
  }
};

/* подпись над зданием лежит под прокручиваемым слоем: сами смотрим, попал ли в неё палец */
function tapPin(e) {
  const b = [...PINS.querySelectorAll('button.cpin')].reverse().find((x) => { const r = x.getBoundingClientRect(); return e.clientX > r.left - 4 && e.clientX < r.right + 4 && e.clientY > r.top - 8 && e.clientY < r.bottom + 8; });
  if (b) b.click(); return !!b;
}
/* ---------------- отрисовка ---------------- */
function render() {
  /* в Telegram экрана «чат с ботом» нет — это часть демо для браузера */
  if (!SCREENS[S.route.name] || (IN_TG && S.route.name === 'bot')) S.route = S.onboarded ? { name: 'app', p: { tab: 'home' } } : { name: IN_TG ? 'start' : 'bot', p: {} };
  if (!S.onboarded && S.route.name === 'app') S.route = { name: 'start', p: {} };
  const r = S.route; const def = SCREENS[r.name];
  if (gAt >= 0 && r.name !== 'app') { gAt = -1; gRun++; const g = gEl(); if (g) g.remove(); } // ушёл с вкладок — обучение не висит поверх
  let scr;
  try { scr = def.render(r.p || {}); }
  catch (e) { console.error(e); scr = { back: true, html: `<div class="empty"><p class="lbl">Что-то сломалось на этом экране</p><p class="bs mt8">Вернись назад — прогресс сохранён.</p><button class="subbtn mt16" data-a="gohome">На главную</button></div>` }; }
  const key = (scr.key || r.name) + JSON.stringify(r.p || {});
  const anim = key !== lastKey; lastKey = key;
  const prevScroll = APP.querySelector('.scroll'); const st = prevScroll ? prevScroll.scrollTop : 0;
  DEV.classList.toggle('cityon', !!scr.city); DEV.classList.toggle('cvon', r.name === 'cityview'); if (!scr.city) { PINS.innerHTML = ''; pinList = []; runId++; }
  C((W) => { W.pause(!scr.city); if (r.name !== 'cityview') W.setFree(false); });
  APP.className = 'app ' + (scr.surface || '') + (scr.city ? ' oncity' : '') + (IN_TG ? ' tgapp' : '') + (anim ? ' nv' : '');
  const html = (scr.layout || scr.html || '').replace(/\{E\}/g, anim ? 'enter' : '');
  if (scr.raw) { APP.innerHTML = html; }
  else {
    const head = IN_TG ? '' : `<header class="tg">${scr.back ? `<button class="tg-b" data-a="back">${ic('back')} Назад</button>` : `<button class="tg-b" data-a="${scr.tabs ? 'tobot' : 'close'}">${scr.tabs ? ic('back') : ic('close')} ${scr.tabs ? 'Бот' : 'Закрыть'}</button>`}
      <span class="tg-t"><b>VibeU</b><span>мини-приложение</span></span><button class="tg-b" aria-label="Меню" data-a="toast" data-v="Меню Telegram: настройки, поделиться, обновить">${ic('dots')}</button></header>`;
    let foot = '';
    if (scr.tabs) {
      foot = `<nav class="tabbar">${[['home', 'Главная', 'home'], ['profs', 'Профессии', 'bag'], ['unis', 'Вузы', 'uni'], ['adm', 'Поступление', 'doc'], ['path', 'Мой путь', 'path']].map(([id, n, i]) => `<button class="tab ${scr.tabs === id ? 'on' : ''}" data-a="tab" data-v="${id}"><i>${ic(i)}</i>${n}</button>`).join('')}</nav>`;
    } else if (scr.foot) foot = `<div class="foot">${scr.foot}</div>`;
    else if (scr.main) foot = `<div class="foot"><button class="mainbtn" data-a="${scr.main.a}" data-v="${scr.main.v || ''}" ${scr.main.disabled ? 'disabled' : ''}>${esc(scr.main.text)}</button>${scr.sub ? `<button class="subbtn" data-a="${scr.sub.a}">${esc(scr.sub.text)}</button>` : ''}</div>`;
    APP.innerHTML = head + (scr.layout ? html : `<div class="scroll${anim && navDir ? ' in-' + navDir : ''}">${html}</div>`) + foot;
    const sc = APP.querySelector('.scroll'); if (sc) sc.scrollTop = anim ? 0 : st;
  }
  navDir = '';
  if (scr.city) { cityUI(); const sp = APP.querySelector('.cspace'); if (sp) C((W) => W.touch(sp, tapPin)); const cs = APP.querySelector('.cscroll'); PINS.style.opacity = ''; if (cs) { const on = () => { PINS.style.opacity = cs.scrollTop > 60 ? 0 : ''; APP.classList.toggle('solid', cs.scrollTop > cs.firstElementChild.offsetHeight - 24); }; cs.addEventListener('scroll', on, { passive: true }); on(); } }
  if (r.name === 'app' && scr.city) homeScene(anim);
  if (r.name === 'app') { if (S.onboarded && !S.guided && gAt < 0) { const k = ++gRun; setTimeout(() => { if (k === gRun && gAt < 0 && !S.guided && S.route.name === 'app' && !APP.querySelector('.scrim')) guideStart(); }, 1100); } }
  if (def.after) def.after(anim);
  const chat = document.getElementById('chat'); if (chat) chat.scrollTop = chat.scrollHeight;
  runCounters();
  syncTelegram(scr);
  document.querySelectorAll('.proto-btn[data-a="theme"]').forEach((b) => b.classList.toggle('on', b.dataset.v === document.documentElement.dataset.theme));
  checkBadges();
}
const toHex = (c) => { const m = String(c).match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map((x) => Math.round(+x).toString(16).padStart(2, '0')).join('') : '#ffffff'; };
function syncTelegram(scr) {
  if (!IN_TG) return;
  const bg = scr.city ? '#17181b' : toHex(getComputedStyle(APP).backgroundColor);
  try { TG.setHeaderColor(bg); } catch (e) {}
  try { TG.setBackgroundColor(bg); } catch (e) {}
  try { if (TG.setBottomBarColor) TG.setBottomBarColor(scr.tabs ? toHex(getComputedStyle(APP.querySelector('.tabbar')).backgroundColor) : bg); } catch (e) {}
  /* системная «Назад» нужна на всех экранах, кроме корневых: иначе с оплаты и результата не выйти */
  try { (scr.back || (scr.close && (S.back.length > 0 || S.onboarded))) ? TG.BackButton.show() : TG.BackButton.hide(); } catch (e) {}
}
setInterval(() => { const el = document.getElementById('cd'); if (el) el.textContent = untilMidnight(); }, 1000);
/* фото вузов: если картинка не загрузилась — остаётся фирменная заглушка */
document.addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && t.closest && t.closest('.ph,.ucph,.ulogo')) { const l = t.closest('.ulogo'); if (l) { l.classList.add('txt'); l.textContent = t.alt.replace('Логотип ', ''); } else t.remove(); } }, true);

/* ---------------- свайп-жест ---------------- */
function bindSwipe(cb) {
  const el = document.getElementById('swcard'); if (!el) return;
  let x0 = 0, dx = 0, on = false;
  const yes = el.querySelector('.stamp.yes'), no = el.querySelector('.stamp.no');
  el.addEventListener('pointerdown', (e) => { on = true; x0 = e.clientX; dx = 0; el.setPointerCapture(e.pointerId); el.style.transition = 'none'; });
  el.addEventListener('pointermove', (e) => { if (!on) return; dx = e.clientX - x0; el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; yes.style.opacity = Math.max(0, dx / 90); no.style.opacity = Math.max(0, -dx / 90); });
  const end = () => { if (!on) return; on = false; el.style.transition = ''; if (Math.abs(dx) > 90) cb(dx > 0); else { el.style.transform = ''; yes.style.opacity = 0; no.style.opacity = 0; } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
/* ---------------- действия ---------------- */
const probeStep = () => { const r = S.probeRun, pr = r && byId(PROBES, r.id); return pr ? pr.steps[r.i] : null; };
const A = {
  back: goBack,
  close() { if (S.onboarded || S.back.length) { goBack(); return; } if (IN_TG) { TG.close(); return; } go('bot', {}, { replace: true }); },
  gohome() { home('home'); },
  lvlok() { FX.querySelectorAll('.lvlup').forEach((x) => x.remove()); render(); },
  mydirs() { go('dirres'); },
  tobot() { if (IN_TG) { TG.close(); return; } go('bot'); },
  open() { if (S.onboarded) home(); else { S.startedAt = S.startedAt || Date.now(); go('start'); } },
  ask(v) { const q = v === 'free' ? 'А это бесплатно?' : 'А вы кто вообще?'; S.chat.push(['out', q], ['in', BOT_ANSWERS[v]]); save(); render(); },
  cmds() {
    const box = document.createElement('div'); box.className = 'cmds';
    box.innerHTML = [['/start', 'открыть VibeU'], ['/terms', 'условия'], ['/paysupport', 'помощь с оплатой'], ['/settings', 'уведомления'], ['/help', 'помощь']].map(([c, d]) => `<button data-a="botcmd" data-v="${c}"><b>${c}</b>${d}</button>`).join('');
    APP.appendChild(box); setTimeout(() => document.addEventListener('click', function f() { box.remove(); document.removeEventListener('click', f); }), 0);
  },
  botcmd(v) {
    if (IN_TG) { closeSheet(); sheet(`<p class="cap">${esc(v)}</p><p class="body mt8">${esc(BOT_ANSWERS[v] || '')}</p><button class="subbtn mt16" data-a="closesheet">Понятно</button>`); return; }
    if (v === '/start') { S.chat.push(['out', '/start']); save(); if (S.route.name === 'bot') render(); else go('bot'); return; }
    S.chat.push(['out', v], ['in', BOT_ANSWERS[v] || '']); save();
    if (S.route.name === 'bot' && !(S.route.p || {}).later) render(); else go('bot');
  },
  botgo(v) {
    if (!S.onboarded) demoProfile();
    if (v.startsWith('tab:')) home(v.slice(4));
    else if (v.startsWith('news:')) { home('home'); A.news(v.slice(5)); }
    else if (v === 'digest') { home('home'); A.digest(); }
  },
  botlater() {
    if (!IN_TG) { go('bot', { later: true }); return; }
    sheet(`<p class="h2">Уведомления в боте</p><p class="bs mt8" style="color:var(--text-2)">Напомню про смену, разминку и бонусы. Не чаще раза в день, с 15:00 до 20:30.</p>
      <div class="seg mt16"><button class="${S.notify !== false ? 'on' : ''}" data-a="notify" data-v="1">Включены</button><button class="${S.notify === false ? 'on' : ''}" data-a="notify" data-v="0">Выключены</button></div>
      <button class="subbtn mt16" data-a="closesheet">Готово</button>`);
  },
  /* вход */
  obgo(v) { haptic('tap'); if (v === 'meet') S.startedAt = S.startedAt || Date.now(); if (v === 'vibe' && !vibeDone(S.vibe) && !(S.vibe && arr(S.vibe.a).length && S.vibe.a.length < VQ.length)) S.vibe = { i: 0, a: [], ord: [] }; if (v === 'match') S.three = null; track('ob_step', { step: v }); obGo(v, v === 'vibe' ? arr(S.vibe.a).length % VQ.length : v === 'cards' ? Object.keys(S.cards).length % CARDS.length : 0); },
  obset(v) { const [k, x] = v.split(':'); S.profile[k] = x; haptic('sel'); save(); render(); },
  obvibe(v) {
    if (obBusy(v)) return; const o = S.ob, at = o.i, op = VQ[at].options[+v]; S.vibe.a[at] = +v; S.vibe.i = at; haptic('sel'); save();
    const pl = (VIBE_CITY[op.archetype] || [])[1]; C((W) => { const had = W.city.has(pl); citySync(); if (had) W.bump(pl); W.viewPlot(pl, 0.62, { speed: 2 }); });
    later(window.CITY ? 1150 : 300, () => { if (at + 1 < VQ.length) obGo('vibe', at + 1); else { delete S.snap.vibe; obGo('reveal'); } });
  },
  obcard(v) {
    if (obBusy(v)) return; const at = S.ob.i, c = CARDS[at], pl = TYPE_DIR[c.type]; S.cards[c.id] = +v; haptic('sel'); save(); let wait = 260;
    if (+v) C((W) => { const had = W.city.has(pl); citySync(); if (had) { W.bump(pl); wait = 420; } else { W.viewPlot(pl, 0.8, { speed: 2.4 }); wait = 1050; } });
    later(wait, () => { if (at + 1 < CARDS.length) obGo('cards', at + 1); else { delete S.snap.cards; markActive(); obGo('dirs'); } });
  },
  obshift(v) { if (obBusy(v)) return; S.first = { dir: dirRank()[0].id, pick: +v, fit: 0 }; haptic('ok'); save(); later(300, () => obGo('shiftres', +v)); },
  obfit(v) { S.first.fit = +v; haptic('tap'); obGo('offer'); },
  obguide() { S.guided = false; A.obend(); },
  obend(v) {
    if (v === 'skip') S.guided = true;
    runId++; const redo = S.ob.redo, firstTime = !S.onboarded; S.ob = { step: 'done', i: 0 };
    if (redo) { if (!vibeDone(S.vibe) && S.snap.vibe) { S.vibe = { i: 0, a: S.snap.vibe.slice(), ord: [] }; } delete S.snap.vibe; if (!cardsFull(S.cards) && S.snap.cards) S.cards = S.snap.cards; delete S.snap.cards; S.three = null; }
    S.onboarded = true; markActive(); homeScene.look = null; if (firstTime) { S.paid.start = S.paid.start || today(); S.xp = Math.max(S.xp, 20); S.m0 = { d: today(), arch: myArch().id, dirs: dirRank().slice(0, 3).map((d) => d.id) }; S.known = null; track('ob_done', { min: S.startedAt ? Math.round((Date.now() - S.startedAt) / 60000) : null }); }
    haptic('ok'); home('home');
  },
  /* город */
  place(id) { const x = placeInfo(id); if (!x) return; haptic('sel'); sheet(`<p class="h2">${esc(x[0])}</p><p class="body mt8">${x[1]}</p><button class="mainbtn mt16" data-a="placego" data-v="${esc(x[3] + '|' + (x[4] || ''))}">${esc(x[2])}</button>${window.CITY && window.CITY.city.has(id) ? `<button class="subbtn" data-a="cityview" data-v="${esc(id)}">Осмотреть здание</button>` : ''}`); },
  placego(v) { const [a, x] = v.split('|'); closeSheet(); if (A[a]) A[a](x); },
  month() { if (S.m0 && monthReady()) { S.m0.seen = today(); save(); } go('month'); },
  about() { go('about'); },
  mycity(v) { S.profile.city = v; haptic('sel'); save(); render(); },
  demoday(v) { S.demoDay = +v; haptic('sel'); S.known = null; save(); lastKey = ''; const sc = APP.querySelector('.scroll'); render(); if (sc) APP.querySelector('.scroll').scrollTop = 0; },
  demolook(v) { S.demoLook = v === myArch().id ? null : v; haptic('sel'); save(); lastKey = ''; render(); },
  grade(v) { S.profile.grade = v; haptic('sel'); save(); render(); },
  subj(v) { const s = S.profile.subjects; const i = s.indexOf(v); if (i >= 0) s.splice(i, 1); else if (s.length < 4) s.push(v); else { toast('Максимум 4 предмета', 'close'); return; } haptic('sel'); save(); render(); },
  money(v) { S.profile.money = v; haptic('sel'); save(); render(); },
  share() {
    const a = myArch(); closeSheet();
    sheet(`<div class="share"><span class="sstar">${starSvg(2.5)}</span><span class="slogo" role="img" aria-label="vibeU*"></span>
      <div><p class="cap" style="color:#9A9A94">Мой вайб</p><p class="sbig mt8">${esc(a.name)}</p><p class="h3 mt12" style="color:#fff">${esc(a.tagline || '')}</p>
      <div class="ava m mt16">${myAva('lime')}</div></div>
      <p class="bs" style="color:#9A9A94">А какой вайб у тебя? Пройди в боте VibeU.</p></div>
      <button class="mainbtn mt16" data-a="copylink">${ic('share')} ${IN_TG ? 'Отправить друзьям' : 'Скопировать ссылку'}</button><button class="subbtn" data-a="closesheet">Сделаю скрин и закину в сторис</button>`);
  },
  copylink() { const a = myArch(); const sent = shareLink(`Мой вайб в VibeU — ${a.name}. А какой у тебя? 10 минут — и знаешь, кем стать и куда поступать.`); closeSheet(); if (!sent) toast('Ссылка скопирована'); },
  invite() {
    if (!vibeDone({ a: vibeA() })) { toast('Сначала пройди вайб-тест — потом сравним', 'lock'); return; }
    track('duo_share', { from: S.route.name }); closeSheet();
    const sent = shareLink(`Мой вайб — ${myArch().name}. Пройди вайб-тест в VibeU за 3 минуты — посмотрим, какой у нас дуэт:`, duoLink());
    if (!sent) toast('Ссылка скопирована — кинь другу', 'send');
  },
  duoshare(v) {
    const f = friendBy(v); if (!f) return; const c = compat(f); track('duo_share', { from: 'compat' });
    const sent = shareLink(`Мы с ${friendName(f)} — «${c.title}» по вайбу. А у тебя с кем дуэт? Сравни в VibeU:`, duoLink());
    if (!sent) toast('Ссылка скопирована', 'send');
  },
  closesheet: () => closeSheet(),
  sw(v) { swipeAnswer(v === '1'); },
  um(v) { umAnswer(v === '1'); },
  umatch() { go('umatch'); },
  umreset() { S.umatch = { likes: [], skips: [], done: S.umatch.done, hist: [] }; save(); lastKey = ''; go('umatch', {}, { replace: true }); },
  umfavs() { S.uniTab = 'fav'; save(); home('unis'); },
  dir(v) { S.dirFilter = v; if (S.onboarded) home('profs'); else toast('Профессии направления — во вкладке «Профессии» после первого входа', 'bag'); },
  notify(v) { S.notify = v === '1'; ping('notify'); haptic('sel'); save(); const sh = APP.querySelector('.scrim'); if (sh) { closeSheet(); render(); A.botlater(); } else render(); },
  tab(v) { haptic('sel'); home(v); },
  scrollto(v) { const el = document.getElementById(v); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
  dirf(v) { S.dirFilter = v; save(); render(); },
  unitab(v) { S.uniTab = v; save(); render(); },
  unicity(v) { S.uniCity = v || null; save(); render(); },
  unidir(v) { S.uniDir = v; save(); render(); },
  feedf(v) { S.feedF = v; save(); render(); },
  questf(v) { S.questF = v; save(); render(); },
  roadg(v) { S.roadGrade = v; save(); render(); },
  uni(v) { haptic('sel'); go('uni', { id: v }); },
  prof(v) { haptic('sel'); const first = !S.seen[v]; S.seen[v] = today(); save(); go('prof', { id: v }); if (first && S.onboarded) setTimeout(() => toast(`Карта открыта · коллекция ${collCount()} / ${PROFS.length}`, 'star'), 300); },
  coll() { go('coll'); },
quests() { go('quests'); },
friends() { go('friends'); },
  compat(v) { go('compat', { id: v }); },
  week() { go('week'); },
  dilemma() { dilSheet(); },
  demoopen() { demoOpen = !demoOpen; render(); },
  guide() { S.guided = false; home('home'); guideStart(); },
  gnext() { if (gAt < 0) return; haptic('tap'); if (gAt >= GUIDE.length - 1) guideEnd(true); else { gAt++; guideShow(); } },
  gskip() { haptic('tap'); guideEnd(false); },
  cityview(v) { cvId = v && v !== 'pinch' ? v : null; haptic('tap'); track('city_open', { from: v || 'button' }); go('cityview', { from: v || '' }); },
  cvgo(v) { cvId = v; haptic('sel'); C((W) => { W.bump(v); W.focus(v); }); cvPins(); render(); },
  cvz(v) { haptic('tap'); C((W) => W.zoomBy(+v)); },
  cvall() { cvId = null; haptic('tap'); C((W) => W.unfocus()); cvPins(); render(); },
  digest() { go('digest'); dailyNews(); },
  unitabfav() { S.uniTab = 'fav'; home('unis'); },
  newsall() { S.uniTab = 'feed'; S.feedF = 'events'; home('unis'); },
  shop() { track('shop_open', { from: S.route.name === 'app' ? S.route.p.tab : S.route.name }); go('shop'); },
  report() { track('report_open', { own: hasReport() }); go('report'); },
  trainer() { track('ent_open', {}); go('ent'); },
  entstart() { entStart(); },
  entans(v) { entAnswer(+v); },
  entnext() { entNext(); },
  entopen() { if (noOpen()) { render(); toast('Сейчас покупать не нужно', 'check'); return; } if (S.coins < EXTRA_COST) { toast(`Не хватает ${EXTRA_COST - S.coins} вайбов`, 'coin'); return; } S.coins -= EXTRA_COST; entDay(1).open = 1; haptic('ok'); save(); render(); toast('Все разборы открыты', 'check'); },
  entmore() { if (noMore()) { render(); toast('Сейчас покупать не нужно', 'check'); return; } if (S.coins < EXTRA_COST) { toast(`Не хватает ${EXTRA_COST - S.coins} вайбов`, 'coin'); return; } S.coins -= EXTRA_COST; const d = entDay(1); d.extra = (d.extra || 0) + 1; save(); if (S.route.name === 'ent') entStart(); else { render(); toast('Вторая разминка открыта', 'check'); } },
  shopshift() { if (noShift()) { render(); toast('Сейчас покупать не нужно', 'check'); return; } if (S.coins < EXTRA_COST) { toast(`Не хватает ${EXTRA_COST - S.coins} вайбов`, 'coin'); return; } S.coins -= EXTRA_COST; S.extra[today()] = (S.extra[today()] || 0) + 1; haptic('ok'); save(); render(); toast('Ещё одна смена на сегодня открыта', 'check'); },
  redeem(v) {
    const z = byId(PRIZES, v); if (!z || S.prizes[v]) return;
    if (S.coins < z.price) { toast(`Не хватает ${money(z.price - S.coins)} вайбов`, 'coin'); return; }
    S.coins -= z.price; S.prizes[v] = code4(); haptic('ok'); save(); render(); confetti(); toast('Код — в карточке приза', 'gift');
  },
  demoall(v) { S.demoAll = v === '1'; S.pro = S.demoAll; S.proPlan = S.demoAll ? 'pass' : null; S.report = S.demoAll; save(); render(); toast(S.demoAll ? 'Открыто всё' : 'Замки как у школьника без Pro', S.demoAll ? 'check' : 'lock'); },
  democoins() { S.coins += 200; save(); render(); toast('+200 вайбов', 'coin'); },
  game() { go('game'); },
  gstart() { GAME.start(); },
  pod() { const p = probeOfDay(); if (p) A.probe(p.id); },
  follow(v) {
    const i = S.follow.indexOf(v); const u = byId(UNIS, v) || {};
    if (i >= 0) { S.follow.splice(i, 1); toast('Больше не следишь за ' + (u.short || u.name), 'bell'); }
    else { S.follow.push(v); haptic('ok'); toast(`Новости ${u.short || u.name} — в дайджесте и в боте`, 'bell'); }
    save(); render();
  },
  news(v) {
    const n = NEWS.find((x) => x.id === v); if (!n) return; const u = byId(UNIS, n.uni) || {};
    dailyNews();
    const inPlan = S.custom.some((c) => c.id === 'n-' + n.id);
    sheet(`<div class="row" style="gap:10px">${uniLogo(u)}<span class="cap">${esc(TYPE_N[n.type] || 'Новость')} · ${fmtDate(n.date)}</span></div>
      <p class="h2 mt12">${esc(n.title)}</p><p class="body mt8">${esc(n.text)}</p>
      ${n.eventDate ? `<div class="card mt16 row"><span class="pic">${ic('cal')}</span><span class="grow"><span class="lbl" style="display:block">${fmtDate(n.eventDate)}</span><span class="cap" style="display:block;margin-top:2px">${esc(n.place || '')}</span></span></div>` : ''}
      ${n.source ? `<p class="src mt12">Источник: <a href="${esc(n.source)}" target="_blank" rel="noopener">${esc(host(n.source))}</a></p>` : ''}
      ${n.eventDate && n.eventDate >= today() ? `<button class="mainbtn mt16" data-a="addplan" data-v="${n.id}" ${inPlan ? 'disabled' : ''}>${inPlan ? 'Уже в плане' : 'Добавить в мой план'}</button>` : ''}
      <button class="subbtn" data-a="sheetuni" data-v="${n.uni}">Открыть ${esc(u.short || 'вуз')}</button>`);
  },
  addplan(v) { const n = NEWS.find((x) => x.id === v); if (!n) return; S.custom.push({ id: 'n-' + n.id, title: n.title, desc: (byId(UNIS, n.uni) || {}).short || '', when: fmtDate(n.eventDate), xp: 20 }); save(); closeSheet(); toast('Добавлено в «Мой путь» — напомним в боте', 'cal'); },
  sheetuni(v) { closeSheet(); go('uni', { id: v }); },
  quest(v) { S.qrun = null; go('quest', { id: v }); },
  qstart(v) { S.quests[v] = Object.assign({}, S.quests[v], { started: today() }); haptic('tap'); save(); render(); toast('Квест взят', 'flag'); },
  qcheck() { Object.assign(S.qrun, { step: 'check', ans: [], result: null, qs: null }); save(); render(); },
  qretry() { Object.assign(S.qrun, { ans: [], result: null, qs: null }); save(); render(); },
  qans(v) {
    const r = S.qrun; r.ans.push(Number(v)); haptic('sel');
    if (r.ans.length >= r.qs.length) r.result = { score: r.qs.reduce((s, x, i) => s + (r.ans[i] === x.c ? 1 : 0), 0) };
    save(); render();
  },
  qtext(v) {
    const q = questList().find((x) => x.id === v); const vals = q.check.ph.map((_, i) => ((document.getElementById('qt' + i) || {}).value || '').trim());
    const bad = answersIssue(vals, q.check.url); if (bad) { const e = document.getElementById('qt-err'); if (e) { e.textContent = bad; e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } haptic('bad'); return; }
    A.qclaim(v);
  },
  qclaim(v) {
    const q = questList().find((x) => x.id === v); if (!q || questDone(q)) return;
    S.quests[v] = Object.assign({}, S.quests[v], { done: today(), code: q.prize ? code4() : null }); S.qrun = null;
    haptic('ok'); reward(q.xp, q.coins, 'квест'); lastKey = ''; render(); setTimeout(confetti, 150);
  },
  compare() { if (!S.pro) { toast('Сравнение вузов — в Pro', 'lock'); setTimeout(() => A.paywall('uni'), 500); return; } go('compare'); },
  fav(v) {
    const i = S.favs.indexOf(v);
    if (i >= 0) { S.favs.splice(i, 1); toast('Убрано из шортлиста', 'heart'); }
    else if (!S.pro && S.favs.length >= 3) { toast('В бесплатной версии — 3 вуза в шортлисте', 'lock'); setTimeout(() => A.paywall('uni'), 600); return; }
    else { S.favs.push(v); if (!S.follow.includes(v)) S.follow.push(v); haptic('ok'); toast('В шортлисте — новости вуза будут в боте', 'heart'); }
    save(); render();
  },
  ent() {
    const el = document.getElementById('ent'); const v = parseInt(el && el.value, 10);
    if (!v || v < 1 || v > 140) { toast('Балл ЕНТ — от 1 до 140', 'close'); return; }
    const first = !S.profile.ent; S.profile.ent = v;
    const h = arr(S.entHist).filter((x) => x.d !== today()); h.push({ d: today(), v }); S.entHist = h.slice(-12);
    track('ent_set', { first, from: S.route.name }); haptic('ok'); save(); render(); toast('Шансы пересчитаны', 'check');
  },
  city(v) { const c = byId(LIV_CITIES(), v); track('move_open', { city: v }); if (S.route.name === 'city') { S.route.p = { id: v }; save(); render(); return; } go('city', { id: c ? c.id : v }); },
  movepro() { track('move_pro_tap'); A.paywall('uni'); },
  movehome(v) { S.moveHome = v; save(); render(); },
  housing(v) { track('housing_tap', { id: v }); toast('Жильё от партнёров появится к открытому запуску', 'home'); },
  radar() { track('radar_open', { from: S.route.name === 'app' ? S.route.p.tab : S.route.name }); go('radar'); },
  radarpro(v) { track('radar_pro_tap', { what: v }); A.paywall('radar'); },
  pair(v) { S.profile.pair = v; track('radar_pair', { pair: v }); save(); render(); },
  road(v) {
    const t = roadTask(v); if (!t) return;
    const au = ROAD_AUTO[v];
    if (S.road[v]) { if (S.proof[v]) proofSheet(t); return; }
    if (au) {
      if (!au.ok()) { toast(au.go, 'bolt'); setTimeout(() => (au.a === 'tab' ? home(au.v) : go(au.a)), 600); return; }
      S.road[v] = today(); haptic('ok'); markActive(); save(); render(); rewardOnce('road:' + v, t.xp || 10, deedCoins('road'), 'шаг плана'); return;
    }
    if (proofsToday() >= ROAD_DAY_MAX) { toast(`На сегодня ${ROAD_DAY_MAX} шага — максимум. Остальное — завтра`, 'lock'); return; }
    proofSheet(t);
  },
  proof(v) {
    const t = roadTask(v); if (!t) return;
    const what = (document.getElementById('pf-what') || {}).value || '', learn = (document.getElementById('pf-learn') || {}).value || '';
    const bad = proofIssue(what, learn); if (bad) { const e = document.getElementById('pf-err'); if (e) e.textContent = bad; haptic('bad'); return; }
    const pv = document.getElementById('pf-prev'), img = pv && !pv.hidden ? pv.dataset.url : null;
    S.proof[v] = { d: today(), what: what.trim(), learn: learn.trim(), img };
    S.road[v] = today(); haptic('ok'); markActive(); closeSheet();
    save();
    track('road_proof', { id: v, photo: !!img });
    render(); rewardOnce('road:' + v, t.xp || 10, deedCoins('road') + (img ? 10 : 0), img ? 'шаг плана + фото' : 'шаг плана');
  },
  unroad(v) { delete S.road[v]; delete S.proof[v]; closeSheet(); save(); render(); toast('Отметку сняли', 'check'); },
  dil(v) { const d = S.daily[today()] || (S.daily[today()] = {}); const first = !d.dil; d.dil = v; haptic('sel'); save(); render(); if (first) { S.coins += 5; markActive(); save(); render(); toast('+5 вайбов · дилемма дня', 'coin'); flyCoins(5); } dilSheet(); checkDailyBonus(); },
  poll(v) { const d = S.daily[today()] || (S.daily[today()] = {}); d.poll = v; haptic('sel'); save(); render(); },
  probe(v) {
    const locked = !S.pro && !S.probes[v] && freeProbeUsed();
    if (S.hold && S.hold.id === v) { S.probeRun = S.hold; S.hold = null; S.rankBefore = dirRank().map((d) => d.id); save(); go('probe', { id: v }); if (locked) lockSheet(v); else { S.probeRun.locked = false; A.pnext(); } return; }
    S.probeRun = { id: v, i: -1, picks: [], res: [], ord: {}, tmp: null, locked }; S.rankBefore = dirRank().map((d) => d.id); save(); go('probe', { id: v });
  },
  pstart() { S.probeRun.i = 0; probeInit(); haptic('tap'); navDir = 'fwd'; save(); render(); },
  pans(v) {
    const r = S.probeRun, st = probeStep(); if (!st || r.res[r.i]) return; const o = arr(st.options)[Number(v)]; if (!o) return;
    r.picks[r.i] = Number(v); r.res[r.i] = { text: o.result, type: o.type || null, fx: o.fx || null }; haptic('sel'); save(); render();
  },
  pspot(v) {
    const r = S.probeRun, st = probeStep(); if (!st || r.res[r.i]) return; const ok = Number(v) === Number(st.answer);
    r.picks[r.i] = Number(v); r.res[r.i] = { text: ok ? st.ok : st.miss, type: ok ? (st.type || null) : null, fx: (ok ? st.fx : st.fxMiss) || null, ok }; haptic(ok ? 'ok' : 'bad'); save(); render();
  },
  psplit(v) {
    const r = S.probeRun, st = probeStep(); if (!st || r.res[r.i]) return; const [k, d] = String(v).split(':').map(Number); const al = r.tmp || (r.tmp = arr(st.items).map(() => 0));
    const left = st.total - al.reduce((s, x) => s + x, 0); if ((d > 0 && left <= 0) || (d < 0 && al[k] <= 0)) return;
    al[k] += d; r.last = d > 0 ? k : -1; haptic('sel'); save(); render();
  },
  psplitok() {
    const r = S.probeRun, st = probeStep(); if (!st || r.res[r.i]) return; const al = arr(r.tmp);
    if (al.reduce((s, x) => s + x, 0) !== st.total) { toast('Раскидай всё до конца', 'close'); return; }
    const top = al.indexOf(Math.max(...al)), it = st.items[top] || {};
    r.picks[r.i] = al.slice(); r.res[r.i] = { text: it.note, type: it.type || null, fx: it.fx || null, top, label: 'Больше всего — ' + low1(it.name || '') }; r.tmp = null; haptic('ok'); save(); render();
  },
  porder(v) {
    const r = S.probeRun, st = probeStep(); if (!st || r.res[r.i]) return; const sel = r.tmp || (r.tmp = []); const i = sel.indexOf(Number(v));
    if (i >= 0) sel.splice(i); else sel.push(Number(v)); haptic('sel'); save(); render();
  },
  porderok() {
    const r = S.probeRun, st = probeStep(); if (!st || r.res[r.i]) return; const sel = arr(r.tmp); if (sel.length < arr(st.items).length) return;
    const ok = sel.every((x, i) => x === i);
    r.picks[r.i] = sel.slice(); r.res[r.i] = { text: ok ? st.ok : st.miss, type: ok ? (st.type || null) : null, fx: (ok ? st.fx : st.fxMiss) || null, ok }; r.tmp = null; haptic(ok ? 'ok' : 'bad'); save(); render();
  },
  pnext() { const r = S.probeRun; if (r.locked && r.i === 0 && !S.pro) { lockSheet(r.id); return; } r.i++; probeInit(); haptic('tap'); navDir = 'fwd'; save(); render(); },
  unlock() { if (S.coins < EXTRA_COST || !S.probeRun) return; S.coins -= EXTRA_COST; S.extra[today()] = (S.extra[today()] || 0) + 1; S.probeRun.locked = false; haptic('ok'); save(); closeSheet(); toast(`Смена открыта · −${EXTRA_COST} вайбов`, 'coin'); A.pnext(); },
  holdprobe() { S.hold = S.probeRun; S.probeRun = null; closeSheet(); save(); home('home'); toast('Место сохранили — продолжишь завтра', 'check'); },
  fit(v) { const [id, x] = v.split(':'); S.fit[id] = +x; haptic('ok'); S.three = null; save(); closeSheet(); lastKey = ''; render(); toast(+x > 0 ? 'Запомнили: зашло' : 'Запомнили: не твоё. Это тоже результат', 'check'); },
  pdone() {
    if (!S.probeRun) { goBack(); return; }
    const id = S.probeRun.id; const before = S.rankBefore || dirRank().map((d) => d.id);
    const first = !S.probes[id];
    if (first) { S.probes[id] = today(); S.probeDay[today()] = (S.probeDay[today()] || 0) + 1; }
    S.probeRun = null; haptic('ok');
    /* возвращаемся туда, откуда запустили пробу */
    S.route = S.back.pop() || { name: 'app', p: { tab: 'home' } }; navDir = 'back'; save(); render();
    const after = dirRank().map((d) => d.id);
    const rows = after.slice(0, 3).map((did, i) => { const was = before.indexOf(did); const d = byId(DIRS, did) || {}; const up = was > i; return `<div class="list-item"><span class="num">${i + 1}</span><span class="grow lbl">${esc(d.name)}</span>${up ? `<span class="badge lime-b">↑ было ${was + 1}</span>` : ''}</div>`; }).join('');
    const pr = byId(PROBES, id); const pf = pr && byId(PROFS, pr.profession), got = first ? deedCoins('shift', 1) : 0;
    sheet(`<p class="cap">Смена пройдена${first ? ` · +30 опыта · +${got} вайбов` : ''}</p><p class="h2 mt4">${first ? 'Новая карта в коллекции' : 'Профиль обновился'}</p>
      ${pf ? `<div class="row mt16"><span class="cc tried big flip">${ic(pf.direction)}<span>${esc(pf.name)}</span></span><div class="grow"><p class="lbl">${first ? 'Лаймовая карта — смена пройдена' : 'Карта уже в коллекции'}</p><p class="bs mt4" style="color:var(--text-2)">${collCount()} из ${PROFS.length} профессий открыто</p></div></div>` : ''}
      <p class="h3 mt24">Твой топ направлений сейчас</p><div class="stack mt12">${rows}</div>
      <p class="h3 mt24">Зашло?</p><div class="fitrow mt12"><button data-a="fit" data-v="${id}:1">Да, моё</button><button data-a="fit" data-v="${id}:-1">Не моё</button></div>
      ${pf ? `<button class="subbtn mt12" data-a="sheetprof" data-v="${pf.id}">Открыть карту профессии</button>` : ''}`);
    if (first) { reward(30, got, 'смена'); setTimeout(confetti, 150); checkDailyBonus(); }
  },
  sheetprof(v) { closeSheet(); A.prof(v); },
  'redo-vibe'() { if (!DEMO && S.vibeAt && Date.now() - new Date(S.vibeAt) < 30 * 864e5) { toast('Архетип можно пересобрать раз в месяц', 'lock'); return; } if (vibeDone(S.vibe)) S.snap.vibe = S.vibe.a.slice(); S.vibeAt = today(); S.vibe = { i: 0, a: [], ord: [] }; S.ob = { step: 'vibe', i: 0, redo: true }; save(); go('start'); },
  'redo-cards'() { if (cardsFull(S.cards)) S.snap.cards = Object.assign({}, S.cards); S.cards = {}; S.ob = { step: 'cards', i: 0, redo: true }; save(); go('start'); },
  paywall(v) { S.payWhat = v; S.proFrom = { ent: 'ent', radar: 'radar', prof: 'prof', uni: 'uni', compare: 'uni' }[S.route.name] || (['probe', 'uni', 'radar'].includes(v) ? v : ''); ping('paywall'); track('paywall_open', { from: S.route.name === 'app' ? S.route.p.tab : S.route.name, what: v || null }); go('paywall', ['sub', 'pass', 'report'].includes(v) ? { focus: v } : {}); },
  lockpro() { S.hold = S.probeRun; S.probeRun = null; save(); closeSheet(); A.paywall('probe'); },
  paypick(v) { S.payPick = v; haptic('sel'); S.route.p = Object.assign({}, S.route.p, { touched: true }); save(); render(); },
  pay(v) {
    ping('pay'); track('pay_tap', { plan: v, from: (S.back[S.back.length - 1] || {}).name || null });
    const n = { sub: ['VibeU Pro · подписка', '450 Stars каждые 30 дней', '450'], pass: ['Пропуск «до ЕНТ»', '6 месяцев Pro и профессиональный отчёт', '1 800'], report: ['Профессиональный отчёт', 'Один раз', '500'] }[v];
    sheet(`<div class="row"><img src="icon.svg" alt="" width="48" height="48" style="border-radius:14px"><div class="grow"><p class="lbl">${n[0]}</p><p class="cap mt4" style="color:#9A9A94">${n[1]}</p></div></div>
      <div class="card mt16" style="background:#262626"><div class="row"><span class="bs grow" style="color:#9A9A94">К оплате сейчас</span><span class="h3" style="display:flex;align-items:center;gap:6px;color:#D4FF00">${n[2]} <span style="width:20px;height:20px;display:inline-flex">${starIcon}</span></span></div></div>
      <p class="cap mt12" style="color:#9A9A94">Прототип: это имитация окна оплаты Telegram Stars. Ничего не списывается.</p>
      <button class="mainbtn mt16" data-a="paid" data-v="${v}">Подтвердить и оплатить</button><button class="subbtn" style="background:#262626;color:#fff" data-a="closesheet">Отмена</button>`, 'starsheet');
  },
  paid(v) {
    track('paid', { plan: v, from: (S.back[S.back.length - 1] || {}).name || null }); closeSheet(); if (v !== 'report') { S.pro = true; S.proPlan = v; } if (v !== 'sub') S.report = true; if (v !== 'report') ping('paid');
    haptic('ok'); save(); if (v === 'report') { home('path'); go('report'); } else home('home');
    setTimeout(() => { confetti(); toast(v === 'report' ? 'Отчёт открыт' : v === 'pass' ? 'Pro и отчёт открыты' : 'Pro открыт: все пробы, разборы и вузы', 'star'); }, 150);
  },
  gift() {
    sheet(`<p class="h2">Подарочный код</p><p class="bs mt8" style="color:var(--text-2)">Родитель покупает доступ у себя в боте и присылает тебе код.</p>
      <div class="score mt16"><label class="sr" for="code">Код</label><input id="code" placeholder="VIBE-XXXX" style="background:var(--surface);text-transform:uppercase"><button data-a="giftok">Ввести</button></div>
      <p class="note mt8">В прототипе подойдёт любой код от 6 символов.</p><button class="subbtn mt16" data-a="closesheet">Закрыть</button>`);
  },
  giftok() {
    const c = (document.getElementById('code') || {}).value || '';
    if (c.trim().length < 6) { toast('Код слишком короткий', 'close'); return; }
    S.pro = true; S.proPlan = 'gift'; save(); closeSheet(); home('home'); setTimeout(() => { confetti(); toast('Код принят — Pro открыт', 'gift'); }, 150);
  },
  toast(v) { toast(v, 'bulb'); },
  noop() {},
  theme(v) { S.theme = v; save(); applyTheme(); render(); },
  jump(v) {
    if (v === 'bot') go('bot');
    else if (v === 'start') { A.resetok(); go('start'); }
    else if (v === 'botlater') { if (!S.onboarded) demoProfile(); go('bot', { later: true }); }
    else { if (!S.onboarded) demoProfile(); if (v === 'app') home('home'); else { home('home'); go(v); } }
  },
  reset() { sheet(`<p class="h2">Сбросить прогресс?</p><p class="bs mt8" style="color:var(--text-2)">Тесты, профиль, вайбы и город начнутся с нуля.</p><button class="mainbtn mt24" data-a="resetok">Сбросить</button><button class="subbtn" data-a="closesheet">Отмена</button>`); },
  resetok() { closeSheet(); const th = S.theme, ts = S.tester; runId++; C((W) => { [...W.city.keys()].forEach((k) => W.demolish(k)); W.mood(null); W.heroOff(); W.runnerOn(null); W.clearBeams(); W.beacon(null); }); homeScene.look = null; S = fresh(); S.theme = th; if (ts) S.tester = 1; if (DEMO) { S.demoAll = true; S.pro = true; S.proPlan = 'pass'; S.report = true; } S.route = rootRoute(); Object.keys(shown).forEach((k) => delete shown[k]); save(); lastKey = ''; render(); }
};

/* быстрый демо-профиль, чтобы сразу смотреть вкладки */
function demoProfile() {
  S.profile = { grade: '10', city: 'Алматы', subjects: ['math', 'inf', 'eng'], money: 'grant', ent: null };
  S.vibe = { i: VQ.length - 1, a: VQ.map((q) => { const k = q.options.findIndex((o) => o.archetype === 'starter'); return k >= 0 ? k : 0; }), ord: [] };
  S.cards = {}; CARDS.forEach((c) => { S.cards[c.id] = { E: 2, I: 2, A: 1, C: 1, S: 0, R: 0 }[c.type]; });
  S.ob = { step: 'done', i: 0 }; S.first = { dir: dirRank()[0].id, pick: 0, fit: 1 }; S.m0 = { d: today(), arch: myArch().id, dirs: dirRank().slice(0, 3).map((d) => d.id) };
  S.onboarded = true; S.xp = Math.max(S.xp, 20); S.coins = Math.max(S.coins, 50); markActive(); save();
}

/* замок смены: три выхода — завтра, за вайбы, Pro (решение 23.12). Рвём после удачного решения, место сохраняем */
function obBusy(v) { if (APP.dataset.busy) return true; APP.dataset.busy = 1; const b = APP.querySelector(`.c-panel .c-opt[data-v="${v}"]`); APP.querySelectorAll('.c-panel .c-opt').forEach((x) => { x.disabled = true; }); if (b) b.classList.add('on'); return false; }
function lockSheet(id) {
  const p = byId(PROBES, id), left = p ? p.steps.length - 1 : 4, ok = S.coins >= EXTRA_COST;
  S.locks = (S.locks || 0) + 1; ping('lock'); track('lock_shown', { what: 'probe' });
  sheet(`<p class="cap">Смена на паузе</p><p class="h2 mt4">Начало есть. Дальше ещё ${left} ${plural(left, 'решение', 'решения', 'решений')} и итог</p><p class="bs mt8" style="color:var(--text-2)">Бесплатная смена на сегодня уже была. Место сохраним.</p>
    <button class="mainbtn mt16" data-a="unlock" ${ok ? '' : 'disabled'}>${ok ? `Открыть за ${EXTRA_COST} вайбов` : `Не хватает ${EXTRA_COST - S.coins} вайбов`}</button><button class="subbtn" data-a="holdprobe">Завтра, бесплатно</button><button class="textbtn" style="display:block;margin:4px auto 0" data-a="lockpro">Смены без лимита — в Pro</button>`);
}

/* шит */
function sheet(inner, cls) {
  closeSheet();
  const s = document.createElement('div'); s.className = 'scrim'; s.innerHTML = `<div class="sheet ${cls || ''}" role="dialog" aria-modal="true"><div class="grab"></div>${inner}</div>`;
  s.addEventListener('click', (e) => { if (e.target === s) closeSheet(); });
  APP.appendChild(s);
}
function closeSheet() { const s = APP.querySelector('.scrim'); if (s) s.remove(); }

/* делегирование кликов */
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="http"]');
  if (link) { if (IN_TG) { e.preventDefault(); try { /^https:\/\/t\.me\//.test(link.href) ? TG.openTelegramLink(link.href) : TG.openLink(link.href); } catch (err) { window.open(link.href, '_blank'); } } return; }
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const f = A[b.dataset.a]; if (!f) return;
  e.preventDefault(); f(b.dataset.v);
});
/* поиск вузов: обновляем только список, чтобы поле не теряло фокус */
document.addEventListener('input', (e) => {
  if (e.target.id === 'pf-what' || e.target.id === 'pf-learn') { const w = document.getElementById('pf-what'), l = document.getElementById('pf-learn'), g = document.getElementById('pf-go'), er = document.getElementById('pf-err'); if (g) g.disabled = words(w && w.value) < 5 || words(l && l.value) < 3; if (er) er.textContent = ''; return; }
  if (e.target.id === 'trips' || e.target.id === 'ticket') {
    const v = Math.max(0, parseInt(String(e.target.value).replace(/\D/g, ''), 10) || 0);
    if (e.target.id === 'trips') S.moveTrips = Math.min(v, 20); else S.moveTicket = Math.min(v, 1000000);
    save(); const o = document.getElementById('calcout'), c = byId(LIV_CITIES(), S.route.p.id) || LIV_CITIES()[0]; if (o && c) o.innerHTML = calcHTML(c);
    return;
  }
  if (e.target.id === 'plus') {
    S.radarPlus = Math.max(0, Math.min(30, parseInt(e.target.value, 10) || 0)); save();
    const l = document.getElementById('radarlist'), v = document.getElementById('plusv'); if (l) l.innerHTML = radarLists(); if (v) v.innerHTML = plusText();
    return;
  }
  if (e.target.id !== 'uq') return;
  S.uniQ = e.target.value; save(); const box = document.getElementById('unilist'); if (box) box.innerHTML = uniListHTML();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.target.id === 'ent' || e.target.id === 'code')) { e.preventDefault(); (e.target.id === 'ent' ? A.ent : A.giftok)(); }
});

/* тема */
function applyTheme() {
  let t = S.theme;
  if (IN_TG) t = TG.colorScheme;
  if (!t) t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
}
if (IN_TG) {
  try {
    TG.ready(); TG.expand(); if (TG.disableVerticalSwipes) TG.disableVerticalSwipes();
    TG.onEvent('themeChanged', () => { applyTheme(); render(); });
    TG.BackButton.onClick(goBack);
  } catch (e) {}
}
applyTheme();
/* пришёл по ссылке друга: ?duo=… (браузер, кнопка бота) или start_param (прямая ссылка на мини-приложение) */
(function duoIn() {
  let code = null;
  try { code = new URLSearchParams(location.search).get('duo'); } catch (e) {}
  if (!code && IN_TG) { try { code = TG.initDataUnsafe && TG.initDataUnsafe.start_param; } catch (e) {} }
  const f = duoParse(code); if (!f) return;
  try { const u = new URL(location.href); u.searchParams.delete('duo'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {}
  if (f.id === duoCode()) return; /* открыл свою же ссылку */
  S.friends = arr(S.friends).filter((x) => x.id !== f.id).concat([f]).slice(-20); S.duoIn = f.id; save();
  track('duo_open', { arch: f.arch });
  if (vibeDone({ a: vibeA() })) { S.back = S.onboarded ? [rootRoute()] : []; S.route = { name: 'compat', p: { id: f.id } }; save(); }
})();
/* кнопки бота: ?go=shift|ent|hold|dil|road|pro|home, ?t=1 — тестер, ?back=1 — бонус за возвращение для проверки */
let botM = '';
(function botIn() {
  let q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
  const g = q.get('go'); if (IN_TG && q.get('t') === '1' && !S.tester) { S.tester = 1; save(); }
  noteVisit(q.get('back') === '1' && (S.tester || !IN_TG)); botM = (q.get('m') || '').slice(0, 24);
  if (!g && !q.get('t')) return;
  try { const u = new URL(location.href); ['go', 't', 'back', 'm', 'v', 'k'].forEach((k) => u.searchParams.delete(k)); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {}
  const v = q.get('v') || '', k = q.get('k'), kn = k == null ? NaN : Number(k);
  /* ответ на первый вопрос теста прямо из чата: засчитываем и дальше идём со второго */
  if (g === 'v1' && !S.onboarded) { if (VQ[0] && VQ[0].options[kn] && !vibeDone(S.vibe) && !arr(S.vibe.a).length) { S.vibe = { i: 1, a: [kn], ord: [VQ[0].options.map((_, x) => x)] }; if (S.ob.step === 'vibe') S.ob.i = 1; if (S.ob.step === 'intro') { S.ob.step = 'meet'; S.startedAt = S.startedAt || Date.now(); } save(); setTimeout(() => toast('Ответ засчитан', 'check'), 700); } return; }
  if (!g || !S.onboarded) return;
  S.back = []; S.route = { name: 'app', p: { tab: g === 'road' ? 'path' : g === 'unis' ? 'unis' : 'home' } }; save();
  const run = (f) => setTimeout(f, 0), h = S.hold && byId(PROBES, S.hold.id), pr = byId(PROBES, v), p = pr && !S.probes[pr.id] ? pr : probeOfDay(), free = S.pro || !freeProbeUsed();
  if (g === 'hold' && h) run(() => A.probe(S.hold.id));
  else if (g === 'shift' || g === 'hold') {
    if (p && !S.probes[p.id] && free) run(() => { A.probe(p.id); const st = p.steps[0]; if (p === pr && S.probeRun && S.probeRun.i < 0 && arr(st.options)[kn]) { A.pstart(); A.pans(kn); } });
    else if (!entDay().done) run(() => A.trainer());
  }
  else if (g === 'ent') run(() => A.trainer());
  else if (g === 'dil') setTimeout(() => A.dilemma(), 500);
  else if (g === 'uni' && byId(UNIS, v)) run(() => A.uni(v));
  else if (g === 'redo') run(() => A['redo-vibe']());
  else if (g === 'radar') run(() => A.radar());
  else if (['pro', 'pass', 'report'].includes(g) && !ownPro()) run(() => A.paywall(g === 'pro' ? 'sub' : g));
})();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') ping('hide'); else { noteVisit(); ping('open'); } });
render();
ping('open', botM);
})();
