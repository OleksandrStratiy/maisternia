// Виріб «М’яка іграшка»: фетр, ручні шви, викрійка 1:1. Три звірятка, робота однакова.
//
// Звірятко — це { mat, body, details }: обрис тулуба й деталі, які на нього нашивають. Точки в міліметрах,
// u вправо від середини, v угору від низу. Деталь: { name, mat, shape, pair, insert }
//   pair   — таких дві, друга дзеркальна
//   insert — вкладають у шов між двома половинками, а не нашивають зверху
// Припусків немає: фетр не сиплеться, шов іде по самому краю.
//   H — висота іграшки

import { createScene, edgeOf, tint } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { fluff, needle, scissors, stick } from '../draw.js';
import { along, across, name, plan } from './plan.js';
import { arc, curve, disc } from './shapes.js';
import { bounds, lying, ruler, sheet, shift, trace, twin, upright } from './shablon.js';

const FELT = 1.6;                // товщина фетру на малюнках
const THREAD = '#fffaf0';
const oval = (x, y, a, b, n = 24) => Array.from({ length: n }, (_, i) => [x + a * Math.cos(i / n * 2 * Math.PI), y + b * Math.sin(i / n * 2 * Math.PI)]);
const heart = (x, y, r) => shift(twin([[0, .55], ...curve([[0, .55], [.3, .95], [.75, .95], [1, .5], [.75, -.1], [0, -.9]], 3).slice(1)]).map(([u, v]) => [u * r, v * r]), x, y);

const animals = [
  {
    id: 'lysychka', title: 'Лисичка', facts: 'Хвіст вшивають у шов', color: 'помаранчевий',
    about: 'Лисичка з білими щічками й пухким хвостом. Хвіст вкладають між половинками, тому він тримається в самому шві.',
    mat: 'orange',
    body: twin([[0, 0], ...curve([[24, 0], [37, 5], [43, 22], [40, 42], [36, 55]], 4), ...curve([[46, 66], [53, 82], [50, 98], [47, 110]], 4), [50, 140], [25, 121], ...curve([[12, 124], [0, 125]], 3).slice(1)]),
    details: [
      { name: 'Хвіст', mat: 'orange', insert: true, shape: [[34, 8], ...curve([[52, 5], [70, 18], [79, 42], [72, 68]], 4), ...curve([[61, 54], [54, 38], [36, 27]], 4)] },
      { name: 'Кінчик хвоста', mat: 'cream', insert: true, over: true, shape: [...curve([[78, 38], [79, 50], [72, 68]], 4), ...curve([[63, 57], [58, 46]], 3), [66, 48], [71, 40]] },
      { name: 'Животик', mat: 'cream', shape: oval(0, 27, 21, 20) },
      { name: 'Щічка', mat: 'cream', pair: true, shape: [[1, 62], ...curve([[7, 76], [19, 83], [34, 80], [45, 73]], 4), ...curve([[41, 65], [31, 58], [15, 56]], 4)] },
      { name: 'Вушко', mat: 'coal', pair: true, shape: [[45, 129], [42, 113], [30, 120]] },
      { name: 'Око', mat: 'coal', pair: true, shape: disc(20, 94, 4.6, 16) },
      { name: 'Ніс', mat: 'coal', shape: oval(0, 66, 7, 5.4, 18) },
    ],
  },
  {
    id: 'sova', title: 'Сова', facts: 'Без тонких місць, найлегша', color: 'коричневий',
    about: 'Кругла сова з великими очима. У тулуба плавний обрис і немає вузьких місць, тому її найлегше шити й набивати.',
    mat: 'brown',
    body: twin([[0, 0], ...curve([[22, 0], [40, 9], [51, 34], [53, 66], [48, 96], [49, 114]], 4), [55, 136], ...curve([[33, 124], [14, 118], [0, 117]], 4)]),
    details: [
      { name: 'Лапка', mat: 'yellow', insert: true, pair: true, shape: [[8, 6], ...arc(9, -4, 5, 180, 270, 3), ...arc(17, -5, 5, 235, 305, 3), ...arc(25, -4, 5, 270, 360, 3), [26, 6]] },
      { name: 'Животик', mat: 'cream', shape: oval(0, 37, 27, 29) },
      { name: 'Крило', mat: 'orange', pair: true, shape: curve([[42, 78], [32, 67], [28, 47], [31, 29], [37, 19], [43, 34], [45, 56], [42, 78]], 3).slice(0, -1) },
      { name: 'Коло ока', mat: 'white', pair: true, shape: disc(20, 92, 17.5, 28) },
      { name: 'Око', mat: 'coal', pair: true, shape: disc(17, 91, 7.5, 18) },
      { name: 'Дзьоб', mat: 'yellow', shape: [[-7, 84], [7, 84], [0, 69]] },
    ],
  },
  {
    id: 'zaichyk', title: 'Зайчик', facts: 'Довгі вуха, серце на животику', color: 'сірий',
    about: 'Зайчик із довгими вухами й серцем. Вуха вузькі: їх набивають першими, маленькими шматочками.',
    mat: 'grey',
    body: twin([[0, 0], ...curve([[22, 0], [35, 5], [39, 22], [35, 42], [29, 50]], 4), ...curve([[39, 58], [43, 71], [39, 84], [31, 92]], 4), ...curve([[35, 108], [35, 127], [27, 141], [16, 136], [9, 116], [7, 96]], 4), [0, 95]]),
    details: [
      { name: 'Вушко', mat: 'pink', pair: true, shape: curve([[17, 100], [15, 114], [20, 129], [26, 132], [29, 122], [27, 106], [17, 100]], 3).slice(0, -1) },
      { name: 'Животик', mat: 'cream', shape: oval(0, 25, 21, 20) },
      { name: 'Серце', mat: 'pink', shape: heart(0, 26, 11) },
      { name: 'Щічка', mat: 'white', pair: true, shape: disc(8, 62, 9, 20) },
      { name: 'Ніс', mat: 'pink', shape: oval(0, 69, 5.5, 4.2, 16) },
      { name: 'Око', mat: 'coal', pair: true, shape: disc(19, 76, 4.6, 16) },
    ],
  },
];

/** Обрис, доведений до висоти H. Нуль — середина низу тулуба. */
function sew(animal, H) {
  const [, , , top] = bounds(animal.body), k = H / top, to = (list) => list.map(([u, v]) => [u * k, v * k]);
  const details = animal.details.map((d) => ({ ...d, shape: to(d.shape) })), body = to(animal.body), [u0, u1] = bounds(body);
  return { mat: animal.mat, body, details, w: Math.round(u1 - u0), h: Math.round(H), k, thick: H * .24, all: details.flatMap((d) => [d.shape, ...(d.pair ? [flip(d.shape)] : [])].map((shape) => ({ ...d, shape }))) };
}
const flip = (points) => points.map(([u, v]) => [-u, v]).reverse();

/** Напрямок назовні в кожній точці обрису. */
function normals(shape) {
  const n = shape.length, way = Math.sign(shape.reduce((sum, p, i) => sum + p[0] * shape[(i + 1) % n][1] - shape[(i + 1) % n][0] * p[1], 0));
  return shape.map((_, i) => { const a = shape[(i + n - 1) % n], b = shape[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [way * (b[1] - a[1]) / L, -way * (b[0] - a[0]) / L]; });
}
const inset = (shape, d) => { const out = normals(shape); return shape.map(([u, v], i) => [u - out[i][0] * d, v - out[i][1] * d]); };

/** Стібки по краю: [точка на краю, точка всередині, напрямок назовні], через кожні step мм. */
function stitches(shape, step, deep) {
  const out = normals(shape), list = [];
  let left = 0;
  shape.forEach((p, i) => {
    const j = (i + 1) % shape.length, q = shape[j], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (; left < L; left += step) { const t = left / L, m = [0, 1].map((n) => out[i][n] * (1 - t) + out[j][n] * t), e = [0, 1].map((n) => p[n] + (q[n] - p[n]) * t); list.push([e, [e[0] - m[0] * deep, e[1] - m[1] * deep], m]); }
    left -= L;
  });
  return list;
}

/** Набита іграшка. fat — товщина, gap — від 0 до 1: де в списку стібків ще не зашито. axis 1 — стоїть, 2 — лежить. */
function plush(s, art, [x, y, z], { axis = 1, fat = art.thick, open = false, sewn = true } = {}) {
  const move = axis === 1 ? upright(x, z) : lying(x, y), base = axis === 1 ? y : z, on = (p, d) => { const [a, b] = move(p); return axis === 1 ? [a, base + d, b] : [a, b, base + d]; };
  const front = base + fat, points = [art.body, ...art.details.filter((d) => d.insert).map((d) => d.shape)].flat().flatMap((p) => [on(p, 0), on(p, fat)]), low = [0, 1, 2].map((i) => Math.min(...points.map((p) => p[i]))), high = [0, 1, 2].map((i) => Math.max(...points.map((p) => p[i])));
  const cast = art.body.filter((_, i) => i % 3 === 0).flatMap((p) => [on(p, 0), on(p, fat)]);
  return s.add('toy', low, high, 0, { framed: true, cast, draw: ({ at, polygon, stroke, print, k }) => {
    const color = (mat, light) => `rgb(${tint(mat, light, print)})`, n = 27, round = fat * .2;
    const layer = (shape, t, mat, light) => { const path = polygon(inset(shape, round * (1 - Math.sqrt(1 - t * t))).map((p) => at(on(p, fat * (t + 1) / 2)))); return { path, svg: `<path d="${path}" fill="${color(mat, light)}"/>` }; };
    const levels = Array.from({ length: n }, (_, i) => -.96 + 1.92 * i / (n - 1)), made = levels.map((t) => layer(art.body, t, art.mat, .7 + .2 * Math.max(0, t) + .04 * t));
    const rim = (list, mat) => `<path d="${list.map((l) => l.path).join('')}" fill="${edgeOf(mat)}" stroke="${edgeOf(mat)}" stroke-width="${print ? 1.4 : 2.2}" stroke-linejoin="round"/>`;
    const half = Math.ceil(n / 2), flat = ({ shape, mat }, d, thread = true) => {
      const pile = [0, FELT].map((h) => polygon(shape.map((p) => at(on(p, d + h)))));
      return `<path d="${pile.join('')}" fill="${edgeOf(mat)}" stroke="${edgeOf(mat)}" stroke-width="${print ? .8 : 1.2}" stroke-linejoin="round"/><path d="${pile[1]}" fill="${color(mat, .92)}"/>`
        + (thread && k * art.k > 1 ? stroke([...inset(shape, 1.8 * art.k), inset(shape, 1.8 * art.k)[0]].map((p) => at(on(p, d + FELT))), mat === 'coal' ? '#8d8aa0' : edgeOf(mat), Math.max(.55 * k, .7).toFixed(1), { dash: `${(2.6 * k).toFixed(1)} ${(1.9 * k).toFixed(1)}` }) : '');
    };
    const spine = art.all.filter((d) => d.insert), faces = art.all.filter((d) => !d.insert), all = stitches(art.body, 4.6 * Math.max(art.k, .8), 3.4 * art.k);
    const seen = all.filter(([p, , m]) => m[0] + m[1] * (axis === 1 ? 1 : -1) > -.12 && !(open && p[1] < 3 * art.k && Math.abs(p[0]) < 24 * art.k));
    const ticks = sewn ? seen.map(([p, q]) => `M${at(on(p, fat * .5)).map((v) => v.toFixed(1)).join(' ')}L${at(on(q, fat * .74)).map((v) => v.toFixed(1)).join(' ')}`).join('') : '';
    return rim(made, art.mat) + made.slice(0, half).map((l) => l.svg).join('') + spine.map((d) => flat(d, fat * .5 - (d.over ? 0 : FELT))).join('')
      + rim(made.slice(half), art.mat) + made.slice(half).map((l) => l.svg).join('')
      + `<path d="${ticks}" fill="none" stroke="${print ? '#000' : THREAD}" stroke-width="${Math.max(.7 * k, .9).toFixed(1)}" stroke-linecap="round"/>`
      + faces.map((d) => flat(d, front - base - .4)).join('');
  } });
}

function scene(animal, name, cfg) {
  const art = sew(animal, cfg.H), s = createScene(), { h, w, k } = art, at = lying(0, h), [, , low] = bounds(art.all.map((d) => d.shape).flat());
  const flat = (id, shape, z, mat, extra = {}) => s.slab(id, shape, z, z + FELT, 2, { mat, ...extra });
  const seam = (shape, z, color = THREAD) => ({ path: [...shape, shape[0]].map((p) => [...p, z]), stroke: color, width: .7, dash: [2.6, 1.9] });
  /** Плоский тулуб на столі з нашитими деталями: count — скільки їх уже є. */
  const front = (z, count = 99, move = at) => {
    flat('front', art.body.map(move), z, art.mat);
    art.all.filter((d) => !d.insert).slice(0, count).forEach((d, i) => flat(`detail${i}`, d.shape.map(move), z + FELT * (1 + .3 * i), d.mat, { over: [seam(inset(d.shape, 1.8 * k).map(move), z + FELT * (2 + .3 * i), d.mat === 'coal' ? '#8d8aa0' : edgeOf(d.mat))] }));
  };
  const paper = (id, shape, z) => s.slab(id, shape, z, z + .5, 2, { mat: 'white' });

  const draw = {
    parts() {
      const X = w / 2 + 8;
      flat('front', art.body.map(lying(0, h)), 0, art.mat);
      flat('back', art.body.map(lying(0, 2 * h + 12)), 0, art.mat);
      let x = X, y = 0, row = 0;
      for (const [i, d] of art.all.entries()) {
        const [u0, u1, v0, v1] = bounds(d.shape), a = u1 - u0, b = v1 - v0;
        if (y + b > 2 * h) { x += row + 8; y = 0; row = 0; }
        flat(`detail${i}`, d.shape.map(([u, v]) => [x + u - u0, y + v1 - v]), 0, d.mat);
        y += b + 8; row = Math.max(row, a);
      }
      s.label([0, h * .5, FELT], [-3, -5.4], 'дві однакові|половинки');
      s.pad = [2.4, 1.2, 1.4, 1.2];
      s.alt = `Деталі іграшки «${animal.title}» з фетру: дві половинки тулуба й дрібні деталі`;
    },
    ready() {
      plush(s, art, [0, 0, Math.max(0, -low)]);
      s.alt = `Готова іграшка «${animal.title}» з фетру, по краю видно ручний шов`;
    },

    pattern() {
      paper('paper', [[-w / 2 - 14, -14], [w / 2 + 14, -14], [w / 2 + 14, h + 14], [-w / 2 - 14, h + 14]], 0);
      s.items[0].over = [art.body, ...art.all.filter((d) => !d.insert).map((d) => d.shape)].map((ring) => ({ path: [...ring, ring[0]].map((p) => [...at(p), .5]), stroke: '#56647b', width: .7 }));
      const p = [...at(art.body[Math.round(art.body.length * .12)]), 1];
      s.add('scissors', p, [p[0] + 112, p[1] + 34, 16], 0, { framed: true, draw: scissors(p, [1, .22, .1]) });
      s.label([-w / 2, 6, .5], [-1.6, -2.2], 'викрійка|з картки');
      s.pad = [2.6, 2.4, 1.4, 1.2];
      s.alt = 'Викрійку вирізають ножицями з паперу';
    },
    cut() {
      const m = 12, W = w + 2 * m;
      flat('sheet', [[-w / 2 - m, -m], [w / 2 + m + W * .5, -m], [w / 2 + m + W * .5, h + m], [-w / 2 - m, h + m]], 0, art.mat, { over: [seam([...art.body.map(at)], FELT, '#22304a')].map((o) => ({ ...o, dash: undefined })) });
      paper('paper', inset(art.body, .8).map(at), FELT + .1);
      const pins = [[0, h * .2], [0, h * .62]];
      s.add('pins', [-20, 0, FELT + .7], [20, h, FELT + 12], 0, { draw: ({ at: to, stroke, print }) => pins.map(([u, v]) => { const a = at([u - 9, v]), b = at([u + 9, v]), head = to([...b, FELT + 5]); return stroke([to([...a, FELT + .8]), head], print ? '#000' : '#56647b', 2) + `<circle cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="4" fill="${print ? '#777' : '#e2453a'}"/>`; }).join('') });
      const tip = [...at(art.body[Math.round(art.body.length * .2)]), FELT + 1];
      s.add('pencil', tip, [tip[0] + 40, tip[1] + 8, 70], 0, { framed: true, draw: stick(tip) });
      s.label([...at(pins[1]), FELT + 1], [-5, -3.4], 'шпильки');
      s.label([w / 2 + m + W * .3, h * .3, FELT], [.6, -4], 'друга половинка|поруч');
      s.pad = [2, 2.2, 1.2, 1.2];
      s.alt = 'Паперову викрійку приколото до фетру й обводять';
    },
    /** Проба швів на клаптику. */
    try() {
      const W = 120, D = 70, z = FELT;
      flat('scrap', [[0, 0], [W, 0], [W, D], [0, D]], 0, art.mat);
      const run = Array.from({ length: 9 }, (_, i) => ({ path: [[10 + i * 11, 20, z], [16 + i * 11, 20, z]], stroke: THREAD, width: 1.4 })), loops = Array.from({ length: 12 }, (_, i) => ({ path: [[8 + i * 7, D, z], [8 + i * 7, D - 8, z]], stroke: THREAD, width: 1.2 }));
      s.items[0].over = [...run, ...loops, { path: [[1, D, z], [8 + 11 * 7, D, z]], stroke: THREAD, width: 1.4 }];
      const p = [92, D - 8, z + 1];
      s.add('needle', p, [p[0] + 34, p[1] + 10, 44], 0, { framed: true, draw: needle(p, [.5, .1, .7], [[106, D + 6, 20], [96, D + 12, 4], [85, D, z]], THREAD) });
      s.label([54, 20, z], [1.4, -4], '«уперед голкою»|для деталей');
      s.label([36, D, z], [-1.2, 3.4], 'петельний шов|для краю');
      s.pad = [3.4, 1.6, 3, 1.4];
      s.alt = 'На клаптику фетру пробують два шви: «уперед голкою» і петельний по краю';
    },
    face() {
      const faces = art.all.filter((d) => !d.insert), n = Math.max(1, Math.ceil(faces.length / 2));
      front(0, n);
      const next = faces[n], [u0, u1, v0, v1] = bounds(next.shape), low2 = at([(u0 + u1) / 2, (v0 + v1) / 2]);
      flat('next', next.shape.map(at), 18, next.mat, { fly: true });
      s.arrows.push({ path: [[low2[0], low2[1], 17], [low2[0], low2[1], FELT * 2 + 1]] });
      const last = faces[n - 1], p = [...at(inset(last.shape, 1.8 * k)[2]), FELT * 3];
      s.add('needle', p, [p[0] + 34, p[1] + 4, 40], 0, { framed: true, draw: needle(p, [.5, .1, .7], [[p[0] + 34, p[1] + 14, 14], [p[0] + 16, p[1] + 14, 4], [p[0] + 4, p[1] + 2, 3]], THREAD) });
      s.pad = [1.6, 1.6, 1.4, 1.4];
      s.alt = 'На передню половинку одну за одною нашивають деталі';
    },
    join() {
      flat('back', art.body.map(at), 0, art.mat);
      art.all.filter((d) => d.insert).forEach((d, i) => flat(`insert${i}`, d.shape.map(at), FELT + (d.over ? FELT : 0), d.mat));
      front(FELT * 2.2);
      const all = stitches(art.body, 5 * Math.max(k, .8), 3.6 * k), z = FELT * 3.2, half = all.slice(Math.round(all.length * .1), Math.round(all.length * .55)), end = half[0];
      s.items.find((i) => i.id === 'front').over = half.map(([a, b]) => ({ path: [a, b].map((p) => [...at(p), z]), stroke: THREAD, width: .9 }));
      const p = [...at(end[1]), z + 1];
      s.add('needle', p, [p[0] + 40, p[1] + 16, 44], 0, { framed: true, draw: needle(p, [.6, .3, .7], [[p[0] + 40, p[1] + 26, 18], [p[0] + 18, p[1] + 22, 6], [...at(end[0]), z]], THREAD) });
      s.label([...at([0, 0]), z], [-3, 2.4], 'тут лиши|отвір 4 см');
      s.pad = [1.4, 2.4, 2.4, 1.6];
      s.alt = 'Дві половинки складено разом і зшивають по краю петельним швом, унизу лишають отвір';
    },
    stuff() {
      plush(s, art, [0, h, 0], { axis: 2, fat: art.thick * .7, open: true });
      const y = h + 14, z = art.thick * .3;
      s.add('wool', [-20, h + 2, 0], [20, h + 34, 26], 0, { framed: true, draw: (tools) => fluff([0, y, z], 13, 3)(tools) + fluff([10, y + 10, z], 11, 7)(tools) + fluff([-9, y + 9, z - 2], 11, 5)(tools) });
      s.arrows.push({ path: [[24, h + 34, z], [24, h + 8, z]] });
      s.label([6, y + 12, z], [-3.4, 1.4], 'наповнювач|шматочками');
      s.pad = [1.4, 1.4, 1.4, 2];
      s.alt = 'Крізь отвір унизу іграшку набивають наповнювачем';
    },
    close() {
      plush(s, art, [0, h, 0], { axis: 2 });
      const p = [12 * k, h - 2, art.thick * .7];
      s.add('needle', p, [p[0] + 34, p[1] + 20, p[2] + 40], 0, { framed: true, draw: needle(p, [.6, .3, .7], [[p[0] + 36, p[1] + 26, 20], [p[0] + 10, p[1] + 22, 8], [p[0] - 5, h, art.thick * .5]], THREAD) });
      s.label([-6 * k, h, art.thick * .5], [-2.4, 2.6], 'той самий|шов');
      s.pad = [1.2, 1.6, 2.4, 1.4];
      s.alt = 'Отвір у набитій іграшці зашивають тим самим швом';
    },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (animal) => () => {
  const inserts = animal.details.filter((d) => d.insert), sewn = animal.details.filter((d) => !d.insert).map((d) => d.name.toLowerCase());
  return [
    { id: 'pattern', stage: 'Розкрій', title: 'Виріж викрійку', text: ['Викрійку в натуральну величину надруковано на останній сторінці картки. Перевір лінійкою позначку 100 мм.', 'Виріж усі деталі точно по лінії. На кожній написано, скільки таких треба з фетру.'], checks: ['Позначка дорівнює 100 мм', 'Усі деталі підписано'] },
    { id: 'cut', stage: 'Розкрій', title: 'Викрой фетр',
      text: ['Приколи викрійку до фетру й обведи тонкою ручкою або милом. Клади деталі щільно й ближче до краю, щоб лишився великий клапоть.', 'Припусків не додавай: фетр не сиплеться, і шов іде по самому краю. Деталь, яких дві, другу обведи дзеркально, викрійкою навпаки.', 'Різати треба довгими рухами, повертаючи фетр, а не ножиці.'],
      warn: 'Ножиці передавай кільцями вперед. Шпильки одразу повертай у подушечку й порахуй їх наприкінці.', checks: ['Дві половинки тулуба збігаються', 'Краї без зазубрин'], teacher: { text: 'Крій перевірено' } },
    { id: 'try', stage: 'Шиття', title: 'Спробуй шви', text: ['На клаптику зроби два шви ниткою муліне у дві нитки. «Уперед голкою»: рівні стібки по 3 мм, такі самі проміжки. Ним нашивають деталі.', 'Петельний шов для краю: уколи голку за 3–4 мм від краю, проведи її крізь петлю нитки й затягни. Наступний стібок за 4–5 мм.'], warn: 'Голку, коли не шиєш, встромляй у подушечку, а не в одяг.', checks: ['Стібки однакові', 'Нитка не стягує фетр'] },
    { id: 'face', stage: 'Шиття', title: 'Нашій деталі', text: [`Розклади деталі на передній половинці й подивися здалеку, чи все на місці: ${sewn.join(', ')}. Зніми й нашивай по черзі, від нижніх до верхніх.`, 'Шов «уперед голкою», за 2 мм від краю деталі. Вузлики ховай ззаду. Дрібні деталі спершу прихопи краплею клею для тканини.'], checks: ['Парні деталі на одній висоті', 'Жодна деталь не відстає'] },
    { id: 'join', stage: 'Шиття', title: 'Зший половинки', text: [`Склади половинки виворотом усередину, краї в край, і сколи шпильками.${inserts.length ? ` Між ними вклади на 5 мм: ${inserts.filter((d) => !d.over).map((d) => d.name.toLowerCase() + (d.pair ? ' (дві)' : '')).join(', ')}.${inserts.some((d) => d.over) ? ' Світлий кінчик спершу приший до хвоста.' : ''}` : ''}`, 'Ший петельним швом по краю. Почни знизу, збоку від середини, і йди по колу. Унизу лиши отвір 4 см, нитку не обрізай.'], checks: ['Стібки однакові завдовжки', 'Внизу лишився отвір', 'Усі шпильки витягнуто'], teacher: { text: 'Шов перевірено' } },
    { id: 'stuff', stage: 'Складання', title: 'Набий іграшку', text: ['Бери наповнювач маленькими розпушеними шматочками. Спершу найдальші місця: вушка й боки. Допомагай тупим кінцем олівця.', 'Набивай рівно, без грудок. Іграшка має бути пружна, але шов не повинен розходитися.'], checks: ['Вушка набито', 'Грудок немає'] },
    { id: 'close', stage: 'Складання', title: 'Зашій отвір', text: ['Стисни краї пальцями й доший тим самим петельним швом. Зав’яжи вузлик біля шва, уколи голку поруч із ним, виведи за 3 см і обріж нитку: кінчик сховається всередині.'], checks: ['Отвору не видно', 'Вузлик сховано', 'Голку повернуто в подушечку'] },
    { id: 'final', stage: 'Складання', title: 'Оціни свою роботу', rating: true, checks: [], text: ['Обережно потягни за кожну деталь: вона має триматися. Тоді постав собі бали й покажи іграшку. Оцінку ставить учитель.'] },
  ];
};

const COLORS = { orange: 'помаранчевий', cream: 'кремовий', coal: 'чорний', brown: 'коричневий', grey: 'сірий', pink: 'рожевий', yellow: 'жовтий', white: 'білий' };
/** Скільки фетру йде на іграшку: { колір: [ширина, висота] }. */
function cloth(animal, cfg) {
  const art = sew(animal, cfg.H), need = {};
  for (const { shape, mat } of [{ shape: art.body, mat: art.mat }, { shape: art.body, mat: art.mat }, ...art.all]) { const [u0, u1, v0, v1] = bounds(shape); (need[mat] ??= []).push([u1 - u0 + 8, v1 - v0 + 8]); }
  return Object.entries(need).map(([mat, list]) => [COLORS[mat], Math.ceil(Math.max(...list.map((p) => p[1])) / 10) * 10, Math.ceil(list.reduce((sum, p) => sum + p[0], 0) / 10) * 10]);
}

function drawing(animal, cfg, width) {
  const art = sew(animal, cfg.H), [u0, u1, v0, v1] = bounds([art.body, ...art.all.map((d) => d.shape)].flat()), left = 40, k = Math.min((width - left - 14) / (u1 - u0), 2.2), top = 26, floor = top + v1 * k, x0 = (width - left - 14 - (u1 - u0) * k) / 2 + left - u0 * k;
  const put = (shape, thin) => `<path d="M${shape.map(([u, v]) => `${(x0 + u * k).toFixed(1)} ${(floor - v * k).toFixed(1)}`).join('L')}Z" fill="var(--paper, #fff)" stroke="var(--ink)" stroke-width="${thin ? 1.2 : 2}" stroke-linejoin="round"/>`;
  return plan(width, floor + Math.max(0, -v0 * k) + 34, `Викрійка: ${animal.title}, ${art.w} на ${art.h} мм`, name(x0 + u0 * k, 14, 'Де що нашити') + art.all.filter((d) => d.insert).map((d) => put(d.shape, true)).join('') + put(art.body) + art.all.filter((d) => !d.insert).map((d) => put(d.shape, true)).join('')
    + along(top, floor, x0 + u0 * k - 14, x0 + u0 * k - 3, art.h) + across(x0 - art.w / 2 * k, x0 + art.w / 2 * k, floor + Math.max(0, -v0 * k) + 24, floor + Math.max(0, -v0 * k) + 3, art.w));
}

/** Викрійка: кожна деталь окремо, з написом, скільки таких вирізати й з якого фетру. */
function pattern(animal, cfg) {
  const art = sew(animal, cfg.H);
  const one = (title, mat, shape, count) => {
    const [u0, u1, v0, v1] = bounds(shape), w = u1 - u0, h = v1 - v0, big = w > 60, wide = Math.max(w, big ? 0 : 27) + 2, rows = [title, `${COLORS[mat]}, ${count} шт.`];
    const text = (y, size) => rows.map((row, i) => `<text x="${(wide / 2).toFixed(1)}" y="${(y + i * size * 1.2).toFixed(1)}" font-size="${size}" text-anchor="middle">${row}</text>`).join('');
    return sheet(Math.ceil(wide), Math.ceil(h + 2 + (big ? 0 : 9)), trace(shape.map(([u, v]) => [u - u0 + (wide - w) / 2, v1 - v + 1])) + text(big ? h * .6 : h + 5.4, big ? 5 : 3.4));
  };
  return [one('Тулуб', art.mat, art.body, 2), ...art.details.map((d) => one(d.name, d.mat, d.shape, d.pair ? 2 : 1)), ruler()];
}

const build = (a) => ({
  id: a.id, title: a.title, facts: () => a.facts, about: a.about, steps: steps(a), scene: (name, cfg) => scene(a, name, cfg),
  parts: (cfg) => { const art = sew(a, cfg.H), size = (shape) => { const [u0, u1, v0, v1] = bounds(shape); return `${Math.round(u1 - u0)} × ${Math.round(v1 - v0)}`; }; return [{ name: `Тулуб, ${COLORS[a.mat]}`, count: 2, size: size(art.body) }, ...art.details.map((d) => ({ name: `${d.name}, ${COLORS[d.mat]}`, count: d.pair ? 2 : 1, size: size(d.shape) }))]; },
  kit: (cfg) => [
    ['Інструменти', ['ножиці для паперу й окремі для тканини', 'голка з великим вушком, подушечка', 'шпильки, 6–8 штук', 'тонка ручка або мило', 'олівець, щоб набивати']],
    ['Матеріали', ['надрукована викрійка', ...cloth(a, cfg).map(([color, h, w]) => `фетр ${color}: ${h} × ${w} мм`), 'нитки муліне в колір і контрастні', 'наповнювач: холофайбер або синтепух, жменя']],
  ],
  drawing: (cfg, width) => drawing(a, cfg, width), pattern: (cfg) => pattern(a, cfg),
  advice: (cfg, sets) => ({
    summary: `Фетру завтовшки 1–1,5 мм піде на ${sets} іграшок: ${cloth(a, cfg).map(([color, h, w]) => `${color} ${Math.ceil(h * w * sets / 1e4)} дм²`).join(', ')}. Наповнювача приблизно ${Math.ceil(sets * 15 * (cfg.H / 140) ** 3 / 10) * 10} г.`,
    prepare: ['Надрукуйте картку: викрійка на останніх сторінках. У вікні друку поставте масштаб 100 %, інакше іграшка вийде меншою.', 'Беріть фетр 1–1,5 мм, напівжорсткий. М’який розтягується, а шов на ньому кривиться.', 'Дрібні деталі, як-от очі й ніс, можна вирізати заздалегідь: їм найважче дати раду.',
      'Порахуйте голки й шпильки на початку та наприкінці уроку.', 'Якщо іграшка для малюка, очі робіть лише з фетру або вишийте: ґудзики й намистинки дитина може відірвати й проковтнути.'],
  }),
});
const designs = animals.map(build);

export default withDesigns(designs, {
  id: 'igrashka', tech: ['shyttia'], title: 'М’яка іграшка', grade: '5–7 клас', material: 'фетр, три звірятка',
  about: 'Іграшка з фетру, зшита вручну. Викрійка в натуральну величину, шви прості, а швейна машинка не потрібна.',
  defaults: { design: '', H: 140 },
  summary: ({ design, H }) => `${design ? `усі шиють «${designs.find((d) => d.id === design)?.title}»` : 'звірятко учні вибирають самі'}, заввишки ${H} мм`,
  sizesNote: 'Викрійка зміниться разом із висотою. Меншу іграшку шити важче: дрібні деталі.',
  sizes: [['H', 'Висота іграшки']], choices: [],
  looks: [['parts', 'Деталі'], ['ready', 'Готова']], intro: ['parts', 'ready'],
  cover: (cfg) => {
    const d = cfg.H * .62, s = together([[designs[1].scene('ready', cfg), -d, d], [designs[0].scene('ready', cfg), 0, 0], [designs[2].scene('ready', cfg), d * 1.12, -d * 1.12]]);
    s.alt = 'Три іграшки з фетру: сова, лисичка й зайчик';
    return s;
  },
  validate: ({ H }) => (H >= 110 && H <= 200 ? '' : 'Іграшка має бути від 110 до 200 мм заввишки: менша важка для шиття, а викрійка більшої не вміститься на аркуш А4.'),
  criteria: [
    ['Крій', 'краї рівні, половинки збігаються', 'одна деталь трохи крива', 'половинки різні'],
    ['Шов', 'стібки однакові, вузликів не видно', 'стібки різної довжини', 'шов розходиться'],
    ['Деталі', 'симетричні, тримаються міцно', 'трохи зсунуті', 'відстають або відпадають'],
    ['Набивання', 'пружна, без грудок', 'є грудки', 'порожні місця або шов розтягнуто'],
  ],
});
