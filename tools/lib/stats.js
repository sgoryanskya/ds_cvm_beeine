/* Статистика A/B-тестов рассылок: размер выборки, минимальный заметный эффект, оценка итогов
   Доли сравниваем z-тестом для двух пропорций. Поправка на компании (design effect) нужна,
   потому что контакты одной компании ведут себя похоже и не являются независимыми наблюдениями */
(function (root) {
'use strict';

// обратная функция нормального распределения, приближение Аклама (ошибка до 1e-9)
function zq(p) {
  if (!(p > 0 && p < 1)) throw new RangeError('вероятность должна быть от 0 до 1');
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p > 0.5) return -zq(1 - p);
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// функция распределения через erfc (Numerical Recipes, ошибка до 1,2e-7)
function cdf(x) {
  const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.5 * z);
  const e = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? 1 - e / 2 : e / 2;
}

// во сколько раз растёт выборка из-за нескольких контактов в компании
const deff = (perCompany, icc) => 1 + (Math.max(1, perCompany || 1) - 1) * (icc == null ? 0.05 : icc);

// получателей в группе контроля, чтобы заметить относительный прирост lift от базовой доли p
// ratio: во сколько раз другая группа больше контроля (контрольная группа 10% даёт ratio 9)
function sampleSize({ p, lift, alpha = 0.05, power = 0.8, comparisons = 1, de = 1, ratio = 1 }) {
  const q = p * (1 + lift);
  if (!(p > 0 && p < 1 && q > 0 && q < 1) || lift === 0) throw new RangeError('базовая доля и доля с приростом должны быть от 0 до 1');
  const za = zq(1 - alpha / comparisons / 2), zb = zq(power), m = (p + ratio * q) / (1 + ratio);
  const s = za * Math.sqrt((1 + 1 / ratio) * m * (1 - m)) + zb * Math.sqrt(p * (1 - p) + q * (1 - q) / ratio);
  return Math.ceil(de * s * s / ((q - p) * (q - p)));
}

// наименьший относительный прирост, который заметен на n получателях; null, если такого нет
function mde({ p, n, alpha = 0.05, power = 0.8, comparisons = 1, de = 1, ratio = 1 }) {
  let lo = 1e-4, hi = (1 - p) / p * 0.999;
  const need = (lift) => sampleSize({ p, lift, alpha, power, comparisons, de, ratio });
  if (need(hi) > n) return null;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (need(m) > n) lo = m; else hi = m; }
  return hi;
}

// сравнение варианта (x2 из n2) с контролем (x1 из n1)
function compare({ x1, n1, x2, n2, alpha = 0.05, comparisons = 1, de = 1 }) {
  const p1 = x1 / n1, p2 = x2 / n2, m = (x1 + x2) / (n1 + n2), d = p2 - p1;
  const se0 = Math.sqrt(de * m * (1 - m) * (1 / n1 + 1 / n2));
  const se = Math.sqrt(de * (p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2));
  const z = se0 ? d / se0 : 0, k = zq(1 - alpha / comparisons / 2);
  return { p1, p2, diff: d, lift: p1 ? d / p1 : null, z, p: 2 * (1 - cdf(Math.abs(z))), worse: 1 - cdf(z), ci: [d - k * se, d + k * se] };
}

// совпало ли фактическое деление с планом: хи-квадрат, p через приближение Уилсона-Хилферти
function srm(counts, shares) {
  const n = counts.reduce((a, b) => a + b, 0), s = shares.reduce((a, b) => a + b, 0), k = counts.length - 1;
  if (!n || k < 1) return { chi: 0, p: 1 };
  const chi = counts.reduce((a, c, i) => { const e = n * shares[i] / s; return a + (c - e) * (c - e) / e; }, 0);
  if (k === 1) return { chi, p: 2 * (1 - cdf(Math.sqrt(chi))) };
  return { chi, p: 1 - cdf((Math.cbrt(chi / k) - (1 - 2 / (9 * k))) / Math.sqrt(2 / (9 * k))) };
}

const API = { zq, cdf, deff, sampleSize, mde, compare, srm };
// в Node это модуль, на странице email/marketer.html переменная CVMStats
if (typeof module === 'object' && module.exports) module.exports = API; else root.CVMStats = API;
})(typeof window === 'object' ? window : globalThis);
