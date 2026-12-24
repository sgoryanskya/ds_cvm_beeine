#!/usr/bin/env node
/* Сборка письма из JSON: архив для рассылки, превью и отчет проверок. Инструмент агента-верстальщика

Использование:
  node tools/email-build.js letter.json --out out/ [--json] [--validate] [--no-preview]

letter.json в формате «JSON» конструктора (email/builder.html), схема в email/letter.schema.json:
  { name, subject, preheader, theme: "l"|"dk", parts: [[код, {параметры}]], foot, camp: { n, v, url, utm, source }, meta }
Один файл это один вариант письма (camp.v = A, B, C…). Можно положить несколько вариантов в один файл:
  { ...общая часть, variants: [ { v: "A", subject, preheader }, { v: "B", subject, parts } ] }
поля варианта заменяют общие, camp сливается по ключам. Тогда каждый вариант собирается в свою папку out/<v>/

В папке варианта:
  cbm_n<кампания>-<вариант>-B2B-<название>.zip   архив для рассылки: index.html + images/
  index.html, images/                            то же без архива, для просмотра
  preview-720-light.png, preview-720-dark.png, preview-360-light.png, preview-360-dark.png
  report.json                                    { ok, errors, warnings, info, files, size_kb, images_kb, links }
  passport.json                                  паспорт варианта для тех, кто запускает рассылку
Код выхода 0, если ошибок нет (предупреждения допустимы), 1 при ошибках, 2 при сбое команды
--validate только проверяет письмо, без сборки и без файлов. --json печатает отчет в stdout */
'use strict';
const fs = require('fs');
const path = require('path');
const { open } = require('./email-lib');

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const input = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');

const expand = (src) => {
  if (!Array.isArray(src.variants) || !src.variants.length) return [src];
  const base = Object.assign({}, src); delete base.variants;
  return src.variants.map((v, i) => {
    const o = Object.assign({}, base, v);
    o.camp = Object.assign({}, base.camp || {}, v.camp || {});
    o.camp.v = v.v || o.camp.v || String.fromCharCode(65 + i);
    delete o.v;
    o.meta = Object.assign({}, base.meta || {}, v.meta || {});
    return o;
  });
};

const split = (checks) => ({
  errors: checks.filter((c) => c.level === 'error').map(({ rule, message, where }) => ({ rule, message, where })),
  warnings: checks.filter((c) => c.level === 'warn').map(({ rule, message, where }) => ({ rule, message, where })),
  info: checks.filter((c) => c.level === 'info').map(({ rule, message, where }) => ({ rule, message, where })),
});

const LAUNCH = [
  'Загрузить архив в платформу рассылок как есть: index.html и папка images/ в корне архива',
  'Задать переменные ${Номер_кампании} и ${Подмеханика}: из них собираются camp и utm_content во всех ссылках',
  'Проверить, что платформа подставила {clickrate:…}, {minorclick:…}, {unsubscribe} и {messageopened}',
  'Тестовая отправка себе: Outlook для Windows, Outlook и Gmail на телефоне, Яндекс Почта, Почта Mail.ru, Apple Mail, в светлой и темной теме',
  'Пройти по каждой ссылке из паспорта: открывается нужная страница, UTM на месте',
  'Сверить тему и прехедер с паспортом: в тесте A/B у вариантов разные архивы, одинаковая база и время отправки',
  'Проверить, что сегмент получателей дал согласие на рассылку и в письме есть отписка (38‑ФЗ, ст. 18)',
];

const passport = (r, letter, files) => {
  const u = letter.camp || {};
  return {
    variant: u.v || '', campaign: u.n || '', name: letter.name, archive: r.name,
    subject: letter.subject, subject_len: letter.subject.length,
    preheader: letter.preheader, preheader_len: letter.preheader.length,
    theme: letter.theme, blocks: letter.parts.map(([c]) => c), foot: letter.foot,
    landing: u.url || '',
    utm: { utm_source: u.source || 'cvm', utm_medium: 'email', utm_campaign: u.utm || '', utm_content: '${Подмеханика}', utm_term: Array.from(new Set(r.links.filter((l) => l.type === 'clickrate').map((l) => l.place))), camp: '${Номер_кампании}' },
    links: r.links,
    images: r.images.map((f) => ({ name: f.name, size_kb: Math.round(f.size / 102.4) / 10 })),
    size_kb: r.size_kb, images_kb: r.images_kb,
    checks: { ok: r.ok, errors: files.errors.length, warnings: files.warnings.length, list: files.errors.concat(files.warnings) },
    meta: letter.meta || {},
    launch_checklist: LAUNCH,
    built_at: new Date().toISOString(),
  };
};

// полная инверсия, как в Gmail и Outlook на телефоне: светлость цветов фона, текста и рамок переворачивается, оттенок остается, картинки не меняются
const INVERT = () => {
  const inv = (c) => {
    const m = c.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/);
    if (!m || m[4] === '0') return null;
    let [r, g, b] = [m[1], m[2], m[3]].map((x) => x / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let h = 0, sat = 0, l = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn;
      sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    l = 1 - l;
    const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat, p2 = 2 * l - q;
    const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; };
    const rgb = sat === 0 ? [l, l, l] : [f(h + 1 / 3), f(h), f(h - 1 / 3)];
    return `rgb(${rgb.map((x) => Math.round(x * 255)).join(',')})`;
  };
  const all = [document.body].concat(Array.from(document.body.querySelectorAll('*')));
  const plan = all.map((el) => { const cs = getComputedStyle(el); return [el, inv(cs.backgroundColor), inv(cs.color), inv(cs.borderTopColor)]; });
  plan.forEach(([el, bg, fg, bd]) => {
    if (bg) el.style.setProperty('background-color', bg, 'important');
    if (fg) el.style.setProperty('color', fg, 'important');
    if (bd) el.style.setProperty('border-color', bd, 'important');
    if (el.hasAttribute('bgcolor')) el.removeAttribute('bgcolor');
  });
  if (!plan[0][1]) document.body.style.setProperty('background-color', '#121212', 'important');
};

async function shots(browser, dir) {
  const out = {};
  const file = 'file://' + path.join(dir, 'index.html');
  for (const w of [720, 360]) {
    for (const scheme of ['light', 'dark']) {
      const p = await browser.newPage({ viewport: { width: w, height: 800 }, colorScheme: scheme });
      await p.goto(file);
      await p.waitForLoadState('load');
      // темная тема: почты на телефоне (Gmail, Outlook, Яндекс) сами инвертируют цвета письма, картинки оставляют как есть.
      // Так же работает режим «Инверсия почты» в конструкторе
      if (scheme === 'dark') await p.evaluate(INVERT);
      const name = `preview-${w}-${scheme}.png`;
      await p.screenshot({ path: path.join(dir, name), fullPage: true });
      out[`${w}-${scheme}`] = path.join(dir, name);
      await p.close();
    }
  }
  return out;
}

async function main() {
  if (!input || flag('--help')) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^[^]*?\/\* ?/, '')); process.exit(input ? 0 : 2); }
  const src = JSON.parse(fs.readFileSync(input, 'utf8'));
  const list = expand(src);
  const outRoot = path.resolve(opt('--out', 'out'));
  const T = await open();
  const reports = [];
  try {
    for (const letter of list) {
      const dir = list.length > 1 ? path.join(outRoot, letter.camp.v) : outRoot;
      if (flag('--validate')) {
        const checks = await T.page.evaluate((l) => window.CVMBuilder.check(l), letter);
        const sp = split(checks);
        reports.push(Object.assign({ ok: !sp.errors.length, variant: letter.camp && letter.camp.v || '' }, sp));
        continue;
      }
      const r = await T.page.evaluate((l) => window.CVMBuilder.run(l), letter);
      const sp = split(r.checks);
      const rep = Object.assign({ ok: r.ok, variant: (letter.camp && letter.camp.v) || '' }, sp);
      if (!r.built) { reports.push(rep); continue; }
      fs.mkdirSync(path.join(dir, 'images'), { recursive: true });
      for (const f of fs.readdirSync(path.join(dir, 'images'))) fs.unlinkSync(path.join(dir, 'images', f));
      fs.writeFileSync(path.join(dir, 'index.html'), r.html);
      r.images.forEach((f) => fs.writeFileSync(path.join(dir, 'images', f.name), Buffer.from(f.b64, 'base64')));
      const zip = path.join(dir, r.name);
      fs.writeFileSync(zip, Buffer.from(r.zip, 'base64'));
      const previews = flag('--no-preview') ? {} : await shots(T.browser, dir);
      const pass = passport(r, Object.assign({}, r.letter, { meta: letter.meta }), sp);
      fs.writeFileSync(path.join(dir, 'passport.json'), JSON.stringify(pass, null, 2));
      Object.assign(rep, {
        files: { dir, zip, html: path.join(dir, 'index.html'), images: path.join(dir, 'images'), previews, passport: path.join(dir, 'passport.json'), report: path.join(dir, 'report.json') },
        archive: r.name, size_kb: r.size_kb, images_kb: r.images_kb, links: r.links,
      });
      fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(rep, null, 2));
      reports.push(rep);
    }
    if (T.errors.length) reports.forEach((r) => r.warnings.push({ rule: 'page.error', message: 'Ошибка на странице конструктора: ' + T.errors.join('; '), where: 'builder' }));
  } finally { await T.close(); }
  const result = reports.length === 1 ? reports[0] : { ok: reports.every((r) => r.ok), variants: reports };
  if (list.length > 1 && !flag('--validate')) { fs.mkdirSync(outRoot, { recursive: true }); fs.writeFileSync(path.join(outRoot, 'report.json'), JSON.stringify(result, null, 2)); }
  if (flag('--json')) console.log(JSON.stringify(result, null, 2));
  else {
    reports.forEach((r) => {
      console.log(`${r.ok ? 'OK ' : 'ERR'} ${r.variant || '-'} ${r.archive || ''}${r.size_kb ? ` · ${r.size_kb} КБ, картинки ${r.images_kb} КБ` : ''}`);
      r.errors.forEach((c) => console.log(`  ошибка  ${c.rule}: ${c.message} (${c.where})`));
      r.warnings.forEach((c) => console.log(`  внимание ${c.rule}: ${c.message} (${c.where})`));
      if (r.files) console.log(`  ${r.files.dir}`);
    });
  }
  process.exit(result.ok ? 0 : 1);
}

main().catch((e) => { console.error(e.stack || String(e)); process.exit(2); });
