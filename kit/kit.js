/* билайн бизнес · мелкие помощники для одностраничников. Без них страница тоже читается целиком
   data-count   число доезжает до своего значения, когда попадает на экран
   data-in      элементу добавляется класс in, когда он попадает на экран
   data-copy    кнопка копирует текст элемента с этим id */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var Kit = window.Kit = { calm: calm };

  Kit.seen = function (el, fn, part) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { threshold: part || .35 });
    io.observe(el);
  };

  document.querySelectorAll('[data-in]').forEach(function (el) { Kit.seen(el, function () { el.classList.add('in'); }, +el.dataset.in || .25); });

  // «1 240», «+18%», «4,2 млн»: меняются только цифры, все остальное стоит на месте
  document.querySelectorAll('[data-count]').forEach(function (el) {
    if (calm) return;
    var src = el.textContent, m = src.match(/\d[\d\s\u00a0]*(?:,\d+)?/);
    if (!m) return;
    var raw = m[0].replace(/[\s\u00a0]+$/, ''), end = parseFloat(raw.replace(/[\s\u00a0]/g, '').replace(',', '.')), dec = (raw.split(',')[1] || '').length;
    var fmt = function (v) { var p = v.toFixed(dec).split('.'); return p[0].replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (p[1] ? ',' + p[1] : ''); };
    Kit.seen(el, function () {
      var t0 = performance.now(), d = 1100;
      (function f(t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 4); el.textContent = k < 1 ? src.replace(raw, fmt(end * e)) : src; if (k < 1) requestAnimationFrame(f); })(t0);
    }, .6);
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]'); if (!b) return;
    var src = document.getElementById(b.dataset.copy); if (!src) return;
    var say = function (t) { var was = b.dataset.was || (b.dataset.was = b.textContent); b.textContent = t; setTimeout(function () { b.textContent = was; }, 1600); };
    var txt = src.innerText.trim();
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { say('Скопировано'); }, function () { say('Выделите текст вручную'); });
    else say('Выделите текст вручную');
  });
})();
