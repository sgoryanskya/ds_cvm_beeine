/* Дизайн-система CVM B2B · раздел «Письма» · выгрузка письма для рассылки
   Собирает архив как у верстальщиков (правила по 36 сверстанным письмам, декабрь 2026):
   cbm_n<кампания>-<вариант>-B2B-<название>.zip = index.html + плоская папка images/
   - каркас и <head> из реального письма (export-head.js), таблицы, обертки для Outlook на 640
   - карточки #FEFEFE (в темном письме #010101) со скруглением 15, текст 580, между карточками 10
   - шапка: логотип PNG и картинка 640×64 для Outlook, подвал: соцсети 36, слоган, дисклеймер и юридический блок
   - кнопка в двух версиях: VML для Outlook и ссылка .mainbutton
   - ссылки {clickrate:…} с UTM, служебные {minorclick:…}, {unsubscribe}, {messageopened}
   - SVG-иконки переводятся в PNG ×4, картинки копируются в images/ с именами по номеру кампании
   Блоки дизайн-системы сверстаны на div и flex: конвертер читает их вычисленные стили в браузере
   и переводит flex и grid в таблицы, списки в таблицы с маркером, плашки в ячейки */
(function () {
  'use strict';
  const HEAD = window.CVMExportHead || '';
  const EXP = 'assets/export/';
  const SVGNS = 'http://www.w3.org/2000/svg';

  // ---------- мелочи ----------
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const px = (v) => parseFloat(v) || 0;
  const hex = (c) => {
    const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    if (m[4] !== undefined && +m[4] === 0) return null;
    return '#' + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  // цвета как в сверстанных письмах: белый #FEFEFE и черный #010101 почта не инвертирует, текст #282828
  const BG = { '#FFFFFF': '#FEFEFE', '#000000': '#010101' };
  const INK = { '#141414': '#282828' };
  const bg = (cs) => { const h = hex(cs.backgroundColor); return h ? BG[h] || h : null; };
  const ink = (cs) => { const h = hex(cs.color) || '#282828'; return INK[h] || h; };
  const font = (cs) => (/beeline/i.test(cs.fontFamily) ? "'BeelineSans',Arial,sans-serif" : 'Arial,sans-serif');
  const typo = (cs) => `font-family:${font(cs)};font-size:${px(cs.fontSize)}px;line-height:${cs.lineHeight === 'normal' ? Math.round(px(cs.fontSize) * 1.3) + 'px' : cs.lineHeight};color:${ink(cs)};font-weight:${+cs.fontWeight >= 600 ? 'bold' : 'normal'};mso-line-height-rule:exactly;`;
  const spacer = (h) => `<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0"><tr><td height="${h}" style="height:${h}px;font-size:${h}px;line-height:${h}px;">&nbsp;</td></tr></table>`;
  const T = (attrs, inner) => `<table role="presentation" border="0" cellspacing="0" cellpadding="0"${attrs ? ' ' + attrs : ''}>${inner}</table>`;
  const vis = (el, cs) => cs.display !== 'none' && cs.visibility !== 'hidden' && cs.position !== 'absolute' && cs.position !== 'fixed';

  // висячие предлоги и союзы склеиваем со следующим словом, как в верстке
  const PREP = 'в|во|и|а|с|со|к|ко|о|об|обо|от|до|на|по|за|из|у|не|но|для|при|без|под|над|про|или|что|как';
  const RE_PREP = new RegExp(`(^|[\\s(«„"])((?:${PREP}))\\s+([^\\s<]+)`, 'gi');
  const text = (t) => esc(t.replace(/\s+/g, ' ')).replace(RE_PREP, (m, a, b, c) => `${a}<span style="white-space:nowrap;">${b}&nbsp;${c}</span>`);

  // ---------- ссылки ----------
  const link = (o, term) => {
    const u = (o.url || 'https://beeline.ru/business/').trim();
    const q = [`utm_source=${o.source || 'cvm'}`, 'utm_medium=email', `utm_campaign=${o.utm || 'campaign'}`, 'utm_content=${Подмеханика}', `utm_term=${term}`, 'camp=${Номер_кампании}'].join('&');
    return `{clickrate:${u}${u.includes('?') ? '&' : '?'}${q}}`;
  };
  const minor = (u) => `{minorclick:${u}}`;

  // ---------- конвертер ----------
  function Conv(opt) {
    this.o = opt;
    this.files = [];        // { name, src } или { name, svg, w, h }
    this.warn = new Set();
    this.btn = 0; this.pic = 0; this.ico = 0;
    this.byUrl = {};
  }

  Conv.prototype.image = function (el, w, h) {
    const src = el.getAttribute('src');
    const url = new URL(src, location.href).href;
    // снимок на белом поверх цветной плашки: почта не умеет накладывать, поэтому цвет плашки вписываем в саму картинку
    if (getComputedStyle(el).mixBlendMode === 'multiply') {
      let p = el.parentElement, c = null;
      while (p && !(c = bg(getComputedStyle(p)))) p = p.parentElement;
      if (c && c !== '#FFFFFF') {
        const key = url + c;
        if (!this.byUrl[key]) { this.byUrl[key] = `picture_n${this.o.camp || '000000'}-${++this.pic}.jpg`; this.files.push({ name: this.byUrl[key], src: url, mul: c }); }
        return this.byUrl[key];
      }
    }
    if (this.byUrl[url]) return this.byUrl[url];
    const c = this.o.camp || '000000';
    // логотип дизайн-системы в SVG меняем на PNG из сверстанных писем
    const lg = /logo-light\.svg/.test(src) ? 'logo_160726.png' : /logo-dark\.svg/.test(src) ? 'logo_n161830.png' : '';
    if (lg) { this.files.push({ name: lg, src: new URL(EXP + lg, location.href).href }); return (this.byUrl[url] = lg); }
    // 3D-знаки приходят строкой data:image/svg, их тоже переводим в PNG
    const ext = /^data:image\/svg/.test(src) ? 'svg' : (src.split('?')[0].match(/\.(\w+)$/) || [, 'png'])[1].toLowerCase();
    let name;
    if (ext === 'svg') { name = `ico_n${c}-${++this.ico}.png`; this.files.push({ name, src: url, w, h, raster: true }); }
    else if (w >= 600) { name = this.pic === 0 && !this.hero ? `picture_n${c}.${ext}` : `picture_n${c}-${++this.pic}.${ext}`; if (!this.hero) this.hero = true; this.files.push({ name, src: url }); }
    else { name = `picture_n${c}-${++this.pic}.${ext}`; this.files.push({ name, src: url }); }
    return (this.byUrl[url] = name);
  };

  Conv.prototype.svg = function (el, w, h) {
    const c = el.cloneNode(true);
    // цвета из переменных и currentColor переносим в атрибуты, иначе картинка выйдет черной
    const a = [el].concat(Array.from(el.querySelectorAll('*'))), b = [c].concat(Array.from(c.querySelectorAll('*')));
    a.forEach((n, i) => {
      const cs = getComputedStyle(n);
      ['fill', 'stroke', 'stroke-width', 'opacity'].forEach((p) => { const v = cs.getPropertyValue(p); if (v) b[i].style.setProperty(p, v); });
    });
    c.setAttribute('xmlns', SVGNS);
    c.setAttribute('width', w); c.setAttribute('height', h);
    c.removeAttribute('class');
    const name = `ico_n${this.o.camp || '000000'}-${++this.ico}.png`;
    this.files.push({ name, svg: new XMLSerializer().serializeToString(c), w, h });
    return name;
  };

  // кнопка: VML для Outlook и ссылка для остальных
  Conv.prototype.button = function (el, cs) {
    const r = el.getBoundingClientRect();
    const w = Math.round(r.width), h = Math.round(r.height);
    const fill = bg(cs) || '#FFC800', col = ink(cs) === '#282828' ? '#000000' : ink(cs);
    const fs = px(cs.fontSize), rad = px(cs.borderTopLeftRadius);
    const t = esc(Array.from(el.childNodes).map((k) => k.textContent.trim()).filter(Boolean).join(' '));
    // контурная кнопка: рамка внутри той же высоты
    const bw = cs.borderTopStyle !== 'none' ? Math.round(px(cs.borderTopWidth)) : 0, bc = hex(cs.borderTopColor) || '#FFC800';
    const n = ++this.btn;
    const href = link(this.o, n === 1 ? 'but' : 'but' + n);
    const cls = fill === '#FFC800' ? 'mainbutton' : 'secondbutton';
    return `<div><!--[if mso]>
<v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${href}" style="height:${h}px;v-text-anchor:middle;width:${w}px;" arcsize="${Math.round(rad / h * 100)}%" ${bw ? `strokecolor="${bc}" strokeweight="${bw}px"` : 'stroke="f"'} fillcolor="${fill}">
<w:anchorlock/>
<center style="color:${col};font-family:Arial,sans-serif;font-size:${fs}px;line-height:${fs}px;font-weight:normal;text-align:center;"><span class="keep-black">${t}</span></center>
</v:roundrect>
<![endif]--><!--[if !mso]><!-- --><a href="${href}" target="_blank" style="background:${fill};background-color:${fill};border-radius:${rad}px;${bw ? `border:${bw}px solid ${bc};box-sizing:border-box;` : ''}color:${col};display:inline-block;font-family:${font(cs)};font-size:${fs}px;font-weight:normal;line-height:${h - bw * 2}px;text-align:center;text-decoration:none;width:${w}px;-webkit-text-size-adjust:none;" class="${cls}">${t}</a><!--<![endif]--></div>`;
  };

  const isButton = (el, cs) => el.tagName === 'A' && bg(cs) && px(cs.height) >= 30 && /block|flex/.test(cs.display);
  const INLINE = /^(B|STRONG|I|EM|SPAN|U|S|SUP|SUB|SMALL|BR|A|CODE|MARK|ABBR|TIME)$/;
  const isInline = (el, cs) => cs.display === 'inline' || (INLINE.test(el.tagName) && /^inline/.test(cs.display) && !bg(cs) && !px(cs.borderTopWidth));

  // строчные элементы: стиль пишем, только если он отличается от родителя
  Conv.prototype.inline = function (el, cs, pcs) {
    if (el.tagName === 'BR') return '<br>';
    const st = [];
    if (ink(cs) !== ink(pcs) || el.tagName === 'A') st.push(`color:${ink(cs)}`);
    if (cs.fontWeight !== pcs.fontWeight) st.push(`font-weight:${+cs.fontWeight >= 600 ? 'bold' : 'normal'}`);
    if (cs.fontSize !== pcs.fontSize) st.push(`font-size:${px(cs.fontSize)}px`);
    if (cs.fontStyle !== pcs.fontStyle) st.push(`font-style:${cs.fontStyle}`);
    const td = cs.textDecorationLine;
    if (td !== pcs.textDecorationLine || el.tagName === 'A') st.push(`text-decoration:${td === 'none' ? 'none' : td}`);
    if (cs.whiteSpace === 'nowrap') st.push('white-space:nowrap');
    if (px(cs.borderBottomWidth) && cs.borderBottomStyle !== 'none') st.push(`border-bottom:${Math.round(px(cs.borderBottomWidth))}px ${cs.borderBottomStyle} ${hex(cs.borderBottomColor)};padding-bottom:${Math.round(px(cs.paddingBottom))}px`);
    if (bg(cs) && bg(cs) !== bg(pcs)) st.push(`background:${bg(cs)};padding:${Math.round(px(cs.paddingTop))}px ${Math.round(px(cs.paddingRight))}px;border-radius:${Math.round(px(cs.borderTopLeftRadius))}px`);
    if (cs.verticalAlign === 'super') st.push('vertical-align:super;font-size:11px;line-height:0');
    const inner = this.kids(el, cs);
    const s = st.length ? ` style="${st.join(';')};"` : '';
    if (el.tagName === 'A') {
      const t = el.textContent.trim().toLowerCase();
      const href = /отказ|отпис/.test(t) ? '{unsubscribe}' : /^[\w.-]+\.(ru|com|рф)$/.test(t) ? minor('https://' + t) : link(this.o, 'link');
      return `<a href="${href}" target="_blank"${s}>${inner}</a>`;
    }
    const tag = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', SUP: 'sup', U: 'u', S: 's' }[el.tagName] || 'span';
    return `<${tag}${s}>${inner}</${tag}>`;
  };

  Conv.prototype.kids = function (el, cs) {
    let out = '';
    el.childNodes.forEach((n) => {
      if (n.nodeType === 3) { if (n.nodeValue.trim() || /\s/.test(n.nodeValue)) out += text(n.nodeValue); return; }
      if (n.nodeType !== 1) return;
      out += this.block(n, cs);
    });
    return out;
  };

  // блок со стилями: если есть фон, рамка или поля, делаем ячейку таблицы
  Conv.prototype.box = function (el, cs, inner, padOv) {
    const b = bg(cs), bw = px(cs.borderTopWidth), bc = hex(cs.borderTopColor) || '#DDDDDD';
    const pad = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map((v) => Math.round(px(v)) + 'px').join(' ');
    const rad = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map((v) => Math.round(px(v)) + 'px').join(' ');
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map((s) => (px(cs[`border${s}Width`]) && cs[`border${s}Style`] !== 'none' ? `border-${s.toLowerCase()}:${Math.round(px(cs[`border${s}Width`]))}px ${cs[`border${s}Style`]} ${hex(cs[`border${s}Color`]) || bc};` : '')).join('');
    const hasBox = b || bw || sides || pad !== '0px 0px 0px 0px';
    const r = el.getBoundingClientRect(), pr = el.parentElement.getBoundingClientRect();
    const pcs = getComputedStyle(el.parentElement);
    const pw = pr.width - px(pcs.paddingLeft) - px(pcs.paddingRight);
    const full = r.width >= pw - 1;
    const al = cs.textAlign === 'center' ? 'center' : cs.textAlign === 'right' ? 'right' : 'left';
    if (!hasBox && full) return `<div style="text-align:${al};">${inner}</div>`;
    const center = !full && Math.abs(px(cs.marginLeft) - px(cs.marginRight)) < 1 && px(cs.marginLeft) > 0;
    // узкий блок: ширина по макету, но не шире экрана телефона
    const w = full ? 'width="100%"' : `width="100%"`;
    // маленькая фигура (кружок с инициалами, номер шага, капсула): размер как в макете, текст по центру
    if (!full && (b || bw || sides) && r.height <= 160 && (r.width <= 160 || /^inline/.test(cs.display))) {
      const cw = Math.round(r.width - px(cs.paddingLeft) - px(cs.paddingRight) - px(cs.borderLeftWidth) - px(cs.borderRightWidth));
      const ch = Math.round(r.height - px(cs.paddingTop) - px(cs.paddingBottom) - px(cs.borderTopWidth) - px(cs.borderBottomWidth));
      const tal = /center/.test(cs.justifyContent) || cs.textAlign === 'center' || /flex/.test(cs.display) ? 'center' : al;
      return T(`${center || /center/.test(pcs.textAlign) ? 'align="center"' : ''}`,
        `<tr><td align="${tal}" valign="middle" width="${cw}" height="${ch}"${b ? ` bgcolor="${b}"` : ''} style="width:${cw}px;height:${ch}px;${b ? `background:${b};` : ''}${sides}${rad !== '0px 0px 0px 0px' ? `border-radius:${rad};` : ''}padding:${pad};${typo(cs)}text-align:${tal};white-space:nowrap;">${inner}</td></tr>`);
    }
    return T(`${w}${center ? ' align="center"' : ''}${full ? '' : ` style="max-width:${Math.round(r.width)}px;"`}`,
      `<tr><td align="${al}" valign="top"${b ? ` bgcolor="${b}"` : ''} style="${b ? `background:${b};` : ''}${sides}${rad !== '0px 0px 0px 0px' ? `border-radius:${rad};` : ''}padding:${padOv || pad};${typo(cs)}text-align:${al};">${inner}</td></tr>`);
  };

  // flex в строку: ячейки таблицы, gap становится полем слева
  // дети flex и grid вместе с текстом без тега: текст тоже становится ячейкой
  const items = (el) => Array.from(el.childNodes).filter((k) => (k.nodeType === 3 ? k.nodeValue.trim() : k.nodeType === 1 && vis(k, getComputedStyle(k))));
  Conv.prototype.item = function (k, cs) {
    return k.nodeType === 3 ? `<p style="padding:0;Margin:0;${typo(cs)}">${text(k.nodeValue)}</p>` : this.block(k, cs);
  };
  Conv.prototype.flexRow = function (el, cs) {
    const kids = items(el);
    // flex с переносом в несколько строк (капсулы, теги): элементы встают в строку и переносятся сами
    const tops = new Set(kids.filter((k) => k.nodeType === 1).map((k) => Math.round(k.getBoundingClientRect().top)));
    if (cs.flexWrap === 'wrap' && tops.size > 1) {
      const cg = Math.round(px(cs.columnGap)), rg = Math.round(px(cs.rowGap));
      const al = /center/.test(cs.justifyContent) ? 'center' : 'left';
      return `<div style="text-align:${al};font-size:0;line-height:0;">${kids.map((k) => `<div style="display:inline-block;vertical-align:top;Margin:0 ${Math.round(cg / 2)}px ${rg}px;">${this.item(k, cs)}</div>`).join('')}</div>`;
    }
    const gap = Math.round(px(cs.columnGap));
    const va = /center/.test(cs.alignItems) ? 'middle' : /end/.test(cs.alignItems) ? 'bottom' : 'top';
    const r = el.getBoundingClientRect(), pr = el.parentElement.getBoundingClientRect();
    const pcs = getComputedStyle(el.parentElement);
    const full = r.width >= pr.width - px(pcs.paddingLeft) - px(pcs.paddingRight) - 1;
    // строку из широких колонок (фото и текст, цифры) на телефоне ставим столбиком, иконку с текстом оставляем рядом
    const widths = kids.map((k) => (k.nodeType === 3 ? 999 : k.getBoundingClientRect().width));
    const stack = full && kids.length > 1 && Math.min.apply(null, widths) >= 110 && r.width >= 400;
    const tds = kids.map((k, i) => {
      const text1 = k.nodeType === 3;
      const grow = text1 || +getComputedStyle(k).flexGrow > 0;
      // ширину фиксируем только у иконок, кружков и картинок: ширина текста посчитана по Beeline Sans, в почте Arial шире,
      // и ячейка по тексту переносит слова раньше времени. Текстовой ячейке таблица сама даст место
      const textual = !text1 && !k.querySelector('img,svg') && k.textContent.trim().length > 3;
      const w = grow || textual ? '' : ` width="${Math.round(k.getBoundingClientRect().width)}"`;
      return `<td${stack ? ' class="col-stack"' : ''} valign="${va}"${w} style="${i && gap ? `padding-left:${gap}px;` : ''}${typo(cs)}">${this.item(k, cs)}</td>`;
    }).join('');
    const center = /center/.test(cs.justifyContent);
    const inner = `<tr>${tds}</tr>`;
    if (center) return T('align="center"', inner);
    return T(full && kids.some((k) => k.nodeType === 3 || +getComputedStyle(k).flexGrow > 0) ? 'width="100%"' : '', inner);
  };

  // grid и пары карточек: строки по числу колонок, на телефоне колонки встают друг под друга
  Conv.prototype.grid = function (el, cs) {
    const kids = Array.from(el.children).filter((k) => vis(k, getComputedStyle(k)));
    const cols = Math.max(1, cs.gridTemplateColumns.split(/\s+(?![^(]*\))/).filter(Boolean).length);
    const cg = Math.round(px(cs.columnGap)), rg = Math.round(px(cs.rowGap));
    let rows = '';
    for (let i = 0; i < kids.length; i += cols) {
      const tds = kids.slice(i, i + cols).map((k, j) => `<td class="col-stack" valign="top" width="${Math.floor(100 / cols)}%" style="width:${Math.floor(100 / cols)}%;${j && cg ? `padding-left:${cg}px;` : ''}${typo(cs)}">${this.block(k, cs)}</td>`).join('');
      if (i && rg) rows += `<tr><td colspan="${cols}" height="${rg}" style="height:${rg}px;font-size:${rg}px;line-height:${rg}px;">&nbsp;</td></tr>`;
      rows += `<tr>${tds}</tr>`;
    }
    return T('width="100%"', rows);
  };

  // список: таблица на пункт, маркер в своей ячейке
  Conv.prototype.list = function (el, cs) {
    const all = Array.from(el.children).filter((k) => k.tagName === 'LI' && vis(k, getComputedStyle(k)));
    // список в колонки (columns: 2): делим пункты поровну, колонки рядом, на телефоне друг под другом
    const cc = parseInt(cs.columnCount, 10);
    if (cc > 1 && all.length > 1) {
      const per = Math.ceil(all.length / cc), cg = Math.round(px(cs.columnGap)) || 20;
      const tds = Array.from({ length: cc }, (_, j) => `<td class="col-stack" valign="top" width="${Math.floor(100 / cc)}%" style="width:${Math.floor(100 / cc)}%;${j ? `padding-left:${cg}px;` : ''}">${this.listItems(el, cs, all.slice(j * per, j * per + per), j * per)}</td>`).join('');
      return T('width="100%"', `<tr>${tds}</tr>`);
    }
    return this.listItems(el, cs, all, 0);
  };
  Conv.prototype.listItems = function (el, cs, lis, base) {
    const ol = el.tagName === 'OL';
    const gapY = Math.round(px(cs.rowGap)) || 0;
    return lis.map((li, i) => {
      const lc = getComputedStyle(li);
      const mb = Math.round(px(lc.marginBottom)) || (i < lis.length - 1 ? Math.round(px(getComputedStyle(lis[i + 1]).marginTop)) : 0) || gapY;
      const boxed = !!(bg(lc) || px(lc.borderTopWidth) || px(lc.borderLeftWidth));
      if (/flex|grid/.test(lc.display)) return this.block(li, cs) + (gapY && !px(lc.marginBottom) && i < lis.length - 1 ? spacer(gapY) : '');
      const ps = getComputedStyle(li, '::before');
      const pc = ps.content;
      const lst = lc.listStyleType;
      let mark = lst === 'none' ? '' : ol || /decimal/.test(lst) ? `${base + i + 1}.` : '&bull;', mcol = ink(lc);
      if (pc && pc !== 'none' && pc !== 'normal') {
        const m = pc.match(/^"(.*)"$/);
        if (m && m[1].trim()) mark = esc(m[1]);
        else if (/counter/.test(pc)) mark = `${base + i + 1}`;
        else if (bg(ps) || px(ps.width)) mark = '&bull;';
        const pb = bg(ps); if (pb) mcol = pb; else if (hex(ps.color)) mcol = ink(ps);
      }
      const after = i < lis.length - 1 && mb ? mb : 0;
      if (boxed) {
        // пункт на плашке: плашка ячейкой, маркер внутри на месте отступа слева
        const pl = Math.round(px(lc.paddingLeft));
        const mw = mark ? Math.max(16, Math.min(pl - 8, 24)) : 0;
        const inner = mark ? T('width="100%"', `<tr><td width="${mw}" align="left" valign="top" class="bull" style="${typo(lc)}color:${mcol};">${mark}</td><td align="left" valign="top" style="${typo(lc)}">${this.kids(li, lc)}</td></tr>`) : this.kids(li, lc);
        const padOv = mark ? [lc.paddingTop, lc.paddingRight, lc.paddingBottom].map((v) => Math.round(px(v)) + 'px').join(' ') + ` ${Math.max(0, pl - mw)}px` : '';
        return this.box(li, lc, inner, padOv) + (after ? spacer(after) : '');
      }
      if (!mark) return T('width="100%"', `<tr><td align="left" valign="top" style="${typo(lc)}${after ? `padding-bottom:${after}px;` : ''}">${this.kids(li, lc)}</td></tr>`);
      const mw = Math.max(20, Math.round(px(lc.paddingLeft)) || 20);
      const pad = after ? `padding-bottom:${after}px;` : '';
      return T('width="100%"', `<tr><td width="${mw}" align="left" valign="top" class="bull" style="${typo(lc)}color:${mcol};${pad}">${mark}</td><td align="left" valign="top" style="${typo(lc)}${pad}">${this.kids(li, lc)}</td></tr>`);
    }).join('');
  };

  // линия или фигура без текста: таблица с заливкой нужного размера (разделители, полосы прогресса)
  const shape = (w, h, fill, rad, align, border) => T(`${align ? `align="${align}" ` : ''}width="${w}" style="width:${w}px;"`,
    `<tr><td width="${w}" height="${h}" bgcolor="${fill || ''}" style="width:${w}px;height:${h}px;font-size:1px;line-height:1px;mso-line-height-rule:exactly;${fill ? `background:${fill};` : ''}${border || ''}${rad ? `border-radius:${rad}px;` : ''}">&nbsp;</td></tr>`);
  Conv.prototype.pseudo = function (el, cs, which) {
    const ps = getComputedStyle(el, which);
    const c = ps.content;
    if (!c || c === 'none' || c === 'normal' || ps.display === 'none') return '';
    if (ps.position === 'absolute' || ps.position === 'fixed') return '';
    const m = c.match(/^"(.*)"$/);
    const w = Math.round(px(ps.width)), h = Math.round(px(ps.height)) || Math.round(px(ps.borderTopWidth));
    const fill = bg(ps) || (px(ps.borderTopWidth) ? hex(ps.borderTopColor) : null);
    if (m && m[1].trim()) return '';
    if (!fill || !h) return '';
    const al = /center/.test(cs.textAlign) || Math.abs(px(ps.marginLeft) - px(ps.marginRight)) < 1 && px(ps.marginLeft) > 0 ? 'center' : '';
    const mt = Math.round(px(ps.marginTop)), mb = Math.round(px(ps.marginBottom));
    return (mt ? spacer(mt) : '') + shape(w || 580, h, fill, Math.round(px(ps.borderTopLeftRadius)), al) + (mb ? spacer(mb) : '');
  };

  // любой элемент как блок
  Conv.prototype.block = function (el, pcs) {
    const cs = getComputedStyle(el);
    if (!vis(el, cs)) return '';
    const pre = this.pseudo(el, cs, '::before'), post = this.pseudo(el, cs, '::after');
    const html = this.block0(el, cs, pcs);
    return pre || post ? pre + html + post : html;
  };
  Conv.prototype.block0 = function (el, cs, pcs) {
    const tag = el.tagName.toLowerCase();
    const r = el.getBoundingClientRect();
    if (el.namespaceURI === SVGNS) {
      const w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h) return '';
      return this.wrapMargins(el, cs, this.mid(cs, `<img src="images/${this.svg(el, w, h)}" width="${w}" height="${h}" alt="${esc(el.getAttribute('aria-label') || '')}" border="0" style="display:block;width:${w}px;height:${h}px;border:0;">`));
    }
    if (tag === 'img') {
      const w = Math.round(r.width), h = Math.round(r.height);
      const name = this.image(el, w, h);
      const im = `<img src="images/${name}" width="${w}" height="${h}" alt="${esc(el.alt || '')}" border="0" style="display:block;width:${w >= 300 ? '100%' : w + 'px'};max-width:${w >= 300 ? w + 'px' : '100%'};height:auto;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;">`;
      return this.wrapMargins(el, cs, w >= 600 ? `<a href="${link(this.o, 'img')}" target="_blank" style="outline:none;text-decoration:none;">${im}</a>` : this.mid(cs, im));
    }
    if (isButton(el, cs)) return this.wrapMargins(el, cs, this.button(el, cs));
    if ((tag === 'ul' || tag === 'ol') && !/flex|grid/.test(cs.display)) return this.wrapMargins(el, cs, this.list(el, cs));
    if (/flex/.test(cs.display)) {
      const html = cs.flexDirection.indexOf('column') === 0 ? this.column(el, cs) : this.flexRow(el, cs);
      return this.wrapMargins(el, cs, this.boxed(el, cs) ? this.box(el, cs, html) : html);
    }
    if (/grid/.test(cs.display)) return this.wrapMargins(el, cs, this.boxed(el, cs) ? this.box(el, cs, this.grid(el, cs)) : this.grid(el, cs));
    if (isInline(el, cs)) return this.inline(el, cs, pcs);
    // текстовый блок: одни строчные дети
    const textOnly = Array.from(el.childNodes).every((n) => n.nodeType === 3 || n.nodeType === 8 || (n.nodeType === 1 && isInline(n, getComputedStyle(n)) && !isButton(n, getComputedStyle(n))));
    if (textOnly && /^(p|h1|h2|h3|h4|div|dt|dd|span|figcaption|li|small|b|a|i)$/.test(tag) && el.textContent.trim()) {
      if (this.boxed(el, cs)) return this.wrapMargins(el, cs, this.box(el, cs, this.kids(el, cs)));
      const t = /^h[1-3]$/.test(tag) ? tag : 'p';
      const al = cs.textAlign === 'start' ? 'left' : cs.textAlign;
      const mw = cs.maxWidth !== 'none' ? `max-width:${cs.maxWidth};` : '';
      const mt = Math.round(px(cs.marginTop)), mbm = Math.round(px(cs.marginBottom));
      return `<${t} style="padding:0;Margin:${mt}px ${mw ? 'auto' : '0'} ${mbm}px;${mw}${typo(cs)}text-align:${al};">${this.kids(el, cs)}</${t}>`;
    }
    let inner = '';
    let prevMb = 0;
    Array.from(el.childNodes).forEach((n) => {
      if (n.nodeType === 3) { if (n.nodeValue.trim()) inner += `<p style="padding:0;Margin:0;${typo(cs)}">${text(n.nodeValue)}</p>`; return; }
      if (n.nodeType !== 1) return;
      inner += this.block(n, cs);
    });
    if (!inner) {
      // пустой блок с заливкой или рамкой: линия, полоса, точка
      const r2 = el.getBoundingClientRect(), fill = bg(cs);
      const bt = px(cs.borderTopWidth) && cs.borderTopStyle !== 'none' ? `border-top:${Math.round(px(cs.borderTopWidth))}px ${cs.borderTopStyle} ${hex(cs.borderTopColor)};` : '';
      if (!(fill || bt) || r2.width < 1 || r2.height < 1) return '';
      const al = Math.abs(px(cs.marginLeft) - px(cs.marginRight)) < 1 && px(cs.marginLeft) > 0 ? 'center' : '';
      return this.wrapMargins(el, cs, shape(Math.round(r2.width), Math.max(1, Math.round(r2.height) - (bt ? Math.round(px(cs.borderTopWidth)) : 0)), fill, Math.round(px(cs.borderTopLeftRadius)), al, bt));
    }
    return this.wrapMargins(el, cs, this.box(el, cs, inner));
  };

  // картинка или иконка с автоматическими полями по бокам стоит по центру
  Conv.prototype.mid = (cs, html) => (px(cs.marginLeft) > 0 && Math.abs(px(cs.marginLeft) - px(cs.marginRight)) < 1 ? T('align="center"', `<tr><td align="center">${html}</td></tr>`) : html);

  Conv.prototype.boxed = (el, cs) => !!(bg(cs) || px(cs.borderTopWidth) || px(cs.borderLeftWidth) || px(cs.paddingTop) || px(cs.paddingLeft) || px(cs.paddingBottom));

  // flex в столбец: дети друг под другом, gap распорками
  Conv.prototype.column = function (el, cs) {
    const kids = items(el);
    const gap = Math.round(px(cs.rowGap));
    const al = /center/.test(cs.alignItems) ? 'center' : 'left';
    return kids.map((k, i) => (i && gap ? spacer(gap) : '') + `<div style="text-align:${al};">${k.nodeType === 3 ? this.item(k, cs) : al === 'center' ? this.centered(k, cs) : this.block(k, cs)}</div>`).join('');
  };
  Conv.prototype.centered = function (k, cs) {
    const h = this.block(k, cs);
    if (/^<img[^>]*>$/.test(h)) return T('align="center"', `<tr><td align="center">${h}</td></tr>`);
    return /^<table(?![^>]*align=)/.test(h) ? h.replace('<table', '<table align="center"') : h;
  };

  // внешние отступы блока: распорки сверху и снизу
  Conv.prototype.wrapMargins = function (el, cs, html) {
    const mt = Math.round(px(cs.marginTop)), mb = Math.round(px(cs.marginBottom));
    return (mt > 0 ? spacer(mt) : '') + html + (mb > 0 ? spacer(mb) : '');
  };

  // ---------- письмо ----------
  Conv.prototype.header = function (el) {
    const dk = this.o.theme === 'dk';
    const logo = dk ? 'logo_n161830.png' : 'logo_160726.png', head = dk ? 'header_n161830.jpg' : 'header_160726.jpg', back = dk ? 'bg_n70005.jpg' : 'white_bg.jpg';
    [logo, head, back].forEach((n) => this.files.push({ name: n, src: new URL(EXP + n, location.href).href }));
    if (el.querySelector('.m-plogo')) this.warn.add('Логотип партнера в шапке не выгружается: добавьте его в верстке');
    const href = minor('https://beeline.ru/business/main/');
    const c = dk ? '#010101' : '#FEFEFE';
    return `<tr><td height="64" align="center" valign="middle" background="images/${back}" bgcolor="${c}" style="padding:0;font-size:16px;line-height:16px;background-color:${c};border-radius:15px 15px 0 0;" class="header">
<!--[if !mso]><!-- --><a href="${href}" target="_blank" rel="noopener" style="outline:none;text-decoration:none;color:#282828;"><img src="images/${logo}" width="222" height="34" border="0" alt="билайн бизнес" title="билайн бизнес" style="width:222px;height:34px;display:block;"></a><!--<![endif]-->
<!--[if mso]><a href="${href}" target="_blank" rel="noopener" style="outline:none;text-decoration:none;color:#282828;"><img src="images/${head}" width="640" height="64" border="0" alt="билайн бизнес" title="билайн бизнес" style="width:640px;height:64px;display:block;"></a><![endif]-->
</td></tr>`;
  };

  // карточка: таблица 640 со скруглением, внутри поля 20 и колонка 580
  Conv.prototype.card = function (el) {
    const cs = getComputedStyle(el);
    const c = bg(cs) || (this.o.theme === 'dk' ? '#010101' : '#FEFEFE');
    const kids = Array.from(el.children).filter((k) => vis(k, getComputedStyle(k)));
    const rows = kids.map((k, i) => {
      if (k.classList.contains('m-head')) return this.header(k);
      const kc = getComputedStyle(k);
      const last = i === kids.length - 1, first = i === 0;
      const rad = `border-radius:${first ? '15px 15px' : '0 0'} ${last ? '15px 15px' : '0 0'};`;
      const own = bg(kc) || c;
      if (k.classList.contains('m-hero')) {
        const img = k.querySelector('img');
        return `<tr><td align="center" valign="top" bgcolor="${own}" style="background:${own};font-size:0;line-height:0;padding:0;">${img ? this.block(img, kc) : ''}</td></tr>`;
      }
      // поля как в верстке: 32 по бокам становятся 20 с колонкой 580, 32 сверху и снизу становятся 25
      const map = (v, side) => { const n = Math.round(px(v)); return n === 32 ? (side ? 20 : 25) : n; };
      const pad = [map(kc.paddingTop, 0), map(kc.paddingRight, 1), map(kc.paddingBottom, 0), map(kc.paddingLeft, 1)];
      const al = kc.textAlign === 'center' ? 'center' : 'left';
      // колонка текста 580, а блок без полей (модуль с картинкой во всю ширину) получает все 640
      const cw = pad[1] + pad[3] === 0 ? 640 : Math.min(580, 640 - pad[1] - pad[3]);
      const kid = this.content(k, kc);
      return `<tr><td align="${al}" valign="top" bgcolor="${own}" style="background:${own};padding:${pad.map((v) => v + 'px').join(' ')};${typo(kc)}text-align:${al};${rad}" class="no-border-radius">
<!--[if (gte mso 9)|(IE)]><table width="${cw}" border="0" cellpadding="0" cellspacing="0"><tr><td align="${al}" valign="top" style="${typo(kc)}"><![endif]-->
<div style="max-width:${cw}px;Margin:0 auto;text-align:${al};">${kid}</div>
<!--[if (gte mso 9)|(IE)]></td></tr></table><![endif]-->
</td></tr>`;
    }).join('\n');
    return `<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" bgcolor="${c}" style="max-width:640px;min-width:300px;border-radius:15px;-ms-border-radius:15px;-moz-border-radius:15px;-webkit-border-radius:15px;background:${c};" class="no-border-radius">\n${rows}\n</table>`;
  };
  // содержимое элемента без его собственной рамки и полей: их уже несет ячейка карточки
  Conv.prototype.content = function (el, cs) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'img' || el.namespaceURI === SVGNS) return this.block(el, cs);
    if ((tag === 'ul' || tag === 'ol') && !/flex|grid/.test(cs.display)) return this.list(el, cs);
    if (/flex/.test(cs.display)) return cs.flexDirection.indexOf('column') === 0 ? this.column(el, cs) : this.flexRow(el, cs);
    if (/grid/.test(cs.display)) return this.grid(el, cs);
    const textOnly = Array.from(el.childNodes).every((n) => n.nodeType === 3 || n.nodeType === 8 || (n.nodeType === 1 && isInline(n, getComputedStyle(n)) && !isButton(n, getComputedStyle(n))));
    if (textOnly) return `<p style="padding:0;Margin:0;${typo(cs)}">${this.kids(el, cs)}</p>`;
    return this.kidsAsBlocks(el, cs);
  };
  Conv.prototype.kidsAsBlocks = function (el, cs) {
    let out = '';
    el.childNodes.forEach((n) => {
      if (n.nodeType === 3) { if (n.nodeValue.trim()) out += `<p style="padding:0;Margin:0;${typo(cs)}">${text(n.nodeValue)}</p>`; return; }
      if (n.nodeType === 1) out += this.block(n, cs);
    });
    return out;
  };

  Conv.prototype.pair = function (el) {
    const kids = Array.from(el.children).filter((k) => vis(k, getComputedStyle(k)));
    return T('width="100%" style="max-width:640px;min-width:300px;"', `<tr>${kids.map((k, i) => `<td class="col-stack" valign="top" width="50%" style="width:50%;${i ? 'padding-left:10px;' : ''}">${k.classList.contains('mc') ? this.card(k) : this.block(k, getComputedStyle(el))}</td>`).join('')}</tr>`);
  };

  const wrap640 = (inner, pad) => `<tr><td align="center" valign="top" style="padding:${pad || '0 10px'};" class="no-body-padding">
<!--[if (gte mso 9)|(IE)]><table width="640" style="width:640px;" border="0" cellspacing="0" cellpadding="0"><tr><td width="100%" valign="top" style="width:640px;"><![endif]-->
${inner}
<!--[if (gte mso 9)|(IE)]></td></tr></table><![endif]-->
</td></tr>`;

  Conv.prototype.footer = function (el) {
    if (!el) return '';
    const dk = this.o.theme === 'dk';
    const sfx = dk ? 'lo' : 'do';
    const out = [];
    const legal = [];
    const fcs = getComputedStyle(el);
    Array.from(el.children).forEach((k) => {
      const kc = getComputedStyle(k);
      if (!vis(k, kc)) return;
      if (k.classList.contains('m-soc')) {
        const ic = [['telega', 'https://t.me/beeline', 'Telegram', 'Te'], ['vk', 'https://vk.com/beeline', 'Vkontakte', 'Vk'], ['ok', 'https://odnoklassniki.ru/beeline', 'Одноклассники', 'Ok']];
        const slogan = dk ? 'slogannew-dark.png' : 'slogannew-light.png';
        ic.forEach((x) => this.files.push({ name: `ico_${x[0]}_${sfx}.png`, src: new URL(`${EXP}ico_${x[0]}_${sfx}.png`, location.href).href }));
        this.files.push({ name: slogan, src: new URL(EXP + slogan, location.href).href });
        const icons = ic.map((x, i) => `<td valign="top"><a target="_blank" href="${minor(x[1])}" style="outline:none;border:none;text-decoration:none;"><img alt="${x[3]}" title="${x[2]}" src="images/ico_${x[0]}_${sfx}.png" width="36" height="36" border="0" style="border:0;Margin:0;padding:0;vertical-align:bottom;"></a></td>${i < 2 ? '<td width="6">&nbsp;</td>' : ''}`).join('');
        out.push(wrap640(T('width="100%" style="max-width:640px;min-width:300px;"', `<tr><td align="center" valign="top" style="padding:25px 0 25px;line-height:0;font-size:0;">${T('align="center"', `<tr>${icons}</tr><tr><td valign="top" height="15" colspan="5">&nbsp;</td></tr>`)}${T('align="center"', `<tr><td valign="top" align="center"><a href="${minor('https://www.beeline.ru/')}" target="_blank" style="outline:none;border:none;text-decoration:none;display:inline-block;Margin:0 auto;"><img src="images/${slogan}" width="92" height="32" alt="билайн на твоей стороне" title="билайн на твоей стороне" style="border:0;padding:0;Margin:0;"></a></td></tr>`)}</td></tr>`)));
        return;
      }
      if (/m-disc|m-legal|m-short/.test(k.className)) {
        const fill = k.classList.contains('m-disc') ? (dk ? '#2D2D2D' : '#DDDDDD') : (dk ? '#222222' : '#C3C3C3');
        const ps = Array.from(k.children).filter((p) => vis(p, getComputedStyle(p)));
        legal.push([fill, ps]);
        return;
      }
      out.push(wrap640(T('width="100%" style="max-width:640px;min-width:300px;"', `<tr><td align="center" valign="top" style="padding:10px 0 0;">${this.block(k, fcs)}</td></tr>`)));
    });
    legal.forEach(([fill, ps], j) => {
      const last = j === legal.length - 1;
      const body = ps.map((p, i) => `<p style="padding:0;Margin:0 0 ${i < ps.length - 1 ? 5 : 0}px;">${this.kids(p, getComputedStyle(p))}</p>`).join('') + (last ? '<img height="1" width="1" src="{messageopened}" border="0" alt="">' : '');
      out.push(`<tr><td align="center" valign="top" bgcolor="${fill}" style="background:${fill};">
<!--[if (gte mso 9)|(IE)]><table width="640" border="0" cellspacing="0" cellpadding="0"><tr><td width="100%" valign="top"><![endif]-->
${T('width="100%" style="max-width:640px;min-width:300px;"', `<tr><td align="center" valign="middle" style="padding:18px 20px;font-size:11px;line-height:15px;font-family:Arial,sans-serif;color:#787878;"><div style="max-width:640px;Margin:0 auto;text-align:center;">${body}</div></td></tr>`)}
<!--[if (gte mso 9)|(IE)]></td></tr></table><![endif]-->
</td></tr>`);
    });
    if (!legal.length) {
      this.warn.add('В подвале нет юридического блока: пиксель открытия {messageopened} и ссылка {unsubscribe} поставлены отдельной строкой');
      out.push(`<tr><td align="center" style="padding:10px 20px 20px;font-size:11px;line-height:15px;font-family:Arial,sans-serif;color:#787878;"><a href="{unsubscribe}" style="color:#5E9FCA;text-decoration:underline;">Отписаться</a><img height="1" width="1" src="{messageopened}" border="0" alt=""></td></tr>`);
    }
    return out.join('\n');
  };

  const preheader = (t) => (t ? `<div class="mail_preheader" style="font-size:0px;color:#282828;line-height:0px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;mso-hide:all">${esc(t)}</div>
<div class="mail_preheader" style="font-size:0px;color:#282828;line-height:0px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;mso-hide:all">${'&#10240;&zwnj;'.repeat(48)}</div>\n` : '');

  // root: отрисованный .ml с письмом, opt: { camp, variant, url, utm, source, theme, subject, preheader, name }
  const build = (root, opt) => {
    const cv = new Conv(opt);
    const dk = opt.theme === 'dk';
    const page = dk ? '#282828' : '#EFEFEF';
    const body = root.querySelector('.m-body');
    const foot = Array.from(root.children).find((k) => k !== body);
    const items = body ? Array.from(body.children).filter((k) => vis(k, getComputedStyle(k))) : [];
    const blocks = items.map((k) => {
      if (k.classList.contains('mc')) return cv.card(k);
      if (k.classList.contains('m-pair')) return cv.pair(k);
      return T('width="100%" style="max-width:640px;min-width:300px;"', `<tr><td>${cv.block(k, getComputedStyle(body))}</td></tr>`);
    });
    if (!opt.url) cv.warn.add('Не задана ссылка на продукт: кнопки и имидж ведут на beeline.ru/business');
    else if (!/^https:\/\//.test(opt.url.trim())) cv.warn.add('Ссылка не начинается с https://: почтовые сервисы помечают такие ссылки как небезопасные');
    if (opt.url && /\s/.test(opt.url.trim())) cv.warn.add('В ссылке есть пробел: ссылка сломается');
    if (opt.preheader && (opt.preheader.length < 30 || opt.preheader.length > 110)) cv.warn.add(`Прехедер ${opt.preheader.length} знаков: в списке писем лучше всего видно от 40 до 100`);
    if (opt.subject && opt.subject.length > 60) cv.warn.add(`Тема ${opt.subject.length} знаков: на телефоне видно около 40, на компьютере около 60`);
    if (!opt.camp) cv.warn.add('Не задан номер кампании: картинки названы picture_n000000');
    if (!opt.preheader) cv.warn.add('Нет прехедера');
    const html = HEAD.replace('%%TITLE%%', esc(opt.subject || opt.name || '')).replace('<html xmlns=', '<html lang="ru" xmlns=') + `
<body class="body" style="padding:0;Margin:0;-webkit-text-size-adjust:none;-ms-text-size-adjust:none;text-size-adjust:none;">
${preheader(opt.preheader)}<!--[if mso]>
<v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="http://" style="height:1px;v-text-anchor:middle;width:1px;mso-hide:all;" arcsize="53%" strokecolor="#eeeae5" stroke="f" fillcolor="#282828">
<w:anchorlock/>
<center style="color:#ffffff;font-family:Arial,sans-serif;font-size:0px;line-height:0px;font-weight:normal;">&nbsp;</center>
</v:roundrect>
<![endif]-->
<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" bgcolor="${page}" style="background-color:${page};"><tr><td align="center" valign="top" bgcolor="${page}" style="background-color:${page};">
<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
${wrap640(blocks.join('\n' + spacer(10) + '\n'), '15px 10px 0')}
${cv.footer(foot)}
</table>
<!-- фон --></td></tr></table><!-- фон -->
</body>
</html>
`;
    // одинаковые файлы кладем один раз
    // картинки без подписи: если почта не покажет картинку, на ее месте останется пусто
    const noAlt = (html.match(/<img[^>]*width="(\d{3})"[^>]*alt=""/g) || []).length;
    if (noAlt) cv.warn.add(`У ${noAlt} больших картинок нет текста alt: если картинки отключены, вместо них будет пусто`);
    if (!cv.btn) cv.warn.add('В письме нет кнопки: целевое действие только по ссылкам в тексте');
    if (cv.btn > 2) cv.warn.add(`В письме ${cv.btn} кнопок: в сверстанных письмах их одна или две`);
    const seen = new Set();
    const files = cv.files.filter((f) => (seen.has(f.name) ? false : seen.add(f.name)));
    return { html, files, warn: Array.from(cv.warn) };
  };

  // ---------- картинки и архив ----------
  const loadImg = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('не загрузилась ' + src)); im.src = src; });
  const toPng = async (src, w, h, k) => {
    const im = await loadImg(src);
    const c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  };
  const fileBlob = async (f) => {
    if (f.svg) {
      const u = URL.createObjectURL(new Blob([f.svg], { type: 'image/svg+xml' }));
      try { return await toPng(u, f.w, f.h, 4); } finally { URL.revokeObjectURL(u); }
    }
    if (f.raster) return toPng(f.src, f.w, f.h, 4);
    if (f.mul) {
      const im = await loadImg(f.src), c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      x.fillStyle = f.mul; x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = 'multiply'; x.drawImage(im, 0, 0);
      return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9));
    }
    const r = await fetch(f.src);
    if (!r.ok) throw new Error(`${f.name}: ${r.status}`);
    return r.blob();
  };
  // ---------- zip без библиотек: файлы без сжатия (картинки и так сжаты), имена в UTF-8 ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const makeZip = async (entries) => {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let off = 0;
    const d = new Date();
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const [name, data] of entries) {
      const u = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : enc.encode(data);
      const nm = enc.encode(name), crc = crc32(u);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true); h.setUint32(18, u.length, true); h.setUint32(22, u.length, true);
      h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
      parts.push(h.buffer, nm, u);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, u.length, true); c.setUint32(24, u.length, true);
      c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      central.push(c.buffer, nm);
      off += 30 + nm.length + u.length;
    }
    const csize = central.reduce((s, x) => s + (x.byteLength || x.length), 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, entries.length, true); e.setUint16(10, entries.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(central, [e.buffer]), { type: 'application/zip' });
  };
  const archiveName = (o) => {
    const nm = String(o.name || o.subject || 'письмо').trim().replace(/[«»"']+/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60);
    return `cbm_n${o.camp || '000000'}${o.variant ? '-' + o.variant : ''}-B2B-${nm}`;
  };
  const pack = async (res, opt) => {
    const blobs = await Promise.all(res.files.map(async (f) => [f.name, await fileBlob(f)]));
    const zip = await makeZip([['index.html', res.html], ['images/', '']].concat(blobs.map(([n, b]) => ['images/' + n, b])));
    // превью: те же картинки по временным адресам
    const urls = {};
    blobs.forEach(([n, b]) => { urls[n] = URL.createObjectURL(b); });
    const preview = res.html.replace(/(src|background)="images\/([^"]+)"/g, (m, a, n) => `${a}="${urls[n] || 'images/' + n}"`);
    const kb = Math.round((new Blob([res.html]).size) / 1024);
    const imgKb = Math.round(blobs.reduce((s, [, b]) => s + b.size, 0) / 1024);
    if (imgKb > 1024) res.warn.push(`Картинки весят ${imgKb} КБ: на мобильном интернете письмо будет открываться медленно, в сверстанных письмах обычно до 550 КБ`);
    blobs.forEach(([n, b]) => { if (b.size > 300 * 1024) res.warn.push(`${n} весит ${Math.round(b.size / 1024)} КБ: сожмите до 300 КБ`); });
    return { zip, name: archiveName(opt) + '.zip', preview, kb, imgKb, count: blobs.length, blobs };
  };

  window.CVMExport = { build, pack, archiveName, link };
})();
