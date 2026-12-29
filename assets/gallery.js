/* Раздел «Сайты» · галерея шаблонов: фильтр по задаче и стилю, окно с живой страницей. Данные в catalog.js */
(function () {
  'use strict';
  const C = window.CVMWeb, $ = (s) => document.querySelector(s), st = { j: 'all', s: 'all' };
  const sty = (id) => C.STYLES.find((x) => x.id === id), job = (id) => C.JOBS.find((x) => x.id === id);
  const seg = (k, l, f) => `<button type="button" data-v="all">Все<i>${k === 'j' ? C.T.length : ''}</i></button>` + l.map((x) => `<button type="button" data-v="${x.id}">${x.name}</button>`).join('');
  $('#seg-j').innerHTML = seg('j', C.JOBS); $('#seg-s').innerHTML = seg('s', C.STYLES);
  $('#tp').innerHTML = C.T.map((t) => `<article class="tile" id="p-${t.id}" data-j="${t.job}" data-s="${t.style}"><div class="tile-st"><img src="img/${t.id}.jpg" width="960" height="720" alt="" loading="lazy"></div><div class="tile-m"><button type="button" class="tile-b" data-id="${t.id}">${t.name}</button><span class="sp"></span><span class="st ${t.style}">${sty(t.style).name}</span><p class="tile-n">${t.when}</p><span class="tile-c">${job(t.job).name}</span></div></article>`).join('');
  const vis = () => C.T.filter((t) => (st.j === 'all' || t.job === st.j) && (st.s === 'all' || t.style === st.s));
  const sync = () => { const v = vis(); C.T.forEach((t) => { document.getElementById('p-' + t.id).hidden = v.indexOf(t) < 0; }); document.querySelectorAll('#ctl .seg').forEach((s) => s.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(st[s.dataset.k] === b.dataset.v)))); };
  $('#ctl').addEventListener('click', (e) => { const b = e.target.closest('.seg button'); if (!b) return; st[b.closest('.seg').dataset.k] = b.dataset.v; sync(); });

  const d = document.createElement('dialog'); d.className = 'vw'; d.setAttribute('aria-labelledby', 'vw-h'); document.body.appendChild(d);
  let cur = null, w = 1440;
  const li = (a) => a.map((x) => `<li>${x}</li>`).join('');
  const fit = () => { const s = d.querySelector('.vw-stage'), f = d.querySelector('.fr'), i = f && f.firstChild; if (!f) return; const max = s.clientWidth - 36, k = Math.min(1, max / w), h = w === 390 ? 800 : 900; f.style.width = Math.round(w * k) + 'px'; f.style.height = Math.round(h * k) + 'px'; i.style.cssText = `width:${w}px;height:${h}px;transform:scale(${k})`; };
  function show(t) {
    cur = t; const v = vis(), n = v.indexOf(t);
    d.innerHTML = `<div class="vw-top"><div class="vw-ti"><div class="vw-k"><span class="st ${t.style}">${sty(t.style).name}</span><span>${job(t.job).name}</span><code>${t.id}</code></div><h2 id="vw-h">${t.name}</h2></div>
      <div class="seg" role="group" aria-label="Ширина"><button type="button" data-w="1440" aria-pressed="${w === 1440}">Компьютер</button><button type="button" data-w="390" aria-pressed="${w === 390}">Телефон</button></div>
      <div class="vw-nav"><button type="button" class="btn" data-go="-1" aria-label="Предыдущий"${n <= 0 ? ' disabled' : ''}>←</button><button type="button" class="btn" data-go="1" aria-label="Следующий"${n >= v.length - 1 ? ' disabled' : ''}>→</button><button type="button" class="btn" data-x>Закрыть</button></div></div>
      <div class="vw-stage"><div class="fr"><iframe title="Шаблон «${t.name}»" src="${t.file}"></iframe></div></div>
      <div class="vw-meta"><div><h3>Идея</h3><p>${t.idea}</p><h3 style="margin-top:16px">Когда брать</h3><p>${t.when}</p><h3 style="margin-top:16px">Когда не брать</h3><p>${t.not}</p></div>
      <div><h3>Что подготовить</h3><ul>${li(t.need)}</ul></div>
      <div><h3>Блоки</h3><table>${t.blocks.map((b) => `<tr><td><b>${b.name}</b></td><td>${b.what}<br><span class="muted">${b.limit}</span></td></tr>`).join('')}</table></div>
      <div><h3>Что движется</h3><p>${t.moment}</p><h3 style="margin-top:16px">Что можно менять</h3><p>${t.vary}</p></div></div>
      <div class="vw-acts"><button type="button" class="btn pri" data-cp>Скопировать запрос</button><a class="btn" href="start.html#${t.id}">Заполнить запрос</a><a class="btn" href="${t.file}" target="_blank" rel="noopener">Открыть страницу ↗</a></div>`;
    if (!d.open) d.showModal(); fit(); d.scrollTop = 0; history.replaceState(null, '', '#p-' + t.id);
  }
  d.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (e.target === d || (b && 'x' in b.dataset)) return d.close(); if (!b) return;
    if (b.dataset.w) { w = +b.dataset.w; d.querySelectorAll('[data-w]').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.w === w))); const f = d.querySelector('iframe'); fit(); f.src = f.src; }
    if (b.dataset.go) { const v = vis(), n = v.indexOf(cur) + +b.dataset.go; if (v[n]) show(v[n]); }
    if ('cp' in b.dataset) navigator.clipboard.writeText(C.prompt(cur)).then(() => { b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать запрос'; }, 1600); }, () => { location.href = 'start.html#' + cur.id; });
  });
  d.addEventListener('close', () => { d.innerHTML = ''; history.replaceState(null, '', location.pathname + location.search); });
  addEventListener('resize', fit);
  addEventListener('keydown', (e) => { if (!d.open || !/^Arrow(Left|Right)$/.test(e.key)) return; const v = vis(), n = v.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : -1); if (v[n]) show(v[n]); });
  $('#tp').addEventListener('click', (e) => { const b = e.target.closest('.tile-b'); if (b) show(C.find(b.dataset.id)); });
  sync();
  const h = location.hash.match(/^#(p|s|j)-(.+)$/); if (h) { if (h[1] === 'p') { const t = C.find(h[2]); if (t) show(t); } else { st[h[1]] = h[2]; sync(); } }
})();
