// Урок «Папір і картон»: бігування, розгортка, різання ножем.

import { rect } from '../products/shapes.js';
import { words } from './art.js';

const STEPS = [['draw', 'Накресли розгортку'], ['score', 'Продави лінії згину'], ['cut', 'Виріж по контуру'], ['fold', 'Зігни'], ['glue', 'Склей клапани']];
const ink = (path, dash) => ({ path, stroke: '#22304a', width: 1.1, dash });

export default {
  id: 'papir', tech: ['papir'], title: 'Папір і картон', hook: 'Чому в магазинної коробки згини рівні, а в саморобної мнуться?', cover: [1, true],
  frames: [
    {
      title: 'Спершу продави, потім згинай',
      text: ['Картон складений із волокон. Якщо просто зігнути, вони рвуться абияк, і лінія виходить крива.', 'Проведи по лінії згину під лінійку тупим кінцем: стрижнем, що не пише, або спицею. Картон не прорізай, лише продави рівчачок. Це називають бігуванням.'],
      swap: ['Просто зігнули', 'Продавили лінію'],
      scene(s, right) {
        const W = 130, mid = 100, up = right ? 88 : 74, lean = right ? 0 : 16;
        s.slab('flat', rect(mid, W), 0, 2.4, 2, { mat: 'cream' });
        s.slab('flap', [[mid, 0], [mid + lean, up], [mid + lean + 2.4, up], [mid + 2.4, 0]], 0, W, 1, { mat: 'cream' });
        const fold = Array.from({ length: 14 }, (_, i) => [mid + (right ? 0 : [0, 3, -2, 4, 1, -3, 2][i % 7]), W * i / 13, 2.6]);
        s.lines.push({ path: fold, kind: right ? 'pencil' : 'cut', width: right ? 1.6 : 3 });
        s.label([mid, W, 1], [-2.4, 4], right ? 'рівний згин' : 'картон рветься|і мнеться');
        s.pad = [1.6, 1.8, 3, 1.8];
        s.alt = right ? 'Картон рівно зігнуто по продавленій лінії' : 'Картон зігнуто без підготовки, згин нерівний';
      },
    },
    {
      title: 'З розгортки в коробку',
      text: ['Розгортка — це всі стінки виробу на одному аркуші. Суцільну лінію ріжуть, штрихову згинають.', 'Клапан — вузька смужка, на яку наносять клей. Креслять його разом зі стінкою, зі скошеними кутами, щоб не заважав.'],
      swap: ['Розгортка', 'Коробка'],
      scene(s, box) {
        const L = 110, W = 80, H = 50, t = 1.6, m = { mat: 'cream' };
        s.add('base', [0, 0, 0], [L, W, t], 0, m);
        if (box) {
          s.add('back', [0, -t, 0], [L, 0, H], 0, m); s.add('front', [0, W, 0], [L, W + t, H], 0, m);
          s.add('left', [-t, 0, 0], [0, W, H], 0, m); s.add('right', [L, 0, 0], [L + t, W, H], 0, m);
        } else {
          s.add('back', [0, -H, 0], [L, 0, t], 0, m); s.add('front', [0, W, 0], [L, W + H, t], 0, m);
          s.add('left', [-H, 0, 0], [0, W, t], 0, m); s.add('right', [L, 0, 0], [L + H, W, t], 0, m);
          const guide = { kind: 'pencil', width: 2.2, dash: '7 6' };
          s.lines.push({ path: [[0, 0, t], [L, 0, t], [L, W, t], [0, W, t], [0, 0, t]], ...guide });
          s.label([L, W * .4, t], [3, -5], 'згин');
          s.label([L * .3, W + H, t], [-1.4, 3], 'розріз');
        }
        s.pad = [2.4, 2.4, 3, 1.8];
        s.alt = box ? 'Складена відкрита коробка' : 'Розгортка коробки: дно й чотири стінки на одному аркуші';
      },
    },
    {
      title: 'Кілька легких проходів',
      text: ['Картон ріж ножем під металеву лінійку, на килимку або товстому картоні. Перший прохід лише намічає лінію, решта поглиблює.', 'Пальці на лінійці тримай далі від краю, а не напроти ножа. Лезо висувай на одну-дві поділки й одразу ховай, коли відклав ніж.'],
      scene(s) {
        s.add('mat', [-20, -16, -4], [220, 136, 0], 0, { mat: 'dark' });
        s.slab('card', rect(200, 120), 0, 2, 2, { mat: 'cream', over: [ink([[10, 70, 2], [190, 70, 2]])] });
        s.add('ruler', [0, 34, 2.1], [200, 68, 5], 0, { mat: 'steel' });
        s.lines.push({ path: [[10, 70, 2], [104, 70, 2]], kind: 'cut', width: 3 });
        const tip = [104, 70, 2];
        s.add('knife', [104, 70, 2.1], [150, 100, 70], 0, { framed: true, draw: ({ at, polygon, print }) => {
          const p = (u, v) => at([tip[0] + u * .75 - v * .5, tip[1] + v * .4, tip[2] + u * .6 + v * .55]), line = print ? '#000' : '#0e182d';
          return `<path d="${polygon([p(0, 0), p(26, 10), p(26, -4)])}" fill="#e2e8f0" stroke="${line}"/><path d="${polygon([p(24, 13), p(118, 13), p(122, 4), p(118, -8), p(24, -8)])}" fill="${print ? '#bbb' : '#d3281f'}" stroke="${line}" stroke-linejoin="round"/>`;
        } });
        s.label([40, 50, 5], [-3, 5.6], 'металева|лінійка');
        s.label([200, 130, 0], [1, 2.4], 'килимок');
        s.ground = -4;
        s.pad = [1.6, 2.6, 3, 1.6];
        s.alt = 'Картон на килимку ріжуть ножем уздовж металевої лінійки';
      },
    },
  ],
  rules: ['Згин спершу продави, потім гни.', 'Суцільна лінія: ріж. Штрихова: гни.', 'Ніж під металеву лінійку, кілька легких проходів.', 'Клею тонко, клапан притисни й полічи до двадцяти.'],
  task: {
    kind: 'order', ask: 'Робимо коробочку з картону. Що за чим?', items: STEPS, shuffle: [2, 4, 0, 3, 1], solution: STEPS.map(([id]) => id),
    draw(list) {
      const has = (id) => list.includes(id), c = 'M150 100H250V60H150zM150 200H250V240H150zM150 100V200H110V100zM250 100V200H290V100z';
      if (has('fold')) return `${words(200, 40, has('glue') ? 'коробочка' : 'майже коробочка')}<path d="M120 130L200 170V240L120 200zM280 130L200 170V240L280 200z" fill="#fff3da" stroke="#a08a5c" stroke-width="2"/><path d="M120 130L200 90 280 130 200 170z" fill="#e2cf9f" stroke="#a08a5c" stroke-width="2"/>${has('glue') ? '' : '<path d="M200 170V240" stroke="#d3281f" stroke-width="5"/>'}`;
      return `<path d="${has('cut') ? '' : 'M60 40H340V260H60z'}" fill="#fff3da" stroke="#a08a5c"/>${has('cut') ? `<path d="${c}M150 100H250V200H150z" fill="#fff3da" stroke="#a08a5c"/>` : ''}
        ${has('draw') ? `<path d="${c}" fill="none" stroke="#22304a" stroke-width="2"/>` : ''}${has('score') ? '<path d="M150 100H250V200H150z" fill="none" stroke="#d3281f" stroke-width="3" stroke-dasharray="8 6"/>' : ''}`;
    },
    judge(list) {
      const at = (id) => list.indexOf(id);
      if (list.length < 5) return [false, 'Використай усі п’ять кроків.'];
      if (at('draw')) return [false, 'Без креслення невідомо, де різати й де гнути.'];
      if (at('glue') < 4) return [false, 'Клеїти можна тоді, коли все зігнуто, і клапан ліг на своє місце.'];
      if (at('score') > at('fold')) return [false, 'Лінію продавлюють до згину, інакше картон уже зім’явся.'];
      if (at('fold') < at('cut')) return [false, 'Невирізаний аркуш так не зігнеш.'];
      return [true, at('score') < at('cut') ? 'Так. Продавлювати зручніше на цілому аркуші: він не совається.' : 'Вийде. Та продавлювати зручніше до вирізання: цілий аркуш не совається.'];
    },
  },
};
