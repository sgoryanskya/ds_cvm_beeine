/* Раздел «Презентации»: макеты слайдов (window.CVMDeck)
   Запись LAYOUTS: { id, name, cat, note, when, html() } живой черновик на разметке deck.css
   или { id, name, cat, note, when, img, status: 'tpl' } снимок макета из Шаблон_планерка.pptx
   Коды id у черновиков временные. Когда будет шаблон, коды и названия берем из него */
(function (root) {
  'use strict';
  const LOGO = '../email/assets/img/logo-light.svg';
  const grid = '<div class="gr">' + '<i></i>'.repeat(12) + '</div>';
  const foot = (t) => `<div class="ft"><span>${t || 'отдел CVM B2B'}</span><span>00</span></div>`;
  const slide = (title, body, ft) => `<div class="sl"><h3>${title}</h3><img class="lg" src="${LOGO}" alt="билайн бизнес"><div class="bd">${body}</div>${foot(ft)}${grid}</div>`;
  const cover = (title, sub, circle) => `<div class="sl cov"><div class="o big">${circle}</div><img class="lg" src="${LOGO}" alt="билайн бизнес"><h3>${title}</h3><p class="sub">${sub}</p>${grid}</div>`;
  const o = (n, t, cls) => `<div class="o ${cls || ''}"><b>${n}</b>${t ? `<span>${t}</span>` : ''}</div>`;
  const plate = (t, d) => `<div class="p"><b>${t}</b>${d}</div>`;
  const row = (n, t, s) => `<li class="row"><i>${n}</i><b>${t}</b><small>${s}</small></li>`;
  const PER = 'период: 00.00–00.00, источник: отчет CVM';
  const ink = (g) => (root.CVMIll ? root.CVMIll.ink(g, 300, '#141414') : '');

  const CATS = ['Начало и конец', 'Цифры', 'Смысл', 'План и задачи'];
  const LAYOUTS = [
    { id: 'cover', name: 'Обложка', cat: CATS[0], note: 'Название встречи и дата слева, большой желтый круг уходит за край', when: 'Первый слайд планерки',
      html: () => cover('планерка CVM&nbsp;B2B', '00 месяца, неделя 00', ink('chart')) },
    { id: 'agenda', name: 'Повестка', cat: CATS[0], note: 'До пяти тем со временем и именем ведущего, в круге общая длительность', when: 'Сразу после обложки',
      html: () => slide('о чем говорим сегодня', `<div class="s4">${o('40', 'минут на пять тем')}</div><ol class="s8" style="padding-left:40px">${row('1', 'цифры недели', 'имя, 10 мин')}${row('2', 'что мешает плану', 'имя, 10 мин')}${row('3', 'результаты тестов', 'имя, 10 мин')}${row('4', 'план на неделю', 'имя, 5 мин')}${row('5', 'решения и задачи', 'все, 5 мин')}</ol>`) },
    { id: 'divider', name: 'Разделитель', cat: CATS[0], note: 'Номер раздела в круге и короткое название', when: 'Если в презентации больше двух разделов',
      html: () => cover('результаты тестов', 'раздел 2 из 4', '<b>2</b>') },
    { id: 'final', name: 'Решения встречи', cat: CATS[0], note: 'Что решили, кто делает и к какому дню. В круге число решений', when: 'Последний слайд, заполняем прямо на встрече',
      html: () => slide('что решили', `<ol class="s8" style="padding-right:40px">${row('1', 'запускаем вариант Б на весь сегмент', 'имя, к среде')}${row('2', 'обновляем тексты второго касания', 'имя, к четвергу')}${row('3', 'проверяем выгрузку базы', 'имя, к пятнице')}</ol><div class="s4">${o('3', 'решения на неделю')}</div>`) },

    { id: 'kpi-one', name: 'Одна цифра', cat: CATS[1], note: 'Главная цифра в круге, рядом три причины', when: 'Когда из всего отчета важно запомнить одно число',
      html: () => slide('конверсия выросла до 4,2%', `<div class="s5">${o('4,2%', 'конверсия в заявку, было 3,6%')}</div><div class="s7 stack" style="padding-left:40px">${plate('короче первый экран', 'одно предложение вместо трех')}${plate('точнее сегмент', 'убрали тех, кто уже подключил услугу')}${plate('звонок в день заявки', 'раньше перезванивали на следующий')}</div>`, PER) },
    { id: 'kpi-three', name: 'Три показателя', cat: CATS[1], note: 'Главный показатель в желтом круге, два других в серых', when: 'Короткий итог недели или месяца',
      html: () => slide('неделя в трех цифрах', `<div class="s4" style="padding:0 14px">${o('104%', 'план по заявкам', 'sm')}</div><div class="s4" style="padding:0 14px">${o('12', 'кампаний запущено', 'sm g')}</div><div class="s4" style="padding:0 14px">${o('4,2%', 'конверсия в заявку', 'sm g')}</div>`, PER) },
    { id: 'table', name: 'План и факт', cat: CATS[1], note: 'До пяти строк, желтым отмечена одна строка, о которой говорим', when: 'Регулярный отчет по показателям',
      html: () => slide('заявки выше плана, звонки отстают', `<table class="s12"><thead><tr><th>показатель</th><th class="n">план</th><th class="n">факт</th><th class="n">выполнение</th></tr></thead><tbody><tr><td>заявки</td><td class="n">1 000</td><td class="n">1 040</td><td class="n"><b>104%</b></td></tr><tr><td><b>звонки</b></td><td class="n">500</td><td class="n">410</td><td class="n"><span class="tag y">82%</span></td></tr><tr><td>подключения</td><td class="n">200</td><td class="n">202</td><td class="n"><b>101%</b></td></tr><tr><td>отписки, не больше</td><td class="n">50</td><td class="n">38</td><td class="n"><b>в норме</b></td></tr></tbody></table>`, PER) },
    { id: 'columns', name: 'Динамика', cat: CATS[1], note: 'Серые столбцы, желтый только у текущего периода. Подписи прямо на столбцах', when: 'Показать, как показатель менялся по неделям',
      html: () => slide('заявки растут четвертую неделю подряд', `<div class="s12"><div class="cols">${[720, 690, 800, 870, 950, 1040].map((v, i) => `<div style="--h:${v / 12}%"${i === 5 ? ' class="y"' : ''}><b>${v.toLocaleString('ru-RU')}</b></div>`).join('')}</div><div class="xs">${[1, 2, 3, 4, 5, 6].map((n) => `<span>неделя ${n}</span>`).join('')}</div></div>`, 'заявки, шт. · ' + PER) },
    { id: 'funnel', name: 'Воронка', cat: CATS[1], note: 'Длина полосы равна доле от первого шага, желтым шаг с главной потерей', when: 'Найти, где теряем клиентов',
      html: () => slide('теряем клиентов между открытием и кликом', `<div class="s8 fun">${[['доставлено', 100], ['открыли', 42], ['кликнули', 6], ['заявка', 2]].map((r) => `<span>${r[0]}</span><i${r[1] === 6 ? ' class="y"' : ''} style="--w:${r[1]}%"></i><b>${r[1]}%</b>`).join('')}</div><div class="s4" style="padding-left:20px">${plate('что пробуем', 'одна кнопка на первом экране вместо трех ссылок')}</div>`, 'доля от доставленных · ' + PER) },

    { id: 'thesis', name: 'Тезис и доводы', cat: CATS[2], note: 'Мысль в круге, три довода рядом', when: 'Предложить решение или объяснить подход',
      html: () => slide('начинаем письмо с пользы', `<div class="s5"><div class="o"><b style="font-size:46px;line-height:1.05;letter-spacing:-.03em;max-width:76%">польза раньше условий</b></div></div><ol class="s7" style="padding-left:40px">${row('1', 'клиент сразу видит, зачем читать', '')}${row('2', 'условия читают те, кому интересно', '')}${row('3', 'текст помещается на экран телефона', '')}</ol>`) },
    { id: 'before-after', name: 'Было и стало', cat: CATS[2], note: 'Две плашки одного размера, итог изменения в круге', when: 'Показать изменение процесса или результата',
      html: () => slide('сборка письма стала короче', `<div class="s4">${plate('было', 'макет, верстка и согласование шли по очереди')}</div><div class="s4" style="padding:0 12px">${o('−2', 'дня на одно письмо', 'sm')}</div><div class="s4">${plate('стало', 'собираем из готовых блоков и согласуем один раз')}</div>`, PER) },
    { id: 'test', name: 'Итог теста', cat: CATS[2], note: 'Два варианта рядом, победитель в желтом круге. Внизу размер выборки', when: 'Рассказать результат A/B-теста',
      html: () => slide('короткая тема победила', `<div class="s4" style="padding:0 20px">${o('18%', 'вариант А, длинная тема', 'sm g')}</div><div class="s4" style="padding:0 20px">${o('24%', 'вариант Б, короткая тема', 'sm')}</div><div class="s4">${plate('что делаем', 'берем вариант Б для всех писем сегмента')}</div>`, 'открываемость, по 0 000 писем в группе · ' + PER) },
    { id: 'blocker', name: 'Что мешает', cat: CATS[2], note: 'Проблема, ее цена и просьба к участникам встречи', when: 'Нужна помощь или решение руководителя',
      html: () => slide('нужна помощь с выгрузкой базы', `<div class="s4">${o('3', 'дня ждем базу каждой кампании', 'sm')}</div><div class="s8 stack" style="padding-left:20px">${plate('что происходит', 'база приходит вручную и не всегда с нужными полями')}${plate('к чему ведет', 'две кампании из пяти запускаем позже плана')}${plate('что нужно', 'ответственный за выгрузку и один формат файла')}</div>`) },

    { id: 'steps', name: 'Процесс', cat: CATS[3], note: 'Четыре шага по линии, желтый у шага, где мы сейчас', when: 'Объяснить порядок работы',
      html: () => slide('как запускаем кампанию', `<div class="s12 steps">${[['бриф', 'цель, сегмент, срок'], ['сборка', 'письмо или скрипт из готовых блоков'], ['проверка', 'тест, согласование, метки'], ['запуск', 'отправка и отчет через неделю']].map((s, i) => `<div>${o(i + 1, '', i === 1 ? '' : 'g')}<p><b>${s[0]}</b>${s[1]}</p></div>`).join('')}</div>`) },
    { id: 'week', name: 'План недели', cat: CATS[3], note: 'Пять дней, до трех дел в каждом, желтым главный день', when: 'Договориться, что и когда делаем',
      html: () => slide('план на неделю', `<div class="s12 week">${[['пн', 'планерка', 'бриф кампании'], ['вт', 'сборка письма'], ['ср', 'согласование', 'тестовая отправка'], ['чт', 'запуск кампании'], ['пт', 'первые цифры', 'итоги недели']].map((d) => `<div class="p${d[0] === 'чт' ? ' y' : ''}"><b>${d[0]}</b><small>00.00</small><ul>${d.slice(1).map((t) => `<li>${t}</li>`).join('')}</ul></div>`).join('')}</div>`) },
    { id: 'tasks', name: 'Статус задач', cat: CATS[3], note: 'Задача, ответственный, срок и статус словом. Желтый только там, где нужно внимание', when: 'Пройтись по задачам прошлой недели',
      html: () => slide('одна задача под риском', `<table class="s12"><thead><tr><th>задача</th><th>кто</th><th>срок</th><th>статус</th></tr></thead><tbody><tr><td>письмо про Облачную АТС</td><td>имя</td><td>00.00</td><td><span class="tag d">готово</span></td></tr><tr><td><b>база для второй волны</b></td><td>имя</td><td>00.00</td><td><span class="tag y">под риском</span></td></tr><tr><td>скрипт для ИИ-агента</td><td>имя</td><td>00.00</td><td><span class="tag">в работе</span></td></tr><tr><td>отчет за месяц</td><td>имя</td><td>00.00</td><td><span class="tag">в работе</span></td></tr></tbody></table>`) },
  ];
  LAYOUTS.forEach((L) => { L.status = L.status || 'draft'; });

  const frame = (L) => `<div class="sh">${L.img ? `<img src="${L.img}" alt="">` : L.html()}</div>`;
  const fit = () => document.querySelectorAll('.sh').forEach((s) => { if (s.clientWidth) s.style.setProperty('--k', s.clientWidth / 1280); });
  root.addEventListener('resize', fit);
  root.CVMDeck = { LAYOUTS, CATS, slide, o, frame, fit, get: (id) => LAYOUTS.find((L) => L.id === id) };
})(window);
