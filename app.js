/* VibeU — рабочий прототип мини-приложения. Ванильный JS, без сборки.
   Данные: window.VU_DATA (собирается из data/*.json скриптом build.py).
   В Telegram (позже): window.Telegram.WebApp — тема, BackButton, хаптика.
   Экономика: опыт (XP) — только за реальные дела: уровень, аватар, открывает этажи башни.
              коины — за квесты, игру, активность: строят этажи и меняются на призы партнёров. */
(function () {
'use strict';
const D = window.VU_DATA || {};
const APP = document.getElementById('app');
const TG = window.Telegram && window.Telegram.WebApp;
const IN_TG = !!(TG && TG.initData);
const KEY = 'vibeu-proto-v2';
const BOT_URL = 'https://t.me/vibeu_bot';
/* имя берём из Telegram только для приветствия на экране: никуда не отправляем и не сохраняем */
const TG_NAME = (() => { try { return IN_TG && TG.initDataUnsafe && TG.initDataUnsafe.user ? String(TG.initDataUnsafe.user.first_name || '').slice(0, 20) : ''; } catch (e) { return ''; } })();
/* слой эффектов: тосты, конфетти, коины, экран уровня — живёт вне перерисовки экрана */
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
  { name: 'низкая', hint: 'Это черновик. Пройди тест интересов — станет точнее.' },
  { name: 'средняя', hint: 'Уже неплохо. Пройди 2 пробы профессий — профиль станет точным.' },
  { name: 'высокая', hint: 'Профиль точный. Он всё равно меняется вместе с тобой.' }
];
const LEVELS = ['Новичок', 'Исследователь', 'Пробователь', 'Навигатор', 'Стратег', 'Профи', 'Легенда'];
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const TYPE_N = { news: 'Новость', event: 'Событие', deadline: 'Дедлайн', olympiad: 'Олимпиада', summer: 'Летняя школа', grant: 'Гранты' };

/* Башня карьеры: 8 этажей на направление */
const CAREERS = {
  it: { name: 'Свой IT-стартап', st: ['Первый код', 'Хакатон', 'Студент IT', 'Стажёр', 'Джун-разработчик', 'Мидл', 'Тимлид', 'Свой стартап'] },
  med: { name: 'Своя клиника', st: ['Курс первой помощи', 'Волонтёр в больнице', 'Студент-медик', 'Интерн', 'Ординатор', 'Врач', 'Заведующий отделением', 'Своя клиника'] },
  eng: { name: 'Своё конструкторское бюро', st: ['Первый прототип', 'Кружок робототехники', 'Студент-инженер', 'Практика на заводе', 'Инженер', 'Ведущий инженер', 'Главный инженер', 'Своё КБ'] },
  law: { name: 'Своя юрфирма', st: ['Школьные дебаты', 'Модель ООН', 'Студент-юрист', 'Стажёр в фирме', 'Юрист', 'Старший юрист', 'Партнёр фирмы', 'Своя юрфирма'] },
  biz: { name: 'Свой бизнес', st: ['Первая продажа', 'Школьный проект', 'Студент бизнеса', 'Стажёр', 'Менеджер', 'Руководитель', 'Директор', 'Свой бизнес'] },
  art: { name: 'Своя креативная студия', st: ['Первое портфолио', 'Первый конкурс', 'Студент-дизайнер', 'Фриланс', 'Дизайнер', 'Арт-директор', 'Своя студия', 'Своё имя — бренд'] },
  edu: { name: 'Своя школа', st: ['Помог однокласснику', 'Вожатый', 'Студент-педагог', 'Практика в школе', 'Учитель', 'Методист', 'Завуч', 'Своя школа'] },
  sci: { name: 'Своя лаборатория', st: ['Первый эксперимент', 'Олимпиада', 'Студент-исследователь', 'Лаборант', 'Младший научный', 'Учёный', 'Руководитель лаборатории', 'Своё открытие'] }
};
const FLOOR_COST = [20, 40, 60, 90, 120, 160, 200, 260];
const FLOOR_LEVEL = [1, 1, 2, 2, 3, 3, 4, 5];
const STAGE_YEARS = [0, 0, 1, 3, 5, 7, 10, 13];

/* Друзья и класс — пример для прототипа */
const FRIENDS = [{ id: 'ayan', name: 'Аян', arch: 'starter', sample: true }, { id: 'dana', name: 'Дана', arch: 'creator', sample: true }, { id: 'timur', name: 'Тимур', arch: 'akadem', sample: true }];
/* Вайб-дуэт: роль архетипа в команде — для названия пары («Фаундер и дизайнер»). По фану, не рекомендация */
const DUO_ROLE = { aktivist: 'организатор', starter: 'фаундер', akadem: 'аналитик', creator: 'дизайнер', sport: 'капитан', global: 'дипломат', chill: 'медиатор' };
/* Ссылка дуэта: duo_<архетип>_<3 направления>_<имя в base64url>. Только то, что видно в карточке, — без ответов теста.
   Telegram пропускает в start-параметре до 64 символов [A-Za-z0-9_-] */
const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => { try { return decodeURIComponent(escape(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')))); } catch (e) { return ''; } };

/* аналитика: события копим в S.ev; когда у бота появится приёмник, укажем EVENT_URL — уйдут туда без имени и контактов */
const EVENT_URL = null;
function track(n, p) {
  try {
    if (!S.uid) S.uid = Math.random().toString(36).slice(2, 10);
    const e = { t: Date.now(), n, p: p || null };
    S.ev = (Array.isArray(S.ev) ? S.ev : []).concat([e]).slice(-300); save();
    if (EVENT_URL && navigator.sendBeacon) navigator.sendBeacon(EVENT_URL, JSON.stringify(Object.assign({ uid: S.uid }, e)));
  } catch (err) { /* аналитика не должна ломать приложение */ }
}
const CLASSMIX = { aktivist: 5, starter: 3, akadem: 6, creator: 4, sport: 4, global: 2, chill: 4 };

/* Призы — за коины */
const PRIZES = [
  { id: 'stick', name: 'Стикерпак VibeU в Telegram', price: 50, by: 'VibeU' },
  { id: 'ielts', name: 'Пробный урок IELTS', price: 150, by: 'Школа английского', sample: true },
  { id: 'ent', name: 'Скидка 20% на курс подготовки к ЕНТ', price: 200, by: 'Центр подготовки к ЕНТ', sample: true },
  { id: 'merch', name: 'Мерч и экскурсия по кампусу', price: 250, by: 'Вуз-партнёр', sample: true },
  { id: 'tour', name: 'Экскурсия в офис IT-компании', price: 300, by: 'IT-компания', sample: true },
  { id: 'consult', name: '15 минут с карьерным консультантом', price: 400, by: 'VibeU' }
];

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
const coin = (n) => `<span class="coinv"><span class="coin">${coinSvg}</span>${n}</span>`;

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
    v: 3, theme: null, route: { name: 'bot', p: {} }, back: [], onboarded: false, startedAt: null,
    profile: { grade: null, city: null, subjects: [], money: null, ent: null },
    vibe: { i: 0, a: [], ord: [] }, swipe: { i: 0, likes: [], dislikes: [] }, interests: { i: 0, a: [] },
    snap: {}, paid: {},
    probes: {}, probeRun: null, probeDay: {}, pod: {}, road: {}, proof: {}, custom: [], favs: [], follow: [], umatch: { likes: [], skips: [], done: false }, seen: {},
    xp: 0, coins: 0, floors: 0, careerDir: null, gameDay: {}, gameBest: 0,
    quests: {}, qrun: null, badges: {}, days: {}, prizes: {}, compared: false, rankBefore: null,
    pro: false, proPlan: null, notify: null, daily: {}, chat: [], dirFilter: null, uniTab: 'for', uniCity: null, uniQ: '',
    feedF: 'my', questF: 'all', roadGrade: null, payPick: 'sub'
  };
}
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = fresh(); }
/* миграция старых сохранений: всё, что уже сделано, считаем оплаченным — награда выдаётся один раз */
if (!S.paid || typeof S.paid !== 'object') S.paid = {};
if (!S.snap || typeof S.snap !== 'object') S.snap = {};
if (!S.proof || typeof S.proof !== 'object') S.proof = {};
if (S.v !== 3) { Object.keys(S.road || {}).forEach((id) => { S.paid['road:' + id] = 1; }); if (S.onboarded) S.paid.start = 1; S.probeRun = null; S.v = 3; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ---------------- утилиты ---------------- */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* служебные пометки авторов «[проверить …]» школьнику не показываем */
const clean = (s) => String(s == null ? '' : s).replace(/\s*\[проверить[^\]]*\]/gi, '').replace(/\s+([.,;:!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
const escc = (s) => esc(clean(s));
const arr = (x) => Array.isArray(x) ? x : [];
const T = D.tests || {};
const VQ = arr(T.vibe && T.vibe.questions);
const ARCH = arr(T.vibe && T.vibe.archetypes);
const SW = arr(T.swipes && T.swipes.cards);
const IQ = arr(T.interests && T.interests.questions);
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
const low1 = (s) => s ? s[0].toLowerCase() + s.slice(1) : '';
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
/* коины летят к счётчику, если он есть на экране */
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
function copy(text) { try { navigator.clipboard.writeText(text); } catch (e) {} }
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
const swipeS = () => (S.swipe.i >= SW.length || !S.snap.swipe) ? S.swipe : S.snap.swipe;
const intFull = (a) => IQ.length > 0 && arr(a).filter((x) => x != null).length >= IQ.length;
const intA = () => (intFull(S.interests.a) || !S.snap.int) ? S.interests.a : S.snap.int;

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
  intA().forEach((v, i) => { const q = IQ[i]; if (!q || v == null) return; r[q.type] += v; n[q.type] += 2; });
  Object.keys(r).forEach((k) => { r[k] = n[k] ? r[k] / n[k] : 0; });
  return r;
}
const interestsDone = () => intFull(intA());
function dirRank() {
  const sc = {}; DIRS.forEach((d) => { sc[d.id] = 0; });
  const a = myArch(); if (a && a.directions) Object.entries(a.directions).forEach(([k, v]) => { if (k in sc) sc[k] += v * 2; });
  const sw = swipeS();
  /* у направлений разное число карточек (у «Образования» две, у остальных три) — выравниваем вес */
  const swN = {}; SW.forEach((c) => arr(c.directions).forEach((k) => { swN[k] = (swN[k] || 0) + 1; })); const swMax = Math.max(1, ...Object.values(swN));
  const swW = (k) => swMax / (swN[k] || swMax);
  sw.likes.forEach((id) => { const c = byId(SW, id); c && arr(c.directions).forEach((k) => { if (k in sc) sc[k] += swW(k); }); });
  sw.dislikes.forEach((id) => { const c = byId(SW, id); c && arr(c.directions).forEach((k) => { if (k in sc) sc[k] -= 0.4 * swW(k); }); });
  S.profile.subjects.forEach((sid) => { const s = byId(SUBJECTS, sid); s && s.d.forEach((k) => { if (k in sc) sc[k] += 0.5; }); });
  if (interestsDone()) {
    const r = riasec();
    DIRS.forEach((d) => { const w = d.riasec || {}; let s = 0, t = 0; Object.keys(r).forEach((k) => { s += r[k] * (w[k] || 0); t += (w[k] || 0); }); sc[d.id] += t ? 3 * s / t : 0; });
  }
  Object.keys(S.probes).forEach((pid) => { const pr = byId(PROBES, pid); const pf = pr && byId(PROFS, pr.profession); if (pf && pf.direction in sc) sc[pf.direction] += 0.8; });
  return DIRS.map((d) => ({ d, s: sc[d.id] })).sort((x, y) => y.s - x.s).map((x) => x.d);
}
function accLevel() {
  const sw = swipeS(); if (!sw.likes.length && !sw.dislikes.length) return 1;
  if (!interestsDone()) return 1;
  return Object.keys(S.probes).length >= 2 ? 3 : 2;
}
const level = () => 1 + Math.floor(S.xp / 100);
const levelName = () => LEVELS[Math.min(level() - 1, LEVELS.length - 1)];
const sphere = () => { const r = dirRank(); return r[0] ? r[0].id : 'it'; };
const myAva = (bg) => avatar(myArch().id, sphere(), bg, level());
/* что открывает уровень: этажи башни и детали аватара */
const LVL_PERK = { 2: 'Узор на фоне аватара', 3: 'Звезда на одежде аватара', 4: 'Рамка аватара', 5: 'Последний этаж башни' };
function lvlUp(before) {
  const now = level(); if (now <= before) return;
  setTimeout(() => {
    const floors = FLOOR_LEVEL.map((l, i) => l > before && l <= now ? i + 1 : 0).filter(Boolean);
    const perks = []; for (let l = before + 1; l <= now; l++) if (LVL_PERK[l]) perks.push(LVL_PERK[l]);
    if (floors.length) perks.push(`Этаж${floors.length > 1 ? 'и' : ''} башни: ${floors.join(', ')}`);
    const el = document.createElement('div'); el.className = 'lvlup';
    el.innerHTML = `<div class="lvlcard"><p class="cap">Новый уровень</p><div class="ava-xl pop">${myAva('lime')}</div><p class="display mt12">${now}</p><p class="h3">${esc(levelName())}</p>
      ${perks.length ? `<ul class="lvlperks">${perks.map((x) => `<li>${ic('check', 3)}<span>${esc(x)}</span></li>`).join('')}</ul>` : ''}<button class="mainbtn mt16" data-a="lvlok">Дальше</button></div>`;
    FX.querySelectorAll('.lvlup').forEach((x) => x.remove()); FX.appendChild(el); confetti(); haptic('ok');
  }, 1200);
}
function reward(xp, coins, why) {
  const lv = level();
  S.xp += xp || 0; S.coins += coins || 0; markActive(); save();
  const parts = []; if (xp) parts.push(`+${xp} опыта`); if (coins) parts.push(`+${coins} ${plural(coins, 'коин', 'коина', 'коинов')}`);
  if (parts.length) toast(parts.join(' · ') + (why ? ' · ' + why : ''), coins ? 'coin' : 'bolt');
  if (coins) setTimeout(() => flyCoins(coins), 80);
  lvlUp(lv);
}
/* награда за дело выдаётся один раз: повторная отметка шага или пересдача теста коины не накручивает */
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
/* совпадение вайба 0–1. Вес архетипа = желаемый уровень блока. Недобор по важному блоку — минус,
   «больше, чем нужно» — почти не минус. Нагрузка — в обе стороны: у вуза 5 = лёгкая, у архетипа load высокий = готов к серьёзной */
function vibeFit(u) {
  /* нет оценок вуза (до анкеты студентов, решение 15.12) — null: «нет данных», в сортировке не участвует */
  if (!u.vibe || !VIBE7.some(([k]) => u.vibe[k])) return null;
  const w = myArch().vibe || {}; let P = 0, I = 0;
  VIBE7.forEach(([k]) => {
    const wk = w[k] == null ? 0.5 : w[k], x = (((u.vibe && u.vibe[k]) || 3) - 1) / 4; let pen, imp;
    if (k === 'load') { pen = Math.abs(1 - wk - x); imp = 0.8; } else { const g = wk - x; pen = g > 0 ? g : -g * 0.2; imp = 0.3 + wk; }
    P += pen * imp; I += imp;
  });
  return I ? 1 - P / I : 0.8;
}
/* в чём совпали: блоки, важные для архетипа, где у вуза 4–5 */
function vibeWhy(u) {
  const w = myArch().vibe || {};
  return VIBE7.filter(([k]) => { const v = (u.vibe && u.vibe[k]) || 0, want = k === 'load' ? 1 - (w[k] == null ? 0.5 : w[k]) : (w[k] || 0); return want >= 0.7 && v >= 4; }).map(([, n]) => n.toLowerCase()).slice(0, 2);
}
function uniMatch(u, only) {
  const top = dirRank().slice(0, 3).map((d) => d.id), dirs = only ? [only] : top;
  let di = -1, sp = null;
  for (let i = 0; i < dirs.length && di < 0; i++) { const x = uniSpecs(u, dirs[i]); if (x.ok) { di = i; sp = x; } }
  const dir = di >= 0 ? dirs[di] : arr(u.directions)[0];
  return {
    u, dir, dirOk: di >= 0, di: di < 0 ? 9 : only ? Math.max(0, top.indexOf(only)) : di, progs: sp ? sp.progs : [],
    vibe: vibeFit(u), why: vibeWhy(u),
    stop: S.profile.money === 'grant' && u.grant === false ? 1 : 0, /* нужен грант, а грантов нет — в конец */
    far: tier(u) === 3 && S.profile.city !== u.city ? 1 : 0 /* основатель 13.12: региональные — в конце, если ты не из этого города */
  };
}
/* есть ли у вузов оценки вайба (до анкеты студентов — нет, решение 15.12) */
const vibeData = () => UNIS.some((u) => u.vibe && VIBE7.some(([k]) => u.vibe[k]));
const vibeWord = (v) => v == null ? 'нет данных' : v >= 0.87 ? 'высокий' : v >= 0.8 ? 'средний' : 'низкий';
const vibeOk = (v) => v != null && v >= 0.8;
/* Основатель 13.12: сначала вузы, которые на слуху; региональные (tier 3) — в конце списка */
const tier = (u) => u.tier || 1;
/* Платное продвижение («Партнёр») — первое в своей группе и всегда помечено. Фильтр по специальностям не обходит:
   нет нужных специальностей — платный вуз в «Для тебя» не попадает. Сейчас META — пример для презентации */
const promo = (u) => !!(u && u.promo);
const byVibe = (a, b) => promo(b.u) - promo(a.u) || a.stop - b.stop || a.far - b.far || b.vibe - a.vibe;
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
    let pick = null; for (let k = 0; k < n; k++) { const p = PROBES[(dayIdx() + k) % n]; if (!S.probes[p.id]) { pick = p; break; } }
    S.pod[t] = (pick || PROBES[dayIdx() % n]).id;
  }
  return byId(PROBES, S.pod[t]);
}
const freeProbeUsed = () => (S.probeDay[today()] || 0) >= 1;
function untilMidnight() { const n = new Date(); const m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.floor((m - n) / 1000); return [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map((x) => String(x).padStart(2, '0')).join(':'); }

/* квесты дня */
function dailyQuests() {
  const d = S.daily[today()] || {};
  return [
    { id: 'probe', n: 'Пройди пробу дня', r: '+30 опыта', done: (S.probeDay[today()] || 0) > 0, a: 'pod' },
    { id: 'dil', n: 'Ответь на дилемму дня', r: '+10 коинов', done: !!d.dil, a: 'scrollto', v: 'dil' },
    { id: 'news', n: 'Загляни в новости своих вузов', r: '+10 коинов', done: !!d.news, a: 'digest' }
  ];
}
function checkDailyBonus() {
  const d = S.daily[today()] || (S.daily[today()] = {});
  if (!d.bonus && dailyQuests().every((q) => q.done)) { d.bonus = 1; S.coins += 30; save(); setTimeout(() => { confetti(); toast('Все дела дня закрыты · +30 коинов', 'coin'); flyCoins(30); render(); }, 900); }
}
function dailyNews() { const d = S.daily[today()] || (S.daily[today()] = {}); if (!d.news) { d.news = 1; S.coins += 10; markActive(); save(); setTimeout(() => toast('+10 коинов · новости дня', 'coin'), 300); checkDailyBonus(); } }

/* значки */
const BADGES = [
  ['start', 'Первый шаг', 'Прошёл первый вход', () => S.onboarded],
  ['probe1', 'Пробник', 'Первая проба профессии', () => Object.keys(S.probes).length >= 1],
  ['coll5', 'Коллекционер', 'Открой 5 профессий', () => collCount() >= 5],
  ['int', 'Свой вайб', 'Тест интересов', () => interestsDone()],
  ['follow3', 'Следопыт', 'Следи за 3 вузами', () => S.follow.length >= 3],
  ['friend', 'Командный', 'Сравни вайб с другом', () => !!S.compared],
  ['quest', 'В поле', 'Выполни квест', () => Object.values(S.quests).some((q) => q && q.done)],
  ['floor3', 'Строитель', 'Построй 3 этажа башни', () => S.floors >= 3],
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

/* башня карьеры */
const careerDir = () => S.careerDir || sphere();
const career = () => CAREERS[careerDir()] || CAREERS.it;
function gradYear() { const g = Number(S.profile.grade) || 10; const now = new Date(); const sy = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1; return sy + (12 - g); }
const stageYear = (i) => i < 2 ? new Date().getFullYear() + i : gradYear() + STAGE_YEARS[i] - 1;
function towerHTML(mini) {
  const c = career(), n = S.floors, out = [];
  c.st.forEach((name, i) => {
    if (i < n) { if (mini && i < n - 4) return; out.push(`<div class="floor built ${justBuilt && i === n - 1 ? 'fresh' : ''}"><span class="fw">${'<i></i>'.repeat(mini ? 3 : 5)}</span>${mini ? '' : `<span class="fl"><b>${i + 1}. ${esc(name)}</b><small>≈ ${stageYear(i)}</small></span><span class="fi">${ic(careerDir())}</span>`}</div>`); }
    else if (i === n && !mini) {
      const ok = level() >= FLOOR_LEVEL[i], money = S.coins >= FLOOR_COST[i];
      out.push(`<div class="floor next"><span class="fl"><b>${i + 1}. ${esc(name)}</b><small>${ok ? '✓' : ic('lock')} уровень ${FLOOR_LEVEL[i]} · ${money ? '✓' : ''} ${FLOOR_COST[i]} коинов</small></span><button class="minibtn ${ok && money ? 'go' : ''}" data-a="build">${ok && money ? 'Построить' : 'Нужно ещё'}</button></div>`);
    }
  });
  out.reverse();
  const roof = n >= c.st.length ? `<div class="roof">${starSvg(3)}</div>` : n ? '<div class="crane"></div>' : '';
  const empty = !n ? `<div class="plot">${mini ? 'фундамент' : 'Здесь вырастет твоя башня'}</div>` : '';
  return `<div class="tower ${mini ? 'mini' : ''}">${roof}<div class="bld">${out.join('')}</div>${empty}<div class="ground"></div></div>`;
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
  const liked = swipeS().likes.map((id) => byId(SW, id)).filter((c) => c && arr(c.directions).includes(p.direction)).slice(0, 2);
  if (liked.length) out.push(`Ты сам отметил: ${liked.map((c) => '«' + c.text + '»').join(' и ')}. Это прямо про это направление.`);
  const subj = S.profile.subjects.map((id) => byId(SUBJECTS, id)).filter((s) => s && s.d.includes(p.direction)).map((s) => s.n);
  if (subj.length) out.push(`Твои любимые предметы — ${subj.join(', ')} — здесь профильные.`);
  if (interestsDone()) { const r = riasec(); const w = d.riasec || {}; const k = Object.keys(r).sort((x, y) => r[y] * (w[y] || 0) - r[x] * (w[x] || 0))[0]; const t = byId(ITYPES, k); if (t) out.push(`По тесту интересов в тебе сильный «${t.name}» — в этой работе он нужен каждый день.`); }
  else out.push('Пройди тест интересов — разбор станет точнее.');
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
  if (ev && evU) L.push({ id: 'event-' + ev.id, kind: 'vibeu', icon: 'cal', title: `Сходи: ${ev.title}`, time: 'до ' + fmtDate(ev.eventDate), desc: ev.text, steps: ['Запишись, если нужна регистрация', 'Сходи и задай один вопрос преподавателю или студенту', 'Вернись и сдай мини-тест про вуз'], check: { type: 'quiz', qs: () => uniQuiz(evU), pass: 2 }, xp: 60, coins: 80 });
  L.push({ id: 'student', kind: 'vibeu', icon: 'people', title: 'Спроси студента', time: 'за неделю', desc: 'Найди студента вуза из своего шортлиста: знакомые, старшие братья и сёстры, соцсети вуза. Задай три вопроса и запиши ответы.', steps: ['Что удивило на первом курсе?', 'Сколько часов в неделю реально уходит на учёбу?', 'Что бы ты выбрал(а) на моём месте?'], check: { type: 'text', ph: ['Ответ на вопрос 1', 'Ответ на вопрос 2', 'Ответ на вопрос 3'] }, xp: 40, coins: 50 });
  L.push({ id: 'probes3', kind: 'vibeu', icon: 'play', title: 'Неделя профессий: 3 пробы', time: 'за неделю', desc: 'Пройди 3 пробы профессий — и посмотри, как сдвинется твой топ направлений.', check: { type: 'auto', fn: () => Object.keys(S.probes).length >= 3, prog: () => Math.min(3, Object.keys(S.probes).length) + ' / 3', go: ['Пройти пробу', 'tab', 'profs'] }, xp: 60, coins: 80 });
  L.push({ id: 'mock', kind: 'vibeu', icon: 'doc', title: 'Первый пробник ЕНТ', time: 'в этом месяце', desc: 'Напиши пробное ЕНТ — в школе, в центре подготовки или онлайн — и введи балл. Покажем шансы на грант в твоих вузах.', check: { type: 'auto', fn: () => !!S.profile.ent, prog: () => S.profile.ent ? 'балл введён' : 'балл не введён', go: ['Ввести балл пробника', 'tab', 'unis'] }, xp: 50, coins: 60 });
  L.push({ id: 'p-ent', kind: 'partner', partner: 'Центр подготовки к ЕНТ', icon: 'doc', title: 'Мини-пробник: 3 задачи по математике', time: '5 минут', desc: 'Разминка перед настоящим пробником. Реши 3 задачи — центр-партнёр подарит скидку на курс.', check: { type: 'quiz', qs: () => MATH_Q, pass: 2 }, xp: 20, coins: 40, prize: 'Скидка 20% на курс ЕНТ' });
  L.push({ id: 'p-ielts', kind: 'partner', partner: 'Школа английского', icon: 'globe', title: 'Экспресс-тест английского', time: '3 минуты', desc: '5 вопросов — и ориентир по уровню. Точный уровень покажет школа на пробном уроке.', check: { type: 'quiz', qs: () => ENG_Q, pass: 3 }, xp: 20, coins: 40, prize: 'Пробный урок IELTS' });
  L.push({ id: 'p-it', kind: 'partner', partner: 'IT-компания', icon: 'it', title: 'Страница о себе за выходные', time: 'выходные', desc: 'Сделай простую страницу о себе — на конструкторе сайтов или кодом — и пришли ссылку. Авторов лучших работ компания позовёт на экскурсию в офис.', check: { type: 'text', ph: ['Ссылка на твой проект'] }, xp: 80, coins: 100, prize: 'Экскурсия в IT-офис' });
  L.push({ id: 'p-uni', kind: 'partner', partner: 'Вуз-партнёр', icon: 'uni', title: 'Найди 3 факта о студжизни', time: 'за неделю', desc: 'Изучи соцсети вуза-партнёра и найди 3 факта о студенческой жизни: клубы, ивенты, общежитие.', check: { type: 'text', ph: ['Факт 1', 'Факт 2', 'Факт 3'] }, xp: 30, coins: 50, prize: 'Мерч вуза' });
  return L;
}
const qstate = (q) => S.quests[q.id] || {};
const questDone = (q) => !!qstate(q).done;

/* ---------------- навигация ---------------- */
let lastKey = '', navDir = '';
const rootRoute = () => S.onboarded ? { name: 'app', p: { tab: 'home' } } : { name: IN_TG ? 'intro' : 'bot', p: {} };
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
const journey = (n) => `<div class="journey" aria-label="Шаг ${n} из 4">${[1, 2, 3, 4].map((k) => `<div class="${k <= n ? 'on' : ''}"></div>`).join('')}</div>`;
const accBars = (l) => `<span class="acc" aria-hidden="true">${[1, 2, 3].map((k) => `<i class="${k <= l ? 'on' : ''}"></i>`).join('')}</span>`;
const prog = (i, n) => `<div class="prog"><div class="bar"><i style="width:${Math.round(i / n * 100)}%"></i></div><span class="cap">${i} / ${n}</span></div>`;
const coinPill = (cls) => `<span class="streak coinpill ${cls || ''}" data-cnt="coins" data-to="${S.coins}"><span class="coin">${coinSvg}</span><span class="cntv">${S.coins}</span></span>`;
const partnerTag = (sample) => `<span class="partner">Партнёр${sample ? ' · пример' : ''}</span>`;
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
  return `<div class="ph" ${big ? 'style="aspect-ratio:4/3"' : ''}><span class="phs">${starSvg(2.5)}</span><span class="phn">${esc(u.short || u.name)}</span>${ph}${big ? '' : uniLogo(u, 'onph')}${link ? `<button class="phlink" data-a="uni" data-v="${u.id}" aria-label="Открыть ${esc(u.short || u.name)}"></button>` : ''}
  <button class="fav ${fav ? 'on' : ''}" data-a="fav" data-v="${u.id}" aria-label="${fav ? 'Убрать из шортлиста' : 'В шортлист'}">${ic('heart')}</button></div>`;
}
function uniCard(m) {
  const u = m.u, ch = chance(u, m.dir), dir = byId(DIRS, m.dir);
  return `<div class="uni">${uniPhoto(u, false, true)}
  <button class="ub" style="display:block;width:100%;text-align:left" data-a="uni" data-v="${u.id}">
    ${promo(u) ? `<p style="margin-bottom:6px">${partnerTag(true)}</p>` : ''}<p class="lbl">${esc(u.name)}</p>${UT[u.id] && UT[u.id].tagline ? `<p class="bs mt4">${esc(UT[u.id].tagline)}</p>` : ''}<p class="cap mt4">${esc(u.city)} · ${esc(u.type || '')}</p>
    <div class="match">
      <span class="mt ${m.dirOk ? 'ok' : ''}">${ic(m.dir || 'uni')} ${esc(dir ? dir.name : 'Направление')}</span>
      <span class="mt ${vibeOk(m.vibe) ? 'ok' : ''}">Вайб: ${vibeWord(m.vibe)}</span>
      <span class="mt ${ch ? ch.cls : ''}">${ch ? 'Грант: ' + ch.w : 'Грант: введи балл'}</span>${u.dorm ? '<span class="mt">Общага</span>' : ''}
    </div>${progLine(m)}${m.why.length ? `<p class="cap mt4">Совпадает по вайбу: ${esc(m.why.join(', '))}</p>` : ''}</button></div>`;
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
      больше 3 шагов в день не засчитываем. Без отчёта — ни опыта, ни коинов. */
const testsDone = () => vibeDone({ a: vibeA() }) && swipeS().likes.length + swipeS().dislikes.length >= SW.length && interestsDone();
const ROAD_AUTO = {
  r9_gen_1: { ok: testsDone, how: 'Засчитаем сами, когда пройдёшь все 3 теста', a: 'tab', v: 'path', go: 'Пройди тесты внизу «Моего пути»' },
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
    const rew = S.paid['road:' + t.id] ? (done ? (pr ? 'сдано · в карьерном паспорте' : 'сделано') : 'награда уже получена') : `+${t.xp || 10} опыта · +15 коинов${au ? '' : ' · +10 за фото'}`;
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
    <label class="pfphoto mt12" for="pf-img">${ic('share', 2)}<span><b>Фото или скрин</b> — по желанию, +10 коинов</span><input id="pf-img" type="file" accept="image/*" hidden></label>
    <img id="pf-prev" class="pfimg mt8" alt="" hidden>
    <p class="cap mt8">Фото видишь только ты. Лицо не нужно — подойдёт сертификат, результат, место.</p>
    <p class="pferr mt8" id="pf-err" aria-live="polite"></p>
    <button class="mainbtn mt12" data-a="proof" data-v="${t.id}" id="pf-go" disabled>Сдать шаг</button>`);
  const f = document.getElementById('pf-img');
  if (f) f.addEventListener('change', () => { const file = f.files && f.files[0]; if (!file) return; const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 480 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); const url = cv.toDataURL('image/jpeg', 0.7), pv = document.getElementById('pf-prev'); if (pv) { pv.src = url; pv.hidden = false; pv.dataset.url = url; } }; im.src = rd.result; }; rd.readAsDataURL(file); });
}
function newsItem(n) {
  const u = byId(UNIS, n.uni) || {};
  const when = n.eventDate ? fmtDate(n.eventDate) : fmtDate(n.date);
  return `<button class="news" data-a="news" data-v="${n.id}">${uniLogo(u)}<span class="grow"><span class="cap" style="display:block">${esc(TYPE_N[n.type] || 'Новость')} · ${when}${n.place ? ' · ' + esc(n.place) : ''}</span><span class="lbl" style="display:block;margin-top:4px">${esc(n.title)}</span></span></button>`;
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
    const need = S.floors < 8 ? FLOOR_COST[S.floors] - S.coins : 0;
    const msgs = later ? [
      ['day', 'Понедельник'],
      ['in', `<b>Дайджест недели</b>\n${up ? up + ' событ. в твоих вузах' : 'Новости твоих вузов'} (${follow.map((u) => esc(u.short || u.name)).join(', ')}), новая проба профессии и квест «Разведка кампуса».`, ['Открыть дайджест', 'digest']],
      ...fn.map((n) => ['in', `<b>${esc((byId(UNIS, n.uni) || {}).short || '')}</b>: ${esc(n.title)}${n.eventDate ? '\nКогда: ' + fmtDate(n.eventDate) : ''}`, ['Подробнее', 'news:' + n.id]]),
      ['day', 'Сегодня'],
      ['in', 'Проба дня открылась: «' + esc((probeOfDay() || {}).title || 'день из жизни профессии') + '». 3 минуты.', ['Пройти пробу', 'tab:home']],
      ['in', need > 0 ? `Ещё ${need} коинов — и построишь новый этаж башни «${esc(career().name)}».` : `Коинов хватает на новый этаж башни «${esc(career().name)}». Заходи строить.`, ['К башне', 'tower']],
      ['in', 'Шаг плана на эту неделю: «' + escc((roadItems(S.profile.grade || '10').find((t) => !S.road[t.id]) || {}).title || 'первый шаг дорожной карты') + '».', ['Открыть план', 'tab:path']],
      ['in', 'Уведомления можно выключить в любой момент: /settings']
    ] : [
      ['day', 'Сегодня'],
      ['out', '/start'],
      ['in', 'Йоу. Я <b>VibeU</b> — навигатор будущего для 9–11 классов.\n\nЗа 10 минут разберёмся:\n· кто ты по вайбу\n· кем тебе зайдёт работать\n· куда поступать\n· что делать уже сейчас\n\nА дальше — квесты, башня карьеры, мини-игра и новости твоих вузов. Без скучных анкет.']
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
  free: 'Да. Результат, профиль, план, квесты, башня, игра и новости вузов — бесплатно. Pro — для тех, кто хочет понять, как дойти до цели: полный разбор «почему тебе», все пробы сразу, все вузы под тебя и сравнение.',
  who: 'Мы делаем то, чего не хватало нам в 10 классе: честный навигатор без давления. Результаты — ориентир, а не приговор. Твои контакты никому не продаём и вузам не передаём.',
  '/terms': 'Условия: VibeU даёт ориентиры, а не гарантии поступления. Подписка — 360 Stars на 30 дней, отменить можно в любой момент. Полный текст — по ссылке в приложении.',
  '/paysupport': 'Проблема с оплатой? Напиши сюда, что случилось, — ответим в течение суток. Если что-то пошло не так по нашей вине, вернём Stars.',
  '/help': 'Команды: /start — открыть VibeU, /terms — условия, /paysupport — помощь с оплатой, /settings — уведомления.',
  '/settings': 'Уведомления включены. Присылаю дайджест вузов раз в неделю, шаги плана и пробу дня — не чаще раза в день.'
};

/* Интро — вау-экран */
SCREENS.intro = {
  render() {
    return {
      surface: 'lime', close: true,
      html: `<div class="intro"><span class="bigstar">${starSvg(2.2)}</span>
        <span class="mark" role="img" aria-label="vibeU*"></span>
        <div class="qs" aria-label="Знакомые вопросы">
          <span class="q">Кем стать?</span><span class="q">Куда поступать?</span><span class="q">Пройду на грант?</span><span class="q">А если не моё?</span>
        </div>
        <div class="promise"><p class="display">Разберёмся<br>за 10 минут.</p><p class="what">VibeU — навигатор для 9–11 классов. Узнаешь свой вайб, примеришь профессии, увидишь вузы под себя и получишь план по своему классу.</p></div>
        <div class="steps4">
          <div class="step4"><span class="num">1</span><b>Кто я</b><span>3 мин</span></div>
          <div class="step4"><span class="num">2</span><b>Кем стать</b><span>3 мин</span></div>
          <div class="step4"><span class="num">3</span><b>Куда поступать</b><span>2 мин</span></div>
          <div class="step4"><span class="num">4</span><b>Что делать сейчас</b><span>1 мин</span></div>
        </div>
        <p class="trust">Бесплатно · без регистрации · без скучных анкет</p>
        ${S.duoIn && friendBy(S.duoIn) ? `<p class="duoin mt12">${ic('send')} ${esc(friendName(friendBy(S.duoIn)))} зовёт сравнить вайбы — после теста увидишь ваш дуэт</p>` : ''}</div>`,
      foot: `<div class="late"><button class="mainbtn" data-a="startflow">Погнали</button></div>`
    };
  }
};

/* Знакомство */
SCREENS.meet = {
  render() {
    const pr = S.profile;
    const ok = pr.grade && pr.city;
    return {
      back: true,
      html: `<div class="pad {E}">${journey(0)}
        <p class="h1 mt24">Сначала познакомимся</p><p class="body mt8" style="color:var(--text-2)">30 секунд — чтобы советы были про тебя, а не про «среднего школьника».</p>
        <div><p class="sec"><span class="h3">В каком ты классе?</span></p><div class="seg">${['9', '10', '11'].map((g) => `<button class="${pr.grade === g ? 'on' : ''}" data-a="grade" data-v="${g}">${g} класс</button>`).join('')}</div></div>
        <div><p class="sec"><span class="h3">Где живёшь?</span></p><div class="chips">${CITIES.map((c) => `<button class="chip ${pr.city === c ? 'on' : ''}" data-a="city" data-v="${c}">${c}</button>`).join('')}</div></div>
        <div><p class="sec"><span class="h3">Какие предметы заходят?</span><span class="cap">до 4 · можно пропустить</span></p><div class="chips">${SUBJECTS.map((s) => `<button class="chip ${pr.subjects.includes(s.id) ? 'on' : ''}" data-a="subj" data-v="${s.id}">${s.n}</button>`).join('')}</div></div>
        <div><p class="sec"><span class="h3">Как планируешь учиться?</span><span class="cap">можно пропустить</span></p><div class="stack">
          ${[['grant', 'Только на грант'], ['any', 'Можно и платно'], ['unknown', 'Пока не обсуждали']].map(([v, n]) => `<button class="opt ${pr.money === v ? 'on' : ''}" data-a="money" data-v="${v}"><span class="ck">${ic('check', 3)}</span>${n}</button>`).join('')}
        </div></div>
        <p class="note mt16">Имя, телефон и школу не спрашиваем. Ответы хранятся на твоём устройстве.</p></div>`,
      main: { text: ok ? 'Дальше' : 'Выбери класс и город', a: 'meetdone', disabled: !ok }
    };
  }
};

/* Заставки этапов */
const STAGES = {
  1: { t: 'Кто я?', d: `${VQ.length || 12} жизненных ситуаций. Выбирай, как поступишь ты, — а не как «правильно».`, time: '3 минуты', go: 'vibe' },
  2: { t: 'Кем стать?', d: `${SW.length || 16} занятий. Свайпай вправо, если хочется попробовать, влево — если не твоё.`, time: '3 минуты', go: 'swipe' },
  3: { t: 'Куда поступать?', d: 'Подберём вузы по направлению, твоему вайбу и городу. С настоящими данными и источниками.', time: '2 минуты', go: 'unires' },
  4: { t: 'Что делать сейчас?', d: 'План на ближайшее время для твоего класса. Без воды — конкретные шаги.', time: '1 минута', go: 'roadres' }
};
SCREENS.stage = {
  render(p) {
    const s = STAGES[p.n] || STAGES[1];
    return {
      surface: 'lime', back: true, key: 'stage' + p.n,
      html: `<div class="stagehead {E}">${journey(p.n)}<p class="bigN">0${p.n}</p><p class="display mt16">${s.t}</p><p class="body mt12">${s.d}</p><span class="timepill mt24">${ic('bolt')} ${s.time}</span><span class="stagestar">${starSvg(2.2)}</span></div>`,
      main: { text: p.n === 1 ? 'Начать' : 'Поехали', a: 'stagego', v: s.go }
    };
  }
};

/* Вайб-тест: варианты перемешиваются один раз на прохождение */
SCREENS.vibe = {
  back() { if (S.vibe.i > 0) { S.vibe.i--; navDir = 'back'; save(); render(); return true; } },
  render() {
    const i = S.vibe.i, q = VQ[i]; if (!q) return SCREENS.stage.render({ n: 1 });
    const pick = S.vibe.a[i];
    S.vibe.ord = S.vibe.ord || [];
    if (!S.vibe.ord[i]) { S.vibe.ord[i] = shuffle(q.options.map((_, k) => k)); save(); }
    return {
      back: true, key: 'vibe' + i,
      html: `<div class="qwrap {E}">${prog(i + 1, VQ.length)}<p class="qtitle">${esc(q.situation)}</p>
        <div class="stack">${S.vibe.ord[i].map((k) => { const o = q.options[k]; return o ? `<button class="opt ${pick === k ? 'on' : ''}" data-a="vibeans" data-v="${k}"><span class="ck">${ic('check', 3)}</span>${esc(o.text)}</button>` : ''; }).join('')}</div>
        ${i === 0 ? '<p class="note mt16">Правильных ответов нет. Не думай долго — первый отклик самый честный.</p>' : ''}</div>`
    };
  }
};

/* Результат вайб-теста */
/* после вайб-теста: если пришёл по ссылке друга — сразу дуэт, иначе — позвать друга */
function duoCard() {
  const f = S.duoIn ? friendBy(S.duoIn) : null;
  if (f) return `<button class="procard mt16" data-a="compat" data-v="${esc(f.id)}"><span class="ava">${avatar(f.arch, friendDirs(f)[0], 'lime', 2)}</span><span class="grow"><span class="lbl" style="display:block">${esc(friendName(f))} ждёт сравнения</span><span class="cap" style="display:block;margin-top:2px;color:#9A9A94">Посмотри ваш вайб-дуэт</span></span>${ic('chev')}</button>`;
  return `<button class="procard mt16" data-a="invite"><span class="num">${ic('send')}</span><span class="grow"><span class="lbl" style="display:block">Сравни вайб с другом</span><span class="cap" style="display:block;margin-top:2px;color:#9A9A94">Он пройдёт тест за 3 минуты — и вы увидите свой дуэт</span></span>${ic('chev')}</button>`;
}
SCREENS.vibres = {
  render() {
    const a = myArch(), b = secondArch(), tie = archTie();
    return {
      surface: 'lime', back: true,
      html: `<div class="result {E}"><p class="cap" style="color:#111">Твой вайб</p><p class="display mt4">${tie && b ? `${esc(a.name)} + ${esc(b.name)}` : 'Ты — ' + esc(a.name)}</p>
        <div class="ava-xl pop">${myAva('white')}</div>
        <p class="h3 mt16">${esc(a.tagline || '')}</p><p class="body mt8">${esc(a.description || '')}</p>
        <p class="cap mt16" style="color:#111">Сильные стороны</p>
        <div class="strengths mt8">${arr(a.strengths).map((s) => `<span>${esc(s)}</span>`).join('')}</div>
        ${b ? `<p class="bs mt16">${tie ? `В тебе поровну двух вайбов. Второй — <b>${esc(b.name)}</b>: ${esc(low1(b.tagline || ''))}` : `Второй вайб — <b>${esc(b.name)}</b>. В тебе есть и то и другое.`}</p>` : ''}
        ${duoCard()}
        <p class="note mt16">Это ориентир, а не вердикт. Профиль меняется вместе с тобой.</p></div>`,
      main: S.onboarded ? { text: 'Готово', a: 'tab', v: 'path' } : { text: 'Дальше: кем стать?', a: 'stagego', v: 'stage2' },
      sub: { text: 'Поделиться в сторис', a: 'share' }
    };
  }
};

/* Свайпы — без подписей направлений, чтобы решать по занятию, а не по ярлыку */
SCREENS.swipe = {
  back() { if (S.swipe.i > 0) { S.swipe.i--; const id = SW[S.swipe.i].id; S.swipe.likes = S.swipe.likes.filter((x) => x !== id); S.swipe.dislikes = S.swipe.dislikes.filter((x) => x !== id); save(); lastKey = ''; navDir = 'back'; render(); return true; } },
  render() {
    const i = S.swipe.i, c = SW[i], n = SW[i + 1];
    if (!c) return SCREENS.stage.render({ n: 2 });
    return {
      back: true, key: 'swipe',
      html: `<div class="qwrap">${prog(i + 1, SW.length)}<p class="cap mt16">Хочешь попробовать? Свайпни или нажми кнопку</p>
        <div class="deck">${n ? `<div class="sw next"><p class="swt">${esc(n.text)}</p><div></div></div>` : ''}
          <div class="sw top" id="swcard"><span class="stamp yes">Хочу</span><span class="stamp no">Не моё</span><p class="swt">${esc(c.text)}</p><div class="swd"><span>${starSvg(2.5)}</span></div></div></div>
        <div class="swbtns"><button class="no" data-a="sw" data-v="0">${ic('close')} Не моё</button><button class="yes" data-a="sw" data-v="1">${ic('heart')} Хочу</button></div></div>`
    };
  },
  after() { bindSwipe(); }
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
      <div class="ucm"><span>${esc(u.city)}</span>${x.dirOk && dir ? `<span class="ok">${esc(dir.name)}</span>` : ''}<span>Вайб: ${vibeWord(x.vibe)}</span>${u.dorm ? '<span>Общага</span>' : ''}</div>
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
      html: `<div class="pad {E}">${S.onboarded ? '' : journey(2)}<p class="h1 ${S.onboarded ? 'mt8' : 'mt24'}">Твои 5 направлений</p>
        <div class="card mt16"><div class="row"><span class="grow lbl">Точность профиля: ${ACC[l].name}</span>${accBars(l)}</div><p class="bs mt8" style="color:var(--text-2)">${ACC[l].hint}</p></div>
        <div class="stack mt16">${top.map(dirItem).join('')}</div>
        <p class="note mt16">Это черновик, а не приговор. «Попробовал — не зашло» тоже результат.</p></div>`,
      main: S.onboarded ? { text: 'Смотреть профессии', a: 'tab', v: 'profs' } : { text: 'Дальше: куда поступать?', a: 'stagego', v: 'stage3' }
    };
  }
};

/* Первые 3 вуза */
SCREENS.unires = {
  render() {
    const d = dirRank()[0], main = d ? ranked(d.id) : [], top = main.concat(ranked().filter((m) => !main.some((x) => x.u.id === m.u.id))).slice(0, 3);
    return {
      back: true,
      html: `<div class="pad {E}">${journey(3)}<p class="h1 mt24">Первые 3 вуза для тебя</p>
        <p class="bs mt8" style="color:var(--text-2)">Отобрали вузы, где учат на «${esc(d ? d.name : '')}», ${vibeData() ? `и поставили их по совпадению с твоим вайбом «${esc(myArch().name)}»` : 'сначала те, что на слуху. Совпадение по вайбу добавим, когда соберём отзывы студентов'}. Жми на сердечко — будем присылать новости этих вузов.</p>
        <div class="stack mt16" style="gap:12px">${top.map((m) => uniCard(m)).join('')}</div>
        <div class="mt16">${scoreBox(true)}</div></div>`,
      main: { text: 'Дальше: что делать сейчас?', a: 'stagego', v: 'stage4' }
    };
  }
};

/* Дорожная карта — первые шаги */
SCREENS.roadres = {
  render() {
    const g = S.profile.grade || '10';
    const goal = { 9: 'прокачка в своём направлении', 10: 'выбор предметов ЕНТ и вузов', 11: 'поступление' }[g];
    return {
      back: true,
      html: `<div class="pad {E}">${journey(4)}<p class="h1 mt24">Твой план на ближайшее время</p><p class="bs mt8" style="color:var(--text-2)">${g} класс — ${goal}. Весь план — во вкладке «Мой путь».</p>
        <div class="mt16">${roadList(roadItems(g), 3)}</div>
        <div class="card mt8"><div class="row"><span class="pic">${ic('bell')}</span><div class="grow"><p class="lbl">Напоминать в боте?</p><p class="bs mt4" style="color:var(--text-2)">Дайджест вузов раз в неделю, шаги плана и проба дня. Не чаще раза в день.</p></div></div>
        <div class="seg mt12"><button class="${S.notify === true ? 'on' : ''}" data-a="notify" data-v="1">Да, напоминай</button><button class="${S.notify === false ? 'on' : ''}" data-a="notify" data-v="0">Не надо</button></div></div></div>`,
      main: { text: 'Готово — открыть VibeU', a: 'finish' }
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
  if (!interestsDone()) return { k: 'Следующий шаг · 3 минуты', t: 'Уточни профиль', d: `Тест интересов: ${IQ.length} занятий — и направления станут точнее.`, btn: 'Пройти тест', a: 'interests', r: '+40 опыта · +30 коинов' };
  if (S.floors === 0 && S.coins >= FLOOR_COST[0]) return { k: 'Следующий шаг · 10 секунд', t: 'Заложи первый этаж', d: `Башня «${career().name}» — твоя будущая карьера по ступеням. Коины на первый этаж уже есть.`, btn: 'К башне', a: 'tower' };
  if (pod && !S.probes[pod.id] && (S.pro || !freeProbeUsed())) return { k: 'Следующий шаг · 3 минуты', t: 'Проживи смену', d: `${pod.title}. Решения, последствия и мини-игры — проверь, твоё ли это.`, btn: 'Начать пробу', a: 'probe', v: pod.id, r: '+30 опыта · +20 коинов' };
  if (!S.profile.ent && g !== '9') return { k: 'Следующий шаг · 1 минута', t: 'Узнай шанс на грант', d: 'Введи балл пробного ЕНТ — покажем оценку по каждому вузу.', btn: 'Ввести балл', a: GR ? 'radar' : 'tab', v: 'unis' };
  if (!S.umatch.done && umDeck().length) return { k: 'Следующий шаг · 2 минуты', t: 'Собери свои вузы', d: 'Вуз-матч: листай вузы с фото — зайдёт или мимо. Мэтчи попадут в твою ленту.', btn: 'Листать вузы', a: 'umatch', r: '+20 опыта · +20 коинов' };
  const step = roadItems(g).find((t) => !S.road[t.id]);
  if (step) return { k: `Шаг плана · ${g} класс`, t: clean(step.title), d: clean(step.desc), btn: 'Открыть план', a: 'tab', v: 'path', r: `+${step.xp || 10} опыта · +15 коинов` };
  return null;
}
TABS.home = () => {
  const a = myArch(), l = accLevel();
  const dIdx = dayIdx();
  const dil = arr(DAILY.dilemmas)[dIdx % (arr(DAILY.dilemmas).length || 1)];
  const fact = arr(DAILY.facts)[dIdx % (arr(DAILY.facts).length || 1)];
  const poll = arr(DAILY.polls)[dIdx % (arr(DAILY.polls).length || 1)];
  const pod = probeOfDay(); const podDone = (S.probeDay[today()] || 0) > 0;
  const dd = S.daily[today()] || {};
  const dq = dailyQuests(), dqn = dq.filter((q) => q.done).length;
  const c = career(), n = S.floors, can = n < 8 && level() >= FLOOR_LEVEL[n] && S.coins >= FLOOR_COST[n];
  const quests = questList().filter((q) => !questDone(q)).length;
  const feed = NEWS.filter((x) => myUnis().includes(x.uni)).slice(0, 3);
  const ns = nextStep(), top = dirRank().slice(0, 3), xpIn = S.xp % 100, st = streak();
  const dilNote = dil && dd.dil ? (dd.dil === 'a' ? dil.an : dil.bn) : '';
  return {
    html: `<div class="pad home {E}">
      <div class="hello">
        <button class="ava avbtn" data-a="tab" data-v="path" aria-label="Мой путь">${myAva('lime')}</button>
        <div class="grow"><p class="h3">${TG_NAME ? 'Привет, ' + esc(TG_NAME) : 'Привет'}!</p>
          <div class="lvl"><span class="cap">${esc(a.name)} · ур. ${level()}</span><span class="bar"><i style="width:${xpIn}%"></i></span></div></div>
        <div class="pills">${coinPill()}<span class="streak ${S.days[today()] ? 'hot' : ''}" aria-label="Серия дней">${ic('flame')} ${st}</span></div>
      </div>

      ${ns ? `<div class="hero nstep"><span class="nstar">${starSvg(2.4)}</span><p class="cap">${esc(ns.k)}</p><p class="h2 mt4">${esc(ns.t)}</p><p class="bs mt8">${esc(ns.d)}</p>
        <button class="mainbtn dark mt16" data-a="${ns.a}" data-v="${ns.v || ''}">${esc(ns.btn)} ${ic('chev')}</button>${ns.r ? `<p class="cap mt8 nrew">${esc(ns.r)}</p>` : ''}</div>` : ''}

      <p class="sec"><span class="h3">Сегодня</span><span class="cap">${dqn === 3 ? 'всё закрыто · новое через' : dqn + ' из 3 · осталось'} <b id="cd">${untilMidnight()}</b></span></p>
      <div class="card tdy">
        <div class="seg3" aria-hidden="true">${dq.map((q) => `<i class="${q.done ? 'on' : ''}"></i>`).join('')}</div>
        ${pod ? `<button class="trow ${podDone ? 'done' : ''}" data-a="pod"><span class="pic">${ic(podDone ? 'check' : 'play', podDone ? 2.5 : 2)}</span><span class="grow"><span class="cap">Проба дня · 3 мин</span><span class="lbl">${esc(pod.title)}</span></span><span class="rw">${podDone ? 'готово' : '+30 опыта'}</span></button>` : ''}
        ${dil ? `<div class="trow col ${dd.dil ? 'done' : ''}" id="dil"><div class="row"><span class="pic">${ic(dd.dil ? 'check' : 'split', dd.dil ? 2.5 : 2)}</span><span class="grow"><span class="cap">Дилемма дня · 10 секунд</span><span class="lbl">${esc(dil.q)}</span></span><span class="rw">${dd.dil ? 'готово' : coin('+10')}</span></div>
          <div class="ab">${['a', 'b'].map((k) => `<button class="${dd.dil === k ? 'on' : ''}" data-a="dil" data-v="${k}">${esc(dil[k])}</button>`).join('')}</div>
          ${dd.dil ? `<p class="bs dnote">${esc(dilNote || 'Засчитано. Дилеммы помогают понять, что тебе важно в работе.')}</p>` : ''}</div>` : ''}
        <button class="trow ${dd.news ? 'done' : ''}" data-a="digest"><span class="pic">${ic(dd.news ? 'check' : 'bell', dd.news ? 2.5 : 2)}</span><span class="grow"><span class="cap">Новости твоих вузов</span><span class="lbl">${esc(feed[0] ? feed[0].title : 'Дайджест недели')}</span></span><span class="rw">${dd.news ? 'готово' : coin('+10')}</span></button>
        <p class="cap tfoot">${dqn === 3 ? `${ic('flame')} Все три закрыты — бонус +30 коинов получен. Серия: ${st} ${plural(st, 'день', 'дня', 'дней')}.` : 'Закрой все три — получишь ещё +30 коинов и продлишь серию.'}</p>
      </div>

      <p class="sec"><span class="h3">Твои направления</span><button class="textbtn sm" data-a="mydirs">Все 5</button></p>
      <button class="card d3" data-a="mydirs">${top.map((d, i) => `<span class="d3i ${i === 0 ? 'first' : ''}"><i>${ic(d.id)}</i><b>${esc(d.name)}</b>${i === 0 ? '<span class="badge lime-b">топ</span>' : ''}</span>`).join('')}
        <span class="d3f"><span class="row" style="gap:8px"><span class="cap">Точность профиля: ${ACC[l].name}</span>${accBars(l)}</span><span class="cap">${esc(ACC[l].hint)}</span></span></button>

      <p class="sec"><span class="h3">Расти и играй</span></p>
      <button class="towercard" data-a="tower">
        <span class="tc-l"><span class="cap">Башня карьеры</span><span class="h3" style="display:block;margin-top:4px">${esc(c.name)}</span>
        <span class="bs" style="display:block;margin-top:6px;color:var(--text-2)">Этаж ${n} из 8${n ? ' · ' + esc(c.st[n - 1]) : ''}</span>
        <span class="tc-b ${can ? 'go' : ''}">${can ? 'Можно строить этаж' : n >= 8 ? 'Башня построена' : `Этаж ${n + 1}: ${FLOOR_COST[n]} коинов · ур. ${FLOOR_LEVEL[n]}`}</span></span>
        <span class="tc-r">${towerHTML(true)}</span></button>
      <div class="hub mt8">
        <button data-a="quests"><i>${ic('flag')}</i><b>Квесты</b><span>${quests ? quests + ' ' + plural(quests, 'активный', 'активных', 'активных') : 'все сделаны'}</span></button>
        <button data-a="game"><i>${ic('game')}</i><b>Забег</b><span>мини-игра</span></button>
        <button data-a="prizes"><i>${ic('gift')}</i><b>Призы</b><span>за коины</span></button>
        <button data-a="friends"><i>${ic('people')}</i><b>Друзья</b><span>сравни вайб</span></button>
      </div>

      <p class="sec"><span class="h3">Коллекция профессий</span><button class="textbtn sm" data-a="coll">${collCount()} из ${PROFS.length}</button></p>
      <div class="coll">${collSorted().slice(0, 10).map(collCard).join('')}</div>

      <p class="sec"><span class="h3">Твои вузы</span><button class="textbtn sm" data-a="digest">Дайджест</button></p>
      <button class="umhero" data-a="umatch"><span class="umst">${ic('heart')}</span><span class="grow"><span class="lbl" style="display:block">Вуз-матч</span><span class="cap" style="display:block;margin-top:2px;color:inherit;opacity:.7">${umDeck().length ? 'Листай вузы с фото — зайдёт или мимо' : `Мэтчей: ${S.umatch.likes.length} — посмотреть`}</span></span>${ic('chev')}</button>
      ${feed.length ? `<div class="stack mt8">${feed.map(newsItem).join('')}</div>` : `<div class="card mt8"><p class="bs">Жми «Следить» у вуза — здесь появятся его новости и события.</p></div>`}

      <p class="sec"><span class="h3">По фану</span><span class="cap">листай →</span></p>
      <div class="fun">
        ${poll ? `<div class="funcard"><span class="cap">Кринж или база</span><p class="lbl mt8">${esc(poll.text)}</p>
          <div class="ab mt12">${[['k', 'Кринж'], ['b', 'База']].map(([k, nn]) => `<button class="${dd.poll === k ? 'on' : ''}" data-a="poll" data-v="${k}">${nn}</button>`).join('')}</div>
          ${dd.poll && poll.take ? `<p class="bs dnote">${esc(poll.take)}</p>` : ''}</div>` : ''}
        ${fact ? `<div class="funcard"><span class="cap">Факт дня</span><p class="bs mt8">${esc(fact.text)}</p></div>` : ''}
        <button class="funcard" data-a="week"><span class="cap">Итоги недели</span><p class="lbl mt8">Что ты сделал за 7 дней и куда сдвинулся профиль</p><span class="funico">${ic('cal')}</span></button>
      </div>

      ${S.pro ? '' : `<button class="procard mt24" data-a="paywall"><span class="grow"><span class="cap" style="display:block;color:#9A9A94">VibeU Pro</span><span class="lbl" style="display:block;margin-top:4px">Ты узнал, кто ты. Pro покажет, как туда дойти.</span></span><span class="badge lime-b">7 дней бесплатно</span></button>`}
    </div>`
  };
};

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
      <p class="sec"><span class="h3">Пробы</span><span class="cap">${doneN} из ${PROBES.length} · ${S.pro ? 'все открыты' : freeProbeUsed() ? 'следующая завтра' : '1 в день бесплатно'}</span></p>
      <div class="pcards">${probes.map(probeCard).join('')}</div>
      <button class="card row mt16" style="width:100%;text-align:left" data-a="coll"><span class="pic">${ic('star')}</span><span class="grow"><span class="lbl" style="display:block">Коллекция: ${collCount()} из ${PROFS.length}</span><span class="bar mt8" style="display:block"><i style="width:${collCount() / (PROFS.length || 1) * 100}%"></i></span></span><span class="chev">${ic('chev')}</span></button>
      <p class="sec"><span class="h3">Карты профессий</span><span class="cap">открой — и она в коллекции</span></p>
      <div class="chips scrollx">${top.map((d) => `<button class="chip ${f === d.id ? 'on' : ''}" data-a="dirf" data-v="${d.id}">${esc(d.name)}</button>`).join('')}<button class="chip ${f === 'all' ? 'on' : ''}" data-a="dirf" data-v="all">Все</button></div>
      <div class="stack mt16">${list.map((p) => `<button class="prof" data-a="prof" data-v="${p.id}"><span class="pic ${tried(p) ? 'lime' : ''}">${ic(p.direction)}</span><span class="grow" style="min-width:0"><span class="lbl" style="display:block">${esc(p.name)}</span><span class="cap clamp2" style="margin-top:2px">${esc(p.what)}</span></span>${tried(p) ? `<span class="badge lime-b">${ic('check')}</span>` : S.seen[p.id] ? `<span class="chev">${ic('chev')}</span>` : '<span class="badge">новая</span>'}</button>`).join('') || '<p class="empty">В этом направлении пока пусто</p>'}</div>
    </div>`
  };
};
/* список вузов вынесен отдельно: поиск обновляет только его, поле ввода не теряет фокус */
function uniListHTML() {
  const t = S.uniTab; let list = t === 'for' ? ranked(uniDir()) : ranked();
  if (t === 'fav') list = list.filter((m) => S.favs.includes(m.u.id));
  if (t === 'all') list = UNIS.map(uniMatch).sort((a, b) => promo(b.u) - promo(a.u) || tier(a.u) - tier(b.u) || a.u.name.localeCompare(b.u.name, 'ru'));
  if (S.uniCity) list = list.filter((m) => m.u.city === S.uniCity);
  const q = t === 'all' ? String(S.uniQ || '').trim().toLowerCase() : '';
  if (q) list = list.filter((m) => [m.u.name, m.u.short, m.u.city].concat(arr(m.u.programs)).join(' ').toLowerCase().includes(q));
  let locked = '';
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
  const segs = `<div class="seg mt16">${[['for', 'Для тебя'], ['feed', 'Лента'], ['all', 'Все'], ['fav', 'Мои ' + S.favs.length]].map(([k, n]) => `<button class="${t === k ? 'on' : ''}" data-a="unitab" data-v="${k}">${n}</button>`).join('')}</div>`;
  if (t === 'feed') {
    let list = NEWS;
    if (S.feedF === 'my') list = list.filter((n) => myUnis().includes(n.uni));
    if (S.feedF === 'events') list = list.filter((n) => n.eventDate && n.eventDate >= today()).sort((a, b) => a.eventDate.localeCompare(b.eventDate));
    return {
      key: 'app-unis-feed',
      html: `<div class="pad {E}"><p class="h1">Университеты</p>${segs}
        <div class="chips mt12">${[['my', 'Мои вузы'], ['events', 'Скоро'], ['all', 'Все вузы']].map(([k, n]) => `<button class="chip ${S.feedF === k ? 'on' : ''}" data-a="feedf" data-v="${k}">${n}</button>`).join('')}</div>
        <button class="hero row mt16" style="width:100%;text-align:left" data-a="digest"><span class="grow"><span class="cap" style="display:block">Каждый понедельник в боте</span><span class="h3" style="display:block;margin-top:4px">Дайджест недели</span></span>${ic('chev')}</button>
        <div class="stack mt16">${list.map(newsItem).join('') || `<div class="empty"><p class="lbl">Пока тихо</p><p class="bs mt8">Подпишись на вузы — жми «Следить» в карточке вуза.</p></div>`}</div>
        <p class="note mt16">Новости и события — из официальных источников вузов, ссылка в каждой карточке.</p></div>`
    };
  }
  const ud = byId(DIRS, uniDir()), udProfs = PROFS.filter((p) => ud && p.direction === ud.id).map((p) => p.name.toLowerCase());
  const head = { for: ud ? `Только вузы, где учат на «${ud.name}»${udProfs.length ? ' — ' + udProfs.join(', ') : ''}. ${vibeData() ? `Порядок — по совпадению с твоим вайбом «${myArch().name}».` : 'Сначала те, что на слуху.'}` : (vibeData() ? 'Подобрали под твоё направление и вайб.' : 'Подобрали под твоё направление.'), all: `Все ${UNIS.length} ${plural(UNIS.length, 'вуз', 'вуза', 'вузов')}: сначала те, что на слуху.`, fav: 'Твой шортлист: за этими вузами следим и считаем шанс на грант.' }[t] || '';
  return {
    key: 'app-unis-' + t,
    html: `<div class="pad {E}"><p class="h1">Университеты</p>${segs}
      <p class="bs mt12" style="color:var(--text-2)">${head}</p>
      ${t === 'for' ? `<div class="chips scrollx mt12" aria-label="Твои направления">${dirRank().slice(0, 3).map((d, i) => `<button class="chip ${uniDir() === d.id ? 'on' : ''}" data-a="unidir" data-v="${d.id}">${ic(d.id)} ${esc(d.name)}${i === 0 ? ' · главное' : ''}</button>`).join('')}</div>` : ''}
      ${t === 'all' ? `<label class="search mt12">${ic('search')}<span class="sr">Поиск вуза</span><input id="uq" type="search" placeholder="Название, город или программа" value="${esc(S.uniQ || '')}" autocomplete="off"></label>` : ''}
      <div class="chips scrollx mt12"><button class="chip ${!S.uniCity ? 'on' : ''}" data-a="unicity" data-v="">Все города</button>${cities.map((c) => `<button class="chip ${S.uniCity === c ? 'on' : ''}" data-a="unicity" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      ${t === 'for' ? `<button class="umhero mt16" data-a="umatch"><span class="umst">${ic('heart')}</span><span class="grow"><span class="lbl" style="display:block">Вуз-матч</span><span class="cap" style="display:block;margin-top:2px;color:inherit;opacity:.7">${umDeck().length ? `Листай ${umDeck().length} ${plural(umDeck().length, 'вуз', 'вуза', 'вузов')}: зайдёт или мимо` : `Мэтчей: ${S.umatch.likes.length} — посмотреть`}</span></span>${ic('chev')}</button>` : ''}
      ${t === 'for' ? `<div class="mt16">${S.profile.ent && GR ? radarHero() : S.profile.ent ? '' : scoreBox(true)}</div>` : ''}
      ${t === 'for' && LIV_CITIES().length ? `<button class="list-item mt12" data-a="city" data-v="${(cityOf(byId(UNIS, myUnis()[0])) || LIV_CITIES()[0]).id}"><span class="num">${ic('home')}</span><span class="grow"><span class="lbl" style="display:block">Переезд</span><span class="cap" style="display:block;margin-top:2px">Сколько стоит жить студенту и какие общаги</span></span><span class="chev">${ic('chev')}</span></button>` : ''}
      ${t === 'fav' && S.favs.length >= 2 ? `<button class="mainbtn mt16" data-a="compare">${ic('scale2')} Сравнить вузы бок о бок${S.pro ? '' : ' · Pro'}</button>` : ''}
      <div class="stack mt16" style="gap:12px" id="unilist">${uniListHTML()}</div>
      <p class="note mt16">«Для тебя»: сначала отбираем вузы со специальностями под направление, ${vibeData() ? 'потом ставим по вайбу. Вайб вузов — предварительные оценки, уточняем по отзывам студентов.' : 'потом — сначала вузы на слуху. Вайб вузов покажем, когда соберём отзывы студентов.'} Платное место стоит первым и всегда помечено «Партнёр», но без нужных специальностей в список не попадает.</p></div>`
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
    ['Свайпы занятий', SW.length + ' карточек', swipeS().likes.length + swipeS().dislikes.length >= SW.length, 'redo-swipe'],
    ['Тест интересов', IQ.length + ' вопросов · +40 опыта', interestsDone(), 'interests']
  ];
  return {
    html: `<div class="pad {E}">
      <div class="row"><span class="ava l bobbing">${myAva('lime')}</span><div class="grow"><p class="cap">Мой путь</p><p class="h2 mt4">${esc(a.name)}</p><p class="cap mt4">${esc(S.profile.grade || '—')} класс${S.profile.city ? ' · ' + esc(S.profile.city) : ''}</p><button class="textbtn sm mt4" data-a="share">Поделиться вайбом</button></div></div>
      <div class="card mt16"><div class="row"><span class="lbl grow">Уровень ${level()} · ${levelName()}</span><span class="cap"><span data-cnt="xp" data-to="${xpIn}">${xpIn}</span> / 100 опыта</span></div><div class="bar mt8"><i style="width:${xpIn}%"></i></div>
        <div class="row mt12" style="gap:8px;flex-wrap:wrap">${coinPill('onbg')}<span class="streak onbg">${ic('flame')} ${streak()} ${plural(streak(), 'день', 'дня', 'дней')}</span><span class="streak onbg">${ic('tower')} ${S.floors} / 8</span></div>
        <p class="cap mt12">Опыт — только за реальные дела: пробы, квесты, шаги плана. Уровень открывает этажи башни и прокачивает аватар: ур. 2 — узор, ур. 3 — звезда, ур. 4 — рамка.</p></div>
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
      <p class="sec"><span class="h3">Для родителей</span></p>
      <button class="list-item" data-a="paywall" data-v="parent"><span class="num">${ic('doc')}</span><span class="grow"><span class="lbl" style="display:block">Отчёт для родителей</span><span class="cap" style="display:block;margin-top:2px">PDF: профиль, направления, вузы и план · 250 Stars</span></span><span class="chev">${ic('chev')}</span></button>
      <button class="list-item mt8" data-a="gift"><span class="num">${ic('gift')}</span><span class="grow"><span class="lbl" style="display:block">Ввести подарочный код</span><span class="cap" style="display:block;margin-top:2px">Если доступ купил родитель</span></span><span class="chev">${ic('chev')}</span></button>
      <p class="sec"><span class="h3">Настройки</span></p>
      <div class="stack"><button class="list-item" data-a="botlater"><span class="num">${ic('bell')}</span><span class="grow lbl">Уведомления в боте: ${S.notify === false ? 'выкл' : 'вкл'}</span><span class="chev">${ic('chev')}</span></button>
      <button class="list-item" data-a="toast" data-v="Казахский появится после проверки носителем языка"><span class="num">${ic('globe')}</span><span class="grow lbl">Язык: русский</span><span class="chev">${ic('chev')}</span></button></div>
      <p class="note mt24">VibeU даёт ориентиры, а не вердикты. Шанс на грант — оценка, а не гарантия. Твои контакты не продаём и не передаём вузам и партнёрам.</p>
    </div>`
  };
};

/* Башня карьеры */
SCREENS.tower = {
  render() {
    const c = career(), n = S.floors;
    const top = dirRank().slice(0, 4);
    return {
      back: true, key: 'tower',
      html: `<div class="pad {E}"><p class="cap">Башня карьеры</p><p class="h1 mt4">${esc(c.name)}</p>
        <p class="bs mt8" style="color:var(--text-2)">Каждый этаж — ступень будущей карьеры с примерным годом. Этаж открывает уровень (опыт за реальные дела), строят коины (квесты, игра, активность).</p>
        <div class="row mt16" style="gap:8px">${coinPill()}<span class="streak">ур. ${level()}</span><span class="streak">${ic('tower')} ${n} / 8</span></div>
        <div class="mt16">${towerHTML(false)}</div>
        <p class="sec"><span class="h3">Строить другую карьеру</span></p>
        <div class="chips">${top.map((d) => `<button class="chip ${careerDir() === d.id ? 'on' : ''}" data-a="career" data-v="${d.id}">${esc(CAREERS[d.id] ? CAREERS[d.id].name : d.name)}</button>`).join('')}</div>
        <p class="note mt12">Построенные этажи остаются — меняется то, что ты строишь. «Попробовал — не зашло» тоже результат.</p>
        <p class="sec"><span class="h3">Где взять коины</span></p>
        <div class="stack">${[['flag', 'Квесты VibeU и партнёров', '40–100', 'quests', ''], ['play', 'Проба дня', '20', 'pod', ''], ['game', 'Вайб-забег', 'до 40/день', 'game', ''], ['path', 'Шаги дорожной карты', '15', 'tab', 'path'], ['split', 'Дилемма и новости дня', '10', 'tab', 'home']].map(([i, nn, r, act, v]) => `<button class="list-item" data-a="${act}" data-v="${v}"><span class="num">${ic(i)}</span><span class="grow lbl">${nn}</span><span class="cap">${coin(r)}</span></button>`).join('')}</div></div>`
    };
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
      html: `<div class="pad {E}"><p class="h1">Квесты</p><p class="bs mt8" style="color:var(--text-2)">Реальные дела, которые приближают к выбору: сходить в вуз, спросить студента, решить задание партнёра. За них — опыт, коины и призы.</p>
        <div class="seg mt16">${[['all', 'Все'], ['vibeu', 'VibeU'], ['partner', 'Партнёры']].map(([k, n]) => `<button class="${f === k ? 'on' : ''}" data-a="questf" data-v="${k}">${n}</button>`).join('')}</div>
        <div class="stack mt16" style="gap:10px">${open.map(questCard).join('') || '<p class="empty">Все квесты выполнены. Новые — в понедельник.</p>'}</div>
        ${done.length ? `<p class="sec"><span class="h3">Выполнено</span></p><div class="stack" style="gap:10px">${done.map(questCard).join('')}</div>` : ''}
        <button class="list-item mt24" data-a="prizes"><span class="num">${ic('gift')}</span><span class="grow"><span class="lbl" style="display:block">Магазин призов</span><span class="cap" style="display:block;margin-top:2px">Меняй коины на уроки, скидки и экскурсии</span></span><span class="chev">${ic('chev')}</span></button>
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
        <div class="stack mt16">${q.check.ph.map((ph, i) => `<label class="fld"><span class="cap">${esc(arr(q.steps)[i] || ph)}</span><textarea id="qt${i}" rows="2" placeholder="${esc(ph)}"></textarea></label>`).join('')}</div>
        <p class="note mt12">В прототипе ответы никуда не уходят. В боте их увидит только модератор квеста.</p></div>`,
      main: { text: 'Отправить', a: 'qtext', v: q.id } };
  }
};

/* Призы */
SCREENS.prizes = {
  render() {
    return {
      back: true,
      html: `<div class="pad {E}"><p class="h1">Призы</p><p class="bs mt8" style="color:var(--text-2)">Меняй коины на реальные бонусы от VibeU и партнёров. Приз выдаём кодом — контакты партнёрам не передаём.</p>
        <div class="row mt16">${coinPill()}</div>
        <div class="stack mt16" style="gap:10px">${PRIZES.map((z) => { const got = S.prizes[z.id]; const can = S.coins >= z.price; return `<div class="prize ${got ? 'got' : ''}"><span class="pic">${ic(z.by === 'VibeU' ? 'star' : 'gift')}</span><span class="grow"><span class="row" style="gap:6px;flex-wrap:wrap"><span class="cap">${esc(z.by)}</span>${z.by !== 'VibeU' ? partnerTag(z.sample) : ''}</span><span class="lbl" style="display:block;margin-top:4px">${esc(z.name)}</span>${got ? `<span class="cap" style="display:block;margin-top:4px">Код: <b>${esc(got)}</b></span>` : ''}</span>
          ${got ? `<span class="badge lime-b">${ic('check')}</span>` : `<button class="minibtn ${can ? 'go' : ''}" data-a="redeem" data-v="${z.id}">${coin(z.price)}</button>`}</div>`; }).join('')}</div>
        <p class="note mt16">Призы с пометкой «пример» показывают, как это будет работать с партнёрами.</p></div>`
    };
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
        <div class="card mt12"><p class="cap" style="color:#111">Сейчас ты</p><p class="h3 mt4">${esc(myArch().name)} · ур. ${level()}</p><p class="bs mt8">Топ-направление: <b>${esc(top.name || '')}</b>. Башня: ${S.floors} из 8 этажей. Коллекция: ${collCount()} из ${PROFS.length}.</p></div>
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
    const fresh = NEWS.filter((n) => mine.includes(n.uni) && !mySoon.includes(n)).slice(0, 3);
    const other = soon.filter((n) => !mine.includes(n.uni) && arr(n.directions).some((d) => tops.includes(d))).slice(0, 3);
    const sec = (t, l) => l.length ? `<p class="sec"><span class="h3">${t}</span></p><div class="stack">${l.map(newsItem).join('')}</div>` : '';
    return {
      back: true, key: 'digest',
      html: `<div class="pad {E}"><p class="cap">Дайджест недели · ${fmtDate(today())}</p><p class="h1 mt4">Что происходит в твоих вузах</p>
        <p class="bs mt8" style="color:var(--text-2)">${S.follow.length ? 'Слежу за' : 'Подобрал по профилю'}: ${mine.map((id) => esc((byId(UNIS, id) || {}).short || id)).join(', ')}.${S.follow.length ? '' : ' Жми «Следить» в карточке вуза — будет точнее.'}</p>
        ${sec('Скоро в твоих вузах', mySoon)}${sec('Новости твоих вузов', fresh)}${sec('Может зайти — по твоему направлению', other)}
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
    const vbar = (v) => `<span class="vb">${[1, 2, 3, 4, 5].map((x) => `<i class="${x <= v ? 'on' : ''}"></i>`).join('')}</span><em>${v || '—'}</em>`;
    const ch = us.map((u, i) => chance(u, ms[i].dir)), rank = { 'реально': 3, 'на грани': 2, 'пока далеко': 1 };
    const grp = (t) => `<p class="c2g">${t}</p>`;
    return {
      back: true,
      html: `<div class="pad {E}"><p class="h1">Баттл вузов</p><p class="bs mt8" style="color:var(--text-2)">Лаймом — кто сильнее в строке. Решаешь всё равно ты.</p>
        <div class="c2head mt16">${us.map((x) => `<div class="ch">${uniLogo(x)}<b>${esc(x.short || x.name)}</b><span class="cap">${esc(x.city)} · ${esc(x.type || '')}</span></div>`).join('<span class="vs">vs</span>')}</div>
        <div class="card mt12">
          ${grp('Для тебя')}
          ${row('Вайб', (u, m) => vibeWord(m.vibe), better({ 'высокий': 3, 'средний': 2, 'низкий': 1 }[vibeWord(ms[0].vibe)], { 'высокий': 3, 'средний': 2, 'низкий': 1 }[vibeWord(ms[1].vibe)]))}
          ${row('Шанс на грант', (u, m, i) => { const c = chance(u, m.dir); return c ? c.w : 'вбей балл'; }, better(ch[0] && rank[ch[0].w], ch[1] && rank[ch[1].w]))}
          ${row('Госгранты', (u) => u.grant ? 'есть' : u.grant === false ? 'нет' : 'уточняем')}
          ${grp('Деньги и быт')}
          ${row('Учёба в год', (u) => esc(u.price ? u.price.text : 'уточняем'))}
          ${row('Общага', (u) => esc(dormShort(dormOf(u))), better(dormP(us[0]), dormP(us[1]), false))}
          ${LIV ? row('Жизнь в месяц', (u) => esc(kbudget(cityOf(u)))) : ''}
          ${grp('Вайб вуза · 1–5')}
          ${VIBE7.map(([k, n]) => row(n, (u) => vbar((u.vibe && u.vibe[k]) || 0), better(us[0].vibe && us[0].vibe[k], us[1].vibe && us[1].vibe[k]))).join('')}</div>
        <p class="note mt12">Цифры — с годом и источником в карточке вуза. Шанс — оценка, а не гарантия. Оценки вайба предварительные: уточняем по отзывам студентов.</p></div>`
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
    if (!GR || !pairs.length) return { back: true, html: `<div class="pad {E}"><p class="h1">Грант-радар</p><div class="card mt16"><p class="bs">Собираем минимальные баллы по грантам — скоро радар поймает все вузы.</p></div></div>` };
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
        ${S.pro ? '<p class="cap mt8">Напарник напишет в бот, как только опубликуют новые минимальные баллы.</p>' : ''}` : ''}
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
    if (!c) return { back: true, html: `<div class="pad {E}"><p class="h1">Переезд</p><div class="card mt16"><p class="bs">Собираем цены на жильё и жизнь в городах — скоро будут здесь.</p></div></div>` };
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
    const why = whyYou(pf);
    return {
      back: true,
      html: `<div class="pad {E}"><div class="row" style="gap:8px"><span class="badge">${ic(pf.direction)} ${esc(d.name || '')}</span>${tried(pf) ? '<span class="badge lime-b">Лаймовая карта</span>' : '<span class="badge">В коллекции</span>'}</div>
        <p class="h1 mt12">${esc(pf.name)}</p><p class="body mt8">${esc(pf.what)}</p>
        <div class="card mt16 why"><div class="row"><span class="lbl grow">Почему тебе может подойти</span>${S.pro ? '<span class="badge lime-b">Pro</span>' : ''}</div>
          <p class="bs mt8">${esc(why[0])}</p>
          ${S.pro ? why.slice(1).map((x) => `<p class="bs mt8">${esc(x)}</p>`).join('') : `<div class="lockwrap mt8"><div class="blur" aria-hidden="true">${why.slice(1).map((x) => `<p class="bs mt8">${esc(x)}</p>`).join('')}</div><button class="lockover2" data-a="paywall">${ic('lock')} Полный разбор под твой профиль — в Pro</button></div>`}</div>
        <p class="sec"><span class="h3">День из жизни</span></p><div class="dayline">${arr(pf.day).map((x, i) => `<div class="dl"><span class="dlt">${['Утро', 'День', 'Вечер', 'Ночь'][i] || ''}</span><span class="bs grow">${escc(x)}</span></div>`).join('')}</div>
        <p class="sec"><span class="h3">Что прокачать</span></p><div class="chips">${arr(pf.skills).map((x) => `<span class="chip" style="display:inline-flex;align-items:center">${esc(x)}</span>`).join('')}</div>
        <div class="today mt24"><div class="tile"><span class="cap">Предметы ЕНТ</span><span class="lbl">${esc(pf.entSubjects || d.entSubjects || '—')}</span></div>
          <div class="tile"><span class="cap">Зарплата</span><span class="lbl">${escc(pf.salary || '—')}</span><span class="cap">ориентир, данные проверяются</span></div></div>
        <p class="sec"><span class="h3">Где учиться</span></p><div class="stack">${unis.map((u) => `<button class="list-item" data-a="uni" data-v="${u.id}"><span class="num">${ic('uni')}</span><span class="grow"><span class="lbl" style="display:block">${esc(u.short || u.name)}</span><span class="cap" style="display:block;margin-top:2px">${esc(u.city)}</span></span><span class="chev">${ic('chev')}</span></button>`).join('') || '<p class="bs">Скоро добавим.</p>'}</div></div>`,
      main: probe ? { text: tried(pf) ? 'Пройти пробу ещё раз' : 'Проживи смену — 3 минуты', a: 'probe', v: probe.id } : null
    };
  }
};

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
  const r = S.probeRun, pr = r && byId(PROBES, r.id), st = pr && pr.steps[r.i]; if (!r) return; r.tmp = null; if (!st) return;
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
        html: `<div class="stagehead {E}"><span class="pbig">${ic(probeDir(pr), 1.6)}</span><span class="timepill mt24" style="background:var(--vu-lime);color:#111">${ic('play')} Проба профессии · 3 мин</span>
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
    const label = res ? (res.label || (res.ok === true ? 'В точку' : res.ok === false ? 'Почти' : 'Последствие')) : '';
    return { back: true, key: 'probe-' + pr.id + '-' + r.i,
      html: `<div class="qwrap pstep {E}"><div class="pdots" aria-label="Шаг ${r.i + 1} из ${n}">${pr.steps.map((_, k) => `<i class="${k < r.i ? 'done' : k === r.i ? 'now' : ''}"></i>`).join('')}</div>
        ${metersHTML(pr, r, res && res.fx)}
        <p class="cap mt16">${esc(pr.role || pr.title)} · решение ${r.i + 1} из ${n}</p><p class="qtitle sm">${esc(st.text)}</p>
        ${!res && STEP_HINT[kind] ? `<p class="hint">${ic('bolt')} ${STEP_HINT[kind]}</p>` : ''}
        ${probeStepHTML(st, r)}
        ${res ? `<div class="inv mt16 pop pres" id="pres"><p class="cap" style="color:inherit;opacity:.6">${esc(label)}</p><p class="body mt4">${esc(res.text || '')}</p></div>` : ''}</div>`,
      main };
  },
  after() { const el = document.getElementById('pres'); if (el && el.dataset.s !== '1') { el.dataset.s = '1'; setTimeout(() => { try { el.scrollIntoView({ behavior: 'smooth', block: 'end' }); } catch (e) {} }, 60); } }
};

/* Тест интересов */
SCREENS.interests = {
  back() { if (S.interests.i > 0) { S.interests.i--; save(); render(); return true; } },
  render() {
    const i = S.interests.i, q = IQ[i];
    if (!q) return SCREENS.intres.render();
    const v = S.interests.a[i];
    return { back: true, key: 'int' + i,
      html: `<div class="qwrap {E}">${prog(i + 1, IQ.length)}<p class="cap mt16">Тест интересов · хотел(а) бы ты этим заняться?</p><p class="qtitle" style="margin-top:8px">${esc(q.text)}</p>
        <div class="stack">${[[2, 'Зайдёт'], [1, 'Не знаю'], [0, 'Не моё']].map(([k, n]) => `<button class="opt ${v === k ? 'on' : ''}" data-a="intans" data-v="${k}"><span class="ck">${ic('check', 3)}</span>${n}</button>`).join('')}</div>
        <p class="note mt16">Тест по мотивам модели интересов Холланда. Свои формулировки.</p></div>` };
  }
};
SCREENS.intres = {
  render() {
    const r = riasec(); const top = Object.entries(r).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => byId(ITYPES, k)).filter(Boolean);
    const l = accLevel();
    return { surface: 'lime', key: 'intres',
      html: `<div class="result {E}"><p class="cap" style="color:#111">Твои интересы</p><p class="display mt4">${top.map((t) => esc(t.name)).join(' + ')}</p>
        <div class="stack mt16">${top.map((t) => `<div class="card"><p class="lbl">${esc(t.name)}</p><p class="bs mt4">${esc(t.desc)}</p></div>`).join('')}</div>
        <div class="row mt24"><span class="lbl grow">Точность профиля: ${ACC[l].name}</span>${accBars(l)}</div><p class="bs mt8">${ACC[l].hint}</p>
        <p class="h3 mt24">Топ-3 направления сейчас</p><div class="stack mt12">${dirRank().slice(0, 3).map(dirItem).join('')}</div></div>`,
      main: { text: 'К профилю', a: 'tab', v: 'path' } };
  }
};

/* Вуз */
SCREENS.uni = {
  render(p) {
    const u = byId(UNIS, p.id); if (!u) return { back: true, html: '<p class="empty">Вуз не найден</p>' };
    const m = uniMatch(u), ch = chance(u, m.dir), w = myArch().vibe || {};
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
        <div class="match"><span class="mt ${m.dirOk ? 'ok' : ''}">${ic(m.dir || 'uni')} ${esc((byId(DIRS, m.dir) || {}).name || '')}</span><span class="mt ${vibeOk(m.vibe) ? 'ok' : ''}">Вайб: ${vibeWord(m.vibe)}</span>${u.dorm ? '<span class="mt">Общага есть</span>' : u.dorm === false ? '<span class="mt">Без общаги</span>' : ''}${u.grant ? '<span class="mt">Есть гранты</span>' : ''}</div>${progLine(m)}${m.why.length ? `<p class="cap mt4">Совпадает по вайбу: ${esc(m.why.join(', '))}</p>` : ''}
        <div class="hero mt24"><p class="cap">Шанс на грант · ${esc((byId(DIRS, m.dir) || {}).name || '')}</p>
          ${ch ? `<p class="chance mt4 pop">${cap1(ch.w)}</p>${ch.p ? `<p class="bs mt8">Твой балл — ${esc(S.profile.ent)}. Минимальный балл на грант в ${esc(ch.p.year || 'прошлом году')} — ${esc(ch.p.value)}.</p>` : ''}` : `<p class="h3 mt4">Вбей балл пробника — посчитаем</p>`}
          <div class="score mt12"><label class="sr" for="ent">Балл пробника из 140</label><input id="ent" inputmode="numeric" maxlength="3" placeholder="из 140" value="${esc(S.profile.ent || '')}"><button data-a="ent">Пересчитать</button></div>
          <p class="note mt8" style="color:#111">Это оценка, а не гарантия.${pass && pass.year ? ` Год: ${esc(pass.year)}.` : ''}${pass && pass.source ? ` Источник: <a href="${esc(pass.source)}" target="_blank" rel="noopener">${esc(host(pass.source))}</a>` : ''}</p>
          ${GR ? `<button class="textbtn" style="color:#111" data-a="radar">Открыть грант-радар</button>` : ''}</div>
        ${arr(t.beyond).length ? `<p class="sec"><span class="h3">Что получишь, кроме пар</span></p><div class="beyond">${t.beyond.map((x) => `<div class="by"><span class="bstar">${starSvg(3)}</span><span>${esc(x)}</span></div>`).join('')}</div>` : ''}
        ${news.length ? `<p class="sec"><span class="h3">Новости и события</span>${fol ? '' : `<button class="textbtn" style="padding:0;min-height:0" data-a="follow" data-v="${u.id}">Следить</button>`}</p><div class="stack">${news.slice(0, 4).map(newsItem).join('')}</div>` : ''}
        ${vibeFit(u) == null ? `<p class="sec"><span class="h3">Вайб вуза</span></p><div class="card"><p class="bs">Пока нет данных. Соберём отзывы студентов — покажем вайб по 7 блокам: студжизнь, атмосфера, кампус и другие.</p></div>` : `<p class="sec"><span class="h3">Вайб вуза</span><span class="cap">1–5</span></p>
        <div class="card vibe7">${VIBE7.map(([k, n]) => { const v = (u.vibe && u.vibe[k]) || 0; return `<div class="v7"><span>${n}${(w[k] || 0) >= 0.7 ? ' <b title="важно для твоего вайба">*</b>' : ''}</span><span class="dots">${[1, 2, 3, 4, 5].map((x) => `<i class="${x <= v ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('')}
          <p class="cap">* — важно для твоего вайба. Оценки предварительные: уточняем по отзывам студентов.</p></div>`}
        ${arr(u.programs).length ? `<p class="sec"><span class="h3">Программы</span></p><div class="chips">${arr(u.programs).map((x) => `<span class="chip" style="display:inline-flex;align-items:center;height:auto;min-height:36px;padding:8px 14px">${esc(x)}</span>`).join('')}</div>` : ''}
        ${u.admission ? `<p class="sec"><span class="h3">Поступление</span></p><div class="card"><p class="bs">${esc(u.admission.text)}</p>${u.admission.source ? `<p class="src mt8">${esc(u.admission.year || '')} · <a href="${esc(u.admission.source)}" target="_blank" rel="noopener">${esc(host(u.admission.source))}</a></p>` : ''}</div>` : ''}
        <p class="sec"><span class="h3">Деньги</span></p>
        <div class="card"><p class="lbl">${u.price ? esc(u.price.text) : 'Цену уточняем'}</p>${u.price && u.price.source ? `<p class="src mt4">${u.price.year ? esc(u.price.year) + ' · ' : ''}<a href="${esc(u.price.source)}" target="_blank" rel="noopener">${esc(host(u.price.source))}</a></p>` : ''}
          <p class="bs mt8">${u.grant ? 'Есть госгранты.' : u.grant === false ? 'Госгрантов нет.' : 'Про гранты уточняем у вуза.'} ${LIV ? '' : u.dorm ? 'Общежитие есть.' : u.dorm === false ? 'Общежития нет.' : ''}</p></div>
        ${uniLifeHTML(u)}
        ${arr(u.facts).length ? `<p class="sec"><span class="h3">Фишки вуза</span><span class="cap">${u.facts.length > 1 ? 'листай →' : ''}</span></p><div class="fcards scrollx">${arr(u.facts).map((f, i) => `<div class="fcard ${i === 0 ? 'lime' : ''}"><span class="fnum">${String(i + 1).padStart(2, '0')} / ${String(u.facts.length).padStart(2, '0')}</span>${f.title ? `<p class="ftitle">${esc(clean(f.title))}</p>` : ''}${moreText(f.title ? (f.short || '') : '', clean(f.title ? f.text : (f.short || f.text)), f.source ? `<a href="${esc(f.source)}" target="_blank" rel="noopener">${esc(host(f.source))}</a>` : '')}</div>`).join('')}</div>` : ''}
        <button class="list-item mt24" data-a="quests"><span class="num">${ic('flag')}</span><span class="grow"><span class="lbl" style="display:block">Квест: разведка кампуса</span><span class="cap" style="display:block;margin-top:2px">Сходи в вуз, разузнай всё, сдай мини-тест — +60 коинов</span></span><span class="chev">${ic('chev')}</span></button>
        ${arr(t.sources).length ? `<p class="sec"><span class="h3">Источники</span></p><p class="src">${t.sources.map((x) => `<a href="${esc(x)}" target="_blank" rel="noopener">${esc(host(x))}</a>`).join(' · ')}</p>` : ''}
        ${logoOf(u) ? `<p class="note mt12">Логотип — собственность вуза, показан для узнавания. ${promo(u) ? 'Место этого вуза в списке — платное и помечено «Партнёр». Оценки, факты и минусы не продаются.' : 'VibeU не представляет вуз и не получает от него денег за этот порядок.'}</p>` : ''}
        <p class="note mt8">Цифры — с годом и источником. Нашёл ошибку — напиши в бот, поправим.</p></div>`,
      main: { text: S.favs.includes(u.id) ? 'В шортлисте' : 'В шортлист', a: 'fav', v: u.id }
    };
  }
};

/* Мини-игра «Вайб-забег» */
SCREENS.game = {
  render() {
    const left = Math.max(0, 40 - (S.gameDay[today()] || 0));
    return { surface: 'carbon', back: true, key: 'game',
      html: `<div class="pad"><p class="cap">Мини-игра</p><p class="h1 mt4" style="color:var(--vu-lime)">Вайб-забег</p>
        <p class="bs mt8" style="color:var(--text-2)">Беги мимо кампусов, собирай коины, перепрыгивай дедлайны. Тап или пробел — прыжок, ещё тап в воздухе — двойной прыжок.</p>
        <div class="gamebox mt16"><canvas id="gc" width="736" height="440" aria-label="Игровое поле"></canvas><div class="gover" id="gover"><p class="h2">Готов?</p><p class="bs mt8">Сегодня можно заработать ещё ${coin(left)}</p><button class="mainbtn mt16" style="width:auto;padding:0 32px" data-a="gstart">Старт</button></div></div>
        <div class="row mt12" style="gap:8px"><span class="streak">Рекорд: ${S.gameBest}</span><span class="streak">${coin(S.coins)}</span></div>
        <p class="cap mt12">Коины из игры — до 40 в день. Опыт за игру не даём: он только за реальные дела.</p></div>` };
  },
  after() { GAME.init(); }
};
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
    this.t += dt; this.sp = 6 + this.t / 420; this.score = Math.floor(this.t / 10);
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
    c.fillStyle = '#D4FF00'; c.font = '700 22px system-ui,sans-serif'; c.textAlign = 'right'; c.fillText('+' + this.got + ' коинов', W - 24, 44); c.textAlign = 'left';
  },
  end() {
    this.running = false; haptic('ok');
    const left = Math.max(0, 40 - (S.gameDay[today()] || 0)); const gain = Math.min(this.got, left);
    S.gameDay[today()] = (S.gameDay[today()] || 0) + gain; S.coins += gain; if (this.score > S.gameBest) S.gameBest = this.score; markActive(); save();
    const o = document.getElementById('gover');
    if (o) { o.style.display = 'flex'; o.innerHTML = `<p class="h2">Финиш: ${this.score}</p><p class="bs mt8">Собрано ${this.got} · зачислено ${coin(gain)}${gain < this.got ? ' — дневной лимит' : ''}</p><button class="mainbtn mt16" style="width:auto;padding:0 32px" data-a="gstart">Ещё раз</button>`; }
    checkBadges();
  }
};

/* Оплата — лаймовый экран */
SCREENS.paywall = {
  render(p) {
    const pick = p.focus === 'parent' && !p.touched ? 'parent' : S.payPick;
    const plans = [
      ['sub', 'Подписка', '7 дней бесплатно, потом в месяц', 360],
      ['pass', 'Пропуск «до ЕНТ»', '6 месяцев по цене 4 — одним платежом', 1440],
      ['parent', 'Отчёт для родителей', 'Разовая покупка · PDF', 250]
    ];
    const cur = plans.find((x) => x[0] === pick) || plans[0];
    const rows = [
      ['Вайб-тест, 5 направлений, 3 вуза', '✓', '✓'],
      ['Вайб-дуэт с друзьями', '✓', '✓'],
      ['Дорожная карта, квесты, башня, игра', '✓', '✓'],
      ['Новости и дайджест вузов', '✓', '✓'],
      ['Пробы профессий', '1 в день', 'все сразу'],
      ['Разбор «почему тебе подходит»', 'начало', 'полностью'],
      ['Вузы в порядке под тебя', 'топ-3', 'все'],
      ['Шортлист вузов', '3', 'без лимита'],
      ['Сравнение вузов бок о бок', '—', '✓'],
      ['Грант-радар', '3 вуза', 'все + «что если»'],
      ['Переезд: бюджет города', '✓', '✓'],
      ['Калькулятор первого года', '—', '✓']
    ];
    return { surface: 'lime', close: true, key: 'paywall',
      html: `<div class="pad {E}" style="padding-top:16px"><span class="badge ink">7 дней бесплатно</span>
        <p class="h1 mt16">Бесплатно — узнаёшь, кто ты.</p><p class="h1">Pro — понимаешь, как туда дойти.</p>
        <div class="ptable mt24"><div class="pr head"><span></span><b>Free</b><b>Pro</b></div>${rows.map(([n, f, pr]) => `<div class="pr"><span>${n}</span><b>${f}</b><b class="pro">${pr}</b></div>`).join('')}</div>
        <div class="stack mt24">${plans.map(([id, n, d, pr]) => `<button class="paycard ${pick === id ? 'on' : ''}" data-a="paypick" data-v="${id}"><span class="radio"></span><span class="grow"><span class="lbl" style="display:block">${n}</span><span class="cap" style="display:block;margin-top:2px;color:#111;opacity:.7">${d}</span></span><span class="pr"><b>${starIcon}${pr}</b></span></button>`).join('')}</div>
        <p class="bs mt16" style="text-align:center">Сначала 7 дней бесплатно. Не зайдёт — отменишь в два тапа.</p>
        <p class="bs mt4" style="text-align:center"><button class="textbtn" data-a="gift">У меня подарочный код</button></p>
        <p class="cap mt8" style="text-align:center;color:#111">Оплата — Telegram Stars. Подписку можно отменить в любой момент.<br><button class="textbtn" style="font-size:13px" data-a="botcmd" data-v="/terms">Условия</button> · <button class="textbtn" style="font-size:13px" data-a="botcmd" data-v="/paysupport">Поддержка</button></p></div>`,
      main: { text: cur[0] === 'sub' ? 'Попробовать 7 дней бесплатно' : `Купить за ${cur[3]} Stars`, a: 'pay', v: cur[0] }
    };
  }
};

/* ---------------- отрисовка ---------------- */
function render() {
  /* в Telegram экрана «чат с ботом» нет — это часть демо для браузера */
  if (!SCREENS[S.route.name] || (IN_TG && S.route.name === 'bot')) S.route = S.onboarded ? { name: 'app', p: { tab: 'home' } } : { name: IN_TG ? 'intro' : 'bot', p: {} };
  const r = S.route; const def = SCREENS[r.name];
  let scr;
  try { scr = def.render(r.p || {}); }
  catch (e) { console.error(e); scr = { back: true, html: `<div class="empty"><p class="lbl">Что-то сломалось на этом экране</p><p class="bs mt8">Вернись назад — прогресс сохранён.</p><button class="subbtn mt16" data-a="gohome">На главную</button></div>` }; }
  const key = (scr.key || r.name) + JSON.stringify(r.p || {});
  const anim = key !== lastKey; lastKey = key;
  const prevScroll = APP.querySelector('.scroll'); const st = prevScroll ? prevScroll.scrollTop : 0;
  APP.className = 'app ' + (scr.surface || '') + (IN_TG ? ' tgapp' : '') + (anim ? ' nv' : '');
  const html = (scr.html || '').replace(/\{E\}/g, anim ? 'enter' : '');
  if (scr.raw) { APP.innerHTML = html; }
  else {
    const head = IN_TG ? '' : `<header class="tg">${scr.back ? `<button class="tg-b" data-a="back">${ic('back')} Назад</button>` : `<button class="tg-b" data-a="${scr.tabs ? 'tobot' : 'close'}">${scr.tabs ? ic('back') : ic('close')} ${scr.tabs ? 'Бот' : 'Закрыть'}</button>`}
      <span class="tg-t"><b>VibeU</b><span>мини-приложение</span></span><button class="tg-b" aria-label="Меню" data-a="toast" data-v="Меню Telegram: настройки, поделиться, обновить">${ic('dots')}</button></header>`;
    let foot = '';
    if (scr.tabs) {
      foot = `<nav class="tabbar">${[['home', 'Главная', 'home'], ['profs', 'Профессии', 'bag'], ['unis', 'Университеты', 'uni'], ['path', 'Мой путь', 'path']].map(([id, n, i]) => `<button class="tab ${scr.tabs === id ? 'on' : ''}" data-a="tab" data-v="${id}"><i>${ic(i)}</i>${n}</button>`).join('')}</nav>`;
    } else if (scr.foot) foot = `<div class="foot">${scr.foot}</div>`;
    else if (scr.main) foot = `<div class="foot"><button class="mainbtn" data-a="${scr.main.a}" data-v="${scr.main.v || ''}" ${scr.main.disabled ? 'disabled' : ''}>${esc(scr.main.text)}</button>${scr.sub ? `<button class="subbtn" data-a="${scr.sub.a}">${esc(scr.sub.text)}</button>` : ''}</div>`;
    APP.innerHTML = head + `<div class="scroll${anim && navDir ? ' in-' + navDir : ''}">${html}</div>` + foot;
    const sc = APP.querySelector('.scroll'); if (sc) sc.scrollTop = anim ? 0 : st;
  }
  navDir = '';
  if (def.after) def.after();
  const chat = document.getElementById('chat'); if (chat) chat.scrollTop = chat.scrollHeight;
  runCounters();
  syncTelegram(scr);
  document.querySelectorAll('.proto-btn[data-a="theme"]').forEach((b) => b.classList.toggle('on', b.dataset.v === document.documentElement.dataset.theme));
  checkBadges();
}
const toHex = (c) => { const m = String(c).match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map((x) => Math.round(+x).toString(16).padStart(2, '0')).join('') : '#ffffff'; };
function syncTelegram(scr) {
  if (!IN_TG) return;
  const bg = toHex(getComputedStyle(APP).backgroundColor);
  try { TG.setHeaderColor(bg); } catch (e) {}
  try { TG.setBackgroundColor(bg); } catch (e) {}
  try { if (TG.setBottomBarColor) TG.setBottomBarColor(bg); } catch (e) {}
  /* системная «Назад» нужна на всех экранах, кроме корневых: иначе с оплаты и результата не выйти */
  try { (scr.back || (scr.close && (S.back.length > 0 || S.onboarded))) ? TG.BackButton.show() : TG.BackButton.hide(); } catch (e) {}
}
setInterval(() => { const el = document.getElementById('cd'); if (el) el.textContent = untilMidnight(); }, 1000);
/* фото вузов: если картинка не загрузилась — остаётся фирменная заглушка */
document.addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && t.closest && t.closest('.ph,.ucph,.ulogo')) { const l = t.closest('.ulogo'); if (l) { l.classList.add('txt'); l.textContent = t.alt.replace('Логотип ', ''); } else t.remove(); } }, true);

/* ---------------- свайп-жест ---------------- */
function bindSwipe(cb) {
  cb = cb || swipeAnswer;
  const el = document.getElementById('swcard'); if (!el) return;
  let x0 = 0, dx = 0, on = false;
  const yes = el.querySelector('.stamp.yes'), no = el.querySelector('.stamp.no');
  el.addEventListener('pointerdown', (e) => { on = true; x0 = e.clientX; dx = 0; el.setPointerCapture(e.pointerId); el.style.transition = 'none'; });
  el.addEventListener('pointermove', (e) => { if (!on) return; dx = e.clientX - x0; el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; yes.style.opacity = Math.max(0, dx / 90); no.style.opacity = Math.max(0, -dx / 90); });
  const end = () => { if (!on) return; on = false; el.style.transition = ''; if (Math.abs(dx) > 90) cb(dx > 0); else { el.style.transform = ''; yes.style.opacity = 0; no.style.opacity = 0; } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
function swipeAnswer(like) {
  const el = document.getElementById('swcard'); const c = SW[S.swipe.i]; if (!c) return;
  haptic('sel');
  (like ? S.swipe.likes : S.swipe.dislikes).push(c.id);
  if (el) { el.style.transform = `translateX(${like ? 420 : -420}px) rotate(${like ? 24 : -24}deg)`; el.style.opacity = 0; }
  setTimeout(() => {
    S.swipe.i++; save();
    if (S.swipe.i >= SW.length) { delete S.snap.swipe; haptic('ok'); go('dirres', {}, { replace: true }); } else render();
  }, 240);
}

/* ---------------- действия ---------------- */
let justBuilt = false;
const probeStep = () => { const r = S.probeRun, pr = r && byId(PROBES, r.id); return pr ? pr.steps[r.i] : null; };
const A = {
  back: goBack,
  close() { if (S.onboarded || S.back.length) { goBack(); return; } if (IN_TG) { TG.close(); return; } go('bot', {}, { replace: true }); },
  gohome() { home('home'); },
  lvlok() { FX.querySelectorAll('.lvlup').forEach((x) => x.remove()); render(); },
  mydirs() { go('dirres'); },
  tobot() { if (IN_TG) { TG.close(); return; } go('bot'); },
  open() { if (S.onboarded) home(); else { S.startedAt = S.startedAt || Date.now(); go('intro'); } },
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
    else if (v === 'tower') { home('home'); go('tower'); }
  },
  botlater() {
    if (!IN_TG) { go('bot', { later: true }); return; }
    sheet(`<p class="h2">Уведомления в боте</p><p class="bs mt8" style="color:var(--text-2)">Дайджест вузов раз в неделю, шаги плана и проба дня. Не чаще одного сообщения в день.</p>
      <div class="seg mt16"><button class="${S.notify !== false ? 'on' : ''}" data-a="notify" data-v="1">Включены</button><button class="${S.notify === false ? 'on' : ''}" data-a="notify" data-v="0">Выключены</button></div>
      <button class="subbtn mt16" data-a="closesheet">Готово</button>`);
  },
  startflow() { haptic('tap'); S.startedAt = S.startedAt || Date.now(); go('meet'); },
  grade(v) { S.profile.grade = v; haptic('sel'); save(); render(); },
  city(v) { S.profile.city = v; haptic('sel'); save(); render(); },
  subj(v) { const s = S.profile.subjects; const i = s.indexOf(v); if (i >= 0) s.splice(i, 1); else if (s.length < 4) s.push(v); else { toast('Максимум 4 предмета', 'close'); return; } haptic('sel'); save(); render(); },
  money(v) { S.profile.money = v; haptic('sel'); save(); render(); },
  meetdone() { haptic('tap'); go('stage', { n: 1 }); },
  stagego(v) {
    haptic('tap');
    if (v === 'stage2') return go('stage', { n: 2 });
    if (v === 'stage3') return go('stage', { n: 3 });
    if (v === 'stage4') return go('stage', { n: 4 });
    if (v === 'vibe') { if (!vibeDone(S.vibe)) S.vibe = { i: 0, a: [], ord: [] }; else S.vibe.i = 0; return go('vibe', {}, { replace: true }); }
    if (v === 'swipe') { S.swipe = { i: 0, likes: [], dislikes: [] }; return go('swipe', {}, { replace: true }); }
    go(v, {}, { replace: true });
  },
  vibeans(v) {
    const k = Number(v), at = S.vibe.i; S.vibe.a[at] = k; haptic('sel'); save(); render();
    setTimeout(() => {
      if (S.route.name !== 'vibe' || S.vibe.i !== at) return;
      if (at + 1 < VQ.length) { S.vibe.i++; navDir = 'fwd'; save(); render(); }
      else { haptic('ok'); delete S.snap.vibe; go('vibres', {}, { replace: true }); setTimeout(confetti, 200); }
    }, 280);
  },
  share() {
    const a = myArch(); closeSheet();
    sheet(`<div class="share"><span class="sstar">${starSvg(2.5)}</span><span class="slogo" role="img" aria-label="vibeU*"></span>
      <div><p class="cap" style="color:#9A9A94">Мой вайб</p><p class="sbig mt8">${esc(a.name)}</p><p class="h3 mt12" style="color:#fff">${esc(a.tagline || '')}</p>
      <div class="ava m mt16">${myAva('lime')}</div></div>
      <p class="bs" style="color:#9A9A94">А какой вайб у тебя? Пройди в боте VibeU — 10 минут.</p></div>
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
  notify(v) { S.notify = v === '1'; haptic('sel'); save(); const sh = APP.querySelector('.scrim'); if (sh) { closeSheet(); render(); A.botlater(); } else render(); },
  finish() {
    S.onboarded = true; markActive(); haptic('ok'); home('home');
    if (S.paid.start) return;
    S.paid.start = today(); S.xp = Math.max(S.xp, 20); S.coins += 50; save(); render();
    const min = S.startedAt ? Math.max(1, Math.min(59, Math.round((Date.now() - S.startedAt) / 60000))) : 10;
    setTimeout(() => { confetti(); flyCoins(50); toast(`Профиль собран за ${min} мин. Держи 50 коинов на первый этаж башни!`, 'coin'); }, 200);
  },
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
  tower() { go('tower'); },
  quests() { go('quests'); },
  prizes() { go('prizes'); },
  friends() { go('friends'); },
  compat(v) { go('compat', { id: v }); },
  week() { go('week'); },
  digest() { go('digest'); dailyNews(); },
  game() { go('game'); },
  gstart() { GAME.start(); },
  pod() { const p = probeOfDay(); if (p) A.probe(p.id); },
  career(v) { S.careerDir = v; haptic('sel'); save(); render(); },
  build() {
    const n = S.floors; if (n >= 8) return;
    if (level() < FLOOR_LEVEL[n]) { toast(`Нужен уровень ${FLOOR_LEVEL[n]} — опыт дают пробы, квесты и шаги плана`, 'lock'); return; }
    if (S.coins < FLOOR_COST[n]) { toast(`Не хватает ${FLOOR_COST[n] - S.coins} коинов — квесты и забег помогут`, 'coin'); return; }
    S.coins -= FLOOR_COST[n]; S.floors++; justBuilt = true; haptic('ok'); markActive(); save(); render(); justBuilt = false;
    setTimeout(() => { confetti(); toast(S.floors >= 8 ? `Башня «${career().name}» построена!` : `Этаж ${S.floors}: ${career().st[S.floors - 1]}`, 'tower'); }, 420);
  },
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
  qstart(v) { S.quests[v] = Object.assign({}, S.quests[v], { started: today() }); haptic('tap'); save(); render(); toast('Квест взят — напомним в боте', 'flag'); },
  qcheck() { Object.assign(S.qrun, { step: 'check', ans: [], result: null, qs: null }); save(); render(); },
  qretry() { Object.assign(S.qrun, { ans: [], result: null, qs: null }); save(); render(); },
  qans(v) {
    const r = S.qrun; r.ans.push(Number(v)); haptic('sel');
    if (r.ans.length >= r.qs.length) r.result = { score: r.qs.reduce((s, x, i) => s + (r.ans[i] === x.c ? 1 : 0), 0) };
    save(); render();
  },
  qtext(v) {
    const q = questList().find((x) => x.id === v); const vals = q.check.ph.map((_, i) => ((document.getElementById('qt' + i) || {}).value || '').trim());
    if (vals.some((x) => x.length < 3)) { toast('Заполни все поля — хотя бы пару слов', 'close'); return; }
    A.qclaim(v);
  },
  qclaim(v) {
    const q = questList().find((x) => x.id === v); if (!q || questDone(q)) return;
    S.quests[v] = Object.assign({}, S.quests[v], { done: today(), code: q.prize ? code4() : null }); S.qrun = null;
    haptic('ok'); reward(q.xp, q.coins, 'квест'); lastKey = ''; render(); setTimeout(confetti, 150);
  },
  redeem(v) {
    const z = byId(PRIZES, v); if (!z || S.prizes[v]) return;
    if (S.coins < z.price) { toast(`Не хватает ${z.price - S.coins} коинов`, 'coin'); return; }
    S.coins -= z.price; S.prizes[v] = code4(); haptic('ok'); save(); render(); confetti(); toast('Приз твой — код в карточке', 'gift');
  },
  compare() { if (!S.pro) { toast('Сравнение вузов — в Pro', 'lock'); setTimeout(() => go('paywall'), 500); return; } go('compare'); },
  fav(v) {
    const i = S.favs.indexOf(v);
    if (i >= 0) { S.favs.splice(i, 1); toast('Убрано из шортлиста', 'heart'); }
    else if (!S.pro && S.favs.length >= 3) { toast('В бесплатной версии — 3 вуза в шортлисте', 'lock'); setTimeout(() => go('paywall'), 600); return; }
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
  movepro() { track('move_pro_tap'); go('paywall'); },
  movehome(v) { S.moveHome = v; save(); render(); },
  housing(v) { track('housing_tap', { id: v }); toast('Жильё от партнёров появится к открытому запуску', 'home'); },
  radar() { track('radar_open', { from: S.route.name === 'app' ? S.route.p.tab : S.route.name }); go('radar'); },
  radarpro(v) { track('radar_pro_tap', { what: v }); go('paywall'); },
  pair(v) { S.profile.pair = v; track('radar_pair', { pair: v }); save(); render(); },
  road(v) {
    const t = roadTask(v); if (!t) return;
    const au = ROAD_AUTO[v];
    if (S.road[v]) { if (S.proof[v]) proofSheet(t); return; }
    if (au) {
      if (!au.ok()) { toast(au.go, 'bolt'); setTimeout(() => (au.a === 'tab' ? home(au.v) : go(au.a)), 600); return; }
      S.road[v] = today(); haptic('ok'); markActive(); save(); render(); rewardOnce('road:' + v, t.xp || 10, 15, 'шаг плана'); return;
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
    render(); rewardOnce('road:' + v, t.xp || 10, 15 + (img ? 10 : 0), img ? 'шаг плана + фото' : 'шаг плана');
  },
  unroad(v) { delete S.road[v]; delete S.proof[v]; closeSheet(); save(); render(); toast('Отметку сняли', 'check'); },
  dil(v) { const d = S.daily[today()] || (S.daily[today()] = {}); const first = !d.dil; d.dil = v; haptic('sel'); save(); render(); if (first) { S.coins += 10; markActive(); save(); render(); toast('+10 коинов · дилемма дня', 'coin'); flyCoins(10); } checkDailyBonus(); },
  poll(v) { const d = S.daily[today()] || (S.daily[today()] = {}); d.poll = v; haptic('sel'); save(); render(); },
  probe(v) {
    if (!S.pro && !S.probes[v] && freeProbeUsed()) { toast('Бесплатная проба на сегодня уже была — новая завтра', 'lock'); setTimeout(() => go('paywall'), 700); return; }
    S.probeRun = { id: v, i: -1, picks: [], res: [], ord: {}, tmp: null }; S.rankBefore = dirRank().map((d) => d.id); save(); go('probe', { id: v });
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
    al[k] += d; haptic('sel'); save(); render();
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
  pnext() { const r = S.probeRun; r.i++; probeInit(); haptic('tap'); navDir = 'fwd'; save(); render(); },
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
    const pr = byId(PROBES, id); const pf = pr && byId(PROFS, pr.profession);
    sheet(`<p class="cap">Проба пройдена${first ? ' · +30 опыта · +20 коинов' : ''}</p><p class="h2 mt4">${first ? 'Новая карта в коллекции' : 'Профиль обновился'}</p>
      ${pf ? `<div class="row mt16"><span class="cc tried big flip">${ic(pf.direction)}<span>${esc(pf.name)}</span></span><div class="grow"><p class="lbl">${first ? 'Лаймовая карта — ты это пробовал' : 'Карта уже в коллекции'}</p><p class="bs mt4" style="color:var(--text-2)">${collCount()} из ${PROFS.length} профессий открыто</p></div></div>` : ''}
      <p class="h3 mt24">Твой топ направлений сейчас</p><div class="stack mt12">${rows}</div>
      ${pf ? `<button class="mainbtn mt24" data-a="sheetprof" data-v="${pf.id}">Открыть карту профессии</button><button class="subbtn" data-a="closesheet">Потом</button>` : '<button class="mainbtn mt24" data-a="closesheet">Круто</button>'}`);
    if (first) { reward(30, 20, 'проба'); setTimeout(confetti, 150); checkDailyBonus(); }
  },
  sheetprof(v) { closeSheet(); A.prof(v); },
  interests() { if (intFull(S.interests.a)) S.snap.int = S.interests.a.slice(); S.interests = { i: 0, a: [] }; save(); go('interests'); },
  intans(v) {
    const at = S.interests.i; S.interests.a[at] = Number(v); haptic('sel'); save(); render();
    setTimeout(() => {
      if (S.route.name !== 'interests' || S.interests.i !== at) return;
      if (at + 1 < IQ.length) { S.interests.i++; navDir = 'fwd'; save(); render(); }
      else { delete S.snap.int; markActive(); haptic('ok'); go('intres', {}, { replace: true }); if (rewardOnce('int', 40, 30, 'тест интересов')) setTimeout(confetti, 200); }
    }, 260);
  },
  'redo-vibe'() { if (vibeDone(S.vibe)) S.snap.vibe = S.vibe.a.slice(); S.vibe = { i: 0, a: [], ord: [] }; save(); go('vibe'); },
  'redo-swipe'() { if (S.swipe.i >= SW.length) S.snap.swipe = { likes: S.swipe.likes.slice(), dislikes: S.swipe.dislikes.slice() }; S.swipe = { i: 0, likes: [], dislikes: [] }; save(); go('swipe'); },
  paywall(v) { track('paywall_open', { from: S.route.name === 'app' ? S.route.p.tab : S.route.name, what: v || null }); go('paywall', v === 'parent' ? { focus: 'parent' } : {}); },
  paypick(v) { S.payPick = v; haptic('sel'); S.route.p = Object.assign({}, S.route.p, { touched: true }); save(); render(); },
  pay(v) {
    track('pay_tap', { plan: v, from: (S.back[S.back.length - 1] || {}).name || null });
    const n = { sub: ['VibeU Pro · подписка', 'Первые 7 дней бесплатно, потом 360 Stars в месяц', '0'], pass: ['Пропуск «до ЕНТ»', '1 440 Stars · 6 месяцев', '1440'], parent: ['Отчёт для родителей', '250 Stars · разово', '250'] }[v];
    sheet(`<div class="row"><img src="icon.svg" alt="" width="48" height="48" style="border-radius:14px"><div class="grow"><p class="lbl">${n[0]}</p><p class="cap mt4" style="color:#9A9A94">${n[1]}</p></div></div>
      <div class="card mt16" style="background:#262626"><div class="row"><span class="bs grow" style="color:#9A9A94">К оплате сейчас</span><span class="h3" style="display:flex;align-items:center;gap:6px;color:#D4FF00">${n[2]} <span style="width:20px;height:20px;display:inline-flex">${starIcon}</span></span></div></div>
      <p class="cap mt12" style="color:#9A9A94">Прототип: это имитация окна оплаты Telegram Stars. Ничего не списывается.</p>
      <button class="mainbtn mt16" data-a="paid" data-v="${v}">${v === 'sub' ? 'Начать пробный период' : 'Подтвердить и оплатить'}</button><button class="subbtn" style="background:#262626;color:#fff" data-a="closesheet">Отмена</button>`, 'starsheet');
  },
  paid(v) {
    track('paid', { plan: v, from: (S.back[S.back.length - 1] || {}).name || null }); closeSheet(); if (v !== 'parent') { S.pro = true; S.proPlan = v; }
    haptic('ok'); save(); home(v === 'parent' ? 'path' : 'home');
    setTimeout(() => { confetti(); toast(v === 'parent' ? 'Отчёт для родителей готов — пришлём PDF в бот' : 'Pro открыт: все пробы, разборы и вузы', 'star'); }, 150);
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
    else if (v === 'intro') { S.startedAt = Date.now(); go('intro'); }
    else if (v === 'botlater') { if (!S.onboarded) demoProfile(); go('bot', { later: true }); }
    else { if (!S.onboarded) demoProfile(); if (v === 'app') home('home'); else { home('home'); go(v); } }
  },
  reset() { sheet(`<p class="h2">Сбросить прогресс?</p><p class="bs mt8" style="color:var(--text-2)">Тесты, профиль, коины и башня начнутся с нуля. Это только в этом браузере.</p><button class="mainbtn mt24" data-a="resetok">Сбросить</button><button class="subbtn" data-a="closesheet">Отмена</button>`); },
  resetok() { closeSheet(); const th = S.theme; S = fresh(); S.theme = th; Object.keys(shown).forEach((k) => delete shown[k]); save(); lastKey = ''; render(); }
};

/* быстрый демо-профиль, чтобы сразу смотреть вкладки */
function demoProfile() {
  S.profile = { grade: '10', city: 'Алматы', subjects: ['math', 'inf', 'eng'], money: 'grant', ent: null };
  S.vibe = { i: VQ.length - 1, a: VQ.map((q) => { const k = q.options.findIndex((o) => o.archetype === 'starter'); return k >= 0 ? k : 0; }), ord: [] };
  S.swipe = { i: SW.length, likes: SW.filter((c) => arr(c.directions).some((d) => d === 'it' || d === 'biz')).map((c) => c.id), dislikes: [] };
  S.onboarded = true; S.xp = Math.max(S.xp, 20); S.coins = Math.max(S.coins, 50); markActive(); save();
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
render();
})();
