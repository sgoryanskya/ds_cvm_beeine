/* Раздел «Презентации»: витрины гайда [data-s="код" data-f="формат" data-t="тема"] и каталог макетов (#lay):
   поиск, темы, форматы, окно просмотра, подборка и скачивание в PowerPoint */
(function () {
  'use strict';
  const D = window.CVMDeck, X = window.CVMSlide, L = D.LAYOUTS, F = X.FORMATS;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const draw = (el, S) => { el.style.aspectRatio = S.W + '/' + S.H; el.innerHTML = X.html(S); el.firstChild.style.transform = `scale(${el.clientWidth / S.W})`; };
  const refit = () => $$('.sh').forEach((el) => { const s = el.firstElementChild; if (s && s.classList.contains('sl')) s.style.transform = `scale(${el.clientWidth / s.offsetWidth})`; });
  let rt = 0; window.addEventListener('resize', () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(refit); });
  $$('[data-n]').forEach((e) => { e.textContent = L.length; });

  // ---------- витрины гайда ----------
  // примеры «не так» живут только в гайде, в каталог не попадают
  const A = X.ACC, DEMO = {
    'bad-many': ['light', (S) => { const b = S.head('Показатели'); S.cols(b, 3).forEach((c, i) => { const m = [['заявки', '1 040'], ['конверсия', '4,2%'], ['звонки', '410']][i], q = S.orbIn({ ...c, h: c.h * .62 }, 'y'); S.flow(q, [{ t: m[1], s: 66, w: 700, max: 1 }, { t: m[0], s: 20, gap: 4 }], { v: 'm', a: 'c' }); }); S.cols({ ...b, y: b.y + b.h * .7, h: b.h * .3 }, 2).forEach((c, i) => D.U.info(S, c, { t: ['Письма', 'Рассылки СМС'][i], d: 'Подробности на следующем слайде' }, { tone: 'y' })); }],
    'bad-glass': ['cool', (S) => { [['y', 250, 260, 380], ['pink', 560, 480, 340], ['violet', 850, 230, 360], ['teal', 1090, 520, 330], ['blue', 180, 610, 240]].forEach((o) => S.orb(o[1], o[2], o[3], o[0])); const b = S.head('почему отклик растет, что мы сделали и что будет дальше'); S.cols(b, 3).forEach((c) => S.flow(c, [{ t: 'точный сегмент и короткое письмо', s: 24, w: 700 }, { t: 'пишем тем, кому услуга правда нужна, одна мысль и одна кнопка, второе касание через три дня', s: 17, gap: 10 }], { v: 'm' })); }],
    'bad-sign': ['cool', (S) => { const b = S.head('отписки упали на 24%', { foot: 'период: 00.00–00.00 · источник: отчет CVM' }); S.cols(b, 2).forEach((c, i) => D.U.metric(S, c, [{ l: 'отписки', n: '38', d: '−24%', g: 0 }, { l: 'жалобы', n: '7', d: '+4', g: 1 }][i], { s: 130 })); }],
    'bad-series': ['warm', (S) => { const b = S.head('звонки ИИ и СМС по неделям', { foot: 'заявки, шт. · период: 00.00–00.00 · источник: отчет CVM' }), q = S.panel(b), s = [{ name: 'звонки ИИ', vals: [120, 150, 180, 240], c: S.T.goodF }, { name: 'СМС', vals: [200, 190, 170, 165], c: S.T.badF }]; S.legend(q.x, q.y, s); S.chart({ ...q, y: q.y + 40, h: q.h - 40 }, { type: 'col', cats: ['нед 1', 'нед 2', 'нед 3', 'нед 4'], series: s }); }],
  };
  const pickL = (id) => (DEMO[id] ? { theme: DEMO[id][0], fn: DEMO[id][1], o: {}, v: 0 } : D.get(id));
  X.ready.then(() => $$('[data-s]').forEach((el) => draw(el, D.build(pickL(el.dataset.s), el.dataset.f, el.dataset.t, el.dataset.logo === '1' ? true : undefined))));
  $$('[data-set]').forEach((b) => b.addEventListener('click', () => { try { const s = JSON.parse(localStorage.getItem('cvm-deck') || '{}'); s.set = SETS[b.dataset.set].slice(); localStorage.setItem('cvm-deck', JSON.stringify(s)); } catch (e) { /* хранилище недоступно */ } location.href = 'layouts.html#set'; }));
  const SETS = { easy: ['Ш02', 'Ш08', 'Ш37', 'Ш42', 'Ш45', 'Ш17', 'Ш50', 'Ш51', 'Ш09'], plan: ['А01', 'В01', 'Д02', 'Е03', 'Р11', 'П16', 'Н01', 'Р07'], camp: ['А16', 'П04', 'П01', 'П14', 'П07', 'Ж11', 'П24', 'П26', 'Р18'], test: ['А04', 'П01', 'П19', 'П08', 'П16', 'Е23', 'Р08', 'Р17'] };

  const lay = $('#lay'); if (!lay) return;
  // ---------- состояние ----------
  const st = { c: 'all', t: 'own', f: '169', n: 'beeline', logo: false, q: '', set: [] };
  try { const s = JSON.parse(localStorage.getItem('cvm-deck') || '{}'); ['t', 'f', 'n'].forEach((k) => { if (s[k]) st[k] = s[k]; }); if (!F[st.f]) st.f = '169'; if (st.t !== 'own' && !X.THEMES[st.t]) st.t = 'own'; if (!X.FONTS[st.n]) st.n = 'beeline'; st.logo = !!s.logo; st.set = (s.set || []).filter((id) => D.get(id)); } catch (e) { /* хранилище недоступно */ }
  const save = () => { try { localStorage.setItem('cvm-deck', JSON.stringify({ t: st.t, f: st.f, n: st.n, logo: st.logo, set: st.set })); } catch (e) { /* без сохранения */ } };
  const theme = () => (st.t === 'own' ? undefined : st.t), slide = (x) => D.build(x, st.f, theme(), st.logo || undefined);
  const word = (n, a, b, c) => { const x = n % 10, y = n % 100; return n + ' ' + (x === 1 && y !== 11 ? a : x > 1 && x < 5 && (y < 12 || y > 14) ? b : c); };
  const sl = (n) => word(n, 'слайд', 'слайда', 'слайдов');

  // ---------- панель и плитки ----------
  const seg = (k, list) => list.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`).join('');
  const themes = seg('t', [['own', 'Как в макете'], ...Object.values(X.THEMES).map((t) => [t.id, t.name])]), forms = seg('f', Object.entries(F).sort((a, b) => b[1].w / b[1].h - a[1].w / a[1].h).map(([k, f]) => [k, f.name]));
  $$('.seg-t').forEach((e) => { e.innerHTML = themes; }); $$('.seg-f').forEach((e) => { e.innerHTML = forms; });
  $('#cats').innerHTML = `<button type="button" data-k="c" data-v="all">Все <i>${L.length}</i></button>` + D.CATS.map(([c, n]) => `<button type="button" data-k="c" data-v="${c}">${n} <i>${L.filter((x) => x.c === c).length}</i></button>`).join('');
  lay.innerHTML = L.map((x) => `<article class="tile" id="s-${x.id}"><div class="tile-st"><div class="sh" inert aria-hidden="true"></div></div><div class="tile-m"><code>${x.id}</code><button type="button" class="tile-b" data-id="${x.id}">${x.name}</button><span class="sp"></span><button type="button" class="pick" data-pick="${x.id}"></button><p class="tile-n">${x.when}</p></div></article>`).join('');
  L.forEach((x) => { x.el = document.getElementById('s-' + x.id); x.hay = (x.id + ' ' + x.name + ' ' + x.when + ' ' + x.cat).toLowerCase(); });
  $$('.seg-n').forEach((e) => { e.innerHTML = seg('n', [['beeline', 'Beeline Sans'], ['arial', 'Arial']]); }); X.setFont(st.n);
  const byEl = new Map(L.map((x) => [$('.sh', x.el), x])), live = new Set();
  const paint = (el) => draw(el, slide(byEl.get(el)));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { live.add(e.target); paint(e.target); } else if (live.delete(e.target)) e.target.innerHTML = ''; }), { rootMargin: '700px 0px' });
  let vis = L;
  const filter = () => { const q = st.q.trim().toLowerCase().replace(/ё/g, 'е'); vis = L.filter((x) => (st.c === 'all' || x.c === st.c) && (!q || q.split(/\s+/).every((w) => x.hay.includes(w)))); const s = new Set(vis); L.forEach((x) => { x.el.hidden = !s.has(x); }); $('#empty').hidden = vis.length > 0; $('#dl-all').textContent = `Скачать ${sl(vis.length)} в PPTX`; $('#dl-all').disabled = !vis.length; };
  const sync = () => {
    $$('[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === 'logo' ? st.logo : st[b.dataset.k] === b.dataset.v)));
    lay.style.setProperty('--min', { 169: 340, 43: 300, 11: 260, 916: 210 }[st.f] + 'px');
    byEl.forEach((x, el) => { el.style.aspectRatio = F[st.f].w + '/' + F[st.f].h; });
    $$('[data-pick]').forEach((b) => { const i = st.set.indexOf(b.dataset.pick), on = i >= 0; b.textContent = on ? '✓ ' + (i + 1) : '+'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', (on ? 'Убрать из подборки ' : 'Добавить в подборку ') + b.dataset.pick); });
    $('#set').hidden = !st.set.length; $('#set-n').textContent = 'В подборке ' + sl(st.set.length); document.body.classList.toggle('has-set', st.set.length > 0);
  };
  const change = (k, v) => { if (k === 'logo') st.logo = !st.logo; else st[k] = v; if (k === 'n') X.setFont(v); if (k === 'c') filter(); else live.forEach(paint); save(); sync(); if (k !== 'c') requestAnimationFrame(() => live.forEach(paint)); if (dlg.open) show(); };
  const pick = (id) => { const i = st.set.indexOf(id); if (i >= 0) st.set.splice(i, 1); else st.set.push(id); save(); sync(); };

  // ---------- скачивание ----------
  let busy = false;
  // fixed: шрифт файла, даже если на странице выбран другой
  const get = async (list, name, btn, fixed) => {
    if (busy || !list.length) return; busy = true; const t = btn.textContent; btn.disabled = true;
    const say = (s) => { btn.textContent = s; $('#say').textContent = s; };
    try { say('Собираю файл'); if (fixed) X.setFont(fixed); await window.CVMExport.pptx(list.map((x) => ({ L: x, theme: theme(), logo: st.logo || undefined })), st.f, `${name}_${F[st.f].name.replace(':', 'x')}_${X.font() === 'arial' ? 'Arial' : 'BeelineSans'}`, (n, all) => { if (all > 1) btn.textContent = `Собираю ${n} из ${all}`; }); say('Готово, файл скачан'); } catch (e) { say('Не получилось: ' + e.message); }
    if (fixed) { X.setFont(st.n); live.forEach(paint); }
    setTimeout(() => { btn.textContent = t; btn.disabled = false; busy = false; filter(); sync(); }, 2200);
  };
  $('#dl-all').addEventListener('click', (e) => get(vis, st.c === 'all' && !st.q ? 'CVM_all' : 'CVM_slides', e.currentTarget));
  $('#dl-easy').addEventListener('click', (e) => get(L.filter((x) => x.c === 'Ш'), 'CVM_prostye_shablony', e.currentTarget, 'arial'));
  $('#dl-set').addEventListener('click', (e) => get(st.set.map(D.get), 'CVM_presentation', e.currentTarget));
  $('#set-x').addEventListener('click', () => { st.set = []; save(); sync(); });

  // ---------- окно просмотра ----------
  const dlg = $('#vw'); let cur = 0;
  const show = () => { const x = vis[cur]; if (!x) return; $('#vw-k').innerHTML = `<code>${x.id}</code><span>${x.cat}</span>`; $('#vw-t').textContent = x.name; const S = slide(x), el = $('#vw-s'); el.style.width = `min(100%,${S.W}px,calc((100dvh - 290px)*${S.W / S.H}))`; draw(el, S); $('#vw-meta').innerHTML = `<div><h3>Когда брать</h3><p>${x.when}</p></div><div><h3>Тема и формат</h3><p>${S.T.name}, ${F[st.f].name}: ${F[st.f].use}</p></div>`; $('#vw-p').dataset.pick = x.id; $('[data-nav="-1"]', dlg).disabled = cur === 0; $('[data-nav="1"]', dlg).disabled = cur === vis.length - 1; history.replaceState(null, '', '#' + x.id); sync(); };
  const go = (d) => { const n = cur + d; if (n >= 0 && n < vis.length) { cur = n; show(); } };
  const open = (id) => { cur = vis.findIndex((x) => x.id === id); if (cur < 0) return; dlg.showModal(); show(); };
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  dlg.addEventListener('close', () => history.replaceState(null, '', location.pathname + location.search));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) change(b.dataset.k, b.dataset.v); else if (b.dataset.pick) pick(b.dataset.pick); else if (b.dataset.id) open(b.dataset.id);
    else if (b.dataset.nav) go(Number(b.dataset.nav)); else if (b.hasAttribute('data-close')) dlg.close(); else if (b.id === 'vw-d') get([vis[cur]], 'CVM_slide_' + (L.indexOf(vis[cur]) + 1), b);
  });
  $('#q').addEventListener('input', (e) => { st.q = e.target.value; filter(); });

  X.ready.then(() => {
    filter(); sync(); byEl.forEach((x, el) => io.observe(el));
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'set') $('#set').scrollIntoView({ block: 'end' }); else if (D.get(h)) open(h);
  });
})();
