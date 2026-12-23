/* Раздел «Презентации»: витрины гайда [data-slide] и страница макетов (#lay) с фильтром, сеткой и окном просмотра */
(function () {
  'use strict';
  const D = window.CVMDeck;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // ---------- витрины гайда ----------
  $$('[data-slide]').forEach((el) => { el.innerHTML = D.frame(D.get(el.dataset.slide)); });
  const bad = $('#bad');
  if (bad) bad.innerHTML = '<div class="sh">' + D.slide('Итоги Недели По Всем Показателям', `<div class="s4">${D.o('104%', 'план по заявкам', 'sm')}</div><div class="s4">${D.o('12', 'кампаний', 'sm')}</div><div class="s4">${D.o('4,2%', 'конверсия', 'sm')}</div><div class="s6"><div class="p" style="background:#141414;color:#fff;padding:20px 34px">звонки отстают от плана</div></div><div class="s6"><div class="p" style="background:#FFC800;padding:20px 34px">нужна помощь с базой</div></div>`) + '</div>';

  const lay = $('#lay');
  if (!lay) { D.fit(); return; }

  // ---------- плитки и фильтр ----------
  const L = D.LAYOUTS;
  const ST = { draft: '<span class="pill guess">Черновик</span>', tpl: '<span class="pill ok">Из шаблона</span>' };
  let cat = 'all', cur = 0, vis = L;
  $('#tally').innerHTML = `<span class="pill">Черновиков<b>${L.filter((x) => x.status === 'draft').length}</b></span><span class="pill">Перенесено из шаблона<b>${L.filter((x) => x.status === 'tpl').length} из 102</b></span>`;
  $('#seg-c').innerHTML = `<button type="button" data-v="all">Все<i>${L.length}</i></button>` + D.CATS.map((c) => `<button type="button" data-v="${c}">${c}<i>${L.filter((x) => x.cat === c).length}</i></button>`).join('');
  lay.innerHTML = L.map((x) => `<article class="tile" id="s-${x.id}"><div class="tile-st" inert aria-hidden="true">${D.frame(x)}</div><div class="tile-m">${ST[x.status]}<span class="sp"></span><code>${x.id}</code><button type="button" class="tile-b" data-id="${x.id}" style="flex-basis:100%">${x.name}</button><p class="tile-n">${x.note}</p></div></article>`).join('');
  const apply = () => {
    vis = L.filter((x) => cat === 'all' || x.cat === cat);
    L.forEach((x) => { document.getElementById('s-' + x.id).hidden = !vis.includes(x); });
    $$('#seg-c button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === cat)));
    D.fit();
  };
  $('#seg-c').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { cat = b.dataset.v; apply(); } });

  // ---------- сетка поверх слайдов ----------
  $$('[data-grid]').forEach((b) => b.addEventListener('click', () => {
    const on = document.body.classList.toggle('gridon');
    $$('[data-grid]').forEach((x) => x.setAttribute('aria-pressed', String(on)));
  }));

  // ---------- окно просмотра ----------
  const dlg = $('#vw');
  const draw = () => {
    const x = vis[cur];
    $('#vw-k').innerHTML = `${ST[x.status]}<span>${x.cat}</span><code>${x.id}</code>`;
    $('#vw-t').textContent = x.name;
    $('#vw-stage').innerHTML = D.frame(x);
    $('#vw-meta').innerHTML = `<div><h3>Когда брать</h3><p>${x.when}</p></div><div><h3>В чем решение</h3><p>${x.note}</p></div>`;
    $('[data-nav="-1"]', dlg).disabled = cur === 0;
    $('[data-nav="1"]', dlg).disabled = cur === vis.length - 1;
    history.replaceState(null, '', '#s-' + x.id);
    D.fit();
  };
  const go = (d) => { const n = cur + d; if (n >= 0 && n < vis.length) { cur = n; draw(); } };
  const open = (id) => { cur = vis.findIndex((x) => x.id === id); if (cur < 0) return; dlg.showModal(); draw(); };
  lay.addEventListener('click', (e) => { const b = e.target.closest('.tile-b'); if (b) open(b.dataset.id); });
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (e.target === dlg || (b && b.hasAttribute('data-close'))) dlg.close();
    else if (b && b.dataset.nav) go(Number(b.dataset.nav));
  });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  dlg.addEventListener('close', () => history.replaceState(null, '', location.pathname + location.search));

  apply();
  if (location.hash.indexOf('#s-') === 0) open(location.hash.slice(3));
})();
