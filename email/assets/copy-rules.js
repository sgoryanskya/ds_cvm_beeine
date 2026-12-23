/* Дизайн-система CVM B2B · раздел «Письма» · правила текстов для email и СМС и их проверка
   Один источник для страницы «Тексты» (email/copy.html), агента-копирайтера и сборщика кампаний.

   Браузер: copy-yo.js, затем copy-rules.js → window.CVMCopy
   Node:    const C = require('./email/assets/copy-rules.js')

   check(text, { channel: 'email' | 'sms', field }) → [{ level: 'error' | 'warn', rule, message, fragment }]
   field: subject, preheader, title, lead, body, item, button, legal, sms

   Новое правило: запись в RULES. Поля: id, level, name (что требуем), src (откуда), fields (где действует,
   без поля действует везде, кроме legal), legal: true (действует и в юридическом тексте),
   run(text, ctx) → массив { m: сообщение, f: фрагмент, level: если отличается }. Больше ничего менять не нужно */
(function (root) {
  'use strict';
  const NODE = typeof module === 'object' && module.exports;

  // ---------- «ё» ----------
  // Свои слова сверх словаря: «слово|слово» с «ё»
  const YO_EXTRA = 'автоплатёж|техучёт';
  let dict = null;
  const deyo = (s) => s.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
  function yoDict() {
    if (dict) return dict;
    const raw = NODE ? require('./copy-yo.js') : root.CVMYo;
    if (!raw) return null;
    dict = new Map();
    const put = (w) => { const lone = w[0] === '_'; if (lone) w = w.slice(1); dict.set(deyo(w), w); if (!lone && /^[а-яё]/.test(w)) { const c = w[0].toUpperCase() + w.slice(1); dict.set(deyo(c), c); } };
    raw.split('\n').concat(YO_EXTRA.split('|')).forEach((l) => {
      const w = l.split('#')[0].trim(); if (!w) return;
      const p = w.match(/^([^(]*)\(([^)]*)\)$/);
      if (p) p[2].split('|').forEach((e) => put(p[1] + e)); else put(w);
    });
    return dict;
  }
  function fixYo(text) {
    const d = yoDict(); if (!d) return text;
    return text.replace(/[А-ЯЁа-яё]+/g, (w) => {
      if (d.has(w)) return d.get(w);
      if (w.length > 1 && w === w.toUpperCase()) { const y = d.get(w.toLowerCase()); if (y) return y.toUpperCase(); }
      return w;
    });
  }

  // ---------- СМС: длина и части ----------
  const GSM = new Set('@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà');
  const GSM2 = new Set('€[]{}\\~^|');
  function smsInfo(text) {
    const t = String(text || '');
    const gsm = [...t].every((c) => GSM.has(c) || GSM2.has(c));
    const chars = gsm ? [...t].reduce((n, c) => n + (GSM2.has(c) ? 2 : 1), 0) : t.length;
    const one = gsm ? 160 : 70, many = gsm ? 153 : 67;
    const parts = chars === 0 ? 0 : chars <= one ? 1 : Math.ceil(chars / many);
    return { chars, parts, encoding: gsm ? 'GSM-7' : 'UCS-2', left: parts <= 1 ? one - chars : parts * many - chars };
  }

  // ---------- помощники ----------
  const L = '(?<![\\p{L}\\d])', R = '(?![\\p{L}\\d])';
  const all = (t, re) => [...t.matchAll(re)];
  const uniq = (a) => [...new Set(a)];
  const lines = (t) => t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const hit = (t, re, msg) => uniq(all(t, re).map((m) => m[0].trim())).map((f) => ({ m: typeof msg === 'function' ? msg(f) : msg, f }));
  const URL_RE = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:ru|com|рф|me|cc|ly|link|pro|online|org|net)(?:\/[^\s«»]*)?/giu;
  const EMOJI = /\p{Extended_Pictographic}/gu;

  const STOP = [
    ['осуществл\\p{L}*', 'назовите само действие: «подключаем», «считаем»'],
    ['данн(?:ый|ая|ое|ого|ой|ому)', '«этот» или уберите'],
    ['явля(?:ется|ются)', 'перестройте фразу или уберите'],
    ['в рамках', '«в», «во время»'],
    ['в целях', '«чтобы»'],
    ['на сегодняшний день', '«сейчас»'],
    ['(?:информируем|сообщаем|уведомляем|доводим до вашего сведения)', 'сразу к делу'],
    ['спешите|успейте|торопитесь', 'назовите дату окончания'],
    ['уникальн\\p{L}*|революционн\\p{L}*|инновационн\\p{L}*|передов\\p{L}*', 'покажите фактом или цифрой'],
    ['комплексн\\p{L}* решени\\p{L}*', 'перечислите, что входит'],
    ['индивидуальн\\p{L}* подход\\p{L}*|высокое качество|широкий (?:спектр|ассортимент)', 'пустой штамп, замените фактом'],
    ['кликните|нажмите (?:здесь|сюда)|жмите', 'назовите действие: «Подключить», «Оставить заявку»'],
    ['уважаем(?:ый|ая|ые) (?:клиент|абонент|партн[её]р)\\p{L}*', 'уберите обращение, начните с пользы'],
  ];
  const TERMS = [
    [/(?<![\p{L}\d])(?:СМС|SMS|sms)(?![\p{L}\d])/gu, '«смс» строчными, как в письмах билайн бизнеса'],
    [/(?<![\p{L}\d])(?:SIM|sim|СИМ)[- ]?карт\p{L}*/gu, '«сим-карта»'],
    [/(?<![\p{L}\d])(?:вай[- ]?фай|WiFi|wifi|wi-fi|WI-FI)(?![\p{L}\d])/gu, '«Wi-Fi»'],
    [/(?<![\p{L}\d])(?:е-?мейл|имейл|емайл|E-mail|e-mail)(?![\p{L}\d])/gu, '«email»'],
    [/(?<![\p{L}\d])(?:AI|ai|Аи|АИ)(?![\p{L}\d])/gu, '«ИИ»'],
    [/(?<![\p{L}\d])(?:online|Online|on-line)(?![\p{L}\d])/gu, '«онлайн»'],
    [/(?<!\p{L})облачн\p{L}+ АТС/gu, '«Облачная АТС» с заглавной: это название продукта'],
    [/(?<![\p{L}\d])к[еэ]шб[еэ]к\p{L}*/giu, '«кешбэк»', /^кешбэк/i],
    [/(?<![\p{L}\d])оффлайн\p{L}*/giu, '«офлайн»'],
  ];
  const LIMIT = { subject: [40, 60], preheader: [90, 130], title: [70, 90], lead: [220, 320], item: [110, 180] };
  const NAME = { subject: 'Тема', preheader: 'Прехедер', title: 'Заголовок', lead: 'Лид', item: 'Пункт списка' };

  // Сокращения, после которых точка в конце строки допустима
  const ABBR = /(?:^|[\s\d(/])(?:руб|тыс|млн|млрд|мес|мин|сек|г|гг|ул|д|стр|др|пр|т\. ?д|т\. ?п)\.$/iu;

  // ---------- правила ----------
  const RULES = [
    // Правила отдела CVM от 23.12.2026 (Софья Горянская). Подробные добавляем сюда же
    { id: 'yo', level: 'error', src: 'Правило отдела', name: 'Всегда «ё»: счёт, надёжный, ещё', legal: true, run(t) {
      const d = yoDict(); if (!d) return [];
      const bare = t.replace(URL_RE, (u) => ' '.repeat(u.length));
      return uniq(bare.match(/[А-ЯЁа-яё]+/g) || []).map((w) => [w, fixYo(w)]).filter((p) => p[0] !== p[1]).map(([w, y]) => ({ m: `Пишем «${y}»`, f: w }));
    } },
    { id: 'dot', level: 'error', src: 'Правило отдела', name: 'Без точки в конце', run(t) {
      return lines(t).filter((l) => /(?<!\.)\.[»")]*$/.test(l)).map((l) => ({
        level: ABBR.test(l) ? 'warn' : 'error',
        m: ABBR.test(l) ? 'Точка в конце строки. Напишите слово целиком: «рублей», «месяц»' : 'Уберите точку в конце. Между предложениями внутри абзаца точка остаётся',
        f: l.length > 44 ? '…' + l.slice(-42) : l }));
    } },
    { id: 'brand-case', level: 'error', src: 'Правило отдела', name: '«билайн бизнес» с маленькой буквы, даже в начале предложения', legal: true, run(t) {
      const s = t.replace(/Про\.Билайн/g, '');
      return hit(s, /(?<![\p{L}\d])(?:Билайн|БИЛАЙН)\p{L}*(?:[ \u00A0-]+бизнес\p{L}*)?|(?<![\p{L}\d])билайн\p{L}*[ \u00A0-]+(?:Бизнес|БИЗНЕС)\p{L}*/gu, 'Пишем строчными: «билайн», «билайн бизнес»')
        .concat(hit(s, /(?<![\p{L}\d.])(?:Beeline|beeline|BEELINE)(?: business)?(?![\p{L}\d.])/giu, 'Кириллицей: «билайн», «билайн бизнес»'));
    } },
    { id: 'brand-form', level: 'error', src: 'Правило отдела', name: '«билайн бизнес» склоняем: от билайн бизнеса, с билайн бизнесом', run(t) {
      const S = '[ \\u00A0]+', B = `билайн${S}бизнес${R}`;
      const P = [
        ['от|из|у|для|без|до|кроме|после|около|вместо|клиент\\p{L}*|тариф\\p{L}*|услуг\\p{L}*|сервис\\p{L}*|номер\\p{L}*|абонент\\p{L}*|сайт\\p{L}*|менеджер\\p{L}*|роуминг\\p{L}*|кабинет\\p{L}*|специалист\\p{L}*|эксперт\\p{L}*|команд\\p{L}*|продукт\\p{L}*|решени\\p{L}*|предложени\\p{L}*|абонентам|партн[её]р\\p{L}*', 'билайн бизнеса'],
        ['с|со|вместе с|перед|над|между', 'билайн бизнесом'], ['к|ко|благодаря', 'билайн бизнесу'], ['о|об|при', 'билайн бизнесе'],
      ];
      const out = [];
      P.forEach(([w, form]) => all(t, new RegExp(`${L}(?:${w})${S}${B}`, 'giu')).forEach((m) => out.push({ m: `Склоняем: «${form}»`, f: m[0] })));
      all(t, new RegExp(`${L}билайна${S}бизнес\\p{L}*`, 'giu')).forEach((m) => out.push({ m: 'Склоняем второе слово: «билайн бизнеса»', f: m[0] }));
      all(t, new RegExp(`${L}(?:от|из|у|для|без|до|с|к|о|об)${S}билайн${R}(?!${S}бизнес)(?!-)`, 'giu')).forEach((m) => out.push({ m: 'Склоняем: «от билайна», «с билайном», «к билайну»', f: m[0] }));
      return out;
    } },
    { id: 'brand-form-in', level: 'warn', src: 'Правило отдела', name: '«в билайн бизнесе» (где), «в билайн бизнес» (куда)', run(t) {
      return hit(t, new RegExp(`${L}(?:в|на)[ \\u00A0]+билайн(?:[ \\u00A0]+бизнес)?${R}`, 'giu'), 'Если отвечает на «где», нужно «в билайн бизнесе». Если «куда», оставьте как есть');
    } },
    { id: 'yo-maybe', level: 'warn', src: 'Правило отдела', name: '«все» или «всё»: проверьте по смыслу', run(t) {
      return hit(t, /(?<![\p{L}\d])все (?=это|можно|нужно|необходимое|работает|просто|понятно|включено|в одном|готово|сразу|\p{L}+ть(?!\p{L}))/giu, 'Скорее всего «всё»');
    } },

    // Факты и заготовки
    { id: 'todo', level: 'error', src: 'Процесс', name: 'Все [уточнить: …] заполнены', legal: true, run(t) { return hit(t, /\[[^\]\n]{2,120}\]/g, 'Впишите факт вместо заготовки'); } },

    // Закон. Проверка подсказывает, решают юристы
    { id: 'claim', level: 'warn', src: '38-ФЗ, ст. 5', name: 'Превосходство только с критерием и источником', run(t) {
      return hit(t, /(?<![\p{L}\d])(?:лучш(?:ий|ая|ее|ие|его|их)|сам(?:ый|ая|ое|ые|ого|ых) (?!врем|критич|важн|начал|дел)\p{L}+|единственн\p{L}*|лидер\p{L}*|не имеет аналогов|первый (?:в|на) \p{L}+)|№ ?1(?!\d)/giu, 'Нужен критерий сравнения и сноска с источником, иначе уберите');
    } },
    { id: 'guarantee', level: 'warn', src: '38-ФЗ, ст. 5', name: 'Без гарантий результата', run(t) {
      return hit(t, /(?<![\p{L}\d])(?<!(?:^|[^\p{L}])не )(?:гарантир\p{L}*|гаранти[яиюей]+|навсегда|100 ?% (?:защит|результат|надёжн)\p{L}*)/giu, 'Результат не обещаем: «поможет снизить», «может сократить»');
    } },
    { id: 'promo-date', level: 'warn', src: '38-ФЗ, ст. 5 и 9', name: 'У скидки и акции есть срок или условие', fields: ['sms', 'body'], run(t, c) {
      if (c.whole === false) return []; // в письме условие ищем по всему тексту, см. checkLetter
      const p = t.match(/(?<!\p{L})(?:скидк\p{L}*|акци[яиюей]\p{L}*|кешбэк\p{L}*|бонус\p{L}*|подар\p{L}*)|\d+ ?%/iu);
      return p && !/\d{1,2}[.\s](?:\d{1,2}|январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр)|на \d+ (?:мес|дн|год|недел)|перв\p{L}+ (?:\d+ )?(?:мес|дн|год|недел)|при (?:подключ|оплат|покупк|заказ)/iu.test(t)
        ? [{ m: 'Добавьте срок или условие: «до 31.01.2027», «на 3 месяца»', f: p[0] }] : [];
    } },
    { id: 'free', level: 'warn', src: '38-ФЗ, ст. 5', name: 'Рядом с «бесплатно» есть срок или условие', fields: ['subject', 'title', 'lead', 'body', 'sms'], run(t) {
      return /бесплатн/iu.test(t) && !/\d+ ?(?:дн|мес|недел|минут|руб|₽)|месяц|недел|затем|далее|при /iu.test(t) ? [{ m: 'На какой срок и что платно потом? Условие рядом или в сноске', f: (t.match(/бесплатн\p{L}*/iu) || [''])[0] }] : [];
    } },
    { id: 'price', level: 'warn', src: 'Гайд писем', name: 'Цена с периодом', run(t) {
      return all(t, /(?<![\d,])(\d[\d \u00A0]*(?:,\d+)?) ?(?:₽|руб(?:л\p{L}+|\.)?(?!\p{L}))(?<after>.{0,28})/giu)
        .filter((m) => !/^0 /.test(m[0]) && /тариф|абонентск|(?:от|за) \d/iu.test(t.slice(Math.max(0, m.index - 30), m.index + 6)) && !/мес|в день|\/ ?день|сут|в год|\/ ?год|за |на \d|мин|МБ|ГБ/iu.test(m.groups.after))
        .map((m) => ({ m: 'Добавьте период: «500 руб/мес»', f: m[0].trim().slice(0, 40) }));
    } },
    { id: 'latin', level: 'warn', src: '38-ФЗ, ст. 5', name: 'Иностранные слова только в названиях и с понятным русским', run(t) {
      const OK = /^(?:Wi|Fi|QR|IP|API|CRM|SEO|SMS|USB|VPN|SQL|PRO|PDF|Excel|eXpress|BeeTrack|Mobile|ID|IT|ERP|KPI|email|b2b|B2B|TV|ESIM|eSIM|GEO|LTE|G|ON)$/;
      const s = t.replace(URL_RE, ' ').replace(/\$?\{[^}]*\}/g, ' ');
      return uniq(s.match(/[A-Za-z]{2,}/g) || []).filter((w) => !OK.test(w)).slice(0, 5).map((f) => ({ m: 'Если это не товарный знак, пишем по-русски', f }));
    } },

    // Стиль
    { id: 'caps', level: 'error', src: 'Гайд писем', name: 'Без капса', run(t) {
      return uniq(t.match(/(?<![\p{L}\d])[А-ЯЁ]{6,}(?![\p{L}\d])/gu) || []).map((f) => ({ m: 'Обычными буквами', f }));
    } },
    { id: 'excl', level: 'warn', src: 'Гайд писем', name: 'Не больше одного «!»', run(t) { const n = (t.match(/!/g) || []).length; return n > 1 ? [{ m: `Восклицательных знаков: ${n}`, f: '!' }] : []; } },
    { id: 'quotes', level: 'warn', src: 'Письма', name: 'Кавычки «ёлочки»', run(t) { return hit(t, /["“”„][^"“”„\n]{1,40}["“”„]/g, 'Замените на «»'); } },
    { id: 'you', level: 'warn', src: 'Письма', name: '«вы» с маленькой буквы', run(t) {
      return uniq(all(t, /(?<=[\p{Ll},;:—–] )(?:Вы|Вас|Вам|Вами|Ваш\p{L}*)(?!\p{L})/gu).map((m) => m[0])).map((f) => ({ m: 'В рассылке «вы» строчными', f }));
    } },
    { id: 'stop', level: 'warn', src: 'Гайд', name: 'Без канцелярита и штампов', run(t) {
      return STOP.flatMap(([re, say]) => hit(t, new RegExp(`${L}(?:${re})${R}`, 'giu'), `Замените: ${say}`));
    } },
    { id: 'terms', level: 'warn', src: 'Письма', name: 'Единое написание терминов', run(t) {
      return TERMS.flatMap(([re, say, ok]) => hit(t.replace(URL_RE, ' '), re, `Пишем ${say}`).filter((x) => !(ok && ok.test(x.f))));
    } },
    { id: 'minus', level: 'warn', src: 'Письма', name: 'Тире, а не дефис между словами', fields: ['subject', 'preheader', 'title', 'lead', 'body', 'item', 'button'], run(t) { return hit(t, /\p{L}+ - \p{L}+/gu, 'Поставьте тире «—» или перестройте фразу'); } },
    { id: 'emoji', level: 'warn', src: 'Почты и операторы', name: 'Без эмодзи', run(t) { const e = uniq(t.match(EMOJI) || []); return e.length ? [{ m: 'В деловой рассылке не нужны, в СМС занимают 2 знака и больше', f: e.join(' ') }] : []; } },

    // Поля письма
    { id: 'length', level: 'warn', src: 'Гайд писем', name: 'Длина поля', fields: Object.keys(LIMIT), run(t, c) {
      const [soft, hard] = LIMIT[c.field], n = [...t].length;
      return n > soft ? [{ m: `${NAME[c.field]}: ${n} знаков, ориентир до ${soft}${n > hard ? '. Обрежется или не дочитают' : ''}`, f: t.slice(0, 40) + (n > 40 ? '…' : '') }] : [];
    } },
    { id: 'fake-re', level: 'error', src: 'Gmail', name: 'Без ложных Re: и Fwd: в теме', fields: ['subject'], run(t) { return /^\s*(?:re|fwd?|ответ)\s*:/iu.test(t) ? [{ m: 'Письмо не ответ и не пересылка: почта сочтёт это обманом', f: t.slice(0, 20) }] : []; } },
    { id: 'button', level: 'warn', src: 'Гайд писем', name: 'Кнопка: глагол, 1–3 слова', fields: ['button'], run(t) {
      const w = t.trim().split(/\s+/), out = [];
      if (w.length > 3) out.push({ m: `Слов: ${w.length}, нужно 1–3`, f: t });
      if (!/(?:ть|ться|ти|тись|чь|те|тесь|йте)$/iu.test(w[0])) out.push({ m: 'Начните с глагола: «Подключить», «Оставить заявку»', f: w[0] });
      if (/[!.?]$/.test(t.trim())) out.push({ m: 'Без знака в конце', f: t });
      return out;
    } },

    // СМС
    { id: 'sms-parts', level: 'warn', src: 'Операторы', name: 'СМС до 2 частей (134 знака кириллицей)', fields: ['sms'], run(t) {
      const i = smsInfo(t); return i.parts > 2 ? [{ m: `Частей: ${i.parts} (${i.chars} знаков). Сократите до 134`, f: '' }] : [];
    } },
    { id: 'sms-brand', level: 'warn', src: 'Агент', name: 'В СМС видно, кто пишет', fields: ['sms'], run(t) { return /билайн/iu.test(t) ? [] : [{ m: 'Назовите билайн бизнес в тексте, если его нет в имени отправителя', f: '' }]; } },
    { id: 'sms-link', level: 'warn', src: 'Агент', name: 'В СМС одно действие: ссылка или номер', fields: ['sms'], run(t) {
      const u = t.match(URL_RE) || [], out = [], act = /\*\d+[*\d]*#|(?:\+7|8)[ \d()-]{9,}|(?<!\d)0\d{3,5}(?!\d)|ответ\p{L}*/iu.test(t);
      if (!u.length && !act) out.push({ m: 'Нет действия: добавьте ссылку, номер или команду', f: '' });
      if (u.length > 1) out.push({ m: 'Оставьте одну ссылку', f: u.join(', ') });
      u.filter((x) => /(?:bit\.ly|clck\.ru|goo\.gl|tinyurl|vk\.cc|t\.co|is\.gd)/i.test(x)).forEach((f) => out.push({ m: 'Публичный сокращатель похож на мошенничество. Нужен домен билайна', f }));
      return out;
    } },
  ];

  function check(text, opt) {
    const t = String(text == null ? '' : text).trim();
    if (!t) return [];
    const o = opt || {}, field = o.field || (o.channel === 'sms' ? 'sms' : 'body');
    const c = { channel: o.channel || (field === 'sms' ? 'sms' : 'email'), field, whole: o.whole };
    const out = [];
    RULES.forEach((r) => {
      if (field === 'legal' ? !r.legal : r.fields && !r.fields.includes(field)) return;
      r.run(t, c).forEach((x) => out.push({ level: x.level || r.level, rule: r.id, message: x.m, fragment: x.f || '' }));
    });
    return out;
  }

  // Письмо целиком: { subject, preheader, title, lead, blocks: [{ title, text, items, button }], button, legal }
  // К каждому замечанию добавляется where, например blocks[1].items[0]
  function checkLetter(m) {
    const out = [];
    const add = (v, field, where) => { if (v) check(v, { channel: 'email', field, whole: false }).forEach((x) => out.push({ where, ...x })); };
    const say = (level, rule, where, message, fragment) => out.push({ where, level, rule, message, fragment: fragment || '' });
    ['subject', 'preheader', 'title', 'lead', 'button', 'legal'].forEach((k) => add(m[k], k, k));
    (m.blocks || []).forEach((b, i) => {
      add(b.title, 'title', `blocks[${i}].title`); add(b.text, 'body', `blocks[${i}].text`); add(b.button, 'button', `blocks[${i}].button`);
      (b.items || []).forEach((s, j) => add(s, 'item', `blocks[${i}].items[${j}]`));
      if ((b.items || []).length > 6) say('warn', 'items', `blocks[${i}].items`, `Пунктов: ${b.items.length}, нужно до 6`);
    });
    ['subject', 'preheader', 'title'].forEach((k) => { if (!m[k]) say('error', 'required', k, 'Поле не заполнено'); });
    const norm = (s) => deyo(String(s || '').toLowerCase()).replace(/[^\p{L}\d ]/gu, '').trim();
    const s = norm(m.subject), p = norm(m.preheader);
    if (s && p && (s === p || p.startsWith(s))) say('warn', 'preheader-repeat', 'preheader', 'Прехедер повторяет тему, а должен её продолжать', m.preheader);
    const btns = uniq([m.button, ...(m.blocks || []).map((b) => b.button)].filter(Boolean));
    if (!btns.length) say('error', 'cta', 'button', 'В письме нет кнопки');
    const body = [m.subject, m.preheader, m.title, m.lead, ...(m.blocks || []).flatMap((b) => [b.title, b.text, ...(b.items || [])]), m.legal].filter(Boolean).join('\n');
    RULES.filter((r) => r.id === 'promo-date').forEach((r) => r.run(body, { field: 'body' }).forEach((x) => say(r.level, r.id, 'letter', x.m, x.f)));
    return out;
  }

  // Автоправка однозначного: «ё», точка в конце, регистр бренда. Остальное решает человек
  function fix(text) {
    const urls = [];
    let t = String(text || '').replace(URL_RE, (u) => `\u0001${urls.push(u) - 1}\u0002`);
    t = fixYo(t).replace(/(?<!Про\.)(?<![\p{L}\d])(?:Билайн|БИЛАЙН)(\p{L}*)/gu, (_, e) => 'билайн' + e.toLowerCase())
      .replace(/(билайн[ \u00A0])(?:Бизнес|БИЗНЕС)(\p{L}*)/gu, (_, a, e) => a + 'бизнес' + e.toLowerCase());
    t = t.split('\n').map((l) => (ABBR.test(l.trim()) ? l : l.replace(/(?<!\.)\.(\s*)$/, '$1'))).join('\n');
    return t.replace(/\u0001(\d+)\u0002/g, (_, i) => urls[+i]);
  }

  const API = { RULES, LIMIT, check, checkLetter, smsInfo, fix, fixYo };
  if (NODE) module.exports = API; else root.CVMCopy = API;
})(typeof window === 'undefined' ? globalThis : window);
