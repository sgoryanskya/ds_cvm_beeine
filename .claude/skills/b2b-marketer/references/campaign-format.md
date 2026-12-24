# Файлы кампании

```
campaigns/<номер>-<коротко>/
  campaign.json        единственный источник решений
  letters/A.json       письмо в формате конструктора, один файл на вариант
  plan.json            расчёт теста            (создаёт plan)
  check.json           ошибки и замечания      (создаёт check)
  out/A/               архив, превью, отчёт    (создаёт build)
  handoff.md, .html    документ для запуска    (создаёт handoff)
  results.json         цифры после рассылки    (заполняет тот, кто запускал)
  result.md            итоги                   (создаёт result)
```

## campaign.json

| Поле | Что писать |
|---|---|
| `n`, `name`, `product` | номер кампании, название, продукт |
| `brief.goal` | одно действие, которого ждём от клиента |
| `brief.stage`, `segment`, `role`, `pain` | этап, сегмент, должность читателя, его задача |
| `brief.offer`, `landing` | предложение одним предложением, адрес страницы с https |
| `brief.facts[]` | `{text, source, confirmed}`: всё, что можно утверждать в письме. `confirmed: true` ставит только человек или официальный источник |
| `hypothesis` | `id` из базы знаний, `because` наблюдение, `change` что меняем, `expect` что ждём, `metric`, `evidence[]` id фактов, `alternatives[]` |
| `test.element` | что проверяем: `subject`, `preheader`, `envelope`, `sender`, `cta`, `content`, `offer`, `layout`, `timing`, `concept`, `program` (с контрольной группой) или `none` |
| `test.metric` | `ctr`, `conversion`, `cto`, `reply`, `open`, `retention`, `support`, `unsub`. Для двух последних `mde_rel` отрицательный: они должны падать |
| `test.unit` | `company`: все контакты одной компании получают один вариант |
| `test.base` | сколько адресов в сегменте после исключений |
| `test.contacts_per_company`, `icc` | контактов на компанию и сходство их поведения, по умолчанию 0,05 (предположение, уточняется по своим рассылкам) |
| `test.baseline` | текущее значение метрики долей: `0.03` это 3%. Для `cto` нужно ещё `open_rate` |
| `test.mde_rel` | какой относительный прирост стоит искать: `0.3` это +30% |
| `test.days`, `why_no_test` | когда смотреть итог, почему без теста |
| `variants[]` | `{v, role: "control", letter, share}`, для группы без письма `holdout: true` вместо `letter` |
| `launch` | `segment_rule`, `exclusions[]`, `send_at` с часовым поясом, `from_name`, `reply_to`, `owner`, `consent`, `test_send`, `stop[]` |

## Письмо

Формат тот же, что у кнопки JSON в `email/builder.html`: `{name, subject, preheader, theme, parts: [[код, параметры]], foot, camp: {n, v, url, utm, source}}`. Коды и поля блоков в `email/catalog.json` и `email/catalog.html`. Каждое поле с текстом заполняй сам: пропущенное поле подставит текст образца, и `check` это поймает

## results.json

```json
{"variants": {
  "A": {"sent": 0, "delivered": 0, "opened": 0, "clicked": 0, "converted": 0, "unsub": 0, "complaints": 0},
  "B": {"sent": 0, "delivered": 0, "opened": 0, "clicked": 0, "converted": 0, "unsub": 0, "complaints": 0}
}}
```

Считаем уникальных получателей, а не события
