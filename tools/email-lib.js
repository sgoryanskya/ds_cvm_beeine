/* Общая часть команд email-build.js и email-catalog.js: локальный сервер репозитория и страница конструктора в Chromium
   Конструктор работает в браузере (блоки, вычисленные стили, растеризация иконок), поэтому команда открывает email/builder.html
   без окна и вызывает window.CVMBuilder: lint, run, catalog, layouts */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.otf': 'font/otf', '.ttf': 'font/ttf' };

function serve() {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, path.normalize(u).replace(/^([/\\])+/, ''));
    if (!f.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.readFile(f, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

async function open() {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) {
    throw new Error('Нужен Playwright: npm i -D playwright && npx playwright install chromium');
  }
  const srv = await serve();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const url = `http://127.0.0.1:${srv.address().port}/email/builder.html`;
  await page.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* нет хранилища */ } });
  await page.goto(url);
  await page.waitForFunction(() => window.CVMBuilder && window.CVMBuilder.run, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  const close = async () => { await browser.close(); srv.close(); };
  return { browser, page, close, errors };
}

module.exports = { ROOT, open };
