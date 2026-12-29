/* Раздел «Сайты» · страница проверки: замечания из check.js, один файл из pack.js, просмотр на двух ширинах. Все происходит в браузере */
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i), base = new URL('t/', location.href); let packed = null, name = 'stranitsa', w = 1440, issues = [];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const b64 = async (r) => { const u = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  // страница может лежать где угодно: все, что ведет в kit/, берем из этой системы
  const load = async (u, text) => { const k = u.match(/(?:^|\/)kit\/(.+)$/); if (!k) throw new Error(u); const r = await fetch(new URL('../kit/' + k[1], base)); if (!r.ok) throw new Error(u); return text ? { text: await r.text() } : { b64: await b64(r) }; };
  const word = (n, a, b, c) => { const d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c); };
  function fit() { const p = $('pv'), i = p.firstChild; if (!i) return; const W = p.parentNode.clientWidth, k = Math.min(1, W / w), H = w === 390 ? 780 : 1000; p.style.width = Math.round(w * k) + 'px'; p.style.height = Math.round(H * k) + 'px'; i.style.cssText = `width:${w}px;height:${H}px;transform:scale(${k})`; }
  function view() { $('pv').innerHTML = ''; const f = document.createElement('iframe'); f.title = 'Просмотр страницы'; f.setAttribute('sandbox', 'allow-scripts'); f.srcdoc = packed.html; $('pv').appendChild(f); fit(); }
  async function run(html, n) {
    name = n.replace(/\.html?$/i, '').replace(/-gotovo$/, ''); issues = window.CVMCheck.check(html);
    const e = issues.filter((x) => x.level === 'error').length, s = issues.length - e;
    $('sum').textContent = e ? `Нужно исправить: ${word(e, 'ошибка', 'ошибки', 'ошибок')}` : s ? `Ошибок нет, ${word(s, 'совет', 'совета', 'советов')}` : 'Страница готова';
    $('iss').innerHTML = issues.map((x) => `<li class="${x.level}">${esc(x.msg)}${x.at ? `<span>${esc(x.at)}</span>` : ''}</li>`).join('') || '<li class="fine">Логотип, шрифт, цвета и тексты по правилам</li>';
    $('ask').hidden = !issues.length; $('res').hidden = false; packed = await window.CVMPack.pack(html, load);
    $('lost').textContent = !packed.lost.length ? '' : location.protocol === 'file:' ? 'Сайт открыт с компьютера, и браузер не дает прочитать шрифты и картинки. Откройте эту страницу онлайн или соберите командой node tools/page.js pack' : 'Эти файлы не нашлись, добавьте их в страницу сами: ' + packed.lost.join(', ');
    view(); $('res').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const take = (f) => { if (f) f.text().then((t) => run(t, f.name)); };
  $('file').addEventListener('change', (e) => { take(e.target.files[0]); e.target.value = ''; });
  ['dragenter', 'dragover'].forEach((n) => $('drop').addEventListener(n, (e) => { e.preventDefault(); $('drop').classList.add('on'); }));
  ['dragleave', 'drop'].forEach((n) => $('drop').addEventListener(n, (e) => { e.preventDefault(); $('drop').classList.remove('on'); }));
  $('drop').addEventListener('drop', (e) => take(e.dataTransfer.files[0]));
  $('demo').addEventListener('click', async () => { try { const h = await (await fetch(new URL('itogi-cifra.html', base))).text(); run(h.replace('Рост дали три изменения', 'Билайн вырос — рост дали три изменения.').replace('Вместо девяти полей оставили три', 'В рамках проекта осуществляется сокращение полей').replace('</style>', '.hero h1{font-family:Montserrat;color:#1E88E5}</style>'), 'primer.html'); } catch (e) { $('res').hidden = false; $('sum').textContent = 'Пример открывается только онлайн'; } });
  $('dl').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([packed.html], { type: 'text/html' })); a.download = name + '-gotovo.html'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
  $('ask').addEventListener('click', () => { const b = $('ask'); navigator.clipboard.writeText('Исправь замечания на странице, остальное не трогай:\n' + issues.map((x) => '- ' + x.msg + (x.at ? ': ' + x.at : '')).join('\n')).then(() => { b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать замечания для нейросети'; }, 1600); }); });
  $('vw').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; w = +b.dataset.w; $('vw').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); view(); });
  addEventListener('resize', fit);
})();
