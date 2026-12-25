// draw.js: малюнки, яких не скласти з брусків: шнур, вузли, свердла, пензлі, лобзик.
//
// Кожна функція повертає draw для scene.add(…, { draw }). Розміри в міліметрах, як і в сцені.
// Товщину множимо на k, щоб шнур і свердло масштабувалися разом із виробом.

import { hull } from './iso.js';

const CORD = { line: '#7d6a4c', fill: '#fdf8ec', twist: '#d6c8a8' };
const f1 = (n) => n.toFixed(1);
const xy = (p) => `${f1(p[0])} ${f1(p[1])}`;

/** Однакова щоразу випадковість: пухнастий кінчик не «ворушиться», коли сцену перемальовують. */
function seeded(seed) {
  let a = seed * 7919 + 13;
  return () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
}

/** Плавна крива через точки. */
function smooth(points) {
  let d = `M${xy(points[0])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[i - 1] || points[i], points[i], points[i + 1], points[i + 2] || points[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${xy(c1)} ${xy(c2)} ${xy(p2)}`;
  }
  return d;
}

/** Провід і гілка: ті самі криві, що й шнур, але гладенькі. */
export const WIRE = { line: '#3c4a66', fill: '#f3f6fb' }, BARK = { line: '#24110a', fill: '#5f3422' };

/** Шнур через точки path завтовшки d, look — його кольори. */
export const cord = (path, d, look = CORD) => ({ at, k, print }) => {
  const line = smooth(path.map((p) => at(p))), wide = Math.max(d * k, 2.4), cap = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
  if (print) return `<path d="${line}" ${cap} stroke="#000" stroke-width="${f1(wide + 1.2)}"/><path d="${line}" ${cap} stroke="#fff" stroke-width="${f1(wide - .4)}"/>`;
  return `<path d="${line}" ${cap} stroke="${look.line}" stroke-width="${f1(wide + 1.8)}"/><path d="${line}" ${cap} stroke="${look.fill}" stroke-width="${f1(wide)}"/>`
    + (look.twist ? `<path d="${line}" fill="none" stroke="${look.twist}" stroke-width="${f1(wide * .78)}" stroke-dasharray="${f1(wide * .22)} ${f1(wide * .62)}"/>` : '');
};

/** Вузол у точці p. */
export const knot = (p, d) => ({ at, k, print }) => {
  const c = at(p), s = Math.max(d * k, 2.4) / 4.4, [fill, line] = print ? ['#fff', '#000'] : [CORD.fill, CORD.line];
  return `<g transform="translate(${xy(c)}) scale(${f1(s * 10) / 10})" fill="${fill}" stroke="${line}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">`
    + '<path d="M-7.6 1.6C-8.6-3-5.6-6.4-1.4-6.2C3.4-7.6 8-4.6 7.7-.4C8.6 4 4.8 7 .6 6.2C-3.6 7.2-7 5.4-7.6 1.6Z"/>'
    + '<path d="M-7.2 2.6C-3.4-1.4 1.6-3.6 6.9-3.1M-4.6 5.6C-1.2 1.8 3 .2 7.7 1M-4.9-5.1C-1.6-4 1.4-1.6 3 1.5" fill="none"/></g>';
};

/** Розпушений кінець шнура: клубочок ниток навколо точки p. */
export const fluff = (p, r, seed = 1) => ({ at, k, print }) => {
  const c = at(p), random = seeded(seed), size = r * k, n = 34, wide = Math.max(size * .17, 1.3);
  const threads = Array.from({ length: n }, (_, i) => {
    const t = (i + random() * .9) / n * 2 * Math.PI, far = size * (.74 + random() * .34), bend = t + (random() - .5) * .9;
    return `M${xy(c)}Q${xy([c[0] + Math.cos(bend) * far * .6, c[1] + Math.sin(bend) * far * .6])} ${xy([c[0] + Math.cos(t) * far, c[1] + Math.sin(t) * far])}`;
  });
  const draw = (list, color, width) => `<path d="${list.join('')}" fill="none" stroke="${color}" stroke-width="${f1(width)}" stroke-linecap="round"/>`;
  return draw(threads, print ? '#000' : '#a2926f', wide + (print ? 1.2 : 1.7)) + draw(threads, print ? '#fff' : '#fffdf6', wide)
    + draw(threads.filter((_, i) => i % 3 === 0), print ? '#999' : '#dccfb2', wide * .45);
};

/** Прозорий брусок: видно контури, а невидимі ребра пунктиром. */
export const wire = (a, b) => ({ at, polygon, print }) => {
  const [x0, y0, z0] = a, [x1, y1, z1] = b, ink = print ? '#000' : '#fff';
  const faces = [[[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]];
  const back = [[x1, y0, z0], [x0, y1, z0], [x0, y0, z1]].map((p) => `M${xy(at(a))}L${xy(at(p))}`).join('');
  return `<path d="${back}" stroke="${ink}" stroke-opacity=".6" stroke-width="1" stroke-dasharray="5 4"/>`
    + faces.map((f, i) => `<path d="${polygon(f.map((p) => at(p)))}" fill="${ink}" fill-opacity="${print ? 0 : [.05, .1, .16][i]}" stroke="${ink}" stroke-width="${print ? 1 : 1.6}" stroke-linejoin="round"/>`).join('');
};

/** Отвір, який видно крізь прозорий брусок: труба від a до b уздовж однієї з осей. */
export const tube = (a, b, r, color) => ({ at, polygon, print }) => {
  const axis = [0, 1, 2].find((i) => a[i] !== b[i]), [j, l] = [(axis + 1) % 3, (axis + 2) % 3];
  const rim = (p) => Array.from({ length: 28 }, (_, i) => { const q = p.slice(); q[j] += r * Math.cos(i / 14 * Math.PI); q[l] += r * Math.sin(i / 14 * Math.PI); return at(q); });
  const [far, near] = [rim(a), rim(b)], line = print ? '#000' : '#10182b';
  return `<path d="${polygon(hull([...far, ...near]))}" fill="${print ? '#ccc' : color}" stroke="${line}" stroke-width="1" stroke-linejoin="round"/>`
    + `<path d="${polygon(near)}" fill="${print ? '#666' : '#3b2208'}" stroke="${line}" stroke-width="1"/>`;
};

// Коло, що лежить на столі, в ізометрії стає еліпсом: такі його півосі для радіуса 1
const RX = 1.2247, RY = .7071;

/** Стоячий циліндр: від z0 до z1. tones: [світлий бік, темний бік, верх, контур]. */
export const cylinder = ([x, y], z0, z1, r, tones) => ({ at, k, print }) => {
  const a = at([x, y, z0]), b = at([x, y, z1]), rx = r * RX * k, ry = r * RY * k;
  const [light, dark, top, line] = print ? ['#fff', '#ddd', '#fff', '#000'] : tones;
  const side = (x0, x1, fill) => `<path d="M${f1(b[0] + x0)} ${f1(b[1] + ry * Math.sqrt(1 - (x0 / rx) ** 2))}L${f1(a[0] + x0)} ${f1(a[1] + ry * Math.sqrt(1 - (x0 / rx) ** 2))}`
    + `A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(a[0] + x1)} ${f1(a[1] + ry * Math.sqrt(1 - (x1 / rx) ** 2))}L${f1(b[0] + x1)} ${f1(b[1] + ry * Math.sqrt(1 - (x1 / rx) ** 2))}Z" fill="${fill}"/>`;
  return side(-rx, rx * .25, light) + side(rx * .25, rx, dark)
    + `<path d="M${f1(b[0] - rx)} ${f1(b[1])}V${f1(a[1])}A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(a[0] + rx)} ${f1(a[1])}V${f1(b[1])}" fill="none" stroke="${line}" stroke-width="1"/>`
    + `<ellipse cx="${f1(b[0])}" cy="${f1(b[1])}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${top}" stroke="${line}" stroke-width="1"/>`;
};

export const STEEL = ['#eef2f7', '#b3bfd0', '#dfe5ee', '#4b5a72'];
export const DARK = ['#3a4c74', '#1c2947', '#4a5d88', '#0b1326'];

/** Спіральне свердло вістрям у точці p, завдовжки high. */
export const twistBit = ([x, y, z], high, r) => (tools) => {
  const { at, k, print } = tools, rx = r * RX * k, tip = at([x, y, z]), low = at([x, y, z + r * 1.1]), top = at([x, y, z + high]);
  const turns = Math.max(3, Math.round(high / (r * 3.4))), step = (low[1] - top[1]) / turns, line = print ? '#000' : STEEL[3];
  let spiral = '';
  for (let i = 0; i < turns; i++) spiral += `M${f1(low[0] - rx)} ${f1(low[1] - step * i)}Q${f1(low[0])} ${f1(low[1] - step * (i + .25))} ${f1(low[0] + rx)} ${f1(low[1] - step * (i + .8))}`;
  return `<path d="M${xy(tip)}L${f1(low[0] - rx)} ${f1(low[1])}H${f1(low[0] + rx)}Z" fill="${print ? '#ddd' : STEEL[1]}" stroke="${line}" stroke-width="1" stroke-linejoin="round"/>`
    + cylinder([x, y], z + r * 1.1, z + high, r, STEEL)(tools)
    + `<path d="${spiral}" fill="none" stroke="${line}" stroke-width="${f1(Math.max(1, r * k * .34))}"/>`;
};

/** Свердло Форстнера: широка чашка на тонкому хвостовику. */
export const forstner = ([x, y, z], high, r) => (tools) =>
  cylinder([x, y], z, z + r * .62, r, STEEL)(tools) + cylinder([x, y], z + r * .62, z + high, Math.min(5, r * .42), STEEL)(tools);

/** Інструмент стоїть кінчиком у точці p, ручка йде в напрямку dir. q(t, side) — точка на відстані t від кінчика й side від осі. */
const held = (p, dir, { at, k }) => (t, side = 0) => {
  const a = at(p), b = at(p.map((v, i) => v + dir[i])), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  return [a[0] + u[0] * t * k - u[1] * side * k, a[1] + u[1] * t * k + u[0] * side * k];
};
const shape = (list, fill, line) => `<path d="M${list.map(xy).join('L')}Z" fill="${fill}" stroke="${line}" stroke-width="1" stroke-linejoin="round"/>`;

/** Пензель: щетина в точці p, ручка йде вгору в напрямку [dx, dy, dz]. */
export const brush = (p, dir, color) => (tools) => {
  const q = held(p, dir, tools), { print } = tools, ink = print ? '#000' : '#0e182d';
  return shape([q(20, 2.6), q(26, 2.4), q(96, 3.4), q(126, 1.4), q(126, -1.4), q(96, -3.4), q(26, -2.4), q(20, -2.6)], print ? '#999' : '#b4452f', ink)
    + shape([q(12, 3.6), q(24, 3), q(24, -3), q(12, -3.6)], print ? '#ddd' : '#dfe5ee', print ? '#000' : STEEL[3])
    + shape([q(0), q(5, 3.4), q(12.5, 3.8), q(12.5, -3.8), q(5, -3.4)], print ? '#555' : '#5f412b', ink)
    + shape([q(-.6), q(4.4, 3), q(6.4, 2.6), q(6.4, -2.6), q(4.4, -3)], print ? '#ccc' : color, print ? '#000' : color);
};

/** Олівець вістрям у точці p, похилений праворуч. */
export const stick = (p) => (tools) => {
  const q = held(p, [.62, -.2, .9], tools), ink = tools.print ? '#000' : '#22304a', fill = (color) => (tools.print ? '#ddd' : color);
  return shape([q(0), q(14, 3.4), q(14, -3.4)], fill('#f3d9ae'), ink) + shape([q(14, 3.4), q(92, 3.4), q(92, -3.4), q(14, -3.4)], fill('#d3281f'), ink) + shape([q(0), q(4.4, 1.1), q(4.4, -1.1)], ink, ink);
};

/** Випалювач: розжарена дротина в точці p, пробкова ручка, провід. */
export const burner = (p, dir) => (tools) => {
  const q = held(p, dir, tools), { k, print } = tools, ink = print ? '#000' : '#3b2208', wire = [q(108), q(150, 6), q(190, 34), q(196, 80)];
  const line = (points, color, width) => `<path d="${smooth(points)}" fill="none" stroke="${color}" stroke-width="${f1(width)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return line(wire, print ? '#000' : '#0e182d', Math.max(4 * k, 2.6)) + line([q(20, 3), q(7, 2.2), q(0), q(7, -2.2), q(20, -3)], print ? '#000' : '#ff9a3d', Math.max(1.5 * k, 1.6))
    + shape([q(17, 4.4), q(34, 5), q(34, -5), q(17, -4.4)], print ? '#ddd' : STEEL[1], print ? '#000' : STEEL[3])
    + shape([q(34, 6), q(40, 8.4), q(98, 8), q(109, 5), q(109, -5), q(98, -8), q(40, -8.4), q(34, -6)], print ? '#bbb' : '#cf9a5c', ink);
};

/** Лобзик: пилка стоїть у точці (x, y), рама огинає фанеру ззаду. */
export const fretsaw = ([x, y], z0, z1) => ({ at, stroke, print }) => {
  const back = -132, frame = print ? '#666' : '#22304f', edge = print ? '#000' : '#0b1326';
  const path = [[x, y, z1], [x, y + back + 14, z1], [x, y + back, z1 - 12], [x, y + back, z0 + 12], [x, y + back + 14, z0], [x, y, z0]].map((p) => at(p));
  const clampAt = (z) => { const c = at([x, y, z]); return `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="5" fill="${print ? '#ddd' : '#dfe5ee'}" stroke="${edge}" stroke-width="1.2"/>`; };
  const grip = [at([x, y, z0 - 4]), at([x, y, z0 - 62])];
  return stroke(path, edge, print ? 7 : 9) + stroke(path, frame, print ? 5 : 6.6)
    + stroke(grip, edge, print ? 13 : 16) + stroke(grip, print ? '#bbb' : '#b4452f', print ? 11 : 13.4)
    + stroke([at([x, y, z0]), at([x, y, z1])], print ? '#000' : '#eef2f7', 1.8) + clampAt(z0) + clampAt(z1);
};

/** Верхня або нижня половина лобзика, коли пилка стоїть посеред деталі: між ними малюється сама деталь. */
export const fretsawHalf = ([x, y], z, end, low) => ({ at, stroke, print }) => {
  const back = -132, frame = print ? '#666' : '#22304f', edge = print ? '#000' : '#0b1326', c = at([x, y, end]);
  const path = (low ? [[x, y, end], [x, y + back + 14, end], [x, y + back, end + 12], [x, y + back, 40]] : [[x, y, end], [x, y + back + 14, end], [x, y + back, end - 12], [x, y + back, 40]]).map((p) => at(p));
  const grip = [at([x, y, end - 4]), at([x, y, end - 62])];
  return stroke(path, edge, print ? 7 : 9) + stroke(path, frame, print ? 5 : 6.6)
    + (low ? stroke(grip, edge, print ? 13 : 16) + stroke(grip, print ? '#bbb' : '#b4452f', print ? 11 : 13.4) : '')
    + stroke([at([x, y, z]), c], print ? '#000' : '#eef2f7', 1.8)
    + `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="5" fill="${print ? '#ddd' : '#dfe5ee'}" stroke="${edge}" stroke-width="1.2"/>`;
};

/** Ножиці: вістря в точці p, ручки в напрямку dir. */
export const scissors = (p, dir) => (tools) => {
  const q = held(p, dir, tools), { print } = tools, ink = print ? '#000' : STEEL[3], grip = print ? '#bbb' : '#b4452f';
  const ring = (way) => { const c = q(98, way * 15), r = 12 * tools.k; return `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="none" stroke="${print ? '#000' : '#5e1f12'}" stroke-width="${f1(6.4 * tools.k)}"/><circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="none" stroke="${grip}" stroke-width="${f1(4.6 * tools.k)}"/>`; };
  const blade = (way) => shape([q(0, way * 9), q(52, way * -1), q(88, way * -9), q(90, way * -4), q(54, way * 5)], print ? '#eee' : STEEL[0], ink);
  const c = q(52);
  return ring(1) + ring(-1) + blade(1) + blade(-1) + `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(2.2 * tools.k)}" fill="${ink}"/>`;
};

/** Голка вістрям у точці p, у вушку нитка, що йде через точки thread. */
export const needle = (p, dir, thread, color = '#fff') => (tools) => {
  const q = held(p, dir, tools), { print, k } = tools, eye = q(41);
  const line = smooth([eye, ...thread.map((t) => tools.at(t))]), wide = Math.max(1.1 * k, 1.5);
  return `<path d="${line}" fill="none" stroke="${print ? '#000' : color}" stroke-width="${f1(wide)}" stroke-linecap="round"/>`
    + shape([q(0), q(12, 1.1), q(44, 1.5), q(46, 0), q(44, -1.5), q(12, -1.1)], print ? '#fff' : STEEL[0], print ? '#000' : STEEL[3]);
};

/** Ялинова гілка через точки path з голками завдовжки long. */
export const fir = (path, long = 17) => (tools) => {
  const { at, print } = tools, line = path.map((p) => at(p)), marks = [], random = seeded(5);
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.round(L / 3.4);
    for (let j = 0; j < n; j++) for (const way of [-1, 1]) {
      const p = [a[0] + (b[0] - a[0]) * (j + random()) / n, a[1] + (b[1] - a[1]) * (j + random()) / n], turn = t + way * (.6 + random() * .5), r = long * tools.k * (.75 + random() * .4);
      marks.push(`M${xy(p)}L${xy([p[0] + Math.cos(turn) * r, p[1] + Math.sin(turn) * r])}`);
    }
  }
  const needles = (list, color, width) => `<path d="${list.join('')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  return needles(marks, print ? '#777' : '#0f3d2c', 2.6) + cord(path, 4.5, BARK)(tools) + needles(marks.filter((_, i) => i % 2), print ? '#999' : '#3f9a68', 1.9);
};
