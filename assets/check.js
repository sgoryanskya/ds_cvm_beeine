/* Дизайн-система CVM B2B · раздел «Сайты» · проверка страницы
   check(html) возвращает список замечаний { level: 'error' | 'warn', id, msg, at }. Работает в браузере (check.html) и в Node (tools/page.js).
   Новое правило: еще одна строка в RULES */
(function (root) {
  'use strict';
  const HOST = 'sgoryanskya.github.io/ds_cvm_beeine/web/kit/';
  const BRAND = 'FFC800 141414 FFFFFF F3F3F3 E3E3E6 C9C9CE 3F4242 55555E 6B6B75 FFE4EE FFE6D5 FFF5CC DDF5E8 DEEEFF ECE6FF FFD5E4 FFD8BF FFEEAA C9ECDA CAE2FF DDD4FF 1B7A43 C2332B 8FE3AF FFB3AC'.split(' ');

  const strip = (h) => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, ' ');
  const dec = (s) => s.replace(/&nbsp;/g, ' ').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#8381;/g, '₽').replace(/&quot;/g, '"');
  // текст страницы по абзацам: строчные теги склеиваем, блочные делят
  const texts = (h) => { const b = (/<body[\s\S]*$/i.exec(h) || [h])[0]; return strip(b).replace(/<\/?(b|i|em|strong|span|a|s|u|mark|small|sup|sub|abbr|q|time)\b[^>]*>/gi, '').replace(/<br\s*\/?>/gi, ' ').split(/<[^>]+>/).map((s) => dec(s).replace(/\s+/g, ' ').trim()).filter(Boolean); };
  const css = (h) => (h.match(/<style\b[\s\S]*?<\/style>/gi) || []).join('\n') + (h.match(/\sstyle="[^"]*"/gi) || []).join('\n');
  const short = (s) => (s.length > 70 ? s.slice(0, 67) + '…' : s);

  function hsl(hex) {
    if (hex.length === 3) hex = hex.replace(/./g, '$&$&');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.substr(i, 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, s, l, d };
  }
  const okColor = (x) => { x = x.toUpperCase(); if (x.length === 3) x = x.replace(/./g, '$&$&'); if (BRAND.indexOf(x) >= 0) return true; const c = hsl(x); return c.d < .06 || (c.h >= 34 && c.h <= 56); };

  const E = 'error', W = 'warn';
  const RULES = [
    // разметка
    ['lang', E, (h) => !/<html[^>]*lang="ru"/i.test(h) && 'У тега html нет lang="ru"'],
    ['title', E, (h) => !/<title>\s*\S[^<]*<\/title>/i.test(h) && 'Нет заголовка вкладки <title>'],
    ['viewport', E, (h) => !/name="viewport"/i.test(h) && 'Нет meta viewport: на телефоне страница будет мелкой'],
    ['noindex', E, (h) => !/name="robots"[^>]*noindex/i.test(h) && 'Нет meta robots noindex: внутренняя страница может попасть в поиск'],
    ['h1', E, (h) => { const n = (strip(h).match(/<h1\b/gi) || []).length; return n !== 1 && `Заголовков h1 на странице ${n}, должен быть один`; }],
    ['alt', E, (h) => (strip(h).match(/<img\b(?![^>]*\balt=)[^>]*>/gi) || []).map((x) => ['У картинки нет alt', x])],
    // бренд
    ['logo', E, (h) => !/<img[^>]*(kit\/logo|alt="билайн бизнес")[^>]*>/i.test(h) && 'Нет логотипа билайн бизнес из kit/logo.svg или kit/logo-white.svg'],
    ['kit', E, (h) => !/kit\/kit\.css/.test(h) && !/font-family:\s*"Beeline Sans"/.test(h) && 'Не подключен kit.css: пропадут шрифт и цвета'],
    ['yellow', E, (h) => !/#FFC800|var\(--y\)|class="[^"]*\b(on-y|btn|mark|ava)\b/i.test(h.replace(/:root\s*{[\s\S]*?}/, '')) && 'На странице нет желтого билайна'],
    ['font', E, (h) => { const c = css(h).replace(/@font-face\s*{[^}]*}/g, ''); return (c.match(/font-family:\s*[^;}"']*["']?[^;}]*/gi) || []).filter((x) => !/Beeline Sans|var\(--font\)|inherit/i.test(x)).map((x) => ['Чужой шрифт, нужен Beeline Sans', x]); }],
    ['color', W, (h) => { const seen = {}; (css(h).replace(/url\("?data:[^)]*\)/g, '').match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) || []).forEach((x) => { if (!okColor(x.slice(1))) seen[x.toUpperCase()] = 1; }); const l = Object.keys(seen); return l.length > 0 && ['Цвета не из палитры', l.slice(0, 8).join(', ')]; }],
    ['small', W, (h) => { const l = (css(h).match(/font-size:\s*(\d+(?:\.\d+)?)px/gi) || []).filter((x) => parseFloat(x.split(':')[1]) < 14); return l.length > 0 && ['Текст мельче 14 px', l[0]]; }],
    ['outside', E, (h) => (h.replace(/<!--[\s\S]*?-->/g, '').match(/(?:<(?:script|img|link|iframe|video|audio|source)\b[^>]*(?:src|href)="https?:\/\/[^"]*"|@import[^;]*;|url\(["']?https?:\/\/[^)]*\))/gi) || []).filter((x) => x.indexOf(HOST) < 0).map((x) => ['Файл с чужого сайта: внутри компании он может не открыться', x])],
    // тексты
    ['sample', E, (h) => /class="sample"/.test(strip(h)) && 'Осталась строка «Пример шаблона» в подвале'],
    ['blank', E, (h) => texts(h).filter((t) => /\[[^\]]*(уточнить|впишите|указать)[^\]]*\]/i.test(t)).map((t) => ['Не заполнено', t])],
    ['fake', W, (h) => { const l = []; if (/Имя Фамилия/.test(strip(h))) l.push(['Осталось условное имя', 'Имя Фамилия']); if (/@example\.ru/.test(h)) l.push(['Осталась условная почта', 'pochta@example.ru']); return l; }],
    ['brandname', E, (h) => texts(h).concat((/<title>([^<]*)/i.exec(h) || [])[1] || []).filter((t) => /Билайн|БИЛАЙН|Beeline(?! Sans)/.test(t)).map((t) => ['Название пишем строчными: билайн, билайн бизнес', t])],
    ['dash', E, (h) => texts(h).filter((t) => /—/.test(t)).map((t) => ['Длинное тире, замените на запятую, двоеточие или две фразы', t])],
    ['dot', W, (h) => texts(h).filter((t) => /[^.]\.$/.test(t) && !/(^|\s)([А-ЯЁA-Z]|п|г|гг|т|д|др|руб|тыс|кв|мин|ч|стр|ул)\.$/.test(t)).map((t) => ['Точка в конце абзаца не нужна', t])],
    ['yo', W, (h) => texts(h).filter((t) => /ё/i.test(t.replace(/вс[её]/gi, ''))).map((t) => ['Букву «ё» пишем только в слове «всё»', t])],
    ['rub', W, (h) => texts(h).filter((t) => /\d\s*(руб\.?|р\.)(\s|$)/i.test(t)).map((t) => ['Вместо «руб.» знак ₽', t])],
    ['shout', W, (h) => { const n = texts(h).join(' ').split('!').length - 1; return n > 2 && `Восклицательных знаков ${n}, хватит одного`; }],
    ['office', W, (h) => texts(h).filter((t) => /осуществля|на сегодняшний день|в рамках|в целях|данн(ый|ая|ое|ого) (проект|процесс|сервис)|уникальн|инновационн|лидер рынка|команда профессионалов|синерги/i.test(t)).map((t) => ['Канцелярит или пустое слово, скажите проще', t])],
    ['long', W, (h) => texts(h).filter((t) => t.length > 340).map((t) => ['Абзац длиннее 340 знаков, разбейте или сократите', t])],
    ['h1long', W, (h) => { const m = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(strip(h)), t = m && m[1].replace(/<[^>]+>/g, '').trim(); return t && t.length > 70 && ['Главный заголовок длиннее 70 знаков', t]; }],
    // данные
    ['personal', W, (h) => { const l = []; texts(h).forEach((t) => { if (/(\+7|\b8)[\s(-]*9\d\d[\s)-]*\d{3}[\s-]*\d\d[\s-]*\d\d/.test(t)) l.push(['Похоже на личный телефон, проверьте', t]); if (/ИНН\D{0,3}\d{10}/.test(t)) l.push(['Похоже на ИНН клиента, проверьте', t]); }); return l; }],
    ['source', W, (h) => { const f = (/<footer[\s\S]*<\/footer>/i.exec(h) || [''])[0]; return /data-template="(itogi|zashchita)/.test(h) && !/(Источник|Данные|Расчет|Замер)/i.test(f) && 'В подвале нет источника и даты данных'; }],
    ['weight', W, (h) => h.length > 6e6 && `Файл весит ${(h.length / 1e6).toFixed(1)} МБ, почта может его не пропустить`]
  ];

  function check(html) {
    const out = [];
    RULES.forEach(([id, level, fn]) => {
      const r = fn(html); if (!r) return;
      const add = (x) => out.push(typeof x === 'string' ? { level, id, msg: x, at: '' } : { level, id, msg: x[0], at: short(String(x[1] || '')) });
      if (Array.isArray(r) && (r.length === 0 || Array.isArray(r[0]))) r.slice(0, 6).forEach(add); else add(r);
    });
    return out.sort((a, b) => (a.level === b.level ? 0 : a.level === E ? -1 : 1));
  }
  const api = { check, RULES, texts, okColor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CVMCheck = api;
})(typeof window !== 'undefined' ? window : globalThis);
