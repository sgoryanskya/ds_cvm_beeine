#!/usr/bin/env node
/* Дизайн-система CVM B2B · раздел «Сайты» · команды для одностраничников. Нужен только Node 18+, ничего устанавливать не надо
   node tools/page.js list                     все шаблоны: задача, стиль, когда брать
   node tools/page.js new <шаблон> <имя>       копия шаблона в web/pages/<имя>.html
   node tools/page.js check <файл>             проверка бренда, текстов и данных
   node tools/page.js pack <файл>              один файл со шрифтами и картинками: web/pages/<имя>-gotovo.html
   node tools/page.js catalog                  обновить web/catalog.json после правок в web/assets/catalog.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), WEB = path.join(ROOT, 'web');
const C = require('../web/assets/catalog.js'), { check } = require('../web/assets/check.js'), { pack, MIME, ext } = require('../web/assets/pack.js');
const [cmd, a, b] = process.argv.slice(2);
const die = (t) => { console.error(t); process.exit(1); };
const read = (f) => { const p = path.resolve(f); if (!fs.existsSync(p)) die('Нет файла ' + f); return [p, fs.readFileSync(p, 'utf8')]; };
const rel = (p) => path.relative(ROOT, p) || p;

function report(html) {
  const l = check(html), e = l.filter((x) => x.level === 'error').length;
  l.forEach((x) => console.log((x.level === 'error' ? 'ошибка  ' : 'совет   ') + x.msg + (x.at ? '\n          ' + x.at : '')));
  console.log(e ? `\nОшибок: ${e}. Исправьте их и проверьте еще раз` : l.length ? `\nОшибок нет, советов: ${l.length}` : 'Все в порядке');
  return e;
}

(async () => {
  if (cmd === 'list') {
    C.JOBS.forEach((j) => { console.log('\n' + j.name); C.T.filter((t) => t.job === j.id).forEach((t) => console.log(`  ${t.id.padEnd(20)}${t.name.padEnd(17)}${C.STYLES.find((s) => s.id === t.style).name.padEnd(16)}${t.when}`)); });
  } else if (cmd === 'new') {
    const t = C.find(a || ''); if (!t) die('Нет такого шаблона. Список: node tools/page.js list');
    if (!/^[a-z0-9-]+$/.test(b || '')) die('Имя страницы латиницей через дефис, например: itogi-q3');
    const out = path.join(WEB, 'pages', b + '.html'); if (fs.existsSync(out)) die('Страница уже есть: ' + rel(out));
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.copyFileSync(path.join(WEB, t.file), out);
    console.log(`Страница создана: ${rel(out)}\nШаблон «${t.name}». Блоки: ${t.blocks.map((x) => x.name + ' (' + x.limit + ')').join(', ')}`);
  } else if (cmd === 'check') {
    process.exit(report(read(a || '')[1]) ? 1 : 0);
  } else if (cmd === 'pack') {
    const [p, html] = read(a || ''), dir = path.dirname(p);
    const load = async (u, text) => { if (/^https?:/.test(u)) { const m = u.split('/web/kit/')[1]; if (!m) throw new Error(u); u = path.join(WEB, 'kit', m); } else u = path.resolve(dir, u); const f = fs.readFileSync(u); return text ? { text: f.toString('utf8') } : { b64: f.toString('base64'), mime: MIME[ext(u)] }; };
    const r = await pack(html, load), out = p.replace(/\.html$/, '-gotovo.html');
    fs.writeFileSync(out, r.html); r.lost.forEach((u) => console.log('не нашла файл: ' + u));
    console.log(`Готово: ${rel(out)}, ${(r.size / 1024).toFixed(0)} КБ. Файл открывается без интернета`);
    process.exit(r.lost.length ? 1 : 0);
  } else if (cmd === 'catalog') {
    const j = { about: 'Шаблоны одностраничников билайн бизнес для внутренних страниц. Правила: web/AGENT.md', base: C.BASE, jobs: C.JOBS, styles: C.STYLES.map(({ mix, ...s }) => s), templates: C.T };
    fs.writeFileSync(path.join(WEB, 'catalog.json'), JSON.stringify(j, null, 1) + '\n'); console.log('web/catalog.json: шаблонов ' + C.T.length);
  } else console.log(fs.readFileSync(__filename, 'utf8').match(/\/\*([\s\S]*?)\*\//)[1].trim());
})();
