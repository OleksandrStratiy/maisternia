// Урок «Деревина»: пласть, кромка, торець, міцність уздовж і впоперек волокон, всихання.

import { rect, put } from '../products/shapes.js';
import { words, wood } from './art.js';

const LONG = 260, WIDE = 90, T = 14;

/** Скільки кілограмів тримає ялинова поличка 100 × 10 мм, опори через 300 мм. angle — кут волокон до довжини. */
function holds(angle) {
  const s = Math.sin(angle * Math.PI / 180) ** 2, along = 78, across = 5;                       // міцність на згин, МПа
  const strength = along * across / (along * s + across * (1 - s));
  return Math.round(strength * 2 * 100 * 10 ** 2 / (3 * 300) / 9.81);
}

export default {
  id: 'derevyna', tech: ['stolyarna'], title: 'Деревина', hook: 'Чому одна поличка тримає людину, а така сама ламається від книжок?', cover: [1, false],
  frames: [
    {
      title: 'У дошки є три різні боки',
      text: ['Широкий бік називають пластю, вузький довгий бік кромкою. Торець там, де волокна перерізано впоперек.', 'Вони поводяться по-різному. Пласть і кромка добре клеяться, а торець вбирає клей, лак і фарбу, як губка.'],
      scene(s) {
        s.add('board', [0, 0, 0], [LONG, WIDE, 34], 0);
        s.label([LONG * .45, WIDE * .4, 34], 'top', 'пласть');
        s.label([LONG * .3, WIDE, 16], [-1.4, 4], 'кромка');
        s.label([LONG, WIDE * .5, 17], [2, 3.4], 'торець');
        s.pad = [3, 4.6, 3, 1.4];
        s.alt = 'Дошка, на якій підписано пласть, кромку й торець';
      },
    },
    {
      title: 'Волокна як соломинки',
      text: ['Дошка схожа на жмут склеєних соломинок. Зламати соломинки важко, а відірвати одну від одної легко.', 'Тому довгу деталь завжди випилюй так, щоб волокна йшли вздовж неї. Упоперек деревина слабша в десять разів і більше.'],
      swap: ['Волокна впоперек', 'Волокна вздовж'],
      scene(s, right) {
        const half = LONG / 2, high = 54, tilt = right ? 0 : 21;
        s.add('left', [0, 0, 0], [22, WIDE, high], 1, { mat: 'block' });
        s.add('right', [LONG - 22, 0, 0], [LONG, WIDE, high], 1, { mat: 'block' });
        const on = (side) => (u) => { const [[x, z]] = put([[u, T]], [0, 0], -tilt); return side ? [LONG - x, z + high] : [x, z + high]; };
        ['a', 'b'].forEach((id, side) => {
          const to = on(side), ring = put(rect(half, T), [0, 0], -tilt).map(([x, z]) => [side ? LONG - x : x, z + high]);
          const lines = right
            ? [.15, .32, .52, .7, .88].map((v) => [[4, v], [half, v]])
            : [.08, .22, .36, .5, .64, .78, .92].map((u) => [[half * u, .02], [half * u, .98]]);
          s.slab(`plank-${id}`, side ? ring.reverse() : ring, 0, WIDE, 1, {
            over: lines.map((line) => ({ path: line.map(([u, v]) => { const [x, z] = to(u); return [x, WIDE * v, z]; }), stroke: '#a8641c', width: 1.1 })),
          });
        });
        const z = right ? high + T : 2;
        s.add('weight', [half - 24, 14, z + (right ? 0 : 14)], [half + 24, WIDE - 14, z + 62], 0, { mat: 'dark', fly: !right });
        s.pad = [1.4, 1.4, 1.4, 1.4];
        s.alt = right ? 'Дошка з волокнами вздовж тримає вантаж' : 'Дошка з волокнами впоперек зламалася посередині під вантажем';
      },
    },
    {
      title: 'Дошка дихає',
      text: ['Вологою дошка ширшає, у теплій кімнаті взимку вужчає. Дошка 100 мм завширшки може змінитися на 2–3 мм, а її довжина майже не змінюється.', 'На малюнку різницю збільшено. У фанери сусідні шари покладено навхрест, тому вона майже не «дихає» і міцна в обох напрямках.'],
      swap: ['Суха', 'Волога'],
      scene(s, wet) {
        const w = wet ? 112 : 90;
        s.add('board', [0, 0, 0], [220, w, 18], 0, { mat: wet ? 'oak' : 'wood' });
        s.dims.push({ from: [220, w, 0], to: [220, 0, 0], out: [1, 0, 0], text: wet ? '102 мм' : '100 мм' }, { from: [0, w, 0], to: [220, w, 0], out: [0, 1, 0], text: 'довжина та сама' });
        s.pad = [1.4, 3.4, 3.2, 3.2];
        s.alt = 'Та сама дошка суха й волога: волога ширша, а довжина не змінилася';
      },
    },
  ],
  rules: ['Волокна йдуть уздовж довгої деталі.', 'Торець вбирає клей і лак, тому йому треба більше.', 'Широкій дошці лишай місце, щоб ширшати.'],
  task: {
    kind: 'slide', label: 'Кут волокон до полички', unit: '°', min: 0, max: 90, step: 5,
    rounds: [{ ask: 'На поличку стане людина, 60 кг. Поверни волокна так, щоб поличка витримала.', start: 90, need: 60 }, { ask: 'А тепер треба втримати 120 кг.', start: 45, need: 120 }],
    drag: (x) => (x - 40) / 320 * 90,
    draw(angle, { need }, tried) {
      const kg = holds(angle), broken = tried && kg < need, lines = [], t = angle * Math.PI / 180;
      for (let i = -14; i <= 14; i++) {
        const c = [200 - Math.sin(t) * i * 14, 96 + Math.cos(t) * i * 14], d = [Math.cos(t) * 420, Math.sin(t) * 420];
        lines.push(`M${c[0] - d[0]} ${c[1] - d[1]}L${c[0] + d[0]} ${c[1] + d[1]}`);
      }
      return `<defs><clipPath id="shelf"><path d="M40 56h320v80H40z"/></clipPath></defs>${words(200, 40, 'поличка згори')}
        ${wood('M40 56h320v80H40z')}<path clip-path="url(#shelf)" d="${lines.join('')}" fill="none" stroke="#a8641c" stroke-width="2"/>
        ${words(200, 172, 'та сама поличка збоку')}
        ${broken ? `${wood('M40 216L194 246 190 260 40 230z')}${wood('M360 216L206 246 210 260 360 230z')}` : wood('M40 216h320v14H40z')}
        <path d="M50 ${broken ? 232 : 230}h30v54H50zM320 ${broken ? 232 : 230}h30v54h-30z" fill="#be8852"/>
        <rect x="170" y="${broken ? 226 : 184}" width="60" height="32" rx="5" fill="#2e3c5c"/>${words(200, broken ? 248 : 206, `${need} кг`, 17)}`;
    },
    judge(angle, { need }) {
      const kg = holds(angle);
      return kg >= need ? [true, `Тримає приблизно ${kg} кг. Волокна майже вздовж полички, тому вона міцна.`]
        : [false, `Зламалася: витримує лише близько ${kg} кг. Поверни волокна ближче до довжини полички.`];
    },
    note: 'Розрахунок для ялинової дошки без сучків, 100 × 10 мм, опори через 300 мм.',
  },
};
