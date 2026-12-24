#!/usr/bin/env python3
"""Проверяет базу знаний email/knowledge/*.json и собирает email/assets/kb-data.js для страницы.

Страница открывается и с диска, где fetch к JSON не работает, поэтому данные лежат рядом еще и в JS.
Источник истины всегда JSON: после правки запустите python tools/build_kb.py
Ключ --check только проверяет и не пишет файл.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KB = ROOT / 'email' / 'knowledge'
OUT = ROOT / 'email' / 'assets' / 'kb-data.js'
NAMES = ['stages', 'facts', 'players', 'hypotheses', 'methods']


def load():
    return {n: json.loads((KB / f'{n}.json').read_text(encoding='utf-8')) for n in NAMES}


def check(d):
    err, warn = [], []
    facts = {f['id'] for f in d['facts']}
    hyps = {h['id'] for h in d['hypotheses']}
    stages = {s['id'] for s in d['stages']}
    metrics = {m['key'] for m in d['methods']['metrics']}
    layouts = set(re.findall(r"^\s*\{ id: '([\w-]+)'", (ROOT / 'email/assets/layouts.js').read_text(encoding='utf-8'), re.M))
    codes = set(re.findall(r"\b(?:i|v2)\('([\w.]+)'", (ROOT / 'email/assets/registry.js').read_text(encoding='utf-8')))

    for n in ('facts', 'players', 'hypotheses'):
        ids = [x['id'] for x in d[n]]
        if len(ids) != len(set(ids)):
            err.append(f'{n}: повторяются id')
    for f in d['facts']:
        if f['strength'] not in 'ABCD' or not f['url'].startswith('https://'):
            err.append(f"{f['id']}: сила источника или ссылка")
        if 'metric_key' in f and not isinstance(f.get('num'), (int, float)):
            err.append(f"{f['id']}: у бенчмарка нет числа num")
    for h in d['hypotheses']:
        i = h['id']
        if h['stage'] not in stages:
            err.append(f'{i}: нет этапа {h["stage"]}')
        if h['layout'] not in layouts:
            err.append(f'{i}: нет макета {h["layout"]}')
        err += [f'{i}: нет блока {c}' for c in h['blocks'] if c not in codes]
        err += [f'{i}: нет факта {c}' for c in h['evidence'] if c not in facts]
        err += [f'{i}: нет метрики {c}' for c in [h['metric'], *h['guard']] if c not in metrics]
        if h['metric'] in h['guard']:
            err.append(f'{i}: главная метрика стоит и в защитных')
        for s in h['subjects']:
            t, p = s['subject'], s['preheader']
            if t.endswith('.') or p.endswith('.'):
                err.append(f'{i}{s["v"]}: точка в конце')
            if len(t) > 60:
                err.append(f'{i}{s["v"]}: тема {len(t)} знаков, предел 60')
            elif len(t) > 40:
                warn.append(f'{i}{s["v"]}: тема {len(t)} знаков, лучше до 40')
            if not 30 <= len(p) <= 90:
                err.append(f'{i}{s["v"]}: прехедер {len(p)} знаков, нужно 30–90')
    for p in d['players']:
        err += [f"{p['id']}: нет гипотезы {c}" for c in p['hypotheses'] if c not in hyps]
    m = d['methods']
    for x in m['segments'] + m['disputed']:
        err += [f'methods: нет факта {c}' for c in x['facts'] if c not in facts]
    for x in m['first_wave']['items']:
        err += [f'methods: нет гипотезы {c}' for c in x['hyp'] if c not in hyps]
    if '—' in json.dumps(d, ensure_ascii=False):
        err.append('длинное тире в тексте')
    return err, warn


def main():
    d = load()
    err, warn = check(d)
    for w in warn:
        print('совет:', w)
    for e in err:
        print('ошибка:', e)
    if err:
        sys.exit(1)
    if '--check' not in sys.argv:
        body = json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        OUT.write_text('/* Собрано tools/build_kb.py из email/knowledge/*.json, руками не править */\n'
                       f'window.CVMKB = {body};\n', encoding='utf-8')
    print(f"Готово: фактов {len(d['facts'])}, игроков {len(d['players'])}, гипотез {len(d['hypotheses'])}")


if __name__ == '__main__':
    main()
