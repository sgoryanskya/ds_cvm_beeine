/* Раздел «Презентации»: движок слайдов (window.CVMSlide)
   Макет описывает слайд примитивами (текст, плашка, шар, диаграмма, таблица) один раз. Из этого описания собираются
   и превью на сайте (html), и редактируемый слайд PowerPoint (deck/assets/export.js).
   Размеры в px слайда высотой 720: 1 px = 0,75 пт, 1 см = 37,8 px */
(function (root) {
  'use strict';
  const FORMATS = {
    169: { w: 1280, h: 720, name: '16:9', use: 'экран и проектор' },
    43: { w: 960, h: 720, name: '4:3', use: 'печать и старые экраны' },
    11: { w: 900, h: 900, name: '1:1', use: 'чат и канал' },
    916: { w: 720, h: 1280, name: '9:16', use: 'телефон' },
  };
  const ACC = { blue: '2F6FED', pink: 'D9528F', violet: '8B5CF6', teal: '14A3B8' };
  const TINT = { blue: 'E4EDFF', pink: 'FCE7F0', violet: 'EEE8FF', teal: 'DDF3F6', good: 'E1F4E8', bad: 'FCE6E4', warn: 'FFF0D2' };
  const g2 = (c1, a1, c2, a2) => ({ g: [c1, a1, c2, a2] });
  // Темы. hi: главный цвет данных, ctx: фон данных, good и bad: только смысл «лучше» и «хуже»
  const LIGHT = { ink: '141414', sub: '5F6363', line: 'DCDDDD', hi: 'FFC800', ctx: 'C9CBCB', track: 'E4E6E6', good: '1B7A43', bad: 'C2332B', goodF: '2E9E5B', badF: 'E5483F' };
  const THEMES = {
    light: { ...LIGHT, id: 'light', name: 'Светлая', base: 'FFFFFF', blobs: [], card: 'F3F3F3' },
    biz: { ...LIGHT, id: 'biz', name: 'Билайн бизнес', base: 'FFFFFF', still: 1, hs: 48, sub: '5F6363', blobs: [['200,203,205', .46, 1.02, 1.04, .62]], card: 'FFFFFF', edge: 'E1E2E2', black: '141414' },
    black: { id: 'black', name: 'Черная', dark: 1, base: '141414', hs: 48, ink: 'FFFFFF', sub: 'CDD0D0', line: '4A4E4E', hi: 'FFC800', ctx: '8D9292', track: '3F4242', good: '8FE3AF', bad: 'FFB3AC', goodF: '5CCB8A', badF: 'FF8379', blobs: [], card: '2A2C2C' },
    cream: { ...LIGHT, id: 'cream', name: 'Кремовая', glass: 1, base: 'FFFEFB', sub: '565A5A', line: 'E6E0CF', ctx: 'CBC8BE', track: 'EFEAD9',
      blobs: [['255,222,120', .62, .98, .04, .5], ['255,234,170', .5, .02, 1, .45], ['255,246,220', .6, .5, .5, .5]], card: g2('FFFFFF', .9, 'FBF7EC', .7) },
    warm: { ...LIGHT, id: 'warm', name: 'Стекло теплое', glass: 1, base: 'FFF9EA', sub: '565A5A', line: 'E3DCC8', ctx: 'C6C4BC', track: 'EDE6D2',
      blobs: [['255,200,0', .75, .9, .12, .62], ['255,168,120', .5, .08, .95, .55], ['255,226,130', .7, .35, .1, .5], ['190,215,255', .55, .72, 1.02, .5]], card: g2('FFFFFF', .84, 'FFFFFF', .5) },
    cool: { ...LIGHT, id: 'cool', name: 'Стекло холодное', glass: 1, base: 'F1F5FF', sub: '565A5A', line: 'D5DCEC', ctx: 'BFC7D6', track: 'DDE4F2',
      blobs: [['150,185,255', .75, .08, .1, .6], ['205,185,255', .7, .95, .9, .6], ['255,210,60', .6, .9, .02, .36], ['160,230,235', .6, .3, 1.05, .5]], card: g2('FFFFFF', .84, 'FFFFFF', .5) },
    dark: { id: 'dark', name: 'Графит', glass: 1, dark: 1, base: '3F4242', ink: 'FFFFFF', sub: 'D5D8D8', line: '6B6F6F', hi: 'FFC800', ctx: '8D9292', track: '5A5E5E', good: '8FE3AF', bad: 'FFB3AC', goodF: '5CCB8A', badF: 'FF8379',
      blobs: [['255,196,60', .26, .98, .02, .5], ['120,150,170', .5, .05, .95, .6], ['130,134,134', .5, .5, .4, .5]], card: g2('FFFFFF', .2, 'FFFFFF', .08) },
    yellow: { ...LIGHT, id: 'yellow', name: 'Желтая', glass: 1, base: 'FFC800', sub: '4A4320', line: 'DDAE00', hi: '3F4242', ctx: 'C99A00', track: 'FFE38A', good: '14572F', bad: '9C1F18',
      blobs: [['255,226,110', .95, .1, .05, .6], ['255,176,0', .7, .95, .95, .6], ['255,240,180', .7, .85, .05, .4]], card: g2('FFFFFF', .72, 'FFFFFF', .4) },
  };

  // ---------- картинки: фон темы и стеклянные шары рисуются на canvas, одни и те же для сайта и PowerPoint ----------
  const IMG = new Map();
  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(0, 2), 16)},${parseInt(hex.slice(2, 4), 16)},${parseInt(hex.slice(4, 6), 16)},${a})`;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const keep = (key, cv, type) => {
    const data = cv.toDataURL(type || 'image/png', .97);
    const bin = atob(data.split(',')[1]), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const o = { data, url: URL.createObjectURL(new Blob([u8], { type: type || 'image/png' })) };
    IMG.set(key, o); return o;
  };
  const bgImg = (th, f, v) => {
    const key = `bg-${th}-${f}-${v}`;
    if (IMG.has(key)) return IMG.get(key);
    const T = THEMES[th], F = FORMATS[f], c = canvas(F.w / 2, F.h / 2), x = c.getContext('2d'), R = Math.max(F.w, F.h);
    x.scale(.5, .5); x.fillStyle = '#' + T.base; x.fillRect(0, 0, F.w, F.h);
    T.blobs.forEach((b) => {
      const px = (v & 1 && !T.still ? 1 - b[2] : b[2]) * F.w, py = (v & 2 && !T.still ? 1 - b[3] : b[3]) * F.h, r = b[4] * R;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      Array.from({ length: 17 }, (_, i) => i / 16).forEach((s) => g.addColorStop(s, `rgba(${b[0]},${(b[1] * Math.pow(Math.cos(s * Math.PI / 2), 2)).toFixed(3)})`));
      x.fillStyle = g; x.fillRect(0, 0, F.w, F.h);
    });
    return keep(key, c, 'image/jpeg');
  };
  const ORBS = {
    y: ['FFF0A8', 'FFD026', 'FFC800', 'F0A800', '9A6A00'], d: ['8C9292', '565B5B', '474B4B', '3F4242', '3F4242'],
    blue: ['CFE0FF', '7EA8FF', '4C85F5', '2F6FED', '1C4FB8'], pink: ['FFD9E9', 'F08BB8', 'E2689F', 'D9528F', '9C2E60'],
    violet: ['E9DFFF', 'B79AFF', '9A72FA', '8B5CF6', '5A32BE'], teal: ['D3F4F8', '62CAD9', '2FB2C5', '14A3B8', '0B6C7B'],
  };
  const orbImg = (kind) => {
    const key = 'orb-' + kind;
    if (IMG.has(key)) return IMG.get(key);
    // картинка 600, сам шар диаметром 500: по 50 px на мягкую тень
    const c = canvas(600, 600), x = c.getContext('2d'), cx = 300, cy = 300, r = 250;
    const circle = () => { x.beginPath(); x.arc(cx, cy, r, 0, 7); };
    let g = x.createRadialGradient(cx, cy + 26, r * .8, cx, cy + 26, r * 1.09);
    const p = ORBS[kind];
    g.addColorStop(0, rgba(p ? p[4] : '3A5078', .3)); g.addColorStop(1, rgba(p ? p[4] : '3A5078', 0));
    x.fillStyle = g; x.fillRect(0, 0, 600, 600);
    x.save(); circle(); x.clip(); x.clearRect(0, 0, 600, 600);
    if (p) {
      g = x.createRadialGradient(cx - 90, cy - 120, 10, cx, cy, r * 1.12);
      g.addColorStop(0, '#' + p[0]); g.addColorStop(.32, '#' + p[1]); g.addColorStop(.7, '#' + p[2]); g.addColorStop(1, '#' + p[3]);
      x.fillStyle = g; x.fillRect(0, 0, 600, 600);
      g = x.createRadialGradient(cx, cy, r * .8, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.4)');
      x.fillStyle = g; x.fillRect(0, 0, 600, 600);
    } else {
      g = x.createLinearGradient(100, 60, 500, 540); g.addColorStop(0, 'rgba(255,255,255,.82)'); g.addColorStop(.5, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,.62)');
      x.fillStyle = g; x.fillRect(0, 0, 600, 600);
      g = x.createRadialGradient(cx - 20, cy - 26, r * .82, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.95)');
      x.fillStyle = g; x.fillRect(0, 0, 600, 600);
    }
    // верхний блик
    x.save(); x.translate(cx - 60, cy - 172); x.rotate(-.32); x.scale(1, .36);
    g = x.createRadialGradient(0, 0, 0, 0, 0, 130); g.addColorStop(0, `rgba(255,255,255,${kind === 'd' ? .4 : .85})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 130, 0, 7); x.fill(); x.restore(); x.restore();
    circle(); x.lineWidth = 3; x.strokeStyle = p ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.95)'; x.stroke();
    return keep(key, c);
  };

  // ---------- измерение текста ----------
  const mx = canvas(8, 8).getContext('2d');
  // шрифт: Beeline Sans нужно установить, Arial есть на любом Mac и Windows. Размеры текста считаются по выбранному
  const FONTS = { beeline: { name: 'Beeline Sans', css: 'BeelineSans,Arial,sans-serif', lh: 1.085 }, arial: { name: 'Arial', css: "Arial,'Liberation Sans',Helvetica,sans-serif", lh: 1.149 } };
  let font = 'beeline';
  const setFont = (f) => { if (FONTS[f] && f !== font) font = f; };
  const fam = () => FONTS[font].css, fw = (w) => (font === 'arial' ? (w >= 500 ? 700 : 400) : w);
  const ls = (s) => (s >= 60 ? -.035 : s >= 30 ? -.02 : 0);
  const wCache = new Map();
  const tw = (t, s, w) => {
    const k = t + '|' + fw(w) + font; let v = wCache.get(k);
    if (v === undefined) { mx.font = `${fw(w)} 100px ${fam()}`; v = mx.measureText(t).width / 100; wCache.set(k, v); }
    return (v + ls(s) * t.length) * s * 1.008;
  };
  // предлоги и короткие слова не остаются в конце строки
  const nb = (t) => String(t).replace(/(^|[\s(«])([а-яА-Яa-zA-Z]{1,2}|для|без|при|под|над|что|как|или)\s+(?=\S)/g, '$1$2\u00A0').replace(/(\d)\s+(?=[%₽\d]|дн|мин|тыс|млн)/g, '$1\u00A0');
  const wrap = (t, s, w, box) => {
    let n = 0, wide = 0;
    t.split('\n').forEach((ln) => {
      let cur = ''; n++;
      ln.split(/ +/).forEach((word) => {
        const ww = tw(word, s, w); if (ww > wide) wide = ww;
        const nx = cur ? cur + ' ' + word : word;
        if (cur && tw(nx, s, w) > box) { n++; cur = word; } else cur = nx;
      });
    });
    return { n, wide };
  };

  class Slide {
    constructor(fmt, theme, o) {
      const F = FORMATS[fmt];
      Object.assign(this, { fmt: String(fmt), W: F.w, H: F.h, T: THEMES[theme], items: [], warn: [], kg: {}, br: 0, mk: 0, o: o || {}, v: (o && o.v) || 0 });
      this.tall = fmt == 916; this.sq = fmt == 11; this.m = this.tall ? 44 : 52; this.gap = this.tall ? 18 : 20;
      this.full = { x: 0, y: 0, w: this.W, h: this.H };
      this.safe = { x: this.m, y: this.m, w: this.W - 2 * this.m, h: this.H - 2 * this.m };
    }
    add(i) { this.items.push(i); return i; }
    // ---------- раскладка ----------
    cols(b, n, gap, fr) { gap = gap == null ? this.gap : gap; fr = fr || Array(n).fill(1); const sum = fr.reduce((a, c) => a + c, 0), W = b.w - gap * (n - 1); let x = b.x; return fr.map((f) => { const r = { x, y: b.y, w: W * f / sum, h: b.h }; x += r.w + gap; return r; }); }
    rows(b, n, gap, fr) { gap = gap == null ? this.gap : gap; fr = fr || Array(n).fill(1); const sum = fr.reduce((a, c) => a + c, 0), H = b.h - gap * (n - 1); let y = b.y; return fr.map((f) => { const r = { x: b.x, y, w: b.w, h: H * f / sum }; y += r.h + gap; return r; }); }
    // две части: рядом, а на телефоне друг под другом. a и ta: доля первой части
    split(b, a, ta, gap) { gap = gap == null ? 32 : gap; return this.tall ? this.rows(b, 2, 28, [ta || a, 1 - (ta || a)]) : this.cols(b, 2, gap, [a, 1 - a]); }
    grid(b, n, o) {
      o = o || {}; const gap = o.gap == null ? this.gap : o.gap, ar = o.ar || 1.35, min = o.min || 170; let best = null;
      for (let c = 1; c <= n; c++) {
        const r = Math.ceil(n / c), w = (b.w - gap * (c - 1)) / c, h = (b.h - gap * (r - 1)) / r;
        if (c > 1 && w < min) break;
        const miss = r * c - n, s = Math.abs(Math.log(w / h / ar)) + (miss ? .25 + miss / c * .6 : 0);
        if (!best || s < best.s) best = { s, c, r };
      }
      const out = []; let left = n;
      this.rows(b, best.r, gap).forEach((rb) => { const k = Math.min(best.c, left); left -= k; if (k) out.push(...this.cols(rb, k, gap)); });
      return out;
    }
    pad(b, p, q) { q = q == null ? p : q; return { ...b, x: b.x + p, y: b.y + q, w: b.w - 2 * p, h: b.h - 2 * q }; }
    // ---------- примитивы ----------
    rect(b, o) { return this.add({ k: 'rect', ...b, r: 0, ...o }); }
    oval(b, o) { return this.add({ k: 'oval', ...b, ...o }); }
    line(x1, y1, x2, y2, o) { return this.add({ k: 'line', x1, y1, x2, y2, c: this.T.line, lw: 2, ...o }); }
    poly(pts, o) { return this.add({ k: 'poly', pts, ...o }); }
    icon(id, x, y, s, c) { return this.add({ k: 'icon', id, x, y, w: s, h: s, c: c || this.T.ink }); }
    orb(cx, cy, d, kind) { if (!kind || kind === this.main()) this.br++; this.add({ k: 'img', key: 'orb', kind: kind || 'y', x: cx - d * .6, y: cy - d * .6, w: d * 1.2, h: d * 1.2 }); const q = d * .74, hh = d * .62; return { x: cx - q / 2, y: cy - hh / 2, w: q, h: hh, ink: kind === 'd' || kind === 'blue' || kind === 'pink' || kind === 'violet' || kind === 'teal' ? 'FFFFFF' : kind === 'glass' && this.T.dark ? '141414' : '141414', sub: kind === 'd' || ORBS[kind] && kind !== 'y' ? 'FFFFFF' : kind === 'glass' ? '4A4E4E' : '3A3000', onOrb: 1 }; }
    orbIn(b, kind, max) { const d = Math.min(b.w, b.h, max || 1e4) * .96; return this.orb(b.x + b.w / 2, b.y + b.h / 2, d, kind); }
    // главный шар: на желтом фоне графитовый
    main() { return this.T.id === 'yellow' ? 'd' : 'y'; }
    second() { return this.T.glass ? 'glass' : null; }
    // фирменный полосатый шар: крупно в углу обложки или мелко как знак
    ball(cx, cy, d) { return this.add({ k: 'img', key: 'ball', x: cx - d / 2, y: cy - d / 2, w: d, h: d }); }
    // кружок со знаком или номером: [заливка, цвет знака]. Ярких элементов на слайде не больше трех, поэтому в длинных списках кружки спокойные
    dot(tone) { const T = this.T, y = T.id === 'yellow'; if (tone === 'y' || tone === 'dark') return y ? ['FFC800', '141414'] : ['FFFFFF', '141414']; this.mk++; if (this.calm) return T.dark ? ['6B6F6F', 'FFFFFF'] : ['FFFFFF', '141414']; return y ? ['3F4242', 'FFFFFF'] : ['FFC800', '141414']; }
    // дуга кольца от a до b (доли круга)
    ring(cx, cy, R, r, a, b, c) { const p = [], n = Math.max(3, Math.ceil((b - a) * 90)); const at = (t, q) => [cx + Math.sin(t * 2 * Math.PI) * q, cy - Math.cos(t * 2 * Math.PI) * q]; for (let i = 0; i <= n; i++) p.push(at(a + (b - a) * i / n, R)); for (let i = n; i >= 0; i--) p.push(at(a + (b - a) * i / n, r)); return this.poly(p, { fill: c }); }
    // плашка: тон задает заливку и цвет текста на ней, возвращает внутренний бокс
    panel(b, tone, p) {
      const T = this.T; tone = tone || 'card';
      if (tone === 'y' && T.id === 'yellow') tone = 'dark';
      const r = Math.min(this.o.r || 32, b.h * .32, b.w * .32);
      if (tone === 'y' || (tone === 'dark' && T.id === 'yellow')) this.br++;
      let fill = T.card, ink = T.ink, sub = T.sub, line = T.glass ? { c: 'FFFFFF', a: T.dark ? .34 : .95 } : T.edge ? { c: T.edge, a: 1 } : null;
      if (tone === 'y') { fill = T.glass ? g2('FFDE66', .97, 'FFC800', .92) : 'FFC800'; ink = '141414'; sub = '3A3000'; line = T.glass ? { c: 'FFFFFF', a: T.dark ? .6 : .95 } : null; }
      else if (tone === 'dark') { fill = T.black ? T.black : T.dark && !T.glass ? '3F4242' : T.dark ? g2('FFFFFF', .34, 'FFFFFF', .18) : g2('5D6262', .98, '3F4242', .98); ink = 'FFFFFF'; sub = 'E3E5E5'; line = T.glass ? { c: 'FFFFFF', a: .4 } : null; }
      else if (TINT[tone] || tone === 'white') { fill = tone === 'white' ? 'FFFFFF' : T.glass ? g2('FFFFFF', .95, TINT[tone], .95) : TINT[tone]; ink = '141414'; sub = '565A5A'; if (tone === 'white' && !T.glass) line = { c: 'DCDDDD', a: 1 }; }
      this.rect(b, { r, fill, line, glass: T.glass && tone === 'card' ? 1 : 0, sh: T.glass || T.edge ? 1 : 0 });
      const q = p == null ? Math.max(16, Math.min(30, b.w * .1, b.h * .13)) : p;
      return { x: b.x + q, y: b.y + q, w: b.w - 2 * q, h: b.h - 2 * q, ink, sub, tone };
    }
    // ---------- текст: столбик частей, который сам подбирает размер ----------
    // часть: { t, s, w, c, gap, lh } текст, { icon, s, bg } знак, { delta, good } рост или падение, { bar, c } шкала, { tag }, { sp }
    flow(b, parts, o) {
      o = o || {}; parts = parts.filter(Boolean);
      const T = this.T, ink = b.ink || T.ink, sub = b.sub || T.sub;
      const meas = (k) => {
        let h = 0, bad = false; const L = [];
        parts.forEach((p, i) => {
          const gap = i ? (p.gap == null ? 8 : p.gap) * Math.max(k, .6) : 0; let ph, s;
          if (p.t != null) {
            const base = p.s || 20; s = base <= 16 ? base : Math.max(16, base * k); const w = p.w || 400, lh = p.lh || (s >= 60 ? .98 : s >= 30 ? 1.12 : 1.32);
            const t = p.raw ? String(p.t) : nb(p.t), m = wrap(t, s, w, b.w); if (m.wide > b.w + 1 || (p.max && m.n > p.max)) bad = true; ph = m.n * s * lh; L.push({ p, t, s, w, lh, gap, ph });
          } else if (p.icon) { s = (p.s || 48) * Math.max(k, .55); ph = s; L.push({ p, s, gap, ph }); }
          else if (p.delta != null || p.tag != null) { s = Math.max(16, (p.s || 18) * k); ph = s * 1.75; if (tw(String(p.delta != null ? p.delta : p.tag), s, 700) + s * 2.4 > b.w) bad = true; L.push({ p, s, gap, ph }); }
          else if (p.bar != null) { ph = p.h || 10; L.push({ p, gap, ph }); }
          else { ph = (p.sp || 0) * k; L.push({ p, gap: 0, ph }); }
          h += gap + ph;
        });
        return { h, bad, L };
      };
      // одинаковые по стилю блоки одного слайда получают общий размер: первый проход собирает его в kg, второй берет готовый
      const sig = parts.map((p) => (p.t != null ? 't' + (p.s || 20) + (p.w || 4) : Object.keys(p)[0] + (p.s || ''))).join();
      let k = o.up || 1, m;
      if (this.kfix && this.kfix[sig]) k = this.kfix[sig];
      m = meas(k);
      while (k > 1 && (m.h > b.h * .8 || m.bad)) { k -= .05; m = meas(k); }
      if (k < 1 && !this.kfix) { k = 1; m = meas(k); }
      while ((m.h > b.h + 1 || m.bad) && k > .34) { k *= .95; m = meas(k); }
      this.kg[sig] = Math.min(this.kg[sig] || 9, k);
      if (m.h > b.h + 2 || m.bad) this.warn.push((parts.find((p) => p.t) || {}).t + ` [${Math.round(b.w)}×${Math.round(b.h)} нужно ${Math.round(m.h)}]`);
      const al = o.a || 'l', v = o.v || 't';
      let y = b.y + (v === 'm' ? (b.h - m.h) / 2 : v === 'b' ? b.h - m.h : 0);
      m.L.forEach(({ p, t, s, w, lh, gap, ph }) => {
        y += gap;
        const at = (ww) => (al === 'c' ? b.x + (b.w - ww) / 2 : al === 'r' ? b.x + b.w - ww : b.x);
        if (t != null) this.add({ k: 'text', x: b.x, y, w: b.w, h: ph, t, s: Math.round(s * 10) / 10, fw: w, lh, c: p.c === 'sub' ? sub : p.c || ink, a: al });
        else if (p.icon) {
          if (p.bg) { const q = s; this.oval({ x: at(q), y, w: q, h: q }, { fill: p.bg }); this.icon(p.icon, at(q) + q * .24, y + q * .24, q * .52, p.c || '141414'); } else this.icon(p.icon, at(s), y, s, p.c || ink);
        } else if (p.delta != null) this.delta(at(this.deltaW(p.delta, s)), y, s, p.delta, p.good, b.tone);
        else if (p.tag != null) { const q = tw(p.tag, s, 700) + s * 1.5; this.rect({ x: at(q), y, w: q, h: ph }, { r: ph / 2, fill: p.bg || T.track }); this.text({ x: at(q), y, w: q, h: ph }, p.tag, { s, w: 700, c: p.c || (p.bg ? '141414' : ink), a: 'c', v: 'm', one: 1 }); }
        else if (p.bar != null) { this.rect({ x: b.x, y, w: b.w, h: ph }, { r: ph / 2, fill: p.track || T.track }); this.rect({ x: b.x, y, w: Math.max(ph, b.w * Math.min(1, p.bar)), h: ph }, { r: ph / 2, fill: p.c || T.hi }); }
        y += ph;
      });
      return { y, k };
    }
    // поле шаблона: в PowerPoint это заполнитель, его видно в «Создать слайд». kind: title, body, pic. Текст должен помещаться и в Beeline Sans, и в Arial
    field(b, t, o) {
      o = { s: 24, w: 400, lh: 1.3, a: 'l', v: 't', kind: 'body', ...o }; const list = Array.isArray(t) ? t : String(t || '').split('\n'), ind = o.bl ? o.s * 1.1 : 0, gap = o.s * (o.bl ? .45 : .35);
      const was = font, big = ['beeline', 'arial'].some((f) => { setFont(f); let h = gap * (list.length - 1), bad = false; list.forEach((l) => { const m = wrap(l, o.s, o.w, b.w - ind); h += m.n * o.s * o.lh; bad = bad || m.wide > b.w - ind; }); return h > b.h + 2 || bad; }); setFont(was);
      if (big && o.kind !== 'pic') this.warn.push('поле не помещается: ' + list[0]);
      return this.add({ k: 'field', x: b.x, y: b.y, w: b.w, h: b.h, list, s: o.s, fw: o.w, lh: o.lh, a: o.a, v: o.v, bl: o.bl, ind, gap, kind: o.kind, hint: o.hint, r: o.r || 0, bg: o.bg, c: o.c || b.ink || this.T.ink });
    }
    text(b, t, o) {
      o = o || {}; const s0 = o.s || 20;
      if (o.one) { this.add({ k: 'text', ...b, t: String(t), s: s0, fw: o.w || 400, lh: 1.1, c: o.c || b.ink || this.T.ink, a: o.a || 'l', v: o.v || 'm', one: 1 }); return; }
      return this.flow(b, [{ t, s: s0, w: o.w, c: o.c, lh: o.lh, max: o.max }], { a: o.a, v: o.v });
    }
    // рост и падение: стрелка, число и цвет по смыслу. good: 1 лучше, 0 хуже, null без оценки
    deltaW(t, s) { return tw(String(t), s, 700) + s * 2.25; }
    delta(x, y, s, t, good, tone) {
      const T = this.T, light = !T.dark || TINT[tone] || tone === 'y' || tone === 'white', h = s * 1.75, w = this.deltaW(t, s);
      const bg = tone === 'white' ? 'FFFFFF' : good == null ? (light ? 'ECEDED' : '5A5E5E') : light ? (good ? TINT.good : TINT.bad) : (good ? '2F5A43' : '6E3F3C');
      const c = good == null ? (light ? '4A4E4E' : 'FFFFFF') : light ? (good ? '1B7A43' : 'C2332B') : (good ? 'A9F0C4' : 'FFC9C4');
      this.rect({ x, y, w, h }, { r: h / 2, fill: bg });
      const down = /^[−-]/.test(t), flat = /^[=0]/.test(t), ax = x + s * .62, ay = y + h / 2, q = s * .34;
      if (flat) this.rect({ x: ax, y: ay - 1.5, w: q * 2, h: 3 }, { fill: c });
      else this.poly(down ? [[ax, ay - q * .8], [ax + q * 2, ay - q * .8], [ax + q, ay + q * .9]] : [[ax, ay + q * .8], [ax + q * 2, ay + q * .8], [ax + q, ay - q * .9]], { fill: c });
      this.add({ k: 'text', x: x + s * 1.5, y, w: w - s * 1.5, h, t: String(t), s, fw: 700, lh: 1.1, c, a: 'l', v: 'm', one: 1 });
    }
    // шапка слайда, возвращает поле под содержание
    head(title, o) {
      o = o || {}; const m = this.m, lg = this.o.logo ? 1 : 0;
      if (lg && !this.tall) this.logo(this.W - m - 176, m);
      if (lg && this.tall) this.logo(m, m);
      const y0 = m - 4 + (lg && this.tall ? 48 : 0), W = this.W - 2 * m - (lg && !this.tall ? 210 : 0);
      const parts = [{ t: title, s: this.tall ? 44 : this.W < 1000 ? 40 : this.T.hs || 40, w: 700, max: 3, lh: 1.08 }];
      if (o.sub) parts.push({ t: o.sub, s: 20, c: 'sub', gap: 8 });
      const r = this.flow({ x: m, y: y0, w: W, h: this.tall ? 210 : 138 }, parts);
      if (o.foot !== false) this.foot(o.foot);
      const y = Math.max(r.y + 26, y0 + (this.tall ? 90 : 76)), b = { x: m, y, w: this.W - 2 * m, h: this.H - y - (o.foot === false ? m : m + 18) };
      return b;
    }
    foot(t) {
      const m = this.m, y = this.H - 44;
      if (t) this.flow({ x: m, y, w: this.W - 2 * m - 60, h: 22 }, [{ t, s: 15, c: 'sub', max: 1 }], { v: 'm' });
      this.add({ k: 'text', x: this.W - m - 50, y, w: 50, h: 22, t: '00', s: 15, fw: 400, lh: 1.1, c: this.T.sub, a: 'r', v: 'm', one: 1, num: 1 });
    }
    logo(x, y, w) { w = w || 176; this.add({ k: 'img', key: this.T.dark ? 'logo-dark' : 'logo-light', x, y, w, h: w * 34 / 222 }); }
    // диаграмма: { type: col | bar | line | area | stack | stackbar | donut, cats, series: [{ name, vals, c }], pc: цвета точек }
    chart(b, d) { const T = this.T; return this.add({ k: 'chart', ...b, fs: 18, ink: b.ink || T.ink, sub: b.sub || T.sub, grid: T.line, ...d }); }
    // легенда строкой: { name, c }
    legend(x, y, list, ink) { list.forEach((l) => { this.rect({ x, y: y + 5, w: 14, h: 14 }, { r: 4, fill: l.c }); const w = tw(l.name, 17, 400) + 8; this.add({ k: 'text', x: x + 22, y, w, h: 24, t: l.name, s: 17, fw: 400, lh: 1.1, c: ink || this.T.ink, a: 'l', v: 'm', one: 1 }); x += w + 46; }); return x; }
    // таблица: cols [{ t, w, a, p }], p: 2 прячем на узких форматах. Ячейка: строка или { t, b, c, good, fill }
    table(b, cols, rows, o) {
      o = o || {}; const T = this.T, keepI = cols.map((c, i) => i).filter((i) => !(cols[i].p && this.W < 1000 && (cols[i].p > 1 || this.tall)));
      const C = keepI.map((i) => cols[i]), R = rows.map((r) => keepI.map((i) => (typeof r[i] === 'object' ? r[i] : { t: r[i] })));
      const sum = C.reduce((a, c) => a + (c.w || 1), 0), W = C.map((c) => b.w * (c.w || 1) / sum), hh = o.head === false ? 0 : 40, rh = Math.min((o.rh || 84) * (this.tall ? 1.6 : this.sq ? 1.2 : 1), (b.h - hh) / R.length);
      let fs = o.fs || (this.tall ? 28 : 24); const p = this.tall ? 8 : 12;
      const over = () => R.some((r) => r.some((c, i) => { const t = nb(c.t), q = wrap(t, fs, c.b ? 700 : 400, W[i] - 2 * p - (c.good != null ? fs * 1.1 : 0)); return q.wide > W[i] - 2 * p - (c.good != null ? fs * 1.1 : 0) || q.n * fs * 1.2 > rh - 8; }));
      while (over() && fs > 13) fs -= .5;
      if (over()) this.warn.push('таблица: ' + rows[0].map((c) => c.t || c).join(' / '));
      let hs = 16; while (hh && hs > 12 && C.some((c, i) => tw(c.t || '', hs, 500) > W[i] - 2 * p)) hs -= .5;
      R.forEach((r) => r.forEach((c) => { c.t = nb(c.t); }));
      return this.add({ k: 'table', x: b.x, y: b.y + (o.v === 't' ? 0 : Math.max(0, (b.h - hh - rh * R.length) / 2)), w: b.w, h: hh + rh * R.length, C, R, W, rh, hh, fs, hs, p, ink: b.ink || T.ink, sub: b.sub || T.sub, line: T.line, goodC: T.dark && b.tone !== 'white' ? T.good : '1B7A43', badC: T.dark && b.tone !== 'white' ? T.bad : 'C2332B' });
    }
  }

  // ---------- вывод в HTML ----------
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = (f, a) => (!f ? 'none' : f.g ? `linear-gradient(135deg,${rgba(f.g[0], f.g[1])},${rgba(f.g[2], f.g[3])})` : a != null ? rgba(f, a) : '#' + f);
  const n1 = (v) => Math.round(v * 10) / 10;
  const box = (i) => `left:${n1(i.x)}px;top:${n1(i.y)}px;width:${n1(i.w)}px;height:${n1(i.h)}px;`;
  const fmtN = (v, d) => { const s = Math.abs(v).toLocaleString('ru-RU', { minimumFractionDigits: d.dec || 0, maximumFractionDigits: d.dec || 0 }); return (v < 0 ? '−' : d.plus && v > 0 ? '+' : '') + s + (d.unit || ''); };
  const chartHTML = (d) => {
    const { w, h, cats, series, fs } = d, out = [], n = cats.length, single = series.length === 1;
    const txt = (x, y, t, a, c, b, s) => out.push(`<text x="${n1(x)}" y="${n1(y)}" text-anchor="${a}" fill="#${c}" font-size="${s || fs}" font-weight="${b || 400}">${esc(t)}</text>`);
    const col = (s, i) => (single && d.pc ? d.pc[i] : series[s].c);
    if (d.type === 'donut') {
      const R = Math.min(w, h) / 2, r = R * (d.hole || 66) / 100, sum = series[0].vals.reduce((a, c) => a + c, 0); let a = 0;
      const at = (t, q) => `${n1(w / 2 + Math.sin(t * 2 * Math.PI) * q)} ${n1(h / 2 - Math.cos(t * 2 * Math.PI) * q)}`;
      series[0].vals.forEach((v, i) => { const b = a + v / sum, big = b - a > .5 ? 1 : 0; out.push(`<path d="M${at(a, R)}A${R} ${R} 0 ${big} 1 ${at(b, R)}L${at(b, r)}A${r} ${r} 0 ${big} 0 ${at(a, r)}Z" fill="#${d.pc[i]}" stroke="#fff" stroke-width="3"/>`); a = b; });
      return out.join('');
    }
    const stacked = d.type.indexOf('stack') === 0, hor = d.type === 'bar' || d.type === 'stackbar';
    const tot = cats.map((_, i) => series.reduce((a, s) => a + s.vals[i], 0)), all = series.flatMap((s) => s.vals);
    const hi = d.max || Math.max(...(stacked ? tot : all), 0) * 1.12, lo = d.min || Math.min(...all, 0) * 1.2;
    const cw = Math.max(...cats.map((c) => tw(c, fs, 400)));
    if (hor) {
      const L = Math.min(w * .4, cw + 14), rr = d.labels === false || stacked ? 0 : 64, slot = h / n, bw = slot * (d.bw || .62), X = (v) => L + (w - L - rr) * v / hi;
      cats.forEach((c, i) => {
        txt(L - 12, slot * (i + .5) + fs * .35, c, 'end', d.ink);
        let x0 = 0; const k = stacked ? 1 : series.length;
        series.forEach((s, j) => { const v = s.vals[i], y = slot * i + (slot - bw) / 2 + (stacked ? 0 : bw / k * j), a = X(x0), b = X(x0 + v); out.push(`<rect x="${n1(a)}" y="${n1(y)}" width="${n1(Math.max(2, b - a - (stacked ? 2 : 0)))}" height="${n1(bw / k - (k > 1 ? 2 : 0))}" rx="4" fill="#${col(j, i)}"/>`); if (stacked) { if (d.labels !== false && b - a > fs * 2.4) txt((a + b) / 2, y + bw / 2 + fs * .35, fmtN(v, d), 'middle', s.lc || '141414', 700); x0 += v; } else if (d.labels !== false) txt(b + 8, y + bw / k / 2 + fs * .35, fmtN(v, d), 'start', d.ink, 700); });
      });
      return out.join('');
    }
    const B = fs * 1.9, top = fs * 1.4, Y = (v) => top + (h - B - top) * (hi - v) / (hi - lo), slot = w / n, step = Math.ceil((cw + 8) / slot);
    d.step = step;
    if (d.gridOn) [0, .25, .5, .75, 1].forEach((q) => { const y = Y(lo + (hi - lo) * q); out.push(`<path d="M0 ${n1(y)}H${w}" stroke="#${d.grid}" stroke-width="1"/>`); });
    cats.forEach((c, i) => { if (i % step === 0 || i === n - 1 && step < 2) txt(slot * (i + .5), h - fs * .35, c, 'middle', d.sub); });
    if (d.type === 'line' || d.type === 'area') {
      series.forEach((s, j) => {
        const P = s.vals.map((v, i) => [slot * (i + .5), Y(v)]), dd = P.map((p, i) => (i ? 'L' : 'M') + n1(p[0]) + ' ' + n1(p[1])).join('');
        if (d.type === 'area') out.push(`<path d="${dd}L${n1(P[n - 1][0])} ${n1(Y(lo))}L${n1(P[0][0])} ${n1(Y(lo))}Z" fill="#${s.c}" opacity=".45"/>`);
        out.push(`<path d="${dd}" fill="none" stroke="#${s.c}" stroke-width="${s.lw || 5}" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ' stroke-dasharray="10 9"' : ''}/>`);
        if (!s.dash) { const e = P[n - 1]; out.push(`<circle cx="${n1(e[0])}" cy="${n1(e[1])}" r="8" fill="#${s.c}" stroke="#fff" stroke-width="3"/>`); }
        if (d.labels !== false && !s.dash) [0, n - 1].forEach((i) => txt(P[i][0], P[i][1] + (j && single === false && s.vals[i] < series[0].vals[i] ? fs * 1.6 : -14), fmtN(s.vals[i], d), 'middle', d.ink, 700));
      });
    } else {
      const bw = Math.min(slot * (d.bw || .62), 170), k = stacked ? 1 : series.length;
      cats.forEach((c, i) => {
        let base = 0; const x0 = slot * (i + .5) - bw / 2;
        series.forEach((s, j) => {
          const v = s.vals[i], x = x0 + (stacked ? 0 : bw / k * j), y1 = Y(base + Math.max(v, 0)), y2 = Y(base + Math.min(v, 0)), ww = bw / k - (k > 1 ? 2 : 0);
          out.push(`<rect x="${n1(x)}" y="${n1(y1)}" width="${n1(ww)}" height="${n1(Math.max(2, y2 - y1 - (stacked ? 2 : 0)))}" rx="${stacked ? 3 : 5}" fill="#${col(j, i)}"/>`);
          if (d.labels !== false) { if (stacked) { if (y2 - y1 > fs * 1.5 && ww > fs * 2) txt(x + ww / 2, (y1 + y2) / 2 + fs * .35, fmtN(v, d), 'middle', s.lc || '141414', 700); } else if (ww > tw(fmtN(v, d), fs, 700) - 14) txt(x + ww / 2, v < 0 ? y2 + fs * 1.15 : y1 - 8, fmtN(v, d), 'middle', d.ink, 700); }
          if (stacked) base += v;
        });
      });
      out.push(`<path d="M0 ${n1(Y(0))}H${w}" stroke="#${d.grid}" stroke-width="2"/>`);
    }
    return out.join('');
  };
  // матовое стекло: под плашкой лежат фон и размытые копии шаров. Так эффект одинаков во всех браузерах
  const BLUR = 15;
  const under = (S, i) => (i.glass ? S.items.slice(0, S.items.indexOf(i)).filter((o) => o.key === 'orb' && o.x + o.w * .92 > i.x && o.x + o.w * .08 < i.x + i.w && o.y + o.h * .92 > i.y && o.y + o.h * .08 < i.y + i.h) : []);
  // шар под стеклом бледнее там, где его цвет спорит с цветом текста
  const dim = (S, o) => (S.T.dark ? .2 : S.T.id === 'yellow' && o.kind === 'd' ? .3 : 1);
  const bgOf = (S) => (S.T.blobs.length ? bgImg(S.T.id, S.fmt, S.v) : null);
  const frost = (S, i) => under(S, i).map((o) => `<img alt="" src="${orbImg(o.kind).url}" style="left:${n1(o.x - i.x)}px;top:${n1(o.y - i.y)}px;width:${n1(o.w)}px;height:${n1(o.h)}px;filter:blur(${BLUR}px);opacity:${dim(S, o)}">`).join('');
  // то же картинкой для PowerPoint
  const frostImg = (S, i) => {
    const U = under(S, i); if (!U.length) return null;
    const c = canvas(i.w, i.h), x = c.getContext('2d'), load = (u) => new Promise((ok) => { const m = new Image(); m.onload = () => ok(m); m.src = u; }), bg = bgOf(S);
    return Promise.all([bg ? load(bg.url) : null, ...U.map((o) => load(orbImg(o.kind).url))]).then(([b, ...m]) => {
      x.beginPath(); x.roundRect(0, 0, i.w, i.h, i.r); x.clip(); x.fillStyle = '#' + S.T.base; x.fillRect(0, 0, i.w, i.h);
      if (b) x.drawImage(b, -i.x, -i.y, S.W, S.H);
      x.filter = `blur(${BLUR}px)`; m.forEach((im, k) => { x.globalAlpha = dim(S, U[k]); x.drawImage(im, U[k].x - i.x, U[k].y - i.y, U[k].w, U[k].h); });
      return c.toDataURL('image/png');
    });
  };
  const LOGO = { 'logo-light': '../email/assets/img/logo-light.svg', 'logo-dark': '../email/assets/img/logo-dark.svg', ball: 'assets/img/ball.svg' };
  const item = (i, S) => {
    switch (i.k) {
      case 'rect': case 'oval': {
        const ln = i.line ? `box-shadow:inset 0 0 0 1.5px ${rgba(i.line.c, i.line.a == null ? 1 : i.line.a)}${i.sh ? ',0 18px 40px -22px rgba(40,40,60,.35)' : ''};` : i.sh ? 'box-shadow:0 18px 40px -22px rgba(40,40,60,.35);' : '';
        const dash = i.dash ? `border:2px dashed #${i.dash};` : '';
        const fr = i.glass ? frost(S, i) : ''; if (fr) { const bg = bgOf(S); return `<div class="gl" style="${box(i)}border-radius:${n1(i.r)}px;background:#${S.T.base}${bg ? ` url(${bg.url}) ${n1(-i.x)}px ${n1(-i.y)}px/${S.W}px ${S.H}px` : ''}">${fr}<i style="inset:0;border-radius:${n1(i.r)}px;background:${css(i.fill)};${ln}"></i></div>`; }
        return `<div style="${box(i)}border-radius:${i.k === 'oval' ? '50%' : n1(i.r) + 'px'};background:${css(i.fill, i.op)};${ln}${dash}"></div>`;
      }
      case 'text': return `<div class="t" style="${box(i)}font:${fw(i.fw)} ${i.s}px/${i.lh} ${fam()};color:#${i.c};letter-spacing:${ls(i.s)}em;text-align:${{ l: 'left', c: 'center', r: 'right' }[i.a]};${i.v === 'm' ? 'display:flex;align-items:center;justify-content:' + { l: 'flex-start', c: 'center', r: 'flex-end' }[i.a] + ';' : ''}${i.one ? 'white-space:nowrap' : ''}">${esc(i.t)}</div>`;
      case 'field': {
        if (i.kind === 'pic') { const q = Math.min(72, i.w * .3, i.h * .3); return `<div style="${box(i)}border-radius:${n1(i.r)}px;background:#${i.bg};display:flex;align-items:center;justify-content:center"><svg width="${n1(q)}" height="${n1(q * .8)}" viewBox="0 0 50 40" fill="none" stroke="#${i.c}" stroke-width="3.5" stroke-linejoin="round"><rect x="2" y="2" width="46" height="36" rx="6"/><circle cx="14" cy="13" r="3.5"/><path d="M4 33l14-13 9 8 8-10 11 14"/></svg></div>`; }
        return `<div class="t" style="${box(i)}font:${fw(i.fw)} ${i.s}px/${i.lh} ${fam()};color:#${i.c};letter-spacing:${ls(i.s)}em;text-align:${{ l: 'left', c: 'center', r: 'right' }[i.a]};display:flex;flex-direction:column;justify-content:${{ t: 'flex-start', m: 'center', b: 'flex-end' }[i.v]};gap:${n1(i.gap)}px">${i.list.map((l, k) => `<span style="position:relative;padding-left:${n1(i.ind)}px">${i.bl ? `<span style="position:absolute;left:0">${i.bl === 'n' ? k + 1 + '.' : '•'}</span>` : ''}${esc(nb(l))}</span>`).join('')}</div>`;
      }
      case 'img': { const src = i.key === 'orb' ? orbImg(i.kind).url : LOGO[i.key]; return `<img alt="" src="${src}" style="${box(i)}">`; }
      case 'icon': return `<div style="${box(i)}">${root.CVMIll.ink(i.id, i.w, '#' + i.c)}</div>`;
      case 'line': { const x = Math.min(i.x1, i.x2) - 14, y = Math.min(i.y1, i.y2) - 14, w = Math.abs(i.x1 - i.x2) + 28, h = Math.abs(i.y1 - i.y2) + 28, a = Math.atan2(i.y2 - i.y1, i.x2 - i.x1), e = [i.x2 - x, i.y2 - y], q = 6 + i.lw * 2.2; const p = (d) => `${n1(e[0] - Math.cos(a + d) * q)} ${n1(e[1] - Math.sin(a + d) * q)}`; return `<svg style="left:${n1(x)}px;top:${n1(y)}px" width="${n1(w)}" height="${n1(h)}"><path d="M${n1(i.x1 - x)} ${n1(i.y1 - y)}L${n1(e[0])} ${n1(e[1])}${i.arrow ? `M${p(.5)}L${n1(e[0])} ${n1(e[1])}L${p(-.5)}` : ''}" fill="none" stroke="#${i.c}" stroke-width="${i.lw}" stroke-linecap="round" stroke-linejoin="round"${i.dash ? ' stroke-dasharray="2 9"' : ''}/></svg>`; }
      case 'poly': { const xs = i.pts.map((p) => p[0]), ys = i.pts.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return `<svg style="left:${n1(x)}px;top:${n1(y)}px" width="${n1(Math.max(...xs) - x)}" height="${n1(Math.max(...ys) - y)}"><path d="M${i.pts.map((p) => n1(p[0] - x) + ' ' + n1(p[1] - y)).join('L')}Z" fill="#${i.fill}"${i.op != null ? ` opacity="${i.op}"` : ''}/></svg>`; }
      case 'chart': return `<svg style="left:${n1(i.x)}px;top:${n1(i.y)}px;font-family:${fam()}" width="${n1(i.w)}" height="${n1(i.h)}">${chartHTML(i)}</svg>`;
      case 'table': {
        const cell = (c, x, y, w, h, head, a) => { const col = head ? i.sub : c.c || (c.good === 1 ? i.goodC : c.good === 0 ? i.badC : i.ink); const mark = c.good != null ? `<svg class="ar" width="${i.fs * .7}" height="${i.fs * .7}" viewBox="0 0 10 10"><path d="${/^[−-]/.test(c.t) ? 'M0 1H10L5 9Z' : 'M0 9H10L5 1Z'}" fill="#${col}"/></svg>` : ''; return `<div class="t c" style="left:${n1(x)}px;top:${n1(y)}px;width:${n1(w)}px;height:${n1(h)}px;padding:0 ${i.p}px;font:${fw(head ? 500 : c.b || c.good != null ? 700 : 400)} ${head ? i.hs : i.fs}px/1.2 ${fam()};color:#${col};${c.fill ? `background:#${c.fill};` : ''}justify-content:${a === 'r' ? 'flex-end;text-align:right' : a === 'c' ? 'center;text-align:center' : 'flex-start'}">${mark}<span>${esc(c.t)}</span></div>`; };
        let s = '', x = i.x;
        i.C.forEach((c, k) => { if (i.hh) s += cell(c, x, i.y, i.W[k], i.hh, 1, c.a); i.R.forEach((r, j) => { s += cell(r[k], x, i.y + i.hh + j * i.rh, i.W[k], i.rh, 0, c.a); }); x += i.W[k]; });
        i.R.forEach((r, j) => { if (j || i.hh) s += `<div style="left:${n1(i.x)}px;top:${n1(i.y + i.hh + j * i.rh)}px;width:${n1(i.w)}px;height:1px;background:#${i.line}"></div>`; });
        return s;
      }
      default: return '';
    }
  };
  const html = (S) => `<div class="sl" style="width:${S.W}px;height:${S.H}px;background:#${S.T.base}${S.T.blobs.length ? ` url(${bgImg(S.T.id, S.fmt, S.v).url}) 0 0/100% 100%` : ''}">${S.items.map((i) => item(i, S)).join('')}</div>`;
  const ready = Promise.all([400, 500, 700, 900].map((w) => document.fonts.load(`${w} 40px BeelineSans`, 'Аб1'))).then(() => wCache.clear(), () => {});
  root.CVMSlide = { FORMATS, THEMES, ACC, TINT, Slide, html, bgImg, orbImg, tw, ls, wrap, nb, FONTS, setFont, font: () => font, ready, LOGO, IMG, frostImg, fmtN };
})(window);
