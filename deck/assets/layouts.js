/* Раздел «Презентации»: реестр макетов (window.CVMDeck) и общие кирпичи
   Макет: add(раздел, название, когда брать, тема, fn(S), { r, foot, logo }). Код макета (А01, Б02…) ставится сам по порядку
   Все тексты, имена и цифры условные */
(function (root) {
  'use strict';
  const CATS = [
    ['Ш', 'Простые шаблоны'],
    ['А', 'Обложки'], ['Б', 'Разделители'], ['В', 'Повестка'], ['Г', 'Главная цифра'], ['Д', 'Показатели'], ['Е', 'Графики'], ['Ж', 'Доли и воронки'], ['И', 'Таблицы'],
    ['К', 'Тезисы'], ['Л', 'Сравнение'], ['М', 'Процесс'], ['Н', 'План и сроки'], ['П', 'Кампании CVM'], ['Р', 'Команда и решения'], ['С', 'Схемы'], ['Т', 'Потенциал клиента'], ['Ф', 'Фирменный шаблон'],
  ];
  const LAYOUTS = [], cnt = {};
  const add = (c, name, when, theme, fn, o) => {
    cnt[c] = (cnt[c] || 0) + 1;
    LAYOUTS.push({ id: c + String(cnt[c]).padStart(2, '0'), c, cat: CATS.find((x) => x[0] === c)[1], name, when, theme, fn, o: o || {}, v: (LAYOUTS.length - (cnt['Ш'] || 0)) % 4 & (c === 'Ш' ? 0 : 3) });
  };
  // собрать слайд: тема и формат по выбору, logo: показать логотип
  const build = (L, fmt, theme, logo) => {
    const mk = (kfix, calm) => { const S = new root.CVMSlide.Slide(fmt || 169, theme || L.theme, { ...L.o, v: L.v, logo: logo == null ? !!L.o.logo : logo }); S.kfix = kfix; S.calm = calm; L.fn(S); return S; };
    const a = mk(); return mk(a.kg, a.br + a.mk > 3);
  };
  const PER = 'период: 00.00–00.00 · источник: отчет CVM';

  // ---------- кирпичи: содержимое одной плашки ----------
  const U = {
    PER,
    // показатель: { l подпись, n число, d изменение, g смысл изменения, note, icon, bar }
    metric(S, b, m, o) {
      o = o || {}; const q = o.raw ? b : S.panel(b, m.tone || o.tone);
      S.flow(q, [m.icon && { icon: m.icon, s: o.icon || 40 }, { t: m.l, s: o.ls || 19, c: 'sub', gap: 12 }, { t: m.n, s: o.s || 60, w: 700, gap: 4, max: 1 }, m.d != null && { delta: m.d, good: m.g, s: 18, gap: 10 }, m.bar != null && { bar: m.bar, gap: 16, c: m.bc }, m.note && { t: m.note, s: 17, c: 'sub', gap: 10 }], { v: o.v || 'm', a: o.a, up: 1.5 });
    },
    // текст: { icon, k номер, t заголовок, d пояснение }
    info(S, b, m, o) {
      o = o || {}; const q = o.raw ? b : S.panel(b, m.tone || o.tone), f = m.icon ? S.dot(q.tone) : [];
      S.flow(q, [m.icon && { icon: m.icon, s: o.icon || 46, bg: f[0], c: f[1] }, m.k != null && { t: String(m.k), s: o.ks || 44, w: 700, c: o.kc }, { t: m.t, s: o.s || 26, w: 700, gap: 14, lh: 1.18 }, m.d && { t: m.d, s: o.ds || 19, c: 'sub', gap: 8 }], { v: o.v || 't', a: o.a, up: 1.45 });
    },
    // строка: слева номер или знак, справа текст и подпись
    line(S, b, m, o) {
      o = o || {}; const q = o.raw ? b : S.panel(b, m.tone || o.tone, Math.min(22, b.h * .2)), d = Math.min(q.h, o.d || 52, q.w * .2);
      if (m.k != null || m.icon) {
        const [f, c] = S.dot(q.tone);
        S.oval({ x: q.x, y: q.y + (q.h - d) / 2, w: d, h: d }, { fill: f });
        if (m.icon) S.icon(m.icon, q.x + d * .24, q.y + (q.h - d) / 2 + d * .24, d * .52, c);
        else S.text({ x: q.x, y: q.y + (q.h - d) / 2, w: d, h: d }, m.k, { one: 1, s: d * .46, w: 700, a: 'c', c });
        q.x += d + 18; q.w -= d + 18;
      }
      const rw = m.r ? Math.min(q.w * .34, S.constructor.tw(m.r, 18, 500) + 8) : 0;
      S.flow({ ...q, w: q.w - rw - (rw ? 14 : 0) }, [{ t: m.t, s: o.s || 23, w: 700, lh: 1.18 }, m.d && { t: m.d, s: 18, c: 'sub', gap: 4 }], { v: 'm', up: 1.25 });
      if (m.r) S.flow({ ...q, x: q.x + q.w - rw, w: rw }, [{ t: m.r, s: 18, w: 500, c: 'sub' }], { v: 'm', a: 'r' });
    },
    // число в шаре
    ball(S, b, n, l, o) { o = o || {}; const q = S.orbIn(b, o.kind || S.main(), o.max); S.flow(q, [o.icon && { icon: o.icon, s: 60 }, { t: n, s: o.s || 110, w: 700, max: o.max2 || 1 }, l && { t: l, s: 21, c: 'sub', gap: 6 }], { v: 'm', a: 'c' }); },
  };
  root.CVMSlide.Slide.tw = root.CVMSlide.tw;
  root.CVMDeck = { CATS, LAYOUTS, add, build, U, get: (id) => LAYOUTS.find((L) => L.id === id) };
})(window);
