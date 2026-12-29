/* Дизайн-система CVM B2B · раздел «Сайты» · страница одним файлом
   pack(html, load) вставляет внутрь стили, шрифты, скрипт, логотип и картинки. load(адрес) отдает { text } или { b64, mime }.
   Готовый файл открывается без интернета и пересылается по почте */
(function (root) {
  'use strict';
  const MIME = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', woff2: 'font/woff2' };
  const ext = (u) => (u.split(/[?#]/)[0].match(/\.(\w+)$/) || [, ''])[1].toLowerCase();
  const skip = (u) => /^(data:|#|mailto:|tel:|blob:)/i.test(u);
  const join = (base, u) => { if (/^https?:/.test(u)) return u; const p = (base.replace(/[^/]*$/, '') + u).split('/'), o = []; p.forEach((x) => { if (x === '..' && o.length && o[o.length - 1] !== '..') o.pop(); else if (x !== '.') o.push(x); }); return o.join('/'); };

  async function each(s, re, fn) { const m = []; s.replace(re, function () { m.push([].slice.call(arguments)); return ''; }); let out = '', i = 0; for (const a of m) { const at = a[a.length - 2]; out += s.slice(i, at) + await fn(a); i = at + a[0].length; } return out + s.slice(i); }

  async function pack(html, load) {
    const lost = [], cache = {};
    const uri = async (u) => { if (!cache[u]) { try { const f = await load(u); cache[u] = `data:${f.mime || MIME[ext(u)] || 'application/octet-stream'};base64,${f.b64}`; } catch (e) { lost.push(u); cache[u] = u; } } return cache[u]; };
    const css = (t, base) => each(t, /url\(\s*(["']?)([^"')]+)\1\s*\)/g, async (a) => (skip(a[2]) ? a[0] : `url(${await uri(join(base, a[2]))})`));
    // пометки для нейросети в готовом файле не нужны
    let h = html.replace(/<!--(?!\[if)[\s\S]*?-->\s*/g, '');
    h = await each(h, /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi, async (a) => { try { const f = await load(a[1], true); return `<style>${await css(f.text, a[1])}</style>`; } catch (e) { lost.push(a[1]); return a[0]; } });
    h = await each(h, /<script\b[^>]*src="([^"]+)"[^>]*><\/script>/gi, async (a) => { try { return `<script>${(await load(a[1], true)).text.replace(/<\/script/gi, '<\\/script')}</script>`; } catch (e) { lost.push(a[1]); return a[0]; } });
    h = await each(h, /(<img\b[^>]*\bsrc=")([^"]+)(")/gi, async (a) => (skip(a[2]) ? a[0] : a[1] + await uri(a[2]) + a[3]));
    // url() в стилях самой страницы, вставленный kit уже без ссылок
    h = await each(h, /<style>([\s\S]*?)<\/style>/gi, async (a) => (/url\(\s*["']?(?!data:|["']?data:)/.test(a[1]) ? `<style>${await css(a[1], '')}</style>` : a[0]));
    return { html: h, lost, size: h.length };
  }
  const api = { pack, MIME, ext };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CVMPack = api;
})(typeof window !== 'undefined' ? window : globalThis);
