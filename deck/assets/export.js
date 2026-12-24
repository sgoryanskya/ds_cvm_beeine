/* Раздел «Презентации»: слайд в PowerPoint (CVMExport.pptx(список, формат, имя))
   Текст, плашки, диаграммы и таблицы остаются редактируемыми. Картинками вставляются фон, шары, знаки и матовая подложка стекла.
   Библиотека PptxGenJS (MIT) лежит в assets/vendor и загружается по первому нажатию */
(function (root) {
  'use strict';
  const X = root.CVMSlide, IN = 96;
  let lib = null;
  const load = () => lib || (lib = new Promise((ok, no) => { if (root.PptxGenJS) { ok(); return; } const s = document.createElement('script'); s.src = 'assets/vendor/pptxgen.bundle.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('не загрузилась библиотека PowerPoint')); }; document.head.appendChild(s); }));
  const face = (w) => (w === 900 ? { fontFace: 'Beeline Sans Black' } : w === 500 ? { fontFace: 'Beeline Sans Medium' } : { fontFace: 'Beeline Sans', bold: w === 700 });
  const png = new Map();
  // svg в png: знаки и логотип
  const raster = (key, svg, w, h) => { if (!png.has(key)) png.set(key, new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); ok(c.toDataURL('image/png')); }; im.onerror = () => no(new Error('картинка ' + key)); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); })); return png.get(key); };
  const icon = (id, c) => raster('i-' + id + c, root.CVMIll.ink(id, 192, '#' + c).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 192, 192);
  // градиенты: PptxGenJS их не умеет, поэтому ставим цвет-метку и меняем ее в готовом файле
  const marks = new Map(), markOf = (g) => { const k = g.join(); if (!marks.has(k)) marks.set(k, { hex: 'A1B' + (0x100 + marks.size).toString(16).toUpperCase(), g }); return marks.get(k).hex; };
  const fillOf = (f, op) => (f && f.g ? { color: markOf(f.g) } : f ? { color: f, transparency: op == null ? 0 : Math.round((1 - op) * 100) } : { type: 'none' });
  const code = (d) => { const n = d.dec ? '#,##0.' + '0'.repeat(d.dec) : '#,##0', u = d.unit ? `"${d.unit}"` : ''; return d.plus ? `+${n}${u};\u2212${n}${u};0${u}` : n + u; };

  const dashed = new Set();
  const chart = (p, s, i) => {
    i.series.forEach((r) => { if (r.dash) dashed.add(r.name); });
    const C = p.ChartType || p.charts, one = i.series.length === 1, pos = { x: i.x / IN, y: i.y / IN, w: i.w / IN, h: i.h / IN };
    const data = i.series.map((r) => ({ name: r.name, labels: i.cats, values: r.vals }));
    const all = i.series.flatMap((r) => r.vals), st = i.type.indexOf('stack') === 0, hor = i.type === 'bar' || i.type === 'stackbar';
    if (i.type === 'donut') { s.addChart(i.hole === 1 ? C.pie : C.doughnut, data, { ...pos, holeSize: i.hole, chartColors: i.pc, dataBorder: { pt: 2, color: 'FFFFFF' }, showLegend: false, showLabel: false, showPercent: false, showValue: false, showTitle: false, layout: { x: .02, y: .02, w: .96, h: .96 } }); return; }
    const top = st ? Math.max(...i.cats.map((_, k) => i.series.reduce((a, r) => a + r.vals[k], 0))) : Math.max(...all, 0);
    const o = { ...pos, showLegend: false, showTitle: false, valAxisHidden: true, valAxisLineShow: false, valGridLine: i.gridOn ? { color: i.grid, size: .75 } : { style: 'none' }, catGridLine: { style: 'none' }, catAxisLabelFontFace: 'Beeline Sans', catAxisLabelFontSize: Math.round(i.fs * .75), catAxisLabelColor: hor ? i.ink : i.sub, catAxisLineShow: !hor, catAxisLabelPos: 'low', valAxisMinVal: i.min || Math.min(0, Math.floor(Math.min(...all) * 1.2)), valAxisMaxVal: i.max || Math.ceil(top * 1.12), dataLabelFontFace: 'Beeline Sans', dataLabelFontBold: true, dataLabelFontSize: Math.round(i.fs * .75), dataLabelColor: st ? '141414' : i.ink, dataLabelFormatCode: code(i), chartColors: one && i.pc ? i.pc : i.series.map((r) => r.c) };
    if (i.step > 1) o.catAxisLabelFrequency = i.step;
    if (i.type === 'line' || i.type === 'area') {
      if (i.type === 'line') s.addChart(C.line, data, { ...o, lineSize: 4, lineDataSymbol: 'circle', lineDataSymbolSize: 8, showValue: true, dataLabelPosition: 't' });
      else s.addChart(C.area, data, { ...o, chartColorsOpacity: 55, showValue: false });
    } else s.addChart(C.bar, data, { ...o, barDir: hor ? 'bar' : 'col', barGrouping: st ? 'stacked' : 'clustered', barGapWidthPct: Math.round((1 / (i.bw || .62) - 1) * 100), showValue: i.labels !== false, dataLabelPosition: st ? 'ctr' : 'outEnd', catAxisOrientation: hor ? 'maxMin' : 'minMax' });
  };

  const slide = async (p, S, master, n) => {
    const s = p.addSlide({ masterName: master });
    for (const i of S.items) {
      const b = { x: i.x / IN, y: i.y / IN, w: i.w / IN, h: i.h / IN };
      if (i.k === 'rect' || i.k === 'oval') {
        if (i.glass) { const f = await X.frostImg(S, i); if (f) s.addImage({ data: f, ...b }); }
        const o = { ...b, fill: fillOf(i.fill, i.op) };
        if (i.line) o.line = { color: i.line.c, width: 1.1, transparency: Math.round((1 - (i.line.a == null ? 1 : i.line.a)) * 100) };
        if (i.k === 'rect' && i.r) o.rectRadius = Math.min(i.r, i.w / 2, i.h / 2) / IN;
        s.addShape(i.k === 'oval' ? 'ellipse' : i.r ? 'roundRect' : 'rect', o);
      } else if (i.k === 'text') {
        const t = i.num ? String(n) : i.t, pad = i.one ? 0 : 4;
        s.addText(t, { ...b, w: (i.w + pad) / IN, margin: 0, fontSize: Math.round(i.s * 7.5) / 10, color: i.c, align: { l: 'left', c: 'center', r: 'right' }[i.a], valign: i.v === 'm' ? 'middle' : 'top', charSpacing: X.ls(i.s) * i.s * .75, lineSpacingMultiple: Math.round(i.lh / 1.085 * 100) / 100, wrap: !i.one, fit: 'none', lang: 'ru-RU', ...face(i.fw) });
      } else if (i.k === 'img') {
        if (i.key === 'orb') s.addImage({ data: X.orbImg(i.kind).data, ...b });
        else s.addImage({ data: await raster(i.key, await (await fetch(X.LOGO[i.key])).text(), ...(i.key === 'ball' ? [1200, 1200] : [888, 136])), ...b });
      } else if (i.k === 'icon') s.addImage({ data: await icon(i.id, i.c), ...b });
      else if (i.k === 'line') s.addShape('line', { x: Math.min(i.x1, i.x2) / IN, y: Math.min(i.y1, i.y2) / IN, w: Math.abs(i.x1 - i.x2) / IN, h: Math.abs(i.y1 - i.y2) / IN, flipH: i.x2 < i.x1, flipV: i.y2 < i.y1, line: { color: i.c, width: i.lw * .75, dashType: i.dash ? 'sysDot' : 'solid', endArrowType: i.arrow ? 'triangle' : 'none' } });
      else if (i.k === 'poly') { const xs = i.pts.map((q) => q[0]), ys = i.pts.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys); s.addShape('custGeom', { x: x / IN, y: y / IN, w: (Math.max(...xs) - x) / IN, h: (Math.max(...ys) - y) / IN, fill: fillOf(i.fill, i.op), points: [...i.pts.map((q, k) => ({ x: (q[0] - x) / IN, y: (q[1] - y) / IN, moveTo: k === 0 })), { close: true }] }); }
      else if (i.k === 'chart') { X.html(S); chart(p, s, i); }
      else if (i.k === 'table') {
        const bd = (c) => [{ type: 'none' }, { type: 'none' }, c ? { type: 'solid', pt: .75, color: i.line } : { type: 'none' }, { type: 'none' }], al = { r: 'right', c: 'center' }, m = [0, i.p / IN, 0, i.p / IN];
        const rows = i.R.map((r, j) => r.map((c, k) => ({ text: (c.good != null ? (/^[−-]/.test(c.t) ? '▼ ' : '▲ ') : '') + c.t, options: { align: al[i.C[k].a] || 'left', valign: 'middle', fontSize: i.fs * .75, color: c.c || (c.good === 1 ? i.goodC : c.good === 0 ? i.badC : i.ink), border: bd(j < i.R.length - 1), margin: m, fill: c.fill ? { color: c.fill } : undefined, ...face(c.b || c.good != null ? 700 : 400) } })));
        if (i.hh) rows.unshift(i.C.map((c) => ({ text: c.t || '', options: { align: al[c.a] || 'left', valign: 'middle', fontSize: i.hs * .75, color: i.sub, border: bd(1), margin: m, ...face(500) } })));
        s.addTable(rows, { ...b, colW: i.W.map((w) => w / IN), rowH: [...(i.hh ? [i.hh / IN] : []), ...i.R.map(() => i.rh / IN)] });
      }
    }
  };

  // после сборки: градиенты вместо меток и по одной копии каждой картинки
  const post = async (buf) => {
    const zip = await root.JSZip.loadAsync(buf), seen = new Map(), to = {};
    for (const f of Object.keys(zip.files).filter((n) => /^ppt\/media\/./.test(n))) { const d = await zip.file(f).async('base64'); if (seen.has(d)) { to[f.slice(10)] = seen.get(d); zip.remove(f); } else seen.set(d, f.slice(10)); }
    const by = {}; marks.forEach((m) => { by[m.hex] = m.g; });
    for (const f of Object.keys(zip.files)) {
      if (/^ppt\/(slides|slideLayouts|slideMasters)\/_rels\/.*\.rels$/.test(f)) { const t = await zip.file(f).async('string'), r = t.replace(/\.\.\/media\/([^"]+)/g, (a, n) => (to[n] ? '../media/' + to[n] : a)); if (r !== t) zip.file(f, r); }
      // у линий подписаны только концы, прошлый период пунктиром
      if (/^ppt\/charts\/chart\d+\.xml$/.test(f)) {
        const t = await zip.file(f).async('string'); if (t.indexOf('<c:lineChart>') < 0) continue;
        zip.file(f, t.replace(/<c:showVal val="1"\/>/g, '<c:showVal val="0"/>').replace(/<c:ser>[\s\S]*?<\/c:ser>/g, (ser) => {
          const nm = (ser.match(/<c:tx>[\s\S]*?<c:v>([^<]*)/) || [])[1];
          if (dashed.has(nm)) return ser.replace(/<a:prstDash val="solid"\/>/, '<a:prstDash val="sysDash"/>').replace(/<c:symbol val="circle"\/>\s*<c:size val="\d+"\/>/, '<c:symbol val="none"/>');
          const cnt = Number((ser.match(/<c:val>[\s\S]*?<c:ptCount val="(\d+)"/) || [])[1] || 0);
          return ser.replace(/<c:dLbls>(<c:numFmt[^>]*\/>)(<c:txPr>[\s\S]*?<\/c:txPr>)/, (a, nf, tx) => '<c:dLbls>' + [0, cnt - 1].map((k) => `<c:dLbl><c:idx val="${k}"/>${nf}<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>${tx}<c:dLblPos val="t"/><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbl>`).join('') + nf + tx);
        }));
      }
      if (/^ppt\/slides\/slide\d+\.xml$/.test(f)) { const t = await zip.file(f).async('string'); zip.file(f, t.replace(/<a:solidFill><a:srgbClr val="(A1B[0-9A-F]{3})"(?:\/>|>.*?<\/a:srgbClr>)<\/a:solidFill>/g, (a, h) => { const g = by[h]; if (!g) return a; const st = (p, c, o) => `<a:gs pos="${p}"><a:srgbClr val="${c}"><a:alpha val="${Math.round(o * 100000)}"/></a:srgbClr></a:gs>`; return `<a:gradFill rotWithShape="1"><a:gsLst>${st(0, g[0], g[1])}${st(100000, g[2], g[3])}</a:gsLst><a:lin ang="2700000" scaled="0"/></a:gradFill>`; })); }
    }
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  };

  // list: [{ L макет, theme, logo }], step(готово, всего)
  const make = async (list, fmt, step) => {
    await Promise.all([load(), X.ready]);
    const p = new root.PptxGenJS(), F = X.FORMATS[fmt], M = new Set();
    p.defineLayout({ name: 'CVM', width: F.w / IN, height: F.h / IN }); p.layout = 'CVM'; p.author = 'CVM B2B'; p.company = 'билайн бизнес'; p.title = 'Презентация CVM B2B'; p.theme = { headFontFace: 'Beeline Sans', bodyFontFace: 'Beeline Sans' }; p.lang = 'ru-RU';
    let n = 0;
    for (const q of list) {
      const S = root.CVMDeck.build(q.L, fmt, q.theme, q.logo), T = S.T, key = `${T.name} ${T.blobs.length ? S.v + 1 : ''}`.trim();
      if (!M.has(key)) { M.add(key); p.defineSlideMaster({ title: key, background: T.blobs.length ? { data: X.bgImg(T.id, fmt, S.v).data } : { color: T.base } }); }
      await slide(p, S, key, ++n);
      if (step) step(n, list.length);
      if (n % 8 === 0) await new Promise((r) => setTimeout(r));
    }
    return post(await p.write({ outputType: 'arraybuffer' }));
  };
  const pptx = async (list, fmt, name, step) => { const b = await make(list, fmt, step), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name + '.pptx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); };
  root.CVMExport = { make, pptx };
})(window);
