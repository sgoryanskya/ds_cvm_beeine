/* Блоки дизайн-системы в Node: те же файлы, что на сайте, без браузера
   Нужны, чтобы проверять текст письма целиком, вместе с тем, что блок подставил сам */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ASSETS = path.join(__dirname, '..', '..', 'email', 'assets');

let M = null;
function mail() {
  if (M) return M;
  const w = { console };
  w.window = w;
  vm.createContext(w);
  ['../../buzz/assets/illustrations.js', 'blocks.js', 'blocks-ext.js', 'blocks-more.js', 'blocks-used.js', 'blocks-market.js', 'registry.js', 'layouts.js'].forEach((f) => {
    const p = path.join(ASSETS, f);
    vm.runInContext(fs.readFileSync(p, 'utf8'), w, { filename: p });
  });
  return (M = w.CVMMail);
}

const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', laquo: '«', raquo: '»', mdash: '—', ndash: '–', zwnj: '' };
const decode = (t) => t.replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, n) => (n in ENT ? ENT[n] : m));
const INLINE = /^(b|strong|i|em|span|u|s|sup|sub|small|a|br|mark|time)$/;

// видимые тексты блока по порядку: [{ field, text }]
function texts(html) {
  const out = [], stack = [];
  let buf = '', skip = 0;
  const field = () => {
    for (let i = stack.length - 1; i >= 0; i--) {
      const [t, c] = stack[i];
      if (/\bm-btn\b/.test(c)) return 'button';
      if (/^h[1-4]$/.test(t) || /\bm-(h1|h2|h3|ht|st)\b/.test(c)) return 'title';
      if (t === 'li') return 'item';
    }
    return 'body';
  };
  let f = 'body';
  const flush = () => { const t = decode(buf).replace(/\s+/g, ' ').trim(); if (t) out.push({ field: f, text: t }); buf = ''; };
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^>]*)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[4] != null) { if (!skip) { if (!buf.trim()) f = field(); buf += m[4]; } continue; }
    if (!m[2]) continue;
    const tag = m[2].toLowerCase(), close = m[1] === '/', cls = (m[3].match(/class="([^"]*)"/) || ['', ''])[1];
    const isBtn = /\bm-(btn|more|store)\b/.test(cls) || (close && stack.length && /\bm-(btn|more|store)\b/.test(stack[stack.length - 1][1]));
    // span с классом в блоках дизайн-системы обычно стоит отдельной ячейкой: номер шага, значок, текст пункта
    const cell = tag === 'span' && (cls || (close && stack.length && stack[stack.length - 1][1]));
    if (tag === 'br') buf += ' ';
    else if (!INLINE.test(tag) || isBtn || cell) flush();
    if (tag === 'svg') { skip += close ? -1 : 1; continue; }
    if (skip) continue;
    if (close) { for (let i = stack.length - 1; i >= 0; i--) if (stack[i][0] === tag) { stack.length = i; break; } }
    else if (!/^(br|img|hr|input|meta)$/.test(tag) && !/\/\s*$/.test(m[3])) stack.push([tag, cls]);
  }
  flush();
  return out;
}

// блок письма: тексты и те из них, что остались от образца
function block(code, o) {
  const m = mail(), it = m.find(code);
  if (!it) return null;
  const params = o || {};
  const list = texts(typeof params._html === 'string' ? params._html : m.get(code, params));
  const sample = new Set(texts(m.get(code)).map((t) => t.text));
  const given = decode(JSON.stringify(params)).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  list.forEach((t) => { t.sample = sample.has(t.text) && !given.includes(t.text) && /[а-яёa-z]{3}/i.test(t.text); });
  return { it, texts: list };
}

module.exports = { mail, texts, block };
