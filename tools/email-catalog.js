#!/usr/bin/env node
/* Каталог блоков и макетов писем в JSON для агента
   node tools/email-catalog.js  →  email/catalog.json и email/layouts.json
   catalog.json: [{ code, group, group_name, name, note, status, status_name, warn, footer, fields: { ключ: умолчание } }]
   fields это параметры, которые блок читает из { } в parts; пустой fields значит, что блок без параметров (текст правится в конструкторе)
   illustrations.json: [{ id, name }] значения параметра ill
   layouts.json: 20 готовых писем [{ id, name, cat, note, theme, parts, foot }], с них удобно начинать
   Запускать после любого изменения блоков: файлы генерируются, руками не править */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, open } = require('./email-lib');

// JSON Schema письма: коды блоков, подвалов и иллюстраций берутся из каталога, поэтому схема не отстает от блоков
const schema = (cat, ill) => {
  const body = cat.filter((c) => !c.footer && c.status !== 'old').map((c) => c.code);
  const foot = Array.from(new Set(cat.filter((c) => c.footer && c.status !== 'old').map((c) => c.code).concat(cat.some((c) => c.code === 'mkt.foot') ? ['mkt.foot'] : []))).sort();
  const part = {
    type: 'array', minItems: 1, maxItems: 2, items: false,
    prefixItems: [
      { type: 'string', enum: body, description: 'Код блока из email/catalog.json' },
      { type: 'object', additionalProperties: true, description: 'Параметры блока: ключи из fields в catalog.json. Пустой объект значит текст как в образце. _html: готовая разметка блока из конструктора',
        properties: { ill: { description: 'Иллюстрация: id из illustrations.json или false', anyOf: [{ enum: ill.map((x) => x.id) }, { const: false }] }, _html: { type: 'string' } } },
    ],
  };
  const camp = {
    type: 'object', required: ['n', 'url', 'utm'], additionalProperties: false, description: 'Данные кампании для архива и ссылок',
    properties: {
      n: { type: 'string', pattern: '^\\d{5,7}$', description: 'Номер кампании, например 170001: имя архива cbm_n<n>-… и картинок picture_n<n>' },
      v: { type: 'string', pattern: '^[A-Z]?$', description: 'Вариант теста: A, B, C, D. Пусто, если теста нет' },
      url: { type: 'string', pattern: '^https://\\S+$', description: 'Целевая ссылка кнопки, имиджа и ссылок в тексте, без UTM: метки конструктор добавит сам' },
      utm: { type: 'string', pattern: '^[A-Za-z0-9_\\-]+$', description: 'utm_campaign' },
      source: { type: 'string', default: 'cvm', description: 'utm_source, по умолчанию cvm' },
    },
  };
  const props = {
    name: { type: 'string', description: 'Название кампании: из него имя архива' },
    subject: { type: 'string', minLength: 1, description: 'Тема, до 60 знаков, лучше 30–45: на телефоне видно около 40' },
    preheader: { type: 'string', minLength: 1, description: 'Прехедер, 40–100 знаков: продолжает тему, а не повторяет ее' },
    theme: { enum: ['l', 'dk'], default: 'l', description: 'l светлое письмо, dk темное' },
    parts: { type: 'array', minItems: 1, items: part, description: 'Блоки сверху вниз, без подвала. Первым блок группы first' },
    foot: { enum: foot, description: 'Подвал с отпиской: footer.std для обычных писем, footer.short для письма от человека' },
    camp,
    meta: { type: 'object', additionalProperties: true, description: 'Поля агента: гипотеза, метрика, сегмент, идея варианта. Попадают в паспорт как есть' },
  };
  const vprops = Object.assign({ v: { type: 'string', pattern: '^[A-Z]$' } }, props, { camp: { type: 'object' } });
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'Письмо CVM B2B для tools/email-build.js',
    description: 'Формат «JSON» конструктора email/builder.html. Файл генерирует tools/email-catalog.js, руками не править',
    type: 'object', required: ['subject', 'preheader', 'parts', 'foot', 'camp'], additionalProperties: false,
    properties: Object.assign({}, props, { variants: { type: 'array', description: 'Варианты A/B-теста: поля варианта заменяют общие, camp сливается по ключам', items: { type: 'object', required: ['v'], additionalProperties: false, properties: vprops } } }),
  };
};

(async () => {
  const T = await open();
  try {
    const [cat, lay, ill] = await T.page.evaluate(() => [window.CVMBuilder.catalog(), window.CVMBuilder.layouts(), window.CVMBuilder.illustrations()]);
    fs.writeFileSync(path.join(ROOT, 'email', 'catalog.json'), JSON.stringify(cat, null, 1) + '\n');
    fs.writeFileSync(path.join(ROOT, 'email', 'layouts.json'), JSON.stringify(lay, null, 1) + '\n');
    fs.writeFileSync(path.join(ROOT, 'email', 'illustrations.json'), JSON.stringify(ill, null, 1) + '\n');
    fs.writeFileSync(path.join(ROOT, 'email', 'letter.schema.json'), JSON.stringify(schema(cat, ill), null, 1) + '\n');
    console.log(`email/letter.schema.json, email/catalog.json: ${cat.length} блоков, email/layouts.json: ${lay.length} макетов, email/illustrations.json: ${ill.length} иллюстраций`);
    if (T.errors.length) { console.error(T.errors.join('\n')); process.exitCode = 1; }
  } finally { await T.close(); }
})().catch((e) => { console.error(e.stack || String(e)); process.exit(2); });
