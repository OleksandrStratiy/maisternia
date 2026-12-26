// Урок «Ручні шви» для фетру.

import { rect } from '../products/shapes.js';
import { needle } from '../draw.js';
import { comma, words } from './art.js';

const L = 210, W = 110, Z = 4;
const thread = (path, stroke = '#fff') => ({ path, stroke, width: 2 });
const dashes = (y, step, from = 10, to = L - 10) => { const out = []; for (let x = from; x + step <= to; x += step * 2) out.push(thread([[x, y, Z], [x + step, y, Z]])); return out; };
/** Петельний шов уздовж переднього краю. */
const blanket = (step, deep = 14) => { const out = []; for (let x = 12; x <= L - 10; x += step) out.push(thread([[x, W - deep, Z], [x, W, Z], [Math.min(x + step, L - 8), W, Z]])); return out; };

export default {
  id: 'shvy', tech: ['shyttia'], title: 'Ручні шви', hook: 'Чому іграшка розлізлася саме по шву?',
  frames: [
    {
      title: 'Два шви, яких досить',
      text: ['«Уперед голкою»: голка пірнає вниз і виринає вгору. Ним нашивають деталі.', 'Петельний іде по краю: голка щоразу проходить крізь петлю нитки. Він з’єднує половинки, а фетровий край не розтягується.'],
      scene(s) {
        s.slab('felt', rect(L, W), 0, Z, 2, { mat: 'orange', over: [...dashes(34, 9), ...blanket(14)] });
        s.label([60, 34, Z], [-1.6, -4.4], 'уперед|голкою');
        s.label([120, W, Z], [-1.4, 3.6], 'петельний');
        const tip = [L - 6, W - 14, Z];
        s.add('needle', tip, [tip[0] + 40, tip[1], 40], 0, { draw: needle(tip, [.7, -.3, .8], [[L + 26, W, 26], [L - 2, W, Z]]) });
        s.pad = [3.6, 3, 3, 2];
        s.alt = 'На клаптику фетру два шви: уперед голкою посередині й петельний по краю';
      },
    },
    {
      title: 'Однакові стібки',
      text: ['Між рідкими стібками шов розкривається, і наповнювач вилазить. Надто часті дірявлять фетр, як відривний талон.', 'Зручний крок 3–4 мм, відступ від краю такий самий. Перші рази познач точки за лінійкою.'],
      swap: ['Рідко', 'Рівно'],
      scene(s, right) {
        s.slab('back', rect(L, W), 0, 4, 2, { mat: 'cream' });
        if (!right) s.add('fluff', [60, W - 12, 4], [150, W + 9, 12], 0, { mat: 'white' });
        s.slab('felt', rect(L, W), right ? 4.1 : 12, right ? 8 : 16, 2, { mat: 'orange', over: blanket(right ? 12 : 44).map((t) => ({ ...t, path: t.path.map(([x, y]) => [x, y, right ? 8 : 16]) })) });
        s.label([105, W + (right ? 0 : 9), 8], [-2, 4], right ? 'край закрито' : 'набивка|вилазить');
        s.pad = [1.6, 1.8, 3.2, 1.8];
        s.alt = right ? 'Дві деталі з фетру щільно зшито рівними стібками' : 'Між рідкими стібками вилазить наповнювач';
      },
    },
    {
      title: 'Вузлик ховаємо',
      text: ['Перший прокол роби між двома шарами, зсередини. Вузлик лишиться там, і його не буде видно.', 'Наприкінці зроби два маленькі стібки на одному місці, проведи голку всередину іграшки й відріж нитку біля самого фетру.'],
      scene(s) {
        s.slab('back', rect(L, W), 0, 4, 2, { mat: 'cream', over: [{ path: Array.from({ length: 12 }, (_, i) => [150 + 4 * Math.cos(i / 6 * Math.PI), 92 + 4 * Math.sin(i / 6 * Math.PI), 4]), fill: '#d3281f' }] });
        s.slab('felt', rect(L, W - 34), 24, 28, 2, { mat: 'orange', fly: true });
        const tip = [150, 100, 52];
        s.add('needle', [140, 90, 30], [200, 110, 90], 0, { draw: needle(tip, [.3, -.3, 1], [[166, 100, 60], [156, 96, 30], [150, 92, 4]], '#d3281f') });
        s.label([150, 92, 4], [-3, 4.4], 'вузлик між|шарами');
        s.pad = [4, 1.8, 2.6, 1.8];
        s.alt = 'Верхній шар фетру піднято, вузлик лежить на нижньому шарі всередині';
      },
    },
  ],
  rules: ['Стібок 3–4 мм, відступ такий самий.', 'Нитка завдовжки з руку, довша плутається.', 'Вузлик усередині.', 'Голку одразу в подушечку, а не на стіл.'],
  task: {
    kind: 'slide', label: 'Крок стібка', unit: ' мм', min: 1, max: 12, step: .5,
    rounds: [{ ask: 'Зший дві половинки іграшки петельним швом. Який крок узяти?', start: 10 }],
    drag: (x) => 1 + (x - 40) / 29,
    draw(step, _, tried) {
      const k = 9, y = 170, bad = tried && step > 5, torn = tried && step < 2.5;
      let seam = '', holes = '';
      for (let x = 34; x <= 366; x += step * k) { seam += `M${x} ${y - 32}V${y}H${Math.min(366, x + step * k)}`; holes += `M${x} ${y - 32}h.1`; }
      return `${words(200, 44, 'край іграшки, збільшено')}<path d="M20 70H380V${y}H20z" fill="#f08236" stroke="#8a3d0c"/><path d="M20 ${y}H380V${y + 12}H20z" fill="#fff3da" stroke="#a08a5c"/>
        ${bad ? `<path d="M60 ${y + 4}q20 40 50 26 26 34 60 8 34 36 64 4 40 26 70-34z" fill="#fff" stroke="#8791a3"/>` : ''}
        <path d="${seam}" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="${holes}" stroke="#5a2505" stroke-width="7" stroke-linecap="round"/>
        ${torn ? `<path d="M34 ${y - 32}l20 5 22-9 26 8 24-7 30 6" fill="none" stroke="#5a2505" stroke-width="5"/>` : ''}${words(200, 244, `${comma(step)} мм`, 24)}`;
    },
    judge(step) {
      if (step < 2.5) return [false, 'Проколи надто близько, і фетр рветься по них, як по пунктиру.'];
      if (step > 5) return [false, `Стібок ${comma(step)} мм задовгий: шов розкривається, набивка вилазить.`];
      return [true, `${comma(step)} мм: шов закритий, а фетр цілий.`];
    },
  },
};
