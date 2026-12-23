/* Страница «База знаний»: данные из kb-data.js (собирает tools/build_kb.py из email/knowledge/*.json)
   Ссылки: #h-H-010 открывает гипотезу, #F-001 ведет к факту */
(function () {
  'use strict';
  const K = window.CVMKB, M = window.CVMMail;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const by = (l, k) => new Map(l.map((x) => [x[k || 'id'], x]));
  const HY = by(K.hypotheses), FA = by(K.facts), ST = by(K.stages), ME = by(K.methods.metrics, 'key');
  const score = (h) => h.score.impact * h.score.confidence * h.score.ease;
  const refs = (ids) => `<span class="kn-refs">${ids.map((f) => FA.has(f) ? `<a class="kn-ref" href="#${f}" title="${esc(FA.get(f).claim)}">${f}</a>` : '').join('')}</span>`;
  const plural = (n, a, b, c) => { const d = n % 10, e = n % 100; return `${n} ${d === 1 && e !== 11 ? a : d >= 2 && d <= 4 && (e < 12 || e > 14) ? b : c}`; };
  const ext = (u, t) => u.startsWith('http') ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>` : `<a href="${esc(u.replace('../email/', ''))}">${esc(t)}</a>`;

  $('#tally').innerHTML = [['Гипотез', K.hypotheses.length], ['Фактов с источниками', K.facts.length], ['Разборов игроков', K.players.length]].map(([a, n]) => `<span class="pill">${a}<b>${n}</b></span>`).join('');

  const CON = [
    ['Повод важнее текста', 'Автоматическое письмо приносит в 4,8 раза больше выручки, чем ручное массовое, а рассылка на 1% базы в 3,2 раза больше с одного сообщения. Сначала ищем сигнал в данных клиента, потом пишем тему', ['F-010', 'F-011', 'F-013']],
    ['Открытиям и кликам нельзя верить на слово', 'Открытия завышает Apple, а у профессиональных рассылок Omeda 87,3% кликов сделали роботы защиты. Главная метрика теста: заявка или действие в кабинете', ['F-002', 'F-052']],
    ['Менеджер важен среднему бизнесу, малому почти нет', 'Хорошего менеджера назвали причиной не менять оператора 35% средних компаний и 9% малых. Малым пишем коротко, с ценой и подключением без звонка, средним и крупным от имени человека', ['F-035', 'F-036', 'F-037']],
    ['Данные клиента это свободная ниша', 'Только 30% компаний получают от оператора полезные персональные подсказки. Итоги месяца и порог расхода у нас уже есть как макеты', ['F-039', 'F-012']],
    ['Операторы продают пакет и подарок', 'МТС собрала связь, запись звонков и CRM в один тариф, МегаФон чаще дает баллы и бесплатные месяцы. Мы можем проверить обратное: одну понятную задачу', ['F-057', 'F-058', 'F-014']],
    ['Прирост от текста обычно небольшой', 'В тесте на 481 888 компаниях новые напоминания снизили риск опоздания на 2,4%. Поэтому считаем размер группы заранее и начинаем с крупных отличий: сигнал, предложение, отправитель', ['F-048', 'F-047', 'F-024']],
  ];
  $('#con').innerHTML = CON.map(([h, p, f]) => `<article><h3>${h}</h3><p>${p}</p>${refs(f)}</article>`).join('');

  const hlink = (id) => `<button type="button" class="kn-link" data-h="${id}">${esc(HY.get(id).title)}</button>`;
  $('#plan-l').innerHTML = K.methods.first_wave.items.map((x) => `<li><div class="wk"><span>Недели</span>${x.weeks}</div><div><h3>${esc(x.what)}</h3><p>${esc(x.text)}</p></div><div class="hs">${x.hyp.map(hlink).join('')}</div></li>`).join('');

  $('#seg-l').innerHTML = K.methods.segments.map((s) => `<article class="panel kn-seg"><h3>${esc(s.name)}</h3><p>${esc(s.size)}</p><dl>${[['Кто решает', s.decides], ['Что важно', s.cares], ['Как писать', s.write], ['Чего избегать', s.avoid]].map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>${refs(s.facts)}</article>`).join('');

  const cnt = (id) => K.hypotheses.filter((h) => h.stage === id).length;
  $('#map-l').innerHTML = K.stages.map((s) => `<article><div><h3>${esc(s.name)}</h3><p>${esc(s.goal)}</p></div><div><p><b>Сигнал</b>${esc(s.trigger)}</p><p><b>Письма</b>${esc(s.letters)}</p></div><div><p><b>Ритм</b>${esc(s.rhythm)}</p><p><b>У кого подсмотрели</b>${esc(s.who)}</p></div><div><button type="button" class="btn sm" data-stage="${s.id}">${plural(cnt(s.id), 'гипотеза', 'гипотезы', 'гипотез')}</button></div></article>`).join('');

  // сегментированный фильтр: список [значение, название, число]
  const seg = (el, items, cur, on) => {
    const draw = (v) => { el.innerHTML = items.map(([k, n, c]) => `<button type="button" data-v="${esc(k)}" aria-pressed="${k === v}">${esc(n)}<i>${c}</i></button>`).join(''); };
    draw(cur);
    const set = (v) => { $$('button', el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))); on(v); };
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(b.dataset.v); });
    return set;
  };

  // игроки
  const SEEN = { seen: ['Видели', 'ok'], described: ['Описано', ''], offer: ['Предложение', 'y'] };
  const drawWho = (g) => {
    $('#who-l').innerHTML = K.players.filter((p) => g === 'all' || p.group === g).map((p) => `<article class="panel"><h3>${esc(p.name)} <span class="pill ${SEEN[p.seen][1]}">${SEEN[p.seen][0]}</span></h3><p>${esc(p.sends)}</p><p>${esc(p.how)}</p><p class="take">${esc(p.take)}</p><div class="ft">${p.hypotheses.map((h) => `<button type="button" class="kn-hb" data-h="${h}" title="${esc(HY.get(h).title)}">${h}</button>`).join('')}${p.sources.map((s) => ext(s.url, s.title)).join('')}</div></article>`).join('');
  };
  const groups = [...new Set(K.players.map((p) => p.group))];
  seg($('#who-f'), [['all', 'Все', K.players.length], ...groups.map((g) => [g, g, K.players.filter((p) => p.group === g).length])], 'all', drawWho);
  drawWho('all');

  // гипотезы
  const st = { stage: 'all', sort: 'score', q: '' };
  let shown = [];
  const order = K.stages.map((s) => s.id);
  const drawHyp = () => {
    const q = st.q.trim().toLowerCase().replace(/ё/g, 'е');
    shown = K.hypotheses.filter((h) => (st.stage === 'all' || h.stage === st.stage) && (!q || JSON.stringify([h.id, h.title, h.segment, h.product, h.change, h.because, h.subjects]).toLowerCase().replace(/ё/g, 'е').includes(q)));
    shown.sort((a, b) => st.sort === 'score' ? score(b) - score(a) : order.indexOf(a.stage) - order.indexOf(b.stage) || a.id.localeCompare(b.id));
    $('#hyp-n').textContent = shown.length ? `Показано: ${shown.length}` : 'Ничего не нашли. Измените слово или этап';
    $('#hyp-l').innerHTML = shown.map((h) => `<button type="button" class="kn-hyp" data-h="${h.id}"><span class="n">${h.id}</span><span class="m"><strong>${esc(h.title)}</strong><small>${esc(h.product)} · ${esc(h.segment)}</small></span><span class="s"><b>${esc(h.change)}</b><small>${esc(ME.get(h.metric).name)}</small></span><span class="sc" title="Оценка: влияние × уверенность × простота">${score(h)}</span></button>`).join('');
  };
  const setStage = seg($('#hyp-f'), [['all', 'Все', K.hypotheses.length], ...K.stages.map((s) => [s.id, s.name, cnt(s.id)])], 'all', (v) => { st.stage = v; drawHyp(); });
  $('#hyp-s').addEventListener('change', (e) => { st.sort = e.target.value; drawHyp(); });
  $('#hyp-q').addEventListener('input', (e) => { st.q = e.target.value; drawHyp(); });
  drawHyp();

  // окно гипотезы
  const dlg = $('#dlg');
  let cur = null;
  const show = (id) => {
    const h = HY.get(id);
    if (!h) return;
    cur = id;
    const i = shown.findIndex((x) => x.id === id);
    const L = M.LAYOUTS.find((x) => x.id === h.layout);
    const ab = h.subjects.map((s, n) => `<div><p class="v">Вариант ${s.v}${n === 0 ? ', контроль' : ''}</p><p class="t">${esc(s.subject)}</p><p class="p">${esc(s.preheader)}</p><p class="c">${esc(n === 0 ? h.control : h.change)}</p></div>`).join('');
    dlg.innerHTML = `<div class="vw-top"><div class="vw-ti"><div class="vw-k"><span>${h.id}</span><span class="pill">${esc(ST.get(h.stage).name)}</span><span class="pill">${h.test === 'holdout' ? 'С контрольной группой' : 'A/B-тест'}</span></div><h2 id="d-t">${esc(h.title)}</h2></div>
      <div class="vw-nav"><button class="btn" type="button" data-go="-1" aria-label="Предыдущая гипотеза"${i > 0 ? '' : ' disabled'}>←</button><button class="btn" type="button" data-go="1" aria-label="Следующая гипотеза"${i >= 0 && i < shown.length - 1 ? '' : ' disabled'}>→</button><button class="btn" type="button" data-copy>Скопировать JSON</button><button class="btn" type="button" data-close>Закрыть</button></div></div>
      <div class="kn-in"><div>
        <h3>Почему это может сработать</h3><p>${esc(h.because)}</p>
        <h3>Что сравниваем</h3><div class="kn-ab">${ab}</div>
        <h3>Чего ждем</h3><p>${esc(h.expect)}</p>
        <h3>Как измеряем</h3><p><b>${esc(ME.get(h.metric).name)}</b>: ${esc(ME.get(h.metric).formula)}. Следим, чтобы не стало хуже: ${h.guard.map((g) => esc(ME.get(g).name.toLowerCase())).join(', ')}</p>
        <h3>Какие данные нужны</h3><ul>${h.data.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
        <h3>Осторожно</h3><p>${esc(h.risk)}</p>
        <h3>Основание</h3><ul class="kn-ev">${h.evidence.map((f) => { const x = FA.get(f); return `<li>${refs([f])} ${esc(x.claim)}. ${ext(x.url, x.source)}</li>`; }).join('')}</ul>
      </div><aside class="kn-side"><figure inert aria-hidden="true"><div><div class="ml">${L.html()}</div></div></figure>
        <p class="kn-cap">За основу: <a href="layouts.html#l-${L.id}">${esc(L.name)}</a>. Текст в макете условный</p>
        <p class="kn-cap">Блоки: ${h.blocks.map((c) => `<a href="catalog.html#k-${c}">${esc((M.find(c) || {}).nm || c)}</a>`).join(', ')}</p>
        <div class="kn-score">${[['Влияние', h.score.impact], ['Уверенность', h.score.confidence], ['Простота', h.score.ease]].map(([a, n]) => `<div><b>${n}</b><span>${a}</span></div>`).join('')}</div>
      </aside></div>`;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    history.replaceState(null, '', '#h-' + id);
  };
  const go = (d) => { const i = shown.findIndex((x) => x.id === cur), n = shown[i + d]; if (i >= 0 && n) show(n.id); };
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) return dlg.close();
    const a = e.target.closest('a[href^="#F-"]');
    if (a) { e.preventDefault(); dlg.close(); toFact(a.hash.slice(1)); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close')) dlg.close();
    else if (b.dataset.go) go(Number(b.dataset.go));
    else if (b.hasAttribute('data-copy')) {
      navigator.clipboard.writeText(JSON.stringify(HY.get(cur), null, 2)).then(() => { b.textContent = 'Скопировано'; }, () => { b.textContent = 'Не удалось скопировать'; });
      setTimeout(() => { b.textContent = 'Скопировать JSON'; }, 2000);
    }
  });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  dlg.addEventListener('close', () => { if (location.hash.startsWith('#h-')) history.replaceState(null, '', location.pathname + location.search); });

  // как проверять
  const nf = (n) => n.toLocaleString('ru-RU');
  const calc = () => {
    const num = (s) => parseFloat($(s).value.replace(',', '.'));
    const p = num('#c-b') / 100, l = num('#c-l') / 100, q = p * (1 + l), o = $('#c-o');
    if (!(p > 0 && p < 1 && l > 0 && q < 1)) { o.textContent = 'Введите два числа больше нуля. После роста должно получиться меньше 100%'; return; }
    const z = 1.96 + 0.8416;
    const n = Math.ceil(z * z * (p * (1 - p) + q * (1 - q)) / ((q - p) * (q - p)));
    o.innerHTML = `<b>${nf(n)}</b>компаний нужно в каждую группу, вместе ${nf(n * 2)}. Так тест заметит рост с ${nf(+(p * 100).toFixed(2))}% до ${nf(+(q * 100).toFixed(2))}% в 8 случаях из 10, а ложная победа выпадет не чаще 5 раз из 100`;
  };
  $('#calc').addEventListener('input', calc);
  $('#calc').addEventListener('submit', (e) => e.preventDefault());
  calc();
  $('#rules').innerHTML = K.methods.rules.map((r) => `<div><h4>${esc(r.title)}</h4><p>${esc(r.text)}</p></div>`).join('');
  $('#met').innerHTML = K.methods.metrics.map((m) => `<tr><td><b>${esc(m.name)}</b><span>${esc(m.formula)}</span></td><td>${esc(m.role)}</td></tr>`).join('');
  $('#stop').innerHTML = K.methods.stop.map((s) => `<tr><td>${esc(s.rule)}</td><td>${esc(s.action)} ${FA.has(s.source) ? refs([s.source]) : ''}</td></tr>`).join('');
  $('#disp-l').innerHTML = K.methods.disputed.map((d) => `<tr><td>${esc(d.q)}</td><td>${esc(d.yes)}</td><td>${esc(d.no)}</td><td>${esc(d.ours)} ${refs(d.facts)}</td></tr>`).join('');

  // факты
  const TN = { benchmark: 'Бенчмарки', segment: 'Сегменты и триггеры', onboarding: 'Онбординг', lifecycle: 'Жизненный цикл', subject: 'Темы и подача', format: 'Формат', content: 'Контент', frequency: 'Частота', timing: 'Время', buyer: 'Покупатели', product: 'Боли клиентов', measure: 'Измерения', rules: 'Правила' };
  $('#fact-l').innerHTML = K.facts.map((f) => `<article class="kn-fact" id="${f.id}" data-t="${f.topic}"><div class="n">${f.id}<b title="${esc(K.methods.evidence[f.strength])}">${f.strength}</b></div><div><h3>${esc(f.claim)}</h3><p class="src">${ext(f.url, f.source)}${f.date === 'без даты' ? ', дата не указана' : ', ' + esc(f.date.split('-').reverse().join('.'))}${f.read === 'retold' ? ', пересказ' : ''}</p></div><p>${esc(f.limits)}</p></article>`).join('');
  const topics = [...new Set(K.facts.map((f) => f.topic))];
  const setTopic = seg($('#fact-f'), [['all', 'Все', K.facts.length], ...topics.map((t) => [t, TN[t] || t, K.facts.filter((f) => f.topic === t).length])], 'all', (v) => $$('.kn-fact').forEach((el) => { el.hidden = v !== 'all' && el.dataset.t !== v; }));
  function toFact(id) { setTopic('all'); location.hash = id; }

  document.addEventListener('click', (e) => {
    const h = e.target.closest('main [data-h]');
    if (h) { if (!shown.some((x) => x.id === h.dataset.h)) { $('#hyp-q').value = st.q = ''; setStage('all'); } show(h.dataset.h); return; }
    const s = e.target.closest('[data-stage]');
    if (s) { $('#hyp-q').value = st.q = ''; setStage(s.dataset.stage); $('#hyp').scrollIntoView(); return; }
    const f = e.target.closest('main a[href^="#F-"]');
    if (f) { e.preventDefault(); toFact(f.hash.slice(1)); }
  });

  const tab = $('.etabs [aria-current]');
  tab.parentNode.scrollLeft = tab.offsetLeft - 60;

  const hash = decodeURIComponent(location.hash);
  if (hash.startsWith('#h-')) show(hash.slice(3));
  else if (/^#F-/.test(hash)) { const el = $(hash); if (el) el.scrollIntoView(); }
})();
