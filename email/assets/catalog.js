/* Страницы «Компоненты» и «Идеи»: типы блоков плитками, источник, тема (светлое, темное, инверсия почты), ширина, поиск и окно просмотра
   Данные в registry.js: CVMMail.CATALOG (блоки из писем) и CVMMail.IDEAS (страница с <body data-set="ideas">), макеты для блока «В макетах» в layouts.js */
(function () {
  'use strict';
  const M = window.CVMMail, V = window.CVMView;
  // ссылка на блок с другой страницы: идея открывается в «Идеях», блок из писем в «Компонентах»
  const IDEAS = document.body.dataset.set === 'ideas';
  const link = decodeURIComponent(location.hash || '');
  const isIdea = (c) => { const it = M.find(c); return it ? it.st === 'new' || it.st === 'mkt' : null; };
  const other = link.indexOf('#k-') === 0 ? isIdea(link.slice(3)) : link === '#g-mkt' ? true : null;
  if (other !== null && other !== IDEAS) { location.replace((other ? 'ideas.html' : 'catalog.html') + link); return; }
  const CAT = IDEAS ? M.IDEAS : M.CATALOG, ST = M.STATUS, LAY = M.LAYOUTS || [];
  const SETS = IDEAS ? ['new', 'mkt'] : ['v2', 'real', 'kit', 'old'];
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // пометка для блоков с желтой заливкой: в темной теме почта инвертирует письмо, и желтый становится бурым
  const WPILL = '<span class="wn" title="Желтая заливка: в темной теме почты станет бурой">Темная тема</span>';
  const WNOTE = '<div class="vw-warn" role="note"><h3>Внимание: желтая заливка</h3><p>Почта без темной версии письма в темной теме инвертирует цвета. Желтая плашка #FFC800 становится бурой #733C00, светлая #FFF4CE почти черной с коричневым оттенком: блок выглядит грязным, а не акцентным. Рамка «Темная тема почты» справа показывает это примерно. Если без выделения нельзя, берите рамку 2 px #FFC800 без заливки или серую плашку</p></div>';

  const KEY = 'cvm-email-catalog';
  const st = { t: 'l', w: '720', q: '', s: '' };
  try { const sv = JSON.parse(localStorage.getItem(KEY) || '{}'); ['t', 'w'].forEach((k) => { if (sv[k]) st[k] = sv[k]; }); } catch (e) { /* хранилище недоступно, работаем по умолчанию */ }
  if (['l', 'd', 'i'].indexOf(st.t) === -1) st.t = 'l';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ t: st.t, w: st.w })); } catch (e) { /* без сохранения */ } };

  const all = [];
  CAT.forEach((g) => g.items.forEach((it) => all.push(it)));
  const used = {};
  LAY.forEach((L) => L.blocks.forEach((c) => { (used[c] = used[c] || []).indexOf(L) === -1 && used[c].push(L); }));

  // счетчики и легенда
  const pl = (t, n, c) => `<span class="pill${c ? ' ' + c : ''}">${t}<b>${n}</b></span>`;
  $('#tally').innerHTML = (IDEAS
    ? pl('Идей', M.COUNT.ideas) + pl('По рынку', M.COUNT.mkt, 'st-mkt') + pl('Придуманы для раздела', M.COUNT.fresh, 'st-new')
    : pl('Компонентов', M.COUNT.all) + pl('Типов', M.COUNT.groups) + pl('Из писем', M.COUNT.real, 'st-real') + pl('Email 2.0', M.COUNT.v2, 'st-v2') + pl('Конструктор', M.COUNT.kit, 'st-kit'))
    + pl('Желтых заливок', all.filter((it) => it.warn).length, 'wn-p') + (IDEAS ? '' : pl('Макетов писем', LAY.length));
  $('#src').innerHTML = `<button type="button" data-v="">Все</button>` + SETS.map((k) => `<button type="button" data-v="${k}">${ST[k][0]}</button>`).join('');
  $('#legend').innerHTML = SETS.map((k) => `<dt><span class="pill st-${k}">${ST[k][0]}</span></dt><dd>${ST[k][1]}</dd>`).join('');

  // разделы и плитки
  $('#cat').innerHTML = CAT.map((g) => `<section class="cg" id="g-${g.id}" aria-labelledby="gh-${g.id}"><div class="cg-h"><h2 id="gh-${g.id}">${g.name}</h2><span></span></div><p class="cg-d">${esc(g.d)}</p><div class="tiles">${g.items.map((it) => `<article class="tile" id="k-${it.code}"><div class="tile-st" inert aria-hidden="true"></div><div class="tile-m"><button type="button" class="tile-b" data-code="${it.code}">${esc(it.nm)}</button><span class="sp"></span>${IDEAS ? `<span class="nw${it.st === 'mkt' ? ' mk' : ''}">${ST[it.st][0]}</span>` : `<span class="pill st-${it.st}">${ST[it.st][0]}</span>`}${it.warn ? WPILL : ''}<code>${it.code}</code></div></article>`).join('')}</div></section>`).join('');
  all.forEach((it) => { it.el = document.getElementById('k-' + it.code); it.text = (it.nm + ' ' + it.code + ' ' + it.note + ' ' + it.g.name).toLowerCase(); });

  // превью в плитке
  const tcls = (it) => (it.fixed ? '' : st.t === 'd' ? ' dk' : st.t === 'i' ? ' inv' : '');
  const thumb = (it) => `<div class="zm${!it.fixed && st.w === '360' ? ' w360' : ''}"><div class="ml${tcls(it)}">${it.html()}</div></div>`;
  const byEl = new Map(all.map((it) => [$('.tile-st', it.el), it]));
  const lz = V.lazy((el) => { el.innerHTML = thumb(byEl.get(el)); });
  byEl.forEach((_, el) => lz.watch(el));

  // поиск
  const apply = () => {
    const q = st.q.trim().toLowerCase();
    let n = 0;
    CAT.forEach((g) => {
      let k = 0;
      g.items.forEach((it) => { const ok = (!q || it.text.indexOf(q) !== -1) && (!st.s || it.st === st.s); it.el.hidden = !ok; if (ok) k++; });
      const sec = document.getElementById('g-' + g.id);
      sec.hidden = k === 0;
      $('.cg-h span', sec).textContent = q || st.s ? k + ' из ' + g.items.length : g.items.length + ' вариантов';
      g.vis = k; n += k;
    });
    $('#cats').innerHTML = CAT.map((g) => `<a href="#g-${g.id}"${g.vis ? '' : ' class="off" aria-disabled="true"'}>${g.name}<i>${g.vis}</i></a>`).join('');
    $('#empty').hidden = n > 0;
    V.fit();
  };

  const sync = () => $$('#ctl .seg').forEach((s) => $$('button', s).forEach((b) => b.setAttribute('aria-pressed', String(st[s.dataset.k] === b.dataset.v))));
  $('#ctl').addEventListener('click', (e) => {
    const b = e.target.closest('.seg button'); if (!b) return;
    const k = b.closest('.seg').dataset.k;
    if (st[k] === b.dataset.v) return;
    st[k] = b.dataset.v; save(); sync();
    if (k === 's') apply(); else lz.redraw();
  });
  let tq = 0;
  $('#q').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { st.q = e.target.value; apply(); }, 120); });

  // окно просмотра
  const srcList = (it) => (it.src.length ? (it.st === 'mkt' ? '<li><a href="market.html">Разбор на вкладке «Рынок»</a></li>' : '') + it.src.map((x) => `<li><a href="${x[1]}" target="_blank" rel="noopener">${esc(x[0])} ↗</a></li>`).join('') : '<li>Идея раздела, в Figma и в письмах ее еще нет</li>');
  const inLay = (it) => (used[it.code] ? `<ul>${used[it.code].map((L) => `<li><a href="layouts.html#l-${L.id}">${esc(L.name)}</a></li>`).join('')}</ul>` : '<p>Пока ни в одном макете</p>');
  const view = (it) => ({
    title: it.nm, fixed: it.fixed, warn: it.warn,
    kicker: `<span class="pill st-${it.st}">${ST[it.st][0]}</span>${it.warn ? WPILL : ''}<span>${esc(it.g.name)}</span><code>${it.code}</code>`,
    html: it.html,
    meta: () => `${it.warn ? WNOTE : ''}<div><h3>Когда брать</h3><p>${esc(it.note)}</p></div><div><h3>Источник</h3><ul>${srcList(it)}</ul></div><div><h3>В макетах</h3>${inLay(it)}</div><div><h3>В коде раздела</h3><p><code>CVMMail.get('${it.code}')</code></p></div>`,
  });
  const openAt = (code) => {
    const vis = all.filter((it) => !it.el.hidden);
    const idx = vis.findIndex((it) => it.code === code);
    if (idx === -1) return;
    const list = vis.map(view);
    V.open(list, idx, {
      t: st.t, w: st.w,
      onShow: (v) => { const it = vis[list.indexOf(v)]; if (it) history.replaceState(null, '', '#k-' + it.code); },
      onClose: () => history.replaceState(null, '', location.pathname + location.search),
    });
  };
  $('#cat').addEventListener('click', (e) => { const b = e.target.closest('.tile-b'); if (b) openAt(b.dataset.code); });

  sync(); apply(); V.fit();
  const h = decodeURIComponent(location.hash || '');
  if (h.indexOf('#k-') === 0) {
    const code = h.slice(3);
    const el = document.getElementById('k-' + code);
    if (el) { el.scrollIntoView({ block: 'center' }); openAt(code); }
  }
})();
