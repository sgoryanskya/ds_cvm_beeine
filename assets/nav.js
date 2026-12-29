/* Дизайн-система CVM B2B · общее меню сайта
   Один список страниц на все разделы: шапка с выпадающими панелями, меню на телефоне, вкладки раздела.
   Подключается сразу после <header class="bar">, поэтому меню появляется вместе со страницей.
   Новая страница = одна строка в MENU, остальное соберется само. */
(function () {
  'use strict';
  // t название, d пояснение, href от корня сайта, n счетчик, tab короткое имя вкладки, x внешняя ссылка (во вкладки не попадает)
  const MENU = [
    { t: 'Письма', groups: [
      { t: 'Сделать письмо', items: [
        { t: 'Конструктор писем', tab: 'Конструктор', d: 'Собрать письмо и скачать архив', href: 'email/builder.html' },
        { t: 'Проверка текстов', tab: 'Тексты', d: 'Буква «ё», точки, длина темы и СМС', href: 'email/copy.html' },
        { t: 'Агент-маркетолог', tab: 'Маркетолог', d: 'От гипотезы до передачи в запуск', href: 'email/marketer.html' }
      ] },
      { t: 'Взять готовое', items: [
        { t: 'Компоненты', d: 'Все блоки из писем с превью', href: 'email/catalog.html', n: 226 },
        { t: 'Макеты писем', tab: 'Макеты', d: 'Письма целиком', href: 'email/layouts.html', n: 20 },
        { t: 'Библиотека макетов', d: 'Отдельный сайт', href: 'https://sgoryanskya.github.io/email_goryanskaya/', x: true }
      ] },
      { t: 'Разобраться', items: [
        { t: 'Гайд по письмам', tab: 'Гайд', d: 'Сетка, цвет, шрифт, сборка', href: 'email/index.html' },
        { t: 'База знаний', d: 'Гипотезы, факты, игроки B2B', href: 'email/knowledge.html' },
        { t: 'Рынок', d: 'Разбор писем конкурентов', href: 'email/market.html' },
        { t: 'Идеи блоков', tab: 'Идеи', d: 'Чего в письмах еще не было', href: 'email/ideas.html', n: 59 }
      ] }
    ], tabs: ['email/index.html', 'email/builder.html', 'email/copy.html', 'email/catalog.html', 'email/layouts.html', 'email/knowledge.html', 'email/market.html', 'email/ideas.html', 'email/marketer.html'] },
    { t: 'Презентации', groups: [
      { items: [
        { t: 'Макеты слайдов', tab: 'Макеты', d: 'Выбрать слайды и скачать PowerPoint', href: 'deck/layouts.html', n: 308 },
        { t: 'Гайд по презентациям', tab: 'Гайд', d: 'Стекло, темы, цвет, графики', href: 'deck/index.html' }
      ] }
    ], tabs: ['deck/index.html', 'deck/layouts.html'] },
    { t: 'Сайты', groups: [
      { items: [
        { t: 'Шаблоны страниц', tab: 'Шаблоны', d: 'Одностраничники в пяти стилях', href: 'web/templates.html', n: 15 },
        { t: 'Запуск в OpenCode', tab: 'Запуск', d: 'Собрать запрос для нейросети', href: 'web/start.html' },
        { t: 'Проверка страницы', tab: 'Проверка', d: 'Замечания и один готовый файл', href: 'web/check.html' },
        { t: 'Гайд по сайтам', tab: 'Гайд', d: 'Позиционирование, бренд, стили', href: 'web/index.html' }
      ] }
    ], tabs: ['web/index.html', 'web/templates.html', 'web/start.html', 'web/check.html'] },
    { t: 'Канал в Buzz', groups: [
      { items: [
        { t: 'Конструктор постов', tab: 'Конструктор', d: 'Собрать карточки и скачать PNG', href: 'buzz/constructor.html' },
        { t: 'Гайд канала', tab: 'Гайд', d: 'Рубрики, голос, визуал, шаблоны', href: 'buzz/index.html' }
      ] }
    ], tabs: ['buzz/index.html', 'buzz/constructor.html'] }
  ];

  const root = new URL('../', document.currentScript.src);
  const norm = (u) => { const p = new URL(u, root).pathname; return p.endsWith('/') ? p + 'index.html' : p; };
  const here = norm(location.href);
  const items = (s) => s.groups.flatMap((g) => g.items);
  const isHere = (i) => !i.x && norm(i.href) === here;
  const url = (h) => new URL(h, root).href;
  const cur = (i) => (isHere(i) ? ' aria-current="page"' : '');

  const link = (i) => `<a class="mn-i" href="${url(i.href)}"${cur(i)}${i.x ? ' target="_blank" rel="noopener"' : ''}><b>${i.t}${i.n ? ` <i>${i.n}</i>` : ''}${i.x ? ' ↗' : ''}</b><span>${i.d}</span></a>`;
  const groups = (s) => s.groups.map((g) => `<div class="mn-g">${g.t ? `<p class="mn-h">${g.t}</p>` : ''}${g.items.map(link).join('')}</div>`).join('');

  const bar = document.querySelector('header.bar');
  const section = MENU.find((s) => items(s).some(isHere));

  bar.innerHTML = `<div class="wrap">
    <a class="logo" href="${url('index.html')}"><i></i>Дизайн-система CVM</a>
    <nav class="mn" aria-label="Разделы сайта">${MENU.map((s, k) => `<div class="mn-s"><button type="button" class="mn-b${s === section ? ' on' : ''}" aria-expanded="false" aria-controls="mn-${k}">${s.t}</button><div class="mn-p${s.groups.length > 1 ? ' wide' : ''}" id="mn-${k}" hidden>${groups(s)}</div></div>`).join('')}</nav>
    <button type="button" class="mn-open" aria-haspopup="dialog">Меню</button>
  </div>`;

  // телефон: все разделы одним списком
  const dlg = document.createElement('dialog');
  dlg.className = 'mn-d';
  dlg.setAttribute('aria-label', 'Меню сайта');
  dlg.innerHTML = `<div class="mn-dt"><a class="logo" href="${url('index.html')}"><i></i>Главная</a><button type="button" class="mn-x">Закрыть</button></div>
    <div class="mn-dl">${MENU.map((s) => `<section><h2>${s.t}</h2>${groups(s)}</section>`).join('')}</div>`;
  bar.after(dlg);
  const unlock = () => document.documentElement.classList.remove('mn-lock');
  bar.querySelector('.mn-open').addEventListener('click', () => {
    dlg.showModal();
    document.documentElement.classList.add('mn-lock');
    const c = dlg.querySelector('[aria-current]');
    if (c) c.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
  dlg.addEventListener('close', unlock);
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('.mn-x, a')) dlg.close(); });
  matchMedia('(min-width:900px)').addEventListener('change', (e) => { if (e.matches && dlg.open) dlg.close(); });

  // компьютер: панели по клику, закрываются по Escape, клику мимо и уходу фокуса
  const btns = [...bar.querySelectorAll('.mn-b')];
  const set = (b, on) => { b.setAttribute('aria-expanded', on); b.nextElementSibling.hidden = !on; };
  const closeAll = (but) => btns.forEach((b) => { if (b !== but) set(b, false); });
  btns.forEach((b) => b.addEventListener('click', () => { closeAll(b); set(b, b.getAttribute('aria-expanded') !== 'true'); }));
  document.addEventListener('click', (e) => { if (!e.target.closest('.mn-s') || e.target.closest('.mn-i')) closeAll(); });
  document.addEventListener('keydown', (e) => {
    const b = e.key === 'Escape' && btns.find((x) => x.getAttribute('aria-expanded') === 'true');
    if (b) { set(b, false); b.focus(); }
  });
  bar.addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.mn-s')) closeAll(); });

  // вкладки раздела под шапкой
  if (section) {
    const all = items(section), w = document.createElement('div');
    w.className = 'wrap';
    w.innerHTML = `<nav class="etabs" aria-label="Раздел «${section.t}»">${section.tabs.map((h) => { const i = all.find((x) => x.href === h); return `<a href="${url(h)}"${cur(i)}>${i.tab || i.t}${i.n ? ` <i>${i.n}</i>` : ''}</a>`; }).join('')}</nav>`;
    dlg.after(w);
    const nav = w.firstChild, on = nav.querySelector('[aria-current]');
    const center = () => { if (on) nav.scrollLeft = on.offsetLeft - nav.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2; };
    const fade = () => { nav.classList.toggle('fl', nav.scrollLeft > 4); nav.classList.toggle('fr', nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 4); };
    nav.addEventListener('scroll', fade, { passive: true });
    addEventListener('resize', fade);
    center(); fade();
    if (document.fonts) document.fonts.ready.then(() => { center(); fade(); });
  }
})();
