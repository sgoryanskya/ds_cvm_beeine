/* Страница «Тексты»: поля письма и СМС, живая проверка по copy-rules.js */
(function () {
  'use strict';
  const C = window.CVMCopy;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const F = [['subject', 'Тема', 1], ['preheader', 'Прехедер', 2], ['title', 'Заголовок', 1], ['lead', 'Лид', 3], ['text', 'Текст письма', 6], ['button', 'Кнопка', 1], ['legal', 'Условия и сноски', 3]];
  // Пример с типичными ошибками, чтобы было видно, как работает проверка
  const SAMPLE = {
    subject: 'Не теряйте звонки, когда линия занята', preheader: 'Облачная АТС от билайн бизнес передаст звонок свободному сотруднику.',
    title: 'Каждый клиент дозвонится', lead: 'Облачная АТС переводит звонок на свободного сотрудника и сохраняет запись разговора',
    text: 'Подключение займет один день. Менеджер поможет все настроить', button: 'Оставить заявку',
    legal: 'Первый месяц бесплатно, далее по тарифу. Подключение до 31 января 2027 года',
    sms: 'Билайн Бизнес: месяц Облачной АТС бесплатно, далее по тарифу. Подключите до 31.01.2027: b2b.beeline.ru',
  };
  const label = Object.fromEntries(F.map((f) => [f[0], f[1]]).concat([['sms', 'СМС'], ['letter', 'Письмо целиком'], ['blocks[0].text', 'Текст письма']]));
  let ch = location.hash === '#sms' ? 'sms' : 'email';

  const fld = ([k, l, r]) => `<label class="fl"><span>${l}<i id="n-${k}"></i></span><textarea id="${k}" rows="${r}">${esc(SAMPLE[k])}</textarea></label>`;
  $('#f-email').innerHTML = F.map(fld).join('');
  $('#f-sms').innerHTML = fld(['sms', 'Текст СМС', 6]);
  const keys = () => (ch === 'sms' ? ['sms'] : F.map((f) => f[0]));
  const val = (k) => $('#' + k).value.trim();

  function render() {
    document.querySelectorAll('#ch button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === ch)));
    $('#f-email').hidden = ch === 'sms'; $('#f-sms').hidden = ch !== 'sms'; $('#smsn').hidden = ch !== 'sms';
    const empty = keys().every((k) => !val(k));
    let r = [];
    if (ch === 'sms') {
      const i = C.smsInfo(val('sms'));
      $('#n-sms').textContent = i.chars;
      $('#smsn').textContent = `Знаков: ${i.chars}, частей: ${i.parts}. До следующей части: ${i.left}`;
      r = C.check(val('sms'), { channel: 'sms' }).map((x) => ({ where: 'sms', ...x }));
    } else {
      F.forEach(([k]) => { const n = [...val(k)].length, lim = C.LIMIT[k], el = $('#n-' + k); el.textContent = lim ? `${n} из ${lim[0]}` : n; el.className = lim && n > lim[0] ? 'over' : ''; });
      r = C.checkLetter({ subject: val('subject'), preheader: val('preheader'), title: val('title'), lead: val('lead'), blocks: [{ text: val('text') }], button: val('button'), legal: val('legal') });
    }
    if (empty) r = [];
    r.sort((a, b) => (a.level === 'error' ? 0 : 1) - (b.level === 'error' ? 0 : 1));
    const e = r.filter((x) => x.level === 'error').length;
    $('#sum').textContent = empty ? 'Вставьте текст' : r.length ? `Ошибок: ${e}, посмотреть: ${r.length - e}` : 'Замечаний нет';
    $('#out').innerHTML = r.map((x) => `<li class="${x.level}"><b>${x.level === 'error' ? 'Ошибка' : 'Проверьте'} · ${esc(label[x.where] || x.where)}</b>${esc(x.message)}${x.fragment ? `<q>${esc(x.fragment)}</q>` : ''}</li>`).join('');
  }

  $('#form').addEventListener('input', render);
  $('#ch').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { ch = b.dataset.v; render(); } });
  $('#clear').addEventListener('click', () => { keys().forEach((k) => { $('#' + k).value = ''; }); render(); });
  $('#fix').addEventListener('click', () => { keys().forEach((k) => { const el = $('#' + k); el.value = k === 'legal' ? C.fixYo(el.value) : C.fix(el.value); }); render(); });
  $('#copy').addEventListener('click', async (e) => {
    const b = e.currentTarget, t = ch === 'sms' ? val('sms') : F.filter((f) => val(f[0])).map((f) => `${f[1]}: ${val(f[0])}`).join('\n\n');
    try { await navigator.clipboard.writeText(t); b.textContent = 'Скопировано'; } catch (err) { b.textContent = 'Не удалось скопировать'; }
    setTimeout(() => { b.textContent = 'Скопировать'; }, 1600);
  });
  $('#rules').innerHTML = C.RULES.map((r) => `<li><b>${esc(r.name)}</b><span>${esc(r.src)}</span><span>${r.level === 'error' ? 'ошибка' : 'проверить'}</span></li>`).join('');
  render();
})();
