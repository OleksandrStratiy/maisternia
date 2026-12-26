// Урок «Розмічання»: одна база, косинець, місце на пропил.

import { rect } from '../products/shapes.js';
import { stick } from '../draw.js';
import { comma, words, wood } from './art.js';

const pencil = (path, width = 1) => ({ path, stroke: '#22304a', width });

export default {
  id: 'rozmichannia', tech: ['stolyarna', 'lobzyk'], title: 'Розмічання', hook: 'Чому деталі вийшли різні, хоча міряли всі однаково?', cover: [1, true],
  frames: [
    {
      title: 'Міряй від одного краю',
      text: ['Вибери один рівний край. Це база: усі розміри відкладай тільки від неї.', 'Якщо міряти кожну деталь від попередньої риски, маленькі помилки додаються. На четвертій рисці набігає вже кілька міліметрів.'],
      swap: ['Від риски до риски', 'Від бази'],
      scene(s, right) {
        const W = 80, step = 62, drift = right ? 0 : 5;
        s.slab('board', rect(290, W), 0, 18, 2, {
          over: [1, 2, 3, 4].flatMap((n) => [
            ...(right ? [] : [{ path: [[n * step, 8, 18], [n * step, W - 8, 18]], stroke: '#a8641c', width: .8, dash: [4, 4] }]),
            pencil([[n * (step + drift), 8, 18], [n * (step + drift), W - 8, 18]], 1.5)]),
        });
        if (right) {
          [1, 2, 3, 4].forEach((n) => s.lines.push({ path: [[0, W + 9 * n, 18], [n * step, W + 9 * n, 18]], kind: 'guide', width: 2 }));
          s.lines.push({ path: [[0, 0, 18], [0, W + 42, 18]], kind: 'cut', width: 3.4 });
          s.label([0, W * .4, 18], [-1.4, -3], 'база');
        } else {
          [0, 1, 2, 3].forEach((n) => s.arrows.push({ path: [[n * (step + drift) + 5, W + 12, 18], [(n + 1) * (step + drift) - 5, W + 12, 18]], both: true, width: 2.2 }));
          s.label([4 * (step + drift), W * .3, 18], [1, -3.2], 'помилки|додалися');
        }
        s.pad = [2.6, 3.6, 2.2, 3];
        s.alt = right ? 'Усі розміри відкладено від лівого краю дошки' : 'Кожну риску відміряно від попередньої, і вони дедалі більше зсунуті';
      },
    },
    {
      title: 'Косинець притиснутий до кромки',
      text: ['Товсту частину косинця щільно притисни до кромки, а тоді веди олівцем уздовж тонкої. Лінія вийде під прямим кутом.', 'Навіть невелика щілина нахиляє лінію, і деталь буде скошена.'],
      swap: ['Є щілина', 'Притиснуто'],
      scene(s, right) {
        const W = 100, x = 130, z = 20, k = right ? 0 : .16, at = (u, v) => [x + u + v * k, W - v + (right ? 0 : u * k + 7)];
        s.slab('board', rect(270, W), 0, z, 2, { over: [pencil([[...at(0, 0), z], [...at(0, W), z]], 1.6)] });
        s.slab('blade', [at(-26, -6), at(0, -6), at(0, W + 10), at(-26, W + 10)], z + .1, z + 2, 2, { mat: 'steel' });
        s.slab('stock', [at(-66, -20), at(34, -20), at(34, -1), at(-66, -1)], z - 16, z + 7, 2, { mat: 'dark', fly: true });
        const tip = [...at(1, W * .55), z];
        s.add('pencil', tip, [tip[0] + 40, tip[1] + 8, z + 70], 0, { framed: true, draw: stick(tip) });
        s.label([...at(-50, -18), z + 7], [-1.4, 3], right ? 'щільно|до кромки' : 'щілина');
        s.pad = [1.2, 1.4, 2.4, 2.4];
        s.alt = right ? 'Косинець щільно притиснуто до кромки, лінія пряма' : 'Косинець відійшов від кромки, лінія скошена';
      },
    },
    {
      title: 'Залиш місце пилці',
      text: ['Пилка перетворює на тирсу смужку 1–2 мм завширшки. Її називають пропилом.', 'Тому між сусідніми деталями креслять дві лінії й лишають між ними 3–5 мм: на пропил і на шліфування.'],
      swap: ['Впритул', 'Із запасом'],
      scene(s, right) {
        const W = 80, z = 18, gap = right ? 7 : 0, n = 3, L = 82;
        const lines = [];
        for (let i = 0; i < n; i++) { const x = i * (L + gap); if (i) lines.push(pencil([[x, 0, z], [x, W, z]], 1.4)); lines.push(pencil([[x + L, 0, z], [x + L, W, z]], 1.4)); }
        const board = s.slab('board', rect(290, W), 0, z, 2, { over: lines });
        for (let i = 0; i < n; i++) board.notes.push({ face: 2, at: [i * (L + gap) + L / 2, W / 2, z], lines: [`${i + 1}`], width: 50, size: 30 });
        if (right) for (let i = 0; i < 2; i++) s.arrows.push({ path: [[(i + 1) * L + i * gap + gap / 2, -6, z + 52], [(i + 1) * L + i * gap + gap / 2, 8, z + 4]], width: 2.4 });
        s.label([L + gap / 2, W, z], [-1.4, 4], right ? 'тут пройде|пилка' : 'пилка з’їсть|обидві деталі');
        s.pad = [2, 1.4, 3, 2];
        s.alt = right ? 'Між деталями залишено вузькі смужки під пропил' : 'Деталі накреслено впритул одну до одної';
      },
    },
  ],
  rules: ['Усі розміри від однієї бази.', 'Косинець щільно до кромки, олівець гострий.', 'Між деталями 3–5 мм на пропил і шліфування.', 'Перевір двічі, відпиляй раз.'],
  task: {
    kind: 'slide', label: 'Олівець стоїть на позначці', unit: ' мм', min: 0, max: 100, step: 1,
    rounds: [
      { ask: 'Познач деталь завдовжки 47 мм.', start: 20, long: 47, from: 0 },
      { ask: 'А тепер деталь 63 мм.', start: 30, long: 63, from: 0 },
      { ask: 'Початок лінійки стерся, тому край дошки стоїть на позначці 10 мм. Познач деталь 35 мм.', start: 80, long: 35, from: 10 },
    ],
    drag: (x) => (x - 25) / 3.5,
    draw(mm, { from }) {
      const X = (v) => 25 + v * 3.5;
      let marks = '', digits = '';
      for (let v = 0; v <= 100; v++) {
        if (from && v < 8) continue;
        marks += `M${X(v)} 150v${v % 10 ? v % 5 ? 11 : 17 : 24}`;
        if (v % 10 === 0) digits += words(X(v), 192, v, 15, 'middle', '#14223c');
      }
      return `${wood(`M${X(from)} 60H392V148H${X(from)}z`)}<path d="M${X(mm)} 62V148" stroke="#22304a" stroke-width="2.4"/>
        <path d="M14 150H386V204H14z" fill="#fdf3c4" stroke="#56647b" stroke-width="1.4"/><path d="${marks}" stroke="#14223c" stroke-width="1.2"/>${digits}
        ${from ? '<path d="M14 150H48L44 176 50 204H14z" fill="#e6dcb0"/>' : ''}
        <g transform="translate(${X(mm)} 148)"><path d="M0 0L-7-20H7z" fill="#f3d9ae" stroke="#22304a"/><path d="M-7-20V-104H7V-20z" fill="#d3281f" stroke="#22304a"/><path d="M0 0L-2.4-7H2.4z" fill="#22304a"/></g>
        ${words(X(from), 246, 'край дошки', 16, from ? 'middle' : 'start')}<path d="M${X(from)} 228V208" stroke="#fff" stroke-width="2"/>`;
    },
    judge(mm, { long, from }) {
      const got = mm - from, off = got - long;
      if (!off) return [true, from ? `Так. ${from} + ${long} = ${mm}. Початок відліку може бути будь-де, аби ти про нього пам’ятав.` : `Точно ${long} мм.`];
      return [false, from && mm === long ? `Деталь вийшла ${got} мм. Ти забув, що край стоїть на позначці ${from}.` : `Вийшло ${comma(got)} мм, це на ${Math.abs(off)} мм ${off > 0 ? 'довше' : 'коротше'}. Довга поділка кожні 10 мм, середня кожні 5.`];
    },
  },
};
