'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const categories = $$('.categories button');
const dialog = $('#lightbox');
const stage = $('.zoom-area');
const heroImage = $('.showcase img');
const gallery = [
  {
    id: 'visuals', look: 'Luna',
    title: ['Крылья и нимб', 'Wings and halo'],
    info: ['Настрой размах крыльев, силу свечения и скорость взмахов.', 'Adjust wingspan, glow and flap speed.'],
    settings: [
      'Анимации|Формат экрана|След пули|Меню Blick|Эффект гибели|Размытие движения|Контур|Прогноз движения|Траектория снаряда|Замена оружия|Погода|Стрелки|Аура|TargetESP|Орбита|След|Кольца прыжка|Нимб|Кастомный хук|Прицел|Стиль лазера|Метеоры|Северное сияние|Крылья|Кагуне|Светлячки',
      'Animations|Aspect Ratio|Bullet Line|Click GUI|Kill Effect|Motion Blur|Outline|Player Prediction|Weapon Trajectory|Weapons As Gun|Weather|Arrows|Aura|TargetESP|Orbit|Trail|Jump Rings|Halo|Hook Beam|Crosshair|Laser Style|Meteors|Aurora|Wings|Kagune|Fireflies'
    ]
  },
  {
    id: 'graphics', look: 'Frost',
    title: ['Ночное небо и ReShade', 'Night sky and ReShade'],
    info: ['Выбери одну из пяти палитр, задай яркость света и добавь дымку над горизонтом.', 'Choose one of five palettes, set the light intensity and add haze along the horizon.'],
    settings: [
      'Фон|Небо|Туман|Свечение|Цветокоррекция|Освещение|Тени|Текстуры|ReShade|Шейдеры|Пресеты',
      'Background|Sky|Fog|Bloom|Color Grading|Lighting|Shadows|Textures|ReShade|Shaders|Presets'
    ]
  },
  {
    id: 'utility', look: 'Ember',
    title: ['Игровой интерфейс', 'Custom HUD'],
    info: ['Выбери, где показывать таймер, подсказки клавиш и статистику сессии.', 'Choose where to show the timer, hotkeys and session stats.'],
    settings: [
      'Горячие клавиши|Уведомления|Снимки экрана|Динамический остров|Предел прицела|Игровой интерфейс|История действий|Статистика сессии',
      'Hotkeys|Notifications|Screenshots|Dynamic Island|Aim Limit|Custom HUD|Input Timeline|Session Stats'
    ]
  },
  {
    id: 'combat', look: 'Jade',
    title: ['Боевой режим', 'Battle mode'],
    info: ['Выбери эффекты и панели, которые будут скрыты при включении боевого режима.', 'Choose which effects and panels to hide when you turn on battle mode.'],
    settings: [
      'Быстрый ввод|Точный ввод прицела|Стабильная камера|Быстрый зум|Фиксация оружия|Меньше эффектов|Скрытие имён|Минимум панелей|Боевой режим',
      'Fast Input|Sub-Tick Aim|Steady Camera|Quick Zoom|Weapon Lock|Clean Effects|Clear Names|Focus HUD|Battle Mode'
    ]
  },
  {
    id: 'configs', look: 'Frost',
    title: ['Библиотека конфигов', 'Config library'],
    info: ['Сохрани свой стиль, добавь его в избранное или поделись кодом с друзьями.', 'Save your look, mark it as a favorite or share it with friends using a code.'],
    settings: [
      'Поиск|Новый конфиг|Импорт|Избранное|Загрузить|Сохранить|Переименовать|Копия|Поделиться|Загружать при запуске|Отменить загрузку|Удалить',
      'Search|New config|Import|Favorites|Load|Save|Rename|Duplicate|Share|Load on startup|Undo load|Delete'
    ]
  },
  { id:'luna', look:'Luna', title:['Крылья и аура','Wings and aura'] },
  { id:'frost', look:'Frost', title:['Орбита и северное сияние','Orbit and northern lights'] },
  { id:'ember', look:'Ember', title:['Кагуне на закате','Kagune at sunset'] }
];
const cycle = (n, length) => (n + length) % length;
const pathFor = item => 'shots/' + item.id + '.png';
let lang = 0;
let active = 0;
let slide = 0;
let copyTimer;

function caption(n) {
  const item = gallery[n];
  return (categories[n] ? categories[n].textContent.trim() + ' · ' : '') + item.title[lang] + ' · ' + item.look;
}

function showMenu(n) {
  active = cycle(n, categories.length);
  const item = gallery[active];
  categories.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
  $('.showcase').dataset.open = active;
  if (heroImage.getAttribute('src') !== pathFor(item)) heroImage.src = pathFor(item);
  heroImage.alt = caption(active);
  $('#photo-title').textContent = item.title[lang] + ' · ' + item.look;
  $('#photo-info').textContent = item.info[lang];
  const features = item.settings[lang].split('|');
  $('#feature-label').textContent = (lang ? 'All options' : 'Все настройки раздела') + ' (' + features.length + ')';
  $('#features').replaceChildren(...features.map(feature => {
    const li = document.createElement('li');
    li.textContent = feature;
    return li;
  }));
}
categories.forEach((button,i) => button.addEventListener('click', () => showMenu(i)));
$$('[data-step]').forEach(button => button.addEventListener('click', () => showMenu(active + Number(button.dataset.step))));

function showSlide(n) {
  slide = cycle(n, gallery.length);
  stage.classList.remove('full-size');
  stage.scrollTo(0,0);
  $('#large-title').textContent = caption(slide);
  $('#large-photo').alt = caption(slide);
  $('#large-photo').src = pathFor(gallery[slide]);
  $('#count').textContent = (slide+1) + ' / ' + gallery.length;
}
$$('[data-open]').forEach(button => button.addEventListener('click', () => {
  showSlide(Number(button.dataset.open));
  dialog.showModal();
}));
$$('[data-slide]').forEach(button => button.addEventListener('click', () => showSlide(slide + Number(button.dataset.slide))));
$('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
$('#large-photo').addEventListener('click', event => {
  const bounds = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  if (stage.classList.toggle('full-size')) {
    stage.scrollTo(x*stage.scrollWidth - stage.clientWidth/2, y*stage.scrollHeight - stage.clientHeight/2);
  }
});
document.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (!dialog.open && !$('.gallery').contains(event.target)) return;
  const delta = { ArrowLeft:-1, ArrowRight:1 }[event.key];
  if (!delta) return;
  event.preventDefault();
  if (dialog.open) return showSlide(slide+delta);
  showMenu(active+delta);
  if (event.target.closest('.categories')) categories[active].focus();
});

function swipe(target, turn) {
  let start;
  target.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  target.addEventListener('touchend', event => {
    if (!start || event.touches.length || target.classList.contains('full-size')) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy)*1.6)) {
      if (event.cancelable) event.preventDefault();
      turn(dx > 0 ? -1 : 1);
    }
  }, {passive:false});
}
swipe(stage, delta => showSlide(slide+delta));
swipe($('.showcase'), delta => showMenu(active+delta));

function setLanguage(locale) {
  lang = locale === 'en' ? 1 : 0;
  document.documentElement.lang = lang ? 'en' : 'ru';
  document.title = lang ? 'Blick — DDNet client' : 'Blick — клиент для DDNet';
  $$('.languages button').forEach(button => button.setAttribute('aria-pressed', String(button.lang === document.documentElement.lang)));
  $$('[data-en]').forEach(el => {
    el.dataset.ru ??= el.textContent;
    el.textContent = lang ? el.dataset.en : el.dataset.ru;
  });
  for (const [key,attr] of [['label','aria-label'], ['alt','alt']]) {
    $$('[data-'+key+']').forEach(el => {
      el.dataset.ruText ??= el.getAttribute(attr);
      el.setAttribute(attr,lang ? el.dataset[key] : el.dataset.ruText);
    });
  }
  $('.copy-status').textContent = '';
  showMenu(active);
}
$$('.languages button').forEach(button => button.addEventListener('click', () => {
  setLanguage(button.lang);
  try {localStorage.setItem('blick-lang', button.lang)} catch {}
}));
let initial = 'ru';
try {initial = localStorage.getItem('blick-lang') || 'ru'} catch {}
setLanguage(initial);

$('.address').addEventListener('click', async event => {
  const button = event.currentTarget;
  const message = $('.copy-status');
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(button.dataset.copy);
    $('use', button).setAttribute('href','#check');
    message.textContent = lang ? 'Copied' : 'Скопировано';
  } catch {
    const selection = getSelection();
    const range = document.createRange();
    range.selectNodeContents($('code', button));
    selection.removeAllRanges();
    selection.addRange(range);
    message.textContent = lang ? 'Press Ctrl+C to copy' : 'Нажми Ctrl+C для копирования';
  }
  copyTimer = setTimeout(() => {
    message.textContent = '';
    $('use',button).setAttribute('href','#copy');
  }, 2800);
});
