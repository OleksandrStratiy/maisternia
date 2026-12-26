// Урок «Шліфування»: уздовж волокон, зерна по черзі, брусок.

import { sander } from '../products/tools.js';
import { arc, rect } from '../products/shapes.js';
import { words, wood } from './art.js';

const GRITS = [80, 120, 180, 240];

/** Що лишилося на дошці після вибраних паперів: глибина слідів пилки й подряпини від кожного зерна. */
function surface(list) {
  const marks = [{ grit: 40, deep: 1 }];
  for (const grit of list) {
    for (const m of marks) m.deep *= m.grit >= grit ? 1 : grit / m.grit <= 2.01 ? .06 : grit / m.grit <= 2.6 ? .5 : .8;
    marks.push({ grit, deep: 40 / grit });
  }
  return marks;
}

export default {
  id: 'shlifuvannia', tech: ['stolyarna', 'lobzyk'], title: 'Шліфування', hook: 'Дошка здавалася гладенькою. Звідки після лаку взялися подряпини?', cover: [1, true],
  frames: [
    {
      title: 'Тільки вздовж волокон',
      text: ['Кожна піщинка на папері лишає подряпину. Уздовж волокон її не видно, а впоперек вона ріже їх і після лаку темніє.', 'Води бруском довгими рівними рухами. На краях не нахиляй його.'],
      swap: ['Упоперек', 'Уздовж'],
      scene(s, right) {
        const L = 220, W = 100, T = 18, over = [];
        if (!right) for (let i = 0; i < 9; i++) over.push({ path: [[70 + i * 9, 8 + i % 3 * 5, T], [66 + i * 9, W - 8 - i % 2 * 6, T]], stroke: '#8a4a12', width: 1 });
        s.slab('board', rect(L, W), 0, T, 2, { over });
        if (right) { sander(s, 76, 28, T); s.arrows.push({ path: [[152, 50, T], [208, 50, T]], dark: true }, { path: [[66, 50, T], [12, 50, T]], dark: true }); }
        else { sander(s, 150, 20, T, 44, 60); s.arrows.push({ path: [[172, 84, T], [172, 98, T]], dark: true }, { path: [[172, 17, T], [172, 3, T]], dark: true }); s.label([84, 60, T], [-4, 5], 'подряпини|впоперек'); }
        s.pad = [1.4, 1.6, 2.6, 1.8];
        s.alt = right ? 'Брусок із папером рухається вздовж волокон' : 'Брусок рухали впоперек волокон, лишилися подряпини';
      },
    },
    {
      title: 'Зерно за зерном',
      text: ['Число на папері каже, наскільки дрібне зерно. 80 грубий і знімає сліди пилки, 120 вирівнює, 180 робить гладеньким.', 'Кожен наступний папір прибирає подряпини попереднього. Перескочиш через один, і глибокі подряпини лишаться.'],
      scene(s) {
        [80, 120, 180].forEach((grit, i) => {
          const x = i * 92, step = [15, 9, 5][i], over = [];
          for (let v = 8; v < 66; v += step) over.push({ path: [[x + 4, v, 14], [x + 76, v + (i ? 0 : v % 3), 14]], stroke: ['#7a3d10', '#a8641c', '#d9a566'][i], width: [2, 1.1, .6][i] });
          s.slab(`board-${grit}`, rect(80, 70).map(([u, v]) => [u + x, v]), 0, 14, 2, { over });
          s.add(`paper-${grit}`, [x, 84, 0], [x + 80, 140, 2], 0, { mat: 'sand' });
          s.label([x + 40, 140, 1], [-.8, 1.8 + i * .2], `${grit}`);
        });
        s.pad = [1.2, 1.4, 3.2, 1.8];
        s.alt = 'Три дощечки: після зерна 80 подряпини глибокі, після 120 менші, після 180 майже непомітні';
      },
    },
    {
      title: 'Папір на бруску',
      text: ['Рука м’яка: вона провалюється між волокнами й заокруглює краї. Загорни папір навколо рівного бруска.', 'Гострі ребра наостанок злегка притупи тим самим бруском, два-три рухи під кутом. Так деталь приємна в руці, а лак на ребрі не стирається.'],
      swap: ['Просто рукою', 'На бруску'],
      scene(s, right) {
        const L = 200, H = 40, r = right ? 3 : 17;
        s.slab('board', [[0, 0], [L, 0], ...arc(L - r, H - r, r, 0, 90, 8), ...arc(r, H - r, r, 90, 180, 8)], 0, 80, 1, {});
        if (right) sander(s, 60, 18, H);
        s.label([L - r * .3, 80, H - r * .3], [3, -1.6], right ? 'край рівний' : 'край завалено');
        s.pad = [2, 4, 1.6, 1.4];
        s.alt = right ? 'Дошка з рівними краями, на ній брусок із папером' : 'Дошка, у якої краї заокруглилися';
      },
    },
  ],
  rules: ['Уздовж волокон, папір на бруску.', 'Зерна по черзі: 80, 120, 180.', 'Після кожного зерна змети пил.', 'Перевір проти світла: подряпини видно збоку.'],
  task: {
    kind: 'order', ask: 'На дошці сліди пилки. Бери папір по черзі, доки дошка не стане гладенькою, і перевір.',
    items: GRITS.map((grit) => [grit, `Зерно ${grit}`]), shuffle: [2, 0, 3, 1],
    draw(list) {
      const marks = surface(list.map(Number));
      let d = '';
      for (const [n, { grit, deep }] of marks.entries()) {
        if (deep < .1) continue;
        const gap = Math.max(6, 900 / grit), way = n ? 0 : 24;
        for (let y = 64 + n * 2; y < 232; y += gap) d += `<path d="M30 ${y}L370 ${y + way * Math.sin(y)}" stroke="#7a3d10" stroke-opacity="${Math.min(.9, deep * 1.1).toFixed(2)}" stroke-width="${(.8 + deep * 3).toFixed(1)}"/>`;
      }
      return `<defs><clipPath id="plank"><path d="M30 60H370V236H30z"/></clipPath></defs>${wood('M30 60H370V236H30z')}<g clip-path="url(#plank)">${d}</g>
        ${words(200, 40, 'поверхня крізь лупу')}${words(200, 270, list.length ? list.join(' → ') : 'сліди пилки', 19)}`;
    },
    judge(list) {
      const order = list.map(Number), back = order.findIndex((g, i) => i && g < order[i - 1]);
      if (!order.length) return [false, 'Вибери перший папір.'];
      if (order[0] > 120) return [false, `Зерно ${order[0]} задрібне для початку: воно лише полірує верхівки, а сліди пилки лишаються.`];
      if (back > 0) return [false, `Після ${order[back - 1]} узяли грубіше ${order[back]}, і воно знову подряпало дошку. Іди від грубого до дрібного.`];
      if (order.at(-1) < 180) return [false, `Після зерна ${order.at(-1)} подряпини ще видно. Під лак треба хоча б 180.`];
      if (order.some((g, i) => i && g / order[i - 1] > 1.8)) return [false, 'Перескочили через зерно: глибокі подряпини лишилися. Їх буде видно під лаком.'];
      return [true, order[0] === 80 ? `${order.join(', ')}: кожен папір прибрав подряпини попереднього.` : `${order.join(', ')} теж годиться, якщо сліди пилки неглибокі. Від 80 вийде швидше.`];
    },
  },
};
