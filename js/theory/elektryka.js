// Урок «Просте електричне коло»: замкнене коло, полярність світлодіода, резистор.

import { cord, cylinder, STEEL } from '../draw.js';
import { arrow, words } from './art.js';

const PLUS = { line: '#7a1408', fill: '#ef5a4c' }, MINUS = { line: '#0b1326', fill: '#4a5d88' };
const RED = ['#ff8d80', '#c9382c', '#ffb3aa', '#6d1009'], LIT = ['#ffd9a0', '#ff8a5c', '#fff6d8', '#a33a14'];

/** Стіл із батарейкою, вимикачем і світлодіодом. */
function bench(s, { closed = true, right = true, resistor = false, lit = closed && right } = {}) {
  const wire = (id, path, look) => s.add(id, [Math.min(...path.map((p) => p[0])) - 1, Math.min(...path.map((p) => p[1])) - 1, 6], [Math.max(...path.map((p) => p[0])) + 1, Math.max(...path.map((p) => p[1])) + 1, 8], 0, { draw: cord(path.map(([x, y]) => [x, y, 7]), 3.4, look) });
  s.add('table', [-20, -20, 0], [220, 180, 6], 0, { mat: 'bench' });
  wire('minus', [[50, 28], [120, 26], [168, 50], [162, 74]], MINUS);
  wire('plus', [[20, 52], [20, 100], [30, 134], [56, 140]], PLUS);
  wire('plus-two', resistor ? [[96, 140], [106, 140]] : [[96, 140], [130, 138], [152, 110], [150, 86]], PLUS);
  if (resistor) {
    s.add('resistor', [104, 132, 8], [138, 146, 20], 0, { mat: 'oak' });
    ['#d3281f', '#22304a', '#a8641c'].forEach((fill, i) => s.items.at(-1).decals.push({ face: 2, rel: true, a: [6 + i * 9, 0, 0], b: [10 + i * 9, 14, 12], fill }, { face: 1, rel: true, a: [6 + i * 9, 0, 0], b: [10 + i * 9, 14, 12], fill }));
    wire('plus-three', [[138, 140], [152, 126], [150, 86]], PLUS);
  }
  if (!resistor) s.add('coin', [6, 6, 6], [54, 54, 15], 0, { framed: true, draw: cylinder([30, 30], 6, 14, 25, STEEL) });
  const cell = resistor && s.add('battery', [4, 8, 6], [56, 52, 48], 0, { mat: 'coal' });
  if (cell) cell.decals.push({ face: 1, rel: true, a: [0, 0, 0], b: [26, 44, 42], fill: '#ef8a30' }, { face: 2, rel: true, a: [0, 0, 0], b: [26, 44, 42], fill: '#ef8a30' });
  s.add('switch-base', [54, 128, 6], [100, 152, 12], 0, { mat: 'block' });
  const angle = closed ? 0 : 26;
  s.slab('lever', [[58, 13], [96, 13 + angle], [96, 17 + angle], [58, 17]], 136, 144, 1, { mat: 'steel' });
  const [x, y] = [156, 80], tones = lit ? LIT : RED;
  s.add('led', [x - 14, y - 14, 6], [x + 14, y + 14, 62], 0, { framed: true, draw: (tools) => {
    const { at, k, stroke } = tools, top = at([x, y, 56]);
    const leg = (dx, long) => stroke([at([x + dx, y - dx, 7]), at([x + dx, y - dx, 26])], '#e2e8f0', long ? 3.4 : 2);
    const rays = lit ? Array.from({ length: 9 }, (_, i) => { const t = Math.PI * (1.05 + i * .1125); return `M${top[0] + Math.cos(t) * 26 * k} ${top[1] + Math.sin(t) * 26 * k}L${top[0] + Math.cos(t) * 38 * k} ${top[1] + Math.sin(t) * 38 * k}`; }).join('') : '';
    return leg(-5, right) + leg(5, !right) + cylinder([x, y], 24, 28, 13, tones)(tools) + cylinder([x, y], 28, 46, 10, tones)(tools)
      + `<ellipse cx="${top[0]}" cy="${top[1] + 8 * k}" rx="${12.2 * k}" ry="${11 * k}" fill="${tones[2]}" stroke="${tones[3]}"/>${rays && `<path d="${rays}" stroke="#ffe08a" stroke-width="3" stroke-linecap="round"/>`}`;
  } });
  s.pad = [2.6, 1.6, 2.4, 2];
}

export default {
  id: 'elektryka', tech: ['elektryka'], title: 'Просте електричне коло', hook: 'Батарейка свіжа, світлодіод новий, а не світить. Де шукати причину?', cover: [0, true],
  frames: [
    {
      title: 'Струм іде тільки по колу',
      text: ['Від плюса батарейки через вимикач і світлодіод струм повертається до мінуса. Розірви коло будь-де, і він зникне всюди одразу.', 'Не світить? Проведи пальцем уздовж усього кола й перевір кожне з’єднання.'],
      swap: ['Вимкнено', 'Увімкнено'],
      scene(s, on) {
        bench(s, { closed: on });
        s.label([78, 140, on ? 17 : 32], [-3, 5.6], on ? 'коло замкнене' : 'розрив');
        s.label([30, 30, 14], 'top', 'батарейка 3 В');
        s.alt = on ? 'Вимикач замкнено, світлодіод світить' : 'Вимикач розімкнено, світлодіод не світить';
      },
    },
    {
      title: 'Довга ніжка до плюса',
      text: ['Світлодіод пропускає струм лише в один бік. Довга ніжка — плюс, коротка — мінус. З боку мінуса корпус трохи зрізаний.', 'Переплутав? Просто переверни. Від слабкої батарейки на 3 В він не згорить.'],
      swap: ['Навпаки', 'Правильно'],
      scene(s, right) {
        bench(s, { right });
        s.label([150, 87, 12], [-5, 5], right ? 'довга ніжка|до плюса' : 'коротка ніжка|до плюса');
        s.alt = right ? 'Світлодіод увімкнено правильно, він світить' : 'Світлодіод увімкнено навпаки, він не світить';
      },
    },
    {
      title: 'Резистор береже світлодіод',
      text: ['Без обмеження світлодіод бере забагато струму й перегорає. Резистор пропускає рівно стільки, скільки треба.', 'Від круглої батарейки CR2032 маленький світлодіод працює і без резистора: вона сама не дасть великого струму. Від 9 вольтів резистор потрібен завжди.'],
      scene(s) {
        bench(s, { resistor: true });
        s.label([120, 146, 14], [-2.6, 4.4], 'резистор');
        s.label([30, 52, 30], [-3.4, 3.4], '9 В');
        s.alt = 'Коло з батарейкою, вимикачем, резистором і світлодіодом, який світить';
      },
    },
  ],
  rules: ['Коло має бути замкнене.', 'Довга ніжка світлодіода до плюса.', 'Резистор, якщо батарейка сильніша за 3 В.', 'Плюс і мінус батарейки ніколи не з’єднуй напряму. У розетку нічого з цього не вмикай.'],
  task: {
    kind: 'slide', label: 'Резистор', unit: ' Ом', min: 50, max: 1000, step: 10, solution: [470, 220],
    rounds: [{ ask: 'Батарейка 9 В, червоний світлодіод. Добери резистор, щоб він світив і не згорів.', start: 100, volts: 9 }, { ask: 'Тепер блок із чотирьох батарейок, разом 6 В.', start: 900, volts: 6 }],
    drag: (x) => 50 + (x - 40) / 320 * 950,
    draw(ohm, { volts }, tried) {
      const ma = (volts - 2) / ohm * 1000, burnt = tried && ma > 20.5, glow = tried && !burnt ? Math.min(1, ma / 15) : 0;
      return `<path d="M60 150V80H150M250 80H340V130M340 170V240H60V190" fill="none" stroke="#fff" stroke-width="3"/>
        <path d="M150 62H250V98H150z" fill="#e6c48f" stroke="#7a4c1c" stroke-width="2"/>${words(200, 87, `${ohm} Ом`, 19, 'middle', '#3b250b')}
        <path d="M34 150H86V190H34z" fill="#ef8a30" stroke="#14131c" stroke-width="2"/>${words(60, 177, `${volts} В`, 19, 'middle', '#14131c')}
        ${glow ? `<circle cx="340" cy="150" r="${26 + glow * 26}" fill="#ffe08a" fill-opacity="${(.15 + glow * .45).toFixed(2)}"/>` : ''}
        <circle cx="340" cy="150" r="21" fill="${burnt ? '#3a3846' : glow ? '#ff7a5c' : '#c9382c'}" stroke="#fff" stroke-width="2.4"/>${burnt ? '<path d="M330 122q-8-12 2-20t0-18M350 124q8-12-2-20t2-16" fill="none" stroke="#c4cadc" stroke-width="3"/>' : ''}
        ${words(312, 215, "світлодіод", 16, "end")}${arrow([110, 60], [140, 60])}${words(200, 272, tried ? `струм ${Math.round(ma)} мА, найбільше можна 20` : 'струм від плюса через резистор', 17)}`;
    },
    judge(ohm, { volts }) {
      const ma = (volts - 2) / ohm * 1000, least = Math.ceil((volts - 2) / .02 / 10) * 10;
      if (ma > 20.5) return [false, `Струм ${Math.round(ma)} мА: світлодіод перегорів. Більший опір пропустить менше струму.`];
      if (ma < 5) return [false, `Струм лише ${String(Math.round(ma * 10) / 10).replace('.', ',')} мА: ледь жевріє. Візьми менший резистор.`];
      return [true, `${Math.round(ma)} мА, світить і не гріється. Рахунок такий: ${volts} В мінус 2 В на світлодіод, поділити на 0,02 А, виходить щонайменше ${least} Ом.`];
    },
  },
};
