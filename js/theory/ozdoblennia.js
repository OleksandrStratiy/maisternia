// Урок «Оздоблення»: олія, лак, фарба, випалювання, тонкі шари.

import { brush, burner } from '../draw.js';
import { rect } from '../products/shapes.js';
import { words, wood } from './art.js';

const STEPS = [['dust', 'Змети пил'], ['one', 'Перший тонкий шар'], ['dry', 'Дай висохнути'], ['sand', 'Злегка пройди зерном 240'], ['two', 'Другий тонкий шар']];
const RIGHT = STEPS.map(([id]) => id);

export default {
  id: 'ozdoblennia', tech: ['vypaliuvannia', 'stolyarna'], title: 'Оздоблення', hook: 'Чому два тонкі шари лаку кращі за один товстий?',
  frames: [
    {
      title: 'Що вибрати',
      text: ['Олія вбирається в дерево й підкреслює малюнок волокон. Лак лягає твердою плівкою і краще захищає від води. Фарба ховає дерево, тому пасує до яскравих деталей.', 'Малюнок випалюй до олії й лаку: нагрітий лак димить.'],
      scene(s) {
        [['oil', 'oak', 'олія'], ['lac', 'lac', 'лак'], ['paint', 'red', 'фарба']].forEach(([id, mat, title], i) => {
          const x = i * 88;
          s.add(id, [x, 0, 0], [x + 78, 110, 16], 1, { mat, bevel: id === 'lac' ? 3 : 0 });
          s.label([x + 39, 110, 8], [-.6, 2.4], title);
        });
        s.add('bare', [264, 0, 0], [342, 110, 16], 1);
        const tip = [304, 50, 16];
        s.lines.push({ path: [[286, 72, 16], [296, 52, 16], [304, 50, 16]], kind: 'pencil', width: 3 });
        s.add('burner', tip, [tip[0] + 30, tip[1] + 10, 110], 0, { draw: burner(tip, [.4, -.4, 1]) });
        s.label([303, 110, 8], [.4, 2.4], 'випалювання');
        s.pad = [4, 1.4, 3, 1.6];
        s.alt = 'Чотири дощечки: під олією, під лаком, пофарбована й та, на якій випалюють малюнок';
      },
    },
    {
      title: 'Тонко, але двічі',
      text: ['Товстий шар стікає патьоками, зверху бере плівкою, а всередині лишається липким. Тонкий сохне рівно.', 'Набери лаку на кінчик пензля, зніми зайве об край банки й веди вздовж волокон.'],
      swap: ['Один товстий', 'Тонкий'],
      scene(s, right) {
        const L = 170, H = 120, T = 18;
        const drip = (x, w, long) => ({ path: [[x - w, T, 96], [x + w, T, 96], [x + w, T, 96 - long], [x + w * .5, T, 90 - long], [x - w * .5, T, 90 - long], [x - w, T, 96 - long]], fill: '#c9822e' });
        s.slab('board', rect(L, H), 0, T, 1, { mat: 'lac', over: right ? [] : [{ path: [[4, T, 116], [L - 4, T, 116], [L - 4, T, 94], [4, T, 92]], fill: '#c9822e' }, drip(28, 5, 34), drip(66, 6, 58), drip(104, 5, 26), drip(140, 6, 48)] });
        const p = [right ? 110 : 150, T, right ? 60 : 104];
        s.add('brush', [p[0], T, p[2]], [p[0] + 60, T + 40, p[2] + 60], 0, { draw: brush(p, [.6, .3, .7], '#e0a04a') });
        if (right) s.arrows.push({ path: [[100, T, 60], [30, T, 60]], dark: true }); else s.label([66, T, 32], [-3.4, 2.6], 'патьоки');
        s.pad = [2, 3.6, 1.8, 2.4];
        s.alt = right ? 'Лак наносять тонко, пензель рухається вздовж волокон' : 'Товстий шар лаку тече патьоками';
      },
    },
    {
      title: 'Чому шорстко після першого шару',
      text: ['Від вологи крихітні волоконця піднімаються, і гладенька дошка стає шорсткою. Це нормально.', 'Дай висохнути, один раз легко проведи зерном 240, змети пил і нанеси другий шар. Він ляже гладенько.'],
      swap: ['Після першого шару', 'Після другого'],
      scene(s, second) {
        const L = 190, W = 100, T = 20;
        s.add('board', [0, 0, 0], [L, W, T], 0, { mat: 'lac', bevel: second ? 2.4 : 0 });
        if (!second) s.add('fuzz', [0, 0, T + .1], [L, W, T + 8], 0, { draw: ({ at, stroke, print }) => {
          let out = '';
          for (let i = 0; i < 70; i++) { const x = 6 + (i * 53) % (L - 12), y = 6 + (i * 29) % (W - 12); out += stroke([at([x, y, T]), at([x + 4, y, T + 6 + i % 3 * 2])], print ? '#000' : '#744312', 1.3); }
          return out;
        } });
        s.label([L * .5, W, T], [-2, 4.4], second ? 'гладенько' : 'підняті волоконця');
        s.pad = [1.8, 1.6, 2.6, 1.8];
        s.alt = second ? 'Гладенька лакована дошка' : 'На дошці після першого шару стирчать дрібні волоконця';
      },
    },
  ],
  rules: ['Випалюй до лаку й олії.', 'Два тонкі шари, між ними зерно 240.', 'Провітрюй майстерню, працюй далі від вогню.', 'Ганчірки з олією розклади сохнути поодинці: зібгані вони можуть самі зайнятися.'],
  task: {
    kind: 'order', ask: 'Дошку вже відшліфовано. Розклади, що за чим робити, щоб лак ліг гладенько.',
    items: STEPS, shuffle: [4, 2, 0, 3, 1],
    draw(list) {
      const has = (id) => list.includes(id), layers = ['one', 'two'].filter(has).length, rough = has('one') && !(has('sand') && list.indexOf('sand') > list.indexOf('one'));
      let fuzz = '', dust = '';
      if (rough) for (let x = 50; x < 352; x += 9) fuzz += `M${x} ${150 - layers * 10}l3-${8 + x % 5}`;
      if (!has('dust')) for (let i = 0; i < 40; i++) dust += `M${44 + (i * 71) % 312} ${146 - (i * 13) % 8}h.1`;
      return `${words(200, 60, 'дошка збоку, збільшено')}${wood('M40 150H360V236H40z')}
        ${layers ? `<path d="M40 ${150 - layers * 10}H360V150H40z" fill="#ffbf5a" fill-opacity=".9" stroke="#a8641c"/>` : ''}${layers > 1 ? '<path d="M40 140H360" stroke="#a8641c" stroke-dasharray="5 4"/>' : ''}
        <path d="${fuzz}" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="${dust}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
    },
    judge(list) {
      const at = (id) => list.indexOf(id);
      if (list.length < 5) return [false, 'Використай усі п’ять кроків.'];
      if (RIGHT.every((id, i) => list[i] === id)) return [true, 'Саме так. Перед другим шаром змети пил ще раз.'];
      if (at('dust') > at('one')) return [false, 'Пил залишився під лаком, і поверхня буде як наждак.'];
      if (at('two') < at('one')) return [false, 'Другий шар опинився перед першим.'];
      if (at('sand') < at('dry')) return [false, 'Мокрий лак шліфувати не можна: він скочується грудками.'];
      if (at('two') < at('sand')) return [false, 'Волоконця піднялися після першого шару. Зніми їх зерном 240, перш ніж лакувати вдруге.'];
      return [false, 'Після першого шару дай лаку висохнути.'];
    },
  },
};
