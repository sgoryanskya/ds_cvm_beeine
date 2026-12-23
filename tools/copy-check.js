#!/usr/bin/env node
/* Проверка текстов рассылки из командной строки. Правила: email/assets/copy-rules.js

   node tools/copy-check.js --sms "текст"
   node tools/copy-check.js --field subject "текст"
   node tools/copy-check.js campaign-copy.json      письмо, варианты и СМС, формат в .claude/skills/b2b-copywriter/SKILL.md
   Ключ --json печатает замечания в JSON. Код выхода 1, если есть ошибки */
'use strict';
const fs = require('fs');
const path = require('path');
const C = require(path.join(__dirname, '..', 'email', 'assets', 'copy-rules.js'));

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const rest = args.filter((a) => a !== '--json');
const usage = () => { console.error('Использование: copy-check.js --sms "текст" | --field <поле> "текст" | файл.json'); process.exit(2); };
if (!rest.length) usage();

let out = [];
const info = [];
const sms = (t, where) => {
  const i = C.smsInfo(t);
  info.push(`${where}: ${i.chars} знаков, частей: ${i.parts}`);
  out.push(...C.check(t, { channel: 'sms' }).map((x) => ({ where, ...x })));
};

if (rest[0] === '--sms') { if (!rest[1]) usage(); sms(rest[1], 'sms'); }
else if (rest[0] === '--field') { if (!rest[2]) usage(); out = C.check(rest[2], { channel: 'email', field: rest[1] }).map((x) => ({ where: rest[1], ...x })); }
else {
  const d = JSON.parse(fs.readFileSync(rest[0], 'utf8'));
  if (!d.email && !d.sms) { console.error('В файле нет ни email, ни sms'); process.exit(2); }
  if (d.email) {
    const { variants = [], ...base } = d.email;
    out.push(...C.checkLetter(base));
    // Вариант меняет только свои поля: проверяем их, а не письмо заново
    variants.forEach((v, n) => {
      const id = v.id || n + 1;
      ['subject', 'preheader', 'title', 'lead', 'button'].forEach((k) => {
        if (v[k]) out.push(...C.check(v[k], { channel: 'email', field: k, whole: false }).map((x) => ({ where: `вариант ${id}, ${k}`, ...x })));
      });
    });
  }
  (d.sms || []).forEach((m, n) => sms(typeof m === 'string' ? m : m.text, `СМС ${(m && m.id) || n + 1}`));
}

const errors = out.filter((x) => x.level === 'error').length;
if (asJson) console.log(JSON.stringify(out, null, 2));
else {
  info.forEach((l) => console.log(l));
  out.forEach((x) => console.log(`${x.level === 'error' ? 'ОШИБКА  ' : 'проверьте'} ${x.where} [${x.rule}] ${x.message}${x.fragment ? `: ${x.fragment}` : ''}`));
  console.log(`Ошибок: ${errors}, проверить: ${out.length - errors}`);
}
process.exit(errors ? 1 : 0);
