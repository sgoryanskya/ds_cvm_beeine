/* Запуск: node --test tools/ */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const S = require('./lib/stats'), C = require('./campaign');
const EX = path.join(__dirname, '..', 'campaigns', 'example-ats');
const load = () => {
  const c = JSON.parse(fs.readFileSync(path.join(EX, 'campaign.json')));
  c.variants.forEach((v) => { v.data = JSON.parse(fs.readFileSync(path.join(EX, v.letter))); });
  return c;
};
const copy = { check: () => [] };
const rules = (c) => C.check(c, copy).errors.map((e) => e.rule);
const vars = (a, b) => ({ variants: { A: a, B: b } });
const r = (sent, clicked, unsub = 10) => ({ sent, delivered: sent, opened: Math.floor(sent / 3), clicked, unsub, complaints: 0 });

test('выборка сходится с известным значением: 10% против 12% это 3841 на группу', () => {
  assert.strictEqual(S.sampleSize({ p: 0.1, lift: 0.2 }), 3841);
  assert.ok(Math.abs(S.mde({ p: 0.1, n: 3841 }) - 0.2) < 1e-3);
  assert.ok(Math.abs(S.zq(0.975) - 1.959964) < 1e-6);
});
test('несколько контактов в компании увеличивают выборку', () => {
  assert.ok(S.sampleSize({ p: 0.1, lift: 0.2, de: S.deff(5, 0.05) }) >= 3841 * 1.2);
});
test('план: малая база, вся база, часть базы', () => {
  const c = load();
  c.test.base = 600; assert.strictEqual(C.plan(c).design, 'directional');
  c.test.base = 24000; assert.strictEqual(C.plan(c).design, 'split');
  c.test.base = 100000; const p = C.plan(c); assert.strictEqual(p.design, 'test-rollout'); assert.strictEqual(p.per_variant * 2 + p.rest, 100000);
});
test('пример проходит проверку, но к запуску не готов', () => {
  const k = C.check(load(), copy); assert.deepStrictEqual(k.errors, []); assert.strictEqual(k.ready, false);
});
test('ловит число и обещание не из фактов', () => {
  let c = load(); c.variants[1].data.subject = 'Связь за 990 рублей'; assert.ok(rules(c).includes('факты'));
  c = load(); c.variants[1].data.subject = 'Подключите бесплатно'; assert.ok(rules(c).includes('факты'));
  c.brief.facts.push({ text: 'Подключение бесплатно', source: 'тест', confirmed: true }); assert.ok(!rules(c).includes('факты'));
});
test('число с пробелом в тысячах сходится с фактом без пробела', () => {
  const c = load(); c.brief.facts.push({ text: 'Тариф 1290 ₽', source: 'тест', confirmed: true });
  c.variants[1].data.subject = 'Связь за 1 290 ₽'; assert.ok(!rules(c).includes('факты'));
});
test('ловит оставшийся текст образца', () => {
  const c = load(); delete c.variants[0].data.parts[0][1].lead; assert.ok(rules(c).includes('образец'));
});
test('ловит лишнее отличие вариантов', () => {
  const c = load(); c.test.element = 'subject'; assert.ok(rules(c).includes('чистота теста'));
  c.variants[1].data = JSON.parse(JSON.stringify(c.variants[0].data)); c.variants[1].data.camp.v = 'B';
  assert.ok(rules(c).includes('чистота теста'));
  c.variants[1].data.subject = 'Другая тема'; assert.ok(!rules(c).includes('чистота теста'));
});
test('итоги: победа, ничья, мало событий, рост отписок, сбой деления', () => {
  const c = load(), v = (a, b) => C.result(c, vars(a, b));
  assert.strictEqual(v(r(12000, 300), r(12000, 420)).winner, 'B');
  assert.strictEqual(v(r(12000, 300), r(12000, 310)).winner, null);
  assert.ok(v(r(100, 2), r(100, 9)).rows[0].few);
  assert.strictEqual(v(r(12000, 300, 10), r(12000, 420, 60)).rows[0].verdict, 'guard');
  assert.strictEqual(v(r(12000, 300), r(9000, 420)).rows[0].verdict, 'invalid');
});
test('итоги: несходящиеся числа отклоняются', () => {
  assert.throws(() => C.result(load(), vars(r(100, 200), r(100, 5))), /не сходятся/);
});
test('команды new и result; учебные данные в копилку не пишутся', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'camp-')), T = path.join(__dirname, 'campaign.js');
  execFileSync(process.execPath, [T, 'new', path.join(d, 'x'), '--n', '1']);
  assert.ok(fs.existsSync(path.join(d, 'x', 'letters', 'B.json')));
  assert.strictEqual(spawnSync(process.execPath, [T, 'check', path.join(d, 'x')]).status, 1);
  fs.cpSync(EX, path.join(d, 'y'), { recursive: true });
  fs.writeFileSync(path.join(d, 'y', 'results.json'), JSON.stringify({ simulated: true, ...vars(r(12000, 300), r(12000, 420)) }));
  const p = spawnSync(process.execPath, [T, 'result', path.join(d, 'y'), '--save'], { encoding: 'utf8' });
  assert.strictEqual(p.status, 2); assert.match(p.stderr, /учебные/); assert.match(p.stdout, /Победитель: B/);
  fs.rmSync(d, { recursive: true });
});
test('контрольная группа без письма: план, проверка, итоги от распределённых', () => {
  const c = load();
  c.variants[0] = { v: 'A', role: 'control', holdout: true, share: 1 }; c.variants[1].share = 9;
  Object.assign(c.test, { element: 'program', metric: 'conversion', baseline: 0.02, mde_rel: 0.5, base: 30000 }); c.hypothesis.metric = 'conversion';
  assert.deepStrictEqual(rules(c), []);
  const p = C.plan(c); assert.strictEqual(p.design, 'holdout'); assert.deepStrictEqual(p.groups, { A: 3000, B: 27000 });
  const b = { assigned: 27000, sent: 27000, delivered: 26000, converted: 810, unsub: 20, complaints: 0 };
  assert.strictEqual(C.result(c, vars({ assigned: 3000, converted: 60 }, b)).winner, 'B');
  c.test.metric = c.hypothesis.metric = 'ctr'; assert.ok(rules(c).includes('тест'));
});
test('неравные группы требуют больше людей всего, а контроля меньше', () => {
  const a = S.sampleSize({ p: 0.1, lift: 0.2 }), b = S.sampleSize({ p: 0.1, lift: 0.2, ratio: 9 });
  assert.ok(b < a && b * 10 > a * 2);
});
test('метрика, которая должна падать', () => {
  const c = load(); Object.assign(c.test, { metric: 'support', baseline: 0.05, mde_rel: -0.3 });
  assert.strictEqual(C.plan(c).enough, true);
  const v = (x, s) => ({ ...r(12000, 300), support: s });
  assert.strictEqual(C.result(c, vars(v(0, 600), v(0, 420))).winner, 'B');
  assert.strictEqual(C.result(c, vars(v(0, 420), v(0, 600))).rows[0].verdict, 'lose');
});
test('ловит ссылки на несуществующие записи базы знаний', () => {
  const c = load(); c.hypothesis.evidence = ['F-999']; c.hypothesis.id = 'H-999';
  assert.strictEqual(rules(c).filter((x) => x === 'гипотеза').length, 2);
});
