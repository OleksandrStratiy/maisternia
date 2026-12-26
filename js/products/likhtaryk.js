// Виріб «Ліхтарик із бляшанки»: візерунок із дірочок, пробитих цвяхом за паперовим шаблоном. Шість візерунків.
//
// Візерунок — це лінії paths: точки [u, v] у квадраті від -50 до 50, u вправо, v угору. Дірочки на них розставляє
// dotted(): відстань між ними однакова за будь-якого розміру. Шаблон — розгорнутий бік бляшанки.
//   D — діаметр бляшанки, H — її висота

import { createScene, edgeOf, hull, tint } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { brush, cord, WIRE } from '../draw.js';
import { across, along, box, name, plan } from './plan.js';
import { arc, curve, disc } from './shapes.js';
import { ruler, sheet, shift, spin } from './shablon.js';

const STEP = 6;                  // між центрами дірочок, мм: ближче метал рветься
const LONG = 77;                 // бляшанка до такого діаметра обгортається одним аркушем А4
const BORDER = 9;                // пояски дірочок угорі й унизу
const loop = (points) => [...points, points[0]];
const both = (path) => [path, path.map(([u, v]) => [-u, v])];
const star = (x, y, r) => loop(shift(Array.from({ length: 10 }, (_, i) => { const t = (90 + i * 36) * Math.PI / 180, q = i % 2 ? r * .45 : r; return [q * Math.cos(t), q * Math.sin(t)]; }), x, y));

const designs = [
  { id: 'sertse', title: 'Серце', about: 'Одна замкнена лінія й мале серце всередині. Найпростіший візерунок, добрий для першого разу.',
    paths: [48, 24].map((r) => { const half = curve([[0, .5], [.32, .9], [.74, .88], [.98, .45], [.76, -.16], [0, -.95]], 5).map(([u, v]) => [u * r, v * r]); return shift(loop([...half, ...half.slice(1, -1).map(([u, v]) => [-u, v]).reverse()]), 0, r < 30 ? -3 : 0); }) },
  { id: 'zirky', title: 'Зірки', about: 'Одна велика зірка й дві маленькі поруч. На стіні від них лягають світлі плями.',
    paths: [star(-13, 0, 38), star(32, 33, 16), star(33, -31, 18)] },
  { id: 'snizhynka', title: 'Сніжинка', about: 'Шість променів із гілочками. Дірочки лежать на прямих, тому кожну криву видно.',
    paths: Array.from({ length: 6 }, (_, i) => i * 60).flatMap((deg) => [[[0, 9], [0, 48]], [[0, 24], [12, 36]], [[0, 24], [-12, 36]]].map((p) => spin(p, deg))) },
  { id: 'snihovyk', title: 'Сніговик', about: 'Дві кулі, капелюх, очі й ґудзики. Кола пробивай по порядку, одне за одним.',
    paths: [loop(disc(0, -25, 25, 40)), arc(0, 16, 16, 150, 390, 30), [[-20, 31], [20, 31]], [[-11, 31], [-11, 49], [11, 49], [11, 31]], [[-6, 20]], [[6, 20]], [[0, 11]], [[0, -15]], [[0, -25]], [[0, -35]]] },
  { id: 'harbuz', title: 'Гарбуз', about: 'Гарбуз із часточками й хвостиком, для осіннього свята. Багато плавних ліній.',
    paths: [curve([[0, 26], [-20, 32], [-42, 20], [-48, -6], [-38, -32], [-18, -40], [0, -36], [18, -40], [38, -32], [48, -6], [42, 20], [20, 32], [0, 26]], 5), ...both(curve([[-10, 24], [-22, 6], [-20, -20], [-10, -32]], 5)), curve([[-3, 31], [-2, 40], [7, 47]], 3)] },
  { id: 'olen', title: 'Олень', about: 'Роги з відростками, голова й ніс. Найбільше дірочок, для терплячих.',
    paths: [...both(curve([[8, 2], [19, 12], [27, 28], [24, 48]], 5)), ...both([[19, 12], [38, 17], [44, 32]]), ...both([[27, 28], [13, 34], [11, 47]]), curve([[8, 2], [17, -8], [14, -28], [6, -46], [-6, -46], [-14, -28], [-17, -8], [-8, 2]], 5), ...both([[19, -8], [36, -4], [29, -17], [19, -17]]), [[-7, -16]], [[7, -16]], [[0, -36]]] },
];

/** Дірочки вздовж лінії через рівні проміжки, близьких до вже поставлених не додаємо. */
function dotted(paths, scale) {
  const out = [];
  // У гострому куті дірочка має бути завжди, тому лінію ділимо в кутах на частини
  const pieces = paths.flatMap((path) => {
    const cut = path.map((q, i) => { const [a, b] = [path[i - 1], path[i + 1]]; return a && b && ((q[0] - a[0]) * (b[0] - q[0]) + (q[1] - a[1]) * (b[1] - q[1])) / (Math.hypot(q[0] - a[0], q[1] - a[1]) * Math.hypot(b[0] - q[0], b[1] - q[1])) < .75 ? i : 0; }).filter(Boolean);
    return [0, ...cut].map((from, i) => path.slice(from, (cut[i] ?? path.length) + 1));
  });
  for (const path of pieces) {
    const p = path.map(([u, v]) => [u * scale, v * scale]), len = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), total = len.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(total / STEP));
    for (let i = 0; i <= (total ? n : 0); i++) {
      let left = total * i / n, k = 0;
      while (k < len.length - 1 && left > len[k]) left -= len[k++];
      const t = len[k] ? Math.min(1, left / len[k]) : 0, at = total ? [0, 1].map((j) => p[k][j] + (p[k + 1][j] - p[k][j]) * t) : p[0];
      if (out.every((q) => Math.hypot(q[0] - at[0], q[1] - at[1]) > STEP * .7)) out.push(at);
    }
  }
  return out;
}

/** Усе, що рахується з розмірів. Точки: u від середини візерунка вздовж кола, v від дна. */
function marks(design, { D, H }) {
  const round = Math.PI * D, size = Math.min(H - 2 * BORDER - 14, round * .42), n = Math.round(round / 13), ring = (v) => Array.from({ length: n }, (_, i) => [(i + .5) / n * round - round / 2, v]);
  const motif = dotted(design.paths, size / 100).map(([u, v]) => [u, v + H / 2]);
  return { round: Math.round(round), size, motif, dots: [...motif, ...ring(BORDER), ...ring(H - BORDER)], total: motif.length + 2 * n };
}

const RAW = 'steel', OUT = 'coal';
/**
 * Бляшанка діаметром D. Стоїть (lying = false): середина дна в точці p. Лежить уздовж x: дно в точці p, отвір праворуч.
 * dots — дірочки, які видно; lit — світяться; inner — колір усередині; ice — налито льоду до краю
 */
function can(s, p, { D, H }, { id = 'can', lying = false, mat = RAW, inner = mat, dots = [], lit = false, ice = false, paper = false, ribs = true } = {}) {
  const r = D / 2, front = lying ? Math.PI / 2 : Math.PI / 4;
  const on = (angle, v, q = r) => (lying ? [p[0] + v, p[1] + q * Math.cos(angle), p[2] + r + q * Math.sin(angle)] : [p[0] + q * Math.cos(angle), p[1] + q * Math.sin(angle), p[2] + v]);
  const a = lying ? [p[0], p[1] - r, p[2]] : [p[0] - r, p[1] - r, p[2]], b = lying ? [p[0] + H, p[1] + r, p[2] + D] : [p[0] + r, p[1] + r, p[2] + H];
  return s.add(id, a, b, 0, { framed: true, cast: Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).flatMap((t) => [on(t, 0), on(t, H)]), draw: ({ at, polygon, stroke, print }) => {
    const ring = (v, q = r) => Array.from({ length: 48 }, (_, i) => at(on(i / 24 * Math.PI, v, q))), edge = print ? '#000' : edgeOf(mat), out = [], n = 26;
    out.push(`<path d="${polygon(hull([...ring(0), ...ring(H)]))}" fill="${edge}" stroke="${edge}" stroke-width="${print ? 1.4 : 2.2}" stroke-linejoin="round"/>`);
    // Видима половина: смужки, кожна зі своїм світлом. Блиск ближче до лівого краю
    for (let i = 0; i < n; i++) {
      const t = Math.PI / 4 + Math.PI * (i / n - .5), w = Math.PI / n * 1.08, off = t - Math.PI / 4, bright = lying ? .7 + .3 * Math.sin(t) : .82 + .16 * Math.sin(off * 1.4) + .14 * Math.exp(-(((off - .75) / .22) ** 2));
      out.push(`<path d="${polygon([on(t, 0), on(t + w, 0), on(t + w, H), on(t, H)].map((q) => at(q)))}" fill="rgb(${tint(paper ? 'white' : mat, Math.min(1.08, bright), print)})"/>`);
    }
    const arcLine = (v) => Array.from({ length: 25 }, (_, i) => at(on(-Math.PI / 4 + i / 24 * Math.PI, v)));
    if (ribs && !paper) for (const v of [.3, .34, .38, .62, .66, .7]) out.push(stroke(arcLine(H * v), print ? '#bbb' : edge, .8).replace('/>', ' stroke-opacity=".4"/>'));
    if (!paper) for (const v of [2.4, H - 2.4]) out.push(stroke(arcLine(v), edge, .9));
    // Отвір: далека стінка всередині, ближчу закриває край
    const color = ice ? (print ? '#eee' : '#dff1fb') : `rgb(${tint(inner, lit ? 1.04 : .6, print)})`;
    out.push(`<path d="${polygon(ring(H))}" fill="${`rgb(${tint(mat, 1, print)})`}" stroke="${edge}" stroke-width="${print ? .9 : 1.3}"/><path d="${polygon(ring(H, r - 2))}" fill="${color}" stroke="${edge}" stroke-width=".9"/>`);
    if (lit && !lying) out.push(`<path d="${polygon(ring(H - 0, r * .62))}" fill="${print ? '#fff' : '#ffe9a0'}" fill-opacity=".75"/>`);
    const holes = [], halo = [];
    for (const [u, v] of dots) {
      const t = front - u / r;
      if (Math.cos(t - Math.PI / 4) < .06) continue;
      const spot = (q) => polygon(Array.from({ length: 10 }, (_, i) => at(on(t - q * Math.cos(i * .628) / r, v + q * Math.sin(i * .628)))));
      holes.push(spot(1.5));
      if (lit) halo.push(spot(3));
    }
    if (halo.length && !print) out.push(`<path d="${halo.join('')}" fill="#ffb938" fill-opacity=".38"/>`);
    out.push(`<path d="${holes.join('')}" fill="${lit ? (print ? '#fff' : '#fff0ad') : print ? '#333' : mat === OUT ? '#d59a2c' : '#1b2334'}"${lit && print ? ' stroke="#000" stroke-width=".5"' : ''}/>`);
    return out.join('');
  } });
}
/** Дротяна ручка над бляшанкою, що стоїть у точці p. up — на скільки її піднято. */
function handle(s, [x, y, z], { D, H }, up = 0) {
  const r = D / 2 + 1, side = Math.SQRT1_2, top = z + H - BORDER + up, path = Array.from({ length: 21 }, (_, i) => { const t = i / 20 * Math.PI, q = r * Math.cos(t); return [x + q * side, y - q * side, top + D * 1.05 * Math.sin(t)]; });
  const curl = (way) => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * 2 * Math.PI; return [x + way * (r + 3 - 3 * Math.cos(t)) * side, y - way * (r + 3 - 3 * Math.cos(t)) * side, top - 3 * Math.sin(t)]; });
  s.add('wire', ...[Math.min, Math.max].map((pick) => [0, 1, 2].map((i) => pick(...path.map((p) => p[i])))), 0, { framed: true, draw: (tools) => cord(path, 2, WIRE)(tools) + cord(curl(1), 2, WIRE)(tools) + cord(curl(-1), 2, WIRE)(tools) });
}

function scene(design, name, cfg) {
  const { D, H } = cfg, m = marks(design, cfg), s = createScene(), r = D / 2, flat = ([u, v], x, y) => [x + u + m.round / 2, y - v];
  /** Розгорнутий шаблон лежить на столі. */
  const roll = (x, y, z = 0) => s.slab('paper', [[0, 0], [m.round, 0], [m.round, H], [0, H]].map(([u, v]) => [u + x, y - v]), z, z + .6, 2, { mat: 'white', over: m.dots.map((p) => ({ path: disc(...flat(p, x, y), 1.3, 8).map((q) => [...q, z + .6]), fill: '#d3281f' })) });
  const cradle = (long) => {
    s.add('base', [-20, -r - 26, -16], [long, r + 26, -.1], 0, { mat: 'wood' });
    s.add('left', [-20, -r - 14, 0], [long, -r * .72, 20], 0, { mat: 'slat' });
    s.add('right', [-20, r * .72, 0], [long, r + 14, 20], 0, { mat: 'slat' });
    s.ground = -16;
  };
  const punch = (u, v, high = 74) => {
    const t = Math.PI / 2 - u / r, z = r + r * Math.sin(t), y = r * Math.cos(t);
    s.add('nail', [v - 2, y - 2, z + 5], [v + 2, y + 2, z + high], 2, { framed: true, fly: true, draw: ({ at, stroke, print }) => { const tip = at([v, y, z]), top = at([v, y, z + high]); return stroke([tip, top], print ? '#000' : '#4b5a72', 5) + stroke([tip, top], print ? '#ddd' : '#dfe5ee', 3) + stroke([at([v - 4, y + 4, z + high]), at([v + 4, y - 4, z + high])], print ? '#000' : '#4b5a72', 4); } });
    return [v, y, z];
  };

  const draw = {
    parts() {
      can(s, [0, 0, 0], cfg);
      roll(D * .95, D * .9);
      s.add('candle', [-r * .3, D * 1.15, 0], [-r * .3 + 38, D * 1.15 + 38, 24], 0, { framed: true, draw: candle([-r * .3 + 19, D * 1.15 + 19, 0]) });
      s.label([D * .95 + m.round * .5, D * .9 - H, .6], [1, -2.4], 'шаблон');
      s.label([-r * .3 + 19, D * 1.15 + 32, 8], [-2, 2.2], 'світлодіодна|свічка');
      s.pad = [2, 1.2, 2.2, 1.6];
      s.alt = `Чиста бляшанка, паперовий шаблон «${design.title}» з крапками й світлодіодна свічка`;
    },
    ready() {
      can(s, [0, 0, 0], cfg, { mat: OUT, inner: 'yellow', dots: m.dots, lit: true });
      handle(s, [0, 0, 0], cfg);
      s.alt = `Ліхтарик із бляшанки світиться, з дірочок складено візерунок «${design.title}»`;
    },
    clean() {
      can(s, [0, 0, 0], cfg);
      s.slab('label', [[0, 0], [m.round * .6, 0], [m.round * .6, H * .8], [0, H * .8]].map(([u, v]) => [u + D * .9, v - H * .1]), 0, .8, 2, { mat: 'yellow' });
      s.label([D * .9 + m.round * .3, H * .3, 1], [.6, 3.4], 'етикетка');
      s.label([r * .7, -r * .7, H], [3.4, -1.6], 'край рівний,|без задирок');
      s.pad = [1.8, 3, 2.4, 1.2];
      s.alt = 'З бляшанки знято етикетку, її вимито';
    },
    ice() {
      can(s, [0, 0, 0], cfg, { ice: true });
      s.label([0, 0, H], [4.4, -2.6], 'вода замерзла,|до краю 1 см');
      s.pad = [2.4, 6, 1.4, 2];
      s.alt = 'Бляшанку наповнено водою, що замерзла';
    },
    wrap() {
      can(s, [0, 0, 0], cfg, { paper: true, dots: m.dots });
      s.label([r * .72, r * .72, H * .5], [5.6, -1], 'шаблон|щільно');
      s.label([r * .72, r * .72, H - BORDER], [5.6, -4], 'верхній|поясок');
      s.pad = [1.4, 6.4, 1.4, 1.4];
      s.alt = 'Бляшанку обгорнуто паперовим шаблоном із позначеними дірочками';
    },
    punch() {
      cradle(H + 16);
      const at = m.motif[Math.floor(m.motif.length * .4)];
      can(s, [0, 0, 0], cfg, { lying: true, paper: true, ice: true, dots: m.dots });
      const [x, y, z] = punch(at[0] * .3, at[1]);
      s.add('head', [x - 34, y - 11, z + 84], [x + 30, y + 11, z + 106], 0, { mat: 'steel', fly: true });
      s.add('grip', [x - 8, y + 11.1, z + 89], [x + 4, y + 150, z + 101], 1, { mat: 'block', fly: true });
      s.label([x, y, z + 42], [2.6, .6], 'цвях|прямо');
      s.label([H + 16, r + 6, 10], [1.2, 2.4], 'ложе|з рейок');
      s.label([H, 0, r], [2.6, 1], 'лід');
      s.pad = [1.2, 3.4, 2, 1.2];
      s.alt = 'Бляшанка з льодом лежить у дерев’яному ложі, цвяхом і молотком пробивають дірочки за шаблоном';
    },
    dry() {
      can(s, [0, 0, 0], cfg, { dots: m.dots });
      s.label([r * .72, r * .72, H * .3], [5, 2], 'дірочки|чисті');
      s.label([0, 0, H], [4.6, -2.4], 'всередині|гострі краї!');
      s.pad = [2.4, 6, 1.4, 1.4];
      s.alt = 'Шаблон знято, лід розтанув, на бляшанці видно візерунок із дірочок';
    },
    paint() {
      can(s, [0, 0, 0], cfg, { mat: OUT, inner: 'yellow', dots: m.dots });
      const p = [r * .72, r * .72, H * .66];
      s.add('brush', [p[0], p[1] + r, p[2]], [p[0] + 74, p[1] + r + 6, p[2] + 80], 0, { framed: true, draw: brush(p, [.8, -.2, .5], '#3a3846') });
      s.label([-r * .3, r * .3, H], [-3.4, -2.6], 'всередині|світла фарба');
      s.pad = [2.8, 1.4, 1.4, 3];
      s.alt = 'Бляшанку фарбують пензлем: зовні темна, всередині жовта';
    },
    handle() {
      can(s, [0, 0, 0], cfg, { mat: OUT, inner: 'yellow', dots: m.dots });
      handle(s, [0, 0, 0], cfg, 34);
      for (const way of [-1, 1]) s.arrows.push({ path: [[way * (r + 14) * .707, -way * (r + 14) * .707, H + 22], [way * (r + 14) * .707, -way * (r + 14) * .707, H - 6]] });
      s.pad = [1.2, 1.6, 1.2, 1.6];
      s.alt = 'Дротяну ручку заводять у два отвори під верхнім краєм бляшанки';
    },
  };
  (draw[name] || draw.ready)();
  return s;
}

/** Світлодіодна свічка-таблетка, середина дна в точці p. */
const candle = ([x, y, z]) => ({ at, polygon, print }) => {
  const ring = (h, q) => Array.from({ length: 32 }, (_, i) => at([x + q * Math.cos(i * Math.PI / 16), y + q * Math.sin(i * Math.PI / 16), z + h])), flame = at([x, y, z + 14]), k = Math.hypot(...[0, 1].map((i) => at([x, y, z + 10])[i] - at([x, y, z])[i])) / 10;
  return `<path d="${polygon(hull([...ring(0, 18), ...ring(14, 18)]))}" fill="${print ? '#eee' : '#e9edf5'}" stroke="${print ? '#000' : '#8791a3'}" stroke-width="1.2"/><path d="${polygon(ring(14, 18))}" fill="#fff" stroke="${print ? '#000' : '#8791a3'}" stroke-width="1"/>`
    + `<path d="M${flame[0]} ${flame[1]}q${-7 * k} ${-6 * k} 0 ${-16 * k}q${7 * k} ${10 * k} 0 ${16 * k}Z" fill="${print ? '#fff' : '#ffcf4d'}" stroke="${print ? '#000' : '#94690c'}" stroke-width="1"/>`;
};

const steps = (design) => (cfg) => {
  const m = marks(design, cfg);
  return [
    { id: 'clean', stage: 'Підготовка', title: 'Підготуй бляшанку', text: ['Візьми порожню бляшанку без кришки. Вимий її з милом, зніми етикетку, а залишки клею зітри содою.', 'Учитель перевірить верхній край. Задирки загинає плоскогубцями й зачищає напилком дорослий.'], warn: 'Край бляшанки може порізати. Працюй у цупких рукавицях і не проводь по ньому пальцем.', checks: ['Етикетки й клею немає', 'Бляшанка чиста й суха'], teacher: { text: 'Край безпечний, задирок немає', first: true } },
    { id: 'ice', stage: 'Підготовка', title: 'Налий води й заморозь', text: ['Налий води, не доливаючи 1 см до краю, і постав у морозильник на ніч. Лід підпиратиме стінку зсередини, і вона не зімнеться від ударів.', 'Дно від льоду може трохи випнутися. Готову бляшанку можна вирівняти: постав на дошку й обережно пристукай ізсередини брусочком.'], checks: ['Вода замерзла до дна'], pause: 'Лід робіть напередодні. Діставайте бляшанку з морозильника перед самим пробиванням.' },
    { id: 'wrap', stage: 'Візерунок', title: 'Закріпи шаблон', text: [`Виріж шаблон із картки: ${m.round} × ${cfg.H} мм. Оберни ним бляшанку й приклей скотчем зверху, знизу та по стику. Папір має лежати щільно.`, 'Намокає від інею? Витри бляшанку рушником і обклей шаблон скотчем повністю.'], checks: ['Шаблон не ковзає', 'Візерунок не перекошений'] },
    { id: 'punch', stage: 'Візерунок', title: 'Пробий дірочки', text: ['Поклади бляшанку в ложе з двох рейок, на складений рушник, щоб вона не котилася. Постав цвях на крапку, прямо до поверхні, і вдар молотком 2–3 рази.', `Усього тут ${m.total} дірочок. Спершу контур малюнка, потім верхній і нижній пояски. Одним цвяхом усі дірочки вийдуть однакові; де хочеш більше світла, візьми товщий.`, 'Під верхнім краєм, одну навпроти одної, зроби дві більші дірочки для ручки.'],
      warn: 'Надягни окуляри й рукавиці. Цвях тримай плоскогубцями, а не пальцями. Лід почав танути й бляшанка мнеться? Поверни її в морозильник.', checks: ['Пробито всі крапки', 'Стінка не ввігнута'], teacher: { text: 'Окуляри, рукавиці й кріплення перевірено', first: true } },
    { id: 'dry', stage: 'Візерунок', title: 'Витопи лід і висуши', text: ['Постав бляшанку в раковину, хай лід розтане. Зніми папір і витри зовні. Усередині висуши феном або залиш догори дном на рушнику.', 'Зсередини навколо кожної дірочки лишився гострий задирок. Його не чіпай.'], warn: 'Ніколи не засовуй руку всередину: край кожної дірочки гострий, як терка.', checks: ['Бляшанка суха', 'Усі дірочки наскрізні'] },
    { id: 'paint', stage: 'Оздоблення', title: 'Пофарбуй', text: ['Протри бляшанку спиртовою серветкою. Зовні нанеси два тонкі шари акрилової фарби для металу. Темна робить дірочки яскравішими.', 'Усередину світлу фарбу наносять довгим пензлем, не торкаючись стінок рукою. Дірочки, що запливли, проколи тим самим цвяхом.'], warn: 'Відчини вікно. Фарбу з балончика наносить лише дорослий і лише надворі.', checks: ['Металу не видно', 'Дірочки не залито'], pause: 'Хай фарба висохне. Час дивись на банці.' },
    { id: 'handle', stage: 'Оздоблення', title: 'Зроби ручку', text: [`Відкуси ${Math.ceil((cfg.D * 2.9 + 60) / 10)} см дроту завтовшки 1,5–2 мм. Зігни дугою навколо банки або пляшки.`, 'Просунь кінці ззовні у дві дірочки під краєм і круглогубцями загни їх у петельки. Не хочеш ручки? Пропусти цей крок і став ліхтарик на стіл.'], checks: ['Кінці дроту загнуто й не колються', 'Ліхтарик висить рівно'] },
    { id: 'final', stage: 'Оздоблення', title: 'Оціни свою роботу', rating: true, checks: [], text: ['Постав усередину світлодіодну свічку, вимкни світло й подивися на стіну. Справжній вогонь не став: фарба нагріється, а метал обпече. Тоді постав собі бали. Оцінку ставить учитель.'] },
  ];
};

function drawing(design, cfg, width) {
  const m = marks(design, cfg), left = 40, k = Math.min((width - left - 14) / m.round, 2.2), top = 26, floor = top + cfg.H * k, mid = left + m.round * k / 2;
  return plan(width, floor + 34, `Розгортка бляшанки ${m.round} на ${cfg.H} мм із візерунком «${design.title}», ${m.total} дірочок`, name(left, 14, `Розгортка, ${m.total} дірочок`) + box(left, top, m.round * k, cfg.H * k)
    + m.dots.map(([u, v]) => `<circle cx="${(mid + u * k).toFixed(1)}" cy="${(floor - v * k).toFixed(1)}" r="${Math.max(1.5 * k, 1.4).toFixed(1)}" fill="var(--ink)"/>`).join('') + along(top, floor, left - 16, left - 3, cfg.H) + across(left, left + m.round * k, floor + 24, floor + 3, m.round));
}

/** Шаблон 1:1, повернутий боком. Розгортка великої бляшанки довша за аркуш, тому друкуємо дві половини. */
function pattern(design, cfg) {
  const m = marks(design, cfg), { H } = cfg, whole = Math.PI * cfg.D, parts = cfg.D > LONG ? 2 : 1, long = whole / parts;
  const mark = ([v, u]) => `<circle cx="${v.toFixed(2)}" cy="${u.toFixed(2)}" r="1" fill="none" stroke="#000" stroke-width=".3"/><circle cx="${v.toFixed(2)}" cy="${u.toFixed(2)}" r=".3"/>`;
  const strip = (n) => sheet(H + 2, (long + 12).toFixed(1), `<path d="M1 1H${H + 1}V${long + 1}H1Z" fill="none" stroke="#000" stroke-width=".4"/><path d="M1 ${long + 1}v10H${H + 1}v-10" fill="none" stroke="#000" stroke-width=".3" stroke-dasharray="2 1.5"/><text x="${H / 2 + 1}" y="${long + 7.6}" font-size="4.4" text-anchor="middle">сюди клеїти край</text>`
    + m.dots.map(([u, v]) => [v + 1, ((u + long / 2 + whole) % whole) - n * long]).filter(([, u]) => u >= 0 && u < long).map(([v, u]) => mark([v, u + 1])).join(''));
  return [...Array.from({ length: parts }, (_, n) => strip(n)), ruler()];
}

const build = (d) => ({
  id: d.id, title: d.title, about: d.about, steps: steps(d), facts: (cfg) => { const n = marks(d, cfg).total; return `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'дірочка' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'дірочки' : 'дірочок'}`; },
  scene: (name, cfg) => scene(d, name, cfg), drawing: (cfg, width) => drawing(d, cfg, width), pattern: (cfg) => pattern(d, cfg),
  parts: (cfg) => [{ name: 'Бляшанка', count: 1, size: `⌀ ${cfg.D} × ${cfg.H}` }, { name: 'Шаблон', count: 1, size: `${marks(d, cfg).round} × ${cfg.H}` }, { name: 'Дріт на ручку', count: 1, size: `${Math.ceil((cfg.D * 2.9 + 60) / 10) * 10} × ⌀ 2` }],
  kit: (cfg) => [
    ['Інструменти', ['захисні окуляри, цупкі рукавиці', 'молоток', 'цвях 3 мм, запасний', 'плоскогубці, круглогубці, кусачки', 'ложе: дощечка й дві рейки', 'рушник, ножиці, скотч', 'пензлі: плоский і довгий']],
    ['Матеріали', [`бляшанка ⌀ ${cfg.D} × ${cfg.H} мм`, 'надрукований шаблон', 'вода й місце в морозильнику', 'акрилова фарба для металу, два кольори', 'дріт 1,5–2 мм', 'світлодіодна свічка-таблетка']],
  ],
  advice: (cfg, sets) => ({
    summary: `Бляшанок ⌀ ${cfg.D} мм, світлодіодних свічок і цвяхів 3 мм треба по ${sets}, дроту на ручки ${String(Math.ceil((cfg.D * 2.9 + 60) * sets / 100) / 10).replace('.', ',')} м.`,
    prepare: ['Відкривайте бляшанки ножем, що знімає кришку збоку: тоді край гладенький. Кожен край перевірте самі.', 'Поміряйте бляшанку й упишіть діаметр і висоту вище: від них залежить довжина шаблона. Після друку приміряйте його.', 'Воду залийте за добу до уроку. За урок лід підтане, тож тримайте кілька запасних бляшанок у холоді й підкладіть рушники.',
      'Ложе зробіть одне на двох: дощечка й дві прикручені рейки, між якими лежить бляшанка. Один пробиває, другий притримує ложе.', 'Морозильника немає? Набийте бляшанку вологим піском і забийте дерев’яною пробкою. Стінка мнеться трохи більше.', 'Шум великий: розкладіть під ложе гумові килимки й дайте навушники.'],
  }),
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'likhtaryk', tech: ['metal'], title: 'Ліхтарик із бляшанки', grade: '6–8 клас', material: 'бляшанка, шість візерунків',
  about: 'Звичайна бляшанка стає ліхтариком: візерунок пробивають цвяхом за паперовим шаблоном, а світло виходить крізь дірочки. Стінку підпирає лід.',
  defaults: { design: '', D: 73, H: 110 },
  summary: ({ design, D, H }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'візерунок учні вибирають самі'}, бляшанка ⌀ ${D} × ${H} мм`,
  sizesNote: 'Поміряйте свою бляшанку: шаблон має обійти її рівно раз.', sizes: [['D', 'Діаметр бляшанки'], ['H', 'Висота бляшанки']], choices: [],
  looks: [['parts', 'Що треба'], ['ready', 'Готовий']], intro: ['parts', 'ready'],
  cover: (cfg) => {
    const d = cfg.D * .92, s = together([[ready[1].scene('ready', cfg), -d, d], [ready[0].scene('ready', cfg), 0, 0], [ready[2].scene('ready', cfg), d, -d]]);
    s.alt = 'Три ліхтарики з бляшанок світяться: із зіркою, серцем і сніжинкою';
    return s;
  },
  validate({ D, H }) {
    if (!(D >= 60 && D <= 110)) return 'Бляшанка має бути від 60 до 110 мм у діаметрі.';
    if (!(H >= 80 && H <= 180)) return 'Бляшанка має бути від 80 до 180 мм заввишки.';
    return '';
  },
  criteria: [
    ['Візерунок', 'дірочки на своїх місцях, малюнок упізнати легко', 'кілька дірочок зсунуто', 'малюнка не видно'],
    ['Форма', 'стінка рівна', 'є одна вм’ятина', 'бляшанка зім’ята'],
    ['Фарба', 'рівний шар, дірочки чисті', 'є патьоки', 'металу багато або дірочки залито'],
    ['Безпека', 'працював в окулярах і рукавицях, край не ріже', 'нагадували один раз', 'правил не дотримано'],
  ],
});
