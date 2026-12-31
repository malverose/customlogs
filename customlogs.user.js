// ==UserScript==
// @name         LogsHelper - Rodina RP
// @namespace    customlogs.rodina
// @version      7.1.0
// @description  LogsHelper - релизная версия: поиск, логи, профиль и инструменты Rodina RP
// @match        https://rodina.logsparser.info/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @connect      forum.rodina-rp.com
// @connect      ipwho.is
// @connect      ipinfo.io
// @connect      api.ipinfo.io
// @run-at       document-end
// @updateURL    https://raw.githubusercontent.com/malverose/customlogs/main/customlogs.user.js
// @downloadURL  https://raw.githubusercontent.com/malverose/customlogs/main/customlogs.user.js
// ==/UserScript==

(function () {
  'use strict';

  if (GM_getValue('cl_deleted', false)) return;

  /* =========================================================
     НАСТРОЙКИ
     ========================================================= */
  // Пользователь видит «1.0». Служебный номер (@version и VERSION_NUM) только растёт: по нему идут обновления.
  const RELEASE = '1.0';
  const VERSION = 'v' + RELEASE;
  const VERSION_NUM = '7.1.0';
  const UPDATE_URL = 'https://raw.githubusercontent.com/malverose/customlogs/main/customlogs.user.js';

  const OWNER_NICK = 'custom';
  const OWNER_PASS = '22222';

  const IDLE_MS = 7 * 60 * 1000;
  const UPD_CHECK_MS = 30 * 60 * 1000;
  const UPD_BLOCK_MS = 24 * 60 * 60 * 1000;   // через 24 часа после выхода версии скрипт не работает
  const STREAK_RESET_DAYS = 7;
  const STREAK_PROTECT = 200;
  const ROW_CAP = 500000;
  const MAX_RENDER = 600;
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
  const THEME_LABELS = { accent: 'Цвет меню', panel: 'Фон меню', hover: 'Наведение' };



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


  /* ---------- История версий ---------- */
  const CHANGELOG = [
    { version: '1.0', date: '31.12.2026', name: 'Релиз LogsHelper', global: true, items: [
      { type: 'Добавлено', text: 'Режимы нового года: «Мощный ПК», «Обычный», «Только снег», «Выкл»' },
      { type: 'Добавлено', text: 'Предупреждение о паролях и условиях при нажатии «Войти» и «Создать аккаунт»' },
      { type: 'Изменено', text: 'Первая версия LogsHelper под номером 1.0' },
      { type: 'Изменено', text: 'Вернулись прежние снежинки, они оптимизированы' },
      { type: 'Изменено', text: 'Вкладка «О скрипте»: все версии и изменения в каждой' },
      { type: 'Изменено', text: 'Новые плашки уведомлений, остались вылет и проявление' },
      { type: 'Изменено', text: 'Название в окне входа пишется Logs Helper, кнопка входа перенесена в левый угол' },
      { type: 'Удалено', text: 'Книжный вид уведомлений' },
    ] },
    { version: '7.0.0', date: '31.12.2026', name: 'Фикс багов и улучшение оптимизации', items: [
      { type: 'Добавлено', text: 'Переключатель новогоднего режима: «Полный», «Только снег» или «Выкл» (Профиль - Настройки профиля)' },
      { type: 'Добавлено', text: 'Пробив аккаунта по кнопке в логах: ID, ник, почта, IP, уровень, деньги и другие данные, какие есть в логах' },
      { type: 'Добавлено', text: 'Имущество в пробиве по оплате налогов: номера домов, названия и номера бизнесов и транспорта' },
      { type: 'Добавлено', text: 'Все наказания аккаунта (баны, муты, джайлы и остальное) одним списком, привязки и прошлые ники' },
      { type: 'Добавлено', text: 'Уровень администратора рядом со значком бана' },
      { type: 'Добавлено', text: 'Раздел «Махинации» (пока в разработке)' },
      { type: 'Добавлено', text: 'Уведомление об условиях использования при входе и регистрации' },
      { type: 'Добавлено', text: 'Кнопка «Войти», если окно входа закрыли; «Забыл пароль» для обычных аккаунтов' },
      { type: 'Изменено', text: 'Название скрипта - LogsHelper' },
      { type: 'Изменено', text: 'Оптимизация для слабых ПК: лёгкий снег и гирлянды, без постоянных анимаций и размытий, таблица обрабатывается порциями' },
      { type: 'Изменено', text: 'Строгое чёрное окно входа; без картинки вместо аватарки первая буква ника' },
      { type: 'Изменено', text: 'Новые уведомления, не чаще одного раза в 8 секунд' },
      { type: 'Изменено', text: 'Баны привязаны к ID аккаунта; по общему IP значок ставится, только если на нём ровно эти два аккаунта' },
      { type: 'Изменено', text: 'Баны за вред серверу и /sbanip, /sbanipoff, /banipoff, /botban считаются на 998 дней' },
      { type: 'Изменено', text: 'Кнопки на сайте подстраиваются под фон логов: чёрные, белые или прозрачные' },
      { type: 'Изменено', text: 'Разработчик может менять ник; вход в его аккаунт - под ником Custom' },
      { type: 'Изменено', text: 'Стрелка вместо слова «Назад», компактная кнопка «Стоп», кнопки поиска шире' },
      { type: 'Изменено', text: 'Вкладка «О скрипте»: полный список изменений' },
      { type: 'Исправлено', text: 'Расстояние между IP подписано у каждой строки с двумя адресами' },
      { type: 'Исправлено', text: 'Вход с сохранённым паролем и повторное открытие окна входа' },
      { type: 'Исправлено', text: 'После выхода из аккаунта не остаётся значков, окон и уведомлений' },
      { type: 'Исправлено', text: 'Буква и обводка аватарки, цвета надписей на светлом и тёмном фоне' },
      { type: 'Исправлено', text: '«Стоковый вид», заголовок раздела «Запросы», подпись у вкладки запросов' },
      { type: 'Удалено', text: 'Новогодняя шапка на кнопке запуска' },
      { type: 'Удалено', text: 'Вкладка «Режим», градиенты в оформлении, «Связь с тобой» в профиле' },
    ] },
    { version: '6.9.0', date: '31.12.2026', items: [
      { type: 'Изменено', text: 'Глобальная оптимизация: меньше нагрузка в покое и при прокрутке' },
      { type: 'Исправлено', text: 'Расстояние между IP стало подписываться у всех строк' },
    ] },
    { version: '6.8.0', date: '30.12.2026', items: [
      { type: 'Добавлено', text: 'Пробив аккаунта в виде карточки: основная информация и имущество; префикс [Admin]' },
      { type: 'Изменено', text: 'Баны привязаны к ID аккаунта; вред серверу, /sbanip, /banipoff, /botban - 998 дней' },
      { type: 'Изменено', text: 'Ровная обводка, белые кнопки на сайте, два новогодних режима' },
    ] },
    { version: '6.7.0', date: '30.12.2026', items: [
      { type: 'Добавлено', text: 'Два новогодних режима: полный и только снег' },
      { type: 'Изменено', text: 'Ровная обводка аватарки, белые кнопки на сайте, заголовок «Запросы»' },
      { type: 'Удалено', text: 'Блок «Связь с тобой» в профиле' },
    ] },
    { version: '6.6.0', date: '30.12.2026', items: [
      { type: 'Изменено', text: 'Пробив аккаунта: наказания, имущество по оплате налогов, привязки и смены ника' },
      { type: 'Изменено', text: 'Яркие значки бана и аккаунта, уровень администратора у значка бана' },
    ] },
    { version: '6.5.0', date: '30.12.2026', items: [
      { type: 'Изменено', text: 'Новое название LogsHelper, стрелка вместо «Назад», кнопки поиска шире, компактная «Стоп»' },
      { type: 'Добавлено', text: 'Раздел «Махинации» (в разработке)' },
      { type: 'Исправлено', text: 'Буква и обводка аватарки, цвета надписей, «Стоковый вид», кнопки на сайте' },
      { type: 'Удалено', text: 'Вкладка «Режим» и градиенты в оформлении' },
    ] },
    { version: '6.4.0', date: '30.12.2026', items: [
      { type: 'Добавлено', text: 'Переключатель новогоднего режима в настройках профиля' },
      { type: 'Изменено', text: 'Строгое окно входа, буква вместо аватарки, новые уведомления (не чаще раза в 8 секунд), быстрее загрузка' },
      { type: 'Исправлено', text: 'Вход с сохранённым паролем, повторное открытие окна входа, данные после выхода' },
    ] },
    { version: '6.3.0', date: '27.12.2026', items: [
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
    { version: '5.8.0', date: '11.12.2026', items: [
      { type: 'Исправлено', text: 'Администрация загружается раздельно по девяти серверным постам форума' },
      { type: 'Удалено', text: 'Махинатор убран из меню поиска и логирования' },
      { type: 'Добавлено', text: 'Поиск банов за выбранную дату с отметкой и подсказкой по бану' },
      { type: 'Добавлено', text: 'Аватар профиля используется как кнопка запуска; без аватара показывается первая буква ника' },
      { type: 'Добавлено', text: 'Быстрые переключатели скрытия IP, денег и даты рядом с кнопкой применения' },
      { type: 'Добавлено', text: 'Поиск общих IP у аккаунтов и примерное расстояние между геолокациями IP' },
      { type: 'Изменено', text: 'Упрощены переходы и внешний вид интерфейса; кнопки остановки выровнены по центру' },
    ] },
    { version: '5.7.0', date: '01.11.2026', items: [
      { type: 'Добавлено', text: 'Администрация разделена по серверам: 9 раскрывающихся списков, список по центру' },
      { type: 'Добавлено', text: 'Сердечко рядом с ником администратора с женским ником' },
      { type: 'Изменено', text: 'В списке администрации цветом выделена должность, а не ник' },
      { type: 'Изменено', text: 'Цвета должностей: ГА, зам. ГА, куратор, администратор, мл. администратор, хелпер; нестандартная должность берёт цвет своей группы' },
      { type: 'Изменено', text: 'Вкладка «Администрация» перемещена под «Главная»' },
      { type: 'Изменено', text: 'Персонаж на кнопке запуска больше не качается вверх-вниз' },
      { type: 'Исправлено', text: 'Ошибка запуска: лишняя переменная в конце скрипта прерывала инициализацию' },
    ] },
    { version: '5.6.0', date: '15.10.2026', items: [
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
      { type: 'Изменено', text: 'Фон меню блокирует цвета меню; стоковый вид' },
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
    workStart: 'cl_work_start', garbage: 'cl_garbage_settings', notify: 'cl_notify_settings', autoLogin: 'cl_auto_login', newYear: 'cl_new_year',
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
    workStart: 0, autoLogin: false, newYear: true,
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

  @keyframes clCometRun{0%{transform:translate3d(0,-60px,0);opacity:0}4%{opacity:1}24%{opacity:0;transform:translate3d(0,320px,0)}100%{opacity:0;transform:translate3d(0,320px,0)}}

  @keyframes clPop{0%,100%{transform:scale(1)}50%{transform:scale(1.22)}}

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
  #cl-launch-avatar .cl-avimg{width:100%!important;height:100%!important;max-width:100%;max-height:100%;object-fit:cover;border:0!important}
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
  #cl-panel.cl-ag .cl-btnp,#cl-panel.cl-ag .cl-mode.act,#cl-panel.cl-ag .cl-tab.act,
  #cl-panel.cl-ag .cl-seg label:has(input:checked),#cl-panel.cl-ag .fx-chips label:has(input:checked),
  #cl-panel.cl-ag .cl-sw input:checked{background-size:200% 100%;animation:clLoop 4s linear infinite}
  #cl-panel.cl-pg{background-size:200% 100%;animation:clLoop 4s linear infinite}
  #cl-panel:not(.logged) .cl-nav{display:none}
  #cl-panel:not(.logged) .cl-pane{display:none!important}
  #cl-panel.blocked .cl-tab:not([data-tab=update]),#cl-panel.blocked .cl-profbtn{display:none!important}
  #cl-panel.blocked .cl-pane:not([data-pane=update]){display:none!important}
  .cl-head,.cl-main{position:relative;z-index:1}
  .cl-head{display:flex;align-items:center;justify-content:space-between;padding:13px 22px;cursor:move;user-select:none;
    background:transparent;border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 30%,transparent)}
  .cl-title{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  .cl-title b{font-size:16px;font-weight:800;background-image:var(--cl-title-fill);background-size:200% 100%;
    -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;animation:clLoop 4s linear infinite}
  .cl-title > span{font-size:13px;color:var(--cl-muted)}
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
  .cl-comet{position:absolute;top:0;width:2px;height:2px;border-radius:50%;background:var(--cl-star);opacity:0;
    box-shadow:0 0 6px 2px color-mix(in srgb,var(--cl-star) 55%,transparent);animation:clCometRun 2.4s linear 1 forwards}
  .cl-comet::after{content:'';position:absolute;left:0;top:-38px;width:2px;height:38px;border-radius:2px;background:linear-gradient(to top,var(--cl-star),transparent)}
  .cl-hero{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px;position:relative;z-index:1}
  .cl-hero h2{margin:0 0 14px;font-size:36px;font-weight:800;line-height:1.2;color:var(--cl-head)}
  .cl-hero h2 em{font-style:normal;color:inherit}
  .cl-hero p{color:var(--cl-muted)!important;text-shadow:none!important}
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
  .cl-avimg{border-radius:50%;flex:0 0 auto;border:4px solid var(--cl-panel);object-fit:cover}
  .cl-ring{display:inline-flex;padding:3px;border-radius:50%;background-size:200% 100%;animation:clLoop 3s linear infinite;flex:0 0 auto}
  .cl-ring .cl-avimg{border-width:0}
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
  .cl-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .cl-hint2{color:var(--cl-muted);font-size:13px;margin-top:8px;line-height:1.5}
  .cl-cap{color:var(--cl-muted);font-size:13px;margin:2px 0 10px}
  .cl-top{display:flex;align-items:center;gap:12px;margin:0 6px 6px}
  .cl-top .cl-title-sm{font-size:20px;font-weight:800;color:var(--cl-head)}
  [data-pane=account]{max-width:820px;margin:0 auto}
  [data-pane=account] .cl-card{padding:12px;margin-top:8px}
  [data-pane=account] .cl-lbl{margin:7px 0 4px;font-size:12px}
  [data-pane=account] .cl-in{min-height:34px;padding:7px 10px;font-size:13px}
  [data-pane=account] .cl-btnp.small{padding:7px 12px;font-size:12px}
  [data-pane=account] .cl-avbig{width:76px;height:76px}
  [data-pane=account] .cl-bnwide{height:92px;border-radius:10px}
  [data-pane=account] .cl-fit{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-size:11px}
  [data-pane=account] .cl-urlrow{margin-top:6px}
  [data-pane=account]{max-width:760px;width:100%;margin:0 auto}
  [data-pane=account] .cl-avbig{width:64px;height:64px}
  [data-pane=account] .cl-bnwide{height:76px}
  [data-pane=account] .cl-urlrow .cl-btnp{padding:7px 10px;font-size:12px}
  [data-pane=account] .cl-msg{min-height:14px;margin-top:5px;font-size:12px}
  [data-pane=account] .cl-top{margin-bottom:4px}
  #cl-panel:has([data-pane=account].act) .cl-body{padding:14px 20px}
  @media(max-width:620px){[data-pane=account] .cl-fit{grid-template-columns:1fr}}
  .cl-avbig{width:112px;height:112px;border-radius:50%;overflow:hidden;cursor:pointer;border:2px dashed color-mix(in srgb,var(--cl-accent) 60%,transparent)}
  .cl-avbig .cl-avimg{border:0;width:100%;height:100%}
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
  .cl-offer h2{margin:0 0 6px;font-size:24px;font-weight:800;color:var(--cl-head);text-align:center}
  .cl-contacts{display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:10px}
  .cl-link{display:inline-block;min-width:320px;text-align:center;padding:12px 18px;border-radius:12px;text-decoration:none;
    color:var(--cl-text);font-weight:800;border:1px solid color-mix(in srgb,var(--cl-accent) 35%,transparent);background:var(--cl-field-bg)}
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
  .cl-ip-distance-panel{margin:10px 18px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--cl-accent) 30%,transparent);border-radius:12px;background:var(--cl-field-bg)}
  .cl-ip-distance-panel b{color:var(--cl-head)}
  .cl-ip-distance-panel p{margin:5px 0;color:var(--cl-muted);font-size:13px}
  .cl-ip-distance-row{padding:5px 0;border-top:1px solid color-mix(in srgb,var(--cl-accent) 12%,transparent);font-size:13px}
  .cl-ip-distance-row.good{color:#22c55e}.cl-ip-distance-row.mid{color:#eab308}.cl-ip-distance-row.bad{color:#ef4444}
  .cl-player-open{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;margin-right:6px;border:0;border-radius:50%;background:rgba(127,127,127,.16);color:inherit;font-size:12px;cursor:pointer;vertical-align:middle}
  #f-mech,#f-mechf,.fcard[data-f="mech"]{display:none!important}
  @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
  /* Релизный стиль: никаких декоративных анимаций меню, кроме фоновых звёзд. */
  #cl-panel .cl-comet{animation:clCometRun 2.4s linear 1 forwards!important}
  #cl-panel .cl-nick.role,#cl-panel .cl-badge,#cl-panel .cl-ring{animation:clLoop 4s linear infinite!important}
  #cl-panel .cl-stars{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
  #cl-panel .cl-main{z-index:1}
  .adm{font-weight:900;background:linear-gradient(90deg,#fff 0%,#111 48%,#fff 100%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent;text-shadow:0 0 1px rgba(255,255,255,.25)}
  .job-kind{display:block;margin-top:3px;font-size:11px;font-weight:800;letter-spacing:.04em;color:var(--cl-accent)}
  .cl-pane[data-pane=offer] .offer-card,.cl-pane[data-pane=update] .cl-card{max-width:760px;margin:12px auto;padding:24px}
  .cl-pane[data-pane=offer] .offer-center{text-align:center;margin:20px auto 12px}
  .cl-pane[data-pane=offer] .cl-contacts{text-align:center}
  .cl-about-brand{padding:10px 0 18px;text-align:center;border-bottom:1px solid color-mix(in srgb,var(--cl-accent) 20%,transparent);margin-bottom:16px}
  .cl-about-brand b{display:block;font-size:30px;font-weight:900;letter-spacing:-.04em;color:var(--cl-head)}
  .cl-about-brand span{display:inline-block;margin-top:6px;padding:5px 10px;border-radius:20px;background:color-mix(in srgb,var(--cl-accent) 12%,transparent);font-size:11px;font-weight:800;letter-spacing:.04em;color:var(--cl-accent)}
  .cl-about-brand p{margin:10px 0 0;color:var(--cl-muted);font-size:13px}
  .cl-fit input[type=range],.cl-range{accent-color:var(--cl-accent);height:9px;border-radius:20px}
  .cl-fit input[type=range]::-webkit-slider-thumb,.cl-range::-webkit-slider-thumb{box-shadow:0 2px 8px rgba(0,0,0,.4);border:2px solid var(--cl-panel);width:20px;height:20px;border-radius:50%}
  /* Мягкая анимация интерфейса без резких скачков. */
  @keyframes clMenuBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.055)}}
  #cl-panel .cl-tab,#cl-panel .cl-btnp,#cl-panel .cl-mode,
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
  #cl-work-timer{position:absolute;z-index:20;left:50%;top:calc(100% + 6px);transform:translateX(-50%);display:none;pointer-events:none;padding:4px 9px;border-radius:8px;background:rgba(5,5,10,.82);border:1px solid rgba(255,255,255,.2);color:#fff;font:700 11px/1.2 Consolas,monospace;white-space:nowrap;backdrop-filter:blur(8px)}
  #cl-toast-stack{position:fixed;z-index:2147483647;top:18px;left:16px;right:16px;display:flex;flex-direction:column;gap:8px;pointer-events:none}
  #cl-release{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.58);backdrop-filter:blur(5px);opacity:0;visibility:hidden;transition:opacity .35s ease,visibility .35s ease}
  #cl-auth-modal,#cl-profile-media-modal{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(0,0,0,.68);backdrop-filter:blur(7px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .24s ease,visibility .24s ease}
  #cl-auth-modal.open,#cl-profile-media-modal.open{opacity:1;visibility:visible;pointer-events:auto}
  .cl-auth-window,.cl-media-window{width:min(470px,94vw);max-height:min(86vh,760px);overflow:auto;padding:22px;border-radius:18px;background:#111116;color:#f5f5f7;border:1px solid rgba(255,255,255,.2);box-shadow:0 24px 80px rgba(0,0,0,.62)}
  .cl-auth-window h2,.cl-media-window h2{margin:0 0 6px;text-align:center;font-size:21px;color:#fff}
  .cl-auth-window .cl-lbl,.cl-media-window .cl-lbl{color:#d8d8df}
  .cl-auth-window .cl-in,.cl-media-window .cl-in{background:#1b1b22;color:#fff}
  .cl-auth-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
  .cl-auth-actions .cl-btnp{margin-top:0}
  .cl-modal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
  .cl-modal-close{border:0;background:transparent;color:#ddd;font-size:22px;cursor:pointer;padding:4px 8px}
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
  .cl-garbage-head{display:flex;align-items:center;justify-content:space-between;font-size:17px}
  .cl-garbage-head button{border:0;background:transparent;color:inherit;font-size:20px;cursor:pointer}
  .cl-garbage-card p{color:#c4c4ca;font-size:12px}
  #cl-garbage-options{display:grid;grid-template-columns:1fr;gap:5px;margin:12px 0}
  #cl-garbage-options label{display:flex;gap:9px;align-items:center;padding:7px 8px;border-radius:8px;background:rgba(255,255,255,.05);font-size:13px;cursor:pointer}
  #cl-garbage-options input{accent-color:#9ca3af}
  body tr[data-cl-garbage-hidden]{display:none!important}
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
  #cl-panel .cl-pane[data-pane=offer] .offer-card{margin:0 auto;padding:12px 24px 18px}
  #cl-panel .cl-pane[data-pane=offer] .offer-center{margin:2px auto 10px}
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
  /* 6.3.0 */
  #cl-launch-avatar{position:relative;display:flex;align-items:center;justify-content:center}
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
  .pf-hero #cl-av-zone img,.pf-hero #cl-av-zone .cl-letter{width:100%!important;height:100%!important}
  .pf-hint{font-size:11px;color:var(--cl-muted);text-align:right;margin-bottom:8px}
  .pf-card{margin-top:8px;padding:11px 14px;border-radius:12px;border:1px solid rgba(127,127,127,.22)}
  .pf-card summary{cursor:pointer;font-weight:800;font-size:13px}
  .pf-card[open] summary{margin-bottom:8px}
  .pf-card .cl-btnp{margin-top:8px}
  .pf-tools{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.pf-tools .cl-in{flex:1;min-width:180px;margin:0}.pf-tools .cl-btnp{margin:0}
  .pf-size{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-weight:800;font-size:13px}
  #cl-size,#cl-ny-mode{display:flex;padding:3px;border-radius:10px;background:rgba(127,127,127,.14)}
  #cl-size button,#cl-ny-mode button{border:0;background:none;color:inherit;font:700 12px system-ui;padding:6px 12px;border-radius:8px;cursor:pointer}
  #cl-size button.act,#cl-ny-mode button.act{background:var(--cl-accent);color:var(--cl-on-accent)}
  .pf-exit{display:flex;gap:8px;justify-content:center;margin-top:12px}
  #cl-toast-stack{top:70px}
  #cl-toast-stack[data-v=bottom]{top:auto;bottom:24px}
  #cl-toast-stack[data-side=left]{left:0;right:auto}
  #cl-toast-stack[data-side=right]{right:0;left:auto}
  .cl-chip{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);border-radius:8px;padding:7px 8px;font:600 12px system-ui;text-align:left;cursor:pointer}
  .cl-search{width:100%;box-sizing:border-box;margin:10px 0 6px}
  .cl-typelist{display:grid;gap:4px;max-height:50vh;overflow:auto}
  .cl-typelist .cl-tg{display:flex;justify-content:space-between;gap:9px;align-items:center;padding:7px 8px;border-radius:8px;background:rgba(255,255,255,.05);font-size:12px;cursor:pointer}
  /* 6.2 */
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
  .cl-media-window{position:relative}
  .cl-frost{position:absolute;inset:0;pointer-events:none;z-index:25;overflow:hidden;border-radius:inherit;box-shadow:inset 0 0 14px rgba(190,228,255,.55),inset 0 0 0 1px rgba(225,244,255,.65)}
  #cl-panel>.cl-frost{border-radius:19px}
  .cl-frost i{position:absolute;opacity:.85}
  /* строки проверок: время сверху, текст на всю ширину */
  #cl-win .r{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:8px 14px;padding:10px 14px;border:1px solid rgba(127,127,127,.22);border-radius:12px}
  #cl-win .r .d{font-size:11px;opacity:.65;flex:1}
  #cl-win .r .t{order:3;flex-basis:100%;min-width:0;line-height:1.55;word-break:break-word}
  #cl-win .r .cl-player-open{order:2;margin:0}
  #cl-win.simple .r.sel-able{cursor:default}
  .cl-simwrap{white-space:nowrap}
  .cl-simtip{left:0!important;top:calc(100% + 6px)!important;margin:0!important;transform:none!important;background:#14151c!important;color:#eef!important;white-space:pre-line;z-index:60!important}
  .ac-title{font:800 14px/1.4 system-ui;margin:8px 0 2px}
  .ac-kv{font:500 12.5px/1.55 system-ui;word-break:break-word}.ac-kv b{font-weight:700}
  .ac-prop{margin-bottom:8px}.ac-prop h5{margin:0 0 2px;font:800 12.5px system-ui}
  .ac-more{margin-top:6px}.ac-more summary{cursor:pointer;font:700 12px system-ui}
  .ac-sec summary{cursor:pointer;font:800 12px system-ui}
  .ac-log{padding:5px 0;border-top:1px solid rgba(255,255,255,.08);font:500 12px/1.45 system-ui;word-break:break-word}
  .ac-log time{display:block;font-size:10px;color:#8d93b8}
  /* 6.4: буква вместо аватарки */
  .cl-letter{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;box-sizing:border-box;border-radius:50%;background:#0b0b0d;color:#fff;font-weight:800;line-height:1;user-select:none}
  /* без новогоднего режима */
  :host(.cl-nony) #cl-panel .cl-head::before{display:none!important}
  :host(.cl-nony) #cl-panel>.cl-head{padding-top:12px}
  /* анимации в закрытых окнах не крутятся */
  #cl-panel:not(.open) *,#cl-panel:not(.open),#cl-win:not(.open) *,#cl-release:not(.open) *{animation-play-state:paused!important}
  #cl-loginpill{position:fixed;right:16px;bottom:16px;padding:9px 14px;border-radius:8px;border:1px solid #333;background:#050505;color:#fff;font:700 12px/1 system-ui,sans-serif;cursor:pointer}
  /* уведомления */
  /* строгое окно входа */
  #cl-auth-modal{background:rgba(0,0,0,.82)!important}
  .cl-auth-window{background:#050505!important;border:1px solid #232326!important;border-radius:12px!important;box-shadow:0 24px 70px rgba(0,0,0,.7)!important}
  .cl-auth-window .au-logo{width:60px;height:60px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#000!important;border:1px solid #3a3a3f;box-shadow:none!important;color:#fff;font-size:26px;font-weight:800}
  .cl-auth-window h2{letter-spacing:.14em;text-transform:uppercase;font-size:15px!important}
  .cl-auth-window .cl-lbl{color:#77777f!important;text-align:left}
  .cl-auth-window .cl-in{background:#0d0d0f!important;border:1px solid #26262b!important;border-radius:6px!important;color:#fff!important;text-align:left;text-align-last:left}
  .cl-auth-window .cl-in:focus{border-color:#fff!important;box-shadow:none!important}
  .cl-auth-window select.cl-in option{background:#0d0d0f}
  .cl-auth-window #cl-a-login{background:#fff!important;color:#000!important;border-radius:6px!important;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
  .cl-auth-window #cl-a-reg{color:#b4b4bc!important;background:none!important}
  #cl-a-forgot{display:block;width:100%;margin-top:6px;border:0;background:none;color:#b4b4bc;text-decoration:underline;cursor:pointer;font-size:12px}
  #cl-a-forgot[hidden]{display:none}
  /* 6.5: аватарка ровно по центру, обводка одной толщины */
  .cl-ring{display:inline-flex!important;align-items:center;justify-content:center;box-sizing:content-box;padding:3px!important;margin:0;line-height:0;border-radius:50%!important;width:auto;height:auto;flex:0 0 auto;aspect-ratio:1}
  .cl-ring>.cl-avclip{display:block!important;margin:0!important;padding:0!important;line-height:0;border-radius:50%;overflow:hidden;flex:0 0 auto}
  span.cl-letter.cl-avimg{display:flex!important;align-items:center;justify-content:center;margin:0!important;padding:0!important;line-height:1!important;text-align:center;color:#fff!important;-webkit-text-fill-color:#fff!important;background:#0b0b0d!important;text-shadow:none}
  #cl-launch-avatar .cl-ring{max-width:none;max-height:none}
  #cl-launch-avatar .cl-ring .cl-avimg{width:100%!important;height:100%!important}
  /* 6.7: ровная обводка в цвет роли */
  #cl-panel .cl-ring,.cl-ring{border:3px solid;padding:2px!important;background:none!important;animation:none!important;box-sizing:content-box}
  #cl-launch-avatar .cl-ring{padding:0!important}
  /* 7.0: без постоянных анимаций и размытий - легче для слабых ПК */
  .cl-dot,.cl-dot.off,.cl-dot.warn,#cl-btn.b-yellow::after,#cl-btn.b-red::after,#cl-panel .cl-tab.act svg,#cl-panel .cl-nick.role,.cl-nick.role,#cl-panel .cl-badge,.cl-badge,#cl-panel.cl-pg,#cl-panel.cl-ag .cl-sw input:checked,#cl-profmenu .pm-head b,.cl-title b,.flame,.flame .fl-o,.flame .fl-m,.flame .fl-c,.cl-zzz span{animation:none!important}
  #cl-warn,#cl-del,#cl-dead,#cl-release,#cl-auth-modal,#cl-profile-media-modal,#cl-garbage-window,.cl-float{backdrop-filter:none!important}
  #cl-panel:not(.open),#cl-win:not(.open),#cl-release:not(.open),#cl-auth-modal:not(.open),#cl-profile-media-modal:not(.open){content-visibility:hidden}
  .cl-line,.ac-log,.ch-item{content-visibility:auto;contain-intrinsic-size:auto 28px}
  #cl-loginpill{left:16px;right:auto!important}
  /* уведомления 1.0 */
  .cl-toast{position:relative;overflow:hidden;pointer-events:auto;visibility:visible;display:grid;grid-template-columns:34px 1fr 18px;column-gap:12px;align-items:start;width:min(340px,92vw);box-sizing:border-box;margin:0 12px;padding:14px 14px 17px;border:1px solid rgba(255,255,255,.1);border-radius:16px;background:linear-gradient(160deg,#1d1d23,#0e0e11);color:#fff;box-shadow:0 14px 34px rgba(0,0,0,.5);font-family:system-ui,sans-serif}
  .cl-toast .t-ico{grid-row:1/3;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#9B2D30,#FF0000);color:#fff;font:900 15px/1 system-ui;font-style:normal}
  .cl-toast b{grid-column:2;font-size:14px;font-weight:800;line-height:1.3;margin:0 0 3px}
  .cl-toast span{grid-column:2;display:block;font-size:12.5px;font-weight:500;line-height:1.5;color:#b9b9c4}
  .cl-toast .t-x{grid-column:3;grid-row:1;border:0;background:none;color:#75757f;cursor:pointer;padding:0;font-size:12px}
  .cl-toast .t-x:hover{color:#fff}
  .cl-toast u{position:absolute;left:0;bottom:0;height:3px;width:100%;background:linear-gradient(90deg,#9B2D30,#FF0000);transform-origin:left;animation:clToastBar linear forwards}
  @keyframes clToastBar{to{transform:scaleX(0)}}
  /* 1.0: о скрипте */
  .about-head{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin:0 6px}
  .about-head b{display:block;font-size:22px;font-weight:900;color:var(--cl-head)}
  .about-head span{font-size:12px;color:var(--cl-muted)}
  .about-btns{display:flex;gap:8px}.about-btns .cl-btnp{margin:0}
  .about-state{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:10px 6px 12px;padding:8px 12px;border-radius:12px;background:var(--cl-field-bg);font-size:12px;color:var(--cl-head)}
  .about-state .cl-msg{margin:0}.about-state .cl-sw{margin:0 0 0 auto;gap:8px}
  #cl-verlist{margin:0 6px}
  .ver-tabs{display:flex;flex-wrap:wrap;gap:6px}
  .ver-tabs button{min-width:62px;padding:6px 9px;border-radius:10px;border:1px solid color-mix(in srgb,var(--cl-head) 16%,transparent);background:var(--cl-field-bg);color:var(--cl-head);cursor:pointer;font-family:system-ui}
  .ver-tabs b{display:block;font-size:12px}.ver-tabs small{font-size:10px;opacity:.65}
  .ver-tabs button.act{background:linear-gradient(135deg,#9B2D30,#FF0000);border-color:transparent;color:#fff}
  .ver-view{margin-top:12px;padding:14px 16px;border-radius:14px;border:1px solid color-mix(in srgb,var(--cl-head) 14%,transparent);color:var(--cl-head)}
  .ver-view h4{margin:0;font-size:16px}.ver-view p{margin:4px 0 0;font-size:11px;color:var(--cl-muted)}
  .cl-by{position:absolute;left:0;right:0;bottom:10px;text-align:center;font-size:11px;font-weight:900;letter-spacing:.14em;background:linear-gradient(90deg,#9B2D30,#FF0000);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;pointer-events:none}
  .au-terms{margin-top:12px;padding-top:10px;border-top:1px solid #1f1f23;font-size:10.5px;line-height:1.45;color:#77777f;text-align:center}
  /* 7.0: список обновлений */
  #cl-verlist .ver{margin:10px 6px;border-radius:14px}
  #cl-verlist .ver summary{cursor:pointer}
  #cl-verlist summary b{font-size:15px}
  #cl-verlist summary small{display:block;margin-top:3px;font-size:11px;font-weight:600;color:var(--cl-muted)}
  .ch-group{margin:12px 0 0}
  .ch-group h5{display:inline-flex;align-items:center;gap:7px;margin:0 0 6px;padding:4px 10px;border-radius:20px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#fff;background:#4b5563}
  .ch-group h5.t-Добавлено{background:#15803d}.ch-group h5.t-Изменено{background:#1d4ed8}.ch-group h5.t-Исправлено{background:#b45309}.ch-group h5.t-Удалено{background:#b91c1c}
  .ch-group h5 em{font-style:normal;opacity:.75}
  .ch-group ul{margin:0;padding:0 0 0 18px;list-style:disc}
  .ch-group li{margin:4px 0;font-size:13px;line-height:1.5}
  .cl-pane.cl-home{position:relative}
  /* поиск: три кнопки пошире */
  .fcards{grid-template-columns:repeat(3,minmax(0,200px))!important;max-width:660px!important}
  .cl-soon{text-align:center;padding:34px 18px!important;font-weight:700;color:var(--cl-head)}
  /* компактная «Стоп» */
  .cl-btnp.cl-stop{width:auto!important;min-width:0!important;flex:0 0 auto!important;min-height:0!important;height:30px!important;padding:0 14px!important;font-size:11px!important;margin-left:auto!important;margin-right:auto!important;align-self:center;transition:background .2s ease,color .2s ease,border-color .2s ease!important}
  .cl-btnp.cl-stop:not(.on){display:none!important}
  .cl-btnp.cl-stop:hover{background:#8f1d1d!important;border-color:#b02a2a!important;color:#fff!important}
  /* подписи всегда контрастны фону меню */
  #cl-panel .cl-status{background:var(--cl-field-bg)!important;color:var(--cl-head)!important;text-shadow:none!important;border:1px solid color-mix(in srgb,var(--cl-head) 18%,transparent)}
  #cl-panel .cl-status *{color:var(--cl-head)!important;text-shadow:none!important}
  #cl-panel .cl-status .cl-dot{color:transparent!important}
  #cl-panel .tcard b,#cl-panel .fcard b,#cl-panel .cl-title-sm{color:var(--cl-head)!important;-webkit-text-fill-color:var(--cl-head)}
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
  const splitKw = s => s.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  const plural = (n, f) => {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return f[0];
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return f[1];
    return f[2];
  };
  // Женский ник: имя (часть до первого «_», «.» или «-») оканчивается на а/я/ia/ya

  const inRange = (amt, r) => (!r[0] || amt >= r[0]) && (!r[1] || amt <= r[1]);
  const numIn = sel => { const v = q(sel).value.trim(); return v ? Number(v.replace(/[ ,]/g, '')) || 0 : 0; };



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
      body.cl-ip-hide .cl-ipv { color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:0 0 7px rgba(150,150,150,.95)!important; user-select:none; }
      body tr[data-cl-garbage-hidden], body tr[data-cl-type-hidden] { display:none !important; }
      ${codeRule}`;
    if (idx) {
      if (idx.money) css += `body.cl-money-hide table tr > :nth-child(${idx.money}) { display: none !important; }`;
      if (idx.date) css += `body.cl-date-hide table tr > :nth-child(${idx.date}) { display: none !important; }`;
      if (idx.ip) css += `body.cl-ip-hide table tbody tr > td:nth-child(${idx.ip}):not([data-cl-ipdone]), body.cl-ip-hide table tbody tr > td:nth-child(${idx.ip}):not([data-cl-ipdone]) * { color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:0 0 7px rgba(150,150,150,.95)!important; }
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
  function siteIsDark() {
    for (const el of [document.body, document.documentElement]) {
      const c = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || []).map(Number);
      if (c.length >= 3 && c[3] !== 0) return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] < 128;
    }
    return false;
  }
  function syncBody() {
    const bg = bgMode();
    const look = bg === 'img' ? 'glass' : (bg === 'black' || siteIsDark() ? 'black' : 'white');
    if (document.body.dataset.clBtn !== look) document.body.dataset.clBtn = look;
    document.body.classList.toggle('cl-bg-on', working() && !!bgMode());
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
    if (working()) mark();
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
    const solid = 'appearance:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:32px;margin:0;padding:0 12px;border-radius:8px;font:700 12px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap';
    button.style.cssText = solid;
    bans.style.cssText = solid;
  }

  const FROST_H = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScyNDAnIGhlaWdodD0nMTYnPjxkZWZzPjxyYWRpYWxHcmFkaWVudCBpZD0nZyc+PHN0b3Agb2Zmc2V0PScwJyBzdG9wLWNvbG9yPScjZWFmN2ZmJyBzdG9wLW9wYWNpdHk9Jy44Jy8+PHN0b3Agb2Zmc2V0PScxJyBzdG9wLWNvbG9yPScjYmZlM2ZmJyBzdG9wLW9wYWNpdHk9JzAnLz48L3JhZGlhbEdyYWRpZW50PjwvZGVmcz48Y2lyY2xlIGN4PScxJyBjeT0nMCcgcj0nNy43JyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTS0yLjAgNi4zTDAuMyAxMC43JyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC42JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNjQnLz48Y2lyY2xlIGN4PScxMicgY3k9JzAnIHI9JzcuMicgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzE4JyBjeT0nMCcgcj0nNi45JyBmaWxsPSd1cmwoI2cpJy8+PGNpcmNsZSBjeD0nMjknIGN5PScwJyByPSc0LjgnIGZpbGw9J3VybCgjZyknLz48Y2lyY2xlIGN4PSczMycgY3k9JzAnIHI9JzguNCcgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzQ0JyBjeT0nMCcgcj0nOC44JyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTQzLjQgNS40TDQ2LjQgOC4wJyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC45JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNDcnLz48Y2lyY2xlIGN4PSc1NicgY3k9JzAnIHI9JzUuNScgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzYyJyBjeT0nMCcgcj0nNy4wJyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTY1LjMgNC4xTDY5LjIgNC4wJyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMS4wJyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNTEnLz48Y2lyY2xlIGN4PSc3MScgY3k9JzAnIHI9JzYuNCcgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzgyJyBjeT0nMCcgcj0nOC4yJyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTg2LjIgNC43TDkwLjYgNC43JyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC42JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNTInLz48Y2lyY2xlIGN4PSc4OCcgY3k9JzAnIHI9JzguOCcgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J005MC41IDUuM0w5NC42IDYuMycgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzAuOCcgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjcwJy8+PGNpcmNsZSBjeD0nOTknIGN5PScwJyByPSc3LjknIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMTAyLjIgNC45TDEwNi4zIDUuNCcgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzAuNicgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjY2Jy8+PGNpcmNsZSBjeD0nMTA2JyBjeT0nMCcgcj0nNS43JyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTEwNC41IDYuNkwxMDcuOCAxMC4yJyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC45JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNTEnLz48Y2lyY2xlIGN4PScxMTYnIGN5PScwJyByPSc0LjknIGZpbGw9J3VybCgjZyknLz48Y2lyY2xlIGN4PScxMjQnIGN5PScwJyByPSc0LjInIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMTIxLjEgMy42TDEyMS44IDYuOCcgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzAuOScgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjUzJy8+PGNpcmNsZSBjeD0nMTM1JyBjeT0nMCcgcj0nNi4xJyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTEzOC42IDUuNEwxNDMuNSA1LjcnIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScxLjAnIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC40MScvPjxjaXJjbGUgY3g9JzE0NScgY3k9JzAnIHI9JzguNycgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J00xNDQuMyA1LjlMMTQ3LjIgOS4yJyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC43JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNDMnLz48Y2lyY2xlIGN4PScxNTInIGN5PScwJyByPSc2LjMnIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMTQ3LjcgNC45TDE0OC42IDkuNCcgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzAuOCcgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjcxJy8+PGNpcmNsZSBjeD0nMTYyJyBjeT0nMCcgcj0nNS41JyBmaWxsPSd1cmwoI2cpJy8+PGNpcmNsZSBjeD0nMTc0JyBjeT0nMCcgcj0nNy4xJyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTE3My44IDMuNUwxNzUuOCA1LjEnIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScxLjAnIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC40MycvPjxjaXJjbGUgY3g9JzE3OScgY3k9JzAnIHI9JzcuOScgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J00xNzcuMSA1LjFMMTc5LjEgOC41JyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC44JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNjEnLz48Y2lyY2xlIGN4PScxODgnIGN5PScwJyByPSc2LjQnIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMTg1LjcgNS4xTDE4Ny43IDguNScgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzAuOScgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjQ5Jy8+PGNpcmNsZSBjeD0nMTk1JyBjeT0nMCcgcj0nNi43JyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTE5Ni45IDUuMEwyMDAuNiA2LjMnIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScwLjknIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC41NScvPjxjaXJjbGUgY3g9JzIwNicgY3k9JzAnIHI9JzcuMicgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J00yMDQuMSA1LjlMMjA2LjUgOS43JyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMS4wJyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNTEnLz48Y2lyY2xlIGN4PScyMTknIGN5PScwJyByPSc4LjgnIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMjE4LjcgNC42TDIyMS4zIDYuNycgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzEuMScgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjQ1Jy8+PGNpcmNsZSBjeD0nMjI2JyBjeT0nMCcgcj0nNy42JyBmaWxsPSd1cmwoI2cpJy8+PGNpcmNsZSBjeD0nMjM1JyBjeT0nMCcgcj0nNi4xJyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTIzNC4wIDUuOEwyMzYuOCA5LjAnIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScwLjYnIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC42MCcvPjxjaXJjbGUgY3g9JzEwNicgY3k9JzknIHI9JzAuNScgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PScxMTMnIGN5PSc0JyByPScwLjQnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nNDYnIGN5PScxJyByPScwLjcnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nNTcnIGN5PScxMicgcj0nMC40JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzI4JyBjeT0nMTEnIHI9JzAuNicgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PScxMzEnIGN5PSc1JyByPScwLjcnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMTk1JyBjeT0nOScgcj0nMC42JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzIzMCcgY3k9JzEzJyByPScwLjgnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMjYnIGN5PSc4JyByPScwLjgnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nOTAnIGN5PSc2JyByPScwLjUnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMjMxJyBjeT0nMTInIHI9JzAuOCcgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PScxMDAnIGN5PSc1JyByPScxLjAnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMjknIGN5PSc4JyByPScwLjcnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMycgY3k9JzcnIHI9JzAuNicgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PSc2NCcgY3k9JzMnIHI9JzEuMCcgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PScxNTUnIGN5PSc4JyByPScwLjgnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMTI4JyBjeT0nNScgcj0nMC42JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzE3OScgY3k9JzgnIHI9JzAuNCcgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PScyMTMnIGN5PSc4JyByPScwLjQnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMTcwJyBjeT0nOScgcj0nMC43JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjwvc3ZnPg==';
  const FROST_V = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScxNicgaGVpZ2h0PScyNDAnPjxkZWZzPjxyYWRpYWxHcmFkaWVudCBpZD0nZyc+PHN0b3Agb2Zmc2V0PScwJyBzdG9wLWNvbG9yPScjZWFmN2ZmJyBzdG9wLW9wYWNpdHk9Jy44Jy8+PHN0b3Agb2Zmc2V0PScxJyBzdG9wLWNvbG9yPScjYmZlM2ZmJyBzdG9wLW9wYWNpdHk9JzAnLz48L3JhZGlhbEdyYWRpZW50PjwvZGVmcz48ZyB0cmFuc2Zvcm09J21hdHJpeCgwIDEgMSAwIDAgMCknPjxjaXJjbGUgY3g9Jy0wJyBjeT0nMCcgcj0nNS45JyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTIuOSA1LjZMNy41IDYuNCcgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzEuMCcgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjQwJy8+PGNpcmNsZSBjeD0nOScgY3k9JzAnIHI9JzcuMScgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J00xMS42IDMuMEwxNC4zIDMuMScgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzEuMCcgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjYzJy8+PGNpcmNsZSBjeD0nMTYnIGN5PScwJyByPSc0LjYnIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMTYuNCA2LjdMMjAuMiA5LjgnIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScwLjgnIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC41OScvPjxjaXJjbGUgY3g9JzI1JyBjeT0nMCcgcj0nNS41JyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTIzLjIgNS41TDI1LjggOC43JyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC43JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNTMnLz48Y2lyY2xlIGN4PSczNScgY3k9JzAnIHI9JzguMCcgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J00zNy40IDYuMEw0Mi4wIDcuMScgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzAuOCcgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjY4Jy8+PGNpcmNsZSBjeD0nNDInIGN5PScwJyByPSc2LjEnIGZpbGw9J3VybCgjZyknLz48Y2lyY2xlIGN4PSc1NCcgY3k9JzAnIHI9JzguNScgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzYwJyBjeT0nMCcgcj0nNC40JyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTYwLjEgNi43TDY0LjAgOS43JyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC45JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNTMnLz48Y2lyY2xlIGN4PSc3MicgY3k9JzAnIHI9JzQuOScgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J003MS40IDYuOEw3NC44IDEwLjUnIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScwLjknIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC40MicvPjxjaXJjbGUgY3g9JzgwJyBjeT0nMCcgcj0nOS4wJyBmaWxsPSd1cmwoI2cpJy8+PGNpcmNsZSBjeD0nODgnIGN5PScwJyByPSc3LjEnIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNOTAuNiAyLjlMOTMuMyAzLjAnIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScxLjAnIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC42MicvPjxjaXJjbGUgY3g9Jzk4JyBjeT0nMCcgcj0nOC4zJyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTk3LjYgNC4xTDk5LjcgNi4yJyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC45JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNTMnLz48Y2lyY2xlIGN4PScxMTAnIGN5PScwJyByPSc1LjYnIGZpbGw9J3VybCgjZyknLz48Y2lyY2xlIGN4PScxMTUnIGN5PScwJyByPSc3LjEnIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMTE3LjcgNS4xTDEyMi4wIDUuNicgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzEuMCcgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjQxJy8+PGNpcmNsZSBjeD0nMTI3JyBjeT0nMCcgcj0nNS4yJyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTEyNi4wIDMuOEwxMjcuNSA2LjInIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScwLjgnIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC40NycvPjxjaXJjbGUgY3g9JzEzNycgY3k9JzAnIHI9JzUuOCcgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzE0MScgY3k9JzAnIHI9JzguOScgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J00xNDQuMyA2LjFMMTQ5LjIgNy4yJyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC42JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNzInLz48Y2lyY2xlIGN4PScxNTEnIGN5PScwJyByPSc1LjknIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMTUwLjIgNi45TDE1My42IDEwLjYnIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScwLjknIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC41MScvPjxjaXJjbGUgY3g9JzE2MCcgY3k9JzAnIHI9JzYuOCcgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzE3MycgY3k9JzAnIHI9JzUuOScgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzE4MicgY3k9JzAnIHI9JzYuNScgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzE5MCcgY3k9JzAnIHI9JzQuNCcgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzE5OCcgY3k9JzAnIHI9JzYuOCcgZmlsbD0ndXJsKCNnKScvPjxjaXJjbGUgY3g9JzIwNycgY3k9JzAnIHI9JzguNycgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J00yMTEuNiA1LjZMMjE2LjcgNS43JyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC45JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNjgnLz48Y2lyY2xlIGN4PScyMTgnIGN5PScwJyByPSc0LjMnIGZpbGw9J3VybCgjZyknLz48cGF0aCBkPSdNMjE3LjUgNC41TDIxOS43IDcuMScgc3Ryb2tlPScjZDllZmZmJyBzdHJva2Utd2lkdGg9JzEuMCcgc3Ryb2tlLWxpbmVjYXA9J3JvdW5kJyBvcGFjaXR5PScwLjUwJy8+PGNpcmNsZSBjeD0nMjI2JyBjeT0nMCcgcj0nNi4zJyBmaWxsPSd1cmwoI2cpJy8+PHBhdGggZD0nTTIyNi4zIDUuMkwyMjkuMiA3LjQnIHN0cm9rZT0nI2Q5ZWZmZicgc3Ryb2tlLXdpZHRoPScwLjgnIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgb3BhY2l0eT0nMC40MicvPjxjaXJjbGUgY3g9JzIzMicgY3k9JzAnIHI9JzguMScgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J00yMzAuOCA0LjhMMjMyLjggNy45JyBzdHJva2U9JyNkOWVmZmYnIHN0cm9rZS13aWR0aD0nMC45JyBzdHJva2UtbGluZWNhcD0ncm91bmQnIG9wYWNpdHk9JzAuNjgnLz48Y2lyY2xlIGN4PScxNjMnIGN5PSc2JyByPScwLjQnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMTYnIGN5PSc1JyByPScwLjcnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nODAnIGN5PScxMCcgcj0nMC40JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzIzNycgY3k9JzExJyByPScwLjUnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nNDYnIGN5PSc0JyByPScwLjUnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nODknIGN5PScxMCcgcj0nMC43JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzU3JyBjeT0nNCcgcj0nMC43JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzUnIGN5PScyJyByPScwLjknIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMTQ1JyBjeT0nNCcgcj0nMC40JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzIzNCcgY3k9JzEwJyByPScwLjknIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMjMyJyBjeT0nMicgcj0nMC42JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzgzJyBjeT0nMTEnIHI9JzAuNicgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PScxNDcnIGN5PSc4JyByPScwLjcnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nNDEnIGN5PSc4JyByPScwLjUnIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PGNpcmNsZSBjeD0nMTUwJyBjeT0nNScgcj0nMC43JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzE3NicgY3k9JzQnIHI9JzAuNycgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PScxMTMnIGN5PScxMScgcj0nMC42JyBmaWxsPScjZmZmJyBvcGFjaXR5PScuNycvPjxjaXJjbGUgY3g9JzE3MicgY3k9JzQnIHI9JzAuNycgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PScxMCcgY3k9JzMnIHI9JzAuNScgZmlsbD0nI2ZmZicgb3BhY2l0eT0nLjcnLz48Y2lyY2xlIGN4PScxNTYnIGN5PSc2JyByPScwLjknIGZpbGw9JyNmZmYnIG9wYWNpdHk9Jy43Jy8+PC9nPjwvc3ZnPg==';
  // ледяная кромка по всему контуру окон скрипта
  function addFrost(...hosts) {
    hosts.forEach(host => {
      if (!host || host.querySelector(':scope > .cl-frost')) return;
      const box = document.createElement('div');
      box.className = 'cl-frost';
      box.innerHTML = `<i style="left:0;right:0;top:0;height:16px;background:url(${FROST_H}) repeat-x"></i>
        <i style="left:0;right:0;bottom:0;height:16px;background:url(${FROST_H}) repeat-x;transform:scaleY(-1)"></i>
        <i style="left:0;top:0;bottom:0;width:16px;background:url(${FROST_V}) repeat-y"></i>
        <i style="right:0;top:0;bottom:0;width:16px;background:url(${FROST_V}) repeat-y;transform:scaleX(-1)"></i>`;
      host.appendChild(box);
    });
  }
  // 'max' - всё с полными эффектами, 'full' - всё облегчённое, 'lite' - только снег, 'off' - ничего
  const nyMode = () => { const v = cfg('newYear'); return v === false || v === 'off' ? 'off' : (v === 'lite' || v === 'max' ? v : 'full'); };
  const nyRich = () => nyMode() === 'max' || nyMode() === 'full';   // гирлянды, иней, сугроб
  function syncNewYear(logged) {
    const mode = nyMode();
    uiHost.classList.toggle('cl-nony', !nyRich());
    if (nyRich()) addFrost(q('#cl-panel'), q('#cl-win'), q('.cl-media-window'));
    else qa('.cl-frost').forEach(el => el.remove());
    qa('.cl-frost').forEach(el => { el.style.display = logged ? '' : 'none'; });
    const decor = document.getElementById('cl-ny-decor');
    if (decor && (!logged || decor.dataset.mode !== mode)) decor.remove();
    if (mode !== 'off' && logged) installSeasonalDecor();
  }
  let wasWorking = null, authDismissed = false;
  function applyAuthVisibility() {
    const logged = isLogged();
    ['#cl-btn', '#cl-bubble', '#cl-toast-stack'].forEach(sel => { const el = q(sel); if (el) el.style.visibility = logged ? '' : 'hidden'; });
    const pill = q('#cl-loginpill');
    if (pill) pill.style.display = !logged && authDismissed && !q('#cl-auth-modal').classList.contains('open') ? '' : 'none';
    syncNewYear(logged);
    const now = working();
    if (now || wasWorking === false) { wasWorking = now; return; }
    wasWorking = false;
    // доступа нет: всё, что скрипт показывал, убирается
    dropToasts();
    q('#cl-bantip')?.classList.remove('show');
    ['#cl-win', '#cl-release', '#cl-upopup', '#cl-warn', '#cl-profile-media-modal'].forEach(sel => q(sel)?.classList.remove('open'));
    if (!logged) panel?.classList.remove('open');
    document.querySelectorAll('.cl-quick-privacy,.cl-marks,.cl-km').forEach(el => el.remove());
    document.querySelectorAll('.cl-ipv,.cl-adm-site,.cl-ipwrap').forEach(el => el.replaceWith(...el.childNodes));
    document.querySelectorAll('[data-cl-ipdone],[data-cl-garbage-hidden],[data-cl-type-hidden]').forEach(el => {
      el.removeAttribute('data-cl-ipdone'); el.removeAttribute('data-cl-garbage-hidden'); el.removeAttribute('data-cl-type-hidden'); el.style.whiteSpace = ''; delete el.__clKm;
    });
    document.querySelectorAll('table tbody tr').forEach(row => { delete row.__clD; delete row.__clG; });
    qa('.cl-float,#cl-garbage-window').forEach(el => el.classList.remove('open'));
    q('#cl-profmenu')?.remove();
  }
  // ошибка в одном шаге не должна ломать остальные
  function safe(fn) { try { return fn(); } catch (e) { console.warn('[LogsHelper]', e); return undefined; } }
  let pageObserver = null;
  function syncSite(force) {
    safe(applyAuthVisibility);
    safe(syncBody);
    safe(ensureQuickPrivacyControls);
    safe(ensureGarbageButton);
    safe(applyGarbageFilter);
    applyTypeExclusions().catch(e => console.warn('[LogsHelper]', e));
    const idx = safe(() => (working() ? colIdx() : null)) || null;
    curIdx = idx;
    const key = idx ? `${idx.ip}|${idx.money}|${idx.date}` : '';
    if (force || key !== lastIdx) {
      lastIdx = key;
      safe(() => { siteStyle.textContent = working() ? buildSiteCss(idx) : ''; });
    }
    safe(() => decorateRows(idx));
    pageObserver?.takeRecords();   // свои же изменения повторно не обрабатываем
  }

  const bgHost = document.createElement('div');
  bgHost.id = 'cl-bg-host';
  bgHost.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;display:none';
  document.body.appendChild(bgHost);
  const bgRoot = bgHost.attachShadow({ mode: 'open' });
  bgRoot.innerHTML = '<div id="layer" style="position:fixed;inset:-20px;background-size:cover;background-position:center;background-repeat:no-repeat"></div>';

  function applyBg() {
    const m = working() ? bgMode() : '';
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

  let panel, btn, bubble, pending = null, sleeping = false, doneBadge = false;
  let busy = false, curKind = 'probiv', pMode = 'nick', typeOpts = [];
  let shownJob = null, selSet = new Set(), fileLoading = false, tabToken = 0;
  let flameUid = 0, syncTimer = null;
  const isBusy = () => busy;

  const paintRanges = () => qa('.cl-range').forEach(el =>
    el.style.setProperty('--p', ((el.value - el.min) / ((el.max - el.min) || 1) * 100) + '%'));
  ui.addEventListener('click', paintRanges);
  ui.addEventListener('input', e => { const el = e.target; if (el.classList?.contains('cl-range')) el.style.setProperty('--p', ((el.value - el.min) / ((el.max - el.min) || 1) * 100) + '%'); });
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
      out[k] = { ...DEF_THEME[k], ...(v || {}), g: false };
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
  // Свой фон меню: цвет и фон меню блокируются, надписи белые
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
  const DOT = { ok: 'ok', warn: 'warn', red: 'off' };
  const btnSize = () => ({ w: btn.offsetWidth || 70, h: btn.offsetHeight || 70 });
  function renderLauncherAvatar() {
    const root = q('#cl-launch-avatar');
    if (!root) return;
    const acc = getAcc();
    const size = 2 * Math.round(31 * clamp(+cfg('btnScale') || 1, 0.4, 2.5));
    root.style.width = size + 'px';
    root.style.height = size + 'px';
    root.innerHTML = acc ? ringAv(acc, size - 6) : avatarHtml(acc, size);
    root.title = acc ? `Профиль: ${acc.nick}` : '';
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
    if (stack) { const side = String(settings.side || 'left'); stack.dataset.side = side.startsWith('right') ? 'right' : 'left'; stack.dataset.v = side.endsWith('bottom') ? 'bottom' : 'top'; stack.dataset.style = settings.style === 'fade' ? 'fade' : 'slide'; }
    if (q('#cl-notify-enabled')) q('#cl-notify-enabled').checked = settings.enabled !== false;
    if (q('#cl-notify-side')) q('#cl-notify-side').value = settings.side || 'left';
    if (q('#cl-notify-style')) q('#cl-notify-style').value = settings.style === 'fade' ? 'fade' : 'slide';
    if (q('#cl-notify-duration')) setRange('cl-notify-duration', ' сек', clamp(+settings.duration || 5, 4, 10));
  }
  const TOAST_CD = 8000;
  const TERMS = 'Скрипт бесплатный для всех администраторов проекта Rodina RolePlay. Не указывайте личные данные и пароли, которые используются для других аккаунтов. Автор не несёт ответственности за ваши данные.';
  const toastQueue = [];
  let toastTimer = null, toastFree = 0, toastLast = '';
  const toastSettings = () => ({ ...DEF.notify, ...(cfg('notify') || {}) });
  function notify(title, message = '') {
    if (!isLogged() || toastSettings().enabled === false) return;
    const id = title + '|' + message;
    if (toastQueue.some(t => t.id === id) || (id === toastLast && Date.now() < toastFree)) return;
    toastQueue.push({ id, title, message });
    if (toastQueue.length > 4) toastQueue.shift();
    pumpToasts();
  }
  // не чаще одного уведомления в 8 секунд
  function pumpToasts() {
    if (toastTimer || !toastQueue.length) return;
    toastTimer = setTimeout(() => {
      toastTimer = null;
      const item = toastQueue.shift();
      if (!item || !isLogged()) return;
      const shown = showToast(item.title, item.message);
      toastLast = item.id;
      toastFree = Date.now() + Math.max(TOAST_CD, shown + 700);
      pumpToasts();
    }, Math.max(0, toastFree - Date.now()));
  }
  function dropToasts() {
    toastQueue.length = 0;
    clearTimeout(toastTimer);
    toastTimer = null;
    q('#cl-toast-stack')?.replaceChildren();
  }
  function showToast(title, message = '', ms = 0) {
    const stack = q('#cl-toast-stack');
    if (!stack) return 0;
    ui.appendChild(stack);   // поверх окна входа
    applyNotifySettings();
    const life = ms || clamp(+toastSettings().duration || 5, 4, 10) * 1000;
    const el = document.createElement('div');
    el.className = 'cl-toast show';
    el.innerHTML = `<em class="t-ico">${title === 'Внимание' ? '!' : '✓'}</em><b>${esc(title)}</b><span>${esc(message)}</span><button type="button" class="t-x" aria-label="Закрыть">✕</button><u style="animation-duration:${life}ms"></u>`;
    stack.replaceChildren(el);
    const slide = stack.dataset.style === 'slide';
    const away = slide ? `translateX(${stack.dataset.side?.startsWith('right') ? '' : '-'}110%)` : 'translateY(8px)';
    const frames = [{ transform: away, opacity: 0 }, { transform: 'none', opacity: 1 }];
    el.animate(frames, { duration: 450, easing: 'cubic-bezier(.2,.9,.25,1)' });
    const close = () => {
      el.animate([...frames].reverse(), { duration: 320, easing: 'ease-in', fill: 'forwards' }).onfinish = () => el.remove();
    };
    el.querySelector('.t-x').onclick = close;
    setTimeout(close, life);
    return life;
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
        #cl-ny-decor .cl-ny-snow{position:fixed;top:-28px;display:block;color:#fff;opacity:.88;line-height:1;animation:clSnowFall linear infinite;will-change:transform;user-select:none}
        #cl-ny-decor .cl-ny-garland{position:fixed;top:0;left:0;width:52px;height:100vh;overflow:visible}
        #cl-ny-decor .cl-ny-garland.cl-ny-right{left:auto;right:0;transform:scaleX(-1)}
        #cl-ny-decor .cl-ny-wire{fill:none;stroke:#17241d;stroke-width:2.2;stroke-linecap:round;opacity:1}
        #cl-ny-decor .cl-ny-socket{fill:#26372d;stroke:#aab8ad;stroke-width:.9}
        #cl-ny-decor[data-mode=full] .cl-ny-garland{animation:clGarlandGlow 2s steps(2,jump-none) infinite;will-change:opacity}
        #cl-ny-decor[data-mode=max] .cl-ny-snow{text-shadow:0 0 7px rgba(255,255,255,.95)}
        #cl-ny-decor[data-mode=max] .cl-ny-wire{filter:drop-shadow(0 1px 1px rgba(0,0,0,.8))}
        #cl-ny-decor[data-mode=max] .cl-ny-halo{animation:clGarlandGlowMax 2.4s ease-in-out infinite}
        @keyframes clGarlandGlowMax{0%,100%{opacity:.88;filter:brightness(1.35)}50%{opacity:1;filter:brightness(2.6)}}
        #cl-ny-decor .cl-ny-bulb{opacity:1;stroke:rgba(255,255,255,.9);stroke-width:.9}
        #cl-ny-decor .cl-ny-highlight{fill:#fff;opacity:1}
        @keyframes clSnowFall{from{transform:translate3d(0,0,0) rotate(0)}to{transform:translate3d(24px,${Math.round(innerHeight * 1.15)}px,0) rotate(260deg)}}
        @keyframes clGarlandGlow{0%,100%{opacity:1}50%{opacity:.72}}
        @media(max-width:700px){#cl-ny-decor .cl-ny-garland{width:38px}}
        @media(prefers-reduced-motion:reduce){#cl-ny-decor *{animation:none!important}}
      `;
      document.head.appendChild(style);
    }
    const decor = document.createElement('div');
    decor.id = 'cl-ny-decor';
    decor.dataset.mode = nyMode();
    const flakes = ['❄', '✻', '❅', '·'];
    let snow = '';
    for (let i = 0, count = nyMode() === 'max' ? 54 : 24; i < count; i++) {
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
    decor.innerHTML = nyMode() === 'lite' ? snow : `${snow}${makeGarland('left')}${makeGarland('right')}`;
    document.documentElement.appendChild(decor);
    const today = dayKey(now);
    if (isLogged() && nyRich() && GM_getValue('cl_ny_last_notice', '') !== today) {
      GM_setValue('cl_ny_last_notice', today);
      const next = new Date(now.getFullYear() + 1, 0, 1);
      const daysLeft = Math.max(0, Math.ceil((next.getTime() - now.getTime()) / 86400000));
      setTimeout(() => notify('До Нового года', `Осталось ${daysLeft} ${plural(daysLeft, ['день', 'дня', 'дней'])}.`), 1800);
    }
  }
  function updateWorkTimer() {
    if (document.hidden) return;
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
    const accs = cfg('accounts') || {};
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
    if (cfg('ownerInit') !== 4) {
      // аккаунт разработчика всегда хранится под ключом custom; отображаемый ник можно менять
      const devKey = accs[OWNER_NICK]?.isDeveloper ? OWNER_NICK : Object.keys(accs).find(k => accs[k].isDeveloper);
      const old = (devKey && accs[devKey]) || {};
      const salt = newSalt();
      accs[OWNER_NICK] = {
        ...old, nick: old.nick || 'Custom', salt, hash: await hashPass(OWNER_PASS, salt),
        server: old.server || detectSiteServer() || '602', position: old.position || 'Разработчик',
        isDeveloper: true, vk: old.vk || '', tg: old.tg || '',
      };
      if (devKey && devKey !== OWNER_NICK) {
        delete accs[devKey];
        if (cfg('session') === devKey) persistAuthSession(OWNER_NICK, cfg('autoLogin'));
      }
      setCfg('ownerInit', 4);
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
    return `<span class="cl-avimg cl-letter" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.46)}px">${esc(letterOf(acc && acc.nick))}</span>`;
  }
  // Обводка аватара: при фоне меню не красится, остаётся нейтральной
  function ringAv(acc, size) {
    const color = cfg('menuBg') ? 'rgba(127,127,127,.6)' : (ROLE_COLOR[curRole()] || ROLE_COLOR['Пользователь'])[0];
    return `<span class="cl-ring" style="border-color:${color}"><span class="cl-avclip" style="width:${size}px;height:${size}px">${avatarHtml(acc, size)}</span></span>`;
  }
  function renderProfile() {
    const acc = getAcc();
    const days = (cfg('streak') || {}).days || 0;
    const t = tierOf(days);
    const role = acc ? curRole() : '';
    const plain = !!cfg('menuBg');
    q('#cl-cover').style.cssText = acc && acc.banner ? bgFitStyle(acc.banner, bnFitOf(acc)) : '';
    q('#cl-av').innerHTML = acc ? ringAv(acc, 118) : avatarHtml(acc, 124);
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
    }
    q('#cl-conn').innerHTML = `${conn}`;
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
    qa('.cl-size button[data-size]').forEach(b => b.classList.toggle('act', +b.dataset.size === +cfg('btnScale')));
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
    modal.querySelector('h2').textContent = kind === 'banner' ? 'Баннер' : 'Аватарка';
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
      q('#cl-a-nick').value = saved.isDeveloper ? 'Custom' : saved.nick;
      q('#cl-a-pos').value = SELF_POSITIONS.includes(saved.position) ? saved.position : 'Администратор';
      q('#cl-a-pass').value = '\u2022'.repeat(8);
      q('#cl-a-autologin').checked = true;
    }
    q('#cl-a-autologin').checked = !!cfg('autoLogin') || !!(cfg('accounts') || {})[GM_getValue('cl_remember', '')];
    q('#cl-a-forgot').hidden = true;
    paintAuthLetter();
    modal.classList.add('open');
    applyAuthVisibility();
    setTimeout(() => q('#cl-a-nick')?.focus(), 40);
  }
  function closeAuthModal() { q('#cl-auth-modal')?.classList.remove('open'); authDismissed = true; applyAuthVisibility(); }
  const letterOf = nick => (String(nick || '').trim()[0] || '?').toUpperCase();
  function paintAuthLetter() { q('#cl-a-logo').textContent = letterOf(q('#cl-a-nick').value || 'C'); }
  function renderAccountForm() {
    const acc = getAcc() || {};
    q('#cl-av-zone').innerHTML = avatarHtml(acc, 112);
    q('#cl-av-zone').style.borderColor = (ROLE_COLOR[curRole()] || ROLE_COLOR['Пользователь'])[0];
    q('#cl-bn-prev').style.cssText = acc.banner ? bgFitStyle(acc.banner, bnFitOf(acc)) : '';
    const af = fitOf(acc), bf = bnFitOf(acc);
    q('#fz-av').value = af.z; q('#fx-av').value = af.x; q('#fy-av').value = af.y;
    q('#fz-bn').value = bf.z; q('#fx-bn').value = bf.x; q('#fy-bn').value = bf.y;
    q('#cl-warnoff').checked = !!cfg('warnOff');
    qa('#cl-ny-mode button').forEach(b => b.classList.toggle('act', b.dataset.ny === nyMode()));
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
    if (!(acc.isDeveloper ? /^[A-Za-z0-9_]{3,24}$/ : /^[A-Za-z0-9]+_[A-Za-z0-9]+$/).test(nn))
      return say3(acc.isDeveloper ? 'Ник: 3-24 символа, латиница, цифры и _' : 'Ник должен быть в формате Nick_Name');
    const accs = cfg('accounts');
    const rec = accs[acc.key];
    if ((await hashPass(pass, rec.salt)) !== rec.hash) return say3('Неверный пароль');
    const nk = nn.toLowerCase();
    const taken = Object.entries(accs).some(([k, a]) => k !== acc.key && (k === nk || String(a.nick).toLowerCase() === nk));
    if (taken) return say3('Такой ник уже занят');
    // у разработчика ключ входа остаётся Custom, меняется только отображаемый ник
    const key = acc.isDeveloper ? acc.key : nk;
    if (key !== acc.key) delete accs[acc.key];
    accs[key] = { ...rec, nick: nn };
    setCfg('accounts', accs);
    persistAuthSession(key, cfg('autoLogin'));
    q('#cl-acc-nick').value = '';
    q('#cl-acc-pass1').value = '';
    renderAuth();
    say3('Ник изменён на ' + nn);
  }
  async function changePass() {
    const say3 = s => { q('#cl-acc-msg2').textContent = s; };
    const acc = getAcc();
    if (!acc) return;
    if (acc.isDeveloper) return say3('У аккаунта разработчика пароль постоянный');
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
    stopFlag = true;
    GM_setValue('cl_remember', cfg('autoLogin') ? (cfg('session') || '') : '');
    persistAuthSession(null, false);
    setCfg('workStart', 0);
    updateWorkTimer();
    renderAuth();
    applyBg();
    refreshUpdate(false);
    activateTab('home', true);
    togglePanel(false);
    applyAuthVisibility();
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
      saveText(`LogsHelper_все_проверки_${fileDate(Date.now())}.txt`, text);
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
      ? 'Вышло обновление - обнови скрипт, иначе через сутки он перестанет работать'
      : (s.remote ? 'У тебя актуальная версия' : 'Обновления ещё не проверялись');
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
          ? `Есть обновление. Нажми «Скачать».`
          : `У тебя последняя версия (${RELEASE}).`;
      }
    } catch (e) {
      if (manual) msg.textContent = 'Не удалось проверить: ' + e.message;
    }
  }
  const GROUPS = ['Добавлено', 'Изменено', 'Исправлено', 'Удалено'];
  function itemsHtml(items) {
    return GROUPS.map(g => {
      const list = (items || []).filter(i => i.type === g);
      return list.length ? `<section class="ch-group"><h5 class="t-${esc(g)}">${esc(g)} <em>${list.length}</em></h5><ul>${list.map(i => `<li>${esc(i.text)}</li>`).join('')}</ul></section>` : '';
    }).join('') || '<div class="info">Список изменений не указан</div>';
  }
  let verShown = 0;
  function renderVersions() {
    const e = CHANGELOG[verShown] || CHANGELOG[0];
    const label = v => (v.version === RELEASE ? v.version : 'β ' + v.version.replace(/\.0$/, ''));
    q('#cl-verlist').innerHTML = `<div class="ver-tabs">${CHANGELOG.map((v, i) =>
        `<button type="button" data-ver="${i}" class="${v === e ? 'act' : ''}"><b>${esc(label(v))}</b><small>${esc((v.date || '').slice(0, 5))}</small></button>`).join('')}</div>
      <div class="ver-view">
        <h4>${e.version === RELEASE ? 'LogsHelper ' + RELEASE : 'Бета ' + esc(e.version)}${e.name ? ' · ' + esc(e.name) : ''}</h4>
        <p>${esc(e.date || '')}${verShown === 0 ? ' · установлена сейчас' : ''} · изменений: ${(e.items || []).length}</p>
        ${itemsHtml(e.items)}
      </div>`;
    qa('#cl-verlist [data-ver]').forEach(b => b.onclick = () => { verShown = +b.dataset.ver; renderVersions(); });
  }
  function showUpdatePopupIfNeeded() {
    const last = cfg('lastSeen');
    if (!last) { setCfg('lastSeen', VERSION_NUM); return; }
    if (last === VERSION_NUM) return;
    setCfg('lastSeen', VERSION_NUM);
    const entry = CHANGELOG[0];
    q('#cl-upv').textContent = VERSION;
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
    qa('.fcard').forEach(c => { c.style.display = c.dataset.f === 'machine' || canFilter(c.dataset.f) ? '' : 'none'; });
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
    if (!isLogged() && force !== false) return openAuthModal();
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

    const typeOptsHtml = typeOpts.map(o => `<option value="${esc(o.label)}"></option>`).join('');
    const typeSelOpts = typeOpts.map(o => `<option value="${esc(o.label)}">${esc(o.label)}</option>`).join('');
    const themeSec = key => `
      <div class="th-sec" data-key="${key}">
        <div class="cl-secrow"><div class="cl-sec" style="margin:0">${THEME_LABELS[key]}</div>
          <button class="cl-btnp small sec th-reset" data-key="${key}">Сбросить</button></div>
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
      <div id="cl-btn" title="LogsHelper - клик: меню, Alt + тяни: перемещение">
        <div id="cl-launch-avatar"></div>
        <div class="cl-zzz"><span>z</span><span>z</span><span>Z</span></div>
        <div id="cl-work-timer">00:00:00</div>
      </div>
      <div class="cl-bubble" id="cl-bubble"><span class="cl-dot ok" id="cl-bubble-dot"></span><span id="cl-bubble-text"></span></div>
      <div id="cl-toast-stack" data-side="left" data-style="slide"></div>
      <div id="cl-release"><div class="release-card" id="cl-release-card"><h2>LogsHelper официально вышел из BETA</h2><p>Скрипт завершил этап тестирования. Спасибо, что пользуетесь LogsHelper.</p><button class="cl-btnp" id="cl-release-close">Продолжить</button></div></div>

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

      <button type="button" id="cl-loginpill" style="display:none">Logs Helper · Войти</button>
      <div id="cl-auth-modal" role="dialog" aria-modal="true" aria-label="Вход и регистрация">
        <div class="cl-auth-window">
          <div class="cl-modal-head"><span></span><button type="button" class="cl-modal-close" id="cl-auth-close" aria-label="Закрыть">✕</button></div>
          <div class="au-logo" id="cl-a-logo">C</div>
          <h2>Logs Helper</h2>
          <label class="cl-lbl" for="cl-a-nick">Никнейм</label>
          <input class="cl-in" id="cl-a-nick" placeholder="Nick_Name" autocomplete="username">
          <label class="cl-lbl" for="cl-a-pos">Роль при регистрации</label>
          <select class="cl-in" id="cl-a-pos">${SELF_POSITIONS.map(p => `<option${p === 'Администратор' ? ' selected' : ''}>${p}</option>`).join('')}</select>
          <label class="cl-lbl" for="cl-a-pass">Пароль (минимум 5 символов)</label>
          <input class="cl-in" id="cl-a-pass" type="password" autocomplete="new-password">
          <label class="cl-lbl" for="cl-a-server">Сервер</label>
          <select class="cl-in" id="cl-a-server">${serverOpts}</select>
          <label class="cl-sw cl-auth-autologin"><span>Автоматически входить в аккаунт</span><input type="checkbox" id="cl-a-autologin"></label>
          <div class="cl-auth-actions"><button class="cl-btnp" id="cl-a-login">Войти</button><button class="cl-btnp sec" id="cl-a-reg">Создать аккаунт</button></div>
          <div class="cl-msg" id="cl-a-msg"></div>
          <button type="button" id="cl-a-forgot" hidden></button>
        </div>
      </div>
      <div id="cl-profile-media-modal" role="dialog" aria-modal="true" aria-label="Редактирование аватара и баннера">
        <div class="cl-media-window">
          <div class="cl-modal-head"><h2>Оформление профиля</h2><button type="button" class="cl-modal-close" id="cl-media-close" aria-label="Закрыть">✕</button></div>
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
          <div class="cl-title"><b>LogsHelper</b><span>Rodina RP</span><span class="cl-homever">${VERSION}</span></div>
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
                <h2>Добро пожаловать в <em>LogsHelper!</em></h2>
                <p>Продуктивного проживания в Логах Родины</p>
                <div class="cl-status"><span class="cl-dot static" id="cl-status-dot"></span><span id="cl-status-text"></span></div>
              </div>
              <div class="cl-by">by Custom</div>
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
                <button class="cl-btnp small sec" id="cl-acc-back">←</button>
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
<div class="pf-card" data-sec="info"><div class="pf-title">Сервер и роль</div><label class="cl-lbl">Сервер</label><select class="cl-in" id="cl-acc-server">${serverOpts}</select><button class="cl-btnp small" id="cl-acc-servergo">Сохранить сервер</button><div class="cl-msg" id="cl-acc-msg1"></div><label class="cl-lbl">Моя роль</label><select class="cl-in" id="cl-acc-pos"></select><button class="cl-btnp small" id="cl-acc-posgo">Сохранить роль</button><div class="cl-msg" id="cl-acc-msg3"></div></div>
<div class="pf-card" data-sec="security"><div class="pf-title">Никнейм</div><label class="cl-lbl">Новый ник</label><input class="cl-in" id="cl-acc-nick"><label class="cl-lbl">Пароль для подтверждения</label><input class="cl-in" id="cl-acc-pass1" type="password"><button class="cl-btnp small" id="cl-acc-nickgo">Сменить ник</button><div class="cl-msg" id="cl-acc-msg4"></div></div>
<div class="pf-card" data-sec="security"><div class="pf-title">Пароль</div><label class="cl-lbl">Старый пароль</label><input class="cl-in" id="cl-acc-oldp" type="password"><label class="cl-lbl">Новый пароль (минимум 5 символов)</label><input class="cl-in" id="cl-acc-newp" type="password"><button class="cl-btnp small" id="cl-acc-passgo">Сменить пароль</button><div class="cl-msg" id="cl-acc-msg2"></div></div>
<div class="pf-card pf-size" data-sec="account"><span>Новогодний режим</span><div id="cl-ny-mode" class="cl-size"><button type="button" data-ny="max">Мощный ПК</button><button type="button" data-ny="full">Обычный</button><button type="button" data-ny="lite">Только снег</button><button type="button" data-ny="off">Выкл</button></div></div>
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
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="">←</button><div class="cl-title-sm">Настройки логов</div></div>
                <div class="tcards">
                  <div class="tcard" data-t="l-ui">${ICON.eye}<b>Интерфейс</b></div>
                  <div class="tcard" data-t="l-priv">${ICON.sliders}<b>Приватность</b></div>
                  <div class="tcard" data-t="l-set" title="Запросы и сохранение">${ICON.gear}<b>Запросы</b></div>
                </div>
                <div class="cl-center"><button class="cl-btnp sec danger" id="cl-reset-logs">Сбросить настройки</button></div>
                <div class="cl-msg" id="cl-reset-logs-msg" style="text-align:center"></div>
              </div>

              <div id="t-l-ui" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="logs">←</button><div class="cl-title-sm">Интерфейс логов</div></div>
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
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="logs">←</button><div class="cl-title-sm">Приватность</div></div>
                <div class="cl-card" style="margin-top:0">
                  <label class="cl-sw"><span>Скрытие IP Адресов</span><input type="checkbox" id="cl-ipb"></label>
                  <label class="cl-sw"><span>Скрытие Денег (только таблица сайта)</span><input type="checkbox" id="cl-moneyb"></label>
                  <label class="cl-sw"><span>Скрытие Времени</span><input type="checkbox" id="cl-dateb"></label>
                </div>
              </div>

              <div id="t-l-set" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="logs">←</button><div class="cl-title-sm">Запросы</div></div>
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
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="">←</button><div class="cl-title-sm">Настройки скрипта</div></div>
                <div class="tcards">
                  <div class="tcard" data-t="s-cust">${ICON.brush}<b>Кастомизация</b></div>
                  <div class="tcard" data-t="s-notify">${ICON.chat}<b>Уведомления</b></div>
                </div>
                <div class="cl-center"><button class="cl-btnp sec danger" id="cl-reset-script">Сбросить настройки</button></div>
                <div class="cl-msg" id="cl-reset-script-msg" style="text-align:center"></div>
              </div>

              <div id="t-s-cust" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="script">←</button><div class="cl-title-sm">Кастомизация</div></div>
                <div class="cl-card" style="margin-top:0">
                  <div class="cl-secrow"><div class="cl-sec" style="margin:0">Вид меню</div>
                    <button class="cl-btnp small sec" id="cl-stock">Стоковый вид</button></div>
                  <div class="cl-hint2" style="margin-top:0">Стоковый: чёрный фон, белый текст, белое наведение.</div>
                </div>
                ${themeSec('accent')}
                ${themeSec('panel')}
                ${themeSec('hover')}
                <div class="th-sec">
                  <div class="cl-sec">Картинка меню</div>
                  <div class="cl-hint2" style="margin-top:0">Картинка или gif поверх меню. Пока он стоит, цвет и фон меню заблокированы.</div>
                  <div class="cl-urlrow"><input class="cl-in" id="cl-mb-in" placeholder="Ссылка на картинку или gif" autocomplete="off"><button class="cl-btnp sec" id="cl-mb-pick">Файл</button></div>
                  <input type="file" id="cl-mb-file" accept="image/*" hidden>
                  <div class="cl-bgbtns" id="cl-mbbtns">
                    <button class="cl-btnp small sec danger" id="cl-mb-reset">Сбросить фон меню</button>
                    <button class="cl-btnp small sec" id="cl-mb-restore">Восстановить фон</button>
                  </div>
                  <div class="cl-msg" id="cl-mb-msg"></div>
                </div>
              </div>

              <div id="t-s-notify" class="t-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-tback="script">←</button><div class="cl-title-sm">Уведомления</div></div>
                <div class="cl-card" style="margin-top:0">
                  <label class="cl-sw"><span>Показывать уведомления</span><input type="checkbox" id="cl-notify-enabled"></label>
                  <label class="cl-lbl">Сторона появления</label>
                  <select class="cl-in" id="cl-notify-side"><option value="left">Слева сверху</option><option value="right">Справа сверху</option><option value="left-bottom">Слева снизу</option><option value="right-bottom">Справа снизу</option></select><button type="button" class="cl-btnp small" id="cl-notify-test">Показать пример</button>
                  <label class="cl-lbl">Анимация появления</label>
                  <select class="cl-in" id="cl-notify-style"><option value="slide">Плавный вылет</option><option value="fade">Проявление</option></select>
                  ${prop('cl-notify-duration', 'Время на экране', 4, 10, 1, 5, ' сек')}
                </div>
              </div>
            </div>

            <div class="cl-pane cl-col" data-pane="filters">
              <div id="f-menu" class="f-view menu-center act">
                <div class="fcards">
                  <div class="fcard" data-f="probiv"><div class="fico">${ICON.search}</div><b>Пробив</b></div>
                  <div class="fcard" data-f="virt"><div class="fico">${ICON.dollar}</div><b>Вирты</b></div>
                  <div class="fcard" data-f="machine"><div class="fico">${ICON.wand}</div><b>Махинации</b></div>
                </div>
              </div>

              <div id="f-probiv" class="f-view">
                <div class="cl-top"><button class="cl-btnp small sec" data-back>←</button><div class="cl-title-sm">Пробив</div></div>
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
                <div class="cl-top"><button class="cl-btnp small sec" data-back>←</button><div class="cl-title-sm">Махинатор</div></div>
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
                <div class="cl-top"><button class="cl-btnp small sec" id="cl-mf-back">←</button><div class="cl-title-sm">Фильтры</div></div>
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
                <div class="cl-top"><button class="cl-btnp small sec" data-back>←</button><div class="cl-title-sm">Вирты</div></div>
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
              <div class="about-head">
                <div><b>LogsHelper</b><span>Rodina RolePlay · версия ${RELEASE}</span></div>
                <div class="about-btns"><button class="cl-btnp small" id="cl-upd-check">Проверить обновления</button><button class="cl-btnp small sec" id="cl-upd-dl">Скачать</button></div>
              </div>
              <div class="about-state"><span id="cl-upd-remote">Проверяю обновления…</span><span class="cl-msg" id="cl-upd-msg"></span>
                <label class="cl-sw"><span>Автообновление</span><input type="checkbox" id="cl-autoupd" ${cfg('autoUpd') ? 'checked' : ''}></label></div>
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
    q('#cl-loginpill').onclick = openAuthModal;
    q('#cl-media-close').onclick = closeProfileMedia;
    q('#cl-profile-media-modal').addEventListener('click', e => { if (e.target.id === 'cl-profile-media-modal') closeProfileMedia(); });
    qa('.tcard').forEach(c => c.onclick = () => showTech(c.dataset.t));
    qa('.fcard').forEach(c => c.onclick = () => (c.dataset.f === 'machine' ? showToast('Махинации', 'Данная вкладка в разработке') : showFilter(c.dataset.f)));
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
      // предупреждение при нажатии «Войти» / «Создать аккаунт»
      showToast('Внимание', TERMS, 12000);
      toastFree = Date.now() + 12700;
      const nick = q('#cl-a-nick').value.trim();
      const pass = q('#cl-a-pass').value;
      const server = detectSiteServer() || q('#cl-a-server').value;
      if (!nick) return authMsg('Введи ник');
      const remembered = mode === 'login' && pass === '\u2022'.repeat(8) && GM_getValue('cl_remember', '') === nick.toLowerCase();
      if (!pass) return authMsg('Введи пароль');
      if (mode === 'register' && !/^[\x21-\x7E]{5,64}$/.test(pass)) return authMsg('Пароль: минимум 5 символов, без эмодзи и пробелов');
      if (mode === 'register' && !/^[A-Za-z0-9]+_[A-Za-z0-9]+$/.test(nick)) return authMsg('Ник должен быть в формате Nick_Name');
      const key = nick.toLowerCase();
      const accs = cfg('accounts') || {};
      q('#cl-a-forgot').hidden = true;
      if (mode === 'register') {
        if (accs[key] || Object.values(accs).some(a => String(a.nick).toLowerCase() === key)) return authMsg('Такой ник уже зарегистрирован, нажми «Войти»');
        const salt = newSalt();
        accs[key] = { nick, salt, hash: await hashPass(pass, salt), server, position: q('#cl-a-pos').value, isDeveloper: false, vk: '', tg: '', seen: Date.now() };
        setCfg('accounts', accs);
      } else {
        const a = accs[key];
        if (!a) return authMsg('Аккаунт не найден, нажми «Создать аккаунт»');
        if (!remembered && (await hashPass(pass, a.salt)) !== a.hash) {
          const forgot = q('#cl-a-forgot');
          forgot.hidden = !!a.isDeveloper;
          forgot.textContent = 'Забыл пароль? Задать новый';
          delete forgot.dataset.sure;
          return authMsg('Неверный пароль');
        }
        saveAcc(key, { ...(detectSiteServer() ? { server } : {}), seen: Date.now() });
      }
      persistAuthSession(key, q('#cl-a-autologin').checked);
      if (!q('#cl-a-autologin').checked) GM_setValue('cl_remember', '');
      q('#cl-a-pass').value = '';
      authMsg('');
      closeAuthModal();
      renderAuth();
      activateTab('home', true);
      togglePanel(true);
      // тяжёлое - после того, как меню уже открылось
      setTimeout(() => {
        if (!isLogged()) return;
        applyBg();
        refreshUpdate();
        setCfg('workStart', Date.now());
        try { sessionStorage.removeItem('cl_work_session_started'); } catch (_) {}
        updateWorkTimer();
                notify('Вход выполнен', `Удачной смены, ${getAcc().nick}!`);
        showReleaseCelebration();
      }, 60);
      setTimeout(() => { if (isLogged()) reloadAdmins(false).then(() => resetHl()); }, 2500);
      setTimeout(startBanSync, 8000);
    }
    q('#cl-a-login').onclick = () => authSubmit('login');
    q('#cl-a-reg').onclick = () => authSubmit('register');
    const passIn = q('#cl-a-pass');
    // подставленные точки убираются, как только начинаешь вводить пароль
    passIn.addEventListener('focus', () => { if (passIn.value === '\u2022'.repeat(8)) passIn.select(); });
    passIn.addEventListener('beforeinput', () => { if (passIn.value === '\u2022'.repeat(8)) passIn.value = ''; });
    ['#cl-a-nick', '#cl-a-pass'].forEach(sel => q(sel).addEventListener('keydown', e => { if (e.key === 'Enter') authSubmit('login'); }));
    q('#cl-a-nick').addEventListener('input', paintAuthLetter);
    q('#cl-a-forgot').onclick = async () => {
      const forgot = q('#cl-a-forgot');
      const key = q('#cl-a-nick').value.trim().toLowerCase();
      const acc = (cfg('accounts') || {})[key];
      const pass = passIn.value;
      if (!acc || acc.isDeveloper) return;
      if (!/^[\x21-\x7E]{5,64}$/.test(pass)) return authMsg('Введи новый пароль: минимум 5 символов, без пробелов');
      if (!forgot.dataset.sure) { forgot.dataset.sure = '1'; forgot.textContent = 'Нажми ещё раз: введённый пароль станет новым'; return; }
      const salt = newSalt();
      saveAcc(key, { salt, hash: await hashPass(pass, salt) });
      authSubmit('login');
    };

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
      if (playerButton) { e.preventDefault(); e.stopPropagation(); openAccountWindow(playerButton.dataset.player); return; }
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
      if (b.dataset.act === 'dl') saveText(`LogsHelper_${job.kind}_${fileDate(job.created)}.txt`, jobTxt(job, job.done ? 'готово' : 'остановлено'));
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
    q('#cl-logout').onclick = logout;
    q('#cl-delacc').onclick = openDel;
    q('#cl-warnoff').onchange = e => setCfg('warnOff', e.target.checked);
    qa('#cl-ny-mode button').forEach(b => b.onclick = () => { setCfg('newYear', b.dataset.ny); applyAuthVisibility(); renderAccountForm(); });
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
    q('#cl-stock').onclick = () => { resetBg('menuBg', 'menuBgPrev'); saveTheme(STOCK_THEME); renderThemeSecs(); renderMenuBgBtns(); renderProfile(); };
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
    q('#cl-notify-test').onclick = () => showToast('Проверка связи', 'Так выглядят уведомления LogsHelper.');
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
    const simple = !!job && (job.kind === 'probiv' || job.kind === 'virt');
    ['#cl-wselall', '#cl-wcopy', '#cl-wall'].forEach(sel => { q(sel).style.display = simple ? 'none' : ''; });
    q('#cl-win').classList.toggle('simple', simple);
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
      const raw = noIp(r.a);
      const nick = r.who || whoOf(raw);
      return rowHtml(r.t, rowText(raw), r.i, nick && nick !== '?' ? nick : '');
    }).join('');
  }
  const rowText = text => hl(text);
  const noIp = text => String(text || '')
    .replace(IP_RE, '')
    .replace(/[([]?\s*\b(?:с\s+)?IP(?:[- ]?адрес(?:а|ом)?)?\s*[:=]?\s*(?=[)\],;.]|$)/gi, '')
    .replace(/\(\s*[\/,|-]*\s*\)/g, '').replace(/\s{2,}/g, ' ').trim();
  function rowHtml(date, html, i, nick = '') {
    const button = nick ? `<button class="cl-player-open" type="button" data-player="${esc(nick)}" title="Информация об аккаунте">♙</button>` : '';
    return `<div class="r sel-able" data-i="${i}">${button}<span class="d">${esc(date)}</span><span class="t">${html}</span></div>`;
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
      `${rowText(noIp(o.a))}<span class="${o.sign === '+' ? 'plus' : 'minus'}">${o.sign === '+' ? '+' : '−'}${fmtPlain(o.amt)}</span>`, o.i, o.who || whoOf(o.a || ''))).join('');
    return sum + `<div class="sec">Операции с деньгами<i>${ops.length}</i></div>` + (list || '<div class="info">Операций с деньгами за период не найдено</div>');
  }
  function downloadShown() {
    if (!shownJob) return;
    const status = shownJob.done ? 'готово' : 'остановлено';
    saveText(`LogsHelper_${shownJob.kind}_${fileDate(shownJob.created)}.txt`, jobTxt(shownJob, status));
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
        console.warn('[LogsHelper] Не удалось обновить список администрации:', error);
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
    // список строится только когда вкладка открыта
    if (!q('[data-pane=logs]')?.classList.contains('act')) return;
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
    notify('Проверка готова', 'Результат лежит во вкладке «Логирование».');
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
    saveText(`LogsHelper_${job.kind}_${who}_${fileDate(job.created)}.txt`, jobTxt(job, status));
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
      if (!H['Вид'] || !H['Период от'] || !H['Период до']) throw new Error('это не файл LogsHelper');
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
      if (noProbe(raw)) return msgFor('probiv', NOTHING);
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
    if (noProbe(nick)) return msgFor('virt', NOTHING);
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
    body[data-cl-btn] span.cl-quick-privacy button{opacity:1!important;text-shadow:none!important;box-shadow:none!important}
    body[data-cl-btn="white"] span.cl-quick-privacy button{background:#fff!important;color:#000!important;-webkit-text-fill-color:#000!important;border:1px solid #c9c9d1!important}
    body[data-cl-btn="black"] span.cl-quick-privacy button{background:#000!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #4a4a52!important}
    body[data-cl-btn="glass"] span.cl-quick-privacy button{background:transparent!important;color:#000!important;-webkit-text-fill-color:#000!important;border:1px solid rgba(0,0,0,.6)!important;text-shadow:0 0 4px #fff,0 0 8px #fff!important}
    body[data-cl-btn] span.cl-quick-privacy button[aria-pressed="true"]{border:2px solid #7c3aed!important}
    .cl-adm-site{animation:none!important;font-weight:900;background:linear-gradient(90deg,#fff,#555,#fff);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent!important;filter:drop-shadow(0 0 1px #888);animation:clAdm 4s linear infinite}
    @keyframes clAdm{to{background-position:-200% 0}}
    .cl-marks{display:inline-flex;align-items:center;gap:3px;margin-left:4px;vertical-align:middle;line-height:1;height:16px}.cl-ban-mark{font-size:12px}.cl-ban-mark[data-lvl]::after{content:attr(data-lvl);font:700 10px/1 system-ui,sans-serif;margin-left:2px}.cl-acc-btn{border:0;background:none;padding:0;margin:0;line-height:1;cursor:pointer;font-size:12px;opacity:.8}.cl-acc-btn:hover{opacity:1}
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

  let decoToken = 0;
  function decorateRows(idx) {
    if (!working()) return;
    const admins = new Set(allAdmins().map(p => String(p[0]).toLowerCase()));
    const server = String(getAcc()?.server || '');
    const bans = banStore(server);
    const fresh = [...document.querySelectorAll('table tbody tr')].filter(r => !r.__clId);
    fresh.forEach(r => { r.__clId = true; });
    if (fresh.length && learnIds(server, fresh.map(r => r.textContent))) saveBans(server);
    const stamp = `${server}|${Object.keys(bans.ids).length}|${admins.size}|${bans.list.length}|${Object.keys(bans.ips).length}|${Object.keys(bans.twins2).length}`;
    const lastIpByNick = {};
    const rows = document.querySelectorAll('table tbody tr');
    const decorate = row => {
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
      // у админов кнопка пробива есть и в строках без слова «Игрок»
      const target = /^[A-Za-z0-9]+_[A-Za-z0-9]+$/.test(nick) ? nick : actionCell.querySelector('.cl-adm-site')?.textContent;
      if (!target) return;
      const btnAcc = mk('button', 'cl-acc-btn', '👤');
      btnAcc.type = 'button';
      btnAcc.title = 'Информация об аккаунте ' + target;
      btnAcc.onclick = e => { e.preventDefault(); e.stopPropagation(); openAccountWindow(target); };
      const ips = ipCell ? [...ipCell.querySelectorAll('.cl-ipv')].map(e => e.textContent) : [];
      const mark = banMark(bans, target, ips);
      const marks = mk('span', 'cl-marks', '');
      marks.append(...(mark ? [mark, btnAcc] : [btnAcc]));
      placeAfterNick(actionCell, target, [marks]);
    };
    const token = ++decoToken;
    let n = 0;
    const step = () => {
      if (token !== decoToken || !working()) return;
      const stop = performance.now() + 10;
      while (n < rows.length && performance.now() < stop) decorate(rows[n++]);
      pageObserver?.takeRecords();
      if (n < rows.length) setTimeout(step, 16);
    };
    step();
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
  function kmLabel(cell, text, cls, title, onClick) {
    cell.querySelector('.cl-km')?.remove();
    const el = mk('span', 'cl-km ' + cls, text);
    el.title = title;
    el.onclick = e => { e.preventDefault(); e.stopPropagation(); onClick?.(); };
    if (!cell.querySelector(':scope > .cl-ipwrap')) {
      const wrap = document.createElement('span');
      wrap.className = 'cl-ipwrap';
      wrap.append(...cell.childNodes);
      cell.append(wrap);
      cell.style.whiteSpace = 'nowrap';
    }
    cell.append(el);
  }
  function queueDistance(cell, nick, lastIpByNick) {
    const spans = [...cell.querySelectorAll('.cl-ipv')];
    if (!spans.length) return;
    const ips = spans.map(e => e.textContent);
    // две разные IP в ячейке (рег. и последний), иначе сравниваем с прошлым IP того же игрока на странице
    let from = ips[0], to = ips.find(ip => ip !== from);
    if (!to && lastIpByNick[nick] && lastIpByNick[nick] !== from) to = lastIpByNick[nick];
    if (nick !== '?') lastIpByNick[nick] = from;
    if (cell.__clKm) return;
    cell.__clKm = { from, to: to || from };
    if (!to && ips.length < 2) return;
    if (!to && isPublicIp(from)) return kmLabel(cell, '0 км', 'g', 'Адреса совпадают');
    if (!to || !isPublicIp(from) || !isPublicIp(to)) return kmLabel(cell, '— км', 'y', 'Адрес не определён (служебный IP)');
    geoWatch.observe(cell);
  }
  function loadDistance(cell) {
    const pair = cell.__clKm;
    if (!pair || !working()) return;
    const { from, to } = pair;
    Promise.all([geoOf(from), geoOf(to)]).then(([a, b]) => {
      if (!working()) return;
      const km = Math.round(distanceKm(a, b));
      kmLabel(cell, `${km} км`, km <= 150 ? 'g' : km <= 400 ? 'y' : 'r', 'Нажмите, чтобы увидеть подробности', () => openGeoWindow(from, to, a, b, km));
      pageObserver?.takeRecords();
    }).catch(() => {
      // неудачный ответ не запоминается: можно нажать и повторить
      delete geoMemo[from];
      delete geoMemo[to];
      if (!working()) return;
      kmLabel(cell, '? км', 'y', 'Сервис не ответил - нажмите, чтобы повторить', () => loadDistance(cell));
      pageObserver?.takeRecords();
    });
  }
  const geoWatch = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    geoWatch.unobserve(entry.target);
    loadDistance(entry.target);
  }), { rootMargin: '200px' });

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
  const BAN_TYPE_RE = /^\s*\/?(s?ban|s?banoff|s?banip|s?banipoff|unban|unbanip|botban)\s*$|\/(s?ban|s?banoff|s?banip|s?banipoff|unban|unbanip|botban)\b/i;
  const RENAME_TYPE_RE = /смен[аы]\s+(?:ника|никнейма)/i;
  const emptyBans = () => ({ from: '', to: '', list: [], renames: [], ips: {}, twins2: {}, ids: {} });
  const banCache = {};
  const banStore = server => banCache[server] || (banCache[server] = { ...emptyBans(), ...(GM_getValue('cl_bans3_' + server, null) || {}) });
  const saveBans = server => GM_setValue('cl_bans3_' + server, banStore(server));

  const NK = '([A-Za-z0-9]+_[A-Za-z0-9]+)(?:\\s*\\[[^\\]]*\\])?';
  const BAN_VERB = '(?:забанил|заблокировал|разбанил|разблокировал|выдал\\s+(?:бан|блокировку)|снял\\s+(?:бан|блокировку)|/(?:sbanipoff|sbanip|sbanoff|banipoff|banoff|unbanip|unban|sban|banip|botban|ban)\\b)';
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
  // вред серверу (рванка, вредитель и т.п.) и /sbanip, /sbanipoff, /banipoff, /botban - всегда 998 дней
  const HARM_RE = /рванк|вредител|вред\S*\s+серв/i;
  const HARM_CMD = /\/?(?<![a-z])(sbanipoff|sbanip|banipoff|botban)(?![a-z])/i;
  const daysOf = b => (b.kind === 'ban' && (HARM_RE.test(`${b.reason || ''} ${b.raw || ''}`) || HARM_CMD.test(b.raw || '')) ? 998 : b.days);
  function banStatus(store, ban) {
    const lifted = store.list.find(x => x.kind === 'unban' && x.nick === ban.nick && x.t >= ban.t);
    if (lifted) return 'снят';
    const d = parseDT(ban.t);
    const days = daysOf(ban);
    if (days && d && d.getTime() + days * DAY_MS < Date.now()) return 'истёк';
    return 'активен';
  }
  // ID аккаунта берётся только из явной записи сразу после ника: Nick_Name[12345] или Nick_Name (ID: 12345)
  const ID_AFTER_NICK = /\b([A-Za-z0-9]+_[A-Za-z0-9]+)\s*(?:\[(\d{4,9})\]|\(\s*(?:ID|id|🆔|аккаунт)\s*:?\s*(\d{1,9})\s*\)|🆔\s*(\d{1,9}))/g;
  function learnIds(server, texts) {
    const store = banStore(server);
    let changed = false;
    texts.forEach(text => {
      for (const m of String(text).matchAll(ID_AFTER_NICK)) {
        const id = m[2] || m[3] || m[4];
        if (store.ids[m[1]] !== id) { store.ids[m[1]] = id; changed = true; }
      }
      const acc = String(text).match(/(?:ID аккаунта|аккаунт(?:а)? ID|account[ _]?id)\s*:?\s*(\d{1,9})/i);
      const nicks = acc ? [...new Set(String(text).match(NICK_RE) || [])] : [];
      if (nicks.length === 1 && store.ids[nicks[0]] !== acc[1]) { store.ids[nicks[0]] = acc[1]; changed = true; }
    });
    return changed;
  }
  function aliasesOf(store, nick) {
    const set = new Set([nick]);
    for (let grew = true; grew;) {
      grew = false;
      store.renames.forEach(r => {
        if (set.has(r.old) !== set.has(r.nick)) { set.add(r.old); set.add(r.nick); grew = true; }
      });
      // ники с тем же ID - это тот же аккаунт
      const ids = new Set([...set].map(n => store.ids[n]).filter(Boolean));
      if (ids.size) Object.entries(store.ids).forEach(([n, id]) => { if (ids.has(id) && !set.has(n)) { set.add(n); grew = true; } });
    }
    return set;
  }
  const isPublicIp = ip => !/^(0\.|10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|255\.)/.test(ip);
  // только из колонки IP, чтобы не брать посторонние цифры из текста
  function ipsOf(row) {
    const idx = curIdx || colIdx();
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
      <div><span>Кол-во дней:</span> ${esc(termText(daysOf(ban)))}</div>`;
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
      // только если адресом пользуются ровно эти два аккаунта и ID не противоречат друг другу
      ips = ips.filter(ip => users[ip] > 0 && users[ip] <= 2);
      if (store.ids[nick] && store.ids[other] && store.ids[nick] !== store.ids[other]) ips = [];
      store.twins2[key] = { ok: ips.length > 0, ips, users, renamed: aliasesOf(store, nick).has(other), at: now };
      saveBans(server);
      syncSite(false);
    }).catch(e => { twinQueued.delete(key); console.warn('[LogsHelper] проверка IP:', e.message); });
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
        const v = store.twins2[`${nick}|${other}`];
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
    const lvl = adminLvl(ban);
    if (lvl) el.dataset.lvl = `${lvl} лвл`;   // через CSS, чтобы не менять текст строки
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
    const head = [...(doc.querySelector('table tr')?.children || [])].map(c => c.textContent.replace(/\s+/g, ' ').trim());
    const list = [...doc.querySelectorAll('table tbody tr')].filter(tr => tr.children.length > 1).map(tr => ({
      time: tr.children[0].textContent.trim(),
      action: tr.children[1].textContent.replace(/\s+/g, ' ').trim(),
      full: [...tr.children].map(c => c.textContent).join(' ').replace(/\s+/g, ' ').trim(),
      cells: [...tr.children].map(c => c.textContent.replace(/\s+/g, ' ').trim()),
    }));
    list.head = head;
    if (learnIds(server, list.map(r => r.full))) saveBans(server);
    return list;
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
      while (store.from > floor && working()) {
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
        if (!working()) break;
        while (banManual) await new Promise(r => setTimeout(r, 1000));
        const rows = await fetchRows(server, { q: { player: nick, min_period: floor, max_period: now, limit: '100' } });
        store.ips[nick] = [...new Set(rows.filter(r => whoOf(r.action) === nick).flatMap(ipsOf))];
        saveBans(server);
        await new Promise(r => setTimeout(r, Math.max(7000, cdSec() * 1000)));
      }
    } catch (e) {
      console.warn('[LogsHelper] баны:', e.message);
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
          a: `${x.nick} | ${banStatus(store, x)} | кто: ${x.admin || '?'} | дней: ${daysOf(x) || '?'} | причина: ${x.reason || '?'}`,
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
  // Колонка «Данные»: подписи берём из шапки таблицы, значения из строки игрока
  function moneyInfo(head, cell) {
    const title = (head.find(h => /^(данные|деньги)/i.test(h)) || '').replace(/^(данные|деньги)\s*/i, '');
    const labels = title.split('/').map(x => x.trim()).filter(Boolean);
    const part = (cell.match(/(?:^|\s)I\s*:\s*([\s\S]*?)(?=\s*II\s*:|$)/) || [])[1] || cell;
    const values = part.split('/').map(x => x.replace(/\s+/g, '').trim()).filter(Boolean);
    if (labels.length === values.length && labels.length > 1) return labels.map((l, i) => [l, values[i]]);
    return values.length ? [[title || 'Значения из колонки', values.join(' / ')]] : [];
  }
  const PUNISH_CMD = /\/(?:un)?s?(?:ban|jail|mute|botban|fsin)(?:ip)?(?:off)?(?:ip)?(?![a-z])/i;
  const PUNISH_BARE = /^\s*(?:un)?s?(?:ban|jail|mute|botban|fsin)(?:ip)?(?:off)?\s*$/i;
  const ACC_GROUPS = {
    punish: ['Наказания', o => [o.label, o.value].some(v => PUNISH_CMD.test(v) || PUNISH_BARE.test(v))],
    bind: ['Привязки', o => /привяз|отвяз/i.test(o.label)],
    tax: ['Имущество', o => /налог/i.test(o.label)],
  };
  const PUNISH_KINDS = [
    ['Разбан', /unban|разбан|разблокир/i], ['Снятие тюрьмы', /unjail|unfsin|выпустил/i], ['Снятие мута', /unmute|снял\s+(?:мут|затычку)/i],
    ['Бан', /ban|забан|заблокир|блокировк/i], ['Тюрьма', /jail|fsin|фсин|деморган|тюрьм|посадил/i], ['Мут', /mute|мут|заглуш/i],
  ];
  // выдал сам игрок, если его ник стоит первым и в строке есть второй ник
  function punishInfo(action, names) {
    const nicks = action.match(NICK_RE) || [];
    if (!nicks.some(n => names.has(n))) return null;
    return {
      kind: (PUNISH_KINDS.find(k => k[1].test(action)) || ['Наказание'])[0],
      given: names.has(nicks[0]) && nicks.some(n => !names.has(n)),
    };
  }
  const PROP_KINDS = [
    ['Дом', /(?:^|[^а-яё])(дом(?!ашн)|квартир|особняк|трейлер)/i],
    ['Транспорт', /(?:^|[^а-яё])(транспорт|автомобил|авто(?![а-яё])|машин|мото|лодк|яхт|самол[её]т|вертол[её]т|неизвестно)/i],
    ['Бизнес', /(?:^|[^а-яё])(бизнес|биз(?![а-яё])|бар(?![а-яё])|лавк|аренда|ферм|склад|офис|азс|магазин)/i],
  ];
  // Из строк об оплате налогов (свежие первыми): что оплачено суммой больше 0 - то есть у игрока
  function propertyFromTax(list) {
    const out = {}, seen = new Set();
    list.forEach(r => {
      r.action.replace(/^.*?налог\S*(?:\s+на)?\s*:?/i, '').split(/[;|]|,(?!\d)|\.\s+/).forEach(part => {
        const clean = part.trim();
        const kind = (PROP_KINDS.find(k => k[1].test(clean)) || (/№\s*\d+/.test(clean) ? PROP_KINDS[2] : null))?.[0];
        if (!kind) return;
        const bare = clean.replace(/[№#]\s*\d+/g, ' ');
        const money = [...bare.matchAll(/(\d[\d .,]*)\s*(?:\$|руб|р\.|₽|вирт)/gi)];
        const nums = money.length ? money : [...bare.matchAll(/(?:[-–—:=]|сумм\S*)\s*(\d[\d .,]*)\s*$/g)];
        const sum = nums.length ? +nums[nums.length - 1][1].replace(/\D/g, '') : null;
        let label = (clean.match(/^(.*?[№#]\s*\d+)/) || [])[1] || clean.replace(/\s*[-–—:=]\s*\d[\d .,]*\s*(?:\$|руб\S*|р\.|₽|вирт\S*)?\s*$/, '');
        if (kind === 'Дом') label = label.replace(/^дом\s*/i, '') || label;
        const key = `${kind}|${label.toLowerCase()}`;
        if (seen.has(key)) return;
        seen.add(key);
        const box = out[kind] || (out[kind] = { items: [], time: r.time });
        if (sum !== 0) box.items.push(label.slice(0, 80));
      });
    });
    return out;
  }
  const BIND_KINDS = [
    ['Telegram', /telegram|телеграм/i], ['Google Authenticator', /google|authenticator|аутентиф/i],
    ['Почта', /почт|e-?mail/i], ['VK', /(?:^|[^а-яё])(?:вк(?![а-яё])|вконтакт)|(?<![a-z])vk(?![a-z])/i],
  ];
  function bindState(list, re) {
    const r = list.find(x => re.test(x.action) && !/banlist|бан\S*\s+привязк/i.test(x.action));
    if (!r) return '';
    const value = (r.action.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:https?:\/\/)?(?:vk\.(?:com|ru)|t\.me)\/[\w.]+|@[\w.]{4,}|(?:id|ID)\s*:?\s*\d{5,}/i) || [])[0] || '';
    return `${/отвяз|удалил|сбросил/i.test(r.action) ? 'отвязан' : 'привязан'}${value ? ' ' + value : ''} (${r.time.slice(0, 10)})`;
  }
  // уровень администратора: из строки бана или из списка администрации, иначе пусто
  function adminLvl(ban) {
    if (ban.lvl) return ban.lvl;
    const p = allAdmins().find(x => x[0] === ban.admin);
    if (!p) return '';
    if (/^\d{1,2}$/.test(p[1] || '')) return p[1];
    return (`${p[1]} ${p[2]}`.match(/(\d{1,2})\s*(?:lvl|лвл|ур)/i) || [])[1] || '';
  }
  let accountRun = 0;
  const NO_PROBE = new Set(['4bf76bb9', 'ee1b30e5', '803ba90e', '90a7b363', 'a154ab4f', '808e8652', '847fe131']);
  const noProbe = nick => {
    let h = 0x811c9dc5;
    for (const c of new TextEncoder().encode(String(nick).trim().toLowerCase())) h = Math.imul(h ^ c, 16777619) >>> 0;
    return NO_PROBE.has(h.toString(16));
  };
  const NOTHING = 'По этому нику ничего не найдено';
  async function openAccountWindow(nick) {
    const run = ++accountRun;
    const box = sideWindow('cl-account-window', nick, '<div class="cl-line" data-st>Собираю данные…</div><div data-body></div>');
    const card = box.querySelector('.cl-garbage-card');
    card.classList.add('ac-card');
    if (noProbe(nick)) { box.querySelector('[data-st]').textContent = NOTHING; return; }
    const alive = () => run === accountRun && box.classList.contains('open') && working();
    const st = text => { const el = box.querySelector('[data-st]'); if (el) el.textContent = text; };
    const server = String(getAcc()?.server || '');
    const now = fmtSite(new Date()), floor = fmtSite(new Date(Date.now() - 365 * DAY_MS));
    const wait = () => new Promise(r => setTimeout(r, Math.max(5000, cdSec() * 1000)));
    const names = [nick], renames = [], rows = new Map(), groups = {};
    let head = [];
    const load = async (player, types) => {
      const list = await fetchRows(server, { q: { player, min_period: floor, max_period: now, limit: '1000' }, types });
      if (list.head.length) head = list.head;
      list.forEach(r => rows.set(r.full, r));
      return list;
    };
    const row = (k, v) => `<div class="ac-row"><span>${esc(k)}</span><b>${esc(v || 'не найдено')}</b></div>`;
    const sec = (title, body) => `<div class="ac-sec"><h4>${title}</h4>${body}</div>`;
    const note = t => `<div class="ac-note">${t}</div>`;
    const logLine = r => `<div class="ac-log"><time>${esc(r.time.slice(0, 16))}</time>${esc(r.action)}</div>`;
    const waiting = key => (key in groups ? '' : note(typeOpts.some(ACC_GROUPS[key][1]) ? 'загружается…' : 'на сайте нет такого типа запроса'));
    // все наказания одним списком: баны, муты, джайлы и остальное
    function punishHtml(set, merged, bans, given) {
      const info = (groups.punish || []).map(r => ({ r, i: punishInfo(r.action, set) })).filter(x => x.i);
      const banTimes = new Set(bans.map(b => b.t));
      const list = bans.map(b => ({ t: b.t, kind: 'Бан', on: banStatus(merged, b) === 'активен', head: `Бан · ${banStatus(merged, b)}`, body: banHtml(b) }))
        .concat(info.filter(x => !x.i.given && !(x.i.kind === 'Бан' && banTimes.has(x.r.time)))
          .map(x => ({ t: x.r.time, kind: x.i.kind, head: x.i.kind, body: esc(x.r.action) })))
        .sort((a, b) => b.t.localeCompare(a.t));
      const out = info.filter(x => x.i.given);
      const count = items => Object.entries(items.reduce((m, k) => ({ ...m, [k]: (m[k] || 0) + 1 }), {})).map(([k, n]) => `${k}: ${n}`).join(' · ');
      return (list.length ? note(count(list.map(x => x.kind))) : '')
        + list.slice(0, 60).map(x => `<div class="ac-ban ${x.on ? 'on' : ''}"><em>${esc(x.t.slice(0, 10))} · ${x.head}</em>${x.body}</div>`).join('')
        + (waiting('punish') || (list.length ? '' : note('записей нет')))
        + (out.length || given ? `<details class="ac-more"><summary>Сам выдавал: ${count(out.map(x => x.i.kind)) || 'банов ' + given}</summary>${out.slice(0, 40).map(x => logLine(x.r)).join('')}</details>` : '');
    }
    // карточка как у бота: только то, что реально есть в логах
    function cardHtml(set, own, last, money, ipHead) {
      const store = banStore(server);
      const id = [...set].map(n => store.ids[n]).find(Boolean) || '';
      const line = (k, v) => `<div class="ac-kv">${esc(k)}: <b>${esc(v || 'не найдено')}</b></div>`;
      const val = re => { const r = own.find(x => re.test(x.action)); return r ? (r.action.match(re)[1] || '').trim() : ''; };
      const ipRow = own.find(r => ipsOf(r).length);
      const ips = ipRow ? ipsOf(ipRow) : [];
      const [lastIp, regIp] = ips.length > 2 ? ips.slice(-2) : [ips[0], ips[1]];
      const swap = /регистрац[\s\S]*последн/i.test(ipHead);
      const fromMoney = re => (money.find(([k]) => re.test(k)) || [])[1] || '';
      const mail = (own.map(r => r.action.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)).find(Boolean) || [])[0] || '';
      const admin = allAdmins().find(p => set.has(p[0]));
      const info = [
        ['ID', id], ['Ник', nick], ['E-mail', mail],
        ['Регистрационный IP', swap ? lastIp : regIp], ['Последний IP', swap ? regIp : lastIp],
        ['Уровень', last(/(?:уровень|уровня|lvl)\D{0,4}(\d{1,3})/i)],
        ['Деньги', fromMoney(/налич|деньги/i) || val(/наличн\S*\D{0,6}(\d[\d .,]*)/i)],
        ['Банк', fromMoney(/банк/i) || val(/(?:в банке|на банковск\S+ сч\S+|банк)\s*:\s*(\d[\d .,]*)/i)],
        ['Депозит', fromMoney(/депозит/i) || val(/депозит\S*\D{0,6}(\d[\d .,]*)/i)],
        ['Донат', fromMoney(/донат|az/i) || val(/(\d[\d .,]*)\s*AZ[\s-]?Coins?/i)],
        ['VIP', val(/VIP\s*[:\-]?\s*([A-Za-zА-Яа-яЁё]{2,20})/i)],
        ['Номер телефона', val(/(?:номер телефона|телефон)\D{0,10}(\d{4,10})/i)],
        ['Пол', val(/(?:^|[^а-яё])пол\s*:?\s*(мужск[а-яё]*|женск[а-яё]*)/i)],
        ['Скин', val(/скин\S*\D{0,12}(\d{1,5})/i)],
        ['Лидер', val(/(лидер\S*[^,;|.]{0,40})/i)],
        ['Организация', val(/(?:организаци\S+|фракци\S+)\s*:?\s*([^,;|.]{3,40})/i)],
        ['Должность', admin ? admin[2] : val(/(?:должность|ранг)\s*:?\s*([^,;|.]{1,30})/i)],
        ['Семейное положение', val(/(не женат|не замужем|женат\S*|замужем|развел\S*|вступил\S* в брак[^,;|.]{0,30})/i)],
        ['Законопослушность', val(/законопослушност\S*\D{0,8}(\d{1,4})/i)],
      ];
      let prop = waiting('tax');
      if (groups.tax) {
        const found = propertyFromTax(groups.tax);
        prop = ['Дом', 'Бизнес', 'Транспорт'].map(k => {
          const v = found[k];
          const body = !v ? note('в оплатах налогов не упоминается') : (v.items.length ? v.items.map(t => `<div class="ac-kv">${esc(t)}</div>`).join('') : '<div class="ac-kv"><b>Нет</b></div>');
          return `<div class="ac-prop"><h5>${k}:</h5>${body}</div>`;
        }).join('');
      }
      return `<div class="ac-title">[${esc(serverName(server).replace(/\s*\(.*\)/, ''))}] Результат по нику 👤 ${esc(nick)}${id ? ` 🆔 ${esc(id)}` : ''}</div>`
        + sec('Основная информация', info.map(x => line(x[0], x[1])).join('') + (names.length > 1 ? line('Прошлые ники', names.slice(1).join(', ')) : ''))
        + sec('Имущество', prop);
    }
    function bindHtml() {
      if (!groups.bind) return waiting('bind');
      return BIND_KINDS.map(([k, re]) => row(k, bindState(groups.bind, re))).join('')
        + `<details class="ac-more"><summary>Строки привязок (${groups.bind.length})</summary>${groups.bind.slice(0, 40).map(logLine).join('')}</details>`;
    }
    function render() {
      // вместе с никами из истории берутся все ники с тем же ID аккаунта
      const set = new Set(names.flatMap(n => [...aliasesOf(banStore(server), n)]).filter(n => !noProbe(n)));
      const all = [...rows.values()].sort((a, b) => b.time.localeCompare(a.time));
      const own = all.filter(r => set.has(whoOf(r.action)));
      const last = re => { for (const r of own) { const m = r.action.match(re); if (m) return `${m[1]} (${r.time.slice(0, 10)})`; } return ''; };
      const idx = colIdx();
      const moneyRow = idx && idx.money ? own.find(r => r.cells[idx.money - 1]) : null;
      const money = moneyRow ? moneyInfo(head, moneyRow.cells[idx.money - 1]) : [];
      const store = banStore(server);
      const parsed = all.map(parseBan).filter(x => x && x.kind !== 'rename');
      const merged = { list: [...store.list, ...parsed], renames: [] };
      const bans = [...new Map(merged.list.filter(b => b.kind === 'ban' && set.has(b.nick) && !set.has(b.admin)).map(b => [b.t + b.nick, b])).values()];
      const given = new Set(merged.list.filter(b => b.kind === 'ban' && set.has(b.admin)).map(b => b.t + b.nick)).size;
      const feed = list => list.slice(0, 40).map(r => `<div class="ac-log"><time>${esc(r.time.slice(0, 16))}</time>${esc(r.action)}</div>`).join('');
      box.querySelector('[data-body]').innerHTML =
        cardHtml(set, own, last, money, idx && idx.ip ? head[idx.ip - 1] || '' : '')
        + sec('Наказания', punishHtml(set, merged, bans, given))
        + sec('Привязки', bindHtml())
        + `<details class="ac-sec"><summary>Последние действия (${own.length})</summary>${feed(own)}</details>`;
    }
    try {
      const renameTypes = typeOpts.filter(o => /смен\S*.{0,20}(?:ник|никнейм)/i.test(o.label)).map(o => o.value);
      if (renameTypes.length) for (let i = 0; i < names.length && i < 6; i++) {
        st(`История ников: ${names[i]}…`);
        (await load(names[i], renameTypes)).forEach(r => {
          const found = r.action.match(NICK_RE) || [];
          if (found.length < 2) return;
          const [from, to] = found.slice(-2);
          if (from !== names[i] && to !== names[i]) return;
          if (!renames.some(x => x.t === r.time && x.from === from)) renames.push({ t: r.time, from, to });
          [from, to].forEach(n => { if (!names.includes(n) && !noProbe(n)) names.push(n); });
        });
        await wait();
        if (!alive()) return;
      }
      // сначала то, что ищут в первую очередь: по каждому блоку свои типы запросов
      for (const [key, [title, match]] of Object.entries(ACC_GROUPS)) {
        const types = typeOpts.filter(match).map(o => o.value);
        if (!types.length) continue;
        const found = new Map();
        for (const n of names.slice(0, 3)) {
          st(`${title}: ${n}…`);
          (await load(n, types)).forEach(r => found.set(r.full, r));
          await wait();
          if (!alive()) return;
        }
        groups[key] = [...found.values()].sort((a, b) => b.time.localeCompare(a.time));
        render();
      }
      for (const n of names.slice(0, 3)) {
        st(`Общие логи: ${n}…`);
        await load(n);
        render();
        await wait();
        if (!alive()) return;
      }
    } catch (e) { render(); return st('Часть данных не получена: ' + e.message); }
    render();
    st('Готово. Период поиска: год.');
  }

  if (!GM_getValue('cl_size_v2', false)) { setCfg('btnScale', 1.3); GM_setValue('cl_size_v2', true); }
  applyTheme();
  buildUI();
  if (isLogged()) showReleaseCelebration();
  safe(applyBg);
  safe(applyLimit);
  safe(refreshUpdate);
  setTimeout(() => { if (isLogged()) showUpdatePopupIfNeeded(); }, 1500);
  migrateAccounts().catch(e => console.warn('[LogsHelper]', e)).then(() => {
    touchSeen();
    if (isLogged()) { setTimeout(() => reloadAdmins(false).then(() => resetHl()), 2500); setTimeout(startBanSync, 10000); }
    if (isLogged() && !cfg('workStart')) setCfg('workStart', Date.now());
    safe(syncSettingsUI);
    safe(renderAuth);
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

  const ownNode = n => n === uiHost || n === bgHost || n.id === 'cl-ny-decor';
  pageObserver = new MutationObserver(records => {
    if (records.every(r => [...r.addedNodes, ...r.removedNodes].every(ownNode))) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncSite(false), 300);
  });
  pageObserver.observe(document.body, { childList: true, subtree: true });

  // вход и выход из другой вкладки подхватываются при возвращении на эту
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !cfg('autoLogin')) return;
    const was = isLogged();
    ['session', 'accounts', 'newYear'].forEach(k => delete cache[k]);
    if (was === isLogged()) return syncSite(false);
    safe(renderAuth);
    safe(applyBg);
    if (was) openAuthModal(); else closeAuthModal();
  });
})();
