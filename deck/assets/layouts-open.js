/* Макеты А, Б, В, Г, Д: обложки, разделители, повестка, цифры */
(function () {
  'use strict';
  const { add, U } = window.CVMDeck, { PER } = U;
  const alt = (S, a, b) => (S.T.id === 'yellow' ? b : a);

  // ---------- А. Обложки ----------
  const meta = (S, b, o) => S.flow(b, [{ t: o.sub, s: 22, c: 'sub' }], { v: 'b' });
  const cov = {
    orb(S, o) {
      const mid = !S.tall && S.W < 1000; // 4:3 и 1:1: шар сверху, название под ним во всю ширину
      const d = S.tall ? S.W * 1.15 : mid ? S.H * .84 : S.H * 1.08, cx = S.W * (S.tall ? .72 : mid ? (o.flip ? .3 : .7) : o.flip ? .16 : .86), cy = S.H * (S.tall ? .24 : mid ? .27 : .46);
      const q = S.orb(cx, cy, d, S.main()); S.icon(o.icon, (S.tall ? S.W * .56 : mid ? cx : o.flip ? S.W * .2 : S.W * .8) - 90, cy - 90, 180, q.ink);
      const b = S.tall ? { ...S.safe, y: S.H * .6, h: S.H * .4 - S.m } : mid ? { ...S.safe, y: S.H * .7, h: S.H * .3 - S.m } : { x: o.flip ? S.W * .5 : S.m, y: S.m, w: S.W * .45, h: S.H - 2 * S.m };
      S.flow({ ...b, h: b.h - 50 }, [{ t: o.t, s: 84, w: 900, lh: .98 }], { v: 'b' }); meta(S, b, o);
    },
    plate(S, o) {
      S.orb(S.W * (o.flip ? .2 : .8), S.H * .26, Math.min(S.W, S.H) * .62, S.main()); S.orb(S.W * (o.flip ? .84 : .16), S.H * .82, Math.min(S.W, S.H) * .36, o.k2 || 'glass');
      const w = Math.min(S.W - 2 * S.m, 860), h = S.tall ? 560 : 390, q = S.panel({ x: (S.W - w) / 2, y: (S.H - h) / 2, w, h }, 'card', 48);
      S.flow({ ...q, h: q.h - 40 }, [{ tag: o.tag }, { t: o.t, s: 74, w: 900, lh: 1, gap: 22 }]); meta(S, q, o);
    },
    center(S, o) {
      const q = S.orb(S.W / 2, S.H * .45, Math.min(S.W, S.H) * .8, S.main()); S.orb(S.W * .12, S.H * .8, 150, S.T.id === 'light' ? 'd' : 'glass'); S.orb(S.W * .9, S.H * .2, 110, o.k2 || (S.T.id === 'light' ? 'y' : 'glass'));
      S.flow(q, [{ t: o.t, s: 72, w: 900, lh: 1 }], { v: 'm', a: 'c' }); S.flow({ ...S.safe, y: S.H - 92, h: 40 }, [{ t: o.sub, s: 21, c: 'sub' }], { a: 'c', v: 'm' });
    },
    type(S, o) {
      const b = S.safe; S.flow({ ...b, h: 40 }, [{ t: o.tag, s: 22, w: 700 }]);
      S.flow({ ...b, y: b.y + 60, h: b.h - 130 }, [{ t: o.t, s: S.tall ? 112 : 136, w: 900, lh: .94 }], { v: 'b' });
      S.line(b.x, b.y + b.h - 46, b.x + b.w, b.y + b.h - 46, { c: S.T.ink, lw: 3 }); meta(S, b, o);
    },
    tiles(S, o) {
      const [a, t] = o.flip && !S.tall ? S.split(S.safe, .46, .5, 40).reverse() : S.split(S.safe, .54, .5, 40), g = S.grid(t, 6, { ar: 1, gap: 16 });
      ['chart', 'mail', 'target', 'message', 'users', 'rocket'].forEach((ic, i) => { const q = S.panel(g[i], i === o.hi ? 'y' : 'card', 0), s = Math.min(q.w, q.h) * .44; S.icon(ic, q.x + (q.w - s) / 2, q.y + (q.h - s) / 2, s, q.ink); });
      S.flow({ ...a, h: a.h - 50 }, [{ tag: o.tag }, { t: o.t, s: 76, w: 900, lh: 1, gap: 24 }], { v: S.tall ? 't' : 'm' }); meta(S, a, o);
    },
    num(S, o) {
      const [a, t] = S.split(S.safe, .5, .5, 30); S.flow({ x: a.x, y: a.y, w: a.w, h: a.h }, [{ t: o.n, s: 330, w: 900, lh: .8, max: 1 }, { t: o.nl, s: 28, c: 'sub', gap: 34 }], { v: 'm' });
      const q = S.panel(S.tall ? t : S.pad(t, 0, 90), o.tone || 'y', 40); S.flow(q, [{ t: o.t, s: 58, w: 900, lh: 1.02 }, { t: o.sub, s: 21, c: 'sub', gap: 18 }], { v: 'm' });
    },
    speaker(S, o) {
      const b = S.safe, h = 128; S.orb(S.W * .93, S.H * .1, 420, S.main());
      S.flow({ ...b, w: S.tall ? b.w : b.w * .8, h: b.h - h - 40 }, [{ t: o.t, s: 92, w: 900, lh: .98 }], { v: 'b' });
      const q = S.panel({ ...b, y: b.y + b.h - h, h, w: S.tall ? b.w : Math.min(b.w, 620) }, 'card', 24);
      S.oval({ x: q.x, y: q.y, w: q.h, h: q.h }, { fill: alt(S, 'FFC800', '3F4242') }); S.icon('user', q.x + 20, q.y + 20, q.h - 40, alt(S, '141414', 'FFFFFF'));
      S.flow({ ...q, x: q.x + q.h + 20, w: q.w - q.h - 20 }, [{ t: 'имя и фамилия', s: 26, w: 700 }, { t: o.sub, s: 19, c: 'sub', gap: 4 }], { v: 'm' });
    },
    kpi(S, o) {
      const b = S.safe, h = S.tall ? 520 : 180; S.orb(S.W * .9, S.H * .16, 340, S.main()); S.orb(S.W * .74, S.H * .06, 130, 'glass');
      S.flow({ ...b, w: S.tall ? b.w : b.w * .72, h: b.h - h - 40 }, [{ t: o.t, s: 84, w: 900, lh: .98 }, { t: o.sub, s: 22, c: 'sub', gap: 18 }], { v: S.W < 1000 ? 'b' : 'm' });
      (S.tall ? S.rows : S.cols).call(S, { ...b, y: b.y + b.h - h, h }, 3).forEach((c, i) => U.metric(S, c, o.m[i], { s: 54 }));
    },
    half(S, o) {
      const F = S.full, [a, t] = S.tall ? S.rows(F, 2, 0, [.46, .54]) : S.cols(F, 2, 0, [.5, .5]), [img, tx] = o.flip || S.tall ? [a, t] : [t, a];
      S.rect(img, { r: 0, fill: alt(S, S.T.dark ? '6B6F6F' : 'FFC800', '3F4242') }); S.orb(img.x + img.w * .5, img.y + img.h * .5, Math.min(img.w, img.h) * .72, S.T.id === 'yellow' ? 'y' : 'glass');
      const s = Math.min(img.w, img.h) * .28; S.icon(o.icon, img.x + (img.w - s) / 2, img.y + (img.h - s) / 2, s, '141414');
      const q = S.pad(tx, S.m); S.flow({ ...q, h: q.h - 50 }, [{ tag: o.tag }, { t: o.t, s: 72, w: 900, lh: 1, gap: 24 }], { v: 'm' }); meta(S, q, o);
    },
    photo(S, o) {
      const [a, t] = S.split(S.safe, .52, .5, 40), q = S.panel(t, 'dark', 0), s = 84; S.icon('camera', q.x + (q.w - s) / 2, q.y + q.h / 2 - 70, s, q.ink); S.flow({ ...q, y: q.y + q.h / 2 + 26, h: 40 }, [{ t: 'место для фото', s: 20, c: 'sub' }], { a: 'c' });
      S.flow({ ...a, h: a.h - 50 }, [{ tag: o.tag }, { t: o.t, s: 72, w: 900, lh: 1, gap: 24 }], { v: 'm' }); meta(S, a, o);
    },
  };
  const D = '00 месяца 0000 · отдел CVM B2B', M3 = [{ l: 'план по заявкам', n: '104%', d: '+4 п.п.', g: 1 }, { l: 'кампаний', n: '12', d: '+3', g: 1 }, { l: 'отписки', n: '0,3%', d: '−0,1 п.п.', g: 1 }];
  const C = [
    ['orb', 'warm', 'планерка CVM B2B', { icon: 'chart' }, 'Шар справа', 'Регулярная встреча отдела'], ['orb', 'dark', 'итоги месяца', { icon: 'target', flip: 1 }, 'Шар слева', 'Месячный отчет'],
    ['plate', 'cool', 'стратегия на год', { tag: 'для руководства' }, 'Стеклянная плита', 'Важная презентация, один главный тезис'], ['plate', 'warm', 'разбор теста', { tag: 'A/B-тест', flip: 1, k2: 'blue' }, 'Плита и цветной шар', 'Итоги эксперимента'],
    ['center', 'light', 'гипотезы квартала', {}, 'Название в шаре', 'Короткое название до трех слов'], ['center', 'cool', 'запуск продукта', { k2: 'violet' }, 'Название в шаре на холодном стекле', 'Анонс или запуск'],
    ['type', 'yellow', 'итоги квартала', { tag: 'отчет' }, 'Крупный шрифт на желтом', 'Большое событие, без картинок'], ['type', 'light', 'как мы пишем письма', { tag: 'обучение' }, 'Крупный шрифт на белом', 'Обучение, внутренний гайд'],
    ['tiles', 'warm', 'каналы и кампании', { tag: 'обзор', hi: 1 }, 'Плитки со знаками', 'Обзор нескольких тем'], ['tiles', 'dark', 'план работ отдела', { tag: 'план', hi: 4, flip: 1 }, 'Плитки слева', 'План или дорожная карта'],
    ['num', 'light', 'что сделали и что дальше', { n: '00', nl: 'номер недели' }, 'Номер недели', 'Недельная серия, легко найти нужную'], ['num', 'cool', 'первый квартал в цифрах', { n: '1', nl: 'квартал', tone: 'dark' }, 'Номер квартала', 'Квартальная серия'],
    ['speaker', 'warm', 'как удержать клиента', { }, 'Докладчик', 'Выступление одного спикера'], ['speaker', 'yellow', 'ИИ в продажах B2B', {}, 'Докладчик на желтом', 'Внешнее выступление'],
    ['kpi', 'cool', 'итоги недели', { m: M3 }, 'Обложка с цифрами', 'Когда главное хочется показать сразу'], ['kpi', 'dark', 'итоги кампании', { m: M3 }, 'Обложка с цифрами, графит', 'Отчет по кампании'],
    ['half', 'light', 'новые условия', { tag: 'продукт', icon: 'gift' }, 'Половина цветом', 'Продуктовая презентация'], ['half', 'dark', 'защита данных', { tag: 'правила', icon: 'shield', flip: 1 }, 'Половина цветом слева', 'Правила и регламенты'],
    ['photo', 'light', 'кейс клиента', { tag: 'кейс' }, 'Обложка с фото', 'История клиента, есть хорошее фото'], ['photo', 'warm', 'команда CVM B2B', { tag: 'знакомство' }, 'Обложка с фото команды', 'Рассказ о команде'],
  ];
  C.forEach(([k, th, t, o, name, when]) => add('А', name, when, th, (S) => { if (S.o.logo) S.logo(S.m, S.m - 4); cov[k](S, { t, sub: D, ...o }); }, { cover: 1 }));

  // ---------- Б. Разделители ----------
  const div = {
    ball(S, o) { const [a, b] = S.split(S.safe, .42, .45); U.ball(S, a, o.n, '', { s: 220 }); S.flow(b, [{ t: `раздел ${o.n} из 4`, s: 22, c: 'sub' }, { t: o.t, s: 74, w: 900, lh: 1, gap: 14 }, { t: o.d, s: 24, c: 'sub', gap: 18 }], { v: 'm' }); },
    huge(S, o) { S.text({ x: S.W * .1, y: 0, w: S.W * .9 - S.m, h: S.tall ? S.H * .5 : S.H }, '0' + o.n, { s: S.W < 1000 ? 420 : 560, w: 900, a: 'r', v: S.tall ? 't' : 'm', lh: 1, one: 1, c: S.T.id === 'yellow' ? 'FFDD66' : S.T.dark ? '565A5A' : 'FFE38A' }); S.flow(S.tall ? S.safe : { ...S.safe, w: S.safe.w * .7 }, [{ t: o.t, s: 84, w: 900, lh: 1 }, { t: o.d, s: 24, c: 'sub', gap: 18 }], { v: 'b' }); },
    menu(S, o) { const [a, b] = S.split(S.safe, .5, .4); S.flow(a, [{ t: o.t, s: 72, w: 900, lh: 1 }, { t: o.d, s: 23, c: 'sub', gap: 16 }], { v: 'm' }); S.rows(S.tall ? b : S.pad(b, 0, 50), 4, 14).forEach((r, i) => U.line(S, r, { k: i + 1, t: ['цифры недели', 'результаты тестов', 'что мешает', 'план'][i], tone: i + 1 === +o.n ? 'y' : 'card' })); },
    stripe(S, o) { const h = S.tall ? 420 : 300, q = S.panel({ ...S.safe, y: (S.H - h) / 2, h }, o.tone || 'y', 44); S.icon(o.icon, q.x + q.w - 150, q.y + q.h - 150, 150, q.ink); S.flow({ ...q, w: q.w - (S.tall ? 0 : 180) }, [{ t: o.t, s: 70, w: 900, lh: 1 }, { t: o.d, s: 23, c: 'sub', gap: 14 }]); },
    glass(S, o) { S.orb(S.W * .3, S.H * .4, Math.min(S.W, S.H) * .7, o.k || S.main()); S.orb(S.W * .82, S.H * .78, 200, 'glass'); const w = Math.min(S.W * .72, 760), h = 300, q = S.panel({ x: S.W - S.m - w, y: S.H * .5 - h / 2, w, h }, 'card', 40); S.flow(q, [{ t: `раздел ${o.n}`, s: 21, c: 'sub' }, { t: o.t, s: 62, w: 900, lh: 1, gap: 12 }, { t: o.d, s: 21, c: 'sub', gap: 14 }], { v: 'm' }); },
    prog(S, o) { S.flow({ ...S.safe, h: S.safe.h - 90 }, [{ icon: o.icon, s: 110, bg: alt(S, 'FFC800', 'FFFFFF') }, { t: o.t, s: 84, w: 900, lh: 1, gap: 28 }, { t: o.d, s: 24, c: 'sub', gap: 14 }], { v: 'm' }); S.cols({ ...S.safe, y: S.H - S.m - 14, h: 14 }, 4, 12).forEach((c, i) => S.rect(c, { r: 7, fill: i < +o.n ? S.T.hi : S.T.track })); },
  };
  [['ball', 'light', '1', 'цифры недели', 'Номер в шаре'], ['ball', 'dark', '2', 'результаты тестов', 'Номер в шаре, графит'], ['huge', 'yellow', '3', 'что мешает плану', 'Крупный номер фоном'], ['huge', 'warm', '1', 'клиенты и сегменты', 'Крупный номер на стекле'],
    ['menu', 'cool', '2', 'результаты тестов', 'Раздел в содержании'], ['menu', 'light', '4', 'план на неделю', 'Содержание, последний раздел'], ['stripe', 'light', '2', 'новые гипотезы', 'Желтая полоса', { icon: 'bulb' }], ['stripe', 'cool', '3', 'риски и ограничения', 'Графитовая полоса', { icon: 'shield', tone: 'dark' }],
    ['glass', 'cool', '2', 'каналы общения', 'Стекло поверх шара', { k: 'blue' }], ['glass', 'warm', '3', 'деньги и эффект', 'Стекло поверх желтого шара'], ['prog', 'warm', '2', 'что запускаем', 'Шкала разделов', { icon: 'rocket' }], ['prog', 'dark', '4', 'вопросы и решения', 'Шкала разделов, финал', { icon: 'question' }],
  ].forEach(([k, th, n, t, name, o]) => add('Б', name, 'Между частями презентации, если их больше двух', th, (S) => div[k](S, { n, t, d: 'одно предложение о том, что внутри', ...o })));

  // ---------- В. Повестка ----------
  const TOP = [['цифры недели', 'имя', '10 мин', 'chart'], ['что мешает плану', 'имя', '10 мин', 'shield'], ['результаты тестов', 'имя', '10 мин', 'target'], ['план на неделю', 'имя', '5 мин', 'calendar'], ['решения и задачи', 'все', '5 мин', 'check'], ['разное', 'все', '5 мин', 'message']];
  const rowsOf = (n, o) => (S) => { const b = S.head(o.t || 'о чем говорим сегодня'); const [a, c] = o.ball ? S.split(b, .36, .34) : [null, b]; if (a) U.ball(S, a, o.ball, o.bl); S.rows(c, n, 12).forEach((r, i) => U.line(S, r, { [o.ic ? 'icon' : 'k']: o.ic ? TOP[i][3] : i + 1, t: TOP[i][0], d: o.who ? TOP[i][1] : null, r: TOP[i][2], tone: i === o.hi ? 'y' : 'card' })); };
  const cards = (n, o) => (S) => { const b = S.head(o.t || 'план встречи'); S.grid(b, n, { min: 190 }).forEach((c, i) => U.info(S, c, { k: o.ic ? null : '0' + (i + 1), icon: o.ic ? TOP[i][3] : null, t: TOP[i][0], d: `${TOP[i][1]}, ${TOP[i][2]}`, tone: i === o.hi ? 'y' : 'card' })); };
  add('В', 'Пять тем и длительность', 'Обычная планерка на 40 минут', 'light', rowsOf(5, { ball: '40', bl: 'минут на пять тем' }));
  add('В', 'Четыре темы и длительность', 'Короткая встреча', 'warm', rowsOf(4, { ball: '30', bl: 'минут' }));
  add('В', 'Список с ведущими', 'Важно, кто отвечает за тему', 'cool', rowsOf(5, { who: 1 }));
  add('В', 'Шесть тем списком', 'Длинная встреча', 'light', rowsOf(6, { ic: 1 }));
  add('В', 'Текущая тема', 'Показать, где мы сейчас', 'dark', rowsOf(4, { hi: 1, t: 'сейчас говорим о том, что мешает' }));
  add('В', 'Три темы карточками', 'Встреча из трех частей', 'warm', cards(3, { hi: 0 }));
  add('В', 'Четыре темы карточками', 'Встреча из четырех частей', 'cool', cards(4, { ic: 1 }));
  add('В', 'Шесть тем карточками', 'Большая встреча, день обучения', 'light', cards(6, { ic: 1, t: 'программа дня' }));
  add('В', 'Лента времени', 'Встреча по минутам', 'light', (S) => { const b = S.head('встреча по минутам'); const w = [10, 10, 10, 5, 5], c = S.tall ? S.rows(b, 5, 10, w.map((x) => x + 3)) : S.cols(b, 5, 10, w.map((x) => x + 6)); c.forEach((r, i) => { const q = S.panel(S.tall ? r : { ...r, y: r.y + 40, h: r.h - 40 }, i === 0 ? 'y' : 'card', 16); if (!S.tall) S.text({ x: r.x, y: r.y, w: r.w, h: 28 }, ['0:00', '0:10', '0:20', '0:30', '0:35'][i], { one: 1, s: 18, c: S.T.sub }); S.flow(q, [{ icon: TOP[i][3], s: 38 }, { t: TOP[i][0], s: 23, w: 700, gap: 14 }, { t: TOP[i][2], s: 18, c: 'sub' }]); }); });
  add('В', 'Цель и темы', 'Встреча ради одного решения', 'warm', (S) => { const b = S.head('зачем собрались'); const [a, c] = S.split(b, .44, .36); const q = S.panel(a, 'y', 34); S.flow(q, [{ icon: 'target', s: 64 }, { t: 'выбрать гипотезу для теста на этой неделе', s: 36, w: 700, gap: 20 }], { v: 'm' }); S.rows(c, 3, 14).forEach((r, i) => U.line(S, r, { k: i + 1, t: TOP[i][0], r: TOP[i][2] })); });
  add('В', 'Правила встречи', 'Первый слайд для новой команды', 'cool', (S) => { const b = S.head('договоримся о встрече'); S.grid(b, 4, { min: 220 }).forEach((c, i) => U.info(S, c, [{ icon: 'clock', t: 'начинаем вовремя', d: 'заканчиваем на пять минут раньше' }, { icon: 'message', t: 'один говорит', d: 'вопросы в конце темы' }, { icon: 'chart', t: 'сначала цифры', d: 'потом мнения' }, { icon: 'check', t: 'фиксируем решения', d: 'имя, задача, срок' }][i])); });
  add('В', 'Было и будет', 'Связать встречу с прошлой', 'light', (S) => { const b = S.head('с прошлой встречи к этой'); S.split(b, .5, .5, 20).forEach((c, i) => { const q = S.panel(c, i ? 'y' : 'card', 32); S.flow(q, [{ t: i ? 'сегодня решаем' : 'обещали в прошлый раз', s: 28, w: 700 }, ...(i ? ['какой вариант темы берем', 'кто готовит базу', 'дату запуска второй волны'] : ['обновить тексты касаний', 'собрать отчет по тесту', 'согласовать сегмент']).map((t) => ({ t: '– ' + t, s: 22, gap: 16 }))]); }); });

  // ---------- Г. Главная цифра ----------
  const N1 = [
    ['конверсия выросла до 4,2%', '4,2%', 'конверсия в заявку', '+0,6 п.п.', 1, ['короче первый экран', 'точнее сегмент', 'звонок в день заявки']],
    ['план по заявкам выполнен', '104%', 'план по заявкам', '+4 п.п.', 1, ['больше повторных касаний', 'новые шаблоны писем', 'чистая база']],
    ['доставка просела до 91%', '91%', 'доставлено писем', '−5 п.п.', 0, ['старая база в одном сегменте', 'слишком частые отправки', 'проверяем домен']],
  ];
  const big = {
    left(S, o, i) { const b = S.head(o[0], { foot: PER }); const [a, c] = S.split(b, .44, .45); U.ball(S, a, o[1], o[2]); S.rows(c, 3, 16).forEach((r, j) => U.line(S, r, { k: j + 1, t: o[5][j] })); },
    right(S, o) { const b = S.head(o[0], { foot: PER }); const [a, c] = S.split(b, .55, .45); S.flow(a, [{ t: o[1], s: 210, w: 900, lh: .9, max: 1 }, { t: o[2], s: 28, c: 'sub', gap: 18 }, { delta: o[3], good: o[4], s: 26, gap: 20 }], { v: 'm' }); const q = S.panel(c, 'card', 32); S.flow(q, [{ t: 'почему так', s: 27, w: 700 }, ...o[5].map((t) => ({ t: '– ' + t, s: 22, gap: 16 }))], { v: 'm' }); },
    center(S, o) { const b = S.head(o[0], { foot: PER }); U.ball(S, b, o[1], o[2], { s: 130 }); const s = S.tall ? 130 : 170; if (!S.sq) { S.orb(b.x + s * .55, b.y + b.h - s * .55, s, 'glass'); S.orb(b.x + b.w - s * .4, b.y + s * .5, s * .7, 'glass'); } },
    full(S, o) { S.flow({ ...S.safe, h: S.safe.h - 40 }, [{ t: o[2], s: 30, w: 500 }, { t: o[1], s: S.tall ? 230 : 380, w: 900, lh: .86, gap: 24, max: 1 }, { delta: o[3], good: o[4], s: 30, gap: 30 }], { v: 'm' }); S.foot(PER); },
    plate(S, o, i) { const b = S.head(o[0], { foot: PER }); S.orb(b.x + b.w * .84, b.y + b.h * .3, Math.min(b.w, b.h) * .8, i % 2 ? 'glass' : S.main()); const q = S.panel(S.tall ? { ...b, y: b.y + b.h * .3, h: b.h * .7 } : { ...b, w: b.w * .72 }, 'card', 44); S.flow(q, [{ t: o[2], s: 26, c: 'sub' }, { t: o[1], s: 170, w: 900, lh: .95, max: 1, gap: 10 }, { delta: o[3], good: o[4], s: 24, gap: 16 }, { t: o[5][0] + ', ' + o[5][1], s: 22, c: 'sub', gap: 20 }], { v: 'm' }); },
    goal(S, o) { const b = S.head(o[0], { foot: PER }); const n = parseFloat(o[1].replace(',', '.')), p = n > 20 ? Math.min(1, n / 100) : n / 5, gl = n > 20 ? ['цель: 1 000 заявок', 'сейчас: 1 040', 'сверх плана: 40'] : ['цель: 5%', 'сейчас: 4,2%', 'осталось: 0,8 п.п.']; const d = Math.min(b.h, S.tall ? b.w : b.w * .46), cx = S.tall ? b.x + b.w / 2 : b.x + d / 2, cy = S.tall ? b.y + d / 2 : b.y + b.h / 2; S.ring(cx, cy, d / 2, d * .39, 0, 1, S.T.track); S.ring(cx, cy, d / 2, d * .39, 0, p, o[4] ? S.T.hi : S.T.badF); S.flow({ x: cx - d * .32, y: cy - d * .3, w: d * .64, h: d * .6 }, [{ t: o[1], s: 92, w: 700, max: 1 }, { t: o[2], s: 20, c: 'sub', gap: 4 }], { v: 'm', a: 'c' }); const c = S.tall ? { ...b, y: b.y + d + 28, h: b.h - d - 28 } : { ...b, x: b.x + d + 40, w: b.w - d - 40 }; S.rows(c, 3, 14).forEach((r, j) => U.line(S, r, { t: gl[j], tone: j === 1 ? 'y' : 'card' })); },
    trend(S, o) { const b = S.head(o[0], { foot: PER }); const [a, c] = S.split(b, .4, .38); const q = S.panel(a, o[4] ? 'y' : 'card', 32); S.flow(q, [{ t: o[1], s: 110, w: 700, max: 1 }, { t: o[2], s: 23, c: 'sub', gap: 4 }, { delta: o[3], good: o[4], s: 22, gap: 18 }], { v: 'm' }); const v = o[4] ? [52, 55, 54, 60, 66, 74] : [80, 82, 79, 75, 70, 62]; S.chart(S.pad(c, 0, 10), { type: 'area', cats: ['нед 1', 'нед 2', 'нед 3', 'нед 4', 'нед 5', 'нед 6'], series: [{ name: o[2], vals: v, c: o[4] ? S.T.hi : S.T.badF }], labels: false }); },
    money(S, o) { const b = S.head('эффект кампании 1,2 млн ₽', { foot: PER }); const [a, c] = S.split(b, .5, .45); U.ball(S, a, '1,2 млн', 'рублей за период', { s: 84 }); S.rows(c, 3, 14).forEach((r, j) => { const m = [['выручка', '1,5 млн ₽', null], ['расходы', '0,3 млн ₽', null], ['на рубль расходов', '4 ₽', 1]][j], q = S.panel(r, j === 2 ? 'dark' : 'card', 22); S.flow({ ...q, w: q.w * .5 }, [{ t: m[0], s: 21, c: 'sub' }], { v: 'm' }); S.flow({ ...q, x: q.x + q.w * .5, w: q.w * .5 }, [{ t: m[1], s: 32, w: 700 }], { v: 'm', a: 'r' }); }); },
  };
  [['left', 'light', 0, 'Цифра в шаре и причины', 'Нужно запомнить одно число и понять, почему оно такое'], ['left', 'dark', 2, 'Падение и причины', 'Разобрать просадку'], ['right', 'warm', 0, 'Крупная цифра и пояснение', 'Цифра важнее всего, рядом причины'], ['right', 'cool', 2, 'Крупная цифра, минус', 'Показать падение честно и спокойно'],
    ['center', 'yellow', 1, 'Один шар', 'Пауза в рассказе: одна цифра и ничего больше'], ['center', 'cool', 0, 'Один шар на стекле', 'Одна цифра на весь слайд'], ['full', 'light', 1, 'Цифра на весь слайд', 'Большой зал, видно с последнего ряда'], ['full', 'yellow', 0, 'Цифра на весь желтый слайд', 'Главная победа периода'], ['full', 'dark', 2, 'Тревожная цифра', 'Привлечь внимание к проблеме'],
    ['plate', 'warm', 1, 'Цифра на стекле', 'Цифра и одно предложение'], ['plate', 'cool', 2, 'Падение на стекле', 'Просадка с коротким пояснением'], ['goal', 'light', 1, 'Цифра в кольце', 'Сколько пройдено до цели'], ['goal', 'dark', 0, 'Кольцо на графите', 'Прогресс к цели'], ['trend', 'light', 0, 'Цифра и рост', 'Число и как к нему пришли'], ['trend', 'warm', 2, 'Цифра и спад', 'Число и как просели'], ['money', 'cool', 0, 'Деньги', 'Эффект кампании в рублях'],
  ].forEach(([k, th, i, name, when]) => add('Г', name, when, th, (S) => big[k](S, N1[i], i)));

  // ---------- Д. Показатели ----------
  const MM = [
    { l: 'заявки', n: '1 040', d: '+8%', g: 1, icon: 'megaphone', bar: .86 }, { l: 'конверсия', n: '4,2%', d: '+0,6 п.п.', g: 1, icon: 'funnel', bar: .7 }, { l: 'доставка', n: '91%', d: '−5 п.п.', g: 0, icon: 'mail', bar: .91 },
    { l: 'отписки', n: '0,3%', d: '−0,1 п.п.', g: 1, icon: 'user', bar: .2 }, { l: 'звонки', n: '410', d: '−18%', g: 0, icon: 'phone', bar: .6 }, { l: 'кампании', n: '12', d: '+3', g: 1, icon: 'rocket', bar: .8 }, { l: 'жалобы', n: '7', d: '+4', g: 0, icon: 'bell', bar: .3 }, { l: 'стоимость заявки', n: '320 ₽', d: '−12%', g: 1, icon: 'ruble', bar: .5 },
  ];
  const strip = (m, keys) => { const o = { l: m.l, n: m.n }; keys.split('').forEach((k) => { if (k === 'd') { o.d = m.d; o.g = m.g; } if (k === 'i') o.icon = m.icon; if (k === 'b') { o.bar = m.bar; } }); return o; };
  const kgrid = (n, keys, o) => (S) => { o = o || {}; const b = S.head(o.t || 'неделя в цифрах', { foot: PER }); S.grid(b, n, { min: S.tall ? 180 : 175, ar: o.ar }).forEach((c, i) => U.metric(S, c, { ...strip(MM[i], keys), tone: i === o.hi ? 'y' : 'card' }, { s: n > 4 ? 48 : 64 })); };
  [[2, 'di', 'light', 'Два показателя', 'Сравнить две главные цифры', { hi: 0, t: 'заявок больше, конверсия выше' }], [3, 'd', 'warm', 'Три показателя', 'Короткий итог недели', { t: 'две цифры растут, доставка просела' }], [3, 'di', 'light', 'Три показателя со знаками', 'То же для тех, кто не знает термины', { hi: 0 }], [4, 'd', 'cool', 'Четыре показателя', 'Итог недели', { t: 'три показателя лучше, доставка хуже' }], [4, 'b', 'light', 'Четыре показателя со шкалой', 'Показать долю от цели', { t: 'сколько прошли до цели' }], [5, 'd', 'warm', 'Пять показателей', 'Итог месяца', { hi: 0 }], [6, 'd', 'dark', 'Шесть показателей', 'Сводка для руководителя', { t: 'сводка за месяц' }], [6, 'i', 'light', 'Шесть показателей со знаками', 'Масштаб работы отдела', { t: 'отдел в шести цифрах' }], [8, 'd', 'cool', 'Восемь показателей', 'Полная сводка', { t: 'полная сводка за месяц' }], [8, '', 'light', 'Восемь цифр', 'Справочный слайд', { t: 'год в восьми цифрах' }],
  ].forEach(([n, k, th, name, when, o]) => add('Д', name, when, th, kgrid(n, k, o)));
  const mainPlus = (n, th, name, when, side) => add('Д', name, when, th, (S) => { const b = S.head('главное и остальное', { foot: PER }); const [a, c] = S.split(b, .42, .42); if (side) U.ball(S, a, MM[0].n, MM[0].l); else U.metric(S, a, { ...strip(MM[0], 'dib'), tone: 'y', bc: '3F4242' }, { s: 110, icon: 64 }); S.grid(c, n, { min: 170 }).forEach((r, i) => U.metric(S, r, strip(MM[i + 1], 'd'), { s: 44 })); });
  mainPlus(2, 'light', 'Главный и два', 'Один показатель важнее остальных'); mainPlus(4, 'warm', 'Главный и четыре', 'Главный показатель и его окружение'); mainPlus(4, 'cool', 'Шар и четыре показателя', 'Главное в круге, остальное рядом', 1); mainPlus(3, 'dark', 'Шар и три показателя', 'То же на графите', 1);
  const balls = (n, th, name, when) => add('Д', name, when, th, (S) => { const b = S.head('цифры, которые стоит запомнить', { foot: PER }); const g = S.tall ? S.rows(b, n, 10) : S.cols(b, n, 14); g.forEach((c, i) => { const kind = i ? (S.second() || 'glass') : S.main(); if (i && !S.second()) { const d = Math.min(c.w, c.h) * .92; S.oval({ x: c.x + (c.w - d) / 2, y: c.y + (c.h - d) / 2, w: d, h: d }, { fill: S.T.track }); S.flow({ x: c.x + (c.w - d * .74) / 2, y: c.y + (c.h - d * .6) / 2, w: d * .74, h: d * .6 }, [{ t: MM[i].n, s: 70, w: 700, max: 1 }, { t: MM[i].l, s: 21, c: 'sub', gap: 4 }], { v: 'm', a: 'c' }); } else U.ball(S, c, MM[i].n, MM[i].l, { kind, s: 72 }); }); });
  balls(2, 'warm', 'Два шара', 'Две цифры на равных'); balls(3, 'light', 'Три шара', 'Главная цифра желтая, две спокойные'); balls(3, 'cool', 'Три стеклянных шара', 'То же на стекле');
  const lines = (n, th, name, when, o) => add('Д', name, when, th, (S) => { const b = S.head(o.t, { foot: PER }); S.rows(b, n, 12).forEach((r, i) => { const m = MM[i], q = S.panel(r, 'card', Math.min(20, r.h * .16)), w = q.w; S.flow({ ...q, w: w * (S.tall ? .34 : .26) }, [{ t: m.l, s: 23, w: 500 }], { v: 'm' }); const x = q.x + w * (S.tall ? .36 : .28), bw = w * (S.tall ? .2 : .36), h = 14; S.rect({ x, y: q.y + q.h / 2 - h / 2, w: bw, h }, { r: 7, fill: S.T.track }); S.rect({ x, y: q.y + q.h / 2 - h / 2, w: bw * m.bar, h }, { r: 7, fill: o.sem ? (m.g ? S.T.goodF : S.T.badF) : S.T.hi }); S.flow({ ...q, x: q.x + w * (S.tall ? .57 : .66), w: w * .19 }, [{ t: m.n, s: 30, w: 700, max: 1 }], { v: 'm', a: 'r' }); const ds = 17, dw = S.deltaW(m.d, ds); S.delta(q.x + w - dw, q.y + q.h / 2 - ds * .875, ds, m.d, m.g, q.tone); }); });
  lines(4, 'light', 'Показатели строками', 'Сравнить показатели между собой', { t: 'что выросло и что просело' }); lines(5, 'dark', 'Пять строк со смысловым цветом', 'Сразу видно, где хуже', { t: 'две строки требуют внимания', sem: 1 }); lines(6, 'warm', 'Шесть строк', 'Регулярный отчет', { t: 'отчет по показателям' });
  add('Д', 'Рост и падение', 'Разделить хорошие и плохие новости', 'light', (S) => { const b = S.head('что лучше и что хуже', { foot: PER }); S.split(b, .5, .5, 20).forEach((c, i) => { const q = S.panel(c, i ? 'bad' : 'good', 28); S.flow({ ...q, h: 40 }, [{ t: i ? 'хуже, разбираемся' : 'лучше, продолжаем', s: 27, w: 700 }]); S.rows({ ...q, y: q.y + 54, h: q.h - 54 }, 3, 8).forEach((r, j) => { const m = MM.filter((x) => !x.g === !!i)[j]; S.flow({ ...q, ...r, w: r.w * .5 }, [{ t: m.l, s: 21 }, { t: m.n, s: 34, w: 700, gap: 0 }], { v: 'm' }); const w = S.deltaW(m.d, 18); S.delta(r.x + r.w - w, r.y + r.h / 2 - 16, 18, m.d, i ? 0 : 1, 'white'); }); }); });
  add('Д', 'Светофор показателей', 'Быстро найти, где нужна помощь', 'cool', (S) => { const b = S.head('где все идет по плану', { foot: 'цвет всегда вместе со словом' }); const L = [['по плану', 'good', ['заявки', 'конверсия', 'отписки']], ['под вопросом', 'warn', ['кампании', 'стоимость заявки']], ['ниже плана', 'bad', ['доставка', 'звонки']]]; (S.tall ? S.rows(b, 3) : S.cols(b, 3)).forEach((c, i) => { const q = S.panel(c, L[i][1], 28); S.flow(q, [{ t: String(L[i][2].length), s: 84, w: 700 }, { t: L[i][0], s: 27, w: 700, gap: 2 }, ...L[i][2].map((t) => ({ t: '– ' + t, s: 21, c: 'sub', gap: 8 }))]); }); });
  add('Д', 'Показатель и цель', 'План, факт и разница по трем строкам', 'warm', (S) => { const b = S.head('план и факт рядом', { foot: PER }); (S.tall ? S.rows(b, 3) : S.cols(b, 3)).forEach((c, i) => { const m = [['заявки', '1 040', '1 000', '+4%', 1, 1.04], ['звонки', '410', '500', '−18%', 0, .82], ['подключения', '202', '200', '+1%', 1, 1.01]][i], q = S.panel(c, 'card', 28); S.flow(q, [{ t: m[0], s: 23, w: 700 }, { t: m[1], s: 72, w: 700, gap: 10, max: 1 }, { t: 'план ' + m[2], s: 20, c: 'sub', gap: 2 }, { bar: m[5], c: m[4] ? S.T.goodF : S.T.badF, gap: 18, h: 12 }, { delta: m[3], good: m[4], s: 19, gap: 16 }], { v: 'm' }); }); });
})();
