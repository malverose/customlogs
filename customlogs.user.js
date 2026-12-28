// ==UserScript==
// @name         CustomLogs - Rodina RP
// @namespace    customlogs.rodina
// @version      6.2.0
// @description  CustomLogs - релизная версия: поиск, логи, профиль и инструменты Rodina RP
// @match        https://rodina.logsparser.info/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @connect      forum.rodina-rp.com
// @connect      ipwho.is
// @connect      ipinfo.io
// @connect      api.ipinfo.io
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/customkaa/customlogs/main/customlogs.user.js
// @downloadURL  https://raw.githubusercontent.com/customkaa/customlogs/main/customlogs.user.js
// ==/UserScript==

(function () {
  'use strict';

  if (GM_getValue('cl_deleted', false)) return;

  /* =========================================================
     НАСТРОЙКИ
     ========================================================= */
  const VERSION = 'v6.2.0';
  const VERSION_NUM = '6.2.0';
  const UPDATE_URL = 'https://raw.githubusercontent.com/customkaa/customlogs/main/customlogs.user.js';
  const FORUM_URL = 'https://forum.rodina-rp.com/threads/1144/post-6319999';
  const OWNER_NICK = 'custom';
  const OWNER_PASS = '22222';

  const IDLE_MS = 7 * 60 * 1000;
  const UPD_CHECK_MS = 30 * 60 * 1000;
  const UPD_BLOCK_MS = 24 * 60 * 60 * 1000;   // через 24 часа после выхода версии скрипт не работает
  const STREAK_RESET_DAYS = 7;
  const STREAK_PROTECT = 200;
  const ROW_CAP = 500000;
  const MAX_RENDER = 3000;
  const JOBS_CAP = 30;
  const SAVE_EVERY = 5;
  const DAY_MS = 86400000;
  const POPUP_MS = 15000;
  const WARN_MS = 3000;
  const FILE_CD_MS = 5000;
  const MAX_UPLOAD_MB = 20;
  const CD_MIN = 0.5, CD_MAX = 60, CD_DEF = 5;
    const WAIT_MS = 5 * 60 * 1000;               // ошибка сайта (409/429/503): ждём 5 минут
  const MAX_WAITS = 6;

  const WARN_TEXT = 'Скрипт - неофициальное дополнение к сайту логов. Автор скрипта не несёт ответственности за последствия его использования. Не злоупотребляй массовыми запросами, соблюдай правила сервера и не передавай свой аккаунт посторонним.';
  const WELCOME_TXT = '';

  /* ---------- Персонажи ----------
     fx - анимация меню: Айзен - сакура, Канеки - звёздочки, остальные без анимации */
  const CHARS = [
    { id: 'makima', name: 'Макима', short: 'Макима', img: 'https://i.imgur.com/TOxkAtu.png', bg: '#7f1d1d',
      theme: { accent: '#7f1d1d', panel: '#000000', hover: '#7f1d1d' }, fx: 'off' },
    { id: 'aizen', name: 'Айзен Соскэ', short: 'Айзен', img: 'https://i.imgur.com/IrDzzcC.png', bg: '#f9a8d4',
      theme: { accent: '#f472b6', panel: '#000000', hover: '#f472b6' }, fx: 'sakura' },
    { id: 'kaneki', name: 'Кен Канеки', short: 'Канеки', img: 'https://i.imgur.com/3PNi6gP.png', bg: '#7f1d1d',
      theme: { accent: '#ef4444', panel: '#000000', hover: '#ef4444' }, fx: 'stars' },
    { id: 'rebecca', name: 'Ребекка', short: 'Ребекка', img: 'https://usmall.ru/image/1598/08/10/231b6625d9e394c744dc67e03221551d.png', bg: '#166534',
      theme: { accent: { g: true, c1: '#166534', c2: '#4ade80' }, panel: '#052e16', hover: '#4ade80' }, fx: 'off' },
  ];

  /* ---------- Администрация по серверам (автоподсветка выбранного сервера) ----------
     Заполняется так: groups: [{ title: 'Куратор', people: [['Ник_Фамилия', 'Короткое', 'Должность'], ...] }]
     title группы - это должность; цвет группы берётся по ней, а если у человека должность
     записана нестандартно, он окрашивается цветом своей группы. */
  const ADMIN_SERVERS = [
    { id: '501', title: 'Центральный', groups: [] },
    { id: '502', title: 'Южный', groups: [] },
    { id: '503', title: 'Северный', groups: [] },
    { id: '504', title: 'Восточный', groups: [] },
    { id: '505', title: 'Западный', groups: [] },
    { id: '506', title: 'Приморский', groups: [] },
    { id: '507', title: 'Федеральный', groups: [] },
    { id: '601', title: 'Москва', groups: [] },
    { id: '602', title: 'Санкт-Петербург', groups: [] },
    { id: '603', title: 'Екатеринбург', groups: [] },
  ];
  const ADMIN_FORUM_POSTS = [
    { id: '501', postId: '1144', url: 'https://forum.rodina-rp.com/threads/1144/' },
    { id: '502', postId: '232756', url: 'https://forum.rodina-rp.com/threads/1144/post-232756' },
    { id: '503', postId: '327643', url: 'https://forum.rodina-rp.com/threads/1144/post-327643' },
    { id: '504', postId: '525255', url: 'https://forum.rodina-rp.com/threads/1144/post-525255' },
    { id: '505', postId: '3059312', url: 'https://forum.rodina-rp.com/threads/1144/post-3059312' },
    { id: '506', postId: '4065528', url: 'https://forum.rodina-rp.com/threads/1144/post-4065528' },
    { id: '507', postId: '4495532', url: 'https://forum.rodina-rp.com/threads/1144/post-4495532' },
    { id: '601', postId: '5652704', url: 'https://forum.rodina-rp.com/threads/1144/post-5652704' },
    { id: '602', postId: '6319999', url: 'https://forum.rodina-rp.com/threads/1144/post-6319999' },
    { id: '603', postId: 'first', url: 'https://forum.rodina-rp.com/threads/1395033/' },
  ];
  // Цвета должностей в списке администрации
  const POS_COL = {
    'главный администратор': '#228B22', 'га': '#228B22',
    'заместитель га': '#7CFC00', 'зам. га': '#7CFC00', 'зга': '#7CFC00',
    'куратор': '#8A2BE2',
    'администратор': '#4169E1',
    'мл. администратор': '#FFD700', 'мл.администратор': '#FFD700', 'младший администратор': '#FFD700',
    'хелпер': '#87CEFA',
  };
  const posColor = p => POS_COL[String(p || '').toLowerCase().replace(/\s+/g, ' ').trim()] || '';

  /* ---------- Списки ---------- */
  const TIERS = [
    { d: 0, c: '#6b7280', id: 'dim', name: 'огонёк ещё не набран' },
    { d: 10, c: '#9ca3af', id: 'grey', name: 'серый' },
    { d: 25, c: '#3b82f6', id: 'blue', name: 'синий' },
    { d: 50, c: '#22c55e', id: 'green', name: 'зелёный' },
    { d: 100, c: '#facc15', id: 'yellow', name: 'жёлтый' },
    { d: 200, c: '#ef4444', id: 'red', name: 'красный' },
    { d: 365, c: '#ef4444', id: 'grad', name: 'разноцветный' },
  ];
  const SELF_POSITIONS = ['Администратор', 'Куратор', 'Заместитель ГА', 'Главный Администратор'];
  const POS_VER = 3;
  const ROLE_COLOR = {
    'Разработчик': ['#FF0000', '#A52A2A'],
    'Главный Администратор': ['#228B22', '#008000'],
    'Заместитель ГА': ['#90EE90', '#98FB98'],
    'Куратор': ['#9370DB', '#6A5ACD'],
    'Администратор': ['#1E90FF', '#4169E1'],
    'Пользователь': ['#9ca3af', '#6b7280'],
  };
  const filtersFor = role => ['probiv', 'virt'];
  const LIMITS = [100, 500, 1000];
  const PER_OPTIONS = [100, 200, 500, 1000];
  const SERVERS = [
    ['501', 'Центральный'], ['502', 'Южный'], ['503', 'Северный'], ['504', 'Восточный'],
    ['505', 'Западный'], ['506', 'Приморский'], ['507', 'Федеральный'],
    ['601', 'Москва (Mobile)'], ['602', 'Санкт-Петербург (Mobile)'], ['603', 'Екатеринбург'],
  ];
  function detectSiteServer() {
    const candidates = [
      ...document.querySelectorAll('.navbar-nav .badge, .navbar .badge, .badge-secondary, .navbar-text, .nav-item span'),
    ];
    const text = candidates.map(el => (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()).join(' | ');
    const map = [
      ['централь', '501'], ['южн', '502'], ['север', '503'], ['восточ', '504'],
      ['запад', '505'], ['примор', '506'], ['федерал', '507'],
      ['москва', '601'], ['санкт-петербург', '602'], ['екатеринбург', '603'],
    ];
    const match = map.find(([name]) => text.includes(name));
    return match ? match[1] : '';
  }
  const PALETTE = [
    ['Черный', '#000000'], ['Белый', '#ffffff'], ['Красный', '#ef4444'],
    ['Темно-синий', '#1e3a8a'], ['Розовый', '#ec4899'], ['Фиолетовый', '#8b5cf6'],
  ];
  const DEF_THEME = {
    accent: { g: false, c1: '#000000', c2: '#3b82f6' },
    panel: { g: false, c1: '#ffffff', c2: '#e5e7eb' },
    hover: { g: false, c1: '#000000', c2: '#ec4899' },
  };
  const STOCK_THEME = {
    accent: { g: false, c1: '#ffffff', c2: '#ffffff' },
    panel: { g: false, c1: '#000000', c2: '#000000' },
    hover: { g: false, c1: '#ffffff', c2: '#ffffff' },
  };
  const THEME_LABELS = { accent: 'Цвет менюшки', panel: 'Фон менюшки', hover: 'Наведение' };
  const FX_TYPES = [
    ['off', 'Выкл', ''], ['bow', 'Бантики', '🎀'], ['bolt', 'Молнии', '⚡'],
    ['snow', 'Снежинки', '❄️'], ['bat', 'Летучие мыши', '🦇'], ['sakura', 'Сакура', '🌸'],
    ['stars', 'Звёздочки', '✦'],
  ];
  const FX_EMOJI = { bow: '🎀', bolt: '⚡', snow: '❄️', bat: '🦇', sakura: '🌸' };
  const FX_COLORS = [
    ['auto', 'Авто (под фон)'], ['#ffffff', 'Белый'], ['#000000', 'Чёрный'], ['#9ca3af', 'Серый'],
    ['#ef4444', 'Красный'], ['#3b82f6', 'Синий'], ['#8b5cf6', 'Фиолетовый'], ['#ec4899', 'Розовый'],
    ['#facc15', 'Жёлтый'], ['#22c55e', 'Зелёный'],
  ];
  const PMODES = {
    nick: { label: 'Ник игрока' },
    kw: { label: 'Ключевые слова' },
    type: { label: 'Тип запроса' },
  };
  const MECH_FIELDS = [
    ['auto', 'Продажа авто'], ['biz', 'Продажа бизнеса'], ['acc', 'Продажа аксессуара'],
    ['trans', 'Перевод'], ['lvl', 'Уровень игрока'],
  ];
  const MSG_ID = { probiv: '#cl-msg-p', mech: '#cl-msg-m', virt: '#cl-msg-v' };
  const KIND_TITLE = { virt: 'Вирты', probiv: 'Пробив', mech: 'Махинации', bans: 'Баны', accountBans: 'Баны аккаунтов' };
  const BRANDS = ['Tesla', 'Ferrari', 'Porsche', 'Mitsubishi', 'BMW', 'Mercedes', 'Lada', 'Kia', 'Toyota', 'Nissan',
    'Mazda', 'Hyundai', 'Audi', 'IVECO', 'ВАЗ', 'ГАЗ', 'УАЗ', 'Ford', 'Honda', 'Volkswagen', 'Skoda', 'Lexus',
    'Chevrolet', 'Jeep', 'Subaru', 'Renault', 'Peugeot', 'Opel', 'Volvo', 'Land Rover', 'Jaguar', 'Mini'];

  const TRANSFER_RE = /(передал|перевел|отправил|перевод)/i;
  const SALE_RE = /(продал|продажа|продажу)/i;
  const CAR_RE = new RegExp(`(т\\/с|транспорт|автомоб|машин|\\bавто\\b|${BRANDS.map(b => b.replace(/ /g, '\\s')).join('|')})`, 'i');
  const BIZ_RE = /бизнес/i;
  const ACC_RE = /аксесс/i;
  const EARN_RE = /(получил|заработал|выручк|продал|доход|выигрыш)/i;
  const SPEND_RE = /(потратил|оплатил|заплатил|штраф|купил|отдал|передал|перевел)/i;
  const IP_RE = /\b\d{1,3}(?:\.\d{1,3}){3}\b/g;
  // Токен IPinfo нужен только для чтения геоданных; не даёт доступ к аккаунту пользователя.
  const IPINFO_TOKEN = 'b6d21c7b9184da';
  const IPINFO_CACHE_KEY = 'cl_ipinfo_cache_v1';
  const IPINFO_CACHE_TTL = 30 * DAY_MS;
  const MONEY_TXT_RE = /\d(?:[\d ,]*\d)?\s*(?:руб\.?|денег|AZ[\s-]?Coins?|AZ\b|\$)/gi;

  /* ---------- История версий ---------- */
  const CHANGELOG = [
    { version: '6.2.0', date: '27.12.2026', items: [
      { type: 'Добавлено', text: 'Баны: значок СТОП у забаненных, проверка за период, сохранение в «Логирование»' },
      { type: 'Добавлено', text: 'Окно аккаунта у ника, расстояние между IP, подсветка админов прямо в логах' },
      { type: 'Изменено', text: 'IP размываются, а не удаляются; в «Мусоре» тумблеры; новые уведомления и стоковый аватар' },
      { type: 'Исправлено', text: 'Список админов по серверам (включая Северный и Екатеринбург), таймер, перетаскивание фото' },
    ] },
    { version: '6.0.5', date: '26.12.2026', items: [
      { type: 'Исправлено', text: 'Гирлянды закреплены по краям страницы и выведены поверх интерфейса сайта' },
      { type: 'Исправлено', text: 'Кнопка запуска перемещается только при зажатом Alt; самопроизвольное движение отключено' },
      { type: 'Исправлено', text: 'Возвращена работа навигации назад; исправлен обрыв привязки обработчиков профиля' },
      { type: 'Добавлено', text: 'Отдельное окно авторизации и регистрации с настройкой автоматического входа' },
      { type: 'Добавлено', text: 'Отдельное окно редактирования аватара и баннера из профиля' },
    ] },
    { version: '6.0.4', date: '26.12.2026', items: [
      { type: 'Изменено', text: 'Гирлянды перенесены на боковые края сайта, усилено свечение лампочек; снег сохранён' },
      { type: 'Изменено', text: 'В профиле без аватара показывается первая буква ника, увеличен PNG-персонаж кнопки запуска' },
      { type: 'Изменено', text: 'Таймер работы встроен в кнопку запуска и перемещается вместе с ней' },
      { type: 'Добавлено', text: 'Аватар и баннер можно менять как в настройках, так и непосредственно в профиле' },
      { type: 'Изменено', text: 'Подправлены компактность и визуальное оформление профиля' },
    ] },
    { version: '6.0.1', date: '26.12.2026', items: [
      { type: 'Исправлено', text: 'Карточки «Пробив» и «Вирты» выровнены по центру' },
      { type: 'Изменено', text: 'Переключатели IP, денег и времени снова имеют подписи и полностью скрывают выбранные столбцы' },
      { type: 'Добавлено', text: 'Интеграция IPinfo для данных страны и ASN; координаты берутся из доступного источника геолокации' },
      { type: 'Изменено', text: 'Компактные настройки профиля, PNG-персонаж кнопки запуска, мини-гирлянда, снег на сайте и собственные фразы фильтра «Мусор»' },
    ] },
    { version: '5.8.0', date: '11.12.2026', global: true, items: [
      { type: 'Исправлено', text: 'Администрация загружается раздельно по девяти серверным постам форума' },
      { type: 'Удалено', text: 'Махинатор убран из меню поиска и логирования' },
      { type: 'Добавлено', text: 'Поиск банов за выбранную дату с отметкой и подсказкой по бану' },
      { type: 'Добавлено', text: 'Аватар профиля используется как кнопка запуска; без аватара показывается первая буква ника' },
      { type: 'Добавлено', text: 'Быстрые переключатели скрытия IP, денег и даты рядом с кнопкой применения' },
      { type: 'Добавлено', text: 'Поиск общих IP у аккаунтов и примерное расстояние между геолокациями IP' },
      { type: 'Изменено', text: 'Упрощены переходы и внешний вид интерфейса; кнопки остановки выровнены по центру' },
    ] },
    { version: '5.7.0', date: '01.11.2026', global: true, items: [
      { type: 'Добавлено', text: 'Администрация разделена по серверам: 9 раскрывающихся списков, список по центру' },
      { type: 'Добавлено', text: 'Сердечко рядом с ником администратора с женским ником' },
      { type: 'Изменено', text: 'В списке администрации цветом выделена должность, а не ник' },
      { type: 'Изменено', text: 'Цвета должностей: ГА, зам. ГА, куратор, администратор, мл. администратор, хелпер; нестандартная должность берёт цвет своей группы' },
      { type: 'Изменено', text: 'Вкладка «Администрация» перемещена под «Главная»' },
      { type: 'Изменено', text: 'Персонаж на кнопке запуска больше не качается вверх-вниз' },
      { type: 'Исправлено', text: 'Ошибка запуска: лишняя переменная в конце скрипта прерывала инициализацию' },
    ] },
    { version: '5.6.0', date: '15.10.2026', global: true, items: [
      { type: 'Добавлено', text: 'Вкладка «Администрация» со списком по уровням и кнопкой обновления' },
      { type: 'Изменено', text: 'Админы подсвечиваются в результатах красным' },
      { type: 'Изменено', text: 'Деньги: получено зелёным, потрачено красным; марка и модель машины жёлтым' },
      { type: 'Изменено', text: 'ID скина и машины окрашены одинаково, без подсветки обычных цифр' },
      { type: 'Исправлено', text: 'Скрытие денег больше не прячет суммы в результатах проверки' },
      { type: 'Добавлено', text: 'Копирование строк ЛКМ: в пробиве, махинаторе и логах, без IP' },
      { type: 'Изменено', text: 'Махинатор по ключевым словам ищет похожие слова во всей строке' },
      { type: 'Исправлено', text: 'Проверка продолжается после ошибок сайта: ждёт 5 минут и продолжает' },
      { type: 'Изменено', text: 'Скрипт без обновления 24 часов перестаёт работать' },
      { type: 'Изменено', text: 'Фразы персонажа и цитаты каждые 2 минуты' },
    ] },
    { version: '5.5.0', date: '14.10.2026', items: [
      { type: 'Изменено', text: 'Фон меню блокирует цвета менюшки; стоковый вид' },
    ] },
  ];

  const KEY = {
    btnPos: 'cl_btn_pos', panelPos: 'cl_panel_pos', panelSize: 'cl_panel_size',
    menuBg: 'cl_menu_bg', menuBgPrev: 'cl_menu_bg_prev',
    bgUrl: 'cl_bg_url', bgPrev: 'cl_bg_prev', banner: 'cl_banner', blur: 'cl_blur',
    theme: 'cl_theme', ipHide: 'cl_ip_hide', dateHide: 'cl_date_hide', moneyHide: 'cl_money_hide',
    limit: 'cl_limit', limitOn: 'cl_limit_on', accounts: 'cl_accounts', session: 'cl_session',
    streak: 'cl_streak', tierSeen: 'cl_tier_seen', updRemote: 'cl_upd_remote', outdated: 'cl_outdated',
    autoUpd: 'cl_auto_upd', autoTried: 'cl_auto_tried', lastSeen: 'cl_last_seen',
    perReq: 'cl_per_req', cd: 'cl_cd', cdVer: 'cl_cd_ver',
    saveLogs: 'cl_save_logs', saveFile: 'cl_save_file', allowDl: 'cl_allow_dl',
    fx: 'cl_fx', jobs: 'cl_jobs', mechF: 'cl_mech_f', adminCache: 'cl_admin_cache', adminServers: 'cl_admin_servers',
    posVer: 'cl_pos_ver', ownerInit: 'cl_owner_init', roleFix: 'cl_role_fix',
    char: 'cl_char', charTheme: 'cl_char_theme', btnScale: 'cl_btn_scale', warnOff: 'cl_warn_off',
    workStart: 'cl_work_start', garbage: 'cl_garbage_settings', notify: 'cl_notify_settings', autoLogin: 'cl_auto_login',
  };
  const DEF = {
    btnPos: null, panelPos: null, panelSize: null,
    menuBg: '', menuBgPrev: '', bgUrl: '', bgPrev: '', banner: '', blur: 0,
    theme: {}, ipHide: true, dateHide: false, moneyHide: false,
    limit: 100, limitOn: false, accounts: {}, session: null,
    streak: { last: '', days: 0 }, tierSeen: '', updRemote: '', outdated: null,
    autoUpd: true, autoTried: '', lastSeen: '',
    perReq: 1000, cd: CD_DEF, cdVer: 0,
    saveLogs: false, saveFile: false, allowDl: false,
    fx: { type: 'snow', count: 10, speed: 10, color: 'auto', size: 100 },
    jobs: [], adminCache: null, adminServers: {},
    mechF: { brand: '', accName: '', type: '', auto: [0, 0], biz: [0, 0], acc: [0, 0], trans: [0, 0], lvl: [0, 0] },
    posVer: 0, ownerInit: 0, roleFix: 0, char: 'makima', charTheme: true, btnScale: 1.3, warnOff: false,
    workStart: 0, autoLogin: false,
    garbage: { on: true, krya: true, greenhouse: true, banner: true, paypass: true, oldVersion: true, promo: true, shards: true, newbie: true, iyt: true, traffic: true, parking: true, priority: true },
    notify: { enabled: true, side: 'left', style: 'slide', duration: 5 },
  };

  /* =========================================================
     СТИЛИ
     ========================================================= */
  const CSS = `
  :host{--cl-accent:#000;--cl-accent-fill:#000;--cl-title-fill:#000;--cl-panel:#fff;--cl-panel-fill:#fff;
    --cl-hover:#000;--cl-hover-soft:rgba(0,0,0,.13);--cl-text:#14121c;--cl-muted:#5b5670;--cl-head:#0b0a12;
    --cl-field-bg:rgba(0,0,0,.05);--cl-field-text:#14121c;--cl-on-accent:#fff;
    --cl-ok:#22c55e;--cl-off:#ef4444;--cl-warn:#f59e0b;--cl-ease:cubic-bezier(.16,1,.3,1);--cl-fxc:#000;--cl-star:#fff;
    font-family:'Nunito','Segoe UI',system-ui,sans-serif;font-size:15px;line-height:1.55;letter-spacing:.2px}
  button,input,select,textarea{font:inherit;color:inherit}
  *{box-sizing:border-box}
  @keyframes clLoop{0%{background-position:0% 50%}100%{background-position:100% 50%}}
  @keyframes clPane{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  @keyframes clPulseOk{0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,.55)}50%{box-shadow:0 0 0 7px rgba(34,197,94,0)}}
  @keyframes clPulseOff{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.55)}50%{box-shadow:0 0 0 7px rgba(239,68,68,0)}}
  @keyframes clPulseWarn{0%,100%{box-shadow:0 0 0 0 rgba(245,158,11,.6)}50%{box-shadow:0 0 0 7px rgba(245,158,11,0)}}
  @keyframes clZ{0%{opacity:0;transform:translate(0,0) scale(.6)}30%{opacity:1}100%{opacity:0;transform:translate(14px,-24px) scale(1)}}
  @keyframes clFl1{0%,100%{transform:scale(1,1) skewX(0)}30%{transform:scale(.94,1.08) skewX(-3deg)}60%{transform:scale(1.04,.96) skewX(3deg)}}
  @keyframes clFl2{0%,100%{transform:scale(1,1)}40%{transform:scale(.9,1.12)}70%{transform:scale(1.06,.94)}}
  @keyframes clFl3{0%,100%{transform:scale(1,1);opacity:1}50%{transform:scale(.8,1.2);opacity:.8}}
  @keyframes clFlick{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
  @keyframes clHue{from{filter:hue-rotate(0deg)}to{filter:hue-rotate(360deg)}}
  @keyframes clBar{from{width:0}to{width:100%}}
  @keyframes clFallFx{from{transform:translateY(0) rotate(0deg)}to{transform:translateY(780px) rotate(200deg)}}
  @keyframes clCometRun{0%{transform:translate3d(0,-60px,0);opacity:0}4%{opacity:1}24%{opacity:0;transform:translate3d(0,320px,0)}100%{opacity:0;transform:translate3d(0,320px,0)}}
  @keyframes clTwinkle{0%,88%,100%{opacity:.35;transform:scale(1)}92%{opacity:1;transform:scale(1.8)}96%{opacity:.6;transform:scale(1.2)}}
  @keyframes clPop{0%,100%{transform:scale(1)}50%{transform:scale(1.22)}}
  @keyframes clQuote{0%{opacity:0;transform:translateY(6px)}10%,90%{opacity:1;transform:none}100%{opacity:0}}

  #cl-btn{position:fixed;top:120px;right:24px;cursor:pointer;user-select:none;touch-action:none}
  #cl-btn img{display:block;width:auto;pointer-events:none;-webkit-user-drag:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.6));
    transition:transform .4s var(--cl-ease)}
  #cl-btn:hover img{transform:scale(1.12)}
  #cl-btn.sleep img{filter:drop-shadow(0 3px 8px rgba(0,0,0,.6)) brightness(.7)}
  #cl-btn{width:72px;height:72px;display:flex;align-items:center;justify-content:center;border-radius:50%;overflow:visible;transition:filter .18s ease,transform .18s ease;animation:none!important;translate:none}
  #cl-btn:hover{transform:scale(1.015)}
  #cl-btn.sleep img{filter:none}
  #cl-launch-avatar{width:64px;height:64px;display:flex;align-items:center;justify-content:center;border-radius:50%;overflow:visible;position:relative;
    filter:drop-shadow(0 4px 10px rgba(0,0,0,.52));pointer-events:none}
  #cl-launch-avatar .cl-ring{padding:3px;max-width:100%;max-height:100%}
  #cl-launch-avatar .cl-avimg,#cl-launch-avatar .cl-avl{width:100%!important;height:100%!important;max-width:100%;max-height:100%;object-fit:cover;border:0!important}
  #cl-launch-avatar .cl-avl{display:flex;align-items:center;justify-content:center;font-size:28px!important;font-weight:900}
  #cl-launch-avatar .cl-launch-default-png{display:block;position:absolute;left:50%;top:50%;width:142%;height:142%;max-width:none;max-height:none;object-fit:contain;transform:translate(-50%,-53%) scale(1.04);transform-origin:center;filter:drop-shadow(0 4px 9px rgba(0,0,0,.48));border:0!important;background:transparent!important}
  #cl-btn.sleep #cl-launch-avatar{filter:drop-shadow(0 3px 8px rgba(0,0,0,.6)) brightness(.8)}
  #cl-btn.b-yellow::after,#cl-btn.b-red::after{content:'';position:absolute;top:0;right:0;width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 2px #000;animation:clPulseWarn 2s infinite}
  #cl-btn.b-yellow::after{background:var(--cl-warn)}
  #cl-btn.b-red::after{background:var(--cl-off);animation:clPulseOff 2s infinite}
  #cl-btn.alt{cursor:move}
  #cl-btn.dragging{cursor:grabbing;transition:none!important}
  #cl-btn:not(.dragging){left:var(--cl-btn-x,auto)}
  .cl-zzz{position:absolute;left:70%;top:-6px;pointer-events:none;display:none;font:800 14px/1 'Nunito',sans-serif;color:#c4b5fd}
  .cl-zzz span{position:absolute;animation:clZ 2.4s ease-in infinite;opacity:0}
  .cl-zzz span:nth-child(2){animation-delay:.8s;font-size:11px}
  .cl-zzz span:nth-child(3){animation-delay:1.6s;font-size:9px}
  #cl-btn.sleep .cl-zzz{display:block}

  .cl-bubble{position:fixed;pointer-events:none;display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;
    width:max-content;max-width:min(320px,92vw);background:#0a0a0d;color:#ebe8f5;border:1px solid rgba(255,255,255,.35);
    box-shadow:0 8px 24px rgba(0,0,0,.6);font-size:13px;font-weight:700;line-height:1.5;opacity:0;visibility:hidden;
    transition:opacity .6s var(--cl-ease),visibility 0s .6s}
  .cl-bubble.show{opacity:1;visibility:visible;transition:opacity .5s var(--cl-ease),visibility 0s}
  #cl-bubble-text{white-space:pre-line;min-width:0}
  .cl-dot{width:10px;height:10px;border-radius:50%;flex:0 0 10px;background:var(--cl-ok);animation:clPulseOk 2s infinite}
  .cl-dot.off{background:var(--cl-off);animation:clPulseOff 2s infinite}
  .cl-dot.warn{background:var(--cl-warn);animation:clPulseWarn 2s infinite}
  .cl-dot.static{animation:none!important}

  #cl-warn,#cl-upopup,#cl-del,#cl-dead{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);backdrop-filter:blur(3px);
    opacity:0;visibility:hidden;transition:opacity .45s var(--cl-ease),visibility 0s .45s}
  #cl-warn,#cl-del,#cl-dead{z-index:2147483647}
  #cl-upopup{z-index:2147483600;background:transparent;backdrop-filter:none;pointer-events:none}
  #cl-warn.open,#cl-upopup.open,#cl-del.open,#cl-dead.open{opacity:1;visibility:visible;transition:opacity .45s var(--cl-ease),visibility 0s}
  #cl-upopup .cl-upbox{pointer-events:auto}
  .cl-box{width:min(460px,92vw);padding:26px;border-radius:18px;background:var(--cl-panel);color:var(--cl-text);
    border:1px solid color-mix(in srgb,var(--cl-accent) 50%,transparent);box-shadow:0 24px 70px rgba(0,0,0,.8)}
  .cl-box.center{text-align:center}
  .cl-warn-ico{width:52px;height:52px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;
    font-size:26px;font-weight:800;background:color-mix(in srgb,var(--cl-warn) 22%,transparent);color:var(--cl-warn)}
  .cl-box h3{margin:0 0 10px;color:var(--cl-head);font-size:19px;font-weight:800}
  .cl-box p{margin:0 0 16px;color:var(--cl-muted);font-size:14px;line-height:1.6}
  .cl-upbox{width:min(480px,92vw);padding:22px 24px;border-radius:18px;background:var(--cl-panel);color:var(--cl-text);
    border:1px solid color-mix(in srgb,var(--cl-accent) 50%,transparent);box-shadow:0 24px 70px rgba(0,0,0,.8)}
  .cl-upbox h3{margin:0 0 4px;color:var(--cl-head);font-size:19px;font-weight:800}
  .cl-upglobal{display:inline-block;margin:0 0 10px;padding:3px 9px;border-radius:7px;font-size:12px;font-weight:800;background:var(--cl-accent-fill);color:var(--cl-on-accent)}
  .cl-upbody{max-height:240px;overflow:auto;margin-bottom:10px}
  .cl-upend{white-space:pre-line;color:var(--cl-muted);font-size:13px;margin:10px 0 12px;line-height:1.6}
  .cl-upbar{height:4px;border-radius:4px;background:color-mix(in srgb,var(--cl-text) 10%,transparent);overflow:hidden;margin:0 0 12px}
  .cl-upbar i{display:block;height:100%;background:var(--cl-accent-fill);animation:clBar 8s linear forwards}
  .cl-del-steps{font-size:13px;color:var(--cl-muted);margin-bottom:6px}
  .cl-del-row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:8px}
  .cl-del-row .cl-btnp{width:auto;margin-top:0;min-width:140px}

  #cl-panel{position:fixed;width:min(1060px,96vw);height:min(600px,86vh);min-width:640px;min-height:420px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);
    display:flex;flex-direction:column;overflow:hidden;
    color:var(--cl-text);background:var(--cl-panel-fill);border:1px solid color-mix(in srgb,var(--cl-accent) 45%,transparent);border-radius:20px;
    box-shadow:0 30px 80px rgba(0,0,0,.75);opacity:0;visibility:hidden;transform:translateY(18px) scale(.96);
    transition:opacity .6s var(--cl-ease),transform .7s var(--cl-ease),visibility 0s .7s}
  #cl-panel.open{opacity:1;visibility:visible;transform:none;transition:opacity .5s var(--cl-ease),transform .6s var(--cl-ease),visibility 0s}
  #cl-panel.cl-ag .cl-btnp,#cl-panel.cl-ag .cl-mode.act,#cl-panel.cl-ag .cl-subtab.act,#cl-panel.cl-ag .cl-tab.act,
  #cl-panel.cl-ag .cl-seg label:has(input:checked),#cl-panel.cl-ag .fx-chips label:has(input:checked),
  #cl-panel.cl-ag .cl-sw input:checked,#cl-panel.cl-ag .cl-beta{background-size:200% 100%;animation:clLoop 4s linear infinite}
  #cl-panel.cl-pg{background-size:200% 100%;animation:clLoop 4s linear infinite}
  .cl-resize{position:absolute;right:0;bottom:0;width:22px;height:22px;cursor:nwse-resize;z-index:5;touch-action:none;
    background:linear-gradient(135deg,transparent 50%,color-mix(in srgb,var(--cl-accent) 55%,transparent) 50%,color-mix(in srgb,var(--cl-accent) 55%,transparent) 58%,transparent 58%,transparent 70%,color-mix(in srgb,var(--cl-accent) 55%,transparent) 70%,color-mix(in srgb,var(--cl-accent) 55%,transparent) 78%,transparent 78%)}
  #cl-panel:not(.logged) .cl-nav{display:none}
  #cl-panel:not(.logged) .cl-pane{display:none!important}
  #cl-panel.blocked .cl-tab:not([data-tab=update]),#cl-panel.blocked .cl-profbtn{display:none!important}
  #cl-panel.blocked .cl-pane:not([data-pane=update]){display:none!important}
  #cl-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
  .fxp{position:absolute;top:-50px;opacity:.55;pointer-events:none;animation-name:clFallFx;animation-timing-function:linear;animation-iteration-count:infinite}
  .fxp span{display:block;color:transparent;text-shadow:0 0 0 var(--cl-fxc)}
  .fxs{position:absolute;width:3px;height:3px;border-radius:50%;background:var(--cl-fxc);box-shadow:0 0 6px 2px var(--cl-fxc);opacity:0;animation:clTwinkle 7s ease-in-out infinite}
  .cl-head,.cl-main{position:relative;z-index:1}

  .cl-head{display:flex;align-items:center;justify-content:space-between;padding:13px 22px;cursor:move;user-select:none;
    background:transparent;border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 30%,transparent)}
  .cl-title{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  .cl-title b{font-size:16px;font-weight:800;background-image:var(--cl-title-fill);background-size:200% 100%;
    -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;animation:clLoop 4s linear infinite}
  .cl-title > span{font-size:13px;color:var(--cl-muted)}
  .cl-beta{font:800 10px/1 'Nunito',sans-serif;letter-spacing:1px;padding:5px 8px;border-radius:6px;background:var(--cl-accent-fill);color:var(--cl-on-accent)}
  .cl-homever{font:700 12px/1 Consolas,monospace;color:var(--cl-muted);padding:5px 8px;border-radius:7px;border:1px solid color-mix(in srgb,var(--cl-accent) 35%,transparent)}
  /* Объёмный снежный валик вдоль верхнего края шапки меню. */
  #cl-panel .cl-head{position:relative;isolation:isolate;overflow:visible}
  #cl-panel .cl-head::before{content:'';position:absolute;z-index:2;left:0;right:0;top:-2px;height:18px;pointer-events:none;
    background:
      radial-gradient(ellipse 9% 85% at 5% 100%,#fff 0 62%,rgba(244,250,255,.96) 76%,transparent 80%),
      radial-gradient(ellipse 13% 100% at 19% 100%,#fff 0 58%,rgba(232,243,252,.98) 78%,transparent 82%),
      radial-gradient(ellipse 12% 88% at 35% 100%,#fff 0 62%,rgba(239,247,255,.98) 78%,transparent 82%),
      radial-gradient(ellipse 14% 100% at 53% 100%,#fff 0 58%,rgba(228,241,252,.98) 78%,transparent 82%),
      radial-gradient(ellipse 12% 90% at 71% 100%,#fff 0 60%,rgba(241,248,255,.98) 78%,transparent 82%),
      radial-gradient(ellipse 15% 100% at 89% 100%,#fff 0 58%,rgba(230,242,252,.98) 78%,transparent 82%),
      linear-gradient(180deg,rgba(255,255,255,.98),rgba(226,239,250,.96));
    background-blend-mode:screen;
    filter:drop-shadow(0 3px 2px rgba(0,0,0,.28)) drop-shadow(0 1px 5px rgba(235,247,255,.55));
    clip-path:polygon(0 0,100% 0,100% 70%,96% 82%,91% 68%,86% 93%,80% 75%,74% 91%,68% 68%,61% 90%,55% 72%,48% 94%,41% 72%,34% 90%,27% 68%,20% 91%,14% 72%,8% 90%,3% 70%,0 82%)}
  #cl-panel .cl-head::after{content:'';position:absolute;z-index:2;left:0;right:0;top:0;height:5px;pointer-events:none;
    background:linear-gradient(180deg,#fff 0%,rgba(255,255,255,.75) 55%,transparent 100%);
    filter:blur(.5px);opacity:.95}
  #cl-panel .cl-head>*{position:relative;z-index:1}
  #cl-panel #cl-stars{display:none!important}
  #cl-launch-avatar .cl-default-avatar{border-radius:50%!important;border:2px solid rgba(255,255,255,.82)!important;
    box-shadow:0 3px 12px rgba(0,0,0,.42),inset 0 0 0 1px rgba(255,255,255,.12)}
  #cl-launch-avatar::before{content:'';position:absolute;z-index:12;pointer-events:none;right:-7px;left:auto;top:-29px;width:66px;height:48px;
    background-image:url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxODAgMTIwIj4KPGRlZnM+CiA8bGluZWFyR3JhZGllbnQgaWQ9InJlZCIgeDE9IjAiIHkxPSIwIiB4Mj0iLjg1IiB5Mj0iMSI+CiAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmYzOTQ1Ii8+PHN0b3Agb2Zmc2V0PSIuNDIiIHN0b3AtY29sb3I9IiNlMDAwMTkiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM5MjAwMTQiLz4KIDwvbGluZWFyR3JhZGllbnQ+CiA8bGluZWFyR3JhZGllbnQgaWQ9ImZ1ciIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPgogIDxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2ZmZiIvPjxzdG9wIG9mZnNldD0iLjU1IiBzdG9wLWNvbG9yPSIjZjVmOGZjIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZDhlMGU5Ii8+CiA8L2xpbmVhckdyYWRpZW50Pgo8L2RlZnM+CjwhLS0gY3VydmVkIGNyb3duLCBwZWFrIGZhbGxzIHRvIHRoZSByaWdodCAtLT4KPHBhdGggZD0iTTEzIDc5IEMyMiA0MyA0OCAxMyA4MyAxMSBDMTE2IDkgMTQwIDM3IDE1MSA2OCBDMTU3IDgzIDE2MCA5MSAxNjkgOTEgQzE2MyAxMDYgMTQ5IDEwOCAxMzggOTYgQzEyNiA4NCAxMjAgNzAgMTA2IDYzIEM4MiA1MSA0OSA2NyAxMyA3OVoiIGZpbGw9InVybCgjcmVkKSIvPgo8cGF0aCBkPSJNMTMgNzkgQzM5IDY2IDY2IDUzIDkxIDU1IEMxMTYgNTYgMTMyIDc2IDE0NSA5MSBDMTUzIDEwMCAxNjEgMTAwIDE2OSA5MSBDMTY2IDExMSAxNDkgMTE2IDEzNiAxMDQgQzEyNSAxMTMgMTEwIDEwNyAxMDIgOTkgQzg4IDEwOSA3MiAxMDIgNjUgOTQgQzQ5IDEwMyAzMSA5NCAxMyA3OVoiIGZpbGw9InVybCgjZnVyKSIvPgo8cGF0aCBkPSJNMjAgNzggQzQ4IDY2IDcxIDU5IDkyIDYxIEMxMTYgNjMgMTMwIDgxIDE0MyA5NiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgb3BhY2l0eT0iLjgiLz4KPHBhdGggZD0iTTE0OCA4NyBDMTYwIDgyIDE3NCA5MCAxNzUgMTAzIEMxNzYgMTE1IDE2NCAxMjEgMTUzIDExNSBDMTQxIDEwOSAxMzkgOTYgMTQ4IDg3WiIgZmlsbD0idXJsKCNmdXIpIi8+CjxwYXRoIGQ9Ik0xNTMgOTMgQzE2MyA4OSAxNzAgOTcgMTY5IDEwNSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjMiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgb3BhY2l0eT0iLjgiLz4KPC9zdmc+");background-repeat:no-repeat;background-size:100% 100%;background-position:center;
    transform:rotate(5deg);filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
  #cl-launch-avatar::after{content:none}
  .cl-x{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;cursor:pointer;color:var(--cl-muted);transition:background .3s,color .3s,transform .4s var(--cl-ease)}
  .cl-x:hover{background:var(--cl-hover-soft);color:var(--cl-text);transform:rotate(90deg)}
  .cl-main{flex:1;display:flex;min-height:0}
  .cl-nav{width:210px;padding:18px 14px;display:flex;flex-direction:column;gap:9px;border-right:1px solid color-mix(in srgb,var(--cl-accent) 18%,transparent);overflow:auto;position:relative;z-index:1}
  .cl-tab{display:flex;align-items:center;gap:11px;padding:10px 13px;border-radius:11px;cursor:pointer;color:var(--cl-muted);font-weight:700;
    transition:background .35s var(--cl-ease),color .35s var(--cl-ease),transform .35s var(--cl-ease)}
  .cl-tab svg{width:18px;height:18px;flex:0 0 18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .45s var(--cl-ease)}
  .cl-tab:hover{background:var(--cl-hover-soft);color:var(--cl-text);transform:translateX(3px)}
  .cl-tab:hover svg{transform:scale(1.35) rotate(-10deg)}
  .cl-tab.act{background:color-mix(in srgb,var(--cl-accent) 22%,transparent);color:var(--cl-text);box-shadow:inset 3px 0 0 var(--cl-accent)}
  .cl-tab.act svg{animation:clPop 1.6s ease-in-out infinite}
  .cl-tab.upd::after{content:'NEW';margin-left:auto;font:800 10px/1 'Nunito',sans-serif;padding:3px 6px;border-radius:6px;background:var(--cl-warn);color:#111}
  .cl-navend{margin-top:auto}
  .cl-profbtn{position:absolute;left:14px;bottom:14px;display:flex;align-items:center;justify-content:center;padding:0;border:0;background:none;cursor:pointer;z-index:2}
  .cl-body{flex:1;padding:24px 32px;overflow:auto;min-width:0;display:flex;flex-direction:column;position:relative;z-index:1}
  .cl-pane{display:none}
  .cl-pane.act{display:block;animation:clPane .55s var(--cl-ease)}
  .cl-pane.act.leaving{opacity:0;transform:translateY(6px);transition:opacity .2s ease,transform .2s ease;animation:none}
  .cl-pane.act.cl-home{display:flex;flex-direction:column;flex:1;min-height:0;position:relative;overflow:hidden}
  .cl-pane.act.cl-col{display:flex;flex-direction:column;flex:1;min-height:0}

  .cl-stars{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
  .cl-star{position:absolute;top:0;width:2px;height:2px;border-radius:50%;background:var(--cl-star);opacity:0;
    box-shadow:0 0 6px 2px color-mix(in srgb,var(--cl-star) 55%,transparent);animation:clTwinkle 7s ease-in-out infinite}
  .cl-comet{position:absolute;top:0;width:2px;height:2px;border-radius:50%;background:var(--cl-star);opacity:0;
    box-shadow:0 0 6px 2px color-mix(in srgb,var(--cl-star) 55%,transparent);animation:clCometRun 2.4s linear 1 forwards}
  .cl-comet::after{content:'';position:absolute;left:0;top:-38px;width:2px;height:38px;border-radius:2px;background:linear-gradient(to top,var(--cl-star),transparent)}
  .cl-hero{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px;position:relative;z-index:1}
  .cl-hero h2{margin:0 0 14px;font-size:36px;font-weight:800;line-height:1.2;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}
  .cl-hero h2 em{font-style:normal;color:#fff}
  .cl-hero p{margin:0 0 26px;color:#fff;font-size:17px;text-shadow:0 1px 3px rgba(0,0,0,.6)}
  .cl-status{display:inline-flex;align-items:center;gap:10px;padding:10px 18px;border-radius:999px;max-width:560px;text-align:left;
    background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.35);font-weight:700;font-size:14px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}

  .cl-profcard{position:relative;overflow:hidden;border-radius:20px;border:1px solid color-mix(in srgb,var(--cl-accent) 25%,transparent);background:var(--cl-field-bg);margin:0 6px 14px}
  .cl-cover{position:absolute;left:0;right:0;top:0;height:200px;background:var(--cl-panel-fill) center/cover no-repeat;border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 25%,transparent);z-index:0}
  .cl-gear{position:absolute;top:12px;right:12px;z-index:2;display:flex;align-items:center;gap:7px;padding:8px 14px;border-radius:10px;cursor:pointer;font-weight:800;font-size:13px;
    background:color-mix(in srgb,var(--cl-panel) 82%,transparent);color:var(--cl-text);border:1px solid color-mix(in srgb,var(--cl-text) 30%,transparent);transition:all .3s var(--cl-ease)}
  .cl-gear:hover{background:var(--cl-hover-soft);transform:translateY(-1px)}
  .cl-gear svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .cl-cbody{position:relative;z-index:1;padding:132px 24px 20px}
  #cl-av.cl-profile-avatar-edit{position:relative;cursor:pointer;border-radius:50%;flex:0 0 auto}
  #cl-av.cl-profile-avatar-edit::after{content:'✎';position:absolute;right:2px;bottom:2px;width:25px;height:25px;border-radius:50%;display:grid;place-items:center;background:rgba(12,12,16,.88);color:#fff;border:1px solid rgba(255,255,255,.65);font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.35)}
  .cl-profile-banner-edit{position:absolute;z-index:3;right:14px;top:158px;width:30px;height:30px;border-radius:9px;border:1px solid rgba(255,255,255,.55);background:rgba(8,8,12,.76);color:#fff;font-size:17px;cursor:pointer;backdrop-filter:blur(6px);transition:transform .22s ease,background .22s ease}
  .cl-profile-banner-edit:hover{transform:translateY(-2px);background:rgba(8,8,12,.94)}
  .cl-cover{cursor:pointer}
  .cl-prow{display:flex;align-items:flex-end;gap:16px}
  .cl-pinfo{min-width:0;padding-bottom:14px}
  .cl-nick{font-size:26px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:360px;color:var(--cl-head);text-shadow:0 1px 6px rgba(0,0,0,.25)}
  .cl-nick.role{background-size:200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;animation:clLoop 4s linear infinite;text-shadow:none}
  .cl-avl,.cl-avimg{border-radius:50%;flex:0 0 auto;border:4px solid var(--cl-panel);object-fit:cover}
  .cl-avl{display:flex;align-items:center;justify-content:center;font-weight:800}
  .cl-default-avatar svg{width:100%;height:100%;display:block;border-radius:50%}
  .cl-ring{display:inline-flex;padding:3px;border-radius:50%;background-size:200% 100%;animation:clLoop 3s linear infinite;flex:0 0 auto}
  .cl-ring .cl-avl,.cl-ring .cl-avimg{border-width:0}
  .cl-badge{display:inline-block;margin-top:6px;padding:4px 11px;border-radius:8px;font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;
    color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6);background-size:200% 100%;animation:clLoop 3s linear infinite}
  .cl-conn{margin-top:16px;padding:12px 14px;border-radius:14px;background:color-mix(in srgb,var(--cl-text) 4%,transparent)}
  .cl-conn .cl-sec{margin-bottom:6px}
  .cl-cline{display:flex;gap:10px;padding:3px 0;min-width:0}
  .cl-cline span{flex:0 0 70px;color:var(--cl-muted);font-weight:700}
  .cl-cline b{color:var(--cl-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
  .cl-cline a{color:var(--cl-text);text-decoration:underline}
  .cl-flamewrap{position:relative;display:inline-flex;align-items:center;gap:8px;margin-top:22px;padding:6px 14px 6px 8px;border-radius:14px;
    background:color-mix(in srgb,var(--cl-text) 4%,transparent)}
  .cl-flamewrap b{font-size:16px;font-weight:800;color:var(--cl-head)}
  .cl-flametip{position:absolute;left:0;bottom:calc(100% + 10px);width:310px;padding:14px 16px;border-radius:14px;z-index:20;
    background:var(--cl-panel);color:var(--cl-text);border:1px solid color-mix(in srgb,var(--cl-accent) 45%,transparent);box-shadow:0 14px 40px rgba(0,0,0,.45);
    opacity:0;visibility:hidden;transform:translateY(6px);transition:opacity .3s var(--cl-ease),transform .3s var(--cl-ease),visibility 0s .3s}
  .cl-flamewrap:hover .cl-flametip{opacity:1;visibility:visible;transform:none;transition:opacity .3s var(--cl-ease),transform .3s var(--cl-ease),visibility 0s}
  .cl-tline{display:flex;align-items:center;gap:10px;padding:3px 0;font-size:13px;font-weight:700}
  .cl-tline em{font-style:normal;color:var(--cl-muted);font-weight:700;min-width:62px}
  .cl-tnote{margin-top:8px;padding-top:8px;border-top:1px solid color-mix(in srgb,var(--cl-accent) 20%,transparent);color:var(--cl-muted);font-size:12px;line-height:1.5}
  .cl-tnote p{margin:0 0 4px}
  .flame{display:block;overflow:visible;animation:clFlick 2s ease-in-out infinite}
  .fl-o,.fl-m,.fl-c{transform-box:fill-box;transform-origin:50% 100%}
  .fl-o{animation:clFl1 1.2s ease-in-out infinite}
  .fl-m{animation:clFl2 .9s ease-in-out infinite}
  .fl-c{animation:clFl3 .6s ease-in-out infinite}
  .fl-grad .fl-o{animation:clFl1 1.2s ease-in-out infinite,clHue 5s linear infinite}
  .fl-grad .fl-m{animation:clFl2 .9s ease-in-out infinite,clHue 5s linear infinite reverse}

  .cl-card{background:color-mix(in srgb,var(--cl-text) 3%,transparent);border:1px solid color-mix(in srgb,var(--cl-accent) 20%,transparent);
    border-radius:16px;padding:14px 18px;margin:14px 6px 0;transition:border-color .45s var(--cl-ease)}
  .cl-card:hover{border-color:color-mix(in srgb,var(--cl-accent) 35%,transparent)}
  .cl-sec{font-weight:800;color:var(--cl-head);margin-bottom:8px;font-size:14px}
  .cl-secrow{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px}
  .cl-lbl{display:block;margin:12px 0 6px;color:var(--cl-muted);font-size:13px;font-weight:700}
  .cl-in{width:100%;padding:10px 13px;border-radius:10px;border:1px solid color-mix(in srgb,var(--cl-accent) 28%,transparent);background:var(--cl-field-bg);
    color:var(--cl-field-text);outline:none;transition:border-color .35s,box-shadow .35s;font-size:15px;font-weight:600}
  .cl-in:focus{border-color:var(--cl-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--cl-accent) 22%,transparent)}
  .cl-in::placeholder{color:var(--cl-muted);opacity:.8}
  select.cl-in option{background:var(--cl-panel);color:var(--cl-text)}
  .cl-sw{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 4px;cursor:pointer;color:var(--cl-text);font-size:15px;font-weight:700}
  .cl-sw.dis{opacity:.4;pointer-events:none}
  .cl-sw input{appearance:none;-webkit-appearance:none;width:42px;height:23px;border-radius:999px;background:color-mix(in srgb,var(--cl-text) 18%,transparent);
    border:2px solid var(--cl-accent);position:relative;cursor:pointer;transition:background .4s var(--cl-ease);flex:0 0 42px}
  .cl-sw input::after{content:'';position:absolute;top:1px;left:1px;width:17px;height:17px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.4);transition:left .4s var(--cl-ease)}
  .cl-sw input:checked{background:var(--cl-accent-fill)}
  .cl-sw input:checked::after{left:21px}
  .cl-prop{margin-top:14px}
  .cl-prophead{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:14px;color:var(--cl-head)}
  .cl-prophead em{font-style:normal;min-width:60px;text-align:center;padding:4px 11px;border-radius:999px;background:var(--cl-accent-fill);color:var(--cl-on-accent);font-size:13px}
  .cl-range{-webkit-appearance:none;appearance:none;width:100%;height:8px;border-radius:999px;margin:12px 0 2px;outline:none;cursor:pointer;
    background:color-mix(in srgb,var(--cl-text) 14%,transparent)}
  .cl-range::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;background:var(--cl-accent-fill);border:3px solid var(--cl-panel);box-shadow:0 2px 8px rgba(0,0,0,.45);cursor:pointer;transition:transform .3s var(--cl-ease)}
  .cl-range::-webkit-slider-thumb:hover{transform:scale(1.18)}
  .cl-range::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--cl-accent);border:3px solid var(--cl-panel);cursor:pointer}
  .cl-seg{display:flex;gap:8px;margin:8px 0 6px;flex-wrap:wrap}
  .cl-seg label{flex:1;min-width:80px;display:flex;align-items:center;justify-content:center;text-align:center;padding:10px 8px;border-radius:11px;
    border:1px solid color-mix(in srgb,var(--cl-accent) 30%,transparent);background:var(--cl-field-bg);cursor:pointer;color:var(--cl-text);font-weight:700;transition:all .35s var(--cl-ease)}
  .cl-seg label:hover{background:var(--cl-hover-soft)}
  .cl-seg input{display:none}
  .cl-seg label:has(input:checked){background:var(--cl-accent-fill);border-color:var(--cl-accent);color:var(--cl-on-accent)}

  .cl-btnp{width:100%;margin-top:10px;padding:11px 14px;border:1px solid transparent;border-radius:11px;cursor:pointer;color:var(--cl-on-accent);font-weight:800;font-size:15px;text-align:center;display:inline-flex;align-items:center;justify-content:center;
    background:var(--cl-accent-fill);display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.2;
    transition:background .35s var(--cl-ease),border-color .35s,color .35s,transform .3s var(--cl-ease)}
  .cl-btnp:hover{background:var(--cl-hover-soft);border-color:color-mix(in srgb,var(--cl-accent) 45%,transparent);color:var(--cl-text);transform:translateY(-1px)}
  .cl-btnp:active{transform:scale(.98)}
  .cl-btnp:disabled{opacity:.5;cursor:default;transform:none}
  .cl-btnp.sec{background:color-mix(in srgb,var(--cl-text) 6%,transparent);border-color:color-mix(in srgb,var(--cl-accent) 35%,transparent);color:var(--cl-text)}
  .cl-btnp.small{width:auto;padding:9px 16px;margin-top:0}
  .cl-btnp.danger:hover{border-color:#ef4444;color:#ef4444}
  #cl-logout,#cl-delacc{display:flex;width:min(280px,100%);margin:10px auto 0;justify-content:center;text-align:center}
  .cl-msg{margin-top:12px;color:var(--cl-accent);font-size:14px;min-height:18px;font-weight:700}
  .cl-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center}
  .cl-row.left{justify-content:flex-start}
  .cl-row .cl-btnp{margin-top:8px}
  .cl-center{display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;margin-top:14px}
  .cl-center .cl-btnp{width:auto;margin-top:0;min-width:170px;padding:11px 26px}
  .cl-stop,.cl-res,.cl-pf{display:none!important}
  .cl-stop.on,.cl-res.on,.cl-pf.on{display:flex!important}
  .cl-auth{max-width:420px;margin:0 auto;padding-top:12px}
  .cl-auth h2{margin:0 0 4px;font-size:24px;font-weight:800;color:var(--cl-head)}
  .cl-auth .cl-hint{margin:0 0 16px;color:var(--cl-muted);font-size:14px}
  .cl-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .cl-grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}
  .cl-hint2{color:var(--cl-muted);font-size:13px;margin-top:8px;line-height:1.5}
  .cl-cap{color:var(--cl-muted);font-size:13px;margin:2px 0 10px}
  .cl-top{display:flex;align-items:center;gap:12px;margin:0 6px 6px}
  .cl-top .cl-title-sm{font-size:20px;font-weight:800;color:var(--cl-head)}
  .cl-tsub{display:flex;gap:8px;margin:0 6px 14px;flex-wrap:wrap}
  .cl-subtab{flex:1;min-width:100px;text-align:center;padding:10px 8px;border-radius:11px;cursor:pointer;font-weight:800;color:var(--cl-muted);
    border:1px solid color-mix(in srgb,var(--cl-accent) 25%,transparent);background:var(--cl-field-bg);transition:all .35s var(--cl-ease)}
  .cl-subtab.act{background:var(--cl-accent-fill);border-color:var(--cl-accent);color:var(--cl-on-accent)}

  .cl-setrow{display:grid;grid-template-columns:145px minmax(0,1fr);gap:12px;padding:9px 6px;border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 14%,transparent)}
  [data-pane=account]{max-width:820px;margin:0 auto}
  [data-pane=account] .cl-card{padding:12px;margin-top:8px}
  [data-pane=account] .cl-lbl{margin:7px 0 4px;font-size:12px}
  [data-pane=account] .cl-in{min-height:34px;padding:7px 10px;font-size:13px}
  [data-pane=account] .cl-btnp.small{padding:7px 12px;font-size:12px}
  [data-pane=account] .cl-avbig{width:76px;height:76px}
  [data-pane=account] .cl-bnwide{height:92px;border-radius:10px}
  [data-pane=account] .cl-fit{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-size:11px}
  [data-pane=account] .cl-urlrow{margin-top:6px}
  [data-pane=account] .cl-grid2{gap:10px}
  [data-pane=account]{max-width:760px;width:100%;margin:0 auto}
  [data-pane=account] .cl-setrow{grid-template-columns:112px minmax(0,1fr);gap:10px;padding:7px 4px}
  [data-pane=account] .cl-setlbl{font-size:12px;padding-top:5px}
  [data-pane=account] .cl-avbig{width:64px;height:64px}
  [data-pane=account] .cl-bnwide{height:76px}
  [data-pane=account] .cl-urlrow .cl-btnp{padding:7px 10px;font-size:12px}
  [data-pane=account] .cl-msg{min-height:14px;margin-top:5px;font-size:12px}
  [data-pane=account] .cl-top{margin-bottom:4px}
  #cl-panel:has([data-pane=account].act) .cl-body{padding:14px 20px}
  [data-pane=account] .cl-grid2 .cl-card{padding:10px}
  @media(max-width:620px){.cl-setrow{grid-template-columns:1fr;gap:6px}.cl-setlbl{padding-top:0;font-size:13px}[data-pane=account] .cl-fit{grid-template-columns:1fr}}
  .cl-setlbl{font-weight:800;color:var(--cl-head);padding-top:8px;font-size:15px}
  .cl-avbig{width:112px;height:112px;border-radius:50%;overflow:hidden;cursor:pointer;border:2px dashed color-mix(in srgb,var(--cl-accent) 60%,transparent)}
  .cl-avbig .cl-avl,.cl-avbig .cl-avimg{border:0;width:100%;height:100%}
  .cl-bnwide{width:100%;height:150px;border-radius:14px;overflow:hidden;cursor:pointer;border:2px dashed color-mix(in srgb,var(--cl-accent) 60%,transparent)}
  .cl-fit{display:grid;gap:6px;margin:10px 0 2px;font-size:13px;color:var(--cl-muted);font-weight:700}
  .cl-fit label{display:grid;gap:4px}
  .cl-fit input{width:100%;accent-color:var(--cl-accent)}
  .cl-urlrow{display:flex;gap:8px;margin-top:10px;align-items:stretch}
  .cl-urlrow .cl-in{flex:1}
  .cl-urlrow .cl-btnp{width:auto;margin-top:0;padding:10px 16px;white-space:nowrap}
  .cl-rng{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
  .cl-rng-lbl{color:var(--cl-head);font-weight:800;font-size:14px;margin-top:14px}
  .cl-bgbtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
  .cl-bgbtns .cl-btnp{width:auto;margin-top:0}

  .t-view,.f-view{display:none}
  .t-view.act,.f-view.act{display:block;animation:clPane .45s var(--cl-ease)}
  .t-view.menu-center.act,.f-view.menu-center.act{display:flex;flex:1;align-items:center;justify-content:center}
  .tcards{display:flex;gap:16px;justify-content:center;flex-wrap:wrap;margin:14px 6px 0}
  .tcard{width:230px;padding:26px 18px;border-radius:18px;cursor:pointer;text-align:center;border:1px solid color-mix(in srgb,var(--cl-accent) 25%,transparent);
    background:var(--cl-field-bg);transition:all .4s var(--cl-ease);display:flex;flex-direction:column;align-items:center;gap:12px}
  .tcard:hover{background:var(--cl-hover-soft);transform:translateY(-3px)}
  .tcard svg{width:34px;height:34px;stroke:var(--cl-head);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;transition:transform .45s var(--cl-ease)}
  .tcard:hover svg{transform:scale(1.25) rotate(-8deg)}
  .tcard b{font-size:17px;font-weight:800;color:var(--cl-head)}

  .fcards{display:grid;grid-template-columns:repeat(2,minmax(160px,180px));justify-content:center;gap:16px;width:100%;max-width:500px;margin:0 auto;padding:0 6px}
  @media(max-width:520px){.fcards{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.fcard{padding:22px 10px}}
  .fcard{padding:26px 14px;border-radius:18px;cursor:pointer;text-align:center;border:1px solid color-mix(in srgb,var(--cl-accent) 25%,transparent);
    background:var(--cl-field-bg);transition:all .4s var(--cl-ease);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}
  .fcard:hover{background:var(--cl-hover-soft);transform:translateY(-3px)}
  .fico{width:56px;height:56px;display:flex;align-items:center;justify-content:center;font-size:34px}
  .fico svg{width:44px;height:44px;stroke:var(--cl-head);fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;transition:transform .45s var(--cl-ease)}
  .fcard:hover .fico svg{transform:scale(1.25) rotate(-8deg)}
  .fcard b{display:block;font-size:17px;font-weight:800;color:var(--cl-head)}
  .cl-modes{display:flex;gap:8px;margin:10px 6px 4px;flex-wrap:wrap}
  .cl-mode{flex:1;min-width:130px;display:flex;align-items:center;justify-content:center;padding:10px 12px;border-radius:12px;cursor:pointer;font-weight:700;color:var(--cl-muted);
    border:1px solid color-mix(in srgb,var(--cl-accent) 25%,transparent);background:var(--cl-field-bg);transition:all .35s var(--cl-ease)}
  .cl-mode:hover{background:var(--cl-hover-soft);color:var(--cl-text)}
  .cl-mode.act{background:var(--cl-accent-fill);border-color:var(--cl-accent);color:var(--cl-on-accent)}

  .th-sec{margin:14px 6px 0;padding:14px 18px;border-radius:16px;border:1px solid color-mix(in srgb,var(--cl-accent) 20%,transparent);background:color-mix(in srgb,var(--cl-text) 3%,transparent)}
  .th-row{display:flex;align-items:center;gap:12px;margin-top:10px;flex-wrap:wrap}
  .th-lab{width:70px;color:var(--cl-muted);font-size:13px;font-weight:700}
  .th-sw{display:flex;gap:10px;flex-wrap:wrap}
  .th-c{width:38px;height:38px;min-width:38px;border-radius:50%;border:2px solid color-mix(in srgb,var(--cl-text) 25%,transparent);cursor:pointer;transition:transform .3s var(--cl-ease);position:relative;overflow:hidden;padding:0;display:inline-block}
  .th-c:hover{transform:scale(1.12)}
  .th-c.on{box-shadow:0 0 0 3px var(--cl-panel),0 0 0 5px var(--cl-accent)}
  .th-custom{background:conic-gradient(#ef4444,#facc15,#22c55e,#06b6d4,#3b82f6,#a855f7,#ef4444)}
  .th-c input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0;margin:0;border-radius:50%}
  .th-reset{width:auto;margin-top:0;padding:7px 12px;font-size:13px}
  .th-locked{opacity:.4;pointer-events:none;filter:grayscale(.6)}
  .fx-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
  .fx-chips label{padding:8px 12px;border-radius:11px;cursor:pointer;font-weight:700;color:var(--cl-text);
    border:1px solid color-mix(in srgb,var(--cl-accent) 28%,transparent);background:var(--cl-field-bg);transition:all .3s var(--cl-ease)}
  .fx-chips input{display:none}
  .fx-chips label:has(input:checked){background:var(--cl-accent-fill);border-color:var(--cl-accent);color:var(--cl-on-accent)}
  .chars{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:8px}
  .chars label{display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 6px;border-radius:12px;cursor:pointer;text-align:center;font-size:13px;font-weight:700;
    border:1px solid color-mix(in srgb,var(--cl-accent) 28%,transparent);background:var(--cl-field-bg);transition:all .3s var(--cl-ease)}
  .chars input{display:none}
  .chars img{height:84px;width:auto;max-width:100%;object-fit:contain;border-radius:8px;transition:transform .4s var(--cl-ease)}
  .chars label:hover img{transform:scale(1.08)}
  .chars label:has(input:checked){border-color:var(--cl-accent);box-shadow:0 0 0 2px var(--cl-accent)}

  .cl-offer h2{margin:0 0 6px;font-size:24px;font-weight:800;color:var(--cl-head);text-align:center}
  .cl-offer .cl-hint{margin:0 0 14px;color:var(--cl-muted);font-size:15px;text-align:center}
  .cl-list{margin:0 auto 10px;padding-left:20px;color:var(--cl-text);max-width:440px;font-size:15px}
  .cl-contacts{display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:10px}
  .cl-link{display:inline-block;min-width:320px;text-align:center;padding:12px 18px;border-radius:12px;text-decoration:none;
    color:var(--cl-text);font-weight:800;border:1px solid color-mix(in srgb,var(--cl-accent) 35%,transparent);background:var(--cl-field-bg)}
  .cl-verbig{font-size:26px;font-weight:800;color:var(--cl-head)}

  .ver{border-radius:14px;border:1px solid color-mix(in srgb,var(--cl-accent) 22%,transparent);background:var(--cl-field-bg);margin:8px 6px 0;overflow:hidden}
  .ver summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:12px 16px;font-weight:800;color:var(--cl-head);gap:10px}
  .ver summary::-webkit-details-marker{display:none}
  .ver summary::after{content:'▾';font-size:18px;color:var(--cl-accent)}
  .ver summary small{margin-left:auto;color:var(--cl-muted);font-weight:700;font-size:13px}
  .ver-body{padding:0 16px 12px}
  .glob{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:7px;font-size:11px;font-weight:800;background:var(--cl-warn);color:#111;vertical-align:middle}
  .ch-item{display:flex;align-items:flex-start;gap:10px;padding:6px 0;border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 10%,transparent);font-size:14px}
  .tag{flex:0 0 auto;font-size:12px;font-weight:800;padding:3px 8px;border-radius:7px;border:1px solid transparent}
  .t-Добавлено{background:rgba(34,197,94,.15);color:#16a34a;border-color:rgba(34,197,94,.35)}
  .t-Изменено{background:rgba(250,204,21,.18);color:#a16207;border-color:rgba(250,204,21,.45)}
  .t-Удалено{background:rgba(239,68,68,.15);color:#dc2626;border-color:rgba(239,68,68,.35)}
  .t-Исправлено{background:rgba(168,85,247,.15);color:#9333ea;border-color:rgba(168,85,247,.35)}
  .upd-line{font-size:14px;color:var(--cl-muted);margin-top:4px}
  .autoupd-note{font-size:13px;color:var(--cl-muted);line-height:1.5;margin-top:4px}

  .job{display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:14px;margin:10px 6px 0;
    border:1px solid color-mix(in srgb,var(--cl-accent) 22%,transparent);background:var(--cl-field-bg)}
  .jdate{flex:0 0 130px;font:700 13px/1.4 Consolas,monospace;color:var(--cl-muted)}
  .job-main{flex:1;min-width:0}
  .job-main b{display:block;color:var(--cl-head);font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .job-main span{display:block;color:var(--cl-muted);font-size:13px;margin-top:2px}
  .job-act{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
  .job-act .cl-btnp{margin-top:0;width:auto;padding:8px 12px}

  .ev-card{margin:10px 6px 0;border-radius:14px;border:1px solid color-mix(in srgb,var(--cl-accent) 22%,transparent);background:var(--cl-field-bg);overflow:hidden}
  .ev-sum{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;font-weight:800;color:var(--cl-head)}
  .ev-sum small{color:var(--cl-muted);font-weight:700;font-size:13px}
  .ev-body{padding:4px 16px 12px;color:var(--cl-text);font-size:14px;line-height:1.7}
  .adm-center{text-align:center;padding-top:2px}
  .adm-gt{margin:12px 0 4px;font-weight:800;font-size:13px;letter-spacing:.4px;text-transform:uppercase}
  .adm-p{padding:3px 0;font-size:14px;color:var(--cl-text)}
  .adm-n{font-weight:800;color:var(--cl-head)}
  .adm-p b{font-weight:800}

  #cl-win{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) scale(.97);width:min(1000px,94vw);height:min(640px,86vh);
    display:flex;flex-direction:column;overflow:hidden;color:var(--cl-text);border-radius:18px;background:var(--cl-panel-fill);
    border:1px solid color-mix(in srgb,var(--cl-accent) 45%,transparent);box-shadow:0 24px 70px rgba(0,0,0,.75);
    opacity:0;visibility:hidden;transition:opacity .5s var(--cl-ease),transform .6s var(--cl-ease),visibility 0s .6s}
  #cl-win.open{opacity:1;visibility:visible;transform:translate(-50%,-50%);transition:opacity .45s var(--cl-ease),transform .5s var(--cl-ease),visibility 0s}
  .cl-whead-btns{display:flex;gap:8px;align-items:center}
  .cl-whead-btns .cl-btnp{margin-top:0;width:auto}
  #cl-win .cl-wbody{overflow:auto;flex:1;padding:0 0 14px;font-size:15px;line-height:1.6;color:var(--cl-text);user-select:none}
  .found{display:flex;justify-content:space-between;align-items:center;padding:14px 22px;font-weight:800;color:var(--cl-head);
    border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 30%,transparent);background:var(--cl-field-bg)}
  .found span{font-weight:700;color:var(--cl-muted);font-size:13px}
  .r{display:grid;grid-template-columns:186px 1fr;gap:16px;padding:10px 22px;border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 12%,transparent);transition:background .25s}
  .r:hover{background:var(--cl-hover-soft)}
  .r.sel-able{cursor:pointer}
  .r.sel{background:color-mix(in srgb,#3b82f6 28%,transparent);box-shadow:inset 3px 0 0 #3b82f6}
  .d{color:var(--cl-muted);font:13px/1.8 Consolas,monospace;padding-top:1px}
  .t{word-break:break-word;color:var(--cl-text)}
  .mn{color:#32CD32;font-weight:800}
  .sp{color:#FF0000;font-weight:800}
  .az{color:#facc15;font-weight:800}
  .car{color:#FFD700;font-weight:800}
  .sid{color:#FFDEAD;font-weight:800}
  .adm{color:#FF0000;font-weight:800}
  .ip{color:#fca5a5;opacity:.75;font-weight:700}
  .nk{color:var(--cl-head);font-weight:800}
  .plus{color:#32CD32;font-weight:800;margin-left:8px;white-space:nowrap}
  .minus{color:#FF0000;font-weight:800;margin-left:8px;white-space:nowrap}
  .sec{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;align-items:center;padding:11px 22px;
    font-weight:800;color:var(--cl-head);background:var(--cl-panel-fill);border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 30%,transparent)}
  .sec i{font-style:normal;color:var(--cl-muted);font-weight:700}
  .info{padding:26px 22px;color:var(--cl-muted);text-align:center}
  .note{padding:10px 22px;color:var(--cl-muted);font-size:13px;text-align:center}
  .sum{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:16px 22px}
  .sum div{border-radius:14px;padding:14px 16px;border:1px solid}
  .sum div:nth-child(1){background:rgba(50,205,50,.1);border-color:rgba(50,205,50,.45)}
  .sum div:nth-child(2){background:rgba(255,0,0,.08);border-color:rgba(255,0,0,.4)}
  .sum div:nth-child(3){background:rgba(250,204,21,.1);border-color:rgba(250,204,21,.45)}
  .sum span{display:block;color:var(--cl-muted);font-size:14px}
  .sum b{font-size:22px;font-weight:800}
  .sum .earn{color:#32CD32}
  .sum .spend{color:#FF0000}
  .sum .diff{color:#ca8a04}
  .cl-deadtxt{font-size:15px;line-height:1.6;color:var(--cl-text);margin:0 0 12px}
  /* Более спокойные переходы и минималистичные состояния */
  #cl-panel{transition:opacity .28s ease,transform .32s var(--cl-ease),visibility 0s .32s}
  #cl-panel.open{transition:opacity .28s ease,transform .32s var(--cl-ease),visibility 0s}
  .cl-pane.act{animation:clPane .28s ease}
  .cl-btnp.cl-stop{display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;
    padding-left:18px!important;padding-right:18px!important;line-height:1.2!important}
  .cl-stop{letter-spacing:.35px}
  .cl-simwrap{position:relative;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
  .cl-simicon{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;
    color:#fff;background:#7c3aed;font-size:10px;font-style:normal;font-weight:900;cursor:help}
  .cl-simtip{position:absolute;left:100%;top:50%;z-index:20;min-width:190px;max-width:300px;padding:9px 11px;margin-left:7px;
    transform:translateY(-50%) translateX(-3px);opacity:0;visibility:hidden;white-space:normal;pointer-events:none;
    border-radius:9px;background:#15131d;color:#fff;border:1px solid rgba(255,255,255,.16);box-shadow:0 8px 26px rgba(0,0,0,.3);
    font:600 12px/1.5 'Segoe UI',sans-serif;transition:opacity .18s ease,transform .18s ease,visibility 0s .18s}
  .cl-simwrap:hover .cl-simtip{opacity:1;visibility:visible;transform:translateY(-50%);transition-delay:0s}
  .ban-row{margin:8px 18px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--cl-accent) 20%,transparent);border-radius:11px;background:var(--cl-field-bg)}
  .ban-head{display:flex;align-items:center;gap:8px;font-weight:800;color:var(--cl-head)}
  .ban-head small{margin-left:auto;color:var(--cl-muted);font-size:12px;font-weight:700}
  .ban-mark{display:inline-flex;align-items:center;justify-content:center;cursor:help;font-size:16px}
  .ban-detail{margin-top:5px;color:var(--cl-muted);font-size:12px;line-height:1.5;overflow-wrap:anywhere}
  .cl-ip-distance-panel{margin:10px 18px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--cl-accent) 30%,transparent);border-radius:12px;background:var(--cl-field-bg)}
  .cl-ip-distance-panel b{color:var(--cl-head)}
  .cl-ip-distance-panel p{margin:5px 0;color:var(--cl-muted);font-size:13px}
  .cl-ip-distance-row{padding:5px 0;border-top:1px solid color-mix(in srgb,var(--cl-accent) 12%,transparent);font-size:13px}
  .cl-ip-distance-row.good{color:#22c55e}.cl-ip-distance-row.mid{color:#eab308}.cl-ip-distance-row.bad{color:#ef4444}
  .cl-player-open{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;margin-right:6px;border:0;border-radius:50%;background:rgba(127,127,127,.16);color:inherit;font-size:12px;cursor:pointer;vertical-align:middle}
  .cl-player-card{margin:10px 18px;padding:13px 15px;border-radius:12px;border:1px solid color-mix(in srgb,var(--cl-accent) 28%,transparent);background:var(--cl-field-bg);font-size:13px}
  .cl-player-card b{color:var(--cl-head)}.cl-player-card p{margin:5px 0;color:var(--cl-muted)}
  #f-mech,#f-mechf,.fcard[data-f="mech"]{display:none!important}
  @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
  /* Релизный стиль: никаких декоративных анимаций меню, кроме фоновых звёзд. */
  #cl-panel .cl-star{animation:clTwinkle 7s ease-in-out infinite!important}
  #cl-panel .cl-comet{animation:clCometRun 2.4s linear 1 forwards!important}
  #cl-panel .cl-nick.role,#cl-panel .cl-badge,#cl-panel .cl-ring{animation:clLoop 4s linear infinite!important}
  #cl-panel .cl-stars{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
  #cl-panel .cl-main{z-index:1}
  .adm{font-weight:900;background:linear-gradient(90deg,#fff 0%,#111 48%,#fff 100%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent;text-shadow:0 0 1px rgba(255,255,255,.25)}
  .job-kind{display:block;margin-top:3px;font-size:11px;font-weight:800;letter-spacing:.04em;color:var(--cl-accent)}
  .cl-pane[data-pane=offer] .offer-card,.cl-pane[data-pane=update] .cl-card{max-width:760px;margin:12px auto;padding:24px}
  .cl-pane[data-pane=offer] .offer-center{text-align:center;margin:20px auto 12px}
  .cl-pane[data-pane=offer] .cl-hint{text-align:center}
  .cl-pane[data-pane=offer] .cl-contacts{text-align:center}
  .cl-about-brand{padding:10px 0 18px;text-align:center;border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 20%,transparent);margin-bottom:16px}
  .cl-about-brand b{display:block;font-size:30px;font-weight:900;letter-spacing:-.04em;color:var(--cl-head)}
  .cl-about-brand span{display:inline-block;margin-top:6px;padding:5px 10px;border-radius:20px;background:color-mix(in srgb,var(--cl-accent) 12%,transparent);font-size:11px;font-weight:800;letter-spacing:.04em;color:var(--cl-accent)}
  .cl-about-brand p{margin:10px 0 0;color:var(--cl-muted);font-size:13px}
  .cl-auth .cl-lbl{text-align:center}
  .auth-local-note{text-align:center;margin-top:10px}
  .cl-fit input[type=range],.cl-range{accent-color:var(--cl-accent);height:9px;border-radius:20px}
  .cl-fit input[type=range]::-webkit-slider-thumb,.cl-range::-webkit-slider-thumb{box-shadow:0 2px 8px rgba(0,0,0,.4);border:2px solid var(--cl-panel);width:20px;height:20px;border-radius:50%}
  .cl-offer .cl-verbig{font-size:26px;font-weight:900;text-align:center}
  /* Мягкая анимация интерфейса без резких скачков. */
  @keyframes clMenuBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.055)}}
  #cl-panel .cl-tab,#cl-panel .cl-btnp,#cl-panel .cl-mode,#cl-panel .cl-subtab,
  #cl-panel .tcard,#cl-panel .fcard,#cl-panel .cl-gear,#cl-panel .ver,#cl-panel .cl-card{
    transition-duration:.42s!important;transition-timing-function:var(--cl-ease)!important}
  #cl-panel .cl-tab:hover{transform:translateX(4px)}
  #cl-panel .cl-tab svg{transition:transform .55s var(--cl-ease)}
  #cl-panel .cl-tab:hover svg{transform:scale(1.15) rotate(-7deg)}
  #cl-panel .cl-tab.act svg{animation:clMenuBreath 3.4s ease-in-out infinite}
  #cl-panel .tcard:hover,#cl-panel .fcard:hover{transform:translateY(-4px)}
  #cl-panel .tcard:hover svg,#cl-panel .fcard:hover .fico svg{transform:scale(1.12) rotate(-5deg)}
  #cl-panel .cl-pane.act,#cl-panel .t-view.act,#cl-panel .f-view.act{animation:clPane .48s var(--cl-ease)}
  #cl-panel .cl-card:hover{transform:translateY(-1px)}
  .cl-ipinfo-meta{display:block;margin-top:3px;color:var(--cl-muted);font-size:11px;line-height:1.45}
  .cl-quick-privacy button[data-cl-toggle]{font-weight:750;min-width:58px;transition:background .22s ease,border-color .22s ease,transform .22s ease}
  .cl-quick-privacy button[data-cl-toggle]:hover{transform:translateY(-1px)}
  .cl-resize{display:none!important}
  #cl-work-timer{position:absolute;z-index:20;left:50%;top:calc(100% + 6px);transform:translateX(-50%);display:none;pointer-events:none;padding:4px 9px;border-radius:8px;background:rgba(5,5,10,.82);border:1px solid rgba(255,255,255,.2);color:#fff;font:700 11px/1.2 Consolas,monospace;white-space:nowrap;backdrop-filter:blur(8px)}
  #cl-toast-stack{position:fixed;z-index:2147483647;top:18px;left:16px;right:16px;display:flex;flex-direction:column;gap:8px;pointer-events:none}
  .cl-toast{max-width:min(360px,92vw);padding:12px 15px;border-radius:13px;background:rgba(10,10,14,.94);color:#fff;border:1px solid rgba(255,255,255,.22);box-shadow:0 12px 35px rgba(0,0,0,.35);font:600 13px/1.45 system-ui,sans-serif;opacity:0;transform:translateX(-22px);transition:opacity .28s ease,transform .28s ease}
  .cl-toast.show{opacity:1;transform:translateX(0)}
  .cl-toast b{display:block;margin-bottom:3px;font-size:13px}
  #cl-release{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.58);backdrop-filter:blur(5px);opacity:0;visibility:hidden;transition:opacity .35s ease,visibility .35s ease}
  #cl-auth-modal,#cl-profile-media-modal{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(0,0,0,.68);backdrop-filter:blur(7px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .24s ease,visibility .24s ease}
  #cl-auth-modal.open,#cl-profile-media-modal.open{opacity:1;visibility:visible;pointer-events:auto}
  .cl-auth-window,.cl-media-window{width:min(470px,94vw);max-height:min(86vh,760px);overflow:auto;padding:22px;border-radius:18px;background:#111116;color:#f5f5f7;border:1px solid rgba(255,255,255,.2);box-shadow:0 24px 80px rgba(0,0,0,.62)}
  .cl-auth-window h2,.cl-media-window h2{margin:0 0 6px;text-align:center;font-size:21px;color:#fff}
  .cl-auth-window .cl-hint{margin:0 0 16px;text-align:center;color:#b8b8c2;font-size:13px}
  .cl-auth-window .cl-lbl,.cl-media-window .cl-lbl{color:#d8d8df}
  .cl-auth-window .cl-in,.cl-media-window .cl-in{background:#1b1b22;color:#fff}
  .cl-auth-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
  .cl-auth-actions .cl-btnp{margin-top:0}
  .cl-modal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
  .cl-modal-close{border:0;background:transparent;color:#ddd;font-size:22px;cursor:pointer;padding:4px 8px}
  .cl-media-tabs{display:flex;gap:8px;margin:12px 0}
  .cl-media-tabs button{flex:1;padding:9px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:#22222a;color:#fff;cursor:pointer}
  .cl-media-tabs button.act{background:#3a3a47;border-color:#aaa}
  .cl-media-section{display:none}
  .cl-media-section.act{display:block}
  .cl-media-drop{min-height:110px;display:flex;align-items:center;justify-content:center;overflow:hidden;border:1px dashed rgba(255,255,255,.4);border-radius:12px;background:#202027;color:#fff;cursor:pointer;margin:8px 0 10px}
  .cl-media-drop img{display:block;width:100%;height:100%;max-height:160px;object-fit:contain}
  .cl-media-actions{display:flex;gap:8px;flex-wrap:wrap}
  .cl-media-actions .cl-btnp{flex:1;margin-top:8px;min-width:120px}
  .cl-auth-autologin{margin-top:12px;color:#e5e5e9;font-size:13px}

  #cl-release.open{opacity:1;visibility:visible}
  #cl-release .release-card{position:relative;overflow:hidden;width:min(470px,92vw);padding:34px 28px;border-radius:22px;text-align:center;background:#101014;color:#fff;border:1px solid rgba(255,255,255,.26);box-shadow:0 22px 70px rgba(0,0,0,.55)}
  #cl-release h2{margin:0 0 10px;font-size:25px}
  #cl-release p{margin:0 0 20px;color:#d4d4d8;line-height:1.55}
  .cl-confetti{position:absolute;top:-18px;width:7px;height:15px;opacity:.9;animation:clConfetti 2.8s linear infinite}
  @keyframes clConfetti{to{transform:translateY(520px) rotate(620deg);opacity:.1}}
  #cl-ny-decor{position:fixed;inset:0;z-index:2147483645;pointer-events:none;overflow:visible;isolation:isolate}
  #cl-ny-decor .cl-ny-snow{position:absolute;top:-24px;color:#fff;text-shadow:0 0 8px #fff;font-size:14px;opacity:.8;animation:clSnowFall linear infinite}
  #cl-ny-decor .cl-ny-garland{position:absolute;left:0;top:0;width:100%;height:34px;filter:drop-shadow(0 1px 5px rgba(255,255,255,.4))}
  @keyframes clSnowFall{to{transform:translate3d(20px,110vh,0) rotate(300deg)}}
  @keyframes clGarlandGlow{0%,100%{opacity:.35}50%{opacity:1}}
  #cl-ny-decor .cl-ny-bulb{animation:clGarlandGlow 1.8s ease-in-out infinite}
  #cl-toast-stack[data-side=right]{left:auto;align-items:flex-end}
  #cl-toast-stack[data-side=left]{right:auto;align-items:flex-start}
  #cl-garbage-window{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45);backdrop-filter:blur(3px)}
  #cl-garbage-window.open{display:flex}
  .cl-garbage-card{width:min(460px,92vw);max-height:80vh;overflow:auto;padding:18px;border-radius:16px;background:#111116;color:#fff!important;border:1px solid rgba(255,255,255,.2);box-shadow:0 20px 60px rgba(0,0,0,.4)}
  .cl-garbage-card *{color:#fff}
  .cl-garbage-card p{color:#c4c4ca!important}
  .cl-garbage-card input,.cl-garbage-card textarea{color:#fff!important;background:#202027!important;border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:8px;font:inherit}
  .cl-garbage-card textarea{display:block;width:100%;box-sizing:border-box;resize:vertical;margin:7px 0 12px}
  .cl-garbage-card .cl-garbage-custom-label{display:block;font-weight:800;font-size:13px}
  .cl-garbage-head{display:flex;align-items:center;justify-content:space-between;font-size:17px}
  .cl-garbage-head button{border:0;background:transparent;color:inherit;font-size:20px;cursor:pointer}
  .cl-garbage-card p{color:#c4c4ca;font-size:12px}
  #cl-garbage-options{display:grid;grid-template-columns:1fr;gap:5px;margin:12px 0}
  #cl-garbage-options label{display:flex;gap:9px;align-items:center;padding:7px 8px;border-radius:8px;background:rgba(255,255,255,.05);font-size:13px;cursor:pointer}
  #cl-garbage-options input{accent-color:#9ca3af}
  #cl-garbage-save{width:100%;padding:10px;border:0;border-radius:9px;background:#fff;color:#111!important;font-weight:800;cursor:pointer}
  #cl-garbage-save:hover{background:#e8e8ec}
  body tr[data-cl-garbage-hidden]{display:none!important}
  #cl-toast-stack[data-style=fade] .cl-toast{transform:none}
  #cl-toast-stack[data-style=book] .cl-toast{border-radius:4px 14px 14px 4px;transform:perspective(500px) rotateY(-12deg)}
  #cl-toast-stack[data-style=book] .cl-toast.show{transform:perspective(500px) rotateY(0)}

  .ip.blur{filter:blur(5px)}
  .cl-float,#cl-garbage-window{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45);backdrop-filter:blur(3px)}
  .cl-float.open{display:flex}
  .cl-float .cl-line{padding:7px 9px;margin-top:6px;border-radius:8px;background:rgba(255,255,255,.06);font:500 12px/1.45 system-ui,sans-serif;word-break:break-word}
  .cl-dates{display:flex;gap:8px;margin:12px 0}.cl-dates label{flex:1;font:700 12px system-ui}.cl-dates input{width:100%;box-sizing:border-box;color-scheme:dark}
  .cl-wide{width:100%;padding:10px;border:0;border-radius:9px;background:#fff;color:#111!important;font-weight:800;cursor:pointer}
  #cl-garbage-options .cl-tg{justify-content:space-between}
  .cl-tg input{position:absolute;opacity:0;width:0;height:0}
  .cl-tg i{flex:0 0 36px;height:20px;border-radius:20px;background:#3a3a44;position:relative;transition:background .25s}
  .cl-tg i::after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:transform .25s cubic-bezier(.3,1.4,.6,1)}
  .cl-tg input:checked+i{background:#22c55e}.cl-tg input:checked+i::after{transform:translateX(16px)}
  .cl-toast{transition:opacity .45s ease,transform .55s cubic-bezier(.2,.9,.25,1)!important}
  #cl-toast-stack[data-side=left] .cl-toast:not(.show){transform:translateX(calc(-100% - 30px))}
  #cl-toast-stack[data-side=right] .cl-toast:not(.show){transform:translateX(calc(100% + 30px))}
  #cl-toast-stack[data-style=fade] .cl-toast:not(.show){transform:none}
  #cl-toast-stack[data-style=book] .cl-toast{pointer-events:auto;max-width:44px;max-height:52px;overflow:hidden;white-space:nowrap;transform:none;transition:max-width .45s ease,max-height .45s ease,opacity .4s!important}
  #cl-toast-stack[data-style=book] .cl-toast::before{content:'📖';font-size:18px;display:block}
  #cl-toast-stack[data-style=book] .cl-toast:hover{max-width:360px;max-height:200px;white-space:normal}
  .cl-toast span{display:block}
  .cl-range{height:6px!important}
  .cl-range::-webkit-slider-thumb{width:18px!important;height:18px!important;background:#fff!important;border:4px solid var(--cl-accent)!important}
  .cl-range::-moz-range-thumb{width:12px;height:12px;background:#fff;border:4px solid var(--cl-accent)}
  .cl-fit input[type=range],.cl-fit label:has(input[type=range]){display:none}
  #cl-av-zone,#cl-bn-zone,#cl-profile-av-zone,#cl-profile-bn-zone{cursor:grab}
  .cl-auth-window{width:min(360px,94vw);padding:20px 22px}
  .cl-auth-window .cl-lbl{display:block;text-align:center}
  .cl-auth-window .cl-in{text-align:center;text-align-last:center}
  .cl-auth-actions{grid-template-columns:1fr;justify-items:stretch;text-align:center}
  .cl-auth-window .cl-btnp.sec{background:#24242d!important;color:#fff!important;border:1px solid rgba(255,255,255,.3)!important;justify-content:center}
  .offer-card{text-align:center;max-width:340px;margin:0 auto}
  [data-pane=update] .cl-card{border-radius:16px;text-align:center;background:transparent;border:1px solid rgba(127,127,127,.22)}
  [data-pane=update] .cl-about-brand b{font-size:24px;letter-spacing:-.02em}
  [data-pane=update] .cl-row{justify-content:center}
  #cl-panel .cl-card{border-radius:14px}
  #cl-work-timer{font-size:10px!important;padding:3px 7px!important}

  /* снежный сугроб на шапке меню */
  #cl-panel{overflow:visible}
  #cl-panel>.cl-head{border-radius:19px 19px 0 0;padding-top:19px}
  #cl-panel>.cl-head+*{border-radius:0 0 19px 19px;overflow:hidden}
  #cl-panel .cl-head::before{left:6px;right:6px;top:-17px;height:40px;clip-path:none;background:url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAxMDAwIDUyJyBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSdub25lJz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9J2cnIHgxPScwJyB5MT0nMCcgeDI9JzAnIHkyPScxJz48c3RvcCBvZmZzZXQ9JzAnIHN0b3AtY29sb3I9JyNmZmYnLz48c3RvcCBvZmZzZXQ9Jy41NScgc3RvcC1jb2xvcj0nI2YyZjhmZicvPjxzdG9wIG9mZnNldD0nMScgc3RvcC1jb2xvcj0nI2E5YzZlNCcvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxwYXRoIGQ9J00wIDMwIEMxMCAxMiA0MCA4IDcwIDE3IEM5NSAyIDE1MCAwIDE4NSAxNSBDMjE1IDYgMjUwIDggMjc1IDE5IEMzMTAgMCAzNzUgMSA0MTAgMTcgQzQ0MCA5IDQ3MCA3IDUwMCAxOCBDNTM1IDEgNjAwIDMgNjMwIDE2IEM2NjAgNyA2OTUgNiA3MjUgMTkgQzc2MCAyIDgyMCAwIDg1NSAxNiBDODg1IDggOTIwIDYgOTQ1IDE4IEM5NjUgMTAgOTkwIDEyIDEwMDAgMjQgTDEwMDAgMzAgQzk4NSA0MCA5NjUgMzAgOTQ1IDMxIEM5MjUgMzIgOTE1IDQ2IDkwMCAzNCBDODcwIDI4IDg0MCA0MCA4MTUgMzMgQzc5MCAyNyA3NzAgMzAgNzU1IDQyIEM3NDAgNTAgNzMwIDMyIDcwMCAzMSBDNjYwIDI5IDY0MCA0MCA2MTAgMzMgQzU4MCAyNyA1NTAgMzEgNTM1IDQ0IEM1MjIgNTAgNTEyIDMzIDQ4NSAzMiBDNDUwIDMwIDQyMCA0MSAzOTAgMzMgQzM2MCAyNyAzMzUgMzAgMzIwIDQwIEMzMDUgNDcgMjk1IDMxIDI2NSAzMSBDMjMwIDI5IDIwNSA0MiAxNzUgMzMgQzE0NSAyNyAxMjAgMzAgMTA4IDQ1IEM5NSA1MSA4NSAzMiA2MCAzMSBDMzUgMzAgMjAgNDAgMCAzNCBaJyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTAgMzAgQzEwIDEyIDQwIDggNzAgMTcgQzk1IDIgMTUwIDAgMTg1IDE1IEMyMTUgNiAyNTAgOCAyNzUgMTkgQzMxMCAwIDM3NSAxIDQxMCAxNyBDNDQwIDkgNDcwIDcgNTAwIDE4IEM1MzUgMSA2MDAgMyA2MzAgMTYgQzY2MCA3IDY5NSA2IDcyNSAxOSBDNzYwIDIgODIwIDAgODU1IDE2IEM4ODUgOCA5MjAgNiA5NDUgMTggQzk2NSAxMCA5OTAgMTIgMTAwMCAyNCcgZmlsbD0nbm9uZScgc3Ryb2tlPScjZmZmJyBzdHJva2Utd2lkdGg9JzMnLz48L3N2Zz4=") center/100% 100% no-repeat;transform-origin:50% 75%;filter:drop-shadow(0 4px 3px rgba(0,0,0,.35))}
  #cl-panel.open .cl-head::before{animation:clSnowPile 25s ease-out both}
  @keyframes clSnowPile{from{transform:scaleY(.8)}to{transform:scaleY(1)}}
  #cl-panel .cl-head::after{display:none}
  /* ползунки, переключатели, прокрутка */
  .cl-range{-webkit-appearance:none;appearance:none;height:4px!important;border:0;border-radius:4px;background:linear-gradient(90deg,var(--cl-accent) var(--p,50%),rgba(127,127,127,.28) var(--p,50%))!important}
  .cl-range::-webkit-slider-thumb{width:14px!important;height:14px!important;background:#fff!important;border:0!important;box-shadow:0 0 0 1px rgba(0,0,0,.18),0 2px 7px rgba(0,0,0,.35)!important;transition:box-shadow .2s,transform .2s}
  .cl-range:hover::-webkit-slider-thumb{transform:scale(1.15);box-shadow:0 0 0 6px color-mix(in srgb,var(--cl-accent) 22%,transparent)!important}
  .cl-range::-moz-range-thumb{width:14px;height:14px;border:0;background:#fff;box-shadow:0 2px 7px rgba(0,0,0,.35)}
  *{scrollbar-width:thin;scrollbar-color:rgba(140,140,150,.45) transparent}
  /* меню профиля */
  #cl-profmenu{position:absolute;z-index:30;left:14px;bottom:66px;width:290px;border-radius:14px;overflow:hidden;background:#15171c;color:#eee;border:1px solid rgba(255,255,255,.13);box-shadow:0 18px 50px rgba(0,0,0,.6);animation:clPm .22s ease-out}
  @keyframes clPm{from{opacity:0;transform:translateY(8px)}}
  #cl-profmenu .pm-head{display:flex;gap:12px;align-items:center;padding:14px;border-bottom:1px solid rgba(255,255,255,.1)}
  #cl-profmenu .pm-head b{display:block;font-size:16px;-webkit-background-clip:text;background-clip:text;color:transparent;background-size:200% 100%;animation:clLoop 4s linear infinite}
  #cl-profmenu .pm-head span{display:block;font-size:12px;color:#9aa0aa;margin-top:2px}
  #cl-profmenu .pm-grid{display:grid;grid-template-columns:1fr 1fr;padding:6px}
  #cl-profmenu button{border:0;background:none;color:#e6e6ea;text-align:left;padding:9px 8px;border-radius:8px;font:600 12.5px system-ui,sans-serif;cursor:pointer}
  #cl-profmenu button:hover{background:rgba(255,255,255,.08)}
  #cl-profmenu .pm-exit{display:block;width:100%;padding:12px 14px;border-radius:0;border-top:1px solid rgba(255,255,255,.1);color:#ff7b7b}

  /* 6.2.0 */
  #cl-launch-avatar{position:relative;display:flex;align-items:center;justify-content:center}
  #cl-launch-avatar::before{content:'';position:absolute;z-index:12;pointer-events:none;width:78%;height:auto;aspect-ratio:200/160;left:auto;right:-14%;top:-24%;background:url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAyMDAgMTYwJz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9J3InIHgxPScwJyB5MT0nMCcgeDI9JzEnIHkyPScxJz48c3RvcCBvZmZzZXQ9JzAnIHN0b3AtY29sb3I9JyNmZjRhNTInLz48c3RvcCBvZmZzZXQ9Jy40NScgc3RvcC1jb2xvcj0nI2Q0MTAxZicvPjxzdG9wIG9mZnNldD0nMScgc3RvcC1jb2xvcj0nIzg2MDAwZicvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxwYXRoIGQ9J00yOCAxMjIgQzM0IDY2IDY0IDIwIDEwOCAxOCBDMTUyIDE2IDE3OCA1NiAxODIgMTIyIEwxNjQgMTI0IEMxNTYgOTAgMTQ2IDcyIDEzMiA2NCBDMTQyIDc4IDE0NiA5MiAxNDYgMTA4IEMxMDYgOTQgNjIgMTAwIDI4IDEyMiBaJyBmaWxsPSd1cmwoI3IpJy8+PHBhdGggZD0nTTUyIDkyIEM2MiA1NCA4NiAzMiAxMTYgMzAnIGZpbGw9J25vbmUnIHN0cm9rZT0nI2ZmOGE5MCcgc3Ryb2tlLXdpZHRoPSc3JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9Jy40NScvPjxwYXRoIGQ9J00xMzIgNjQgQzEyMCA1MiAxMDQgNTAgOTIgNTQnIGZpbGw9J25vbmUnIHN0cm9rZT0nIzhjMDAxMicgc3Ryb2tlLXdpZHRoPSc0JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9Jy41NScvPjxjaXJjbGUgY3g9JzIzJyBjeT0nMTMxJyByPScxMy44JyBmaWxsPScjZDVkZmVhJy8+PGNpcmNsZSBjeD0nMjgnIGN5PScxMjcnIHI9JzEyLjMnIGZpbGw9JyNkNWRmZWEnLz48Y2lyY2xlIGN4PSczNCcgY3k9JzEyMycgcj0nMTAuNycgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzQyJyBjeT0nMTE3JyByPScxMS4wJyBmaWxsPScjZDVkZmVhJy8+PGNpcmNsZSBjeD0nNDgnIGN5PScxMTcnIHI9JzExLjEnIGZpbGw9JyNkNWRmZWEnLz48Y2lyY2xlIGN4PSc1NCcgY3k9JzExMycgcj0nMTUuMicgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzYyJyBjeT0nMTEwJyByPScxNS40JyBmaWxsPScjZDVkZmVhJy8+PGNpcmNsZSBjeD0nNjcnIGN5PScxMTAnIHI9JzExLjknIGZpbGw9JyNkNWRmZWEnLz48Y2lyY2xlIGN4PSc3NScgY3k9JzEwNScgcj0nMTIuMCcgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9Jzg0JyBjeT0nMTA0JyByPScxMy40JyBmaWxsPScjZDVkZmVhJy8+PGNpcmNsZSBjeD0nOTEnIGN5PScxMDQnIHI9JzEzLjInIGZpbGw9JyNkNWRmZWEnLz48Y2lyY2xlIGN4PSc5NicgY3k9JzEwMycgcj0nMTEuNScgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzEwNicgY3k9JzEwNCcgcj0nMTIuMScgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzExNCcgY3k9JzEwNScgcj0nMTIuMCcgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzEyMicgY3k9JzEwNycgcj0nMTEuNycgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzEzMCcgY3k9JzEwOCcgcj0nMTQuOScgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzEzOScgY3k9JzEwOScgcj0nMTUuNCcgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzE0NCcgY3k9JzExMicgcj0nMTQuMycgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzIzJyBjeT0nMTI4JyByPScxMC43JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMzEnIGN5PScxMjQnIHI9JzEzLjQnIGZpbGw9JyNmZmYnLz48Y2lyY2xlIGN4PSczOCcgY3k9JzExOCcgcj0nMTQuMCcgZmlsbD0nI2ZmZicvPjxjaXJjbGUgY3g9JzQzJyBjeT0nMTE1JyByPScxMi44JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nNTAnIGN5PScxMTQnIHI9JzEyLjknIGZpbGw9JyNmZmYnLz48Y2lyY2xlIGN4PSc1NicgY3k9JzEwNycgcj0nMTQuMCcgZmlsbD0nI2ZmZicvPjxjaXJjbGUgY3g9JzYzJyBjeT0nMTA4JyByPScxNC42JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nNjgnIGN5PScxMDQnIHI9JzEzLjgnIGZpbGw9JyNmZmYnLz48Y2lyY2xlIGN4PSc3NCcgY3k9JzEwMicgcj0nMTEuMycgZmlsbD0nI2ZmZicvPjxjaXJjbGUgY3g9JzgyJyBjeT0nMTAwJyByPScxNC4zJyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nODknIGN5PScxMDAnIHI9JzEyLjUnIGZpbGw9JyNmZmYnLz48Y2lyY2xlIGN4PSc5OScgY3k9Jzk5JyByPScxMi43JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTA2JyBjeT0nMTAyJyByPScxNC42JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTE1JyBjeT0nMTAwJyByPScxMi42JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTIxJyBjeT0nMTA0JyByPScxNS4zJyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTI4JyBjeT0nMTAyJyByPScxMS43JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTM3JyBjeT0nMTA2JyByPScxMy40JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTQ1JyBjeT0nMTA2JyByPScxMi42JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTY5JyBjeT0nMTMwJyByPScxNC4zJyBmaWxsPScjZDVkZmVhJy8+PGNpcmNsZSBjeD0nMTYwJyBjeT0nMTI2JyByPScxMi42JyBmaWxsPScjZDVkZmVhJy8+PGNpcmNsZSBjeD0nMTgyJyBjeT0nMTI1JyByPScxNC4wJyBmaWxsPScjZDVkZmVhJy8+PGNpcmNsZSBjeD0nMTY0JyBjeT0nMTQxJyByPScxMy41JyBmaWxsPScjZDVkZmVhJy8+PGNpcmNsZSBjeD0nMTc4JyBjeT0nMTQwJyByPScxMC4wJyBmaWxsPScjZDVkZmVhJy8+PGNpcmNsZSBjeD0nMTcxJyBjeT0nMTE2JyByPSc5LjgnIGZpbGw9JyNkNWRmZWEnLz48Y2lyY2xlIGN4PScxNjknIGN5PScxNDInIHI9JzExLjInIGZpbGw9JyNkNWRmZWEnLz48Y2lyY2xlIGN4PScxODEnIGN5PScxMzQnIHI9JzEwLjMnIGZpbGw9JyNkNWRmZWEnLz48Y2lyY2xlIGN4PScxNTUnIGN5PScxMzUnIHI9JzkuNicgZmlsbD0nI2Q1ZGZlYScvPjxjaXJjbGUgY3g9JzE3MScgY3k9JzEyOCcgcj0nOS4yJyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTU4JyBjeT0nMTIzJyByPScxMC4zJyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTc5JyBjeT0nMTI2JyByPScxMy41JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTYzJyBjeT0nMTM4JyByPSc4LjknIGZpbGw9JyNmZmYnLz48Y2lyY2xlIGN4PScxNzYnIGN5PScxMzcnIHI9JzkuOCcgZmlsbD0nI2ZmZicvPjxjaXJjbGUgY3g9JzE3MScgY3k9JzExNScgcj0nOC42JyBmaWxsPScjZmZmJy8+PGNpcmNsZSBjeD0nMTcyJyBjeT0nMTQxJyByPSc5LjInIGZpbGw9JyNmZmYnLz48Y2lyY2xlIGN4PScxODMnIGN5PScxMzInIHI9JzExLjEnIGZpbGw9JyNmZmYnLz48Y2lyY2xlIGN4PScxNTknIGN5PScxMzUnIHI9JzEyLjAnIGZpbGw9JyNmZmYnLz48L3N2Zz4=") center/contain no-repeat;transform:rotate(8deg);filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}
  #cl-launch-avatar.stock::before{display:none}
  .cl-ring{display:inline-flex!important;align-items:center;justify-content:center;box-sizing:content-box;line-height:0;padding:3px!important;border-radius:50%!important;flex:0 0 auto;align-self:center}
  .cl-avclip{display:block;border-radius:50%;overflow:hidden;line-height:0;flex:0 0 auto}
  .cl-avclip>*{display:block;box-sizing:border-box;border-radius:50%;max-width:none;max-height:none}
  #cl-profmenu{width:300px}#cl-profmenu .pm-srv{white-space:nowrap}
  #cl-profmenu .pm-head>div{flex:1;min-width:0}.pm-flame{align-self:flex-start;line-height:0}
  #cl-profmenu .pm-grid{grid-template-columns:1fr}
  [data-pane=account]{max-width:520px;margin:0 auto}
  .pf-hero{position:relative;margin-bottom:44px}
  .pf-hero #cl-bn-zone{height:120px;width:100%;border-radius:14px;overflow:hidden;margin:0}
  .pf-hero #cl-av-zone{position:absolute;left:18px;bottom:-36px;width:92px;height:92px;border-radius:50%;overflow:hidden;background:var(--cl-panel);border:3px solid rgba(127,127,127,.55);margin:0}
  .pf-hero #cl-av-zone img{width:100%!important;height:100%!important}
  .pf-hint{font-size:11px;color:var(--cl-muted);text-align:right;margin-bottom:8px}
  .pf-card{margin-top:8px;padding:11px 14px;border-radius:12px;border:1px solid rgba(127,127,127,.22)}
  .pf-card summary{cursor:pointer;font-weight:800;font-size:13px}
  .pf-card[open] summary{margin-bottom:8px}
  .pf-card .cl-btnp{margin-top:8px}
  .pf-tools{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.pf-tools .cl-in{flex:1;min-width:180px;margin:0}.pf-tools .cl-btnp{margin:0}
  .pf-size{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-weight:800;font-size:13px}
  #cl-size{display:flex;padding:3px;border-radius:10px;background:rgba(127,127,127,.14)}
  #cl-size button{border:0;background:none;color:inherit;font:700 12px system-ui;padding:6px 12px;border-radius:8px;cursor:pointer}
  #cl-size button.act{background:var(--cl-accent);color:var(--cl-on-accent)}
  .pf-exit{display:flex;gap:8px;justify-content:center;margin-top:12px}
  #cl-toast-stack{top:70px}
  #cl-toast-stack[data-v=bottom]{top:auto;bottom:24px}
  #cl-toast-stack[data-side=left]{left:0;right:auto}
  #cl-toast-stack[data-side=right]{right:0;left:auto}
  #cl-toast-stack[data-side=left] .cl-toast{border-radius:0 13px 13px 0;border-left:3px solid #22c55e}
  #cl-toast-stack[data-side=right] .cl-toast{border-radius:13px 0 0 13px;border-right:3px solid #22c55e}
  .cl-chip{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);border-radius:8px;padding:7px 8px;font:600 12px system-ui;text-align:left;cursor:pointer}
  .cl-search{width:100%;box-sizing:border-box;margin:10px 0 6px}
  .cl-typelist{display:grid;gap:4px;max-height:50vh;overflow:auto}
  .cl-typelist .cl-tg{display:flex;justify-content:space-between;gap:9px;align-items:center;padding:7px 8px;border-radius:8px;background:rgba(255,255,255,.05);font-size:12px;cursor:pointer}

  /* 6.2 */
  #cl-launch-avatar::before{display:none!important}
  .cl-addx{width:auto!important;display:block;margin:8px auto 2px;padding:6px 14px!important;font-size:12px}
  .pm-flame{display:inline-block;vertical-align:-3px;line-height:0;margin-left:3px;cursor:help}
  #cl-profmenu .pm-grid{grid-template-columns:1fr 1fr}
  [data-pane=account] [data-sec]{display:none!important}
  [data-pane=account][data-view=account] [data-sec=account],[data-pane=account][data-view=security] [data-sec=security],[data-pane=account][data-view=info] [data-sec=info]{display:block!important}
  [data-pane=account][data-view=account] .pf-size,[data-pane=account][data-view=account] .pf-open,[data-pane=account][data-view=account] .pf-exit{display:flex!important}
  .pf-title{font-weight:800;font-size:13px;margin-bottom:6px}
  .pf-open{gap:8px}
  .pf-open button{flex:1;padding:13px;border-radius:12px;border:1px solid rgba(127,127,127,.3);background:rgba(127,127,127,.08);color:inherit;font:800 13px system-ui;cursor:pointer}
  .pf-open button:hover{border-color:var(--cl-accent)}
  .cl-media-window .pf-size{background:none;color:#eee}
  .cl-media-window .cl-btnp.sec{background:#24242d!important;color:#fff!important;border:1px solid rgba(255,255,255,.3)!important}
  .cl-auth-autologin span{font-size:12px}
  .cl-media-window .cl-size{display:flex;gap:3px}
  .cl-media-window .cl-size button{border:0;background:rgba(255,255,255,.1);color:#eee;font:700 12px system-ui;padding:6px 12px;border-radius:8px;cursor:pointer}
  .cl-media-window .cl-size button.act{background:#fff;color:#111}
  .pm-zoom{display:block;margin-top:10px;font:700 12px system-ui}
  .cl-media-drop{cursor:grab;overflow:hidden}
  #cl-profile-av-preview{width:104px;height:104px;border-radius:50%;overflow:hidden;margin:0 auto}
  .cl-auth-window{width:min(340px,92vw)!important;padding:26px 28px 20px!important;border-radius:26px!important;background:linear-gradient(170deg,#1c1f33,#101118 55%)!important;border:1px solid rgba(140,150,255,.25)!important;position:relative}
  .cl-auth-window .cl-modal-head{position:absolute;right:14px;top:12px;margin:0}
  .au-logo{width:74px;height:74px;margin:0 auto 8px;border-radius:50%;background:radial-gradient(circle,#39406e,#1b1e33);box-shadow:0 0 0 2px rgba(140,150,255,.45),0 10px 30px rgba(99,102,241,.35);overflow:hidden}
  .au-logo img{width:100%;height:100%;object-fit:contain}
  .cl-auth-window h2{font-size:20px!important;margin-bottom:12px!important}
  .cl-auth-window .cl-lbl{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#8d93b8!important;margin:9px 0 4px}
  .cl-auth-window .cl-in{height:40px;border-radius:12px!important;background:rgba(255,255,255,.05)!important;border:1px solid rgba(255,255,255,.1)!important;font-weight:600}
  .cl-auth-window .cl-in:focus{border-color:#818cf8!important;box-shadow:0 0 0 3px rgba(129,140,248,.22)}
  .cl-auth-window select.cl-in option{background:#1b1d2b}
  .cl-auth-window #cl-a-login{height:42px;border:0!important;border-radius:12px;background:linear-gradient(90deg,#6366f1,#8b5cf6)!important;color:#fff!important}
  .cl-auth-window #cl-a-reg{height:34px;border:0!important;background:none!important;color:#a5b4fc!important;box-shadow:none}
  #cl-bantip{position:fixed;z-index:2147483647;max-width:320px;padding:12px 14px;border-radius:14px;background:#14151c;color:#eef;border:1px solid rgba(239,68,68,.45);box-shadow:0 14px 40px rgba(0,0,0,.6);font:500 12.5px/1.65 system-ui,sans-serif;pointer-events:none;opacity:0;visibility:hidden;transform:translateY(4px);transition:.16s}
  #cl-bantip.show{opacity:1;visibility:visible;transform:none}
  #cl-bantip span,.ac-ban span{color:#9aa0b5}#cl-bantip i,.ac-ban i{color:#fbbf24;font-style:normal}
  #cl-bantip .warn{color:#fbbf24;font-weight:800}#cl-bantip hr{border:0;border-top:1px solid rgba(255,255,255,.12)}
  .ac-card{width:min(520px,94vw)!important;max-height:86vh!important}
  .ac-sec{margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.05)}
  .ac-sec h4{margin:0 0 6px;font:800 11px system-ui;text-transform:uppercase;letter-spacing:.08em;color:#8d93b8!important}
  .ac-row{display:flex;justify-content:space-between;gap:14px;padding:3px 0;font:500 12.5px system-ui}
  .ac-row span{color:#aab!important}.ac-row b{text-align:right;word-break:break-word}
  .ac-note{font:500 11px system-ui;color:#8d93b8!important;margin-top:4px}
  .ac-ban{padding:8px 10px;margin-top:6px;border-radius:9px;border-left:3px solid #555;background:rgba(0,0,0,.25);font-size:12px}
  .ac-ban.on{border-left-color:#ef4444}.ac-ban em{display:block;font-style:normal;font-weight:800}
  `;

  const ICON = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    logs: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c3 0 5 1.6 5 4.5"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/></svg>',
    dollar: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2.5 0 0 0-2.5-1.5c-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2A2.5 2.5 0 0 1 9.5 15M12 6v1.5M12 16.5V18"/></svg>',
    sliders: '<svg viewBox="0 0 24 24"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    doc: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    brush: '<svg viewBox="0 0 24 24"><path d="M14 4l6 6-9 9H5v-6z"/><path d="M12 6l6 6"/></svg>',
    wand: '<svg viewBox="0 0 24 24"><path d="M4 20L16 8M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 12l.7 1.3L21 14l-1.3.7L19 16l-.7-1.3L17 14l1.3-.7z"/></svg>',
    film: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
    chain: '<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
  };
/* =========================================================
     УТИЛИТЫ
     ========================================================= */
  const cache = {};
  const cfg = k => (k in cache ? cache[k] : (cache[k] = GM_getValue(KEY[k], DEF[k])));
  const setCfg = (k, v) => { cache[k] = v; GM_setValue(KEY[k], v); };
  const TAB_AUTH_KEY = 'cl_customlogs_tab_session_v1';
  function restoreAuthSession() {
    let tabSession = null;
    try { tabSession = sessionStorage.getItem(TAB_AUTH_KEY); } catch (_) {}
    if (cfg('autoLogin')) {
      if (!cfg('session') && tabSession) setCfg('session', tabSession);
      try { sessionStorage.removeItem(TAB_AUTH_KEY); } catch (_) {}
    } else {
      setCfg('session', tabSession || null);
    }
  }
  function persistAuthSession(key, autoLogin) {
    setCfg('autoLogin', !!autoLogin);
    setCfg('session', key || null);
    try {
      if (autoLogin) sessionStorage.removeItem(TAB_AUTH_KEY);
      else if (key) sessionStorage.setItem(TAB_AUTH_KEY, key);
      else sessionStorage.removeItem(TAB_AUTH_KEY);
    } catch (_) {}
  }
  restoreAuthSession();
  // Общее сохранение: файлы сохраняются и в скрипте, и на ПК; отдельные тумблеры при этом выключены
  const logOn = () => !!(cfg('allowDl') || cfg('saveLogs'));
  const pcOn = () => !!(cfg('allowDl') || cfg('saveFile'));
  const getMechF = () => ({ ...DEF.mechF, ...(cfg('mechF') || {}) });
  const cdSec = () => { const v = Number(cfg('cd')); return v >= CD_MIN && v <= CD_MAX ? v : CD_DEF; };
  const perReq = () => (PER_OPTIONS.includes(+cfg('perReq')) ? +cfg('perReq') : 1000);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad = n => String(n).padStart(2, '0');
  const fmtSite = d =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayDiff = (a, b) => {
    const [y1, m1, d1] = a.split('-').map(Number);
    const [y2, m2, d2] = b.split('-').map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / DAY_MS);
  };
  const parseDT = s => {
    const m = String(s || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
    return isNaN(d) ? null : d;
  };
  const normDT = s => { const d = parseDT(s); return d ? fmtSite(d) : ''; };
  const addSec = (s, sec) => { const d = parseDT(s); return d ? fmtSite(new Date(d.getTime() + sec * 1000)) : s; };
  // Неделя по умолчанию: с 00:00:00 семи дней назад до 00:00:00 сегодня
  const weekRange = () => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return [fmtSite(new Date(t.getTime() - 7 * DAY_MS)), fmtSite(t)];
  };
  const fileDate = ms => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}`;
  };
  const dateTimeRu = ms => {
    const d = new Date(ms);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };
  const serverName = n => (SERVERS.find(s => s[0] === n) || [])[1] || '';
  const cmpVer = (a, b) => {
    const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      const d = (pa[i] || 0) - (pb[i] || 0);
      if (d) return d;
    }
    return 0;
  };
  const whoOf = a => (a.match(/(?:Игрок|Игроку)\s+(\S+)/) || [])[1] || '?';
  const parseMoney = t => {
    const m = t.match(/(\d[\d ,]*)\s*(?:руб|денег)/i);
    return m ? Number(m[1].replace(/[ ,]/g, '')) || 0 : 0;
  };
  const fmtPlain = v => `${Math.round(v).toLocaleString('ru-RU')} руб.`;
  const fmtDur = sec => {
    sec = Math.max(0, Math.round(sec));
    return `${Math.floor(sec / 3600)} ч ${Math.floor((sec % 3600) / 60)} мин ${sec % 60} сек`;
  };
  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const linkHtml = v => /^https?:\/\//i.test(v)
    ? `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer">${esc(v)}</a>` : esc(v);
  const splitKw = s => s.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  const plural = (n, f) => {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return f[0];
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return f[1];
    return f[2];
  };
  // Женский ник: имя (часть до первого «_», «.» или «-») оканчивается на а/я/ia/ya
  const isFemale = nick => /(?:а|я|ia|ya|a)$/i.test(String(nick).split(/[_.\-]/)[0]);
  const inRange = (amt, r) => (!r[0] || amt >= r[0]) && (!r[1] || amt <= r[1]);
  const numIn = sel => { const v = q(sel).value.trim(); return v ? Number(v.replace(/[ ,]/g, '')) || 0 : 0; };
  const charById = id => CHARS.find(c => c.id === id) || CHARS[0];
  const currentChar = () => charById(cfg('char'));
  const charImg = c => c.img;
  const hexLum = hex => {
    const n = parseInt(String(hex).slice(1), 16);
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  };
  const hexRgba = (hex, a) => {
    const n = parseInt(String(hex).slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const mixHex = (a, b, t) => {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    const ch = s => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
    return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('');
  };
  // Переливание без стыка: фон 200%, движение 0%→100% = один полный период
  const loopGrad2 = (c1, c2) => `linear-gradient(90deg,${c1} 0%,${c2} 25%,${c1} 50%,${c2} 75%,${c1} 100%)`;
  const roleGrad = name => {
    const [a, b] = ROLE_COLOR[name] || ROLE_COLOR['Пользователь'];
    return loopGrad2(a, b);
  };
  const browserFresh = () => !/(?:^|;\s*)cl_browser=1/.test(document.cookie);
  const markBrowser = () => { document.cookie = 'cl_browser=1; path=/; SameSite=Lax'; };

  let stopFlag = false;
  const pause = ms => new Promise(res => {
    const end = Date.now() + ms;
    const t = setInterval(() => { if (stopFlag || Date.now() >= end) { clearInterval(t); res(); } }, 200);
  });

  // Расстояние Левенштейна для опечаток в ключевых словах
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }
  // Ключевое слово находит формы слова и опечатки: «бочка» - «бочки», «бочкой», «бочку»
  const kwStem = k => (k.length <= 4 ? k : k.slice(0, k.length - 2));
  function fuzzyHit(low, kws) {
    const toks = low.split(/[^A-Za-zА-Яа-яЁё0-9]+/).filter(Boolean);
    return kws.some(k => toks.some(t => t.startsWith(kwStem(k)) || (k.length > 3 && lev(t, k) <= (k.length > 6 ? 2 : 1))));
  }

  function makeDrag(el, handle) {
    let on = false, sx = 0, sy = 0, tx = 0, ty = 0;
    const apply = () => {
      el.style.translate = `${tx}px ${ty}px`;
      const r = el.getBoundingClientRect();
      let fx = 0, fy = 0;
      if (r.left < 0) fx = -r.left; else if (r.right > innerWidth) fx = innerWidth - r.right;
      if (r.top < 0) fy = -r.top; else if (r.bottom > innerHeight) fy = innerHeight - r.bottom;
      if (fx || fy) { tx += fx; ty += fy; el.style.translate = `${tx}px ${ty}px`; }
    };
    handle.style.cursor = 'move';
    handle.addEventListener('pointerdown', e => {
      if (e.target.closest('button,.cl-x,input,select,textarea,a')) return;
      on = true; sx = e.clientX - tx; sy = e.clientY - ty;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', e => { if (!on) return; tx = e.clientX - sx; ty = e.clientY - sy; apply(); });
    handle.addEventListener('pointerup', () => { on = false; });
  }

  /* =========================================================
     АДМИНИСТРАЦИЯ: подсветка в результатах
     ========================================================= */
  // Для подсветки в результатах берём встроенный список, списки по серверам и список с форума
  function serverAdminGroups(server) {
    const saved = cfg('adminServers') || {};
    const groups = saved[server.id];
    return Array.isArray(groups) && groups.length ? groups : server.groups;
  }
  function allAdmins() {
    const acc = getAcc();
    const server = ADMIN_SERVERS.find(x => x.id === String(acc?.server || detectSiteServer() || '501'));
    if (!server) return [];
    return serverAdminGroups(server).flatMap(group => group.people || []);
  }
  const W = 'A-Za-zА-Яа-яЁё0-9_';
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Регулярка подсветки строится заново: ники админов, марки, ID, деньги и т.д.
  let HL_CACHE = null;
  let SIMILAR_BY_NICK = {};
  let SIMILAR_NICKS = [];
  function buildSimilarAccountIndex(job) {
    const byIp = new Map();
    (job.rows || []).forEach(row => {
      const action = String(row.a || '');
      const ips = [...new Set([...(row.ips || []), ...(action.match(IP_RE) || [])])];
      if (!ips.length) return;
      const names = new Set();
      const re = /(?:игрок(?:у|а)?|аккаунт(?:у|а)?)\s+([A-Za-z][\w.-]{2,})/gi;
      let m;
      while ((m = re.exec(action))) names.add(m[1]);
      const legacy = whoOf(action);
      if (legacy && legacy !== '?') names.add(legacy);
      if (!names.size) return;
      ips.forEach(ip => {
        if (!byIp.has(ip)) byIp.set(ip, new Map());
        names.forEach(name => byIp.get(ip).set(name.toLowerCase(), name));
      });
    });
    SIMILAR_BY_NICK = {};
    byIp.forEach((names, ip) => {
      if (names.size < 2) return;
      const list = [...names.values()];
      list.forEach(name => {
        const key = name.toLowerCase();
        if (!SIMILAR_BY_NICK[key]) SIMILAR_BY_NICK[key] = { accounts: new Set(), ips: new Set() };
        list.filter(other => other.toLowerCase() !== key).forEach(other => SIMILAR_BY_NICK[key].accounts.add(other));
        SIMILAR_BY_NICK[key].ips.add(ip);
      });
    });
    SIMILAR_NICKS = Object.keys(SIMILAR_BY_NICK).sort((a, b) => b.length - a.length);
  }
  function hlRe() {
    if (HL_CACHE) return HL_CACHE;
    const names = new Set();
    allAdmins().forEach(p => { names.add(p[0]); });
    const admList = [...names].sort((a, b) => b.length - a.length).map(escRe).join('|') || '(?!)';
    const similarList = SIMILAR_NICKS.map(escRe).join('|') || '(?!)';
    const brands = BRANDS.map(b => escRe(b).replace(/ /g, '\\s+')).join('|');
    const src =
      `(\\b\\d{1,3}(?:\\.\\d{1,3}){3}\\b)` +                                 // 1 IP
      `|(\\d(?:[\\d ,]*\\d)?\\s*(?:руб\\.?|денег))` +                          // 2 деньги
      `|((?<![${W}])AZ(?:[\\s-]?Coins?)?(?![${W}]))` +                          // 3 AZ Coins
      `|(\\((?:ID|id):\\s*\\d+\\))` +                                          // 4 ID скина и машины
      `|((?<![${W}])(?:${admList})(?![${W}]))` +                                // 5 администратор по нику
      `|((?<![${W}])(?:${brands})(?![${W}])(?:\\s+[A-Za-zА-Яа-я]{0,4}\\d[\\w-]*)*)` + // 6 марка и модель
      `|(Администратор\\s+)([^\\s,.:;()\\[\\]<>]+)` +                             // 7-8 Администратор ник
      `|((?<![${W}])(?:${similarList})(?![${W}]))`;                               // 9 схожие аккаунты по IP
    HL_CACHE = new RegExp(src, 'gi');
    return HL_CACHE;
  }
  function resetHl() { HL_CACHE = null; }

  /* =========================================================
     САЙТ: оформление логов (только после входа и если не обновлён)
     ========================================================= */
  const siteStyle = document.createElement('style');
  siteStyle.id = 'cl-site';
  document.head.appendChild(siteStyle);
  const TXT_SEL = 'td,th,label,h1,h2,h3,h4,h5,p,span,.navbar,.navbar-brand,.nav-link,.dropdown-item,.app-nav-menu__item-link,.app-content-body-title,.table-description,.text-muted';
  const CODE_SELS = [
    'input[autocomplete="one-time-code"]', 'input[name*="code" i]', 'input[name*="otp" i]',
    'input[name*="2fa" i]', 'input[name*="token" i]', 'input[id*="code" i]', 'input[placeholder*="код" i]',
  ];
  let curIdx = null, lastIdx = null;

  function colIdx() {
    const row = document.querySelector('table tr');
    if (!row) return null;
    const ths = [...row.children];
    const find = test => {
      const i = ths.findIndex(c => test(c.textContent.replace(/\s+/g, ' ').trim().toLowerCase()));
      return i < 0 ? 0 : i + 1;
    };
    return {
      ip: find(t => /ip/.test(t) && /адрес/.test(t)),
      money: find(t => t.startsWith('данные')),
      date: find(t => /дата|время/.test(t)) || 1,
    };
  }

  function buildSiteCss(idx) {
    const fieldSelectors = [
      'form.filter input', 'form.filter select', 'form.filter textarea',
      'form.filter .form-control', 'form.filter .form-select',
      '.js_toolbar input', '.js_toolbar select', '.js_toolbar .form-select',
      '.select2-container', '.select2-container--default .select2-selection',
      '.select2-selection__rendered', '.select2-selection__arrow', '.select2-search__field',
    ].map(s => `body.cl-bg-on ${s}`).join(',\n');
    const codeRule = CODE_SELS.map(s => `body.cl-bg-on ${s}`).join(',\n') +
      ' { background: #000 !important; background-color: #000 !important; color: #fff !important; -webkit-text-fill-color: #fff !important; border: 1px solid #fff !important; box-shadow: none !important; }';
    let css = `
      html:has(body.cl-bg-on), body.cl-bg-on, body.cl-bg-on html { background: transparent !important; }
      body.cl-bg-on :is(div,section,nav,main,table,thead,tbody,tr,td,th,.card,.card-body,.navbar,.app-sidebar,
        .app-content,.app-content-body,.app-nav,.dropdown-menu,.modal-content,.bg-white,.bg-dark,.bg-light,.shadow-sm) {
        background-color: transparent !important; background-image: none !important; box-shadow: none !important; }
      body.cl-bg-on :is(${TXT_SEL}) { color: #fff !important; }
      ${fieldSelectors} {
        background: transparent !important; background-color: transparent !important; background-image: none !important;
        -webkit-appearance: none !important; appearance: none !important;
        color: #fff !important; -webkit-text-fill-color: #fff !important;
        border: 1px solid rgba(255,255,255,.35) !important; box-shadow: none !important; border-radius: 4px !important; }
      body.cl-bg-on .select2-dropdown { background: #1b1530 !important; }
      body.cl-bg-on .select2-results__option { background: transparent !important; color: #fff !important; }
      body.cl-bg-on form.filter option, body.cl-bg-on select option { background: #1b1530 !important; color: #fff !important; }
      body.cl-bg-on .pagination .page-link, body.cl-bg-on .pagination .page-item > span, body.cl-bg-on .page-link {
        background: transparent !important; background-color: transparent !important;
        color: #fff !important; border: 1px solid rgba(255,255,255,.45) !important; box-shadow: none !important; }
      body.cl-bg-on .pagination .page-item.active .page-link, body.cl-bg-on .pagination .page-item.active > span {
        background-color: #c0392b !important; border-color: #c0392b !important; color: #fff !important; }
      body.cl-ip-hide .cl-ipv { filter:blur(5px) !important; user-select:none; }
      .cl-ipv { transition:filter .25s ease; }
      body tr[data-cl-garbage-hidden], body tr[data-cl-type-hidden] { display:none !important; }
      ${codeRule}`;
    if (idx) {
      if (idx.money) css += `body.cl-money-hide table tr > :nth-child(${idx.money}) { display: none !important; }`;
      if (idx.date) css += `body.cl-date-hide table tr > :nth-child(${idx.date}) { display: none !important; }`;
      if (idx.ip) css += `body.cl-ip-hide table tbody tr > td:nth-child(${idx.ip}):not([data-cl-ipdone]) { filter:blur(5px) !important; }
      body.cl-ip-hide table tbody tr > td:nth-child(${idx.ip}), body.cl-ip-hide table tbody tr > td:nth-child(${idx.ip}) * { pointer-events:none !important; user-select:none !important; }
      body.cl-ip-hide table tbody tr > td:nth-child(${idx.ip}) .cl-km { pointer-events:auto !important; }`;
    }
    return css;
  }

  function bgMode() {
    if (!working()) return '';
    const b = cfg('banner');
    if (b === 'custom') return cfg('bgUrl') ? 'img' : '';
    return b === 'black' ? 'black' : '';
  }
  function syncBody() {
    document.body.classList.toggle('cl-bg-on', !!bgMode());
    document.body.classList.toggle('cl-ip-hide', working() && cfg('ipHide'));
    document.body.classList.toggle('cl-money-hide', working() && cfg('moneyHide'));
    document.body.classList.toggle('cl-date-hide', working() && cfg('dateHide'));
  }
  function ensureQuickPrivacyControls() {
    if (!working()) return;
    const candidates = [...document.querySelectorAll('button,input[type=submit],input[type=button]')];
    const apply = candidates.find(el => /применить|apply/i.test(String(el.innerText || el.value || el.textContent || '').trim()));
    if (!apply) return;
    let wrap = document.querySelector('.cl-quick-privacy[data-cl-privacy="1"]');
    if (!wrap || !wrap.isConnected) {
      wrap = document.createElement('span');
      wrap.className = 'cl-quick-privacy';
      wrap.dataset.clPrivacy = '1';
      wrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap;margin:6px 0 6px 8px;vertical-align:middle;height:32px;white-space:nowrap';
      wrap.addEventListener('click', event => {
        const button = event.target.closest('button[data-cl-toggle]');
        if (!button) return;
        const key = ({ ip: 'ipHide', money: 'moneyHide', date: 'dateHide' })[button.dataset.clToggle];
        if (!key) return;
        setCfg(key, !cfg(key));
        syncBody();
        ensureQuickPrivacyControls();
      });
      apply.insertAdjacentElement('afterend', wrap);
    }
    const labels = [['ip', 'IP'], ['money', 'Деньги'], ['date', 'Время']];
    labels.forEach(([key, label]) => {
      let button = wrap.querySelector(`button[data-cl-toggle="${key}"]`);
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.dataset.clToggle = key;
        button.style.cssText = 'appearance:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:32px;min-height:32px;margin:0;padding:0 11px;border:1px solid rgba(120,120,120,.35);border-radius:8px;background:rgba(127,127,127,.09);color:inherit;font:700 12px/1 system-ui,sans-serif;cursor:pointer;min-width:58px;vertical-align:middle;white-space:nowrap;transition:background .22s,border-color .22s,transform .22s';
        wrap.appendChild(button);
      }
      const hidden = !!cfg(({ ip: 'ipHide', money: 'moneyHide', date: 'dateHide' })[key]);
      if (button.textContent !== label) button.textContent = label;
      button.setAttribute('aria-pressed', String(hidden));
      button.setAttribute('aria-label', `${hidden ? 'Показать' : 'Скрыть'} ${label.toLowerCase()}`);
      button.title = `${hidden ? 'Показать' : 'Скрыть'} ${label.toLowerCase()}`;
      button.style.borderColor = hidden ? 'rgba(124,58,237,.85)' : 'rgba(120,120,120,.35)';
      button.style.background = hidden ? 'rgba(124,58,237,.22)' : 'rgba(127,127,127,.09)';
      button.style.boxShadow = hidden ? 'inset 0 0 0 1px rgba(124,58,237,.12)' : 'none';
    });
  }
  const GARBAGE_FILTERS = [
    ['krya', 'Потратил / получил Кря-коины'], ['greenhouse', 'Теплица и майнинг (кроме прибыли)'],
    ['banner', 'Отображение баннера'], ['paypass', 'Очки и приз PayPass'], ['oldVersion', 'Устаревшая версия игры'],
    ['promo', 'Переименование промокода'], ['shards', 'Осколки из кейсов'], ['newbie', 'Пакет новичка'],
    ['iyt', 'Включение / выключение iYouTuber'], ['traffic', 'Штраф за красный свет'],
    ['parking', 'Парковка транспорта'], ['priority', 'Приоритет транспорта'],
  ];
  function isGarbageRow(text, settings, actionText = '') {
    const t = String(text || '').toLowerCase();
    const action = String(actionText || text || '').toLowerCase();
    if (settings.on === false) return false;
    const match = (key, re) => settings[key] !== false && re.test(t);
    if (match('krya', /кря[- ]?коин|крякоин|krya[- ]?coin/i)) return true;
    if (match('greenhouse', /теплиц|майнинг|майнер/i) && !/(прибыл|получил доход|заработал|выручк)/i.test(t)) return true;
    if (match('banner', /отображени.{0,20}баннер|показал.{0,20}баннер/i)) return true;
    if (match('paypass', /paypass|pay pass/i) && /(очк|приз|получил)/i.test(t)) return true;
    if (match('oldVersion', /устаревш.{0,20}верс|старая версия игры/i)) return true;
    if (match('promo', /переименован.{0,20}промокод|сменил.{0,20}название промокода/i)) return true;
    if (match('shards', /осколк.{0,30}кейс|кейс.{0,30}осколк/i)) return true;
    if (match('newbie', /пакет новичк|стартовый пакет новичк/i)) return true;
    if (match('iyt', /iyoutuber|i\s*youtuber/i) && /(включ|выключ|режим)/i.test(t)) return true;
    if (match('traffic', /штраф.{0,30}красн|красн.{0,30}свет.{0,30}штраф/i)) return true;
    if (match('parking', /парковк.{0,30}транспорт|припарковал транспорт/i)) return true;
    if (match('priority', /приоритет.{0,20}транспорт/i)) return true;
    return false;
  }
  function applyGarbageFilter() {
    const settings = { ...DEF.garbage, ...(cfg('garbage') || {}) };
    const on = working();
    const stamp = on ? JSON.stringify(settings) : 'off';
    document.querySelectorAll('table tbody tr').forEach(row => {
      if (row.__clG === stamp) return;
      row.__clG = stamp;
      const cell = row.children.length > 1 ? row.children[1] : row;
      row.toggleAttribute('data-cl-garbage-hidden', on && isGarbageRow(cell.textContent, settings));
    });
  }
  const swRow = (key, title, checked) => `<label class="cl-tg"><span>${title}</span><input type="checkbox" value="${key}" ${checked ? 'checked' : ''}><i></i></label>`;
  function openGarbagePanel() {
    if (!working()) return;
    let box = q('#cl-garbage-window');
    if (!box) {
      box = document.createElement('div');
      box.id = 'cl-garbage-window';
      box.innerHTML = `<div class="cl-garbage-card"><div class="cl-garbage-head"><b>Мусор</b><button type="button" id="cl-garbage-close">✕</button></div><div id="cl-garbage-options"></div></div>`;
      ui.appendChild(box);
      q('#cl-garbage-close').onclick = () => box.classList.remove('open');
      box.addEventListener('click', e => {
        if (e.target === box) return box.classList.remove('open');
        if (e.target.closest('[data-add]')) return openTypePicker();
        const del = e.target.closest('[data-del]');
        if (del) { setTypes(getTypes().filter(v => v !== del.dataset.del)); openGarbagePanel(); }
      });
      box.addEventListener('change', () => {
        const next = { types: (cfg('garbage') || {}).types || [] };
        qa('#cl-garbage-options input').forEach(input => next[input.value] = input.checked);
        setCfg('garbage', next);
        applyGarbageFilter();
        applyTypeExclusions();
        ensureGarbageButton();
      });
    }
    const saved = { ...DEF.garbage, ...(cfg('garbage') || {}) };
    q('#cl-garbage-options').innerHTML = swRow('on', '<b>Фильтр включён</b>', saved.on !== false)
      + GARBAGE_FILTERS.map(([key, title]) => swRow(key, title, saved[key] !== false)).join('')
      + (saved.types || []).map(v => `<button type="button" class="cl-chip" data-del="${esc(v)}">${esc(typeLabel(v))} ✕</button>`).join('')
      + '<button type="button" class="cl-wide cl-addx" data-add>+ Добавить исключение</button>';
    box.classList.add('open');
  }
  const getTypes = () => (cfg('garbage') || {}).types || [];
  const typeLabel = v => (typeOpts.find(o => o.value === v) || {}).label || v;
  function setTypes(types) {
    setCfg('garbage', { ...DEF.garbage, ...(cfg('garbage') || {}), types });
    applyTypeExclusions();
  }
  function openTypePicker() {
    const chosen = new Set(getTypes());
    const box = sideWindow('cl-type-window', 'Тип запроса',
      `<input class="cl-search" placeholder="Поиск по названию"><div class="cl-typelist">${typeOpts.map(o => `<label class="cl-tg"><span>${esc(o.label)}</span><input type="checkbox" value="${esc(o.value)}" ${chosen.has(o.value) ? 'checked' : ''}><i></i></label>`).join('') || '<div class="cl-line">Откройте страницу с фильтром «Тип»</div>'}</div>`);
    box.querySelector('.cl-search').oninput = e => {
      const text = e.target.value.toLowerCase();
      box.querySelectorAll('.cl-typelist label').forEach(l => { l.style.display = l.textContent.toLowerCase().includes(text) ? '' : 'none'; });
    };
    box.onchange = () => { setTypes([...box.querySelectorAll('.cl-typelist input:checked')].map(i => i.value)); openGarbagePanel(); };
  }
  const rowKey = (time, action) => `${time.trim()}|${action.replace(/[👤⛔🛑⚠\uFE0F]/gu, '').replace(/\s+/g, '')}`;
  let typeCache = { id: '', keys: new Set() }, typeBusy = false;
  // Строки таблицы не знают свой тип: спрашиваем у сайта записи выбранных типов за те же даты
  async function applyTypeExclusions() {
    const rows = [...document.querySelectorAll('table tbody tr')].filter(r => r.children.length > 1);
    const settings = cfg('garbage') || {};
    const types = working() && settings.on !== false ? getTypes() : [];
    const mark = () => rows.forEach(r => r.toggleAttribute('data-cl-type-hidden',
      !!types.length && typeCache.keys.has(rowKey(r.children[0].textContent, r.children[1].textContent))));
    if (!types.length || !rows.length) return mark();
    const times = rows.map(r => r.children[0].textContent.trim()).filter(parseDT).sort();
    if (!times.length) return;
    const player = document.querySelector('input[name="player"]')?.value || new URLSearchParams(location.search).get('player') || '';
    const server = String(getAcc().server);
    const id = [server, player, times[0], times[times.length - 1], types.join()].join('|');
    if (typeCache.id === id) return mark();
    if (typeBusy) return;
    typeBusy = true;
    const keys = new Set();
    try {
      let cursor = times[times.length - 1];
      for (let i = 0; i < 4; i++) {
        const page = await fetchRows(server, { q: { min_period: times[0], max_period: cursor, limit: '1000', ...(player ? { player } : {}) }, types });
        page.forEach(r => keys.add(rowKey(r.time, r.action)));
        if (page.length < 1000) break;
        cursor = page[page.length - 1].time;
        await new Promise(r => setTimeout(r, Math.max(5000, cdSec() * 1000)));
      }
    } catch (e) { notify('Мусор', 'Сайт не отдал исключения, попробуйте позже'); }
    typeCache = { id, keys };
    typeBusy = false;
    mark();
  }
  function ensureGarbageButton() {
    if (!working()) return;
    const wrap = document.querySelector('.cl-quick-privacy[data-cl-privacy="1"]');
    if (!wrap) return;
    let button = document.querySelector('[data-cl-garbage-button="1"]');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.dataset.clGarbageButton = '1';
      button.textContent = 'Мусор';
      button.addEventListener('click', openGarbagePanel);
    }
    let bans = document.querySelector('[data-cl-bans-button="1"]');
    if (!bans) {
      bans = document.createElement('button');
      bans.type = 'button';
      bans.dataset.clBansButton = '1';
      bans.textContent = 'Баны';
      bans.addEventListener('click', openBanWindow);
      bans.style.cssText = 'appearance:none;height:32px;margin:0;padding:0 12px;border:1px solid rgba(120,120,120,.45);border-radius:8px;background:rgba(127,127,127,.1);color:inherit;font:700 12px/1 system-ui,sans-serif;cursor:pointer;transition:background .25s';
    }
    if (bans.parentElement !== wrap) wrap.appendChild(bans);
    // Кнопка находится в одном flex-ряду с быстрыми переключателями, а не рядом отдельным элементом.
    if (button.parentElement !== wrap) wrap.appendChild(button);
    button.style.cssText = 'appearance:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:32px;min-height:32px;margin:0;padding:0 12px;border:1px solid rgba(120,120,120,.45);border-radius:8px;background:rgba(127,127,127,.1);color:#fff!important;font:700 12px/1 system-ui,sans-serif;cursor:pointer;text-align:center;vertical-align:middle;white-space:nowrap;flex:0 0 auto';
  }

  const FROST = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAxMjAgMTIwJz48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9J2cnIGN4PScwJyBjeT0nMCcgcj0nMSc+PHN0b3Agb2Zmc2V0PScwJyBzdG9wLWNvbG9yPScjZWFmNmZmJyBzdG9wLW9wYWNpdHk9Jy43NScvPjxzdG9wIG9mZnNldD0nMScgc3RvcC1jb2xvcj0nI2VhZjZmZicgc3RvcC1vcGFjaXR5PScwJy8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9JzEyMCcgaGVpZ2h0PScxMjAnIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMCAwTDk1IDhNMzMgM0w1OCAtMjRNNDIgLTdMNDAgLTIxTTQyIC03TDUzIC02TTQ5IC0xNUw0NSAtMzBNNDkgLTE1TDYxIC0xNk0zMyAzTDUwIDM0TTM5IDE0TDUxIDE5TTM5IDE0TDM1IDI0TTQ0IDIzTDU4IDI4TTQ0IDIzTDM5IDM3TTYyIDVMODUgLTEzTTcwIC0xTDcyIC0xMk03MCAtMUw3OSAtMU03NyAtN0w4MCAtMTdNNzcgLTdMODkgLTRNNjIgNUw4NSAzOU03MCAxN0w4NyAxOU03MCAxN0w2NyAzNU03NyAyN0w4OSAzMU03NyAyN0w3NiA0MU0wIDBMNjMgMzBNMjIgMTFMNDcgNk0zMSA5TDM2IDJNMzEgOUwzOCAxNU0zOCA4TDQ0IC0xTTM4IDhMNDcgMTVNMjIgMTFMMzAgNDBNMjUgMjFMMzYgMzBNMjUgMjFMMTkgMjlNMjcgMzBMMzggMzhNMjcgMzBMMTkgMzlNNDEgMjBMNjMgMTRNNDkgMThMNTQgMTBNNDkgMThMNTUgMjFNNTYgMTZMNjIgOE01NiAxNkw2NSAxOU00MSAyMEw0OSA0MU00NCAyN0w1MyAzME00NCAyN0w0MCAzM000NiAzNEw1MiAzN000NiAzNEw0MiA0ME0wIDBMNzAgNzJNMjQgMjVMNjkgMzJNNDAgMjdMNTYgMTVNNDAgMjdMNDkgMzhNNTMgMzBMNjQgMjJNNTMgMzBMNjQgNDFNMjQgMjVMMjIgNTdNMjQgMzZMMzUgNDVNMjQgMzZMMTMgNDZNMjMgNDZMMjkgNTZNMjMgNDZMMTQgNTRNNDUgNDdMODQgNDlNNTkgNDdMNzAgMzdNNTkgNDdMNjYgNjBNNzEgNDhMODIgMzdNNzEgNDhMODAgNTdNNDUgNDdMMzcgODRNNDIgNjBMNDggNjlNNDIgNjBMMzAgNjhNNDAgNzFMNTAgODFNNDAgNzFMMzAgNzZNMCAwTDI3IDU5TTkgMjFMMzEgMzBNMTcgMjRMMjUgMjFNMTcgMjRMMjAgMzRNMjQgMjdMMzAgMjNNMjQgMjdMMjcgMzdNOSAyMUwzIDQ0TTcgMjlMMTEgMzZNNyAyOUwtMCAzM001IDM2TDEwIDQ0TTUgMzZMLTIgNDBNMTcgMzlMMzUgNDdNMjMgNDJMMzEgMzlNMjMgNDJMMjYgNDhNMjkgNDRMMzUgNDNNMjkgNDRMMzIgNTFNMTcgMzlMOCA1N00xNCA0NUwxNyA1Mk0xNCA0NUw3IDQ2TTExIDUxTDEzIDU3TTExIDUxTDQgNTRNMCAwTDYgOTBNMiAzMUwyNCA1Nk0xMCA0MEwyMCA0ME0xMCA0MEw5IDUxTTE2IDQ4TDMwIDUwTTE2IDQ4TDE3IDU5TTIgMzFMLTI1IDU1TS03IDQwTC05IDUyTS03IDQwTC0xOSA0ME0tMTUgNDdMLTE3IDU5TS0xNSA0N0wtMjggNDZNNCA1OEwzMCA3OE0xMyA2NUwyNCA2Nk0xMyA2NUwxNyA3OU0yMSA3MUwzNSA3Mk0yMSA3MUwyMyA4Nk00IDU4TC0xOSA3N00tNCA2NUwtNyA3N00tNCA2NUwtMTUgNjNNLTExIDcwTC0xMSA4MU0tMTEgNzBMLTIwIDcwJyBzdHJva2U9JyNiZmUzZmYnIHN0cm9rZS13aWR0aD0nLjgnIGZpbGw9J25vbmUnIG9wYWNpdHk9Jy44NScvPjwvc3ZnPg==';
  function addFrost(...hosts) {
    hosts.forEach((host, i) => {
      if (!host || host.querySelector(':scope > .cl-frost')) return;
      const box = document.createElement('div');
      box.className = 'cl-frost';
      const size = i ? 70 : 90;
      box.style.cssText = i ? 'position:absolute;inset:0;pointer-events:none;z-index:25;overflow:hidden;border-radius:19px' : 'position:fixed;inset:0;pointer-events:none';
      box.innerHTML = ['left:0;top:0', 'right:0;top:0;transform:scaleX(-1)', 'left:0;bottom:0;transform:scaleY(-1)', 'right:0;bottom:0;transform:scale(-1)']
        .map(pos => `<i style="position:absolute;width:${size}px;height:${size}px;background:url(${FROST}) 0 0/100% 100%;opacity:.55;${pos}"></i>`).join('');
      host.appendChild(box);
    });
  }
  function applyAuthVisibility() {
    const logged = isLogged();
    const authOpen = !!q('#cl-auth-modal')?.classList.contains('open');
    ['#cl-btn', '#cl-bubble', '#cl-toast-stack'].forEach(sel => { const el = q(sel); if (el) el.style.visibility = logged ? '' : 'hidden'; });
    const decor = document.getElementById('cl-ny-decor');
    if (decor) decor.style.display = logged ? '' : 'none';
    addFrost(decor, q('#cl-panel'));
    if (working()) return;
    document.querySelectorAll('.cl-quick-privacy,.cl-marks,.cl-km').forEach(el => el.remove());
    document.querySelectorAll('.cl-ipv,.cl-adm-site,.cl-ipwrap').forEach(el => el.replaceWith(...el.childNodes));
    document.querySelectorAll('[data-cl-ipdone],[data-cl-garbage-hidden],[data-cl-type-hidden]').forEach(el => {
      el.removeAttribute('data-cl-ipdone'); el.removeAttribute('data-cl-garbage-hidden'); el.removeAttribute('data-cl-type-hidden'); el.style.whiteSpace = ''; delete el.__clKm;
    });
    document.querySelectorAll('table tbody tr').forEach(row => { delete row.__clD; delete row.__clG; });
    qa('.cl-float,#cl-garbage-window').forEach(el => el.classList.remove('open'));
    q('#cl-profmenu')?.remove();
  }
  function syncSite(force) {
    applyAuthVisibility();
    syncBody();
    ensureQuickPrivacyControls();
    ensureGarbageButton();
    applyGarbageFilter();
    applyTypeExclusions();
    const idx = working() ? colIdx() : null;
    curIdx = idx;
    const key = idx ? `${idx.ip}|${idx.money}|${idx.date}` : '';
    if (force || key !== lastIdx) {
      lastIdx = key;
      siteStyle.textContent = working() ? buildSiteCss(idx) : '';
    }
    decorateRows(idx);
  }

  const bgHost = document.createElement('div');
  bgHost.id = 'cl-bg-host';
  bgHost.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;display:none';
  document.body.appendChild(bgHost);
  const bgRoot = bgHost.attachShadow({ mode: 'open' });
  bgRoot.innerHTML = '<div id="layer" style="position:fixed;inset:-20px;background-size:cover;background-position:center;background-repeat:no-repeat;will-change:filter"></div>';

  function applyBg() {
    const m = bgMode();
    const layer = bgRoot.getElementById('layer');
    layer.style.backgroundImage = m === 'img' ? `url("${cfg('bgUrl')}")` : 'none';
    layer.style.backgroundColor = m === 'black' ? '#000000' : 'transparent';
    layer.style.filter = m === 'img' && cfg('blur') ? `blur(${cfg('blur')}px)` : 'none';
    bgHost.style.display = m ? 'block' : 'none';
    syncSite(true);
  }
  document.addEventListener('click', e => {
    if (!working() || !cfg('ipHide') || !curIdx || !curIdx.ip || e.target.closest?.('.cl-km')) return;
    const td = e.target.closest && e.target.closest('td,th');
    if (!td || !td.parentElement) return;
    if ([...td.parentElement.children].indexOf(td) === curIdx.ip - 1) {
      e.preventDefault(); e.stopPropagation();
    }
  }, true);

  /* =========================================================
     ОКНО СКРИПТА: состояние
     ========================================================= */
  const uiHost = document.createElement('div');
  uiHost.id = 'cl-ui-host';
  uiHost.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483646';
  document.body.appendChild(uiHost);
  const ui = uiHost.attachShadow({ mode: 'open' });
  const q = s => ui.querySelector(s);
  const qa = (s, r = ui) => [...r.querySelectorAll(s)];

  let panel, btn, bubble, sayTimer = null, pending = null, sleeping = false, doneBadge = false;
  let busy = false, curKind = 'probiv', pMode = 'nick', typeOpts = [];
  let shownJob = null, selSet = new Set(), fileLoading = false, tabToken = 0;
  let flameUid = 0, syncTimer = null;
  const isBusy = () => busy;

  const paintRanges = () => qa('.cl-range').forEach(el =>
    el.style.setProperty('--p', ((el.value - el.min) / ((el.max - el.min) || 1) * 100) + '%'));
  ['input', 'click', 'pointerover'].forEach(type => ui.addEventListener(type, paintRanges));
  const prop = (id, label, min, max, step, val, unit = '') =>
    `<div class="cl-prop"><div class="cl-prophead"><span>${label}</span><em id="${id}v">${val}${unit}</em></div>` +
    `<input class="cl-range" type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  const setRange = (id, unit, v) => {
    const el = q('#' + id);
    if (!el) return;
    el.value = v;
    q('#' + id + 'v').textContent = v + unit;
  };
  const bindRange = (id, unit, fn) => {
    const el = q('#' + id);
    el.addEventListener('input', () => {
      q('#' + id + 'v').textContent = el.value + unit;
      fn(+el.value);
    });
  };

  /* =========================================================
     ОБНОВЛЕНИЯ: состояние «не работает» через 24 часа
     ========================================================= */
  function updState() {
    const remote = cfg('updRemote');
    const outdated = !!remote && cmpVer(remote, VERSION_NUM) > 0;
    if (!outdated) return { remote, outdated: false, dead: false, red: false };
    const rec = cfg('outdated');
    const since = rec && rec.ver === remote ? rec.since : Date.now();
    const age = Date.now() - since;
    return { remote, outdated: true, dead: age >= UPD_BLOCK_MS, red: age >= UPD_BLOCK_MS, since };
  }
  // Скрипт работает только для вошедшего пользователя и только при актуальной версии
  function working() { return isLogged() && !updState().dead; }

  /* =========================================================
     ТЕМА
     ========================================================= */
  function getTheme() {
    const raw = cfg('theme') || {};
    const out = {};
    for (const k of Object.keys(DEF_THEME)) {
      let v = raw[k];
      if (typeof v === 'string') v = { g: false, c1: v, c2: v };
      out[k] = { ...DEF_THEME[k], ...(v || {}) };
    }
    return out;
  }
  const fillOf = t => (t.g ? loopGrad2(t.c1, t.c2) : t.c1);
  function applyTheme() {
    const t = getTheme();
    const panelLight = hexLum(t.panel.c1) > 0.6;
    const accLight = hexLum(t.accent.c1) > 0.7;
    const set = (k, v) => uiHost.style.setProperty(k, v);
    set('--cl-accent', t.accent.c1);
    set('--cl-accent-fill', fillOf(t.accent));
    set('--cl-title-fill', t.accent.g ? loopGrad2(t.accent.c1, t.accent.c2) : `linear-gradient(${t.accent.c1},${t.accent.c1})`);
    set('--cl-panel', t.panel.c1);
    set('--cl-panel-fill', fillOf(t.panel));
    set('--cl-hover', t.hover.c1);
    set('--cl-hover-soft', hexRgba(t.hover.c1, 0.13));
    set('--cl-text', panelLight ? '#14121c' : '#ffffff');
    set('--cl-muted', panelLight ? '#5b5670' : '#c4bfd6');
    set('--cl-head', panelLight ? '#0b0a12' : '#ffffff');
    set('--cl-field-bg', panelLight ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.07)');
    set('--cl-field-text', panelLight ? '#14121c' : '#ffffff');
    set('--cl-on-accent', accLight ? '#000000' : '#ffffff');
    set('--cl-star', panelLight ? '#000000' : '#ffffff');
    set('--cl-fxc', panelLight ? '#000000' : '#ffffff');
    if (panel) panel.classList.toggle('cl-ag', !!(t.accent.g || t.hover.g));
    applyMenuBg();
    if (q('#cl-profbtn')) renderProfile();
  }
  // Свой фон меню: цвет и фон менюшки блокируются, надписи белые
  function applyMenuBg() {
    if (!panel) return;
    const u = cfg('menuBg');
    panel.style.backgroundImage = u ? `linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)),url("${u}")` : '';
    panel.style.backgroundSize = u ? 'cover' : '';
    panel.style.backgroundPosition = u ? 'center' : '';
    panel.classList.toggle('cl-pg', !u && !!getTheme().panel.g);
    if (u) {
      uiHost.style.setProperty('--cl-text', '#ffffff');
      uiHost.style.setProperty('--cl-head', '#ffffff');
      uiHost.style.setProperty('--cl-muted', '#e5e7eb');
    }
    qa('.th-sec[data-key="accent"],.th-sec[data-key="panel"]').forEach(s => s.classList.toggle('th-locked', !!u));
  }
  function saveTheme(patch) {
    setCfg('theme', { ...getTheme(), ...patch });
    applyTheme();
  }
  const toTh = v => (typeof v === 'string' ? { g: false, c1: v, c2: v } : { ...v });
  function renderThemeSecs() {
    const t = getTheme();
    qa('.th-sec[data-key]').forEach(sec => {
      const key = sec.dataset.key, v = t[key];
      const grad = sec.querySelector('.th-grad');
      if (grad) grad.checked = !!v.g;
      let html;
      if (v.g) {
        html = '<div class="th-row"><span class="th-lab">Цвета</span><div class="th-sw">' + [1, 2].map(slot => {
          const cur = slot === 1 ? v.c1 : v.c2;
          return `<label class="th-c" style="background:${cur}"><input type="color" class="th-picker" data-key="${key}" data-slot="${slot}" value="${cur}"></label>`;
        }).join('') + '</div></div>';
      } else {
        const cur = (v.c1 || '').toLowerCase();
        html = `<div class="th-row"><span class="th-lab">Цвет</span><div class="th-sw">${PALETTE.map(([n, c]) =>
          `<button class="th-c${cur === c ? ' on' : ''}" style="background:${c}" title="${n}" data-key="${key}" data-slot="1" data-c="${c}"></button>`).join('')}
          <label class="th-c th-custom" title="Свой цвет"><input type="color" class="th-picker" data-key="${key}" data-slot="1" value="${cur}"></label></div></div>`;
      }
      const rows = sec.querySelector('.th-rows');
      if (rows) rows.innerHTML = html;
    });
  }
  function setThemePart(key, slot, color) {
    const part = slot === '2' ? 'c2' : 'c1';
    saveTheme({ [key]: { ...getTheme()[key], [part]: color } });
  }

  /* =========================================================
     АНИМАЦИИ, ГЛАВНАЯ, ПЕРСОНАЖ, ФРАЗЫ
     ========================================================= */
  function renderHomeStars() {
    const box = q('#cl-stars');
    if (box) box.replaceChildren();
  }
  function spawnComet() {
    const box = q('#cl-stars');
    if (!box || !panel || !panel.classList.contains('open')) return;
    const c = document.createElement('span');
    c.className = 'cl-comet';
    c.style.left = (10 + Math.random() * 80).toFixed(1) + '%';
    box.appendChild(c);
    setTimeout(() => c.remove(), 2600);
  }
  const DOT = { ok: 'ok', warn: 'warn', red: 'off' };
  const btnSize = () => ({ w: btn.offsetWidth || 70, h: btn.offsetHeight || 70 });
  const DEFAULT_LAUNCHER_PNG = 'data:image/png;base64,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';
  function renderLauncherAvatar() {
    const root = q('#cl-launch-avatar');
    if (!root) return;
    const acc = getAcc();
    const size = Math.round(62 * clamp(+cfg('btnScale') || 1, 0.4, 2.5));
    root.style.width = size + 'px';
    root.style.height = size + 'px';
    root.classList.toggle('stock', !(acc && acc.avatar));
    if (acc && acc.avatar) {
      root.innerHTML = ringAv(acc, size);
      root.title = `Аватар профиля: ${acc.nick}`;
    } else {
      root.innerHTML = avatarHtml(acc, size);
      root.title = `Стоковый аватар: ${acc && acc.nick ? acc.nick : '?'}`;
    }
  }
  function applyChar() {
    renderLauncherAvatar();
    if (btn) {
      const size = Math.round(70 * clamp(+cfg('btnScale') || 1, 0.4, 2.5));
      btn.style.width = size + 'px';
      btn.style.height = size + 'px';
    }
  }
  function placeBubble() {
    const r = btn.getBoundingClientRect();
    const bw = bubble.offsetWidth || 200, bh = bubble.offsetHeight || 40, gap = 10;
    const cx = v => clamp(v, 8, innerWidth - bw - 8);
    const cy = v => clamp(v, 8, innerHeight - bh - 8);
    let x, y;
    if (r.top >= bh + gap + 8) { y = r.top - bh - gap; x = cx(r.left + r.width / 2 - bw / 2); }
    else if (innerHeight - r.bottom >= bh + gap + 8) { y = r.bottom + gap; x = cx(r.left + r.width / 2 - bw / 2); }
    else if (r.left >= bw + gap + 8) { x = r.left - bw - gap; y = cy(r.top + r.height / 2 - bh / 2); }
    else { x = Math.min(r.right + gap, innerWidth - bw - 8); y = cy(r.top + r.height / 2 - bh / 2); }
    bubble.style.left = x + 'px';
    bubble.style.top = y + 'px';
  }
  function say() { if (bubble) bubble.classList.remove('show'); }
  function sayOrDefer() {}
  function setBadge(kind) {
    btn.classList.toggle('b-yellow', kind === 'yellow');
    btn.classList.toggle('b-red', kind === 'red');
  }
  function refreshBadge() {
    const s = updState();
    if (sleeping) return setBadge('red');
    if (s.outdated) return setBadge('red');
    if (doneBadge) return setBadge('yellow');
    setBadge('');
  }
  function goSleep() {
    if (sleeping || !working()) return;
    sleeping = true;
    btn.classList.add('sleep');
    refreshBadge();
    say('Спит......', 'red', 0);
  }
  function wakeUp() {
    if (!sleeping) return;
    sleeping = false;
    btn.classList.remove('sleep');
    refreshBadge();
    bubble.classList.remove('show');
  }
  // Автоматические реплики и цитаты отключены в релизной версии.
  function applyNotifySettings() {
    const settings = { ...DEF.notify, ...(cfg('notify') || {}) };
    const stack = q('#cl-toast-stack');
    if (stack) { const side = String(settings.side || 'left'); stack.dataset.side = side.startsWith('right') ? 'right' : 'left'; stack.dataset.v = side.endsWith('bottom') ? 'bottom' : 'top'; stack.dataset.style = settings.style || 'slide'; }
    if (q('#cl-notify-enabled')) q('#cl-notify-enabled').checked = settings.enabled !== false;
    if (q('#cl-notify-side')) q('#cl-notify-side').value = settings.side || 'left';
    if (q('#cl-notify-style')) q('#cl-notify-style').value = settings.style || 'slide';
    if (q('#cl-notify-duration')) setRange('cl-notify-duration', ' сек', clamp(+settings.duration || 5, 4, 10));
  }
  function notify(title, message = '') {
    const settings = { ...DEF.notify, ...(cfg('notify') || {}) };
    if (settings.enabled === false || !q('#cl-toast-stack')) return;
    applyNotifySettings();
    const el = document.createElement('div');
    el.className = 'cl-toast';
    el.innerHTML = `<b>${esc(title)}</b><span>${esc(message)}</span>`;
    q('#cl-toast-stack').appendChild(el);
    void el.offsetWidth;
    setTimeout(() => el.classList.add('show'), 30);
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 350); }, clamp(+settings.duration || 5, 4, 10) * 1000);
  }
  function showReleaseCelebration() {
    if (GM_getValue('cl_release_celebrated_v6', false)) return;
    const card = q('#cl-release-card');
    if (card) {
      const colors = ['#ffffff', '#b91c1c', '#15803d', '#facc15', '#60a5fa'];
      card.querySelectorAll('.cl-confetti').forEach(node => node.remove());
      for (let i = 0; i < 42; i++) {
        const piece = document.createElement('i');
        piece.className = 'cl-confetti';
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.background = colors[i % colors.length];
        piece.style.animationDelay = `${Math.random() * 1.5}s`;
        piece.style.animationDuration = `${2 + Math.random() * 1.5}s`;
        card.appendChild(piece);
      }
    }
    setTimeout(() => { const release = q('#cl-release'); if (release) { GM_setValue('cl_release_celebrated_v6', true); release.classList.add('open'); } }, 900);
  }
  function installSeasonalDecor() {
    const now = new Date();
    if (!(now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 10))) return;
    if (document.getElementById('cl-ny-decor')) return;
    if (!document.getElementById('cl-ny-style')) {
      const style = document.createElement('style'); style.id = 'cl-ny-style';
      style.textContent = `
        #cl-ny-decor{position:fixed;inset:0;z-index:2147483645;pointer-events:none;overflow:visible;isolation:isolate}
        #cl-ny-decor .cl-ny-snow{position:fixed;top:-28px;display:block;color:#fff;text-shadow:0 0 7px rgba(255,255,255,.95);opacity:.88;line-height:1;
          animation:clSnowFall linear infinite;will-change:transform;user-select:none}
        #cl-ny-decor .cl-ny-garland{position:fixed;top:0;left:0;width:52px;height:100vh;overflow:visible}
        #cl-ny-decor .cl-ny-garland.cl-ny-right{left:auto;right:0;transform:scaleX(-1)}
        #cl-ny-decor .cl-ny-wire{fill:none;stroke:#17241d;stroke-width:2.2;stroke-linecap:round;opacity:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.8))}
        #cl-ny-decor .cl-ny-socket{fill:#26372d;stroke:#aab8ad;stroke-width:.9}
        #cl-ny-decor .cl-ny-halo{animation:clGarlandGlow 2.4s ease-in-out infinite}
        #cl-ny-decor .cl-ny-bulb{opacity:1;stroke:rgba(255,255,255,.9);stroke-width:.9}
        #cl-ny-decor .cl-ny-highlight{fill:#fff;opacity:1}
        #cl-ny-decor .cl-ny-light{transform-box:fill-box;transform-origin:center;animation:clGarlandGlow 1.8s ease-in-out infinite}
        @keyframes clSnowFall{0%{transform:translate3d(0,-5vh,0) rotate(0)}100%{transform:translate3d(24px,110vh,0) rotate(260deg)}}
        @keyframes clGarlandGlow{0%,100%{opacity:.88;filter:brightness(1.35)}50%{opacity:1;filter:brightness(2.6)}}
        @media(max-width:700px){#cl-ny-decor .cl-ny-garland{width:38px}#cl-ny-decor .cl-ny-snow{opacity:.65}}
        @media(prefers-reduced-motion:reduce){#cl-ny-decor .cl-ny-snow,#cl-ny-decor .cl-ny-halo{animation:none!important}}
      `;
      document.head.appendChild(style);
    }
    const decor = document.createElement('div');
    decor.id = 'cl-ny-decor';
    let snow = '';
    const flakes = ['❄', '✻', '❅', '·'];
    for (let i = 0; i < 54; i++) {
      const size = 8 + Math.random() * 12;
      snow += `<span class="cl-ny-snow" style="left:${Math.random() * 100}%;animation-duration:${8 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s;font-size:${size}px">${flakes[i % flakes.length]}</span>`;
    }
    const makeGarland = side => {
      const colors = ['#ff4d5a', '#ffc53d', '#3ddc84', '#4db8ff', '#ff7ad9'];
      const step = 92, height = Math.max(innerHeight, 560), count = Math.ceil(height / step) + 1;
      let wire = 'M5 -10', bulbs = '';
      for (let i = 0; i < count; i++) {
        const y0 = -10 + i * step;
        wire += ` Q30 ${y0 + step / 2} 5 ${y0 + step}`;
        [.3, .7].forEach((t, k) => {
          const x = 5 + 2 * (1 - t) * t * 25, y = y0 + step * t, n = i * 2 + k + (side === 'right' ? 2 : 0);
          const c = colors[n % colors.length];
          bulbs += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${k ? -48 : -72})">
            <circle class="cl-ny-halo" cy="13" r="15" fill="url(#clh${side}${n % colors.length})" style="animation-delay:${(n * .37) % 2.4}s"/>
            <rect x="-3" y="0" width="6" height="6" rx="1.5" fill="#c9a24a"/>
            <path d="M0 5C6 8 6.5 15 0 23C-6.5 15 -6 8 0 5Z" fill="${c}"/>
            <path d="M-2.4 10C-3.4 13 -2.6 16 -1.2 18" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".8"/></g>`;
        });
      }
      const defs = colors.map((c, i) => `<radialGradient id="clh${side}${i}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('');
      return `<svg class="cl-ny-garland ${side === 'right' ? 'cl-ny-right' : 'cl-ny-left'}" viewBox="0 0 52 ${height}" preserveAspectRatio="xMinYMin slice" aria-hidden="true"><defs>${defs}</defs><path d="${wire}" fill="none" stroke="#2f5c3f" stroke-width="2.4"/>${bulbs}</svg>`;
    };
    decor.innerHTML = `${snow}${makeGarland('left')}${makeGarland('right')}`;
    document.documentElement.appendChild(decor);
    const today = dayKey(now);
    if (isLogged() && GM_getValue('cl_ny_last_notice', '') !== today) {
      GM_setValue('cl_ny_last_notice', today);
      const next = new Date(now.getFullYear() + 1, 0, 1);
      const daysLeft = Math.max(0, Math.ceil((next.getTime() - now.getTime()) / 86400000));
      setTimeout(() => notify('До Нового года', `Осталось ${daysLeft} ${plural(daysLeft, ['день', 'дня', 'дней'])}.`), 1800);
    }
  }
  function updateWorkTimer() {
    const timer = q('#cl-work-timer');
    if (!timer) return;
    const acc = getAcc();
    if (!acc) { timer.style.display = 'none'; return; }
    const timerKey = 'cl_work_session_started';
    let started = 0;
    try {
      started = +(sessionStorage.getItem(timerKey) || 0);
      if (!started) {
        started = Date.now();
        sessionStorage.setItem(timerKey, String(started));
      }
    } catch (_) {
      // Если хранилище недоступно, отсчёт всё равно работает в памяти текущей страницы.
      started = updateWorkTimer.started || Date.now();
      updateWorkTimer.started = started;
    }
    const elapsed = Math.max(0, Date.now() - started);
    const total = Math.floor(elapsed / 1000);
    const hh = String(Math.floor(total / 3600)).padStart(2, '0');
    const mm = String(Math.floor(total % 3600 / 60)).padStart(2, '0');
    const ss = String(total % 60).padStart(2, '0');
    timer.textContent = `В логах: ${hh}:${mm}:${ss}`;
    timer.style.display = 'block';
  }

  function renderStatus() {
    const s = updState();
    let kind = 'ok', text = 'Скрипт успешно активирован и готов к работе';
    if (!isLogged()) { kind = 'warn'; text = 'Войди в аккаунт, чтобы начать работу'; }
    else if (s.outdated) { kind = 'warn'; text = 'Вышло новое обновление. Обнови скрипт, иначе через сутки он перестанет работать'; }
    q('#cl-status-dot').className = 'cl-dot ' + DOT[kind];
    q('#cl-status-text').textContent = text;
  }

  /* =========================================================
     АККАУНТЫ, РОЛИ, ОГОНЁК
     ========================================================= */
  function getAcc() {
    const k = cfg('session');
    const accs = cfg('accounts');
    return k && accs[k] ? { key: k, ...accs[k] } : null;
  }
  const isLogged = () => !!getAcc();
  const posOf = acc => (acc.isDeveloper ? (acc.position || 'Разработчик') : (acc.position || 'Администратор'));
  const curRole = () => { const a = getAcc(); return a ? posOf(a) : 'Пользователь'; };
  const canFilter = f => filtersFor(curRole()).includes(f);
  const saveAcc = (key, patch) => {
    const accs = cfg('accounts');
    accs[key] = { ...accs[key], ...patch };
    setCfg('accounts', accs);
  };
  const touchSeen = () => { const a = getAcc(); if (a) saveAcc(a.key, { seen: Date.now() }); };
  const newSalt = () =>
    [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function hashPass(pass, salt) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pass));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  async function migrateAccounts() {
    const accs = cfg('accounts');
    let changed = false;
    if (cfg('posVer') !== POS_VER) {
      setCfg('posVer', POS_VER);
      changed = true;
    }
    if (cfg('ownerInit') !== 2) {
      const old = accs[OWNER_NICK] || accs['without_custom'] || {};
      const salt = newSalt();
      accs[OWNER_NICK] = {
        ...old, nick: old.nick && old.isDeveloper ? old.nick : 'Custom', salt,
        hash: await hashPass(OWNER_PASS, salt),
        server: old.server || detectSiteServer() || '602', position: old.isDeveloper ? (old.position || 'Разработчик') : 'Разработчик',
        isDeveloper: true, vk: old.vk || '', tg: old.tg || '',
      };
      delete accs['without_custom'];
      if (cfg('session') === 'without_custom') persistAuthSession(OWNER_NICK, cfg('autoLogin'));
      setCfg('ownerInit', 2);
      changed = true;
    }
    if (cfg('roleFix') !== 1) {
      if (accs['young_nakamura']) {
        accs['young_nakamura'] = { ...accs['young_nakamura'], position: 'Куратор' };
        changed = true;
      }
      setCfg('roleFix', 1);
    }
    if (changed) setCfg('accounts', accs);
    if (cfg('cdVer') !== 2) { setCfg('cd', CD_DEF); setCfg('perReq', 1000); setCfg('cdVer', 2); }
  }
  function tierOf(days) {
    let t = TIERS[0];
    for (const x of TIERS) if (days >= x.d) t = x;
    return t;
  }
  function touchStreak() {
    const today = dayKey(new Date());
    const st = cfg('streak') || {};
    if (st.last === today) return;
    let days = st.days || 0;
    if (!st.last) days = 1;
    else {
      const gap = dayDiff(st.last, today);
      days = (gap <= STREAK_RESET_DAYS || days >= STREAK_PROTECT) ? days + 1 : 1;
    }
    setCfg('streak', { last: today, days });
  }
  function flameSvg(tier, size) {
    const id = 'f' + (++flameUid);
    const c = tier.c, dim = tier.id === 'dim', grad = tier.id === 'grad';
    const st = arr => arr.map((col, i) => `<stop offset="${(i / (arr.length - 1)).toFixed(2)}" stop-color="${col}"/>`).join('');
    const outer = grad ? ['#fde047', '#f97316', '#ef4444', '#ec4899', '#8b5cf6'] : [mixHex(c, '#ffffff', 0.35), mixHex(c, '#000000', 0.35)];
    const mid = grad ? ['#fef08a', '#fb7185', '#f0abfc', '#67e8f9'] : [mixHex(c, '#ffffff', 0.65), mixHex(c, '#ffffff', 0.15)];
    const stroke = grad ? ' stroke="#000" stroke-width=".7"' : '';
    return `<svg class="flame${grad ? ' fl-grad' : ''}" width="${Math.round(size * 0.75)}" height="${size}" viewBox="0 0 24 32" style="${dim ? 'opacity:.55' : `filter:drop-shadow(0 0 6px ${hexRgba(c, 0.6)})`}">
      <defs>
        <linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1">${st(outer)}</linearGradient>
        <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1">${st(mid)}</linearGradient>
        <radialGradient id="${id}c" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#fff3b0"/></radialGradient>
      </defs>
      <path class="fl-o" fill="url(#${id}o)"${stroke} d="M12 1C13 7 20 10 20 19A8 8 0 0 1 4 19C4 14 7 11.5 8.5 8.5C9.5 10.5 10.5 11 11.2 11C11.5 7.5 11 4 12 1Z"/>
      <path class="fl-m" fill="url(#${id}m)" d="M12 11C12.5 14 16.5 15.5 16.5 20.5A4.5 4.5 0 0 1 7.5 20.5C7.5 17.5 9.5 16 10.5 13.5C11.2 14.5 11.7 14.5 12 11Z"/>
      <path class="fl-c" fill="url(#${id}c)" d="M12 17C12.4 18.5 14 19.5 14 22A2 2 0 0 1 10 22C10 20 11.6 19.2 12 17Z"/>
    </svg>`;
  }

  /* =========================================================
     ПРОФИЛЬ
     ========================================================= */
  const fitOf = acc => ({ z: 1, x: 50, y: 50, ...((acc && acc.avFit) || {}) });
  const bnFitOf = acc => ({ z: 1, x: 50, y: 50, ...((acc && acc.bnFit) || {}) });
  const imgFitStyle = f => `object-fit:cover;object-position:${f.x}% ${f.y}%;transform-origin:${f.x}% ${f.y}%;transform:scale(${f.z})`;
  const bgFitStyle = (url, f) => `background-image:url("${url}");background-size:${f.z > 1 ? f.z * 100 + '%' : 'cover'};background-position:${f.x}% ${f.y}%;background-repeat:no-repeat`;
  function avatarHtml(acc, size) {
    if (acc && acc.avatar) {
      return `<img class="cl-avimg" src="${esc(acc.avatar)}" alt="" style="width:${size}px;height:${size}px;${imgFitStyle(fitOf(acc))}">`;
    }
    return `<img class="cl-avimg cl-launch-default-png" src="${DEFAULT_LAUNCHER_PNG}" alt="" style="width:${size}px;height:${size}px;object-fit:contain">`;
  }
  // Обводка аватара: при фоне меню не красится, остаётся нейтральной
  function ringAv(acc, size) {
    if (cfg('menuBg')) {
      return `<span style="display:inline-flex;padding:3px;border-radius:50%;background:rgba(127,127,127,.5)">${avatarHtml(acc, size)}</span>`;
    }
    return `<span class="cl-ring" style="background-image:${roleGrad(curRole())}"><span class="cl-avclip" style="width:${size}px;height:${size}px">${avatarHtml(acc, size)}</span></span>`;
  }
  function renderProfile() {
    const acc = getAcc();
    const days = (cfg('streak') || {}).days || 0;
    const t = tierOf(days);
    const role = acc ? curRole() : '';
    const plain = !!cfg('menuBg');
    q('#cl-cover').style.cssText = acc && acc.banner ? bgFitStyle(acc.banner, bnFitOf(acc)) : '';
    q('#cl-av').innerHTML = avatarHtml(acc, 124);
    q('#cl-profbtn-av').innerHTML = ringAv(acc, 40);
    renderProfileMediaPreview();
    renderLauncherAvatar();
    const nick = q('#cl-pnick');
    nick.textContent = acc ? acc.nick : 'Гость';
    nick.className = 'cl-nick' + (acc && !plain ? ' role' : '');
    nick.style.backgroundImage = acc && !plain ? roleGrad(role) : '';
    q('#cl-badges').innerHTML = acc
      ? `<span class="cl-badge" style="${plain ? 'background:rgba(127,127,127,.6)' : `background-image:${roleGrad(role)}`}">${esc(role)}</span>` : '';
    let conn = '';
    if (acc) {
      conn += `<div class="cl-cline"><span>Сервер:</span><b>[${esc(acc.server)}] ${esc(serverName(acc.server))}</b></div>`;
      if (acc.vk) conn += `<div class="cl-cline"><span>VK:</span><b>${linkHtml(acc.vk)}</b></div>`;
      if (acc.tg) conn += `<div class="cl-cline"><span>TG:</span><b><a href="https://t.me/${esc(String(acc.tg).replace(/^@/, ''))}" target="_blank" rel="noopener noreferrer">${esc(acc.tg)}</a></b></div>`;
    }
    q('#cl-conn').innerHTML = `<div class="cl-sec">Связь:</div>${conn}`;
    q('#cl-flame').innerHTML = flameSvg(t, 44);
    q('#cl-streakdays').textContent = `${days} ${plural(days, ['день', 'дня', 'дней'])}`;
    q('#cl-flametip').innerHTML = TIERS.filter(x => x.d > 0).map(x =>
      `<div class="cl-tline">${flameSvg(x, 22)}<em>${x.d} ${plural(x.d, ['день', 'дня', 'дней'])}</em><span>${x.name}</span></div>`).join('') +
      `<div class="cl-tnote"><p>Если не зайдете в течение ${STREAK_RESET_DAYS} дней - огонёк будет сброшен.</p><p>При достижении ${STREAK_PROTECT} дней - огонёк не сбросится.</p></div>`;
  }
  function renderProfileMediaPreview() {
    const acc = getAcc() || {};
    const z = { av: fitOf(acc).z, bn: bnFitOf(acc).z };
    qa('[data-zoom]').forEach(el => { el.value = z[el.dataset.zoom]; el.style.setProperty('--p', ((el.value - 1) / 2 * 100) + '%'); });
    qa('.cl-size button').forEach(b => b.classList.toggle('act', +b.dataset.size === +cfg('btnScale')));
    const av = q('#cl-profile-av-preview');
    const bn = q('#cl-profile-bn-preview');
    if (av) av.innerHTML = avatarHtml(acc, 104);
    if (bn) {
      bn.style.cssText = acc.banner ? bgFitStyle(acc.banner, bnFitOf(acc)) + ';width:100%;height:135px' : 'width:100%;height:135px;display:grid;place-items:center;color:#fff';
      if (!acc.banner) bn.textContent = 'Выбрать баннер';
      else bn.textContent = '';
    }
  }
  function openProfileMedia(kind = 'avatar') {
    if (!getAcc()) return openAuthModal();
    const modal = q('#cl-profile-media-modal');
    qa('[data-media-tab]').forEach(b => b.classList.toggle('act', b.dataset.mediaTab === kind));
    qa('[data-media-section]').forEach(sec => sec.classList.toggle('act', sec.dataset.mediaSection === kind));
    renderProfileMediaPreview();
    modal.classList.add('open');
  }
  function closeProfileMedia() { q('#cl-profile-media-modal').classList.remove('open'); }
  function openAuthModal() {
    const modal = q('#cl-auth-modal');
    if (!modal) return;
    const srv = detectSiteServer();
    if (!srv && !document.querySelector('select[name="type[]"], form.filter')) return;
    q('#cl-a-server').style.display = srv ? 'none' : '';
    q('label[for="cl-a-server"]').style.display = srv ? 'none' : '';
    if (srv) q('#cl-a-server').value = srv;
    setTimeout(applyAuthVisibility);
    const saved = (cfg('accounts') || {})[GM_getValue('cl_remember', '')];
    if (saved) {
      q('#cl-a-nick').value = saved.nick;
      q('#cl-a-pos').value = SELF_POSITIONS.includes(saved.position) ? saved.position : 'Администратор';
      q('#cl-a-pass').value = '\u2022'.repeat(8);
      q('#cl-a-autologin').checked = true;
    }
    q('#cl-a-autologin').checked = !!cfg('autoLogin') || !!(cfg('accounts') || {})[GM_getValue('cl_remember', '')];
    modal.classList.add('open');
    setTimeout(() => q('#cl-a-nick')?.focus(), 40);
  }
  function closeAuthModal() { q('#cl-auth-modal')?.classList.remove('open'); applyAuthVisibility(); }
  function renderAccountForm() {
    const acc = getAcc() || {};
    q('#cl-av-zone').innerHTML = avatarHtml(acc, 112);
    q('#cl-bn-prev').style.cssText = acc.banner ? bgFitStyle(acc.banner, bnFitOf(acc)) : '';
    const af = fitOf(acc), bf = bnFitOf(acc);
    q('#fz-av').value = af.z; q('#fx-av').value = af.x; q('#fy-av').value = af.y;
    q('#fz-bn').value = bf.z; q('#fx-bn').value = bf.x; q('#fy-bn').value = bf.y;
    q('#cl-vk').value = acc.vk || '';
    q('#cl-tg').value = acc.tg || '';
    q('#cl-warnoff').checked = !!cfg('warnOff');
    q('#cl-auto-login-settings').checked = !!cfg('autoLogin');
    if (acc.server) q('#cl-acc-server').value = acc.server;
    const posSel = q('#cl-acc-pos'), own = !!acc.isDeveloper;
    const cur = posOf(acc);
    const opts = own ? [...SELF_POSITIONS, 'Разработчик'] : SELF_POSITIONS;
    posSel.innerHTML = opts.map(p => `<option value="${p}">${p}</option>`).join('');
    posSel.disabled = false;
    q('#cl-acc-posgo').disabled = false;
    posSel.value = opts.includes(cur) ? cur : 'Администратор';
    q('#cl-delacc').style.display = own ? 'none' : '';
  }

  /* =========================================================
     НАСТРОЙКИ
     ========================================================= */
  function renderBgPreview() {
    qa('.cl-banner-r').forEach(r => { r.checked = r.value === (cfg('banner') || ''); });
    setRange('cl-blur', ' px', cfg('blur'));
    q('#cl-custom-box').style.display = cfg('banner') === 'custom' ? '' : 'none';
    renderBgBtns();
  }
  function renderBgBtns() {
    const row = q('#cl-bgbtns');
    if (!row) return;
    row.style.display = (cfg('bgUrl') || cfg('bgPrev')) ? '' : 'none';
    q('#cl-bg-restore').disabled = !cfg('bgPrev');
  }
  function renderMenuBgBtns() {
    const row = q('#cl-mbbtns');
    if (!row) return;
    row.style.display = (cfg('menuBg') || cfg('menuBgPrev')) ? '' : 'none';
    q('#cl-mb-restore').disabled = !cfg('menuBgPrev');
  }
  function syncSettingsUI() {
    renderBgPreview();
    renderMenuBgBtns();
    qa('input[name="cl-per"]').forEach(r => { r.checked = +r.value === perReq(); });
    qa('input[name="cl-lim"]').forEach(r => { r.checked = +r.value === +cfg('limit'); });
    q('#cl-cd-in').value = cdSec();
    q('#cl-ipb').checked = !!cfg('ipHide');
    q('#cl-moneyb').checked = !!cfg('moneyHide');
    q('#cl-dateb').checked = !!cfg('dateHide');
    q('#cl-limon').checked = !!cfg('limitOn');
    const all = !!cfg('allowDl');
    q('#cl-allowdl').checked = all;
    q('#cl-savelogs').checked = !!cfg('saveLogs');
    q('#cl-savefile').checked = !!cfg('saveFile');
    q('#cl-savelogs').disabled = all;
    q('#cl-savefile').disabled = all;
    q('#cl-savelogs').closest('.cl-sw').classList.toggle('dis', all);
    q('#cl-savefile').closest('.cl-sw').classList.toggle('dis', all);
    qa('#cl-size button').forEach(b => b.classList.toggle('act', +b.dataset.size === +cfg('btnScale')));
    renderThemeSecs();
  }
  function resetLogsSettings() {
    ['bgUrl', 'bgPrev', 'banner', 'blur', 'ipHide', 'dateHide', 'moneyHide', 'perReq', 'cd', 'saveLogs', 'saveFile', 'allowDl', 'limit', 'limitOn']
      .forEach(k => setCfg(k, DEF[k]));
    applyBg(); syncSettingsUI(); renderLogs();
    q('#cl-bg-msg').textContent = '';
    q('#cl-reset-logs-msg').textContent = 'Настройки логов сброшены';
  }
  function resetScriptSettings() {
    ['theme', 'menuBg', 'menuBgPrev', 'btnScale'].forEach(k => setCfg(k, DEF[k]));
    applyTheme(); applyChar(); syncSettingsUI(); renderProfile();
    q('#cl-reset-script-msg').textContent = 'Настройки скрипта сброшены';
  }
  // Своя картинка сохраняется в «предыдущую», чтобы её можно было восстановить
  function setBgTo(urlK, prevK, src) {
    const cur = cfg(urlK);
    if (cur && cur !== src) setCfg(prevK, cur);
    setCfg(urlK, src);
  }
  function resetBg(urlK, prevK) {
    const cur = cfg(urlK);
    if (cur) setCfg(prevK, cur);
    setCfg(urlK, '');
  }
  function restoreBg(urlK, prevK) {
    const prev = cfg(prevK);
    if (!prev) return false;
    setCfg(prevK, cfg(urlK));
    setCfg(urlK, prev);
    return true;
  }

  /* =========================================================
     ЗАГРУЗКА КАРТИНОК
     ========================================================= */
  function readFile(file, maxMB) {
    return new Promise((res, rej) => {
      if (!file.type.startsWith('image/')) return rej(new Error('это не картинка'));
      if (file.size > maxMB * 1024 * 1024) return rej(new Error(`файл больше ${maxMB} МБ`));
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = () => rej(new Error('не удалось прочитать файл'));
      fr.readAsDataURL(file);
    });
  }
  function checkImageUrl(u) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(u);
      im.onerror = () => rej(new Error('сайт не отдаёт картинку по этой ссылке'));
      im.src = u;
    });
  }
  function bindUploader(o) {
    const say2 = s => { o.status.textContent = s; };
    const finish = async src => {
      try { await o.apply(src); say2('Готово, применено'); }
      catch (e) { say2('Ошибка: ' + e.message); }
    };
    const fromFile = async file => {
      try { say2('Читаю файл…'); await finish(await readFile(file, MAX_UPLOAD_MB)); }
      catch (e) { say2('Ошибка: ' + e.message); }
    };
    const fromUrl = async u => {
      say2('Проверяю ссылку…');
      try { await checkImageUrl(u); await finish(u); }
      catch (e) { say2('Ошибка: ' + e.message); }
    };
    o.zone.addEventListener('click', () => o.input.click());
    o.zone.addEventListener('keydown', e => { if (e.key === 'Enter') o.input.click(); });
    o.input.addEventListener('change', () => {
      if (o.input.files[0]) fromFile(o.input.files[0]);
      o.input.value = '';
    });
    o.zone.addEventListener('dragover', e => e.preventDefault());
    o.zone.addEventListener('drop', e => {
      e.preventDefault();
      const f = [...((e.dataTransfer && e.dataTransfer.files) || [])].find(x => x.type.startsWith('image/'));
      if (f) return fromFile(f);
      const txt = ((e.dataTransfer && e.dataTransfer.getData('text/uri-list')) || '').trim();
      if (txt) fromUrl(txt); else say2('Перетащи картинку или ссылку на неё');
    });
    o.urlBtn.addEventListener('click', () => {
      const u = o.urlInput.value.trim();
      if (!/^https?:\/\//i.test(u)) return say2('Вставь ссылку, которая начинается с https://');
      fromUrl(u);
    });
    o.urlInput.addEventListener('keydown', e => { if (e.key === 'Enter') o.urlBtn.click(); });
    o.pasteBtn.addEventListener('click', async () => {
      try {
        const items = await navigator.clipboard.read();
        for (const it of items) {
          const t = it.types.find(x => x.startsWith('image/'));
          if (t) return fromFile(new File([await it.getType(t)], 'clipboard', { type: t }));
        }
        const txt = (await navigator.clipboard.readText()).trim();
        if (/^https?:\/\//i.test(txt)) return fromUrl(txt);
        say2('В буфере нет картинки или ссылки');
      } catch (e) {
        say2('Не удалось прочитать буфер обмена');
      }
    });
  }
  function bindBgField(o) {
    const apply = src => {
      setBgTo(o.urlK, o.prevK, src);
      o.inp.value = '';
      o.onApply();
      o.msg.textContent = 'Фон применён';
    };
    const fromFile = async f => {
      try { o.msg.textContent = 'Читаю файл…'; apply(await readFile(f, MAX_UPLOAD_MB)); }
      catch (e) { o.msg.textContent = 'Ошибка: ' + e.message; }
    };
    const fromUrl = async u => {
      if (!/^https?:\/\//i.test(u)) return;
      try { o.msg.textContent = 'Проверяю ссылку…'; await checkImageUrl(u); apply(u); }
      catch (e) { o.msg.textContent = 'Ошибка: ' + e.message; }
    };
    o.inp.addEventListener('paste', e => {
      const f = [...((e.clipboardData && e.clipboardData.files) || [])].find(x => x.type.startsWith('image/'));
      if (f) { e.preventDefault(); fromFile(f); return; }
      setTimeout(() => fromUrl(o.inp.value.trim()), 0);
    });
    o.inp.addEventListener('keydown', e => { if (e.key === 'Enter') fromUrl(o.inp.value.trim()); });
    o.inp.addEventListener('dragover', e => e.preventDefault());
    o.inp.addEventListener('drop', e => {
      e.preventDefault();
      const f = [...((e.dataTransfer && e.dataTransfer.files) || [])].find(x => x.type.startsWith('image/'));
      if (f) return fromFile(f);
      const txt = ((e.dataTransfer && e.dataTransfer.getData('text/uri-list')) || '').trim();
      if (txt) fromUrl(txt);
    });
    o.pick.onclick = () => o.file.click();
    o.file.addEventListener('change', () => { if (o.file.files[0]) fromFile(o.file.files[0]); o.file.value = ''; });
  }

  /* =========================================================
     ПРОФИЛЬ: действия
     ========================================================= */
  async function changeNick() {
    const say3 = s => { q('#cl-acc-msg4').textContent = s; };
    const acc = getAcc();
    if (!acc) return;
    const nn = q('#cl-acc-nick').value.trim();
    const pass = q('#cl-acc-pass1').value;
    if (!(acc.isDeveloper && nn === 'Custom') && !/^[A-Za-z0-9]+_[A-Za-z0-9]+$/.test(nn)) return say3('Ник должен быть в формате Nick_Name');
    const accs = cfg('accounts');
    const rec = accs[acc.key];
    if ((await hashPass(pass, rec.salt)) !== rec.hash) return say3('Неверный пароль');
    const nk = nn.toLowerCase();
    if (nk !== acc.key && accs[nk]) return say3('Такой ник уже занят');
    if (nk !== acc.key) delete accs[acc.key];
    accs[nk] = { ...rec, nick: nn };
    setCfg('accounts', accs);
    persistAuthSession(nk, cfg('autoLogin'));
    q('#cl-acc-nick').value = '';
    q('#cl-acc-pass1').value = '';
    renderAuth();
    say3('Ник изменён на ' + nn);
  }
  async function changePass() {
    const say3 = s => { q('#cl-acc-msg2').textContent = s; };
    const acc = getAcc();
    if (!acc) return;
    const oldP = q('#cl-acc-oldp').value, newP = q('#cl-acc-newp').value;
    if (!/^[\x21-\x7E]{5,64}$/.test(newP)) return say3('Пароль: минимум 5 символов, без эмодзи и пробелов');
    const accs = cfg('accounts');
    const rec = accs[acc.key];
    if ((await hashPass(oldP, rec.salt)) !== rec.hash) return say3('Старый пароль неверный');
    const salt = newSalt();
    accs[acc.key] = { ...rec, salt, hash: await hashPass(newP, salt) };
    setCfg('accounts', accs);
    q('#cl-acc-oldp').value = '';
    q('#cl-acc-newp').value = '';
    say3('Пароль изменён');
  }
  function changeServer() {
    const acc = getAcc();
    if (!acc) return;
    saveAcc(acc.key, { server: q('#cl-acc-server').value });
    resetHl();
    renderAuth();
    reloadAdmins(true).then(() => resetHl());
    q('#cl-acc-msg1').textContent = 'Сервер сохранён';
  }
  function changePosition() {
    const acc = getAcc();
    if (!acc) return;
    const v = q('#cl-acc-pos').value;
    if (v === 'Разработчик' && !acc.isDeveloper) return;
    if (!SELF_POSITIONS.includes(v) && !(acc.isDeveloper && v === 'Разработчик')) return;
    saveAcc(acc.key, { position: v });
    renderAuth();
    q('#cl-acc-msg3').textContent = 'Роль сохранена: ' + v;
  }
  function saveContacts() {
    const acc = getAcc();
    if (!acc) return;
    const vk = q('#cl-vk').value.trim(), tg = q('#cl-tg').value.trim();
    if (vk && !/^https?:\/\//i.test(vk) && !/vk\.(com|ru)/i.test(vk)) {
      q('#cl-ct-msg').textContent = 'Ссылка VK: вставь адрес, например https://vk.ru/имя';
      return;
    }
    saveAcc(acc.key, { vk, tg });
    renderAuth();
    q('#cl-ct-msg').textContent = 'Связь сохранена';
  }
  function toggleProfileMenu() {
    let menu = q('#cl-profmenu');
    if (menu) return menu.remove();
    const acc = getAcc();
    if (!acc) return;
    const role = curRole();
    const items = [['profile', 'Мой профиль'], ['account', 'Настройки профиля'], ['security', 'Безопасность'], ['info', 'Информация']];
    const first = GM_getValue('cl_first_day', dayKey(new Date()));
    const days = Math.max(1, dayDiff(first, dayKey(new Date())) + 1);
    menu = document.createElement('div');
    menu.id = 'cl-profmenu';
    menu.innerHTML = `<div class="pm-head">${ringAv(acc, 64)}<div><b style="background-image:${roleGrad(role)}">${esc(acc.nick)}</b>
      <span>${esc(role)}</span><span class="pm-srv">[${esc(acc.server)}] ${esc(serverName(acc.server).replace(/\s*\(.*\)/, ''))} <i class="pm-flame" title="Со скриптом: ${days} ${plural(days, ['день', 'дня', 'дней'])}">${flameSvg(tierOf(Math.max(10, days)), 15)}</i></span></div></div>
      <div class="pm-grid">${items.map(([k, t]) => `<button type="button" data-pm="${k}">${t}</button>`).join('')}</div>
      <button type="button" class="pm-exit" data-pm="exit">Выйти из аккаунта</button>`;
    panel = q('#cl-panel');
    panel.appendChild(menu);
    menu.onclick = e => {
      const k = e.target.closest('[data-pm]')?.dataset.pm;
      if (!k) return;
      menu.remove();
      if (k === 'exit') logout();
      else if (k === 'account' || k === 'security' || k === 'info') openAccount(k);
      else activateTab(k);
    };
  }
  ui.addEventListener('click', e => {
    if (!e.target.closest('#cl-profmenu,#cl-profbtn')) q('#cl-profmenu')?.remove();
  });
  function logout() {
    GM_setValue('cl_remember', cfg('autoLogin') ? (cfg('session') || '') : '');
    persistAuthSession(null, false);
    setCfg('workStart', 0);
    updateWorkTimer();
    renderAuth();
    applyBg();
    refreshUpdate(false);
    activateTab('home', true);
    togglePanel(false);
    openAuthModal();
  }
  function renderDel() {
    const m = q('#cl-del'), box = q('#cl-del-box'), s = m.dataset.step;
    const btn2 = (act, label, cls) => `<button class="cl-btnp ${cls}" data-d="${act}">${label}</button>`;
    let h, btns;
    if (s === '1') {
      h = '<div class="cl-del-steps">Шаг 1 из 3</div><h3>Удалить аккаунт и скрипт?</h3><p>Аккаунт, профиль, настройки и данные скрипта будут удалены из этого браузера.</p>';
      btns = btn2('cancel', 'Отмена', 'sec') + btn2('next', 'Далее', 'danger');
    } else if (s === '2') {
      h = '<div class="cl-del-steps">Шаг 2 из 3</div><h3>Вернуть назад будет нельзя</h3><p>Восстановить аккаунт и данные после удаления не получится.</p>';
      btns = btn2('cancel', 'Отмена', 'sec') + btn2('next', 'Я понимаю, далее', 'danger');
    } else if (s === '3') {
      h = '<div class="cl-del-steps">Шаг 3 из 3</div><h3>Сохранить лог проверок?</h3><p>Перед удалением можно скачать все сохранённые проверки одним файлом.</p>';
      btns = btn2('del-no', 'Не сохранять, удалить', 'danger') + btn2('del-yes', 'Сохранить и удалить', 'danger') + btn2('cancel', 'Отмена', 'sec');
    } else {
      h = '<h3>Аккаунт удалён</h3><p>Данные очищены. Чтобы полностью убрать скрипт, удали его в Tampermonkey.</p>';
      btns = btn2('close', 'Закрыть', 'sec');
    }
    box.innerHTML = `${h}<div class="cl-del-row">${btns}</div>`;
  }
  function openDel() {
    const m = q('#cl-del');
    m.dataset.step = '1';
    renderDel();
    m.classList.add('open');
  }
  function performDelete(save) {
    if (save && cfg('jobs').length) {
      const text = cfg('jobs').map(j => jobTxt(j, j.done ? 'готово' : 'остановлено')).join('\n\n' + '='.repeat(50) + '\n\n');
      saveText(`CustomLogs_все_проверки_${fileDate(Date.now())}.txt`, text);
    }
    Object.keys(KEY).forEach(k => GM_setValue(KEY[k], DEF[k]));
    GM_setValue('cl_deleted', true);
    q('#cl-del').dataset.step = 'done';
    renderDel();
    panel.classList.remove('open');
    btn.style.display = 'none';
    bgHost.style.display = 'none';
  }

  /* =========================================================
     ВЫХОД ИЗ СКРИПТА И «НЕ РАБОТАЕТ»
     ========================================================= */
  // Выход: данные аккаунта стираются, интерфейс убирается до перезагрузки страницы
  function exitScript() {
    setCfg('session', null);
    GM_setValue(KEY.session, null);
    siteStyle.textContent = '';
    bgHost.remove();
    uiHost.remove();
  }
  function openDead() {
    const box = q('#cl-dead');
    if (!box) return;
    box.classList.add('open');
  }
  function renderDead() {
    const box = q('#cl-dead-box');
    if (!box) return;
    box.innerHTML = `<div class="cl-warn-ico">!</div><h3>Скрипт не обновлён</h3>
      <p class="cl-deadtxt">Охао, ты не обновлял скрипт, мне это не нравится, поэтому обнови.</p>
      <div class="cl-del-row">
        <button class="cl-btnp" id="cl-dead-upd">Обновить скрипт</button>
        <button class="cl-btnp sec danger" id="cl-dead-exit">Выйти из скрипта</button>
      </div>`;
    q('#cl-dead-upd').onclick = () => window.open(UPDATE_URL, '_blank');
    q('#cl-dead-exit').onclick = exitScript;
  }

  /* =========================================================
     ОБНОВЛЕНИЯ
     ========================================================= */
  function fetchText(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(),
        nocache: true,
        onload: r => (r.status === 200 ? resolve(r.responseText) : reject(new Error('HTTP ' + r.status))),
        onerror: () => reject(new Error('нет связи с GitHub')),
      });
    });
  }
  function refreshUpdate() {
    const s = updState();
    refreshBadge();
    panel.classList.toggle('blocked', s.dead);
    q('.cl-tab[data-tab="update"]').classList.toggle('upd', s.outdated);
    q('#cl-upd-remote').textContent = s.outdated
      ? `Доступная версия: v${s.remote} - обнови скрипт, иначе через сутки он перестанет работать`
      : (s.remote ? `Доступная версия: v${s.remote} - у тебя актуальная` : 'Доступная версия: неизвестно');
    if (s.outdated && cfg('autoUpd') && cfg('autoTried') !== s.remote) {
      setCfg('autoTried', s.remote);
      window.open(UPDATE_URL, '_blank');
    }
    renderStatus();
    renderDead();
  }
  async function checkUpdate(manual) {
    const msg = q('#cl-upd-msg');
    if (manual) msg.textContent = 'Проверяю…';
    try {
      const text = await fetchText(UPDATE_URL);
      const m = text.match(/@version\s+([\d.]+)/);
      if (!m) throw new Error('версия не найдена в файле');
      const remote = m[1];
      setCfg('updRemote', remote);
      const rec = cfg('outdated');
      if (cmpVer(remote, VERSION_NUM) > 0) {
        // Время отсчёта начинается, когда скрипт впервые увидел новую версию
        if (!rec || rec.ver !== remote) setCfg('outdated', { ver: remote, since: Date.now() });
      } else if (rec) {
        setCfg('outdated', null);
      }
      refreshUpdate();
      if (manual) {
        msg.textContent = cmpVer(remote, VERSION_NUM) > 0
          ? `Есть обновление: ${VERSION_NUM} → ${remote}. Нажми «Скачать».`
          : `У тебя последняя версия (${VERSION_NUM}).`;
      }
    } catch (e) {
      if (manual) msg.textContent = 'Не удалось проверить: ' + e.message;
    }
  }
  const GROUPS = ['Добавлено', 'Изменено', 'Исправлено', 'Удалено'];
  function itemsHtml(items) {
    return GROUPS.map(g => (items || []).filter(i => i.type === g)
      .map(i => `<div class="ch-item"><span class="tag t-${esc(g)}">${esc(g)}</span><span>${esc(i.text)}</span></div>`).join('')).join('')
      || '<div class="info">Список изменений не указан</div>';
  }
  function renderVersions() {
    q('#cl-verlist').innerHTML = CHANGELOG.slice(0, 5).map((e, i) => `
      <details class="ver"${i === 0 ? ' open' : ''}>
        <summary><span>v${esc(e.version)} · ${esc(e.date || '')}${i === 0 ? ' · последняя' : ''}${e.global ? '<span class="glob">Глобальное обновление</span>' : ''}</span></summary>
        <div class="ver-body">${itemsHtml(e.items)}</div>
      </details>`).join('');
  }
  function showUpdatePopupIfNeeded() {
    const last = cfg('lastSeen');
    if (!last) { setCfg('lastSeen', VERSION_NUM); return; }
    if (last === VERSION_NUM) return;
    setCfg('lastSeen', VERSION_NUM);
    const entry = CHANGELOG.find(e => e.version === VERSION_NUM);
    q('#cl-upv').textContent = 'v' + VERSION_NUM;
    q('#cl-upglobal').style.display = entry && entry.global ? 'inline-block' : 'none';
    q('#cl-upbody').innerHTML = entry ? itemsHtml(entry.items) : '<div class="info">Исправления в этой версии</div>';
    q('#cl-upbar-i').style.animationDuration = POPUP_MS + 'ms';
    const pop = q('#cl-upopup');
    pop.classList.add('open');
    const close = () => pop.classList.remove('open');
    q('#cl-upclose').onclick = close;
    setTimeout(close, POPUP_MS);
  }
  function closeWarn() {
    q('#cl-warn').classList.remove('open');
    if (pending) { const f = pending; pending = null; f(); }
  }
  function showWarn() {
    if (cfg('warnOff')) return;
    const w = q('#cl-warn');
    const bar = q('#cl-warn-i');
    bar.style.animation = 'none';
    void w.offsetWidth;
    bar.style.animation = '';
    w.classList.add('open');
    clearTimeout(showWarn.t);
    showWarn.t = setTimeout(closeWarn, WARN_MS);
  }
  function applyLimit() {
    if (!working() || !cfg('limitOn')) return;
    const sel = document.querySelector('select[name="limit"]');
    if (!sel) return;
    const want = String(cfg('limit'));
    if (sel.value === want) { sessionStorage.removeItem('cl_lim_tries'); return; }
    const tries = +(sessionStorage.getItem('cl_lim_tries') || 0);
    if (tries >= 2) return;
    sessionStorage.setItem('cl_lim_tries', String(tries + 1));
    const url = new URL(location.href);
    url.searchParams.set('limit', want);
    location.href = url.toString();
  }

  /* =========================================================
     НАВИГАЦИЯ
     ========================================================= */
  function applyAccess() {
    qa('.fcard').forEach(c => { c.style.display = canFilter(c.dataset.f) ? '' : 'none'; });
  }
  function renderAuth() {
    const acc = getAcc();
    panel.classList.toggle('logged', !!acc);
    if (acc) q('#cl-acc-server').value = acc.server;
    renderProfile();
    renderAccountForm();
    renderStatus();
    renderResumeBtns();
    renderLogs();
    applyAccess();
  }
  function showFilter(kind) {
    const target = q(kind ? '#f-' + kind : '#f-menu');
    if (!target) return;
    qa('.f-view').forEach(v => v.classList.remove('act'));
    target.classList.add('act');
  }
  function showTech(kind) {
    const target = q('#t-' + (kind || 'menu'));
    if (!target) return;
    qa('.t-view').forEach(v => v.classList.remove('act'));
    target.classList.add('act');
  }
  function placePanel() {
    const w = panel.offsetWidth, h = panel.offsetHeight;
    const p = cfg('panelPos');
    const x = p ? clamp(p.x, 0, Math.max(0, innerWidth - w)) : (innerWidth - w) / 2;
    const y = p ? clamp(p.y, 0, Math.max(0, innerHeight - h)) : (innerHeight - h) / 2;
    panel.style.left = x + 'px';
    panel.style.top = y + 'px';
  }
  function togglePanel(force) {
    if (updState().dead) return openDead();
    const open = force ?? !panel.classList.contains('open');
    if (open) {
      placePanel();
      doneBadge = false;
      refreshBadge();
      touchSeen();
      renderHomeStars();
    }
    panel.classList.toggle('open', open);
  }
  function setActive(name) {
    qa('.cl-tab').forEach(t => t.classList.toggle('act', t.dataset.tab === name));
    qa('.cl-pane').forEach(p => p.classList.toggle('act', p.dataset.pane === name));
    qa('.cl-profbtn').forEach(p => p.classList.toggle('act', name === 'profile'));
    if (name === 'filters') showFilter(null);
    if (name === 'settings') showTech(null);
    if (name === 'logs') renderLogs();
    if (name === 'home') renderHomeStars();
  }
  function activateTab(name, instant) {
    const my = ++tabToken;
    const cur = qa('.cl-pane.act')[0];
    if (!instant && cur && cur.dataset.pane !== name && panel.classList.contains('open')) {
      cur.classList.add('leaving');
      setTimeout(() => {
        if (my !== tabToken) return;
        cur.classList.remove('leaving');
        setActive(name);
      }, 200);
    } else {
      setActive(name);
    }
  }
  function openAccount(view) {
    const pane = q('[data-pane="account"]');
    pane.dataset.view = ['security', 'info'].includes(view) ? view : 'account';
    pane.querySelector('.cl-title-sm').textContent = { security: 'Безопасность', info: 'Информация', account: 'Профиль' }[pane.dataset.view];
    const my = ++tabToken;
    const cur = qa('.cl-pane.act')[0];
    const go = () => {
      qa('.cl-tab').forEach(t => t.classList.remove('act'));
      qa('.cl-profbtn').forEach(p => p.classList.add('act'));
      qa('.cl-pane').forEach(p => p.classList.toggle('act', p.dataset.pane === 'account'));
      renderAccountForm();
    };
    if (cur) { cur.classList.add('leaving'); setTimeout(() => { if (my === tabToken) { cur.classList.remove('leaving'); go(); } }, 200); }
    else go();
  }
/* =========================================================
     ПОСТРОЕНИЕ ИНТЕРФЕЙСА
     ========================================================= */
  function buildUI() {
    const siteServer = detectSiteServer();
    const serverOpts = SERVERS.map(([n, name]) => `<option value="${n}"${n === siteServer ? ' selected' : ''}>[${n}] ${name}</option>`).join('');
    const [wFrom, wTo] = weekRange();
    const limitRadios = LIMITS.map(n => `<label><input type="radio" name="cl-lim" value="${n}"><span>${n}</span></label>`).join('');
    const perRadios = PER_OPTIONS.map(n => `<label><input type="radio" name="cl-per" value="${n}"><span>${n}</span></label>`).join('');
    const bannerRadios = [['', 'Стоковый'], ['black', 'Чёрный'], ['custom', 'Кастомный']].map(([v, n]) =>
      `<label><input type="radio" class="cl-banner-r" name="cl-banner" value="${v}"><span>${n}</span></label>`).join('');
    const charCards = CHARS.map(c =>
      `<label><input type="radio" name="cl-char" value="${c.id}"><img src="${charImg(c)}" alt=""><span>${c.name}</span></label>`).join('');
    const typeOptsHtml = typeOpts.map(o => `<option value="${esc(o.label)}"></option>`).join('');
    const typeSelOpts = typeOpts.map(o => `<option value="${esc(o.label)}">${esc(o.label)}</option>`).join('');
    const themeSec = key => `
      <div class="th-sec" data-key="${key}">
        <div class="cl-secrow"><div class="cl-sec" style="margin:0">${THEME_LABELS[key]}</div>
          <button class="cl-btnp small sec th-reset" data-key="${key}">Сбросить</button></div>
        <label class="cl-sw"><span>Градиент</span><input type="checkbox" class="th-grad" data-key="${key}"></label>
        <div class="th-rows"></div>
      </div>`;
    const rng = (key, label) => `
      <div class="cl-rng-lbl">${label}</div>
      <div class="cl-rng">
        <input class="cl-in" id="cl-f-${key}-a" placeholder="ОТ">
        <input class="cl-in" id="cl-f-${key}-b" placeholder="ДО">
      </div>`;
    const runRow = (kind, goId, goLabel) => `
      <div class="cl-center"><button class="cl-btnp" id="${goId}">${goLabel}</button></div>
      <div class="cl-center"><button class="cl-btnp sec cl-stop" data-kind="${kind}">СТОП</button><button class="cl-btnp sec cl-res" data-kind="${kind}">Продолжить</button></div>`;

    ui.innerHTML = `
      <style>${CSS}</style>
      <div id="cl-btn" title="CustomLogs - клик: меню, Alt + тяни: перемещение">
        <div id="cl-launch-avatar"></div>
        <div class="cl-zzz"><span>z</span><span>z</span><span>Z</span></div>
        <div id="cl-work-timer">00:00:00</div>
      </div>
      <div class="cl-bubble" id="cl-bubble"><span class="cl-dot ok" id="cl-bubble-dot"></span><span id="cl-bubble-text"></span></div>
      <div id="cl-toast-stack" data-side="left" data-style="slide"></div>
      <div id="cl-release"><div class="release-card" id="cl-release-card"><h2>CustomLogs официально вышел из BETA</h2><p>Скрипт завершил этап тестирования. Спасибо, что пользуетесь CustomLogs.</p><button class="cl-btnp" id="cl-release-close">Продолжить</button></div></div>

      <div id="cl-warn">
        <div class="cl-box center" id="cl-warn-box">
          <div class="cl-warn-ico">!</div>
          <h3>Предупреждение</h3>
          <p>${WARN_TEXT}</p>
          <div class="cl-upbar"><i id="cl-warn-i" style="animation-duration:${WARN_MS}ms"></i></div>
          <button class="cl-btnp" id="cl-warn-ok">Понятно</button>
        </div>
      </div>

      <div id="cl-dead"><div class="cl-box center" id="cl-dead-box"></div></div>

      <div id="cl-upopup">
        <div class="cl-upbox" id="cl-upbox">
          <h3>Скрипт обновлён до <span id="cl-upv"></span></h3>
          <span class="cl-upglobal" id="cl-upglobal">Глобальное обновление</span>
          <div class="cl-upbody" id="cl-upbody"></div>
          <div class="cl-upend">${WELCOME_TXT}</div>
          <div class="cl-upbar"><i id="cl-upbar-i"></i></div>
          <button class="cl-btnp small sec" id="cl-upclose">Закрыть</button>
        </div>
      </div>

      <div id="cl-del"><div class="cl-box center" id="cl-del-box"></div></div>

      <div id="cl-auth-modal" role="dialog" aria-modal="true" aria-label="Вход и регистрация">
        <div class="cl-auth-window">
          <div class="cl-modal-head"><span></span><button type="button" class="cl-modal-close" id="cl-auth-close" aria-label="Закрыть">✕</button></div>
          <div class="au-logo"><img src="${DEFAULT_LAUNCHER_PNG}" alt=""></div>
          <h2>CustomLogs</h2>
          <label class="cl-lbl" for="cl-a-nick">Никнейм</label>
          <input class="cl-in" id="cl-a-nick" placeholder="Nick_Name" autocomplete="username">
          <label class="cl-lbl" for="cl-a-pos">Роль при регистрации</label>
          <select class="cl-in" id="cl-a-pos">${SELF_POSITIONS.map(p => `<option${p === 'Администратор' ? ' selected' : ''}>${p}</option>`).join('')}</select>
          <label class="cl-lbl" for="cl-a-pass">Пароль (минимум 5 символов)</label>
          <input class="cl-in" id="cl-a-pass" type="password" autocomplete="current-password">
          <label class="cl-lbl" for="cl-a-server">Сервер</label>
          <select class="cl-in" id="cl-a-server">${serverOpts}</select>
          <label class="cl-sw cl-auth-autologin"><span>Автоматически входить в аккаунт</span><input type="checkbox" id="cl-a-autologin"></label>
          <div class="cl-auth-actions"><button class="cl-btnp" id="cl-a-login">Войти</button><button class="cl-btnp sec" id="cl-a-reg">Создать аккаунт</button></div>
          <div class="cl-msg" id="cl-a-msg"></div>
        </div>
      </div>
      <div id="cl-profile-media-modal" role="dialog" aria-modal="true" aria-label="Редактирование аватара и баннера">
        <div class="cl-media-window">
          <div class="cl-modal-head"><h2>Оформление профиля</h2><button type="button" class="cl-modal-close" id="cl-media-close" aria-label="Закрыть">✕</button></div>
          <div class="cl-media-tabs"><button type="button" data-media-tab="avatar" class="act">Аватар</button><button type="button" data-media-tab="banner">Баннер</button></div>
          <section class="cl-media-section act" data-media-section="avatar">
            <div class="cl-media-drop" id="cl-profile-av-zone"><div id="cl-profile-av-preview">Выбрать аватар</div></div>
            <label class="pm-zoom">Масштаб<input type="range" class="cl-range" data-zoom="av" min="1" max="3" step="0.05"></label><div class="pf-hint">Тяните картинку мышкой, чтобы переместить</div><div class="pf-card pf-size"><span>Размер на кнопке</span><div class="cl-size"><button type="button" data-size="0.85">Маленький</button><button type="button" data-size="1.3">Средний</button><button type="button" data-size="1.85">Большой</button></div></div><input type="file" id="cl-profile-av-file" accept="image/*" hidden>
            <label class="cl-lbl" for="cl-profile-av-url">Ссылка на аватар</label>
            <div class="cl-urlrow"><input class="cl-in" id="cl-profile-av-url" placeholder="https://..."><button class="cl-btnp" id="cl-profile-av-urlgo">Применить</button></div>
            <div class="cl-media-actions"><button class="cl-btnp small sec" id="cl-profile-av-paste">Из буфера</button><button class="cl-btnp small sec danger" id="cl-profile-av-reset">Сбросить аватар</button></div>
            <div class="cl-msg" id="cl-profile-av-msg"></div>
          </section>
          <section class="cl-media-section" data-media-section="banner">
            <div class="cl-media-drop" id="cl-profile-bn-zone"><div id="cl-profile-bn-preview">Выбрать баннер</div></div>
            <label class="pm-zoom">Масштаб<input type="range" class="cl-range" data-zoom="bn" min="1" max="3" step="0.05"></label><div class="pf-hint">Тяните картинку мышкой, чтобы переместить</div><input type="file" id="cl-profile-bn-file" accept="image/*" hidden>
            <label class="cl-lbl" for="cl-profile-bn-url">Ссылка на баннер</label>
            <div class="cl-urlrow"><input class="cl-in" id="cl-profile-bn-url" placeholder="https://..."><button class="cl-btnp" id="cl-profile-bn-urlgo">Применить</button></div>
            <div class="cl-media-actions"><button class="cl-btnp small sec" id="cl-profile-bn-paste">Из буфера</button><button class="cl-btnp small sec danger" id="cl-profile-bn-reset">Сбросить баннер</button></div>
            <div class="cl-msg" id="cl-profile-bn-msg"></div>
          </section>
        </div>
      </div>
      <div id="cl-panel">
        <div class="cl-stars" id="cl-stars"></div>
        <div class="cl-head">
          <div class="cl-title"><b>CustomLogs</b><span>Rodina RP</span><span class="cl-homever">${VERSION}</span></div>
          <span class="cl-x" title="Закрыть">✕</span>
        </div>
        <div class="cl-main">
          <div class="cl-nav">
            <div class="cl-tab act" data-tab="home">${ICON.home}<span>Главная</span></div>
            <div class="cl-tab" data-tab="settings">${ICON.gear}<span>Настройки</span></div>
            <div class="cl-tab" data-tab="filters">${ICON.search}<span>Поиск</span></div>
            <div class="cl-tab" data-tab="logs">${ICON.logs}<span>Логирование</span></div>
            <div class="cl-tab" data-tab="offer">${ICON.chat}<span>Предложения</span></div>
            <div class="cl-tab" data-tab="update">${ICON.info}<span>О скрипте</span></div>
            <div class="cl-navend"></div>
            <div class="cl-profbtn" id="cl-profbtn" title="Профиль"><span id="cl-profbtn-av"></span></div>
          </div>
          <div class="cl-body">


            <div class="cl-pane act cl-home" data-pane="home">
              <div class="cl-hero">
                <h2>Добро пожаловать в <em>Custom Logs!</em></h2>
                <p>Продуктивного проживания в Логах Родины</p>
                <div class="cl-status"><span class="cl-dot static" id="cl-status-dot"></span><span id="cl-status-text"></span></div>
              </div>
            </div>

            <div class="cl-pane" data-pane="profile">
              <div class="cl-profcard">
                <div class="cl-cover" id="cl-cover" title="Нажмите, чтобы изменить баннер"></div>
                <button class="cl-profile-banner-edit" id="cl-profile-banner-edit" type="button" title="Изменить баннер" aria-label="Изменить баннер">✎</button>
                <button class="cl-gear" id="cl-goacc" title="Настройки профиля" aria-label="Настройки профиля">${ICON.gear}</button>
                <div class="cl-cbody">
                  <div class="cl-prow">
                    <div id="cl-av" class="cl-profile-avatar-edit" title="Нажмите, чтобы изменить аватар" aria-label="Изменить аватар"></div>
                    <div class="cl-pinfo"><div class="cl-nick" id="cl-pnick">Гость</div><div id="cl-badges"></div></div>
                  </div>
                  <div class="cl-conn" id="cl-conn"></div>
                  <div class="cl-flamewrap">
                    <b id="cl-streakdays">0 дней</b><span id="cl-flame"></span>
                    <div class="cl-flametip" id="cl-flametip"></div>
                  </div>
                </div>
              </div>
            </div>

            <div class="cl-pane" data-pane="account">
              <div class="cl-top">
                <button class="cl-btnp small sec" id="cl-acc-back">← Назад</button>
                <div class="cl-title-sm">Профиль</div>
              </div>
              <div data-sec="account" class="pf-hero">
                <div class="cl-bnwide" id="cl-bn-zone" tabindex="0" title="Клик - файл, тяните мышкой, колесо - масштаб"><div id="cl-bn-prev" style="width:100%;height:100%;background:rgba(127,127,127,.15) center/cover no-repeat"></div></div>
                <div class="cl-avbig" id="cl-av-zone" tabindex="0" title="Клик - файл, тяните мышкой, колесо - масштаб"></div>
              </div>
              <div data-sec="account" class="pf-hint">Клик - загрузить · тянуть мышкой - двигать · колесо - масштаб</div>
<div data-sec="account" class="pf-open"><button type="button" data-open-media="avatar">Аватар</button><button type="button" data-open-media="banner">Баннер</button></div>
<div hidden><div class="pf-tools" data-kind="av">
                  <input class="cl-in" id="cl-av-url" placeholder="Ссылка на картинку или GIF"><button class="cl-btnp small" id="cl-av-urlgo">OK</button>
                  <button class="cl-btnp small sec" id="cl-av-paste">Из буфера</button><button class="cl-btnp small sec danger" id="cl-av-reset">Сбросить</button>
                </div><input type="file" id="cl-av-file" accept="image/*" hidden><div class="cl-msg" id="cl-av-msg"></div>
                <div class="cl-fit" hidden><input type="range" id="fz-av" min="1" max="3" step="0.05"><input type="range" id="fx-av" min="0" max="100"><input type="range" id="fy-av" min="0" max="100"></div><div class="pf-tools" data-kind="bn">
                  <input class="cl-in" id="cl-bn-url" placeholder="Ссылка на картинку или GIF"><button class="cl-btnp small" id="cl-bn-urlgo">OK</button>
                  <button class="cl-btnp small sec" id="cl-bn-paste">Из буфера</button><button class="cl-btnp small sec danger" id="cl-bn-reset">Сбросить</button>
                </div><input type="file" id="cl-bn-file" accept="image/*" hidden><div class="cl-msg" id="cl-bn-msg"></div>
                <div class="cl-fit" hidden><input type="range" id="fz-bn" min="1" max="3" step="0.05"><input type="range" id="fx-bn" min="0" max="100"><input type="range" id="fy-bn" min="0" max="100"></div></div>
<div data-sec="account" class="pf-card pf-size"><span>Размер аватарки на кнопке</span><div id="cl-size" class="cl-size"><button type="button" data-size="0.85">Маленький</button><button type="button" data-size="1.3">Средний</button><button type="button" data-size="1.85">Большой</button></div></div>
<div class="pf-card" data-sec="info"><div class="pf-title">Связь с тобой</div><label class="cl-lbl">VK</label><input class="cl-in" id="cl-vk" placeholder="https://vk.ru/имя"><label class="cl-lbl">Telegram</label><input class="cl-in" id="cl-tg" placeholder="@имя"><button class="cl-btnp small" id="cl-ct-save">Сохранить</button><div class="cl-msg" id="cl-ct-msg"></div></div>
<div class="pf-card" data-sec="info"><div class="pf-title">Сервер и роль</div><label class="cl-lbl">Сервер</label><select class="cl-in" id="cl-acc-server">${serverOpts}</select><button class="cl-btnp small" id="cl-acc-servergo">Сохранить сервер</button><div class="cl-msg" id="cl-acc-msg1"></div><label class="cl-lbl">Моя роль</label><select class="cl-in" id="cl-acc-pos"></select><button class="cl-btnp small" id="cl-acc-posgo">Сохранить роль</button><div class="cl-msg" id="cl-acc-msg3"></div></div>
<div class="pf-card" data-sec="security"><div class="pf-title">Никнейм</div><label class="cl-lbl">Новый ник</label><input class="cl-in" id="cl-acc-nick"><label class="cl-lbl">Пароль для подтверждения</label><input class="cl-in" id="cl-acc-pass1" type="password"><button class="cl-btnp small" id="cl-acc-nickgo">Сменить ник</button><div class="cl-msg" id="cl-acc-msg4"></div></div>
<div class="pf-card" data-sec="security"><div class="pf-title">Пароль</div><label class="cl-lbl">Старый пароль</label><input class="cl-in" id="cl-acc-oldp" type="password"><label class="cl-lbl">Новый пароль (минимум 5 символов)</label><input class="cl-in" id="cl-acc-newp" type="password"><button class="cl-btnp small" id="cl-acc-passgo">Сменить пароль</button><div class="cl-msg" id="cl-acc-msg2"></div></div>
<div class="pf-card" data-sec="account"><label class="cl-sw"><span>Не показывать предупреждение при запуске</span><input type="checkbox" id="cl-warnoff"></label><label class="cl-sw"><span>Автоматически входить в аккаунт</span><input type="checkbox" id="cl-auto-login-settings"></label></div>
              <div data-sec="account" class="pf-exit"><button class="cl-btnp small sec danger" id="cl-logout">Выйти из аккаунта</button><button class="cl-btnp small sec danger" id="cl-delacc">Удалить аккаунт</button></div>
            </div>

            <div class="cl-pane cl-col" data-pane="settings">
              <div id="t-menu" class="t-view menu-center act">
                <div class="tcards">
                  <div class="tcard" data-t="logs">${ICON.doc}<b>Настройки логов</b></div>
                  <div class="tcard" data-t="script">${ICON.sliders}<b>Настройки скрипта</b></div>
                </div>
              </div>

              <div id="t-logs" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="">← Назад</button><div class="cl-title-sm">Настройки логов</div></div>
                <div class="tcards">
                  <div class="tcard" data-t="l-ui">${ICON.eye}<b>Интерфейс</b></div>
                  <div class="tcard" data-t="l-priv">${ICON.sliders}<b>Приватность</b></div>
                  <div class="tcard" data-t="l-set" title="Запросы и сохранение">${ICON.gear}</div>
                </div>
                <div class="cl-center"><button class="cl-btnp sec danger" id="cl-reset-logs">Сбросить настройки</button></div>
                <div class="cl-msg" id="cl-reset-logs-msg" style="text-align:center"></div>
              </div>

              <div id="t-l-ui" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="logs">← Назад</button><div class="cl-title-sm">Интерфейс логов</div></div>
                <div class="cl-card" style="margin-top:0">
                  <div class="cl-sec">Фон логов</div>
                  <div class="cl-seg">${bannerRadios}</div>
                  <div id="cl-custom-box" style="display:none">
                    <div class="cl-lbl">Картинка для фона</div>
                    <div class="cl-urlrow">
                      <input class="cl-in" id="cl-bg-in" placeholder="Вставь ссылку на картинку или gif" autocomplete="off">
                      <button class="cl-btnp sec" id="cl-bg-pick">Файл</button>
                    </div>
                    <input type="file" id="cl-bg-file" accept="image/*" hidden>
                    <div class="cl-bgbtns" id="cl-bgbtns">
                      <button class="cl-btnp small sec danger" id="cl-bg-reset">Сбросить картинку</button>
                      <button class="cl-btnp small sec" id="cl-bg-restore">Восстановить картинку</button>
                    </div>
                    <div class="cl-msg" id="cl-bg-msg"></div>
                    ${prop('cl-blur', 'Блюр картинки', 0, 20, 1, 0, ' px')}
                  </div>
                </div>
              </div>

              <div id="t-l-priv" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="logs">← Назад</button><div class="cl-title-sm">Приватность</div></div>
                <div class="cl-card" style="margin-top:0">
                  <label class="cl-sw"><span>Скрытие IP Адресов</span><input type="checkbox" id="cl-ipb"></label>
                  <label class="cl-sw"><span>Скрытие Денег (только таблица сайта)</span><input type="checkbox" id="cl-moneyb"></label>
                  <label class="cl-sw"><span>Скрытие Времени</span><input type="checkbox" id="cl-dateb"></label>
                </div>
              </div>

              <div id="t-l-set" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="logs">← Назад</button><div class="cl-title-sm">Настройка логов</div></div>
                <div class="cl-card" style="margin-top:0">
                  <div class="cl-sec">Строк за один запрос</div>
                  <div class="cl-seg">${perRadios}</div>
                  <div class="cl-cap">Чем больше строк за запрос, тем меньше запросов к сайту. Рекомендуется 1000.</div>
                  <div class="cl-sec" style="margin-top:12px">КД между запросами, сек</div>
                  <div class="cl-urlrow"><input class="cl-in" id="cl-cd-in" type="number" min="${CD_MIN}" max="${CD_MAX}" step="0.5"></div>
                  <div class="cl-hint2">По умолчанию ${CD_DEF} сек. При ошибке ограничения сайта скрипт сам ждёт 5 минут.</div>
                </div>
                <div class="cl-card">
                  <div class="cl-sec">Кол-во строк на странице сайта</div>
                  <div class="cl-seg">${limitRadios}</div>
                  <label class="cl-sw"><span>Автоматически выставлять это значение</span><input type="checkbox" id="cl-limon"></label>
                </div>
                <div class="cl-card">
                  <div class="cl-sec">Логирование</div>
                  <label class="cl-sw"><span>Общее сохранение</span><input type="checkbox" id="cl-allowdl"></label>
                  <label class="cl-sw"><span>Сохранение в скрипте</span><input type="checkbox" id="cl-savelogs"></label>
                  <label class="cl-sw"><span>Сохранение на ПК</span><input type="checkbox" id="cl-savefile"></label>
                </div>
              </div>

              <div id="t-script" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="">← Назад</button><div class="cl-title-sm">Настройки скрипта</div></div>
                <div class="tcards">
                  <div class="tcard" data-t="s-cust">${ICON.brush}<b>Кастомизация</b></div>
                  <div class="tcard" data-t="s-mode">${ICON.wand}<b>Режим</b></div>
                  <div class="tcard" data-t="s-notify">${ICON.chat}<b>Уведомления</b></div>
                </div>
                <div class="cl-center"><button class="cl-btnp sec danger" id="cl-reset-script">Сбросить настройки</button></div>
                <div class="cl-msg" id="cl-reset-script-msg" style="text-align:center"></div>
              </div>

              <div id="t-s-cust" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="script">← Назад</button><div class="cl-title-sm">Кастомизация</div></div>
                <div class="cl-card" style="margin-top:0">
                  <div class="cl-secrow"><div class="cl-sec" style="margin:0">Вид меню</div>
                    <button class="cl-btnp small sec" id="cl-stock">Стоковый вид</button></div>
                  <div class="cl-hint2" style="margin-top:0">Стоковый: чёрный фон, белый текст, белое наведение.</div>
                </div>
                ${themeSec('accent')}
                ${themeSec('panel')}
                ${themeSec('hover')}
                <div class="th-sec">
                  <div class="cl-sec">Фон меню</div>
                  <div class="cl-hint2" style="margin-top:0">Картинка или gif поверх меню. Пока он стоит, цвет и фон менюшки заблокированы.</div>
                  <div class="cl-urlrow"><input class="cl-in" id="cl-mb-in" placeholder="Ссылка на картинку или gif" autocomplete="off"><button class="cl-btnp sec" id="cl-mb-pick">Файл</button></div>
                  <input type="file" id="cl-mb-file" accept="image/*" hidden>
                  <div class="cl-bgbtns" id="cl-mbbtns">
                    <button class="cl-btnp small sec danger" id="cl-mb-reset">Сбросить фон меню</button>
                    <button class="cl-btnp small sec" id="cl-mb-restore">Восстановить фон</button>
                  </div>
                  <div class="cl-msg" id="cl-mb-msg"></div>
                </div>
              </div>

              <div id="t-s-mode" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="script">← Назад</button><div class="cl-title-sm">Режим</div></div>
                <div class="th-sec" style="margin-top:0">
                  <div class="cl-sec">Аватар кнопки запуска</div>
                  <div class="cl-hint2">Используется аватарка из раздела «Профиль». Если изображения нет, на кнопке будет круг с первой буквой ника.</div>
                </div>
              </div>

              <div id="t-s-notify" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="script">← Назад</button><div class="cl-title-sm">Уведомления</div></div>
                <div class="cl-card" style="margin-top:0">
                  <label class="cl-sw"><span>Показывать уведомления</span><input type="checkbox" id="cl-notify-enabled"></label>
                  <label class="cl-lbl">Сторона появления</label>
                  <select class="cl-in" id="cl-notify-side"><option value="left">Слева сверху</option><option value="right">Справа сверху</option><option value="left-bottom">Слева снизу</option><option value="right-bottom">Справа снизу</option></select><button type="button" class="cl-btnp small" id="cl-notify-test">Показать пример</button>
                  <label class="cl-lbl">Анимация появления</label>
                  <select class="cl-in" id="cl-notify-style"><option value="slide">Плавный вылет</option><option value="fade">Проявление</option><option value="book">Книжный формат</option></select>
                  ${prop('cl-notify-duration', 'Время на экране', 4, 10, 1, 5, ' сек')}
                </div>
              </div>
            </div>

            <div class="cl-pane cl-col" data-pane="filters">
              <div id="f-menu" class="f-view menu-center act">
                <div class="fcards">
                  <div class="fcard" data-f="probiv"><div class="fico">${ICON.search}</div><b>Пробив</b></div>
                  <div class="fcard" data-f="virt"><div class="fico">${ICON.dollar}</div><b>Вирты</b></div>
                </div>
              </div>

              <div id="f-probiv" class="f-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-back>← Поиск</button><div class="cl-title-sm">Пробив</div></div>
                <div class="cl-modes">
                  <div class="cl-mode act" data-mode="nick">Ник</div>
                  <div class="cl-mode" data-mode="kw">Ключевые слова</div>
                  <div class="cl-mode" data-mode="type">Тип запроса</div>
                </div>
                <div class="cl-grid">
                  <div class="cl-card" style="margin-top:12px">
                    <label class="cl-lbl" id="cl-p-qlabel"></label>
                    <input class="cl-in" id="cl-p-q" autocomplete="off">
                    <datalist id="cl-p-types">${typeOptsHtml}</datalist>
                    <div id="cl-p-kw2-wrap">
                      <label class="cl-lbl">Ключевые слова</label>
                      <input class="cl-in" id="cl-p-kw2" autocomplete="off">
                    </div>
                  </div>
                  <div class="cl-card" style="margin-top:12px">
                    <label class="cl-lbl">Период от</label>
                    <input class="cl-in" id="cl-p-from" value="${wFrom}" autocomplete="off">
                    <label class="cl-lbl">Период до</label>
                    <input class="cl-in" id="cl-p-to" value="${wTo}" autocomplete="off">
                  </div>
                </div>
                ${runRow('probiv', 'cl-p-go', 'Искать')}
                <div class="cl-center"><button class="cl-btnp sec cl-pf" id="cl-pf-btn" title="Загрузи файл проверки, и поиск продолжится">Продолжить из файла</button></div>
                <input type="file" id="cl-pf-file" accept=".txt,text/plain" hidden>
                <div class="cl-msg" id="cl-msg-p"></div>
                <div class="cl-hint2" id="cl-pf-info" style="text-align:center"></div>
              </div>

              <div id="f-mech" class="f-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-back>← Поиск</button><div class="cl-title-sm">Махинатор</div></div>
                <div class="cl-grid">
                  <div class="cl-card" style="margin-top:0">
                    <label class="cl-lbl">Ник игрока</label>
                    <input class="cl-in" id="cl-m-player">
                    <label class="cl-lbl">Ключевые слова (ищутся везде, с опечатками)</label>
                    <input class="cl-in" id="cl-m-kw">
                    <div class="cl-grid" style="gap:8px">
                      <div><label class="cl-lbl">Сумма от</label><input class="cl-in" id="cl-m-min"></div>
                      <div><label class="cl-lbl">Сумма до</label><input class="cl-in" id="cl-m-max"></div>
                    </div>
                    <button class="cl-btnp small sec" id="cl-mf-open" style="margin-top:12px">Фильтры</button>
                  </div>
                  <div class="cl-card" style="margin-top:0">
                    <label class="cl-lbl">Период от</label>
                    <input class="cl-in" id="cl-m-from" value="${wFrom}" autocomplete="off">
                    <label class="cl-lbl">Период до</label>
                    <input class="cl-in" id="cl-m-to" value="${wTo}" autocomplete="off">
                  </div>
                </div>
                ${runRow('mech', 'cl-m-go', 'Запустить')}
                <div class="cl-msg" id="cl-msg-m"></div>
              </div>

              <div id="f-mechf" class="f-view">
                <div class="cl-top"><button class="cl-btnp small sec" id="cl-mf-back">← Махинатор</button><div class="cl-title-sm">Фильтры</div></div>
                <div class="cl-card" style="margin-top:0">
                  <label class="cl-lbl">Марка и модель автомобиля</label>
                  <input class="cl-in" id="cl-f-brand" autocomplete="off">
                  <label class="cl-lbl">Название аксессуара</label>
                  <input class="cl-in" id="cl-f-accname" autocomplete="off">
                  <label class="cl-lbl">Тип запроса</label>
                  <select class="cl-in" id="cl-f-type"><option value="">Все действия</option>${typeSelOpts}</select>
                  ${MECH_FIELDS.map(([k, l]) => rng(k, l)).join('')}
                  <div class="cl-hint2">Пустое поле или 0 - без ограничения.</div>
                </div>
                <div class="cl-center"><button class="cl-btnp" id="cl-mf-save">Сохранить фильтры</button></div>
              </div>

              <div id="f-virt" class="f-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-back>← Поиск</button><div class="cl-title-sm">Вирты</div></div>
                <div class="cl-card" style="margin-top:0">
                  <label class="cl-lbl">Ник игрока</label>
                  <input class="cl-in" id="cl-v-nick">
                  <label class="cl-lbl">Период от</label>
                  <input class="cl-in" id="cl-v-from" value="${wFrom}" autocomplete="off">
                  <label class="cl-lbl">Период до</label>
                  <input class="cl-in" id="cl-v-to" value="${wTo}" autocomplete="off">
                </div>
                ${runRow('virt', 'cl-v-go', 'Посчитать')}
                <div class="cl-msg" id="cl-msg-v"></div>
              </div>
            </div>

            <div class="cl-pane" data-pane="logs">
              <div class="cl-top"><div class="cl-title-sm">Логирование</div></div>
              <div id="cl-logs"></div>
            </div>

            <div class="cl-pane cl-offer" data-pane="offer">
              <div class="cl-card offer-card">
                <p class="offer-center">Нашли баг, недоработку, обход системы логов?<br>Обращайтесь сюда:</p>
                <div class="cl-contacts"><a class="cl-link" href="https://t.me/customspb" target="_blank" rel="noopener noreferrer">Telegram · @customspb</a></div>
              </div>
            </div>

            <div class="cl-pane" data-pane="update">
              <div class="cl-card" style="margin-top:0">
                <div class="cl-about-brand"><b>CustomLogs</b><span>Официальный релиз · v${VERSION_NUM}</span><p>Инструменты для удобной работы с логами Rodina RolePlay.</p></div>
                <div class="upd-line" id="cl-upd-remote">Доступная версия: проверяю…</div>
                <div class="cl-row">
                  <button class="cl-btnp small" id="cl-upd-check">Проверить обновления</button>
                  <button class="cl-btnp small sec" id="cl-upd-dl">Скачать</button>
                </div>
                <div class="cl-msg" id="cl-upd-msg"></div>
              </div>
              <div class="cl-card">
                <label class="cl-sw"><span>Автообновление</span><input type="checkbox" id="cl-autoupd" ${cfg('autoUpd') ? 'checked' : ''}></label>
                <div class="autoupd-note">При включении автообновления скрипт будет обновляться сам при появлении новой версии.</div>
              </div>
              <div class="cl-sec" style="margin:14px 6px 0">Версии</div>
              <div id="cl-verlist"></div>
            </div>

          </div>
        </div>
      </div>

      <div id="cl-win">
        <div class="cl-head" id="cl-whead">
          <div class="cl-title"><b id="cl-wtitle"></b></div>
          <div class="cl-whead-btns" id="cl-winbtns">
            <button class="cl-btnp small sec" id="cl-wselall">Выбрать всё</button>
            <button class="cl-btnp small sec" id="cl-wcopy" disabled>Копировать выбранное (0)</button>
            <button class="cl-btnp small sec" id="cl-ip-distance" title="IP-адреса будут отправлены в сервис геолокации ipwho.is">Сравнить IP (км)</button>
            <button class="cl-btnp small sec" id="cl-wall">Скачать всё</button>
            <span class="cl-x" id="cl-wclose">✕</span>
          </div>
        </div>
        <div class="cl-wbody"></div>
      </div>`;

    btn = q('#cl-btn');
    bubble = q('#cl-bubble');
    panel = q('#cl-panel');

    /* Навигация */
    qa('.cl-tab').forEach(tab => tab.onclick = () => activateTab(tab.dataset.tab));
    q('#cl-profbtn').onclick = e => { e.stopPropagation(); toggleProfileMenu(); };
    q('.cl-head .cl-x').onclick = () => togglePanel(false);
    q('#cl-wclose').onclick = () => q('#cl-win').classList.remove('open');
    q('#cl-warn-ok').onclick = closeWarn;
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (q('#cl-profile-media-modal').classList.contains('open')) return closeProfileMedia();
      if (q('#cl-auth-modal').classList.contains('open')) return closeAuthModal();
      if (panel.classList.contains('open')) togglePanel(false);
    });
    q('#cl-auth-close').onclick = closeAuthModal;
    q('#cl-auth-modal').addEventListener('click', e => { if (e.target.id === 'cl-auth-modal') closeAuthModal(); });
    q('#cl-media-close').onclick = closeProfileMedia;
    q('#cl-profile-media-modal').addEventListener('click', e => { if (e.target.id === 'cl-profile-media-modal') closeProfileMedia(); });
    qa('[data-media-tab]').forEach(tab => tab.onclick = () => {
      qa('[data-media-tab]').forEach(b => b.classList.toggle('act', b === tab));
      qa('[data-media-section]').forEach(sec => sec.classList.toggle('act', sec.dataset.mediaSection === tab.dataset.mediaTab));
      renderProfileMediaPreview();
    });
    qa('.tcard').forEach(c => c.onclick = () => showTech(c.dataset.t));
    qa('.fcard').forEach(c => c.onclick = () => showFilter(c.dataset.f));
    ui.addEventListener('click', event => {
      const techBack = event.target.closest && event.target.closest('[data-tback]');
      if (techBack) { event.preventDefault(); showTech(techBack.dataset.tback || null); return; }
      const filterBack = event.target.closest && event.target.closest('[data-back]');
      if (filterBack) { event.preventDefault(); showFilter(null); return; }
    });
    qa('.cl-mode[data-mode]').forEach(m => m.onclick = () => setPMode(m.dataset.mode));
    setPMode(pMode);

    makeDrag(q('#cl-win'), q('#cl-whead'));
    makeDrag(q('#cl-upbox'), q('#cl-upbox'));
    makeDrag(q('#cl-warn-box'), q('#cl-warn-box'));
    makeDrag(q('#cl-del-box'), q('#cl-del-box'));
    makeDrag(q('#cl-dead-box'), q('#cl-dead-box'));

    /* Главное окно: перетаскивание за шапку */
    const head = q('.cl-head');
    let pDrag = false, px = 0, py = 0, plx = 0, ply = 0;
    head.addEventListener('pointerdown', e => {
      if (e.target.closest('.cl-x') || e.target.closest('button')) return;
      pDrag = true;
      px = e.clientX; py = e.clientY;
      const r = panel.getBoundingClientRect();
      plx = r.left; ply = r.top;
      head.setPointerCapture(e.pointerId);
    });
    head.addEventListener('pointermove', e => {
      if (!pDrag) return;
      panel.style.left = clamp(plx + e.clientX - px, 0, innerWidth - panel.offsetWidth) + 'px';
      panel.style.top = clamp(ply + e.clientY - py, 0, innerHeight - panel.offsetHeight) + 'px';
    });
    head.addEventListener('pointerup', () => {
      if (!pDrag) return;
      pDrag = false;
      const r = panel.getBoundingClientRect();
      setCfg('panelPos', { x: r.left, y: r.top });
    });

    /* Кнопка запуска: Alt + тянуть - перемещение, клик - меню */
    const setBtnPos = (x, y) => {
      btn.style.left = x + 'px';
      btn.style.top = y + 'px';
      btn.style.right = 'auto';
    };
    const keepBtn = () => {
      btn.style.translate = 'none';
      btn.style.animation = 'none';
      const s = btnSize(), r = btn.getBoundingClientRect();
      setBtnPos(clamp(r.left, 0, innerWidth - s.w), clamp(r.top, 0, innerHeight - s.h));
    };
    let bDrag = false, bMoved = false, justMoved = false, sx = 0, sy = 0, bx = 0, by = 0;
    const finishButtonDrag = () => {
      if (!bDrag) return;
      bDrag = false;
      btn.classList.remove('dragging');
      if (bMoved) {
        justMoved = true;
        const r = btn.getBoundingClientRect();
        setCfg('btnPos', { x: r.left, y: r.top });
      }
    };
    btn.addEventListener('pointerdown', e => {
      if (!e.altKey || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      bDrag = true; bMoved = false;
      sx = e.clientX; sy = e.clientY;
      const r = btn.getBoundingClientRect();
      bx = r.left; by = r.top;
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      btn.classList.add('dragging');
    });
    btn.addEventListener('pointermove', e => {
      if (!bDrag || !e.altKey) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!bMoved && Math.hypot(dx, dy) < 4) return;
      bMoved = true;
      const s = btnSize();
      setBtnPos(clamp(bx + dx, 0, innerWidth - s.w), clamp(by + dy, 0, innerHeight - s.h));
      if (bubble.classList.contains('show')) placeBubble();
    });
    btn.addEventListener('pointerup', finishButtonDrag);
    btn.addEventListener('pointercancel', finishButtonDrag);
    btn.addEventListener('lostpointercapture', finishButtonDrag);
    btn.addEventListener('click', () => {
      if (justMoved) { justMoved = false; return; }
      if (!isLogged()) { openAuthModal(); return; }
      togglePanel();
    });
    window.addEventListener('keydown', e => { if (e.key === 'Alt') btn.classList.add('alt'); });
    window.addEventListener('keyup', e => { if (e.key === 'Alt') btn.classList.remove('alt'); });
    window.addEventListener('resize', () => {
      keepBtn();
      if (panel.classList.contains('open')) placePanel();
    });
    applyChar();
    const saved = cfg('btnPos');
    if (saved) setBtnPos(saved.x, saved.y);
    requestAnimationFrame(keepBtn);

    /* Вход и регистрация */
    const authMsg = s => { q('#cl-a-msg').textContent = s; };
    async function authSubmit(mode) {
      const nick = q('#cl-a-nick').value.trim();
      const pass = q('#cl-a-pass').value;
      const server = detectSiteServer() || q('#cl-a-server').value;
      if (!nick) return authMsg('Введи ник');
      const remembered = mode === 'login' && pass === '\u2022'.repeat(8) && GM_getValue('cl_remember', '') === nick.toLowerCase();
      if (!remembered && !/^[\x21-\x7E]{5,64}$/.test(pass)) return authMsg('Пароль: минимум 5 символов, без эмодзи и пробелов');
      if (mode === 'register' && !/^[A-Za-z0-9]+_[A-Za-z0-9]+$/.test(nick)) return authMsg('Ник должен быть в формате Nick_Name');
      const key = nick.toLowerCase();
      const accs = cfg('accounts');
      if (mode === 'register') {
        if (accs[key]) return authMsg('Такой ник уже зарегистрирован, нажми «Войти»');
        const salt = newSalt();
        accs[key] = { nick, salt, hash: await hashPass(pass, salt), server, position: q('#cl-a-pos').value, isDeveloper: false, vk: '', tg: '', seen: Date.now() };
        setCfg('accounts', accs);
      } else {
        const a = accs[key];
        if (!a) return authMsg('Аккаунт не найден, нажми «Создать аккаунт»');
        if (!remembered && (await hashPass(pass, a.salt)) !== a.hash) return authMsg('Неверный пароль');
        saveAcc(key, { ...(detectSiteServer() ? { server } : {}), seen: Date.now() });
      }
      persistAuthSession(key, q('#cl-a-autologin').checked);
      if (!q('#cl-a-autologin').checked) GM_setValue('cl_remember', '');
      q('#cl-a-pass').value = '';
      authMsg('');
      closeAuthModal();
      renderAuth();
      applyBg();
      syncSite(true);
      refreshUpdate();
      const acc = getAcc();
      setCfg('workStart', Date.now());
      try { sessionStorage.removeItem('cl_work_session_started'); } catch (_) {}
      showReleaseCelebration();
      startBanSync();
      reloadAdmins(false).then(() => resetHl());
      updateWorkTimer();
      activateTab('home', true);
      togglePanel(true);
    }
    q('#cl-a-login').onclick = () => authSubmit('login');
    q('#cl-a-reg').onclick = () => authSubmit('register');

    /* Поиск */
    q('#cl-p-go').onclick = startProbiv;
    q('#cl-m-go').onclick = startMech;
    q('#cl-v-go').onclick = startVirt;
    q('#cl-ip-distance').onclick = compareIpDistances;
    q('#cl-mf-open').onclick = () => { renderMechFilters(); showFilter('mechf'); };
    q('#cl-mf-back').onclick = () => showFilter('mech');
    q('#cl-mf-save').onclick = () => { saveMechFilters(); showFilter('mech'); };
    qa('.cl-stop').forEach(b => b.onclick = () => {
      if (!isBusy() || curKind !== b.dataset.kind) return;
      stopFlag = true;
      b.textContent = 'ОСТАНАВЛИВАЮ…';
      b.disabled = true;
      setMsg('Останавливаю на текущей пачке…');
    });
    qa('.cl-res').forEach(b => b.onclick = () => { if (b.dataset.id) resumeJob(b.dataset.id); });
    const pfBtn = q('#cl-pf-btn'), pfFile = q('#cl-pf-file');
    pfBtn.addEventListener('click', () => pfFile.click());
    pfFile.addEventListener('change', () => { if (pfFile.files[0]) loadResumeFile(pfFile.files[0]); pfFile.value = ''; });

    /* Окно результата: ЛКМ выделяет строку, копирование без IP */
    q('#cl-win .cl-wbody').addEventListener('click', e => {
      const playerButton = e.target.closest('.cl-player-open[data-player]');
      if (playerButton) { e.preventDefault(); e.stopPropagation(); showPlayerCard(playerButton.dataset.player); return; }
      const row = e.target.closest('.r[data-i]');
      if (!row) return;
      const i = +row.dataset.i;
      if (selSet.has(i)) selSet.delete(i); else selSet.add(i);
      row.classList.toggle('sel', selSet.has(i));
      updCopyBtn();
    });
    q('#cl-wselall').onclick = () => {
      if (!shownJob) return;
      const all = selSet.size === shownJob.rows.length;
      selSet = all ? new Set() : new Set(shownJob.rows.map(r => r.i));
      qa('.r[data-i]', q('#cl-win .cl-wbody')).forEach(r => r.classList.toggle('sel', !all));
      q('#cl-wselall').textContent = all ? 'Выбрать всё' : 'Снять выделение';
      updCopyBtn();
    };
    q('#cl-wcopy').onclick = () => {
      if (!shownJob) return;
      const rows = shownJob.rows.filter(r => selSet.has(r.i));
      copyText(rows.map(copyLine).join('\n')).then(ok => {
        q('#cl-wcopy').textContent = ok ? `Скопировано (${rows.length})` : 'Не удалось скопировать';
        setTimeout(updCopyBtn, 1500);
      });
    };
    q('#cl-wall').onclick = () => { if (shownJob) downloadShown(); };

    /* Логирование */
    q('#cl-logs').addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const job = cfg('jobs').find(j => j.id === b.dataset.id);
      if (!job) return;
      if (b.dataset.act === 'open') showJob(job);
      if (b.dataset.act === 'dl') saveText(`CustomLogs_${job.kind}_${fileDate(job.created)}.txt`, jobTxt(job, job.done ? 'готово' : 'остановлено'));
      if (b.dataset.act === 'resume') resumeJob(job.id);
      if (b.dataset.act === 'del') {
        setCfg('jobs', cfg('jobs').filter(j => j.id !== job.id));
        renderLogs();
        renderResumeBtns();
      }
    });

    /* Профиль */
    q('#cl-goacc').onclick = () => openAccount('account');
    q('#cl-av').onclick = () => openProfileMedia('avatar');
    q('#cl-profile-banner-edit').onclick = () => openProfileMedia('banner');
    q('#cl-cover').onclick = () => openProfileMedia('banner');
    q('#cl-acc-back').onclick = () => activateTab('profile');
    q('#cl-acc-nickgo').onclick = changeNick;
    q('#cl-acc-servergo').onclick = changeServer;
    q('#cl-acc-posgo').onclick = changePosition;
    q('#cl-acc-passgo').onclick = changePass;
    q('#cl-ct-save').onclick = saveContacts;
    q('#cl-logout').onclick = logout;
    q('#cl-delacc').onclick = openDel;
    q('#cl-warnoff').onchange = e => setCfg('warnOff', e.target.checked);
    q('#cl-auto-login-settings').onchange = e => {
      const enabled = e.target.checked;
      setCfg('autoLogin', enabled);
      const acc = getAcc();
      try {
        if (enabled) sessionStorage.removeItem(TAB_AUTH_KEY);
        else if (acc) sessionStorage.setItem(TAB_AUTH_KEY, acc.key);
      } catch (_) {}
      setCfg('session', acc ? acc.key : null);
      q('#cl-a-autologin').checked = enabled;
    };
    ['av', 'bn'].forEach(k => ['z', 'x', 'y'].forEach(s => {
      q(`#f${s}-${k}`).oninput = () => {
        const a = getAcc(); if (!a) return;
        const fit = { z: +q(`#fz-${k}`).value, x: +q(`#fx-${k}`).value, y: +q(`#fy-${k}`).value };
        saveAcc(a.key, k === 'av' ? { avFit: fit } : { bnFit: fit });
        renderProfile();
        renderAccountForm();
      };
    }));
    const bindCropDrag = (zoneId, kind) => {
      const zone = q(zoneId);
      if (!zone) return;
      let active = false, pointerId = null, sx = 0, sy = 0, baseX = 50, baseY = 50, lastFit = null;
      zone.style.touchAction = 'none';
      zone.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !getAcc()) return;
        const acc = getAcc();
        const fit = kind === 'av' ? fitOf(acc) : bnFitOf(acc);
        active = true; pointerId = event.pointerId; sx = event.clientX; sy = event.clientY;
        baseX = +fit.x || 50; baseY = +fit.y || 50;
        zone.setPointerCapture(pointerId);
      });
      zone.addEventListener('pointermove', event => {
        if (!active || event.pointerId !== pointerId) return;
        const rect = zone.getBoundingClientRect();
        const scale = 100 / Math.max(80, Math.min(rect.width, rect.height));
        const acc = getAcc();
        if (!acc) return;
        const current = kind === 'av' ? fitOf(acc) : bnFitOf(acc);
        const fit = { z: current.z, x: clamp(baseX - (event.clientX - sx) * scale, 0, 100), y: clamp(baseY - (event.clientY - sy) * scale, 0, 100) };
        lastFit = fit;
        if (kind === 'av') {
          const img = zone.querySelector('img');
          if (img) img.style.objectPosition = img.style.transformOrigin = `${fit.x}% ${fit.y}%`;
        } else {
          const preview = zone.id.includes('profile') ? zone.querySelector('#cl-profile-bn-preview') || zone : q('#cl-bn-prev');
          if (preview) { preview.style.backgroundPosition = `${fit.x}% ${fit.y}%`; preview.style.backgroundSize = fit.z > 1 ? `${fit.z * 100}%` : 'cover'; }
        }
        q(`#fx-${kind}`).value = fit.x; q(`#fy-${kind}`).value = fit.y;
      });
      const stop = event => {
        if (!active || (event && event.pointerId !== pointerId)) return;
        const acc = getAcc();
        if (acc && lastFit) saveAcc(acc.key, kind === 'av' ? { avFit: lastFit } : { bnFit: lastFit });
        active = false; pointerId = null; lastFit = null;
      };
      zone.addEventListener('wheel', event => {
        const acc = getAcc();
        if (!acc) return;
        event.preventDefault();
        const cur = kind === 'av' ? fitOf(acc) : bnFitOf(acc);
        saveAcc(acc.key, { [kind === 'av' ? 'avFit' : 'bnFit']: { ...cur, z: clamp(+cur.z - Math.sign(event.deltaY) * .08, 1, 3) } });
        renderAuth(); renderAccountForm(); renderProfileMediaPreview();
      }, { passive: false });
      // после перетаскивания не открываем выбор файла
      let moved = false;
      zone.addEventListener('pointerdown', e => { moved = false; zone.__s = [e.clientX, e.clientY]; });
      zone.addEventListener('pointermove', e => { if (active && zone.__s && Math.hypot(e.clientX - zone.__s[0], e.clientY - zone.__s[1]) > 4) moved = true; });
      zone.addEventListener('click', e => { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; } }, true);
      zone.addEventListener('pointerup', e => { stop(e); if (moved) { renderAuth(); renderProfileMediaPreview(); } });
      zone.addEventListener('pointerup', stop); zone.addEventListener('pointercancel', stop); zone.addEventListener('lostpointercapture', stop);
    };
    bindCropDrag('#cl-av-zone', 'av');
    bindCropDrag('#cl-bn-zone', 'bn');
    bindCropDrag('#cl-profile-av-zone', 'av');
    bindCropDrag('#cl-profile-bn-zone', 'bn');
    [['#cl-av-zone', 'avatar'], ['#cl-bn-zone', 'banner']].forEach(([sel, kind]) =>
      q(sel).addEventListener('click', e => { e.stopImmediatePropagation(); openProfileMedia(kind); }, true));
    bindUploader({
      zone: q('#cl-av-zone'), input: q('#cl-av-file'), urlInput: q('#cl-av-url'), urlBtn: q('#cl-av-urlgo'),
      pasteBtn: q('#cl-av-paste'), status: q('#cl-av-msg'), maxMB: MAX_UPLOAD_MB,
      apply: async src => { const a = getAcc(); if (a) saveAcc(a.key, { avatar: src, avFit: { z: 1, x: 50, y: 50 } }); renderAuth(); },
    });
    q('#cl-av-reset').onclick = () => {
      const a = getAcc(); if (a) saveAcc(a.key, { avatar: '', avFit: { z: 1, x: 50, y: 50 } });
      renderAuth();
      q('#cl-av-msg').textContent = 'Аватар сброшен';
    };
    bindUploader({
      zone: q('#cl-bn-zone'), input: q('#cl-bn-file'), urlInput: q('#cl-bn-url'), urlBtn: q('#cl-bn-urlgo'),
      pasteBtn: q('#cl-bn-paste'), status: q('#cl-bn-msg'), maxMB: MAX_UPLOAD_MB,
      apply: async src => { const a = getAcc(); if (a) saveAcc(a.key, { banner: src, bnFit: { z: 1, x: 50, y: 50 } }); renderAuth(); },
    });
    q('#cl-bn-reset').onclick = () => {
      const a = getAcc(); if (a) saveAcc(a.key, { banner: '', bnFit: { z: 1, x: 50, y: 50 } });
      renderAuth();
      q('#cl-bn-msg').textContent = 'Баннер сброшен';
    };
    bindUploader({
      zone: q('#cl-profile-av-zone'), input: q('#cl-profile-av-file'), urlInput: q('#cl-profile-av-url'), urlBtn: q('#cl-profile-av-urlgo'),
      pasteBtn: q('#cl-profile-av-paste'), status: q('#cl-profile-av-msg'), maxMB: MAX_UPLOAD_MB,
      apply: async src => { const a = getAcc(); if (a) saveAcc(a.key, { avatar: src, avFit: { z: 1, x: 50, y: 50 } }); renderAuth(); renderProfileMediaPreview(); }
    });
    bindUploader({
      zone: q('#cl-profile-bn-zone'), input: q('#cl-profile-bn-file'), urlInput: q('#cl-profile-bn-url'), urlBtn: q('#cl-profile-bn-urlgo'),
      pasteBtn: q('#cl-profile-bn-paste'), status: q('#cl-profile-bn-msg'), maxMB: MAX_UPLOAD_MB,
      apply: async src => { const a = getAcc(); if (a) saveAcc(a.key, { banner: src, bnFit: { z: 1, x: 50, y: 50 } }); renderAuth(); renderProfileMediaPreview(); }
    });
    q('#cl-profile-av-reset').onclick = () => { const a = getAcc(); if (a) saveAcc(a.key, { avatar: '', avFit: { z: 1, x: 50, y: 50 } }); renderAuth(); renderProfileMediaPreview(); q('#cl-profile-av-msg').textContent = 'Аватар сброшен'; };
    q('#cl-profile-bn-reset').onclick = () => { const a = getAcc(); if (a) saveAcc(a.key, { banner: '', bnFit: { z: 1, x: 50, y: 50 } }); renderAuth(); renderProfileMediaPreview(); q('#cl-profile-bn-msg').textContent = 'Баннер сброшен'; };

    /* Удаление аккаунта */
    const delBox = q('#cl-del');
    delBox.addEventListener('click', e => {
      const b = e.target.closest('button[data-d]');
      if (!b) return;
      const act = b.dataset.d;
      if (act === 'cancel' || act === 'close') return delBox.classList.remove('open');
      if (act === 'next') { delBox.dataset.step = String(+delBox.dataset.step + 1); return renderDel(); }
      if (act === 'del-no') return performDelete(false);
      if (act === 'del-yes') return performDelete(true);
    });

    /* Настройки логов */
    qa('.cl-banner-r').forEach(r => r.onchange = () => {
      setCfg('banner', r.value);
      applyBg(); renderBgPreview();
      q('#cl-bg-msg').textContent = (r.value === 'custom' && !cfg('bgUrl')) ? 'Сначала вставь свою картинку или gif' : '';
    });
    bindBgField({
      inp: q('#cl-bg-in'), file: q('#cl-bg-file'), pick: q('#cl-bg-pick'), msg: q('#cl-bg-msg'),
      urlK: 'bgUrl', prevK: 'bgPrev',
      onApply: () => { setCfg('banner', 'custom'); applyBg(); renderBgPreview(); },
    });
    q('#cl-bg-reset').onclick = () => {
      resetBg('bgUrl', 'bgPrev');
      applyBg(); renderBgPreview();
      q('#cl-bg-msg').textContent = 'Картинка сброшена, её можно восстановить';
    };
    q('#cl-bg-restore').onclick = () => {
      if (!restoreBg('bgUrl', 'bgPrev')) return;
      setCfg('banner', 'custom');
      applyBg(); renderBgPreview();
      q('#cl-bg-msg').textContent = 'Картинка восстановлена';
    };
    bindRange('cl-blur', ' px', v => { setCfg('blur', v); applyBg(); });
    q('#cl-ipb').onchange = e => { setCfg('ipHide', e.target.checked); syncSite(true); };
    q('#cl-moneyb').onchange = e => { setCfg('moneyHide', e.target.checked); syncSite(true); };
    q('#cl-dateb').onchange = e => { setCfg('dateHide', e.target.checked); syncSite(true); };
    qa('input[name="cl-per"]').forEach(r => r.onchange = () => setCfg('perReq', +r.value));
    q('#cl-cd-in').onchange = e => {
      const v = Number(String(e.target.value).replace(',', '.'));
      setCfg('cd', v >= CD_MIN && v <= CD_MAX ? v : CD_DEF);
      e.target.value = cdSec();
    };
    q('#cl-savelogs').onchange = e => setCfg('saveLogs', e.target.checked);
    q('#cl-savefile').onchange = e => setCfg('saveFile', e.target.checked);
    q('#cl-allowdl').onchange = e => {
      const on = e.target.checked;
      setCfg('allowDl', on);
      // При общем сохранении отдельные тумблеры выключаются; файлы всё равно сохраняются
      if (on) { setCfg('saveLogs', false); setCfg('saveFile', false); }
      syncSettingsUI();
    };
    qa('input[name="cl-lim"]').forEach(r => r.onchange = () => { setCfg('limit', +r.value); applyLimit(); });
    q('#cl-limon').onchange = e => { setCfg('limitOn', e.target.checked); applyLimit(); };
    q('#cl-reset-logs').onclick = resetLogsSettings;

    /* Кастомизация */
    const custSec = q('#t-s-cust');
    custSec.addEventListener('click', e => {
      const c = e.target.closest('.th-c[data-c]');
      if (c) { setThemePart(c.dataset.key, c.dataset.slot, c.dataset.c); renderThemeSecs(); return; }
      const r = e.target.closest('.th-reset');
      if (r) { saveTheme({ [r.dataset.key]: { ...DEF_THEME[r.dataset.key] } }); renderThemeSecs(); }
    });
    custSec.addEventListener('input', e => {
      if (!e.target.classList.contains('th-picker')) return;
      setThemePart(e.target.dataset.key, e.target.dataset.slot, e.target.value);
      e.target.closest('label').style.background = e.target.value;
    });
    custSec.addEventListener('change', e => {
      if (e.target.classList.contains('th-picker')) return renderThemeSecs();
      if (!e.target.classList.contains('th-grad')) return;
      const key = e.target.dataset.key;
      saveTheme({ [key]: { ...getTheme()[key], g: e.target.checked } });
      renderThemeSecs();
    });
    q('#cl-stock').onclick = () => { saveTheme(STOCK_THEME); renderThemeSecs(); };
    bindBgField({
      inp: q('#cl-mb-in'), file: q('#cl-mb-file'), pick: q('#cl-mb-pick'), msg: q('#cl-mb-msg'),
      urlK: 'menuBg', prevK: 'menuBgPrev',
      onApply: () => { applyMenuBg(); renderMenuBgBtns(); renderProfile(); renderThemeSecs(); },
    });
    q('#cl-mb-reset').onclick = () => {
      resetBg('menuBg', 'menuBgPrev'); applyMenuBg(); renderMenuBgBtns(); renderProfile(); renderThemeSecs();
      q('#cl-mb-msg').textContent = 'Фон меню сброшен, его можно восстановить';
    };
    q('#cl-mb-restore').onclick = () => {
      if (restoreBg('menuBg', 'menuBgPrev')) {
        applyMenuBg(); renderMenuBgBtns(); renderProfile(); renderThemeSecs();
        q('#cl-mb-msg').textContent = 'Фон меню восстановлен';
      }
    };

    /* Старые эффекты персонажей удалены; размер аватара кнопки сохранён. */
    qa('.cl-size').forEach(group => group.onclick = e => {
      const b = e.target.closest('[data-size]');
      if (!b) return;
      setCfg('btnScale', +b.dataset.size);
      applyChar(); placePanel();
      qa('.cl-size button').forEach(x => x.classList.toggle('act', x.dataset.size === b.dataset.size));
    });
    qa('[data-zoom]').forEach(el => el.addEventListener('input', () => {
      const acc = getAcc();
      if (!acc) return;
      const av = el.dataset.zoom === 'av';
      saveAcc(acc.key, { [av ? 'avFit' : 'bnFit']: { ...(av ? fitOf(acc) : bnFitOf(acc)), z: +el.value } });
      renderAuth(); renderProfileMediaPreview();
    }));
    qa('[data-open-media]').forEach(b => b.onclick = () => openProfileMedia(b.dataset.openMedia));

    /* Анимация меню отключена; звёзды остаются только фоновым эффектом. */
    q('#cl-notify-test').onclick = () => notify('Проверка связи', 'Так выглядят уведомления CustomLogs.');
    q('#cl-notify-enabled').onchange = e => { const n = { ...(cfg('notify') || DEF.notify), enabled: e.target.checked }; setCfg('notify', n); applyNotifySettings(); };
    q('#cl-notify-side').onchange = e => { const n = { ...(cfg('notify') || DEF.notify), side: e.target.value }; setCfg('notify', n); applyNotifySettings(); };
    q('#cl-notify-style').onchange = e => { const n = { ...(cfg('notify') || DEF.notify), style: e.target.value }; setCfg('notify', n); applyNotifySettings(); };
    bindRange('cl-notify-duration', ' сек', v => { setCfg('notify', { ...(cfg('notify') || DEF.notify), duration: v }); });
    q('#cl-release-close').onclick = () => q('#cl-release').classList.remove('open');
    q('#cl-reset-script').onclick = resetScriptSettings;

    /* О скрипте */
    q('#cl-upd-check').onclick = () => checkUpdate(true);
    q('#cl-upd-dl').onclick = () => window.open(UPDATE_URL, '_blank');
    q('#cl-autoupd').onchange = e => setCfg('autoUpd', e.target.checked);
    renderVersions();

    renderHomeStars();
    setCfg('fx', { ...(cfg('fx') || DEF.fx), type: 'off' });
    applyNotifySettings();
    syncSettingsUI();
    renderMechFilters();
    applyMenuBg();
    renderAuth();
  }
/* =========================================================
     КОПИРОВАНИЕ И ОКНА РЕЗУЛЬТАТОВ
     ========================================================= */
  // Строка для копирования: дата и текст, IP-адреса убираются
  function copyLine(r) {
    const text = String(r.a).replace(IP_RE, '').replace(/\s+/g, ' ').trim();
    return `${r.t} | ${text}`;
  }
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  }
  function updCopyBtn() {
    const b = q('#cl-wcopy');
    if (!b) return;
    b.textContent = `Копировать выбранное (${selSet.size})`;
    b.disabled = !selSet.size;
  }
  function showWin(title, html, job) {
    shownJob = job || null;
    selSet = new Set();
    q('#cl-wtitle').textContent = title;
    q('#cl-win .cl-wbody').innerHTML = html;
    q('#cl-winbtns').style.display = job ? '' : 'none';
    const distanceButton = q('#cl-ip-distance');
    if (distanceButton) distanceButton.disabled = !job || !job.rows.some(row => ((row.ips || []).length || (String(row.a || '').match(IP_RE) || []).length));
    q('#cl-wselall').textContent = 'Выбрать всё';
    updCopyBtn();
    q('#cl-win').classList.add('open');
  }
  function showJob(job) {
    job.rows.forEach((r, i) => { r.i = i; });
    buildSimilarAccountIndex(job);
    resetHl();
    const title = `${KIND_TITLE[job.kind] || 'Логи'}: ${job.title}` + (job.done ? '' : ' (не завершено)');
    const found = `<div class="found">Найдено строк: ${job.rows.length}<span>просмотрено строк: ${job.scanned || 0}</span></div>`;
    const note = job.rows.length > MAX_RENDER
      ? `<div class="note">Показаны первые ${MAX_RENDER} строк из ${job.rows.length}. Полный список скачивается кнопкой «Скачать всё».</div>` : '';
    let body;
    if (job.kind === 'probiv') body = renderProbivHtml(job);
    else if (job.kind === 'mech') body = renderMechHtml(job) || '<div class="info">Подозрительных действий не найдено</div>';
    else if (job.kind === 'bans') body = rowsHtml(job.rows) || '<div class="info">Банов за период нет</div>';
    else body = renderVirtHtml(job);
    showWin(title, found + note + body, job);
  }
  const GEO_CACHE_KEY = 'cl_ip_geo_cache_v1';
  let GEO_CACHE = GM_getValue(GEO_CACHE_KEY, {}) || {};
  let IPINFO_CACHE = GM_getValue(IPINFO_CACHE_KEY, {}) || {};
  function ipInfoRequest(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET', url, timeout: 5000,
        onload: response => {
          try {
            const data = JSON.parse(response.responseText || '{}');
            if (response.status < 200 || response.status >= 300 || data.error || data.error_message)
              throw new Error(data.error?.message || data.error_message || `HTTP ${response.status}`);
            resolve(data);
          } catch (error) { reject(error); }
        },
        onerror: () => reject(new Error('нет связи с IPinfo')),
        ontimeout: () => reject(new Error('тайм-аут IPinfo')),
      });
    });
  }
  async function lookupIpInfo(ip) {
    const cached = IPINFO_CACHE[ip];
    if (cached && cached.at && Date.now() - cached.at < IPINFO_CACHE_TTL) return cached.data;
    let data = null;
    // Legacy endpoint may provide city and coordinates when the token's plan permits it.
    try {
      const legacy = await ipInfoRequest(`https://ipinfo.io/${encodeURIComponent(ip)}/json?token=${encodeURIComponent(IPINFO_TOKEN)}`);
      const loc = String(legacy.loc || '').split(',').map(Number);
      const lat = loc.length === 2 ? loc[0] : NaN;
      const lon = loc.length === 2 ? loc[1] : NaN;
      data = {
        country: legacy.country || '', country_code: legacy.country || '', city: legacy.city || '', region: legacy.region || '',
        lat: Number.isFinite(lat) ? lat : null, lon: Number.isFinite(lon) ? lon : null,
        asn: legacy.asn || ((String(legacy.org || '').match(/AS\d+/) || [])[0] || ''),
        as_name: legacy.as_name || legacy.org || '', source: 'IPinfo',
      };
    } catch (_) { /* Lite endpoint below is the intended fallback for Lite tokens. */ }
    if (!data || (!data.country && !data.country_code && !data.asn)) {
      const lite = await ipInfoRequest(`https://api.ipinfo.io/lite/${encodeURIComponent(ip)}?token=${encodeURIComponent(IPINFO_TOKEN)}`);
      data = {
        country: lite.country || '', country_code: lite.country_code || '', city: '', region: '', lat: null, lon: null,
        asn: lite.asn || '', as_name: lite.as_name || lite.as_domain || '', source: 'IPinfo Lite',
      };
    }
    IPINFO_CACHE[ip] = { at: Date.now(), data };
    GM_setValue(IPINFO_CACHE_KEY, IPINFO_CACHE);
    return data;
  }
  async function lookupIpGeo(ip) {
    let ipinfo = null;
    let ipinfoError = '';
    try { ipinfo = await lookupIpInfo(ip); }
    catch (error) { ipinfoError = error.message || 'ошибка IPinfo'; }
    if (ipinfo && Number.isFinite(ipinfo.lat) && Number.isFinite(ipinfo.lon)) {
      const result = { lat: ipinfo.lat, lon: ipinfo.lon, city: ipinfo.city || '', region: ipinfo.region || '', country: ipinfo.country || ipinfo.country_code || '', ipinfo };
      GEO_CACHE[ip] = result; GM_setValue(GEO_CACHE_KEY, GEO_CACHE); return result;
    }
    if (GEO_CACHE[ip]) return { ...GEO_CACHE[ip], ipinfo, ipinfoError };
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET', url: `https://ipwho.is/${encodeURIComponent(ip)}`, timeout: 9000,
        onload: response => {
          try {
            const data = JSON.parse(response.responseText || '{}');
            if (response.status !== 200 || data.success === false || !Number.isFinite(+data.latitude) || !Number.isFinite(+data.longitude))
              throw new Error(data.message || `HTTP ${response.status}`);
            const result = { lat: +data.latitude, lon: +data.longitude, city: data.city || '', region: data.region || '', country: data.country || '', ipinfo, ipinfoError };
            GEO_CACHE[ip] = result;
            GM_setValue(GEO_CACHE_KEY, GEO_CACHE);
            resolve(result);
          } catch (error) { reject(error); }
        },
        onerror: () => reject(new Error('нет связи с сервисом геолокации')),
        ontimeout: () => reject(new Error('тайм-аут геолокации')),
      });
    });
  }
  function distanceKm(a, b) {
    const rad = value => value * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }
  async function compareIpDistances() {
    if (!shownJob) return;
    const ips = [...new Set(shownJob.rows.flatMap(row => [...(row.ips || []), ...(String(row.a || '').match(IP_RE) || [])]))].slice(0, 20);
    const body = q('#cl-win .cl-wbody');
    let panelBox = body.querySelector('.cl-ip-distance-panel');
    if (!panelBox) { panelBox = document.createElement('div'); panelBox.className = 'cl-ip-distance-panel'; body.prepend(panelBox); }
    if (ips.length < 2) { panelBox.innerHTML = '<b>Недостаточно адресов</b><p>Для сравнения нужно минимум два разных IP в результатах.</p>'; return; }
    if (!window.confirm('Для поиска IP-данных адреса будут отправлены в IPinfo, а при отсутствии координат - в ipwho.is. Продолжить?')) return;
    panelBox.innerHTML = '<b>Определяю примерные координаты IP…</b><p>Будут обработаны первые 20 уникальных адресов. Скрытие IP в таблице не влияет на исходные данные.</p>';
    const results = [];
    for (let i = 0; i < ips.length; i += 4) {
      const batch = await Promise.all(ips.slice(i, i + 4).map(async ip => {
        try { return { ip, geo: await lookupIpGeo(ip) }; }
        catch (error) { return { ip, error: error.message }; }
      }));
      results.push(...batch);
      panelBox.innerHTML = `<b>Обработано IP: ${Math.min(i + 4, ips.length)} из ${ips.length}</b><p>Запросы выполняются небольшими параллельными группами, чтобы не перегружать сервисы.</p>`;
    }
    const valid = results.filter(result => result.geo);
    if (valid.length < 2) { panelBox.innerHTML = '<b>Не удалось сравнить IP</b><p>Сервис не определил местоположение как минимум двух адресов.</p>'; return; }
    const base = valid[0];
    const place = geo => [geo.city, geo.region, geo.country].filter(Boolean).join(', ') || 'местоположение не указано';
    const rows = valid.slice(1).map(item => { const km = Math.round(distanceKm(base.geo, item.geo)); const tone = km <= 150 ? 'good' : km >= 250 && km <= 350 ? 'mid' : km > 400 ? 'bad' : ''; const info = item.geo.ipinfo; const meta = info ? [info.country || info.country_code, info.asn, info.as_name].filter(Boolean).join(' · ') : 'IPinfo не вернул данные'; return `<div class="cl-ip-distance-row ${tone}">${esc(item.ip)} · ${esc(place(item.geo))} - <b>${km.toLocaleString('ru-RU')} км</b><small class="cl-ipinfo-meta">IPinfo: ${esc(meta)}</small></div>`; }).join('');
    const errors = results.filter(result => result.error).map(result => `${result.ip}: ${result.error}`).join('; ');
    panelBox.innerHTML = `<b>Примерное расстояние между IP</b><p>Точка отсчёта: ${esc(base.ip)} · ${esc(place(base.geo))}</p>${rows}` +
      (errors ? `<p>Не удалось определить: ${esc(errors)}</p>` : '') +
      `<p>IPinfo обработал данные для ${valid.filter(item => item.geo.ipinfo).length} из ${valid.length} адресов. Координаты: IPinfo, если доступны по тарифу; иначе резервный источник ipwho.is.</p><p>Это расстояние между примерными геолокациями IP, а не между устройствами. VPN, мобильные сети и провайдеры могут сильно влиять на результат.</p><p>IP-данные предоставлены <a href="https://ipinfo.io" target="_blank" rel="noopener">IPinfo</a>.</p>`;
  }
  function rowsHtml(list) {
    return list.slice(0, MAX_RENDER).map(r => {
      const raw = String(r.a || '');
      const nick = r.who || whoOf(raw);
      return rowHtml(r.t, rowText(raw), r.i, nick && nick !== '?' ? nick : '');
    }).join('');
  }
  const rowText = text => hl(text);
  function rowHtml(date, html, i, nick = '') {
    const button = nick ? `<button class="cl-player-open" type="button" data-player="${esc(nick)}" title="Информация об аккаунте">♙</button>` : '';
    return `<div class="r sel-able" data-i="${i}">${button}<span class="d">${esc(date)}</span><span class="t">${html}</span></div>`;
  }
  function showPlayerCard(nick) {
    if (!shownJob || !nick) return;
    const matches = shownJob.rows.filter(row => String(row.who || whoOf(row.a || '')).toLowerCase() === nick.toLowerCase());
    const ips = [...new Set(matches.flatMap(row => [...(row.ips || []), ...(String(row.a || '').match(IP_RE) || [])]))];
    const mails = [...new Set(matches.flatMap(row => (String(row.a || '').match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig) || [])))];
    const money = matches.map(row => parseMoney(String(row.a || ''))).filter(Boolean);
    const body = q('#cl-win .cl-wbody');
    let card = body.querySelector('.cl-player-card');
    if (!card) { card = document.createElement('div'); card.className = 'cl-player-card'; body.prepend(card); }
    card.innerHTML = `<b>Аккаунт: ${esc(nick)}</b><p>Строк в этой проверке: ${matches.length}</p><p>IP: ${ips.length ? esc(ips.join(', ')) : 'не найдены'}</p><p>Почты: ${mails.length ? esc(mails.join(', ')) : 'не найдены'}</p><p>Упоминания сумм: ${money.length ? money.map(v => esc(String(v))).join(', ') : 'не найдены'}</p><p>Данные собраны только из текущего результата логов; это не полный профиль аккаунта.</p>`;
  }
  function renderProbivHtml(job) {
    return rowsHtml(job.rows) || '<div class="info">Ничего не найдено</div>';
  }
  function renderMechHtml(job) {
    const by = c => job.rows.filter(r => r.cat === c);
    const parts = [];
    for (const [cat, title] of [['trans', 'Переводы'], ['auto', 'Продажа авто'], ['biz', 'Продажа бизнеса'], ['acc', 'Продажа аксессуаров']]) {
      const list = by(cat);
      parts.push(`<div class="sec">${esc(title)}<i>${list.length}</i></div>`);
      parts.push(rowsHtml(list));
    }
    return parts.join('');
  }
  function renderVirtHtml(job) {
    const earned = job.rows.filter(r => r.sign === '+').reduce((s, r) => s + r.amt, 0);
    const spent = job.rows.filter(r => r.sign === '-').reduce((s, r) => s + r.amt, 0);
    const ops = [...job.rows].sort((x, y) => (x.t < y.t ? 1 : x.t > y.t ? -1 : 0));
    const sum = `<div class="sum">
      <div><span>Заработал</span><b class="earn">${fmtPlain(earned)}</b></div>
      <div><span>Потратил</span><b class="spend">${fmtPlain(spent)}</b></div>
      <div><span>Разница</span><b class="diff">${earned - spent >= 0 ? '+' : ''}${fmtPlain(earned - spent)}</b></div></div>`;
    // Суммы в таблице показываются всегда: скрытие денег работает только на сайте
    const list = ops.slice(0, MAX_RENDER).map(o => rowHtml(o.t,
      `${rowText(o.a)}<span class="${o.sign === '+' ? 'plus' : 'minus'}">${o.sign === '+' ? '+' : '−'}${fmtPlain(o.amt)}</span>`, o.i, o.who || whoOf(o.a || ''))).join('');
    return sum + `<div class="sec">Операции с деньгами<i>${ops.length}</i></div>` + (list || '<div class="info">Операций с деньгами за период не найдено</div>');
  }
  function downloadShown() {
    if (!shownJob) return;
    const status = shownJob.done ? 'готово' : 'остановлено';
    saveText(`CustomLogs_${shownJob.kind}_${fileDate(shownJob.created)}.txt`, jobTxt(shownJob, status));
  }

  /* =========================================================
     АДМИНИСТРАЦИЯ: списки по серверам
     ========================================================= */
  // Одна строка: ник (+ сердечко для женского ника) [короткое имя] - должность цветом
  function parseAdminGroups(html, postId) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const first = postId === '1144' || postId === 'first';
    const selectors = first ? [] : [
      `#js-post-${postId} .bbWrapper`, `#post-${postId} .bbWrapper`,
      `[data-content="post-${postId}"] .bbWrapper`, `[data-lb-id="post-${postId}"] .bbWrapper`,
      `article[id*="${postId}"] .bbWrapper`, `[id$="${postId}"] .bbWrapper`,
      `#js-post-${postId}`, `#post-${postId}`,
    ];
    let body = null;
    for (const selector of selectors) { body = doc.querySelector(selector); if (body) break; }
    if (!body) {
      const posts = [...doc.querySelectorAll('.message--post, article[id*="post-"], [data-content*="post-"]')];
      const target = posts.find(el => (el.id || '').includes(postId) || (el.getAttribute('data-content') || '').includes(postId)
        || !!el.querySelector(`a[href*="post-${postId}"], a[href*="#${postId}"]`));
      body = target ? (target.querySelector('.bbWrapper') || target) : null;
    }
    if (!body && first) body = doc.querySelector('.message--post .bbWrapper') || doc.querySelector('.bbWrapper');
    if (!body) return [];
    // У отсоединённого документа нет innerText: переносы строк добавляем сами
    body.querySelectorAll('br,div,p,li,tr,h1,h2,h3,h4').forEach(el => el.after(doc.createTextNode('\n')));

    const found = [];
    const add = (nick, short, position) => {
      nick = String(nick || '').trim();
      short = String(short || '').trim();
      position = String(position || '').replace(/\s+/g, ' ').trim();
      if (!/^[A-Za-z][A-Za-z0-9_.-]{2,}$/.test(nick) || !position || position.length > 140) return;
      if (!short) short = nick.split(/[_.-]/)[0];
      if (found.some(x => x[0].toLowerCase() === nick.toLowerCase())) return;
      found.push([nick, short, position]);
    };
    body.querySelectorAll('tr').forEach(tr => {
      const cells = [...tr.querySelectorAll('th,td')].map(c => (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (cells.length >= 3) add(cells[0], cells[1], cells.slice(2).join(' - '));
      else if (cells.length === 2) {
        const m = cells[0].match(/^([A-Za-z][A-Za-z0-9_.-]{2,})\s*\[([^\]]{1,30})\]$/);
        if (m) add(m[1], m[2], cells[1]);
        else if (/^[A-Za-z][A-Za-z0-9_.-]{2,}$/.test(cells[0]) && /админ|куратор|хелпер|следящ|помощник|руковод|модератор|га|event|гс\b|згс/i.test(cells[1])) add(cells[0], '', cells[1]);
      }
    });
    const text = (body.innerText || body.textContent || '').replace(/\u00a0/g, ' ').replace(/\r/g, '\n');
    const patterns = [
      /([A-Za-z][A-Za-z0-9_.-]{2,})\s*\[\s*([^\]\n]{1,30})\s*\]\s*(?:[—–-]|:)\s*([^\n\r]{2,140})/g,
      /([A-Za-z][A-Za-z0-9_.-]{2,})\s*[—–-]\s*([^\n\r]{2,60})\s*[—–-]\s*([^\n\r]{2,100})/g,
      /^[\s•·*\-]*([A-Za-z][A-Za-z0-9_.-]{2,})\s*[—–:：]\s*([^\n\r]{2,140})$/gm,
    ];
    patterns.forEach((re, index) => {
      let m;
      while ((m = re.exec(text))) {
        if (index === 0) add(m[1], m[2], m[3]);
        else if (index === 1) add(m[1], '', `${m[2]} - ${m[3]}`);
        else if (/админ|куратор|хелпер|следящ|помощник|руковод|модератор|га|event|гс\b|згс/i.test(m[2])) add(m[1], '', m[2]);
      }
    });
    if (!found.length) {
      body.querySelectorAll('li,p').forEach(el => {
        const line = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
        const m = line.match(/^([A-Za-z][A-Za-z0-9_.-]{2,})\s*\[([^\]]{1,30})\]\s*(?:[—–-]|:)\s*(.{2,140})$/);
        if (m) add(m[1], m[2], m[3]);
      });
    }
    if (!found.length) {
      // Запасной разбор: строка с Nick_Name, должность берём из строки или из заголовка выше
      const POS = /админ|куратор|хелпер|следящ|помощник|руковод|модератор|заместитель|\bз?га\b|гс\b/i;
      let head = 'Администратор';
      (body.textContent || '').split('\n').forEach(raw => {
        const line = raw.replace(/[\u00a0\u200b]/g, ' ').replace(/\s+/g, ' ').trim();
        const m = line.match(/\b([A-Z][A-Za-z0-9]*_[A-Z][A-Za-z0-9]*)\b/);
        if (!m) { if (line.length < 80 && POS.test(line)) head = line.replace(/[:\-—–]+$/, '').trim(); return; }
        const rest = line.slice(m.index + m[1].length).replace(/^[\s\[\]|:—–-]+/, '').trim();
        add(m[1], '', POS.test(rest) ? rest.slice(0, 120) : head);
      });
    }
    if (!found.length) return [];
    const grouped = new Map();
    found.forEach(person => {
      const title = person[2];
      const key = title.toLocaleLowerCase('ru');
      if (!grouped.has(key)) grouped.set(key, { title, people: [] });
      grouped.get(key).people.push(person);
    });
    return [...grouped.values()];
  }

  const adminLoads = {};
  async function reloadAdmins(manual = false) {
    const serverId = String(getAcc()?.server || detectSiteServer() || '501');
    const source = ADMIN_FORUM_POSTS.find(item => item.id === serverId);
    if (!source) return 0;
    const saved = (cfg('adminServers') || {})[serverId];
    const at = +GM_getValue('cl_admin_at_' + serverId, 0);
    if (!manual && saved && saved.length && Date.now() - at < 6 * 3600000) return saved.length;
    if (!adminLoads[serverId]) adminLoads[serverId] = (async () => {
      try {
        const groups = parseAdminGroups(await fetchPage2(source.url), source.postId);
        if (!groups.length) return 0;
        setCfg('adminServers', { ...(cfg('adminServers') || {}), [serverId]: groups });
        GM_setValue('cl_admin_at_' + serverId, Date.now());
        resetHl();
        syncSite(false);
        return groups.reduce((sum, group) => sum + (group.people || []).length, 0);
      } catch (error) {
        console.warn('[CustomLogs] Не удалось обновить список администрации:', error);
        return 0;
      } finally { delete adminLoads[serverId]; }
    })();
    return adminLoads[serverId];
  }
  function fetchPage2(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET', url, nocache: true, timeout: 25000, anonymous: false, withCredentials: true,
        onload: response => response.status === 200 ? resolve(response.responseText) : reject(new Error('HTTP ' + response.status)),
        onerror: () => reject(new Error('нет связи с форумом')),
        ontimeout: () => reject(new Error('время ожидания форума истекло')),
      });
    });
  }

  /* =========================================================
     ЛОГИРОВАНИЕ
     ========================================================= */
  function renderLogs() {
    const list = cfg('jobs').slice().sort((a, b) => (b.created || 0) - (a.created || 0));
    q('#cl-logs').innerHTML = list.length ? list.map(j => `
      <div class="job">
        <div class="jdate">${esc(dateTimeRu(j.created))}<span class="job-kind">${esc(KIND_TITLE[j.kind] || j.kind || 'Проверка')}</span></div>
        <div class="job-main"><b>${esc(j.title)}</b>
          <span>${j.done ? 'готово' : 'остановлено'} · строк: ${j.rows.length} · просмотрено: ${j.scanned || 0}</span></div>
        <div class="job-act">
          <button class="cl-btnp small sec" data-act="open" data-id="${j.id}">Открыть</button>
          <button class="cl-btnp small sec" data-act="dl" data-id="${j.id}">Скачать</button>
          ${j.done ? '' : `<button class="cl-btnp small" data-act="resume" data-id="${j.id}">Продолжить</button>`}
          <button class="cl-btnp small sec danger" data-act="del" data-id="${j.id}">Удалить</button>
        </div>
      </div>`).join('')
      : '<div class="info">Здесь появятся все сохранённые проверки. Тип проверки будет указан рядом с датой.</div>';
  }
  function pausedFor(kind) { return cfg('jobs').find(j => j.kind === kind && !j.done) || null; }
  // «Продолжить» и «Продолжить из файла» видны только если проверка остановлена или сломалась
  function renderResumeBtns() {
    qa('.cl-res').forEach(b => {
      const j = pausedFor(b.dataset.kind);
      b.classList.toggle('on', !isBusy() && !!j);
      b.dataset.id = j ? j.id : '';
    });
    const pf = q('#cl-pf-btn');
    if (pf) pf.classList.toggle('on', !isBusy() && !!pausedFor('probiv'));
  }
  function setStop(kind, on) {
    qa(`.cl-stop[data-kind="${kind}"]`).forEach(b => {
      b.classList.toggle('on', on);
      b.disabled = false;
      b.textContent = 'СТОП';
    });
  }
  function gate() {
    if (!isLogged()) return 'Сначала войди в аккаунт';
    if (updState().dead) return 'Скрипт не обновлён: обнови его в настройках скрипта';
    return '';
  }
  const msgFor = (kind, text) => { const el = q(MSG_ID[kind]); if (el) el.textContent = text; };
  const setMsg = text => msgFor(curKind, text);
  function gateOk(kind) {
    const g = gate();
    if (g) { msgFor(kind, g); return false; }
    return true;
  }
  function makeJob(kind, title, params, from, to) {
    return {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      kind, title, params, from, to, cursor: to,
      boundSeen: [], rows: [], pages: 0, scanned: 0, done: false, created: Date.now(),
      errors: [], spent: 0,
    };
  }
  function saveJob(job) {
    let list = cfg('jobs').filter(j => j.id !== job.id);
    const dropFinished = job.done && !logOn() && pcOn();
    if (!dropFinished) list.unshift(job);
    setCfg('jobs', list.slice(0, JOBS_CAP));
  }

  // Одна пачка. При 409/429/503 или обрыве сети ждём 5 минут и повторяем, прогресс не теряется
  function siteServer(own) {
    const name = serverName(String(own)).replace(/\s*\(.*\)/, '').toLowerCase();
    const opt = name && [...document.querySelectorAll('select[name="server_number"] option')].find(o => o.textContent.toLowerCase().includes(name));
    return opt ? opt.value : String(own);
  }
  async function fetchPage(acc, job, per) {
    const p = new URLSearchParams();
    p.set('server_number', siteServer(acc.server));
    p.set('min_period', job.from);
    p.set('max_period', job.cursor);
    p.set('limit', String(per));
    p.set('sort', 'desc');
    if (job.params.nick) p.set('player', job.params.nick);
    if (job.params.type) p.append('type[]', job.params.type);
    let waits = 0;
    for (;;) {
      if (stopFlag) return null;
      let res = null;
      try {
        res = await fetch(`${location.pathname}?${p.toString()}`, { credentials: 'same-origin' });
      } catch (e) {
        res = { status: 0, ok: false };
      }
      if (res.status === 0 || res.status === 409 || res.status === 429 || res.status === 503) {
        if (++waits > MAX_WAITS) throw new Error(`сайт не отдаёт логи (HTTP ${res.status || 'нет связи'}), ждали ${MAX_WAITS} раз по 5 минут`);
        const stamp = dateTimeRu(Date.now());
        (job.errors ||= []).push(`${stamp} HTTP ${res.status || 'нет связи'}, пауза 5 мин (${waits}/${MAX_WAITS})`);
        setMsg(`Сайт попросил подождать (HTTP ${res.status || 'нет связи'}). Жду 5 минут, попытка ${waits}/${MAX_WAITS}…`);
        await pause(WAIT_MS);
        continue;
      }
      if (res.status === 403) throw new Error('сайт отказал в доступе (HTTP 403)');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const html = await res.text();
      if (!/<table/i.test(html) && /двухфакторн/i.test(html)) throw new Error('сайт попросил двухфакторный код');
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return [...doc.querySelectorAll('table tbody tr')]
        .map(tr => {
          const tds = [...tr.children];
          return {
            time: (tds[0] ? tds[0].textContent : '').replace(/\s+/g, ' ').trim(),
            action: (tds[1] ? tds[1].textContent : '').replace(/\s+/g, ' ').trim(),
            full: tr.textContent.replace(/\s+/g, ' ').trim(),
          };
        })
        .filter(r => r.full);
    }
  }

  function probivMatch(P, r) {
    const low = r.full.toLowerCase();
    if (P.nick && !low.includes(P.nick.toLowerCase())) return [];
    if (P.kws.length && !fuzzyHit(low, P.kws)) return [];
    return [{ t: r.time, a: r.action, ips: r.full.match(IP_RE) || [] }];
  }
  function virtMatch(P, r) {
    const a = r.action;
    if (whoOf(a).toLowerCase() !== P.nick.toLowerCase()) return [];
    if (/комисси/i.test(a)) return [];
    const amt = parseMoney(a);
    if (!amt) return [];
    if (SPEND_RE.test(a)) return [{ t: r.time, a, amt, sign: '-', ips: r.full.match(IP_RE) || [] }];
    if (EARN_RE.test(a)) return [{ t: r.time, a, amt, sign: '+', ips: r.full.match(IP_RE) || [] }];
    return [];
  }
  // Махинатор: ключевые слова ищутся во всей строке, с учётом форм слова и опечаток
  function mechClassify(r, P) {
    const a = r.action, who = whoOf(a), amt = parseMoney(a), low = a.toLowerCase(), full = r.full.toLowerCase();
    if (P.player && !who.toLowerCase().includes(P.player)) return [];
    if (P.kws.length && !fuzzyHit(full, P.kws)) return [];
    if (P.brand && !low.includes(P.brand)) return [];
    if (P.accName && !low.includes(P.accName)) return [];
    if (P.type && !r.full.includes(P.typeLabel)) return [];
    if (P.min && amt < P.min) return [];
    if (P.max && amt > P.max) return [];
    const f = P.f, out = [], base = { t: r.time, a, who, amt, ips: r.full.match(IP_RE) || [] };
    if (TRANSFER_RE.test(a) && inRange(amt, f.trans)) out.push({ ...base, cat: 'trans' });
    if (SALE_RE.test(a) && CAR_RE.test(a) && inRange(amt, f.auto)) out.push({ ...base, cat: 'auto' });
    if (SALE_RE.test(a) && BIZ_RE.test(a) && inRange(amt, f.biz)) out.push({ ...base, cat: 'biz' });
    if (SALE_RE.test(a) && ACC_RE.test(a) && inRange(amt, f.acc)) out.push({ ...base, cat: 'acc' });
    return out;
  }
  function matchRow(job, r) {
    if (job.kind === 'probiv') return probivMatch(job.params, r);
    if (job.kind === 'mech') return mechClassify(r, job.params);
    return virtMatch(job.params, r);
  }

  async function runJob(job) {
    if (busy) return;
    busy = true;
    stopFlag = false;
    curKind = job.kind;
    setStop(job.kind, true);
    renderResumeBtns();
    setMsg('Запускаю проверку…');
    const acc = getAcc();
    const per = perReq();
    const cd = cdSec() * 1000;
    const started = Date.now();
    let stopped = false;
    try {
      for (;;) {
        if (stopFlag) { stopped = true; break; }
        setMsg(`${job.title}: пачка ${job.pages + 1}, проверено строк: ${job.scanned}, найдено: ${job.rows.length}…`);
        const t0 = Date.now();
        const page = await fetchPage(acc, job, per);
        if (page === null) { stopped = true; break; }
        if (!page.length) { job.done = true; break; }
        job.pages++;
        job.scanned += page.length;
        const oldest = page[page.length - 1].time;
        const seen = new Set(job.boundSeen);
        for (const r of page) {
          if (r.time < job.from) continue;
          if (r.time === job.cursor && seen.has(r.time + '|' + r.action)) continue;
          for (const h of matchRow(job, r)) if (job.rows.length < ROW_CAP) job.rows.push(h);
        }
        if (page.length < per || oldest < job.from) { job.done = true; break; }
        let next = oldest;
        let bs = page.filter(r => r.time === oldest).map(r => r.time + '|' + r.action);
        if (next === job.cursor) { next = addSec(oldest, -1); bs = []; }
        job.cursor = next;
        job.boundSeen = bs;
        if (job.pages % SAVE_EVERY === 0) saveJob(job);
        await pause(Math.max(0, cd - (Date.now() - t0)));
      }
    } catch (e) {
      job.spent = (job.spent || 0) + (Date.now() - started);
      job.errors.push(`${dateTimeRu(Date.now())} ${e.message}`);
      busy = false;
      setStop(job.kind, false);
      saveJob(job);
      if (pcOn()) writeTxt(job, 'сбой');
      setMsg(`Сбой: ${e.message}. Прогресс сохранён, проверку можно продолжить`);
      renderResumeBtns();
      renderLogs();
      return;
    }
    job.spent = (job.spent || 0) + (Date.now() - started);
    busy = false;
    setStop(job.kind, false);
    saveJob(job);
    renderResumeBtns();
    renderLogs();
    if (job.done) {
      setMsg(`Готово: найдено ${job.rows.length} строк`);
      if (pcOn()) writeTxt(job, 'готово');
      announceDone();
    } else if (stopped) {
      setMsg('Остановлено. Продолжить можно кнопкой «Продолжить» или через файл');
    }
  }
  function announceDone() {
    const acc = getAcc();
    if (!acc) return;
    doneBadge = true;
    refreshBadge();
  }
  function resumeJob(id) {
    const job = cfg('jobs').find(j => j.id === id);
    if (!job || job.done) return;
    if (!gateOk(job.kind)) return;
    if (isBusy()) return msgFor(job.kind, 'Сначала дождись окончания текущей проверки');
    runJob(job);
  }

  /* ---------- Файлы .txt ---------- */
  function rowLine(kind, r) {
    if (kind === 'probiv') return `${r.t} | ${r.a}`;
    if (kind === 'mech') return `[${r.cat}] ${r.t} | ${r.who} | ${r.a}`;
    if (kind === 'bans') return `${r.t} | ${r.a}`;
    return `${r.sign}${r.amt} | ${r.t} | ${r.a}`;
  }
  function saveText(name, text) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function jobTxt(job, status, rows) {
    rows = rows || job.rows;
    const P = job.params;
    const head = [
      `Вид: ${job.kind}`,
      `Дата проверки: ${dateTimeRu(job.created)}`,
      `Период от: ${job.from}`,
      `Период до: ${job.to}`,
      `Ник пользователя: ${P.nick || '-'}`,
      `Искали: ${(P.kws || []).join(', ') || '-'}`,
      `Тип запроса: ${P.typeLabel || '-'}`,
      `Строк просмотрено: ${job.scanned || 0}`,
      `Строк найдено: ${rows.length}`,
      `Ошибки поиска: ${(job.errors || []).join('; ') || 'нет'}`,
      `Время поиска: ${fmtDur((job.spent || 0) / 1000)}`,
      `Статус: ${status}`,
      `Курсор: ${job.cursor}`,
      '-'.repeat(50),
    ];
    return [...head, ...rows.map(r => rowLine(job.kind, r))].join('\n');
  }
  function writeTxt(job, status) {
    const P = job.params;
    const who = (P.nick || (P.kws || []).join('_') || job.kind).replace(/[^\wа-яА-ЯёЁ-]+/g, '_');
    saveText(`CustomLogs_${job.kind}_${who}_${fileDate(job.created)}.txt`, jobTxt(job, status));
  }
  function parseTxt(text) {
    const H = {}, rows = [];
    let body = false;
    for (const line of text.split(/\r?\n/)) {
      if (!body) {
        if (/^-{5,}/.test(line)) { body = true; continue; }
        const m = line.match(/^([^:]+):\s*(.*)$/);
        if (m) H[m[1].trim()] = m[2].trim();
        continue;
      }
      const i = line.indexOf(' | ');
      if (i < 0) continue;
      rows.push({ t: line.slice(0, i).trim(), a: line.slice(i + 3).trim() });
    }
    return { H, rows };
  }
  async function loadResumeFile(file) {
    const info = q('#cl-pf-info');
    if (fileLoading) return;
    if (!gateOk('probiv')) return;
    if (isBusy()) return msgFor('probiv', 'Сначала дождись окончания текущей проверки');
    try {
      const { H, rows } = parseTxt(await file.text());
      if (!H['Вид'] || !H['Период от'] || !H['Период до']) throw new Error('это не файл CustomLogs');
      if (H['Вид'] !== 'probiv') throw new Error('продолжать из файла можно только Пробив');
      if (!rows.length) throw new Error('в файле нет строк, продолжить нельзя');
      const from = normDT(H['Период от']), to = normDT(H['Период до']);
      const cursor = rows.map(r => r.t).sort()[0];
      if (!from || !to || !cursor) throw new Error('не нашла даты в файле');
      const nick = H['Ник пользователя'] && H['Ник пользователя'] !== '-' ? H['Ник пользователя'] : '';
      const kws = H['Искали'] && !['-', '\u2014'].includes(H['Искали']) ? splitKw(H['Искали']) : [];
      const typeLabel = H['Тип запроса'] && !['-', '\u2014'].includes(H['Тип запроса']) ? H['Тип запроса'] : '';
      const opt = typeLabel ? typeOpts.find(o => o.label === typeLabel) : null;
      if (!nick && !kws.length && !opt) throw new Error('в файле нет ника или ключевых слов');
      const title = nick || kws.join(', ') || typeLabel;
      const params = { nick, kws, type: opt ? opt.value : '', typeLabel };
      const job = {
        ...makeJob('probiv', title, params, from, to), cursor, rows: rows.map(r => ({ t: r.t, a: r.a })),
        boundSeen: rows.filter(r => r.t === cursor).map(r => r.t + '|' + r.a),
      };
      info.textContent = `Файл принят, поиск продолжится через ${FILE_CD_MS / 1000} сек (строк в файле: ${rows.length})`;
      fileLoading = true;
      await pause(FILE_CD_MS);
      fileLoading = false;
      info.textContent = '';
      if (isBusy()) return;
      runJob(job);
    } catch (e) {
      fileLoading = false;
      info.textContent = 'Не получилось открыть файл: ' + e.message;
    }
  }

  /* =========================================================
     ПОДСВЕТКА
     ========================================================= */
  // Подсветка: деньги зелёным (получено) или красным (потрачено), марка и модель жёлтым,
  // ID скина и машины бежевым, админы красным. Обычные цифры не красятся.
  function hl(text) {
    const s = String(text);
    const tone = SPEND_RE.test(s) ? 'sp' : 'mn';
    let out = '', last = 0, m;
    const re = hlRe();
    re.lastIndex = 0;
    while ((m = re.exec(s))) {
      const f = m[0];
      out += esc(s.slice(last, m.index));
      if (m[1]) out += `<b class="ip">${esc(f)}</b>`;
      else if (m[2]) out += `<b class="${tone}">${esc(f)}</b>`;
      else if (m[3]) out += `<b class="az">${esc(f)}</b>`;
      else if (m[4]) out += `<b class="sid">${esc(f)}</b>`;
      else if (m[5]) {
        const info = SIMILAR_BY_NICK[f.toLowerCase()];
        if (info) {
          const tip = `Похожие аккаунты по IP:\n${[...info.accounts].join('\n')}`;
          out += `<span class="cl-simwrap"><b class="adm">${esc(f)}</b><i class="cl-simicon">↔</i><span class="cl-simtip">${esc(tip)}</span></span>`;
        } else out += `<b class="adm">${esc(f)}</b>`;
      }
      else if (m[6]) out += `<b class="car">${esc(f)}</b>`;
      else if (m[7]) out += `${esc(m[7])}<b class="adm">${esc(m[8])}</b>`;
      else if (m[9]) {
        const info = SIMILAR_BY_NICK[m[9].toLowerCase()];
        const others = info ? [...info.accounts] : [];
        const tip = `Похожие аккаунты по IP:\n${others.join('\n')}`;
        out += `<span class="cl-simwrap"><b>${esc(f)}</b><i class="cl-simicon">↔</i><span class="cl-simtip">${esc(tip)}</span></span>`;
      } else out += esc(f);
      last = m.index + f.length;
      if (f.length === 0) re.lastIndex++;
    }
    return out + esc(s.slice(last));
  }

  /* =========================================================
     ЗАПУСК ПОИСКА
     ========================================================= */
  function startProbiv() {
    if (!gateOk('probiv') || isBusy()) return;
    const raw = q('#cl-p-q').value.trim();
    const kw2 = q('#cl-p-kw2').value.trim();
    const params = { nick: '', kws: [], type: '', typeLabel: '' };
    let title;
    if (pMode === 'nick') {
      if (!raw) return msgFor('probiv', 'Введи ник игрока');
      params.nick = raw;
      params.kws = splitKw(kw2);
      title = raw + (params.kws.length ? ` + ${params.kws.join(', ')}` : '');
    } else if (pMode === 'kw') {
      params.kws = splitKw(raw);
      if (!params.kws.length) return msgFor('probiv', 'Введи ключевое слово');
      title = params.kws.join(', ');
    } else {
      const opt = typeOpts.find(o => o.label.toLowerCase() === raw.toLowerCase());
      if (!opt) return msgFor('probiv', 'Выбери тип из подсказок');
      params.type = opt.value;
      params.typeLabel = opt.label;
      title = opt.label;
    }
    const from = normDT(q('#cl-p-from').value), to = normDT(q('#cl-p-to').value);
    if (!dateOk('probiv', from, to)) return;
    runJob(makeJob('probiv', title, params, from, to));
  }
  function dateOk(kind, from, to) {
    if (!from || !to) { msgFor(kind, 'Дата в формате 2026-10-11 14:30:00'); return false; }
    if (from >= to) { msgFor(kind, 'Период от должен быть раньше периода до'); return false; }
    return true;
  }
  function startMech() {
    if (!gateOk('mech') || isBusy()) return;
    const from = normDT(q('#cl-m-from').value), to = normDT(q('#cl-m-to').value);
    if (!dateOk('mech', from, to)) return;
    const player = q('#cl-m-player').value.trim().toLowerCase();
    const mf = getMechF();
    const typeOpt = typeOpts.find(o => o.label.toLowerCase() === (mf.type || '').toLowerCase());
    const params = {
      nick: '', player, kws: splitKw(q('#cl-m-kw').value),
      brand: (mf.brand || '').trim().toLowerCase(),
      accName: (mf.accName || '').trim().toLowerCase(),
      type: typeOpt ? typeOpt.value : '', typeLabel: typeOpt ? typeOpt.label : '',
      min: numIn('#cl-m-min'), max: numIn('#cl-m-max'),
      f: mf,
    };
    const title = 'Махинатор' + (player ? ': ' + player : '') + (params.brand ? ' · ' + params.brand : '');
    runJob(makeJob('mech', title, params, from, to));
  }
  function startVirt() {
    if (!gateOk('virt') || isBusy()) return;
    const nick = q('#cl-v-nick').value.trim();
    if (!nick) return msgFor('virt', 'Укажи ник игрока');
    const from = normDT(q('#cl-v-from').value), to = normDT(q('#cl-v-to').value);
    if (!dateOk('virt', from, to)) return;
    runJob(makeJob('virt', nick, { nick }, from, to));
  }
  function saveMechFilters() {
    const mf = {
      brand: q('#cl-f-brand').value.trim(),
      accName: q('#cl-f-accname').value.trim(),
      type: q('#cl-f-type').value.trim(),
    };
    for (const [key] of MECH_FIELDS) mf[key] = [numIn(`#cl-f-${key}-a`), numIn(`#cl-f-${key}-b`)];
    setCfg('mechF', mf);
    msgFor('mech', 'Фильтры сохранены');
  }
  function renderMechFilters() {
    const mf = getMechF();
    q('#cl-f-brand').value = mf.brand || '';
    q('#cl-f-accname').value = mf.accName || '';
    q('#cl-f-type').value = mf.type || '';
    for (const [key] of MECH_FIELDS) {
      const r = mf[key] || [0, 0];
      q(`#cl-f-${key}-a`).value = r[0] || '';
      q(`#cl-f-${key}-b`).value = r[1] || '';
    }
  }
  function setPMode(m) {
    pMode = m;
    qa('.cl-mode[data-mode]').forEach(x => x.classList.toggle('act', x.dataset.mode === m));
    q('#cl-p-qlabel').textContent = PMODES[m].label;
    q('#cl-p-q').value = '';
    q('#cl-p-kw2-wrap').style.display = m === 'nick' ? 'block' : 'none';
    if (m === 'type') q('#cl-p-q').setAttribute('list', 'cl-p-types');
    else q('#cl-p-q').removeAttribute('list');
  }

  /* =========================================================
     ЗАПУСК
     ========================================================= */
  typeOpts = [...document.querySelectorAll('select[name="type[]"] option')]
    .filter(o => o.value)
    .map(o => ({ value: o.value, label: o.textContent.trim() }));

  const freshBrowser = browserFresh();
  markBrowser();
  touchStreak();
  if (!GM_getValue('cl_first_day', '')) GM_setValue('cl_first_day', dayKey(new Date(Date.now() - (Math.max(1, (cfg('streak') || {}).days || 1) - 1) * DAY_MS)));

  /* =========================================================
     6.1: СТРОКИ ЛОГОВ (IP, расстояние, админы, баны, аккаунт)
     ========================================================= */
  const NICK_RE = /\b[A-Za-z0-9]+_[A-Za-z0-9]+\b/g;
  const BAN_ICON_CSS = 'cursor:help';
  const rowStyle = document.createElement('style');
  rowStyle.textContent = `
    .cl-adm-site{font-weight:900;background:linear-gradient(90deg,#fff,#555,#fff);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent!important;filter:drop-shadow(0 0 1px #888);animation:clAdm 4s linear infinite}
    @keyframes clAdm{to{background-position:-200% 0}}
    .cl-marks{display:inline-flex;align-items:center;gap:3px;margin-left:4px;vertical-align:middle;line-height:1;height:16px}.cl-ban-mark{font-size:12px}.cl-acc-btn{border:0;background:none;padding:0;margin:0;line-height:1;cursor:pointer;font-size:12px;opacity:.8}.cl-acc-btn:hover{opacity:1}
    .cl-ipwrap{display:inline-block;vertical-align:middle}
    .cl-km{display:inline-block;vertical-align:middle;margin-left:10px;font-size:11px;font-weight:800;white-space:nowrap;cursor:pointer}
    .cl-km:hover{text-decoration:underline}
    .cl-km.g{color:#22c55e!important;-webkit-text-fill-color:#22c55e}.cl-km.y{color:#eab308!important;-webkit-text-fill-color:#eab308}.cl-km.r{color:#ef4444!important;-webkit-text-fill-color:#ef4444}`;
  document.head.appendChild(rowStyle);

  function wrapText(root, re, make) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (!walker.currentNode.parentElement.closest('.cl-ipv,.cl-adm-site,.cl-km')) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const text = node.nodeValue;
      const found = [...text.matchAll(re)];
      if (!found.length) return;
      const frag = document.createDocumentFragment();
      let last = 0;
      found.forEach(m => { frag.append(text.slice(last, m.index), make(m[0])); last = m.index + m[0].length; });
      frag.append(text.slice(last));
      node.replaceWith(frag);
    });
  }
  const mk = (tag, cls, text) => { const el = document.createElement(tag); el.className = cls; el.textContent = text; return el; };

  function decorateRows(idx) {
    if (!working()) return;
    const admins = new Set(allAdmins().map(p => String(p[0]).toLowerCase()));
    const server = String(getAcc()?.server || '');
    const bans = banStore(server);
    const stamp = `${server}|${admins.size}|${bans.list.length}|${Object.keys(bans.ips).length}|${Object.keys(bans.twins).length}`;
    const lastIpByNick = {};
    document.querySelectorAll('table tbody tr').forEach(row => {
      const actionCell = row.children[1];
      const ipCell = idx && idx.ip ? row.children[idx.ip - 1] : null;
      if (ipCell && !ipCell.hasAttribute('data-cl-ipdone')) {
        wrapText(ipCell, IP_RE, ip => mk('span', 'cl-ipv', ip));
        ipCell.setAttribute('data-cl-ipdone', '1');
      }
      if (!actionCell) return;
      const nick = (whoOf(actionCell.textContent).match(/^[A-Za-z0-9_]+/) || ['?'])[0];
      if (ipCell) queueDistance(ipCell, nick, lastIpByNick);
      if (row.__clD === stamp) return;
      row.__clD = stamp;
      row.querySelectorAll('.cl-marks').forEach(e => e.remove());
      q('#cl-bantip')?.classList.remove('show');
      if (admins.size) wrapText(actionCell, NICK_RE, n => admins.has(n.toLowerCase()) ? mk('span', 'cl-adm-site', n) : document.createTextNode(n));
      if (!/^[A-Za-z0-9]+_[A-Za-z0-9]+$/.test(nick)) return;
      const btnAcc = mk('button', 'cl-acc-btn', '👤');
      btnAcc.type = 'button';
      btnAcc.title = 'Информация об аккаунте ' + nick;
      btnAcc.onclick = e => { e.preventDefault(); e.stopPropagation(); openAccountWindow(nick); };
      const ips = ipCell ? [...ipCell.querySelectorAll('.cl-ipv')].map(e => e.textContent) : [];
      const mark = banMark(bans, nick, ips);
      const marks = mk('span', 'cl-marks', '');
      marks.append(...(mark ? [mark, btnAcc] : [btnAcc]));
      placeAfterNick(actionCell, nick, [marks]);
    });
  }

  function placeAfterNick(cell, nick, els) {
    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode, at = node.nodeValue.indexOf(nick);
      if (at < 0) continue;
      const parent = node.parentElement;
      if (parent !== cell && parent.textContent.trim() === nick) parent.after(...els);
      else { node.splitText(at + nick.length); node.after(...els); }
      return;
    }
    cell.append(...els);
  }

  /* ---------- расстояние между IP ---------- */
  let geoChain = Promise.resolve();
  const geoMemo = {};
  const geoOf = ip => geoMemo[ip] || (geoMemo[ip] = (geoChain = geoChain.catch(() => {}).then(async () => {
    const cached = GEO_CACHE[ip];
    if (cached) return cached;
    await new Promise(r => setTimeout(r, 350));
    return lookupIpGeo(ip);
  })));
  function queueDistance(cell, nick, lastIpByNick) {
    if (cell.__clKm) return;
    const spans = [...cell.querySelectorAll('.cl-ipv')];
    if (!spans.length) return;
    const ips = spans.map(e => e.textContent);
    // две разные IP в ячейке (рег. и последний), иначе сравниваем с прошлым IP того же игрока на странице
    let from = ips[0], to = ips.find(ip => ip !== from);
    if (!to && lastIpByNick[nick] && lastIpByNick[nick] !== from) to = lastIpByNick[nick];
    if (nick !== '?') lastIpByNick[nick] = from;
    if (!to) return;
    cell.__clKm = true;
    Promise.all([geoOf(from), geoOf(to)]).then(([a, b]) => {
      const km = Math.round(distanceKm(a, b));
      const el = mk('span', 'cl-km ' + (km <= 150 ? 'g' : km <= 400 ? 'y' : 'r'), `${km} км`);
      el.title = 'Нажмите, чтобы увидеть подробности';
      el.onclick = e => { e.preventDefault(); e.stopPropagation(); openGeoWindow(from, to, a, b, km); };
      const wrap = document.createElement('span');
      wrap.className = 'cl-ipwrap';
      wrap.append(...cell.childNodes);
      cell.append(wrap, el);
      cell.style.whiteSpace = 'nowrap';
    }).catch(() => {});
  }

  async function openGeoWindow(ipA, ipB, a, b, km) {
    const box = sideWindow('cl-geo-window', `Расстояние: ${km} км`, '<div class="cl-line" data-st>Загружаю…</div>');
    const cls = 'ip';
    const cards = await Promise.all([[ipA, a], [ipB, b]].map(async ([ip, geo]) => {
      let info = geo.ipinfo;
      if (!info) { try { info = await lookupIpInfo(ip); } catch (_) {} }
      const rows = [['Страна', geo.country || info?.country], ['Регион', geo.region], ['Город', geo.city],
        ['Провайдер', info?.as_name], ['Сеть', info?.asn]];
      return `<div class="cl-line"><b class="${cls}">${esc(ip)}</b>${rows.filter(r => r[1]).map(([k, v]) => `<div>${k}: ${esc(v)}</div>`).join('')}</div>`;
    }));
    const st = box.querySelector('[data-st]');
    if (st) st.outerHTML = cards.join('');
  }

  /* ---------- баны ---------- */
  const SERVER_OPEN = { '601': '2025-04-25', '602': '2026-01-05', '603': '2026-12-25' };
  const BAN_TYPE_RE = /^\s*\/?(s?ban|s?banoff|banip|banipoff|unban|unbanip|botban)\s*$|\/(s?ban|s?banoff|banip|banipoff|unban|unbanip|botban)\b/i;
  const RENAME_TYPE_RE = /смен[аы]\s+(?:ника|никнейма)/i;
  const emptyBans = () => ({ from: '', to: '', list: [], renames: [], ips: {}, twins: {} });
  const banCache = {};
  const banStore = server => banCache[server] || (banCache[server] = { ...emptyBans(), ...(GM_getValue('cl_bans3_' + server, null) || {}) });
  const saveBans = server => GM_setValue('cl_bans3_' + server, banStore(server));

  const NK = '([A-Za-z0-9]+_[A-Za-z0-9]+)(?:\\s*\\[[^\\]]*\\])?';
  const BAN_VERB = '(?:забанил|заблокировал|разбанил|разблокировал|выдал\\s+(?:бан|блокировку)|снял\\s+(?:бан|блокировку)|/(?:sbanoff|banipoff|banoff|unbanip|unban|sban|banip|botban|ban)\\b)';
  // Цель бана определяется только по явной конструкции: тому, кто банил, значок не ставится
  function parseBan(row) {
    const text = row.action;
    if (RENAME_HINT.test(text) && !/бан|блокир/i.test(text)) {
      const nicks = text.match(NICK_RE) || [];
      return nicks.length >= 2 ? { kind: 'rename', t: row.time, old: nicks[nicks.length - 2], nick: nicks[nicks.length - 1] } : null;
    }
    let admin = '', nick = '';
    let m = text.match(new RegExp(NK + '[^_]{0,25}?' + BAN_VERB + '[^_]{0,30}?' + NK, 'i'));
    if (m) { admin = m[1]; nick = m[2]; }
    else if ((m = text.match(new RegExp(NK + '\\s+(?:был\\s+)?(?:получила?\\s+(?:бан|блокировку)|забанен|заблокирован|разбанен|разблокирован)', 'i')))) {
      nick = m[1];
      admin = (text.match(new RegExp('(?:администратор(?:ом|а)?|от)\\s+' + NK, 'i')) || [])[1] || '';
    } else return null;
    if (nick === admin) return null;
    return {
      kind: /unban|разбан|разблокир|снял\s/i.test(text) ? 'unban' : 'ban', t: row.time, nick, admin,
      lvl: (text.match(new RegExp(admin + '\\s*\\[(\\d{1,2})\\s*(?:lvl|лвл|ур)', 'i')) || [])[1] || '',
      days: +((text.match(/(\d+)\s*(?:дней|дня|день|дн)/i) || [])[1] || 0),
      reason: ((text.match(/причин[аеы]\s*:?\s*(.+)$/i) || [])[1] || '').slice(0, 160),
      raw: text.slice(0, 260),
    };
  }
  const RENAME_HINT = /(смен|измени)\S*.{0,25}ник/i;
  function banStatus(store, ban) {
    const lifted = store.list.find(x => x.kind === 'unban' && x.nick === ban.nick && x.t >= ban.t);
    if (lifted) return 'снят';
    const d = parseDT(ban.t);
    if (ban.days && d && d.getTime() + ban.days * DAY_MS < Date.now()) return 'истёк';
    return 'активен';
  }
  function aliasesOf(store, nick) {
    const set = new Set([nick]);
    for (let grew = true; grew;) {
      grew = false;
      store.renames.forEach(r => {
        if (set.has(r.old) !== set.has(r.nick)) { set.add(r.old); set.add(r.nick); grew = true; }
      });
    }
    return set;
  }
  const isPublicIp = ip => !/^(0\.|10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|255\.)/.test(ip);
  // только из колонки IP, чтобы не брать посторонние цифры из текста
  function ipsOf(row) {
    const idx = colIdx();
    return ((idx && idx.ip && row.cells[idx.ip - 1]) || row.full).match(IP_RE)?.filter(isPublicIp) || [];
  }
  const activeBans = (store, names) => store.list
    .filter(b => b.kind === 'ban' && names.has(b.nick) && !names.has(b.admin) && banStatus(store, b) === 'активен')
    .sort((a, b) => b.t.localeCompare(a.t));
  function termText(days) {
    if (!days) return 'не указано';
    const y = Math.floor(days / 365), mo = Math.floor(days % 365 / 30), d = days % 365 % 30;
    const long = [y && `${y} ${plural(y, ['год', 'года', 'лет'])}`, mo && `${mo} мес.`, d && `${d} дн.`].filter(Boolean).join(' ');
    return days >= 30 ? `${days} (${long})` : String(days);
  }
  function banHtml(ban) {
    const pos = ban.lvl ? `${ban.lvl} лвл` : (allAdmins().find(p => p[0] === ban.admin) || [])[2];
    return `<div><span>Забанил:</span> <b>${esc(ban.admin || 'не указано')}</b>${pos ? ` <i>[${esc(pos)}]</i>` : ''}</div>
      <div><span>Причина:</span> ${esc(ban.reason || 'не указана')}</div>
      <div><span>Кол-во дней:</span> ${esc(termText(ban.days))}</div>`;
  }
  const tipBox = document.createElement('div');
  tipBox.id = 'cl-bantip';
  function attachTip(el, html) {
    el.addEventListener('mouseenter', () => {
      if (!tipBox.isConnected) ui.appendChild(tipBox);
      tipBox.innerHTML = html;
      const r = el.getBoundingClientRect();
      tipBox.classList.add('show');
      tipBox.style.left = Math.max(8, Math.min(r.left, innerWidth - tipBox.offsetWidth - 8)) + 'px';
      tipBox.style.top = (r.bottom + tipBox.offsetHeight + 12 > innerHeight ? r.top - tipBox.offsetHeight - 8 : r.bottom + 8) + 'px';
    });
    el.addEventListener('mouseleave', () => tipBox.classList.remove('show'));
  }
  // Совпадение IP перепроверяется по логам обоих аккаунтов до того, как показать значок
  let twinChain = Promise.resolve();
  const twinQueued = new Set();
  function verifyTwin(server, nick, other) {
    const key = `${nick}|${other}`;
    if (twinQueued.has(key) || twinQueued.size >= 40) return;
    twinQueued.add(key);
    twinChain = twinChain.then(async () => {
      if (!working()) return;
      const store = banStore(server), now = fmtSite(new Date()), floor = fmtSite(new Date(Date.now() - 365 * DAY_MS));
      const wait = () => new Promise(r => setTimeout(r, Math.max(6000, cdSec() * 1000)));
      const load = async q => { await wait(); return fetchRows(server, { q: { min_period: floor, max_period: now, limit: '1000', ...q } }); };
      const own = async n => new Set((await load({ player: n })).filter(r => whoOf(r.action) === n).flatMap(ipsOf));
      const a = await own(nick), b = await own(other);
      let ips = [...a].filter(ip => b.has(ip));
      const ipField = document.querySelector('form input[name*="ip" i]')?.name;
      const users = {};
      if (ipField) for (const ip of ips.slice(0, 3)) {
        users[ip] = new Set((await load({ [ipField]: ip })).map(r => whoOf(r.action)).filter(n => n !== '?')).size;
      }
      // адрес, которым пользуются многие, - общая сеть провайдера, это не доказательство
      ips = ips.filter(ip => !(users[ip] > 4));
      store.twins[key] = { ok: ips.length > 0, ips, users, renamed: aliasesOf(store, nick).has(other), at: now };
      saveBans(server);
      syncSite(false);
    }).catch(e => { twinQueued.delete(key); console.warn('[CustomLogs] проверка IP:', e.message); });
  }
  function banMark(store, nick, ips) {
    if (!store.list.length) return null;
    const names = aliasesOf(store, nick);
    let ban = activeBans(store, names)[0], html = '', icon = '⛔';
    if (ban) html = banHtml(ban);
    else {
      const server = String(getAcc()?.server || '');
      for (const other of Object.keys(store.ips)) {
        if (names.has(other) || !store.ips[other].some(ip => ips.includes(ip))) continue;
        const b = activeBans(store, aliasesOf(store, other))[0];
        if (!b || b.admin === nick) continue;
        const v = store.twins[`${nick}|${other}`];
        if (!v) { verifyTwin(server, nick, other); continue; }
        if (!v.ok) continue;
        ban = b; icon = '⚠️';
        html = `<div class="warn">Общий IP с забаненным ${esc(other)}</div>
          <div><span>Проверено:</span> логи обоих аккаунтов, совпало адресов: ${v.ips.length}</div>
          ${v.ips.slice(0, 3).map(ip => `<div>${esc(ip)}${v.users[ip] ? ` <i>(аккаунтов на IP: ${v.users[ip]})</i>` : ''}</div>`).join('')}
          <div><span>Связь по сменам ника:</span> ${v.renamed ? 'есть' : 'нет'}</div><hr>${banHtml(b)}
          <div><i>Общий IP ещё не доказывает, что это один человек.</i></div>`;
        break;
      }
    }
    if (!ban) return null;
    const el = mk('span', 'cl-ban-mark', icon);
    el.style.cssText = BAN_ICON_CSS;
    attachTip(el, html);
    return el;
  }

  async function fetchRows(server, params) {
    const p = new URLSearchParams({ server_number: siteServer(server), sort: 'desc', ...params.q });
    (params.types || []).forEach(t => p.append('type[]', t));
    const res = await fetch(`${location.pathname}?${p}`, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    return [...doc.querySelectorAll('table tbody tr')].filter(tr => tr.children.length > 1).map(tr => ({
      time: tr.children[0].textContent.trim(),
      action: tr.children[1].textContent.replace(/\s+/g, ' ').trim(),
      full: [...tr.children].map(c => c.textContent).join(' ').replace(/\s+/g, ' ').trim(),
      cells: [...tr.children].map(c => c.textContent.replace(/\s+/g, ' ').trim()),
    }));
  }
  const banTypes = () => typeOpts.filter(o => BAN_TYPE_RE.test(o.label) || BAN_TYPE_RE.test(o.value) || RENAME_TYPE_RE.test(o.label)).map(o => o.value);
  let banBusy = false, banManual = false;
  // Идём окнами по 30 дней: сайт не любит большие диапазоны
  async function collectBans(server, from, to, progress) {
    const types = banTypes();
    if (!types.length) throw new Error('на этой странице не найдены типы /ban в фильтре сайта');
    const store = banStore(server);
    const found = [];
    let hi = to;
    while (hi > from) {
      let lo = addSec(hi, -30 * 86400);
      if (lo < from) lo = from;
      let cursor = hi;
      for (;;) {
        progress?.(`Проверяю ${lo.slice(0, 10)} - ${cursor.slice(0, 10)}…`);
        // ручная проверка идёт первой, фоновая ждёт
        while (!progress && banManual) await new Promise(r => setTimeout(r, 1000));
        if (!working()) throw new Error('нужно войти в аккаунт');
        let rows;
        try { rows = await fetchRows(server, { q: { min_period: lo, max_period: cursor, limit: '500' }, types }); }
        catch (e) { throw new Error(`сайт не отдал период (${e.message}). Диапазон слишком большой или лимит запросов - уменьшите даты или повторите позже`); }
        rows.forEach(row => {
          const rec = parseBan(row);
          if (!rec) return;
          found.push(rec);
          const list = rec.kind === 'rename' ? store.renames : store.list;
          if (!list.some(x => x.t === rec.t && x.nick === rec.nick && x.kind === rec.kind)) list.push(rec);
        });
        saveBans(server);
        await new Promise(r => setTimeout(r, Math.max(5000, cdSec() * 1000)));
        if (rows.length < 500) break;
        const oldest = rows[rows.length - 1].time;
        cursor = oldest === cursor ? addSec(oldest, -1) : oldest;
        if (cursor <= lo) break;
      }
      hi = lo;
    }
    return found;
  }
  // Тихое накопление: сначала новое с прошлого раза, потом догружаем год назад по окну
  async function startBanSync() {
    if (banBusy || !working() || !typeOpts.length) return;
    const server = String(getAcc()?.server || '');
    if (!server) return;
    banBusy = true;
    try {
      const store = banStore(server);
      const now = fmtSite(new Date());
      let floor = fmtSite(new Date(Date.now() - 365 * DAY_MS));
      if (SERVER_OPEN[server] && `${SERVER_OPEN[server]} 00:00:00` > floor) floor = `${SERVER_OPEN[server]} 00:00:00`;
      if (floor >= now) return;
      if (store.to) { await collectBans(server, store.to, now); store.to = now; }
      else { store.to = store.from = now; }
      while (store.from > floor) {
        let lo = addSec(store.from, -30 * 86400);
        if (lo < floor) lo = floor;
        await collectBans(server, lo, store.from);
        store.from = lo;
        saveBans(server);
        syncSite(false);
      }
      // IP забаненных - понемногу, для поиска твинков
      const names = [...new Set(store.list.filter(b => b.kind === 'ban').map(b => b.nick))].filter(n => !store.ips[n]).slice(0, 100);
      for (const nick of names) {
        while (banManual) await new Promise(r => setTimeout(r, 1000));
        const rows = await fetchRows(server, { q: { player: nick, min_period: floor, max_period: now, limit: '100' } });
        store.ips[nick] = [...new Set(rows.filter(r => whoOf(r.action) === nick).flatMap(ipsOf))];
        saveBans(server);
        await new Promise(r => setTimeout(r, Math.max(7000, cdSec() * 1000)));
      }
    } catch (e) {
      console.warn('[CustomLogs] баны:', e.message);
    } finally { banBusy = false; syncSite(false); }
  }

  /* ---------- отдельные окна ---------- */
  function sideWindow(id, title, html) {
    let box = q('#' + id);
    if (!box) {
      box = document.createElement('div');
      box.id = id;
      box.className = 'cl-float';
      ui.appendChild(box);
      box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-x]')) box.classList.remove('open'); });
    }
    box.innerHTML = `<div class="cl-garbage-card"><div class="cl-garbage-head"><b>${esc(title)}</b><button type="button" data-x>✕</button></div>${html}</div>`;
    box.classList.add('open');
    return box;
  }
  function openBanWindow() {
    if (!working()) return;
    const now = new Date();
    const box = sideWindow('cl-ban-window', 'Баны за период',
      `<div class="cl-dates"><label>С<input type="date" id="cl-ban-from" value="${dayKey(new Date(now - 7 * DAY_MS))}"></label><label>По<input type="date" id="cl-ban-to" value="${dayKey(now)}"></label></div>
       <button type="button" class="cl-wide" id="cl-ban-go">Проверить</button><div id="cl-ban-out"></div>`);
    box.querySelector('#cl-ban-go').onclick = async () => {
      const out = box.querySelector('#cl-ban-out');
      const a = box.querySelector('#cl-ban-from').value, b = box.querySelector('#cl-ban-to').value;
      if (!a || !b || a > b) { out.textContent = 'Проверьте даты'; return; }
      if (banManual) return;
      banManual = true;
      const server = String(getAcc().server);
      const from = `${a} 00:00:00`, to = `${b} 23:59:59`;
      try {
        const found = await collectBans(server, from, to, text => { out.textContent = text; });
        const store = banStore(server);
        const rows = found.filter(x => x.kind === 'ban').map(x => ({
          t: x.t, who: x.nick,
          a: `${x.nick} | ${banStatus(store, x)} | кто: ${x.admin || '?'} | дней: ${x.days || '?'} | причина: ${x.reason || '?'}`,
        }));
        const job = makeJob('bans', `Баны ${a} - ${b}`, { typeLabel: 'Баны' }, from, to);
        Object.assign(job, { rows, scanned: found.length, done: true });
        setCfg('jobs', [job, ...cfg('jobs')].slice(0, JOBS_CAP));
        renderLogs();
        out.innerHTML = rows.length ? rows.map(r => `<div class="cl-line">${esc(r.t)} · ${esc(r.a)}</div>`).join('') : 'Банов за период нет';
        notify('⛔ Проверка банов готова', `Найдено: ${rows.length}. Файл в «Логировании».`);
      } catch (e) { out.textContent = e.message; }
      finally { banManual = false; syncSite(false); }
    };
  }
  async function openAccountWindow(nick) {
    const box = sideWindow('cl-account-window', nick, '<div class="cl-line" data-st>Собираю данные…</div>');
    const st = text => { const el = box.querySelector('[data-st]'); if (el) el.textContent = text; };
    const server = String(getAcc()?.server || '');
    const now = fmtSite(new Date()), floor = fmtSite(new Date(Date.now() - 365 * DAY_MS));
    const wait = () => new Promise(r => setTimeout(r, Math.max(5000, cdSec() * 1000)));
    const typesBy = re => typeOpts.filter(o => re.test(o.label)).map(o => o.value);
    const load = (player, types) => fetchRows(server, { q: { player, min_period: floor, max_period: now, limit: '1000' }, types });
    const names = [nick], renames = [], rows = new Map();
    const add = list => list.forEach(r => rows.set(r.full, r));
    try {
      const renameTypes = typesBy(RENAME_TYPE_RE);
      // история ников: идём по цепочке переименований
      if (renameTypes.length) for (let i = 0; i < names.length && i < 6; i++) {
        st(`История ников: ${names[i]}…`);
        (await load(names[i], renameTypes)).forEach(r => {
          const found = r.action.match(NICK_RE) || [];
          if (found.length < 2) return;
          const [from, to] = found.slice(-2);
          if (from !== names[i] && to !== names[i]) return;
          if (!renames.some(x => x.t === r.time && x.from === from)) renames.push({ t: r.time, from, to });
          [from, to].forEach(n => { if (!names.includes(n)) names.push(n); });
        });
        await wait();
      }
      const extra = typesBy(/регистрац|авторизац|банк|налич|почт|email|vk|telegram|уровень|донат|транспорт|\/(?:s?ban|banoff|unban|warn|mute|jail)/i);
      for (const n of names.slice(0, 4)) {
        st(`Логи игрока ${n}…`);
        add(await load(n));
        await wait();
        if (extra.length) { add(await load(n, extra)); await wait(); }
      }
    } catch (e) { return st('Не удалось получить логи: ' + e.message); }
    const set = new Set(names);
    const own = [...rows.values()].filter(r => set.has(whoOf(r.action))).sort((a, b) => b.time.localeCompare(a.time));
    const text = own.map(r => r.action).join('\n');
    const uniq = re => [...new Set([...text.matchAll(re)].map(m => (m[1] || m[0]).trim()))].slice(0, 12).join(', ');
    const last = re => { for (const r of own) { const m = r.action.match(re); if (m) return `${m[1]} (${r.time.slice(0, 10)})`; } return ''; };
    const store = banStore(server), idx = colIdx();
    const parsed = [...rows.values()].map(parseBan).filter(x => x && x.kind !== 'rename');
    const all = { list: [...store.list, ...parsed], renames: [] };
    const bans = [...new Map(all.list.filter(b => b.kind === 'ban' && set.has(b.nick) && !set.has(b.admin)).map(b => [b.t + b.nick, b])).values()];
    const given = new Set(all.list.filter(b => b.kind === 'ban' && set.has(b.admin)).map(b => b.t + b.nick)).size;
    const position = (allAdmins().find(p => set.has(p[0])) || [])[2] || '';
    const ipCount = {};
    own.forEach(r => new Set(ipsOf(r)).forEach(ip => { ipCount[ip] = (ipCount[ip] || 0) + 1; }));
    const ips = Object.entries(ipCount).sort((a, b) => b[1] - a[1]).slice(0, 12);
    const row = (k, v) => `<div class="ac-row"><span>${k}</span><b>${esc(v || 'нет в логах')}</b></div>`;
    const sec = (title, body) => `<div class="ac-sec"><h4>${title}</h4>${body}</div>`;
    box.querySelector('.cl-garbage-card').classList.add('ac-card');
    box.querySelector('[data-st]').outerHTML =
      sec('Аккаунт', row('Уровень', last(/(?:уровень|уровня|lvl)\D{0,4}(\d{1,3})/i))
        + row('Должность', position) + row('Прошлые ники', names.slice(1).join(', '))
        + renames.map(x => `<div class="ac-note">${esc(x.t.slice(0, 10))}: ${esc(x.from)} → ${esc(x.to)}</div>`).join(''))
      + sec('Деньги', row('Наличные', last(/наличн\S*\D{0,6}(\d[\d .,]*)/i)) + row('Банк', last(/(?:в банке|на банковск\S+ сч\S+|банк)\s*:\s*(\d[\d .,]*)/i))
        + row('Колонка «Данные»', idx && idx.money ? (own.map(r => r.cells[idx.money - 1]).find(Boolean) || '') : ''))
      + sec('Контакты', row('Почта', uniq(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)) + row('VK', uniq(/(?:https?:\/\/)?vk\.(?:com|ru)\/[\w.]+/gi)) + row('Telegram', uniq(/(?:t\.me\/|telegram\s*:?\s*@?)(\w{4,})/gi)))
      + sec('IP адреса', ips.map(([ip, n]) => row(ip, `строк: ${n}`)).join('') || row('IP', ''))
      + sec('Имущество', row('Транспорт', uniq(new RegExp(`(?:${BRANDS.map(escRe).join('|')})(?:\\s+[\\w-]+)?`, 'gi'))))
      + sec('Наказания', (bans.map(b => `<div class="ac-ban ${banStatus(all, b) === 'активен' ? 'on' : ''}"><em>${esc(b.t.slice(0, 10))} · ${banStatus(all, b)}</em>${banHtml(b)}</div>`).join('') || row('Баны', 'не найдены'))
        + (given ? row('Сам выдал банов', String(given)) : ''))
      + `<div class="ac-note">Просмотрено строк игрока: ${own.length}, период: год</div>`;
  }

  if (!GM_getValue('cl_size_v2', false)) { setCfg('btnScale', 1.3); GM_setValue('cl_size_v2', true); }
  applyTheme();
  buildUI();
  installSeasonalDecor();
  if (isLogged()) showReleaseCelebration();
  applyBg();
  syncSite(true);
  applyLimit();
  refreshUpdate();
  setTimeout(() => { if (isLogged()) showUpdatePopupIfNeeded(); }, 1500);
  setInterval(spawnComet, 20000);
  migrateAccounts().then(() => {
    touchSeen();
    if (isLogged()) { reloadAdmins(false).then(() => resetHl()); setTimeout(startBanSync, 4000); }
    if (isLogged() && !cfg('workStart')) setCfg('workStart', Date.now());
    syncSettingsUI();
    renderAuth();
    updateWorkTimer();
    applyNotifySettings();
    if (!isLogged()) openAuthModal();
  });
  setInterval(updateWorkTimer, 1000);

  // Предупреждение показывается только при первом запуске браузера. Автоматические приветствия отключены.
  if (freshBrowser && working()) setTimeout(showWarn, 600);

  let lastAct = Date.now();
  const onActivity = () => { lastAct = Date.now(); if (sleeping) wakeUp(); };
  ['pointerdown', 'keydown', 'mousemove', 'wheel'].forEach(ev =>
    document.addEventListener(ev, onActivity, { passive: true }));
  setInterval(() => { if (!sleeping && Date.now() - lastAct >= IDLE_MS) goSleep(); }, 30000);

  setTimeout(() => checkUpdate(false), 3000);
  setInterval(() => checkUpdate(false), UPD_CHECK_MS);

  new MutationObserver(() => {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncSite(false), 300);
  }).observe(document.body, { childList: true, subtree: true });
})();
