/* Дизайн-система CVM B2B · раздел «Письма» · конструктор писем
   Письмо = { name, subject, preheader, theme, parts: [[код, параметры]], foot }, тот же формат, что у макетов в layouts.js
   Блоки и их разметка из реестра (CVMMail.get), поля редактора находятся сами: probe() вызывает блок с пустыми параметрами
   и записывает, какие ключи он читает и какие у них умолчания
   Выгрузка HTML в двух вариантах: инлайн-стили (вычисленные браузером, без классов) и разметка со стилями email.css в <style> */
(function () {
  'use strict';
  const M = window.CVMMail;
  if (!M || !M.get || !M.CATALOG) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = (v) => JSON.parse(JSON.stringify(v));

  const KEY = 'cvm-email-builder';
  // Адрес сайта на GitHub Pages: из него берутся картинки, если конструктор открыт как файл с диска
  const SITE = 'https://sgoryanskya.github.io/ds_cvm_beeine/email/';

  // ---------- блоки ----------
  // идеи (блоки, которых в письмах еще не было) стоят отдельными группами и включаются галочкой
  const BODY_GROUPS = M.CATALOG.filter((g) => g.id !== 'foot');
  const IDEA_GROUPS = M.IDEAS.filter((g) => g.id !== 'foot').map((g) => ({ name: 'Идеи · ' + g.name, items: g.items.filter((it) => it.c !== 'mkt.foot') }));
  const FOOT_GROUP = M.CATALOG.find((g) => g.id === 'foot');
  const IDEA_FOOT = M.IDEAS.flatMap((g) => g.items.filter((it) => g.id === 'foot' || it.c === 'mkt.foot'));
  const usable = (it) => it.st !== 'old';
  const name = (code) => { const it = M.find(code); return it ? it.nm : code; };

  // ---------- поля блока ----------
  // Блок читает параметры как o.h || 'умолчание' или через Object.assign({ умолчания }, o)
  // Вызываем его с прокси, который записывает прочитанные ключи, и разбираем умолчания из исходного текста функции
  const SKIP = new Set(['then', 'toJSON', 'constructor', 'length', 'nodeType', 'valueOf', 'toString']);
  const exprAfter = (src, i) => {
    // выражение после «||» до запятой, точки с запятой или закрывающей скобки верхнего уровня
    let d = 0, q = null, j = i;
    for (; j < src.length; j++) {
      const ch = src[j];
      if (q) { if (ch === '\\') j++; else if (ch === q) q = null; continue; }
      if (ch === "'" || ch === '"' || ch === '`') { q = ch; continue; }
      if ('([{'.includes(ch)) d++;
      else if (')]}'.includes(ch)) { if (d === 0) break; d--; }
      else if (d === 0 && (ch === ',' || ch === ';' || ch === '?' || ch === ':')) break;
      else if (d === 0 && ch === '|' && src[j + 1] === '|') break;
      else if (d === 0 && ch === '&' && src[j + 1] === '&') break;
    }
    return src.slice(i, j).trim();
  };
  const tryEval = (expr) => {
    if (!expr || /^[a-zA-Z_$][\w$.]*\s*\(/.test(expr) && !/^\[/.test(expr)) return undefined;
    try { return Function('"use strict";return (' + expr + ')')(); } catch (e) { return undefined; }
  };
  const PROBE = {};
  const probe = (code) => {
    if (PROBE[code]) return PROBE[code];
    const fn = (M.N && M.N[code]) || (M.X && M.X[code]);
    if (!fn) return (PROBE[code] = null);
    const keys = [], defs = {};
    const add = (k) => { if (typeof k === 'string' && /^[a-z][a-zA-Z0-9]*$/.test(k) && !SKIP.has(k) && !keys.includes(k)) keys.push(k); };
    // второй проход: незнакомые ключи читаются как непустой текст, так находятся поля, которые блок читает только при заполненном соседнем (frameGrey после frame)
    let fill = false;
    const spy = (t) => new Proxy(t, { get(o, k) { add(k); return (fill && typeof k === 'string' && !(k in o) && !SKIP.has(k)) ? 'x' : o[k]; } });
    const oa = Object.assign;
    const pass = () => {
      const empty = spy({});
      Object.assign = function (tgt, ...src) {
        if (src.includes(empty) && tgt && typeof tgt === 'object') {
          Object.keys(tgt).forEach((k) => { add(k); if (!(k in defs)) defs[k] = tgt[k]; });
          return spy(oa.call(Object, tgt, ...src.filter((s) => s !== empty)));
        }
        return oa.call(Object, tgt, ...src);
      };
      try { fn(empty); } catch (e) { /* блок без параметров или с обязательными полями */ } finally { Object.assign = oa; }
    };
    pass();
    const n1 = keys.length;
    fill = true; pass(); fill = false;
    // ключи второго прохода без умолчания: только те, что выглядят как поля (не служебные имена массивов и строк)
    keys.splice(n1, keys.length - n1, ...keys.slice(n1).filter((k) => !/^(map|join|forEach|filter|slice|split|replace|trim|indexOf|includes|concat|reduce|some|every|push|toUpperCase|toLowerCase|charAt|match|startsWith|endsWith|find|flat|flatMap|keys|entries)$/.test(k)));
    const src = fn.toString();
    const re = /\bo\.([a-zA-Z0-9]+)\s*\|\|\s*/g;
    let m;
    while ((m = re.exec(src))) {
      add(m[1]);
      if (!(m[1] in defs)) { const v = tryEval(exprAfter(src, re.lastIndex)); if (v !== undefined) defs[m[1]] = v; }
    }
    return (PROBE[code] = { keys, defs });
  };

  // вид поля по умолчанию
  const kind = (k, d) => {
    if (k === 'ill') return 'ill';
    if (typeof d === 'boolean') return 'bool';
    if (typeof d === 'number') return 'num';
    if (Array.isArray(d) && d.every((x) => typeof x === 'string')) return 'lines';
    if (d && typeof d === 'object') return 'json';
    return 'text';
  };
  const LABELS = { h: 'Заголовок', h1: 'Заголовок H1', h2: 'Подзаголовок', p: 'Текст', p2: 'Второй абзац', lead: 'Абзацы под заголовком', frame: 'Текст в рамке', frameGrey: 'Серая рамка вместо желтой', button: 'Кнопка', items: 'Пункты', name: 'Название', price: 'Цена', was: 'Старая цена', pill: 'Капсула', fee: 'Платеж', k: 'Надзаголовок', note: 'Примечание', ill: 'Иллюстрация', partner: 'Логотип партнера', img: 'Картинка', list: 'Список', paras: 'Абзацы', q: 'Цитата', who: 'Кто', role: 'Должность', tel: 'Телефон', mail: 'Почта', link: 'Ссылка', text: 'Текст', logo: 'Логотип',
    badge: 'Метка над заголовком', sub: 'Подзаголовок', date: 'Дата в пунктирной рамке', grey: 'Абзацы серым', big: 'Крупная скидка', bigp: 'Строка под скидкой', bold: 'Вывод жирным', dash: 'Текст в пунктирной рамке', soft: 'Текст на желтой плашке', chips: 'Теги', num: 'Сумма в рамке', button2: 'Вторая кнопка', menu: 'Меню', b: 'Строка Bold', hi: 'Обращение', ask: 'Запросы', answer: 'Ответ', hc: 'Заголовок по центру',
    s1: 'Шаг 1', s2: 'Шаг 2', s3: 'Шаг 3', hit: 'Какая ячейка желтая, с нуля', bad: 'Красные цифры', v: 'Значение', vh: 'Подпись значения', vp: 'Пояснение значения', chat: 'Текст плашки', l1: 'Подпись 1', l2: 'Подпись 2', g: 'Иконка', key: 'Ключевая мысль', n: 'Номер', end: 'Последняя строка', code: 'Промокод', when: 'Часы работы', k1: 'Подпись «было»', k2: 'Подпись «стало»', now: 'Новое значение', alt: 'Описание картинки', cond: 'Условие', url: 'Адрес под кнопкой', addr: 'Адрес офиса', why: 'Почему пришло письмо', ini: 'Инициалы вместо фото' };

  // ---------- состояние ----------
  const CAMP = () => ({ n: '', v: '', url: '', utm: '', source: 'cvm' });
  const blank = () => ({ name: 'Новое письмо', subject: '', preheader: '', theme: 'l', parts: [['first.text', {}]], foot: 'footer.std', camp: CAMP() });
  const fromLayout = (L) => ({ name: L.name, subject: L.name, preheader: '', theme: L.theme || 'l', parts: clone(L.parts), foot: L.foot, camp: st && st.camp ? st.camp : CAMP() });
  let st = null, sel = 0;
  const view = { w: '720', t: 'own', x: 'zip' };
  const valid = (o) => o && Array.isArray(o.parts) && o.parts.every((p) => Array.isArray(p) && typeof p[0] === 'string');
  const norm = (o) => {
    const b = blank();
    return { name: String(o.name || b.name), subject: String(o.subject || ''), preheader: String(o.preheader || ''), theme: o.theme === 'dk' ? 'dk' : 'l', parts: o.parts.map(([c, p]) => [c, p && typeof p === 'object' ? p : {}]), foot: typeof o.foot === 'string' ? o.foot : b.foot, camp: Object.assign(CAMP(), o.camp && typeof o.camp === 'object' ? o.camp : {}) };
  };
  try { const sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (valid(sv)) st = norm(sv); } catch (e) { /* хранилище недоступно */ }
  if (!st) st = fromLayout(M.LAYOUTS[0]);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* без сохранения */ } };

  // ---------- разметка письма ----------
  const letterHTML = (marks) => {
    const html = st.parts.map(([c, o], i) => {
      let h = '';
      try { h = o && typeof o._html === 'string' ? o._html : M.get(c, o); } catch (e) { h = `<div class="mc"><p class="m-p" style="padding:24px">Блок «${esc(c)}» не собрался: ${esc(e.message)}</p></div>`; }
      h = h || `<div class="mc"><p class="m-p" style="padding:24px">Нет блока «${esc(c)}» в каталоге</p></div>`;
      if (!marks) return h;
      // помечаем верхние элементы каждого блока, чтобы выбирать блок щелчком в превью
      const t = document.createElement('template');
      t.innerHTML = h;
      Array.from(t.content.children).forEach((el) => el.setAttribute('data-i', i));
      return t.innerHTML;
    }).join('');
    return M.parts.body(html) + (st.foot ? M.get(st.foot) : '');
  };

  // ---------- левая колонка ----------
  const optGroups = (groups) => groups.map((g) => `<optgroup label="${esc(g.name)}">${g.items.filter(usable).map((it) => `<option value="${it.c}">${esc(it.nm)} · ${it.c}</option>`).join('')}</optgroup>`).join('');
  $('#start').innerHTML = '<option value="">Пустое письмо</option>' + M.LAYOUT_CATS.map((c) => `<optgroup label="${esc(c)}">${M.LAYOUTS.filter((L) => L.cat === c).map((L) => `<option value="${L.id}">${esc(L.name)}</option>`).join('')}</optgroup>`).join('');
  const fillAdd = () => {
    const on = $('#ideas').checked, ad = $('#add').value;
    $('#add').innerHTML = optGroups(on ? BODY_GROUPS.concat(IDEA_GROUPS) : BODY_GROUPS);
    if (ad && $(`#add option[value="${ad}"]`)) $('#add').value = ad;
    // подвал письма остается в списке, даже если это идея, а галочка снята
    const extra = IDEA_FOOT.filter((it) => on || it.c === st.foot);
    $('#ideas').addEventListener('change', fillAdd);
    $('#foot').value = st.foot;
  };
  $('#foot').innerHTML = '<option value="">Без подвала</option>' + FOOT_GROUP.items.filter(usable).map((it) => `<option value="${it.c}">${esc(it.nm)} · ${it.c}</option>`).join('') + (M.find('mkt.foot') ? `<option value="mkt.foot">${esc(name('mkt.foot'))} · mkt.foot</option>` : '');

  const renderList = () => {
    const n = st.parts.length;
    $('#blocks').innerHTML = st.parts.map(([c], i) => {
      const it = M.find(c);
      return `<li${i === sel ? ' aria-current="true"' : ''} data-i="${i}"><button type="button" class="nm" data-a="sel">${esc(it ? it.nm : c)}<small>${esc(c)}${it && it.warn ? ' · <span class="wn">желтая заливка</span>' : ''}</small></button>`
        + `<button type="button" class="ib" data-a="up" aria-label="Выше"${i === 0 ? ' disabled' : ''}>↑</button>`
        + `<button type="button" class="ib" data-a="down" aria-label="Ниже"${i === n - 1 ? ' disabled' : ''}>↓</button>`
        + `<button type="button" class="ib" data-a="dup" aria-label="Повторить">⧉</button>`
        + `<button type="button" class="ib" data-a="del" aria-label="Удалить">✕</button></li>`;
    }).join('') || '<li class="muted small" style="padding:10px">Блоков нет, добавьте первый экран</li>';
  };
  $('#blocks').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-a]');
    if (!b) return;
    const i = +b.closest('li').dataset.i, a = b.dataset.a, P = st.parts;
    if (a === 'sel') sel = i;
    else if (a === 'up' && i > 0) { [P[i - 1], P[i]] = [P[i], P[i - 1]]; sel = i - 1; }
    else if (a === 'down' && i < P.length - 1) { [P[i + 1], P[i]] = [P[i], P[i + 1]]; sel = i + 1; }
    else if (a === 'dup') { P.splice(i + 1, 0, clone(P[i])); sel = i + 1; }
    else if (a === 'del') { P.splice(i, 1); sel = Math.min(i, P.length - 1); }
    update();
  });
  $('#add-btn').addEventListener('click', () => {
    const c = $('#add').value;
    if (!c) return;
    const at = st.parts.length ? sel + 1 : 0;
    st.parts.splice(at, 0, [c, {}]);
    sel = at;
    update();
    const el = $(`#frame [data-i="${sel}"]`);
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
  $('#foot').addEventListener('change', (e) => { st.foot = e.target.value; update(); });
  $('#theme').addEventListener('change', (e) => { st.theme = e.target.value; update(); });
  $('#subject').addEventListener('input', (e) => { st.subject = e.target.value; save(); renderChecks(); });
  $('#pre').addEventListener('input', (e) => { st.preheader = e.target.value; save(); renderChecks(); });
  // кампания: номер, вариант, ссылка и UTM для архива рассылки
  $$('[data-camp]').forEach((el) => el.addEventListener('input', () => { st.camp[el.dataset.camp] = el.value.trim(); save(); }));
  $('#apply-start').addEventListener('click', () => {
    const id = $('#start').value;
    const L = M.LAYOUTS.find((x) => x.id === id);
    st = L ? fromLayout(L) : blank();
    sel = 0;
    update(true);
  });

  // ---------- редактор блока ----------
  const fieldHTML = (k, d, v, i) => {
    const has = v !== undefined, cur = has ? v : d, kd = kind(k, has ? v : d);
    const lab = `<label class="f" for="f-${k}">${esc(LABELS[k] || k)} <code>${k}</code></label>`;
    const ph = d === undefined ? ' placeholder="Как в образце"' : '';
    if (kd === 'ill') {
      const opts = [['', 'По умолчанию']].concat([['false', 'Без иллюстрации']], Object.keys(M.HEROES).map((h) => [h, M.HEROES[h][1]]));
      const val = !has ? '' : v === false ? 'false' : v;
      return `<div class="fld">${lab}<select id="f-${k}" data-k="${k}" data-t="ill">${opts.map(([a, b]) => `<option value="${a}"${a === val ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></div>`;
    }
    if (kd === 'bool') return `<div class="fld"><label class="chk"><input type="checkbox" id="f-${k}" data-k="${k}" data-t="bool"${cur ? ' checked' : ''}> ${esc(LABELS[k] || k)} <code class="muted small">${k}</code></label></div>`;
    if (kd === 'lines') return `<div class="fld">${lab}<textarea id="f-${k}" data-k="${k}" data-t="lines"${ph}>${esc((cur || []).join('\n'))}</textarea><div class="hint">Каждая строка отдельным пунктом или абзацем</div></div>`;
    if (kd === 'json') return `<div class="fld">${lab}<textarea class="js" id="f-${k}" data-k="${k}" data-t="json" spellcheck="false">${esc(JSON.stringify(cur, null, 1))}</textarea><div class="hint">Список в формате JSON, порядок полей как в образце</div></div>`;
    const s = cur == null ? '' : String(cur);
    if (s.length > 50 || /<|\n/.test(s)) return `<div class="fld">${lab}<textarea id="f-${k}" data-k="${k}" data-t="${kd}"${ph}>${esc(s)}</textarea></div>`;
    return `<div class="fld">${lab}<input type="text" id="f-${k}" data-k="${k}" data-t="${kd}" value="${esc(s)}"${ph}></div>`;
  };
  const renderEditor = () => {
    const box = $('#editor');
    const P = st.parts[sel];
    if (!P) { box.innerHTML = ''; return; }
    const [c, o] = P, it = M.find(c), pr = probe(c);
    const stt = it && M.STATUS[it.st] ? M.STATUS[it.st][0] : '';
    let h = `<div class="ed"><h3>${esc(it ? it.nm : c)}</h3><p class="desc">${stt ? `<span class="pill">${esc(stt)}</span> ` : ''}${esc(it ? it.note || '' : '')} <a href="catalog.html#k-${encodeURIComponent(c)}" target="_blank" rel="noopener">В каталоге</a></p>`;
    if (!pr || !pr.keys.length) {
      h += `<p class="hint" style="margin-top:10px">У блока нет полей: текст правится прямо в превью. Нажмите «Править текст», щелкните по тексту в письме и печатайте</p>`
        + `<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm${editing ? ' pri' : ''}" id="ed-live">${editing ? 'Готово' : 'Править текст'}</button>${o._html ? '<button type="button" class="btn sm" id="ed-reset">Вернуть образец</button>' : ''}</div>`;
    }
    else {
      h += pr.keys.map((k) => fieldHTML(k, pr.defs[k], o[k], sel)).join('');
      h += '<div class="hint" style="margin-top:10px">Пустое поле возвращает текст образца. В тексте можно <code>&lt;b&gt;</code> для жирного</div>';
      h += '<div style="margin-top:10px;display:flex;gap:6px"><button type="button" class="btn sm" id="ed-reset">Вернуть образец</button></div>';
    }
    box.innerHTML = h + '</div>';
  };
  const readField = (el) => {
    const t = el.dataset.t, v = el.value;
    if (t === 'bool') return el.checked;
    if (t === 'ill') return v === '' ? undefined : v === 'false' ? false : v;
    if (t === 'lines') { const a = v.split('\n').map((s) => s.trim()).filter(Boolean); return a.length ? a : undefined; }
    if (t === 'json') { if (!v.trim()) return undefined; return JSON.parse(v); }
    if (t === 'num') return v.trim() === '' ? undefined : (isNaN(+v) ? v : +v);
    if (!v.trim()) return undefined;
    if (/^\s*[[{]/.test(v)) { try { return JSON.parse(v); } catch (e) { return v; } }
    return v;
  };
  let tm = 0;
  const onField = (e) => {
    const el = e.target.closest('[data-k]');
    if (!el) return;
    const o = st.parts[sel][1];
    try {
      const v = readField(el);
      el.classList.remove('bad');
      if (v === undefined) delete o[el.dataset.k]; else o[el.dataset.k] = v;
    } catch (err) { el.classList.add('bad'); return; }
    clearTimeout(tm);
    tm = setTimeout(() => { save(); renderPreview(); renderChecks(); }, e.type === 'input' ? 250 : 0);
  };
  $('#editor').addEventListener('input', onField);
  $('#editor').addEventListener('change', onField);
  $('#editor').addEventListener('click', (e) => {
    if (e.target.id === 'ed-reset') { editing = false; st.parts[sel][1] = {}; update(); }
    if (e.target.id === 'ed-live') { editing = !editing; renderEditor(); liveEdit(); }
  });
  // правка текста в превью для блоков без полей: разметку блока сохраняем в параметр _html
  let editing = false;
  const liveEdit = () => {
    $$('#frame [contenteditable]').forEach((el) => el.removeAttribute('contenteditable'));
    if (!editing) return;
    const els = $$(`#frame [data-i="${sel}"]`);
    els.forEach((el) => el.setAttribute('contenteditable', 'true'));
    if (els[0]) els[0].focus();
  };
  $('#frame').addEventListener('input', (e) => {
    const el = e.target.closest('[data-i]');
    if (!el || !editing) return;
    const i = +el.dataset.i;
    const html = $$(`#frame [data-i="${i}"]`).map((x) => {
      const c = x.cloneNode(true);
      ['data-i', 'data-sel', 'contenteditable'].forEach((a) => c.removeAttribute(a));
      return c.outerHTML;
    }).join('');
    st.parts[i][1]._html = html;
    clearTimeout(tm);
    tm = setTimeout(() => { save(); renderChecks(); }, 300);
  });

  // ---------- превью ----------
  const mlClass = (inv) => 'ml' + (st.theme === 'dk' ? ' dk' : '') + (inv ? ' inv' : '');
  const renderPreview = () => {
    const f = $('#frame');
    f.classList.toggle('w360', view.w === '360');
    f.innerHTML = `<div class="${mlClass(view.t === 'inv')}">${letterHTML(true)}</div>`;
    const s = $(`[data-i="${sel}"]`, f);
    if (s) $$(`[data-i="${sel}"]`, f).forEach((el) => el.setAttribute('data-sel', ''));
    $('#ltitle').textContent = st.subject || st.name || 'Письмо';
  };
  $('#frame').addEventListener('click', (e) => {
    e.preventDefault();
    const el = e.target.closest('[data-i]');
    if (!el) return;
    if (editing && +el.dataset.i === sel) return;
    editing = false;
    $$('#frame [contenteditable]').forEach((x) => x.removeAttribute('contenteditable'));
    sel = +el.dataset.i;
    renderList(); renderEditor();
    $$('#frame [data-sel]').forEach((x) => x.removeAttribute('data-sel'));
    $$(`#frame [data-i="${sel}"]`).forEach((x) => x.setAttribute('data-sel', ''));
  });
  const seg = (id, k, after) => {
    const box = $(id);
    const paint = () => $$('button', box).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === view[k])));
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; view[k] = b.dataset.v; paint(); after(); });
    paint();
  };
  seg('#seg-w', 'w', renderPreview);
  seg('#seg-t', 't', renderPreview);

  // ---------- проверка ----------
  const renderChecks = () => {
    const out = lint(st).map((c) => [c.level === 'info' ? '' : c.level === 'error' ? 'err' : 'warn', (c.level === 'error' ? 'Ошибка: ' : '') + c.message]);
    if (!out.length) out.push(['ok', 'Проверка пройдена']);
    $('#checks').innerHTML = out.map(([c, t]) => `<span class="pill${c ? ' ' + c : ''}">${esc(t)}</span>`).join('');
  };

  const update = (fields) => {
    editing = false;
    if (sel >= st.parts.length) sel = st.parts.length - 1;
    if (sel < 0) sel = 0;
    if (fields !== false) { $('#subject').value = st.subject; $('#pre').value = st.preheader; $('#theme').value = st.theme; fillAdd(); $$('[data-camp]').forEach((el) => { el.value = st.camp[el.dataset.camp] || ''; }); }
    save(); renderList(); renderEditor(); renderPreview(); renderChecks();
  };

  // ---------- JSON ----------
  const dj = $('#dj');
  $('#open-json').addEventListener('click', () => { $('#json').value = JSON.stringify(st, null, 2); $('#json-st').textContent = ''; dj.showModal(); });
  $('#json-close').addEventListener('click', () => dj.close());
  $('#json-copy').addEventListener('click', () => copy($('#json').value, $('#json-st')));
  $('#json-apply').addEventListener('click', () => {
    try {
      const o = JSON.parse($('#json').value);
      if (!valid(o)) throw new Error('нужен список parts из пар [код, параметры]');
      st = norm(o); sel = 0; update(); dj.close();
    } catch (e) { $('#json-st').textContent = 'Не получилось применить: ' + e.message; }
  });
  const copy = (text, stEl) => {
    const done = () => { stEl.textContent = 'Скопировано'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => { fallback(); });
    else fallback();
    function fallback() { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { stEl.textContent = 'Выделите текст и скопируйте вручную'; } ta.remove(); }
  };

  // ---------- выгрузка HTML ----------
  const base = () => (/^https?:/.test(location.protocol) ? location.href : SITE);
  const absUrls = (root) => {
    $$('img[src]', root).forEach((im) => { im.setAttribute('src', new URL(im.getAttribute('src'), base()).href); });
    $$('a[onclick]', root).forEach((a) => a.removeAttribute('onclick'));
    $$('[data-i],[data-sel]', root).forEach((el) => { el.removeAttribute('data-i'); el.removeAttribute('data-sel'); });
  };
  const preheaderHTML = () => (st.preheader.trim() ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(st.preheader)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>\n` : '');
  const doc = (head, body, bg) => `<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<meta name="x-apple-disable-message-reformatting">\n<title>${esc(st.subject || st.name)}</title>\n${head}</head>\n<body style="margin:0;padding:0;background:${bg}">\n${preheaderHTML()}${body}\n</body>\n</html>\n`;

  // Инлайн: рендерим письмо вне экрана на 720, переносим вычисленные стили в style, классы убираем
  const INH = ['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-transform', 'white-space', 'word-spacing', 'list-style-type', 'visibility'];
  const OWN = ['display', 'position', 'top', 'right', 'bottom', 'left', 'z-index', 'box-sizing', 'overflow',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'border-top-width', 'border-top-style', 'border-top-color', 'border-right-width', 'border-right-style', 'border-right-color',
    'border-bottom-width', 'border-bottom-style', 'border-bottom-color', 'border-left-width', 'border-left-style', 'border-left-color',
    'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
    'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat',
    'max-width', 'min-width', 'max-height', 'min-height', 'vertical-align', 'text-decoration-line', 'text-decoration-color',
    'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-self', 'flex-grow', 'flex-shrink', 'flex-basis', 'order', 'row-gap', 'column-gap',
    'grid-template-columns', 'grid-column-start', 'grid-column-end', 'transform', 'opacity', 'box-shadow', 'object-fit', 'aspect-ratio',
    'fill', 'stroke', 'stroke-width', 'list-style-position', 'column-count', 'break-inside'];
  let baseDoc = null;
  const baseCache = {};
  const baseline = (tag, ns) => {
    const key = ns + tag;
    if (baseCache[key]) return baseCache[key];
    if (!baseDoc) {
      const fr = document.createElement('iframe');
      fr.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
      document.body.appendChild(fr);
      baseDoc = fr.contentDocument;
      baseDoc.open(); baseDoc.write('<!doctype html><html><body></body></html>'); baseDoc.close();
    }
    let host = baseDoc.body;
    if (ns === 'http://www.w3.org/2000/svg' && tag !== 'svg') { host = baseDoc.createElementNS(ns, 'svg'); baseDoc.body.appendChild(host); }
    const el = ns === 'http://www.w3.org/1999/xhtml' ? baseDoc.createElement(tag) : baseDoc.createElementNS(ns, tag);
    if (tag === 'a') el.setAttribute('href', '#');
    host.appendChild(el);
    const cs = baseDoc.defaultView.getComputedStyle(el);
    const o = {};
    OWN.concat(INH).forEach((p) => { o[p] = cs.getPropertyValue(p); });
    el.remove();
    if (host !== baseDoc.body) host.remove();
    return (baseCache[key] = o);
  };
  const hex = (v) => v.replace(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g, (m, r, g, b, a) => (a !== undefined && +a < 1 ? m.replace(/\s+/g, '') : '#' + [r, g, b].map((x) => (+x).toString(16).padStart(2, '0')).join('').toUpperCase()));
  const SIDES = ['top', 'right', 'bottom', 'left'];
  const box4 = (a) => (a[0] === a[2] && a[1] === a[3] ? (a[0] === a[1] ? a[0] : `${a[0]} ${a[1]}`) : `${a[0]} ${a[1]} ${a[2]} ${a[3]}`);
  const compact = (props) => {
    const o = Object.assign({}, props);
    // рамки без стиля не пишем, одинаковые стороны собираем в одно свойство
    SIDES.forEach((sd) => { if (!o[`border-${sd}-style`] || o[`border-${sd}-style`] === 'none') { delete o[`border-${sd}-width`]; delete o[`border-${sd}-color`]; delete o[`border-${sd}-style`]; } });
    const bs = SIDES.map((sd) => [o[`border-${sd}-width`], o[`border-${sd}-style`], o[`border-${sd}-color`]].join(' '));
    if (o['border-top-style'] && bs.every((b) => b === bs[0])) { SIDES.forEach((sd) => { delete o[`border-${sd}-width`]; delete o[`border-${sd}-style`]; delete o[`border-${sd}-color`]; }); o.border = bs[0]; }
    ['margin', 'padding'].forEach((k) => {
      const ks = SIDES.map((sd) => `${k}-${sd}`);
      if (ks.some((x) => x in o)) { const v = ks.map((x) => (x in o ? o[x] : '0px')); ks.forEach((x) => delete o[x]); o[k] = box4(v); }
    });
    const rk = ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'];
    if (rk.some((x) => x in o)) { const v = rk.map((x) => (x in o ? o[x] : '0px')); rk.forEach((x) => delete o[x]); if (v.some((x) => x !== '0px')) o['border-radius'] = box4(v); }
    ['min-width', 'min-height'].forEach((k) => { if (o[k] === 'auto') delete o[k]; });
    if (o['text-decoration-line']) { o['text-decoration'] = o['text-decoration-line']; delete o['text-decoration-line']; }
    delete o['text-decoration-color'];
    return o;
  };
  const decl = (props) => {
    const o = compact(props);
    return Object.keys(o).map((p) => {
      let v = String(o[p]);
      if (p === 'font-family') v = v.replace(/"/g, "'");
      return `${p}:${hex(v)}`;
    }).join(';');
  };
  const pick = (cs, b, parentCs, isRoot) => {
    const out = {};
    OWN.forEach((p) => { const v = cs.getPropertyValue(p); if (v !== b[p]) out[p] = v; });
    const plain = baseline('div', 'http://www.w3.org/1999/xhtml');
    INH.forEach((p) => { const v = cs.getPropertyValue(p); if (isRoot || !parentCs || v !== parentCs.getPropertyValue(p) || b[p] !== plain[p]) out[p] = v; });
    // у отступов и скруглений пишем все четыре стороны, если поменялась хоть одна
    [['margin-top', 'margin-right', 'margin-bottom', 'margin-left'], ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'],
      ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius']].forEach((g) => {
      if (g.some((k) => k in out)) g.forEach((k) => { out[k] = cs.getPropertyValue(k); });
    });
    // блок по центру с max-width: поля слева и справа равны, пишем auto, чтобы центр сохранился на любой ширине
    if (out['margin-left'] && out['margin-left'] === out['margin-right'] && out['margin-left'] !== '0px' && cs.getPropertyValue('max-width') !== 'none') { out['margin-left'] = 'auto'; out['margin-right'] = 'auto'; }
    if (cs.getPropertyValue('display') !== 'flex' && cs.getPropertyValue('display') !== 'inline-flex' && cs.getPropertyValue('display') !== 'grid') { delete out['row-gap']; delete out['column-gap']; delete out['justify-content']; delete out['align-items']; delete out['flex-direction']; delete out['flex-wrap']; }
    return out;
  };
  // ширина и высота записываются, только если они заданы стилем: проверяем, меняется ли размер при auto
  const fixedSize = (el, cs) => {
    const r = {};
    const svg = el.namespaceURI === 'http://www.w3.org/2000/svg';
    if (el.tagName === 'IMG' || (svg && el.tagName.toLowerCase() === 'svg')) {
      const bb = el.getBoundingClientRect();
      r.width = Math.round(bb.width) + 'px'; r.height = Math.round(bb.height) + 'px';
      return r;
    }
    if (svg || cs.display === 'inline' || cs.display === 'none') return r;
    const w0 = el.getBoundingClientRect().width, h0 = el.getBoundingClientRect().height;
    const cw = cs.width, ch = cs.height;
    const sw = el.style.width, sh = el.style.height, sa = el.style.alignSelf;
    // в flex и grid элемент растягивается по соседям: на время проверки отключаем растяжение
    const pd = el.parentElement ? getComputedStyle(el.parentElement).display : '';
    if (/flex|grid/.test(pd)) el.style.alignSelf = 'flex-start';
    el.style.width = 'auto';
    if (Math.abs(el.getBoundingClientRect().width - w0) > 0.5) r.width = cw;
    el.style.width = sw;
    el.style.height = 'auto';
    if (Math.abs(el.getBoundingClientRect().height - h0) > 0.5) r.height = ch;
    el.style.height = sh;
    el.style.alignSelf = sa;
    return r;
  };
  const pseudoSpan = (el, which, elCs) => {
    const ps = getComputedStyle(el, which);
    const c = ps.getPropertyValue('content');
    if (!c || c === 'none' || c === 'normal') return null;
    const span = document.createElement('span');
    const m = c.match(/^"(.*)"$/);
    span.textContent = m ? m[1].replace(/\\"/g, '"') : '';
    const props = pick(ps, baseline('span', 'http://www.w3.org/1999/xhtml'), elCs, false);
    ['width', 'height'].forEach((p) => { const v = ps.getPropertyValue(p); if (v && v !== 'auto') props[p] = v; });
    span.setAttribute('style', decl(props));
    span.setAttribute('aria-hidden', 'true');
    return span;
  };
  const exportInline = () => {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-12000px;top:0;width:720px';
    host.innerHTML = `<div class="${mlClass(false)}">${letterHTML(false)}</div>`;
    document.body.appendChild(host);
    const root = host.firstElementChild;
    const live = [root].concat($$('*', root));
    // размеры считаем до любых правок
    const info = live.map((el) => {
      const cs = getComputedStyle(el);
      return { el, cs, size: cs.display === 'none' ? null : fixedSize(el, cs) };
    });
    const copyRoot = root.cloneNode(true);
    const copies = [copyRoot].concat($$('*', copyRoot));
    let svgs = 0;
    info.forEach(({ el, cs, size }, i) => {
      const c = copies[i];
      if (cs.display === 'none') { c.setAttribute('data-x', ''); return; }
      const parentCs = el === root ? null : getComputedStyle(el.parentElement);
      const props = pick(cs, baseline(el.tagName.toLowerCase(), el.namespaceURI), parentCs, el === root);
      Object.assign(props, size);
      if (el === root) { props['max-width'] = '720px'; props['margin-left'] = 'auto'; props['margin-right'] = 'auto'; props.width = '100%'; }
      if (el.tagName === 'IMG') props['max-width'] = '100%';
      if (el.tagName.toLowerCase() === 'svg') svgs++;
      const before = pseudoSpan(el, '::before', cs), after = pseudoSpan(el, '::after', cs);
      if (before) c.insertBefore(before, c.firstChild);
      if (after) c.appendChild(after);
      c.removeAttribute('class');
      const s = decl(props);
      if (s) c.setAttribute('style', s); else c.removeAttribute('style');
    });
    $$('[data-x]', copyRoot).forEach((el) => el.remove());
    const bg = hex(getComputedStyle(root).backgroundColor);
    host.remove();
    absUrls(copyRoot);
    return { html: doc('', copyRoot.outerHTML, bg), svgs };
  };

  // Стили в <style>: разметка с классами и весь email.css. Нужен доступ к файлу стилей, с диска Chrome его не дает
  let cssText = null;
  const loadCss = async () => {
    if (cssText) return cssText;
    const sh = Array.from(document.styleSheets).find((s) => s.href && /email\.css$/.test(s.href));
    if (sh) { try { cssText = Array.from(sh.cssRules).map((r) => r.cssText).join('\n'); return cssText; } catch (e) { /* правила закрыты, пробуем загрузить */ } }
    const r = await fetch('assets/email.css');
    if (!r.ok) throw new Error(r.status);
    cssText = await r.text();
    return cssText;
  };
  const exportCss = async () => {
    const css = await loadCss();
    const box = document.createElement('div');
    box.innerHTML = `<div class="${mlClass(false)}">${letterHTML(false)}</div>`;
    absUrls(box);
    const bg = st.theme === 'dk' ? '#282828' : '#EFEFEF';
    const css2 = css.replace(/url\((['"]?)(?!data:|https?:)([^)'"]+)\1\)/g, (m, q, u) => `url(${q}${new URL(u, new URL('assets/', base())).href}${q})`);
    return { html: doc(`<style>\n${css2}\n</style>\n`, box.innerHTML, bg), svgs: $$('svg', box).length };
  };

  const dx = $('#dx');
  let lastUrl = null, cur = '';
  const fileName = () => (st.subject || st.name || 'letter').toLowerCase().replace(/[^a-zа-я0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) + '.html';
  // архив для рассылки: табличная верстка как у верстальщиков (export.js)
  let lastZip = null;
  const exportZip = async () => {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-12000px;top:0;width:720px';
    host.innerHTML = `<div class="${mlClass(false)}">${letterHTML(false)}</div>`;
    document.body.appendChild(host);
    let res;
    try {
      res = window.CVMExport.build(host.firstElementChild, { camp: st.camp.n, variant: st.camp.v, url: st.camp.url, utm: st.camp.utm, source: st.camp.source || 'cvm', theme: st.theme, subject: st.subject, preheader: st.preheader, name: st.name });
    } finally { host.remove(); }
    const pk = await window.CVMExport.pack(res, { camp: st.camp.n, variant: st.camp.v, name: st.name && st.name !== 'Новое письмо' ? st.name : st.subject || st.name });
    return Object.assign(res, pk);
  };
  const runExport = async () => {
    const note = $('#dx-note');
    const a = $('#dx-dl');
    if (view.x === 'zip') {
      note.textContent = 'Собираю архив: таблицы, картинки, иконки в PNG…';
      $('#html').value = '';
      let r;
      try { r = await exportZip(); } catch (e) {
        note.innerHTML = `Не получилось собрать архив: ${esc(e.message)}. Картинки берутся с сайта, поэтому откройте конструктор на GitHub Pages, а не файлом с диска`;
        return;
      }
      cur = r.html;
      $('#html').value = cur;
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      if (lastZip) URL.revokeObjectURL(lastZip);
      lastUrl = URL.createObjectURL(new Blob([r.preview], { type: 'text/html;charset=utf-8' }));
      lastZip = URL.createObjectURL(r.zip);
      a.href = lastZip; a.download = r.name; a.textContent = 'Скачать .zip';
      const tips = [`<b>${esc(r.name)}</b>: index.html ${r.kb} КБ и ${r.count} картинок в images/ (${r.imgKb} КБ)`,
        'Верстка таблицами по правилам сверстанных писем: карточки 640, текст 580, кнопка VML для Outlook, ссылки {clickrate:…} с UTM, отписка {unsubscribe} и пиксель {messageopened}'];
      r.warn.forEach((w) => tips.push(esc(w)));
      if (r.kb > 100) tips.push('HTML больше 100 КБ: Gmail обрежет письмо');
      note.innerHTML = `<ul>${tips.map((t) => `<li>${t}</li>`).join('')}</ul>`;
      return;
    }
    a.textContent = 'Скачать .html';
    note.textContent = 'Собираю HTML…';
    $('#html').value = '';
    let r;
    try { r = view.x === 'css' ? await exportCss() : exportInline(); } catch (e) {
      note.innerHTML = 'Не получилось прочитать <code>email.css</code>: так бывает, если страница открыта как файл с диска. Откройте конструктор на сайте или выберите «Инлайн-стили»';
      return;
    }
    cur = r.html;
    $('#html').value = cur;
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(new Blob([cur], { type: 'text/html;charset=utf-8' }));
    a.href = lastUrl; a.download = fileName();
    const kb = Math.round(new Blob([cur]).size / 1024);
    const tips = [];
    tips.push(view.x === 'inline'
      ? 'Стили перенесены в атрибуты style, как их посчитал браузер на ширине 720. Мобильной версии и переключения темы в этом варианте нет'
      : 'Разметка с классами и весь email.css в &lt;style&gt;: письмо выглядит как на сайте, мобильная версия работает. Почтовые клиенты часть этих стилей не поддерживают');
    tips.push('Верстка на блоках div, flex и grid. Это черновик для верстальщика: Outlook для Windows такую верстку не соберет, в рассылке нужны таблицы');
    if (r.svgs) tips.push(`В письме ${r.svgs} SVG-иконок: Gmail и Outlook их не покажут, в верстке заменить на PNG ×2`);
    if (!/^https?:/.test(location.protocol)) tips.push(`Картинки ведут на сайт ${esc(SITE)}`);
    if (kb > 100) tips.push(`Размер ${kb} КБ: Gmail обрезает письма больше 102 КБ`);
    note.innerHTML = `${kb} КБ<ul>${tips.map((t) => `<li>${t}</li>`).join('')}</ul>`;
  };
  seg('#seg-x', 'x', runExport);
  $('#export').addEventListener('click', () => { dx.showModal(); runExport(); });
  $('#dx-close').addEventListener('click', () => dx.close());
  $('#dx-copy').addEventListener('click', () => copy(cur, $('#dx-note')));
  $('#dx-open').addEventListener('click', () => { if (lastUrl) window.open(lastUrl, '_blank', 'noopener'); });

  // ---------- инструмент для агента: проверка и сборка письма из JSON ----------
  // lint(письмо) → [{ level: error|warn|info, rule, message, where }]: ошибки блокируют запуск, предупреждения нет
  const SPAM = /(бесплатн|срочно|только сегодня|гарантир|100\s?%|выигр|подарок для вас|успейте|жми|кликни)/i;
  const lint = (s) => {
    const out = [];
    const add = (level, rule, message, where) => out.push({ level, rule, message, where: where || '' });
    const subj = String(s.subject || '').trim(), pre = String(s.preheader || '').trim();
    if (!subj) add('error', 'subject.missing', 'Нет темы письма', 'subject');
    else {
      if (subj.length > 60) add('warn', 'subject.long', `Тема ${subj.length} знаков: на телефоне видно около 40, на компьютере около 60`, 'subject');
      if (subj.length < 15) add('warn', 'subject.short', `Тема ${subj.length} знаков: из нее непонятно, о чем письмо`, 'subject');
      if ((subj.match(/!/g) || []).length > 1) add('warn', 'subject.exclaim', 'В теме больше одного «!»: почтовые фильтры считают это признаком спама', 'subject');
      if (/[A-ZА-Я]{5,}/.test(subj.replace(/ВАТС|ОАТС|SIM|eSIM|IP|ИНН|НДС|SMS|CRM|API|VPN/g, ''))) add('warn', 'subject.caps', 'В теме слово заглавными буквами: выглядит как крик и повышает риск спама', 'subject');
      if (SPAM.test(subj)) add('warn', 'subject.spam', 'В теме слово, на которое реагируют спам-фильтры и которое снижает доверие в B2B: ' + subj.match(SPAM)[0], 'subject');
      if (/—/.test(subj)) add('warn', 'text.dash', 'В теме длинное тире, в дизайн-системе его не ставим', 'subject');
    }
    if (!pre) add('error', 'preheader.missing', 'Нет прехедера: почта покажет вместо него первые слова письма', 'preheader');
    else {
      if (pre.length < 30 || pre.length > 110) add('warn', 'preheader.length', `Прехедер ${pre.length} знаков: в списке писем лучше всего видно от 40 до 100`, 'preheader');
      if (subj && pre.toLowerCase() === subj.toLowerCase()) add('warn', 'preheader.repeat', 'Прехедер повторяет тему: лучше продолжить ее мысль', 'preheader');
      if (/—/.test(pre)) add('warn', 'text.dash', 'В прехедере длинное тире, в дизайн-системе его не ставим', 'preheader');
    }
    const P = Array.isArray(s.parts) ? s.parts : [];
    if (!P.length) add('error', 'parts.empty', 'В письме нет блоков', 'parts');
    else if (P[0][0].indexOf('first.') !== 0 && !/^(text|mkt)\.letter$/.test(P[0][0])) add('warn', 'parts.first', 'Письмо начинается не с первого экрана: первым ставим блок группы «Первый экран»', 'parts[0]');
    P.forEach(([c, o], i) => {
      const w = `parts[${i}]`;
      const it = M.find(c);
      if (!it) { add('error', 'part.unknown', `Блока ${c} нет в каталоге`, w); return; }
      if (it.st === 'old') add('warn', 'part.old', `«${it.nm}»: архивный блок со старым логотипом`, w);
      if (it.g && it.g.id === 'foot') add('error', 'part.footer', `«${it.nm}» это подвал: его задают в поле foot, а не в parts`, w);
      if (it.warn && s.theme !== 'dk') add('warn', 'part.yellow', `«${it.nm}»: желтая заливка в темной теме почты станет бурой`, w);
      if (it.st === 'new' || it.st === 'mkt') add('info', 'part.approve', `«${it.nm}»: идея, в письмах ее еще не было, перед первой рассылкой согласовать`, w);
      if (o && typeof o === 'object') {
        const known = new Set((probe(c) || { keys: [] }).keys);
        if (/^mod\.(top|wide|under)$/.test(c) && o.img !== undefined && !(M.HEROES || {})[o.img]) add('error', 'param.img', `Иллюстрации «${o.img}» нет: возьмите id из illustrations.json`, `${w}.img`);
        if (o.ill !== undefined && o.ill !== false && o.ill !== '' && !(M.HEROES || {})[o.ill]) add('error', 'param.ill', `Иллюстрации «${o.ill}» нет: возьмите одну из options.ill в catalog.json или false`, `${w}.ill`);
        Object.keys(o).filter((k) => k !== '_html' && !known.has(k)).forEach((k) => add('warn', 'param.unknown', `У блока ${c} нет параметра «${k}», он не попадет в письмо`, `${w}.${k}`));
      }
    });
    if (P.filter(([c]) => c.indexOf('first.') === 0).length > 1) add('warn', 'parts.first2', 'В письме два первых экрана', 'parts');
    if (!s.foot) add('error', 'foot.missing', 'Нет подвала: отписка обязательна по ст. 18 38‑ФЗ', 'foot');
    else if (!M.find(s.foot)) add('error', 'foot.unknown', `Подвала ${s.foot} нет в каталоге`, 'foot');
    const cp = s.camp || {};
    if (!cp.n) add('error', 'camp.n', 'Не указан номер кампании: от него зависят имена архива и картинок', 'camp.n');
    else if (!/^\d{5,7}$/.test(String(cp.n))) add('warn', 'camp.n', `Номер кампании «${cp.n}» не похож на номер из шести цифр`, 'camp.n');
    if (cp.v && !/^[A-Z]$/.test(String(cp.v))) add('warn', 'camp.v', `Вариант «${cp.v}»: в архивах это одна заглавная латинская буква A, B, C, D`, 'camp.v');
    const url = String(cp.url || '').trim();
    if (!url) add('error', 'camp.url', 'Не указана ссылка кнопки и имиджа', 'camp.url');
    else {
      if (!/^https:\/\//.test(url)) add('error', 'camp.url.https', 'Ссылка не начинается с https://: почтовые сервисы помечают такие ссылки как небезопасные', 'camp.url');
      if (/\s/.test(url)) add('error', 'camp.url.space', 'В ссылке пробел: ссылка сломается', 'camp.url');
      if (/utm_/i.test(url)) add('warn', 'camp.url.utm', 'В ссылке уже есть UTM: конструктор добавит свои, получатся две метки', 'camp.url');
    }
    if (!cp.utm) add('error', 'camp.utm', 'Не указан utm_campaign', 'camp.utm');
    else if (!/^[a-z0-9_\-]+$/i.test(String(cp.utm))) add('warn', 'camp.utm', 'utm_campaign лучше писать латиницей, цифрами, «_» и «-»', 'camp.utm');
    if (/—/.test(JSON.stringify(P))) add('warn', 'text.dash', 'В тексте длинное тире, в дизайн-системе его не ставим', 'parts');
    return out;
  };
  // предупреждения выгрузки (строки из export.js) получают код правила
  const XRULES = [[/^Нет прехедера/i, 'preheader.missing'], [/ссылк[аи] на продукт/i, 'camp.url'], [/https/i, 'camp.url.https'], [/пробел/i, 'camp.url.space'], [/Прехедер/i, 'preheader.length'], [/Тема/i, 'subject.long'], [/номер кампании/i, 'camp.n'], [/alt/i, 'image.alt'], [/нет кнопки/i, 'button.none'], [/кнопок/i, 'button.many'], [/Картинки весят/i, 'images.weight'], [/весит/i, 'image.weight']];
  const xrule = (t) => (XRULES.find(([r]) => r.test(t)) || [0, 'export'])[1];
  const toB64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
  const linksOf = (html) => {
    const seen = {};
    (html.match(/\{(clickrate|minorclick):(?:\$\{[^}]*\}|[^}])+\}/g) || []).forEach((m) => {
      const [, type, raw] = m.match(/^\{(\w+):(.*)\}$/);
      const url = raw.replace(/&amp;/g, '&');
      const term = (url.match(/utm_term=([^&]+)/) || [])[1] || '';
      const k = type + url;
      if (seen[k]) seen[k].count++;
      else seen[k] = { type, place: term || (type === 'minorclick' ? 'служебная' : ''), url, count: 1 };
    });
    return Object.values(seen).concat((html.includes('{unsubscribe}') ? [{ type: 'unsubscribe', place: 'отписка', url: '{unsubscribe}', count: (html.match(/\{unsubscribe\}/g) || []).length }] : []));
  };
  const load = (letter) => {
    const o = typeof letter === 'string' ? JSON.parse(letter) : letter;
    if (!valid(o)) throw new Error('нужен список parts из пар [код, параметры]');
    st = norm(o); sel = 0; update();
    return st;
  };
  // сборка письма: html, архив в base64, картинки, ссылки и проверки
  const FATAL = new Set(['part.unknown', 'parts.empty', 'param.ill', 'param.img', 'format']);
  // проверка без отрисовки: письмо не меняет состояние конструктора
  const check = (letter) => {
    let o;
    try { o = typeof letter === 'string' ? JSON.parse(letter) : letter; } catch (e) { return [{ level: 'error', rule: 'format', message: 'Не JSON: ' + e.message, where: '' }]; }
    if (!valid(o)) return [{ level: 'error', rule: 'format', message: 'Нужен список parts из пар [код, {параметры}]', where: 'parts' }];
    return lint(norm(o));
  };
  const run = async (letter) => {
    let checks = letter ? check(letter) : lint(st);
    if (checks.some((c) => FATAL.has(c.rule))) return { ok: false, checks, built: false };
    if (letter) load(letter);
    checks = lint(st);
    const r = await exportZip();
    r.warn.forEach((t) => { const rule = xrule(t); if (!checks.some((c) => c.rule === rule)) checks.push({ level: 'warn', rule, message: t, where: 'export' }); });
    const sizeKb = Math.round(new Blob([r.html]).size / 1024 * 10) / 10;
    if (sizeKb > 100) checks.push({ level: 'error', rule: 'html.size', message: `HTML ${sizeKb} КБ: Gmail обрезает письма больше 102 КБ, отписка пропадет`, where: 'index.html' });
    if (!r.html.includes('{unsubscribe}')) {
      if (st.foot === 'footer.short') checks.push({ level: 'info', rule: 'unsubscribe.service', message: 'Сервисный подвал без отписки: так можно только для писем без рекламы (уведомления, счета, плановые работы). Для акции и продажи нужен footer.std', where: 'foot' });
      else checks.push({ level: 'error', rule: 'unsubscribe', message: 'В письме нет ссылки {unsubscribe}: в рекламном письме отписка обязательна (38‑ФЗ, ст. 18)', where: 'foot' });
    }
    if (!r.html.includes('{messageopened}')) checks.push({ level: 'warn', rule: 'pixel', message: 'Нет пикселя {messageopened}: открытия не посчитаются', where: 'foot' });
    const files = await Promise.all(r.blobs.map(async ([n, b]) => ({ name: n, size: b.size, b64: await toB64(b) })));
    return {
      ok: !checks.some((c) => c.level === 'error'), built: true, checks,
      name: r.name, html: r.html, zip: await toB64(r.zip), size_kb: sizeKb, images_kb: r.imgKb,
      images: files, links: linksOf(r.html), letter: clone(st),
    };
  };
  // каталог блоков для агента: код, группа, название, когда брать, статус, параметры с умолчаниями
  const catalog = () => M.CATALOG.concat(M.IDEAS).flatMap((g) => g.items.map((it) => {
    const p = probe(it.c) || { keys: [], defs: {} };
    const fields = {};
    p.keys.forEach((k) => { fields[k] = p.defs[k] === undefined ? '' : p.defs[k]; });
    return { code: it.c, group: g.id, group_name: g.name, name: it.nm, note: it.note || '', status: it.st, status_name: (M.STATUS[it.st] || [])[0] || '', used: it.st !== 'new' && it.st !== 'mkt', source: (it.src || []).map((x) => ({ name: x[0], url: x[1] })), warn: !!it.warn, footer: g.id === 'foot', parametric: !!probe(it.c), fields,
      labels: Object.fromEntries(p.keys.map((k) => [k, LABELS[k] || k])),
      options: Object.assign(p.keys.includes('ill') ? { ill: [false].concat(Object.keys(M.HEROES)) } : {}, /^mod\.(top|wide|under)$/.test(it.c) ? { img: Object.keys(M.HEROES) } : {}) };
  }));
  const illustrations = () => Object.keys(M.HEROES || {}).map((k) => ({ id: k, name: M.HEROES[k][1] }));
  const layouts = () => M.LAYOUTS.map((L) => ({ id: L.id, name: L.name, cat: L.cat, note: L.note || '', theme: L.theme, parts: clone(L.parts), foot: L.foot }));

  update();
  window.CVMBuilder = { get state() { return st; }, exportInline, exportCss, probe, lint, check, load, run, catalog, layouts, illustrations };
})();
