/* Раздел «Сайты» · сборщик запроса для OpenCode. Текст запроса собирает CVMWeb.prompt в catalog.js */
(function () {
  'use strict';
  const C = window.CVMWeb, $ = (i) => document.getElementById(i), sel = $('t'); let mode = 'folder';
  sel.innerHTML = C.JOBS.map((j) => `<optgroup label="${j.name}">${C.T.filter((t) => t.job === j.id).map((t) => `<option value="${t.id}">${t.name}, ${C.STYLES.find((s) => s.id === t.style).name.toLowerCase()}</option>`).join('')}</optgroup>`).join('');
  const h = C.find(location.hash.slice(1)); if (h) sel.value = h.id;
  const v = (i) => $(i).value.trim();
  function draw() { const t = C.find(sel.value); $('th').src = `img/${t.id}.jpg`; $('tw').textContent = t.when; $('see').href = 'templates.html#p-' + t.id; $('facts').placeholder = t.need.map((n) => n + ':').join('\n'); $('out').textContent = C.prompt(t, { mode, topic: v('topic'), who: v('who'), goal: v('goal'), facts: v('facts') }); }
  $('f').addEventListener('input', draw); $('f').addEventListener('submit', (e) => e.preventDefault());
  $('mode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.v; $('mode').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); });
  $('cp').addEventListener('click', () => { const b = $('cp'), say = (t) => { b.textContent = t; setTimeout(() => { b.textContent = 'Скопировать запрос'; }, 1600); }; navigator.clipboard.writeText($('out').textContent).then(() => say('Скопировано'), () => { getSelection().selectAllChildren($('out')); say('Выделено, нажмите Ctrl+C'); }); });
  draw(); if (h) document.getElementById('make').scrollIntoView();
})();
