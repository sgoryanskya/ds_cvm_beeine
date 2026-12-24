#!/usr/bin/env node
/* Кампания агента-маркетолога: от гипотезы до передачи в запуск
     node tools/campaign.js new <папка> [--n 170001] [--name "Название"]   заготовка кампании
     node tools/campaign.js plan <папка>       тип теста, размер групп, заметный эффект → plan.json
     node tools/campaign.js check <папка>      факты, чистота теста, блоки, тексты → check.json
     node tools/campaign.js build <папка>      архивы и превью всех вариантов (tools/email-build.js)
     node tools/campaign.js handoff <папка>    документ для запуска: handoff.md и handoff.html
     node tools/campaign.js all <папка>        plan, check, build и handoff подряд
     node tools/campaign.js result <папка> [--save]   итоги по results.json → result.md, вывод в копилку
   Формат campaign.json описан в .claude/skills/b2b-marketer/references/campaign-format.md */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const S = require('./lib/stats'), L = require('./lib/letters');
const ROOT = path.join(__dirname, '..');
const KB = path.join(ROOT, 'email', 'knowledge');
const LEARN = path.join(ROOT, 'campaigns', 'learnings.json');

const read = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { throw new Error(`${path.relative(process.cwd(), p)}: ${e.message}`); } };
const has = (p) => fs.existsSync(p);
const save = (p, v) => fs.writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n');
const nf = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const pct = (v, d = 1) => `${(v * 100).toFixed(d).replace('.', ',')}%`;
const pp = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${(Math.abs(v) * 100).toFixed(2).replace('.', ',')} п. п.`;
const METRIC = {
  open: { name: 'открываемость', num: 'opened', den: 'delivered' },
  ctr: { name: 'клики от доставленных (CTR)', num: 'clicked', den: 'delivered' },
  cto: { name: 'клики от открывших (CTOR)', num: 'clicked', den: 'opened' },
  conversion: { name: 'заявки от доставленных', num: 'converted', den: 'delivered' },
  reply: { name: 'ответы от доставленных', num: 'replied', den: 'delivered' },
  retention: { name: 'удержание через 90 дней', num: 'retained', den: 'delivered' },
  support: { name: 'обращения в поддержку', num: 'support', den: 'delivered', lower: true },
  unsub: { name: 'отписки', num: 'unsub', den: 'delivered', lower: true },
};
const ELEMENT = { subject: 'тема', preheader: 'прехедер', envelope: 'тема и прехедер', sender: 'имя отправителя', cta: 'кнопка и призыв', content: 'содержание', offer: 'оффер', layout: 'структура и дизайн', timing: 'время отправки', program: 'письмо или цепочка против отсутствия письма', concept: 'концепция письма целиком', none: 'без теста' };

function load(dir) {
  const c = read(path.join(dir, 'campaign.json'));
  ['brief', 'hypothesis', 'test', 'variants', 'launch'].forEach((k) => { if (!c[k]) throw new Error(`campaign.json: нет раздела ${k}`); });
  if (!Array.isArray(c.variants) || !c.variants.length) throw new Error('campaign.json: нет вариантов');
  c.variants.forEach((v) => { if (!v.holdout) v.data = read(path.join(dir, v.letter)); });
  return c;
}
// варианты с письмом: контрольная группа (holdout) ничего не получает
const mailed = (c) => c.variants.filter((v) => !v.holdout);
const kb = (f) => { const p = path.join(KB, f + '.json'); return has(p) ? read(p) : null; };
const control = (c) => c.variants.find((v) => v.role === 'control') || c.variants[0];

// ---------- план теста ----------
function plan(c) {
  const t = c.test, k = c.variants.length;
  const out = { element: t.element, unit: t.unit || 'company', metric: t.metric, variants: k, notes: [] };
  if (t.element === 'none' || k === 1) {
    out.design = 'none';
    out.title = 'Без теста: одно письмо на весь сегмент';
    if (!t.why_no_test) out.notes.push('Напишите в test.why_no_test, почему решили не тестировать');
    return out;
  }
  if (!METRIC[t.metric]) throw new Error(`test.metric: нет метрики «${t.metric}», есть ${Object.keys(METRIC).join(', ')}`);
  if (METRIC[t.metric].lower && t.mde_rel > 0) throw new Error(`test.mde_rel: метрика «${METRIC[t.metric].name}» должна падать, поставьте отрицательное число`);
  ['base', 'baseline', 'mde_rel'].forEach((f) => { if (!(f === 'mde_rel' && METRIC[t.metric].lower ? t[f] < 0 : t[f] > 0)) throw new Error(`test.${f}: нужно число больше нуля`); });
  const alpha = t.alpha || 0.05, power = t.power || 0.8, comparisons = k - 1;
  const de = S.deff(t.contacts_per_company, t.icc);
  // для CTOR знаменатель это открывшие, поэтому группы пересчитываем через открываемость
  const reach = t.metric === 'cto' ? t.open_rate : 1;
  if (!reach) throw new Error('test.open_rate: для метрики cto нужна открываемость');
  const arg = { p: t.baseline, alpha, power, comparisons, de };
  // группы могут быть неравными: при контрольной группе 10% решает её размер
  const share = c.variants.map((v) => v.share || 1), total = share.reduce((a, b) => a + b, 0);
  const equal = share.every((x) => x === share[0]), ci = c.variants.indexOf(control(c));
  if (!equal && k > 2) throw new Error('variants.share: неравные группы считаем только для двух вариантов');
  if (!equal) arg.ratio = share[1 - ci] / share[ci];
  const need = Math.ceil(S.sampleSize({ ...arg, lift: t.mde_rel }) / reach);
  const can = Math.floor(t.base * share[ci] / total);
  // для метрик, которые должны падать, наименьший эффект ищем только среди приростов, поэтому его не показываем
  const seen = METRIC[t.metric].lower ? undefined : S.mde({ ...arg, n: Math.floor(can * reach) });
  out.groups = Object.fromEntries(c.variants.map((v, i) => [v.v, Math.floor(t.base * share[i] / total)]));
  const holdout = c.variants.some((v) => v.holdout);
  Object.assign(out, { alpha, power, design_effect: +de.toFixed(3), base: t.base, baseline: t.baseline, target_lift: t.mde_rel, need_per_variant: need, available_per_variant: can, detectable_lift: seen == null ? null : +seen.toFixed(4) });
  if (need <= can) {
    out.enough = true;
    // победителя досылаем остальным, если в тест хватает заметно меньше базы
    if (holdout || !equal) {
      out.design = holdout ? 'holdout' : 'split'; out.per_variant = can; out.rest = 0;
      out.title = holdout ? `Контрольная группа без письма: ${nf(can)}, остальные ${nf(t.base - can)} получают письмо` : `Тест на всей базе с неравными группами, контроль ${nf(can)}`;
    } else if (need * k <= t.base * 0.6 && t.rollout !== false) {
      out.design = 'test-rollout'; out.per_variant = need; out.rest = t.base - need * k; c.variants.forEach((v) => { out.groups[v.v] = need; });
      out.title = `Тест на части базы: по ${nf(need)} на вариант, победитель уходит остальным ${nf(out.rest)}`;
    } else {
      out.design = 'split'; out.per_variant = can; out.rest = t.base - can * k;
      out.title = `Тест на всей базе: по ${nf(can)} на вариант`;
    }
  } else {
    out.enough = false; out.design = 'directional'; out.per_variant = can; out.rest = t.base - can * k;
    out.sends_needed = Math.ceil(need / can);
    out.title = `База мала для надёжного вывода: ${holdout ? 'в контроле' : 'на вариант'} ${nf(can)} при нужных ${nf(need)}`;
    if (holdout) out.notes.push('Увеличьте долю контрольной группы или копите данные дольше');
    if (seen !== undefined) out.notes.push(seen == null ? 'На такой базе не виден ни один реальный прирост: тест не даст ответа' : `На этой базе виден только прирост от ${pct(seen, 0)}, меньший результат может быть случайным`);
    out.notes.push(`Чтобы проверить изменение на ${pct(Math.abs(t.mde_rel), 0)}, повторите одну и ту же проверку в ${out.sends_needed} рассылках и сложите результаты`);
    if (t.element !== 'concept' && !holdout) out.notes.push('Или сравните более разные письма: element «concept», два разных подхода вместо одной детали');
    if (k > 2) out.notes.push(`Уберите лишние варианты: при двух вместо ${k} на каждый придётся ${nf(t.base / 2)} получателей`);
  }
  if (t.metric === 'open') out.notes.push('Открываемость завышают Apple Mail и почтовые прокси, поэтому победителя подтверждаем кликами');
  if (t.metric === 'cto' && ['subject', 'preheader', 'envelope', 'sender'].includes(t.element)) out.notes.push('Тема меняет состав открывших, поэтому CTOR здесь несравним: берите ctr или conversion');
  if (out.unit !== 'company') out.notes.push('Коллеги из одной компании могут получить разные письма: делите по ИНН, а не по адресу');
  return out;
}

// ---------- проверка ----------
const PROMISE = [/бесплатн/i, /скидк/i, /в подарок|подар(?:ок|ки|им|ит)/i, /гарантир/i, /без абонентской платы/i, /кешб[эе]к|кэшб[эе]к/i, /дешевле/i, /быстрее/i, /лучш(?:ий|ая|ее|ие|его|их)/i, /единственн/i, /№\s?1/];
const digits = (s) => s.replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, '$1').match(/\d+(?:[.,]\d+)?/g) || [];
const plainText = (s) => String(s || '').replace(/<[^>]+>/g, '');

function diff(a, b) {
  const d = [];
  ['subject', 'preheader', 'theme', 'foot'].forEach((k) => { if ((a[k] || '') !== (b[k] || '')) d.push(k); });
  const pa = a.parts, pb = b.parts;
  if (pa.map((p) => p[0]).join() !== pb.map((p) => p[0]).join()) d.push('blocks');
  else pa.forEach(([code, o], i) => {
    const o2 = pb[i][1] || {};
    new Set(Object.keys(o || {}).concat(Object.keys(o2))).forEach((k) => {
      if (JSON.stringify((o || {})[k]) !== JSON.stringify(o2[k])) d.push(k === 'button' || code.startsWith('cta.') ? 'button' : 'text');
    });
  });
  return [...new Set(d)];
}
const ALLOWED = { subject: ['subject'], preheader: ['preheader'], envelope: ['subject', 'preheader'], cta: ['button'], content: ['text', 'button', 'blocks'], offer: ['text', 'button'], layout: ['blocks', 'theme', 'text'], sender: [], timing: [], concept: null };
const DIFF_RU = { subject: 'тема', preheader: 'прехедер', theme: 'светлая или тёмная тема', foot: 'подвал', blocks: 'набор блоков', text: 'текст блоков', button: 'кнопка' };

function check(c, copy) {
  const errors = [], warnings = [], blockers = [];
  const err = (rule, message, where) => errors.push({ rule, message, where });
  const warn = (rule, message, where) => warnings.push({ rule, message, where });
  const h = c.hypothesis, facts = c.brief.facts || [];

  // гипотеза и бриф
  ['because', 'change', 'expect', 'metric'].forEach((k) => { if (!h[k]) err('гипотеза', `Не заполнено поле ${k}`, 'hypothesis'); });
  if (!(h.evidence || []).length) warn('гипотеза', 'Нет ссылок на базу знаний (evidence): гипотеза держится на мнении', 'hypothesis');
  const HY = kb('hypotheses'), FA = kb('facts');
  const src = HY && h.id && HY.find((x) => x.id === h.id);
  if (HY && h.id && !src) err('гипотеза', `В базе знаний нет гипотезы ${h.id}`, 'hypothesis');
  if (FA) (h.evidence || []).filter((id) => /^F-/.test(id) && !FA.some((f) => f.id === id)).forEach((id) => err('гипотеза', `В базе знаний нет факта ${id}`, 'hypothesis'));
  if (src && src.risk) warn('гипотеза', `Риск из базы знаний: ${src.risk}`, 'hypothesis');
  if (h.metric && c.test.metric && h.metric !== c.test.metric) err('гипотеза', `Метрика гипотезы ${h.metric}, а тест считает ${c.test.metric}`, 'test');
  ['goal', 'segment', 'offer', 'landing'].forEach((k) => { if (!c.brief[k]) err('бриф', `Не заполнено поле ${k}`, 'brief'); });
  facts.filter((f) => !f.confirmed).forEach((f) => blockers.push(`Подтвердить факт: ${f.text}`));

  // чистота теста: варианты отличаются только тем, что проверяем
  const hold = c.variants.some((v) => v.holdout), A = control(c), el = c.test.element;
  if (hold && (c.variants.length !== 2 || !A.holdout)) err('тест', 'Контрольная группа без письма: нужно ровно два варианта, контролем стоит holdout', 'variants');
  if (hold !== (el === 'program')) err('тест', 'element «program» и вариант с holdout ставят вместе', 'test');
  if (hold && !['conversion', 'retention', 'support'].includes(c.test.metric)) err('тест', 'Контрольная группа писем не получает, поэтому сравнивать можно только conversion, retention или support', 'test');
  if (!(el in ALLOWED) && !['none', 'program'].includes(el)) err('тест', `Неизвестный element «${el}»`, 'test');
  if (c.variants.length > 1 && el === 'none') err('тест', 'Вариантов несколько, а element «none»', 'test');
  if (new Set(c.variants.map((v) => v.v)).size !== c.variants.length) err('тест', 'Буквы вариантов повторяются', 'variants');
  if (!hold) c.variants.filter((v) => v !== A).forEach((v) => {
    const d = diff(A.data, v.data), ok = ALLOWED[el];
    if (el in ALLOWED && ok) {
      const extra = d.filter((x) => !ok.includes(x));
      if (extra.length) err('чистота теста', `Проверяем «${ELEMENT[el]}», но отличается ещё: ${extra.map((x) => DIFF_RU[x]).join(', ')}`, v.v);
    }
    if (!d.length && !['sender', 'timing'].includes(el)) err('чистота теста', `Вариант ${v.v} не отличается от ${A.v}`, v.v);
  });

  // письма
  const known = facts.map((f) => plainText(f.text)).concat(c.brief.landing || '');
  const knownNums = new Set(known.flatMap(digits).map((x) => x.replace(',', '.')));
  const seen = new Set();
  mailed(c).forEach((v) => {
    const l = v.data, items = [{ field: 'subject', text: l.subject || '', where: `${v.v} · тема` }, { field: 'preheader', text: l.preheader || '', where: `${v.v} · прехедер` }];
    if (!l.subject) err('письмо', 'Нет темы', v.v);
    if (!l.preheader) err('письмо', 'Нет прехедера', v.v);
    if (!l.foot) err('письмо', 'Нет подвала с отпиской', v.v);
    if ((l.camp || {}).v !== v.v) err('письмо', `В camp.v стоит «${(l.camp || {}).v || ''}», а вариант ${v.v}`, v.v);
    if ((l.camp || {}).n !== c.n) err('письмо', `Номер кампании в письме «${(l.camp || {}).n || ''}» не совпадает с ${c.n}`, v.v);
    if ((l.camp || {}).url !== c.brief.landing) err('письмо', 'Ссылка письма не совпадает с brief.landing', v.v);
    if (l.parts && l.parts[0] && !/^first\./.test(l.parts[0][0]) && l.parts[0][0] !== 'mkt.letter') err('письмо', 'Первым должен стоять блок первого экрана', v.v);
    (l.parts || []).forEach(([code, o], i) => {
      const where = `${v.v} · блок ${i + 1} ${code}`, b = L.block(code, o);
      if (!b) { err('блоки', 'Такого блока нет в каталоге', where); return; }
      if (b.it.st === 'old') err('блоки', 'Блок из архива, в новых письмах не используем', where);
      if (b.it.warn && l.theme !== 'dk') err('блоки', 'Жёлтая заливка станет бурой в тёмной теме почты', where);
      if (b.it.st === 'new' || b.it.st === 'mkt') warn('блоки', 'Нового блока ещё нет в Figma, согласуйте перед первой отправкой', where);
      b.texts.forEach((t) => {
        if (t.sample) err('образец', `Остался текст образца: «${t.text.slice(0, 70)}»`, where);
        items.push({ ...t, where });
      });
    });
    items.forEach((t) => {
      const key = v.v + t.where + t.text;
      if (!t.text || seen.has(key)) return;
      seen.add(key);
      // числа и обещания только из подтверждённых фактов брифа, номера шагов не считаем
      if (!/^0?\d$/.test(t.text)) digits(t.text).forEach((n) => { if (!knownNums.has(n.replace(',', '.'))) err('факты', `Числа ${n} нет в фактах брифа: «${t.text.slice(0, 70)}»`, t.where); });
      PROMISE.forEach((re) => { const m = t.text.match(re); if (m && !known.some((k) => re.test(k))) err('факты', `Обещание «${m[0]}» не подтверждено фактом брифа`, t.where); });
      if (copy) copy.check(t.text, { channel: 'email', field: t.field }).forEach((r) => (r.level === 'error' ? err : warn)(`текст: ${r.rule}`, r.message + (r.fragment ? ` («${r.fragment}»)` : ''), t.where));
    });
  });
  if (!copy) err('текст', 'Нет проверки копирайтера email/assets/copy-rules.js', 'letters');

  // запуск
  const N = c.launch;
  Object.entries({ segment_rule: 'Описать сегмент', exclusions: 'Указать, кому не отправлять', send_at: 'Назначить дату и время отправки', from_name: 'Указать имя отправителя', owner: 'Назначить ответственного за запуск' }).forEach(([k, name]) => { if (!N[k] || !N[k].length) blockers.push(`${name} (launch.${k})`); });
  if (!N.consent) blockers.push('Подтвердить согласие получателей на рекламу по ст. 18 38‑ФЗ (launch.consent)');
  if (!N.test_send) blockers.push('Отправить тестовое письмо в Outlook, Gmail, Яндекс и Mail.ru (launch.test_send)');
  return { ok: !errors.length, ready: !errors.length && !blockers.length, errors, warnings, blockers };
}
function copyRules() {
  const p = path.join(ROOT, 'email', 'assets', 'copy-rules.js');
  return has(p) ? require(p) : null;
}

// ---------- сборка ----------
function build(c, dir) {
  const tool = path.join(ROOT, 'tools', 'email-build.js');
  if (!has(tool)) throw new Error('нет tools/email-build.js');
  const out = {};
  mailed(c).forEach((v) => {
    const to = path.join(dir, 'out', v.v);
    fs.mkdirSync(to, { recursive: true });
    // старый отчёт убираем, чтобы не принять его за результат этой сборки
    fs.rmSync(path.join(to, 'report.json'), { force: true });
    const r = spawnSync(process.execPath, [tool, path.join(dir, v.letter), '--out', to, '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const rep = path.join(to, 'report.json');
    out[v.v] = has(rep) ? read(rep) : { ok: false, errors: [{ rule: 'сборка', message: (r.stderr || r.stdout || 'сборщик не ответил').trim().slice(-600) }], warnings: [] };
    if (r.status !== 0) out[v.v].ok = false;
  });
  return out;
}

// ---------- документ для запуска ----------
function handoff(c, dir, pl, ch) {
  const N = c.launch, h = c.hypothesis, t = c.test;
  const blockers = ch.blockers.slice();
  if (!ch.ok) blockers.unshift(`Исправить ошибки проверки: ${ch.errors.length}`);
  const parts = mailed(c).map((v) => {
    const at = path.join(dir, 'out', v.v);
    const rep = has(path.join(at, 'report.json')) ? read(path.join(at, 'report.json')) : null;
    const pas = has(path.join(at, 'passport.json')) ? read(path.join(at, 'passport.json')) : null;
    if (!rep) blockers.push(`Собрать архив варианта ${v.v}`);
    else if (!rep.ok) blockers.push(`Исправить сборку варианта ${v.v}`);
    // архив старше письма: собрали до последней правки
    else if (fs.statSync(path.join(at, 'report.json')).mtimeMs < fs.statSync(path.join(dir, v.letter)).mtimeMs) blockers.push(`Пересобрать вариант ${v.v}: письмо менялось после сборки`);
    return { v, rep, pas };
  });
  const D = [], H = (x) => D.push(['h', x]), P = (x) => D.push(['p', x]), U = (x) => x.length && D.push(['ul', x]), TB = (head, rows) => D.push(['t', head, rows]);
  D.push(['h1', `${c.n} · ${c.name}`]);
  P(blockers.length ? '**Статус: черновик, запускать нельзя**' : '**Статус: готово к запуску**');
  if (blockers.length) { H('Что закрыть до запуска'); U(blockers); }
  H('Коротко');
  TB(['Параметр', 'Значение'], [['Цель', c.brief.goal], ['Продукт', c.product || ''], ['Кому', N.segment_rule || c.brief.segment], ['Не отправлять', [].concat(N.exclusions || []).join('; ')], ['Когда', N.send_at || ''], ['Отправитель', [N.from_name, N.reply_to].filter(Boolean).join(', ')], ['Ссылка', c.brief.landing], ['Ответственный', N.owner || '']]);
  H('Письма');
  TB(['Вариант', 'Тема', 'Прехедер', 'Архив', 'Вес HTML'], parts.map(({ v, rep, pas }) => [`${v.v}${v === control(c) && c.variants.length > 1 ? ', контроль' : ''}`, v.data.subject, v.data.preheader, (pas && pas.archive) || (rep && rep.files && rep.files.zip && path.basename(rep.files.zip)) || 'не собран', rep && rep.size_kb ? `${rep.size_kb} КБ` : '']));
  parts.forEach(({ v, pas }) => { const main = ((pas && pas.links) || []).filter((x) => x.type === 'clickrate'); if (main.length) { P(`Целевые ссылки варианта ${v.v}`); TB(['Место', 'Адрес'], main.map((x) => [{ but: 'кнопка', img: 'картинка', link: 'ссылка в тексте' }[x.place] || x.place, x.url])); } });
  parts.forEach(({ v }) => { ['preview-720-light.png', 'preview-360-light.png'].forEach((f) => { if (has(path.join(dir, 'out', v.v, f))) D.push(['img', `out/${v.v}/${f}`, `Вариант ${v.v}, ${f.includes('720') ? 'компьютер' : 'телефон'}`]); }); });
  H('Гипотеза');
  U([`Наблюдение: ${h.because}`, `Меняем: ${h.change}`, `Ждём: ${h.expect}`, `Основа: ${(h.evidence || []).join(', ') || 'нет ссылок'}`]);
  H('Тест');
  P(pl.title);
  if (pl.design !== 'none') {
    TB(['Параметр', 'Значение'], [['Проверяем', ELEMENT[t.element]], ['Главная метрика', METRIC[t.metric].name], ['Сейчас', pct(t.baseline)], ['Ищем изменение от', pct(t.mde_rel, 0).replace('-', '−')], [pl.design === 'holdout' ? 'Нужно в контроле' : 'Нужно на вариант', nf(pl.need_per_variant)], ...c.variants.map((v) => [v.holdout ? `${v.v}, письмо не получает` : `Вариант ${v.v}, адресов`, nf(pl.groups[v.v])]), ['Уровень значимости и мощность', `${pct(pl.alpha, 0)} и ${pct(pl.power, 0)}`]]);
    U([pl.unit === 'company' ? 'Делим случайно по компаниям (ИНН): все контакты одной компании получают один вариант' : 'Делим случайно по контактам',
      t.element === 'timing' ? 'Варианты отправляем в разное время, указанное в плане' : 'Все варианты отправляем одновременно',
      `Итоги смотрим через ${t.days || 7} дней, раньше победителя не выбираем`,
      ...(pl.design === 'test-rollout' ? [`Остальным ${nf(pl.rest)} отправляем победителя, при ничьей контроль`] : []), ...pl.notes]);
  }
  H('Когда остановить');
  U(N.stop || ['жалобы на спам выше 0,3% от доставленных', 'несуществующих адресов больше 5%', 'ссылка, отписка или форма заявки не работают']);
  H('Перед отправкой');
  U(['архив загружен, картинки на месте', 'тема и прехедер скопированы из таблицы выше', 'переменные ${Номер_кампании} и ${Подмеханика} заполнены, у вариантов разная подмеханика', 'тестовое письмо открыто в Outlook, Gmail, Яндекс Почте и Mail.ru, в светлой и тёмной теме и на телефоне', 'кнопка ведёт на нужную страницу, UTM видны в адресе', 'в письме есть метки {unsubscribe}, {messageopened} и {antibot}', 'отписка работает', 'сегмент проверен на исключения и частоту писем']);
  H('Что вернуть после рассылки');
  P('Заполните results.json в папке кампании: по каждому варианту sent, delivered, opened, clicked, converted, unsub, complaints. Для контрольной группы без письма нужны assigned и converted, для остальных тоже добавьте assigned. Агент посчитает итог командой `node tools/campaign.js result`');
  if (ch.warnings.length) { H('Замечания проверки'); U([...new Set(ch.warnings.map((w) => `${w.where}: ${w.message}`))]); }

  const cell = (x) => String(x == null ? '' : x).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const md = D.map((d) => ({ h1: () => `# ${d[1]}`, h: () => `## ${d[1]}`, p: () => d[1], ul: () => d[1].map((x) => `- ${x}`).join('\n'), img: () => `![${d[2]}](${d[1]})`, t: () => [`| ${d[1].join(' | ')} |`, `|${d[1].map(() => '---').join('|')}|`, ...d[2].map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n') }[d[0]]())).join('\n\n') + '\n';
  const e = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const inl = (x) => e(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');
  const body = D.map((d) => ({ h1: () => `<h1>${e(d[1])}</h1>`, h: () => `<h2>${e(d[1])}</h2>`, p: () => `<p${/^\*\*Статус/.test(d[1]) ? ` class="st ${blockers.length ? 'no' : 'ok'}"` : ''}>${inl(d[1])}</p>`, ul: () => `<ul>${d[1].map((x) => `<li>${inl(x)}</li>`).join('')}</ul>`, img: () => `<figure><img src="${e(d[1])}" alt="${e(d[2])}"><figcaption>${e(d[2])}</figcaption></figure>`, t: () => `<div class="tw"><table><thead><tr>${d[1].map((x) => `<th>${e(x)}</th>`).join('')}</tr></thead><tbody>${d[2].map((r) => `<tr>${r.map((x) => `<td>${e(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` }[d[0]]())).join('\n').replace(/(?:<figure>[\s\S]*?<\/figure>\n?)+/g, (m) => `<div class="pv">${m}</div>`);
  const html = `<!doctype html>\n<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(c.n)} · ${e(c.name)}</title><style>
body{font:16px/1.5 Arial,sans-serif;color:#141414;background:#F3F3F3;margin:0;padding:24px 16px}main{max-width:960px;margin:auto;background:#fff;border-radius:16px;padding:32px}h1{font-size:28px;line-height:1.2;margin:0 0 16px}h2{font-size:20px;margin:32px 0 12px}.st{padding:12px 16px;border-radius:12px;border:2px solid #FFC800}.st.no{border-color:#D3382F}td:first-child{white-space:nowrap}.tw{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:15px}th,td{text-align:left;vertical-align:top;padding:8px 12px;border-top:1px solid #DDD;overflow-wrap:anywhere}th{font-size:13px;color:#696A6A;white-space:nowrap}ul{margin:12px 0 0;padding-left:20px}li+li{margin-top:6px}.pv{display:flex;gap:16px;align-items:flex-start;overflow-x:auto;margin-top:16px}figure{margin:0;flex:0 0 auto}figure img{height:640px;width:auto;border:1px solid #DDD;border-radius:12px}figcaption{font-size:13px;color:#696A6A;margin-top:6px}code{font-size:14px;background:#F3F3F3;padding:1px 5px;border-radius:4px}
</style></head><body><main>\n${body}\n</main></body></html>\n`;
  return { md, html, blockers };
}

// ---------- итоги ----------
function result(c, res) {
  const t = c.test, A = control(c), V = c.variants, hold = V.some((v) => v.holdout);
  // с контрольной группой считаем от всех, кого распределили, а не от доставленных: у неё доставок нет
  const X = METRIC[t.metric] && { ...METRIC[t.metric], ...(hold ? { den: 'assigned' } : {}) };
  if (!X || V.length < 2) throw new Error('в кампании нет теста, сравнивать нечего');
  const row = (v) => { const r = res.variants && res.variants[v.v]; if (!r) throw new Error(`results.json: нет варианта ${v.v}`); return r; };
  V.forEach((v) => {
    const r = row(v), where = `results.json, вариант ${v.v}`;
    (v.holdout ? [X.num, X.den] : ['sent', 'delivered', X.num, X.den]).forEach((f) => { if (!Number.isInteger(r[f]) || r[f] < 0) throw new Error(`${where}: поле ${f} должно быть целым числом`); });
    if ((!v.holdout && (r.delivered > r.sent || !r.delivered)) || r[X.num] > r[X.den] || !r[X.den]) throw new Error(`${where}: числа не сходятся, проверьте ${X.num} и ${X.den}`);
  });
  const de = S.deff(t.contacts_per_company, t.icc), alpha = t.alpha || 0.05, a = row(A);
  const split = S.srm(V.map((v) => row(v)[hold ? 'assigned' : 'sent']), V.map((v) => v.share || 1));
  const stop = [], warn = [], rows = [];
  if (split.p < 0.001) stop.push('Деление на группы не совпало с планом: результату верить нельзя, проверьте, как отбирали получателей');
  V.forEach((v) => { if (v.holdout) return; const r = row(v), q = (r.complaints || 0) / r.delivered; if (q >= 0.003) stop.push(`Вариант ${v.v}: жалобы ${pct(q, 2)}, порог 0,3%`); else if (q > 0.001) warn.push(`Вариант ${v.v}: жалобы ${pct(q, 2)}, выше 0,1%. Не расширяйте рассылку, проверьте согласия и сегмент`); });
  V.filter((v) => v !== A).forEach((v) => {
    const r = row(v), m = S.compare({ x1: a[X.num], n1: a[X.den], x2: r[X.num], n2: r[X.den], alpha, comparisons: V.length - 1, de });
    const few = Math.min(a[X.num], r[X.num], a[X.den] - a[X.num], r[X.den] - r[X.num]) < 10;
    const g = !hold && t.metric !== 'unsub' && r.unsub != null && a.unsub != null && r.unsub + a.unsub >= 10 ? S.compare({ x1: a.unsub, n1: a.delivered, x2: r.unsub, n2: r.delivered, de }) : null;
    const guard = !!(g && g.diff > 0 && g.worse < 0.05);
    const sig = m.p < alpha / (V.length - 1) && !few;
    const verdict = split.p < 0.001 ? 'invalid' : !sig ? 'inconclusive' : (X.lower ? m.diff > 0 : m.diff < 0) ? 'lose' : guard ? 'guard' : 'win';
    rows.push({ v: v.v, ...m, few, guard, verdict });
  });
  const wins = rows.filter((r) => r.verdict === 'win').sort((x, y) => (X.lower ? x.diff - y.diff : y.diff - x.diff));
  return { metric: t.metric, control: A.v, rate: a[X.num] / a[X.den], srm_p: split.p, stop, warn, rows, winner: split.p < 0.001 || stop.length ? null : wins.length ? wins[0].v : null };
}
const VERDICT = { win: 'лучше контроля', lose: 'хуже контроля', inconclusive: 'разница не доказана', guard: 'метрика выросла, но выросли и отписки', invalid: 'тест недействителен' };
function resultMd(c, r) {
  const o = [`# Итоги: ${c.n} · ${c.name}`, '', `Метрика: ${METRIC[r.metric].name}. Контроль ${r.control}: ${pct(r.rate, 2)}`, '', '| Вариант | Результат | Разница | 95% интервал | p | Вывод |', '|---|---|---|---|---|---|'];
  r.rows.forEach((x) => o.push(`| ${x.v} | ${pct(x.p2, 2)} | ${pp(x.diff)} | от ${pp(x.ci[0])} до ${pp(x.ci[1])} | ${x.p < 0.001 ? '<0,001' : x.p.toFixed(3).replace('.', ',')} | ${VERDICT[x.verdict]}${x.few ? ', мало событий' : ''} |`));
  o.push('', r.winner ? `**Победитель: ${r.winner}**` : r.rows.every((x) => x.verdict === 'inconclusive') ? '**Победителя нет.** Это не значит, что варианты одинаковы: данных не хватило, чтобы увидеть разницу' : '**Победителя нет, оставляем контроль**', '');
  r.stop.concat(r.warn).forEach((s) => o.push(`- ${s}`));
  return o.join('\n').replace('95% интервал', `${pct(1 - (c.test.alpha || 0.05), 0)} интервал`) + '\n';
}

// ---------- заготовка ----------
function scaffold(dir, n, name) {
  if (has(path.join(dir, 'campaign.json'))) throw new Error('в папке уже есть campaign.json');
  fs.mkdirSync(path.join(dir, 'letters'), { recursive: true });
  const letter = (v) => ({ name, subject: '', preheader: '', theme: 'l', parts: [['first.ill', {}], ['cta.one', {}]], foot: 'footer.std', camp: { n, v, url: '', utm: '', source: 'cvm' } });
  ['A', 'B'].forEach((v) => save(path.join(dir, 'letters', `${v}.json`), letter(v)));
  save(path.join(dir, 'campaign.json'), {
    n, name, product: '',
    brief: { goal: '', stage: '', segment: '', role: '', pain: '', offer: '', landing: '', facts: [{ text: '', source: '', confirmed: false }] },
    hypothesis: { id: '', because: '', change: '', expect: '', metric: 'ctr', evidence: [] },
    test: { element: 'subject', metric: 'ctr', unit: 'company', base: 0, contacts_per_company: 1, baseline: 0, mde_rel: 0.3, alpha: 0.05, power: 0.8, days: 7 },
    variants: [{ v: 'A', role: 'control', letter: 'letters/A.json', share: 1 }, { v: 'B', letter: 'letters/B.json', share: 1 }],
    launch: { segment_rule: '', exclusions: [], send_at: '', from_name: '', reply_to: '', owner: '', consent: false, test_send: false },
  });
}

// ---------- командная строка ----------
function main(argv) {
  const [cmd, d] = argv, opt = (k) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : undefined; };
  if (!cmd || !d || cmd === '--help') { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].split('/*')[1]); return cmd === '--help' ? 0 : 2; }
  const dir = path.resolve(d);
  if (cmd === 'new') { scaffold(dir, opt('--n') || '000000', opt('--name') || path.basename(dir)); console.log(`Заготовка: ${d}/campaign.json и письма в ${d}/letters`); return 0; }
  const c = load(dir), all = cmd === 'all';
  let code = 0, pl, ch;
  if (all || cmd === 'plan' || cmd === 'handoff') {
    pl = plan(c); save(path.join(dir, 'plan.json'), pl);
    if (cmd !== 'handoff') { console.log(pl.title); pl.notes.forEach((x) => console.log('  ' + x)); }
  }
  if (all || cmd === 'check' || cmd === 'handoff') {
    ch = check(c, copyRules()); save(path.join(dir, 'check.json'), ch);
    if (cmd !== 'handoff') {
      ch.errors.forEach((x) => console.log(`ошибка  [${x.rule}] ${x.where}: ${x.message}`));
      ch.warnings.forEach((x) => console.log(`совет   [${x.rule}] ${x.where}: ${x.message}`));
      console.log(ch.ok ? 'Проверка пройдена' : `Ошибок: ${ch.errors.length}`);
    }
    if (!ch.ok) code = 1;
  }
  if (all || cmd === 'build') {
    const r = build(c, dir);
    Object.keys(r).forEach((v) => { console.log(`${v}: ${r[v].ok ? 'архив собран' : 'сборка не прошла'}`); (r[v].errors || []).forEach((x) => console.log(`  ошибка: ${x.message}`)); if (!r[v].ok) code = 1; });
  }
  if (all || cmd === 'handoff') {
    const h = handoff(c, dir, pl, ch);
    save(path.join(dir, 'handoff.md'), h.md); save(path.join(dir, 'handoff.html'), h.html);
    console.log(h.blockers.length ? `Документ для запуска: черновик, осталось закрыть ${h.blockers.length}` : 'Документ для запуска: готово');
  }
  if (cmd === 'result') {
    const res = read(path.join(dir, 'results.json')), r = result(c, res);
    save(path.join(dir, 'result.md'), resultMd(c, r)); console.log(resultMd(c, r));
    if (argv.includes('--save')) {
      if (res.simulated) throw new Error('данные учебные (simulated), в копилку выводов их не пишем');
      const list = has(LEARN) ? read(LEARN) : [];
      const rec = { campaign: c.n, date: new Date().toISOString().slice(0, 10), hypothesis: c.hypothesis.id, segment: c.brief.segment, element: c.test.element, change: c.hypothesis.change, metric: r.metric, winner: r.winner, results: r.rows.map((x) => ({ v: x.v, verdict: x.verdict, lift: x.lift, ci: x.ci, p: x.p })), stop: r.stop };
      save(LEARN, list.filter((x) => x.campaign !== c.n).concat(rec)); console.log('Вывод записан в campaigns/learnings.json');
    }
  }
  if (!['plan', 'check', 'build', 'handoff', 'all', 'result'].includes(cmd)) { console.error(`Нет команды ${cmd}`); return 2; }
  return code;
}

module.exports = { plan, check, diff, result, handoff };
if (require.main === module) { try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error('Ошибка: ' + e.message); process.exitCode = 2; } }
