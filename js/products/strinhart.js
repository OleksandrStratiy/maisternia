// Виріб «Панно стрінг-арт»: дощечка, цвяшки по контуру й нитка, натягнута між ними. П’ять малюнків.
//
// Малюнок — це ділянки regions: { color, ring, holes, gap }
//   ring  — замкнений контур, точки [u, v] у міліметрах, u вправо, v угору; holes — контури, де нитки немає
//   gap   — відстань між цвяшками, якщо вона не GAP: у дрібних ділянках їх ставимо густіше
// Малюнок сам стає посередині дощечки й масштабується під неї. Цвяшки розставляє nailed(), нитку веде wound():
// це одна безперервна нитка від цвяшка до цвяшка, і жоден її відрізок не виходить за контур.
//   W, H, T — ширина, висота й товщина дощечки

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { brush } from '../draw.js';
import { across, along, box, line, name, plan } from './plan.js';
import { curve, disc } from './shapes.js';
import { bounds, ruler, sheet, shift, trace, twin } from './shablon.js';

const GAP = 10, UP = 12, NAIL = 25;                 // між цвяшками; скільки цвяшка лишається зовні; його довжина
const EDGE = 15, PAGE = [180, 228];                 // поле до краю дощечки; найбільший малюнок на аркуші А4
const COLOR = {
  red: ['#e2473e', 'червона'], mint: ['#45cdb8', 'бірюзова'], yellow: ['#f7c832', 'жовта'], brown: ['#a9683c', 'коричнева'], green: ['#59b65c', 'зелена'],
  white: ['#f8f6ef', 'біла'], blue: ['#3d9bd0', 'синя'], sky: ['#b5e2f3', 'блакитна'], black: ['#23222b', 'чорна'], orange: ['#f08a35', 'помаранчева'],
};
const oval = (x, y, a, b = a, n = 28) => disc(0, 0, 1, n).map(([u, v]) => [x + u * a, y + v * b]);
const heart = (x, y, r) => shift(twin(curve([[0, .5], [.32, .9], [.74, .88], [.98, .45], [.76, -.16], [0, -.95]], 6).map(([u, v]) => [u * r, v * r])), x, y);
const flip = (ring, axis = 0) => ring.map(([u, v]) => [2 * axis - u, v]);

const bird = [[80, 147], ...curve([[69, 155], [55, 167], [38, 163], [29, 147], [27, 130], [15, 108], [8, 82], [11, 54], [20, 34]], 4), [6, 0], [28, -3], ...curve([[35, 32], [54, 48], [70, 72], [74, 98], [66, 118], [61, 130], [68, 141]], 4)];
const petals = Array.from({ length: 14 }, (_, i) => (i + .5) * 360 / 14 + 90).flatMap((deg) => [[80, 0], [66, 9], [53, 360 / 28]].map(([r, turn]) => { const t = (deg + turn) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; }));
const leaf = [...curve([[5, -128], [14, -106], [36, -92], [66, -90]], 5), ...curve([[66, -90], [56, -114], [34, -130], [5, -128]], 5).slice(1, -1)];
const owl = twin([...curve([[0, 222], [30, 226], [62, 246]], 3), ...curve([[62, 246], [68, 212], [78, 166], [80, 116], [69, 60], [44, 24], [20, 14], [0, 12]], 4).slice(1)]);
const beak = [[0, 166], [8, 155], [0, 139], [-8, 155]];
const tree = [[60, 20], ...curve([[74, 32], [79, 60], [77, 92]], 3), ...curve([[77, 92], [58, 100], [36, 96], [20, 112], [14, 136], [27, 152], [24, 178], [44, 192], [56, 214], [82, 228], [108, 220], [124, 200], [144, 190], [147, 166], [157, 146], [150, 120], [134, 102], [112, 102], [93, 92]], 4).slice(1), ...curve([[93, 92], [91, 60], [96, 32]], 3).slice(1), [110, 20]];
const frame = [[0, 0], [170, 0], [170, 250], [0, 250]];

const designs = [
  { id: 'sertse', title: 'Серце', about: 'Один колір і одна замкнена лінія. Під серцем лишається місце для імені або дати.', regions: [{ color: 'red', ring: heart(0, 0, 86) }] },
  { id: 'ptashky', title: 'Дві пташки', about: 'Дві однакові пташки торкаються дзьобами. Нитку на хвостах веди вузьким зигзагом.',
    regions: [{ color: 'mint', ring: bird }, { color: 'mint', ring: flip(bird, 80) }, { color: 'red', ring: heart(80, 196, 17), gap: 8 }] },
  { id: 'soniashnyk', title: 'Соняшник', about: 'Три кольори: пелюстки, серединка й стебло з листям. Кольори сходяться на спільних цвяшках.',
    regions: [{ color: 'yellow', ring: petals, holes: [oval(0, 0, 32)] }, { color: 'brown', ring: oval(0, 0, 32) }, { color: 'green', ring: [[-5, -61], [5, -61], [5, -165], [-5, -165]] }, { color: 'green', ring: leaf }, { color: 'green', ring: flip(leaf) }] },
  { id: 'sova', title: 'Сова', about: 'П’ять кольорів і дрібні деталі: очі, дзьоб і лапки. Для тих, хто вже робив стрінг-арт.',
    regions: [{ color: 'blue', ring: owl, holes: [oval(0, 78, 44, 50), oval(30, 180, 27), oval(-30, 180, 27), beak] }, { color: 'sky', ring: oval(0, 78, 44, 50) }, ...[30, -30].flatMap((x) => [{ color: 'white', ring: oval(x, 180, 27), holes: [oval(x, 180, 12)], gap: 8 }, { color: 'black', ring: oval(x, 180, 12), gap: 7 }]), { color: 'orange', ring: beak, gap: 7 }, ...[25, -25].map((x) => ({ color: 'orange', ring: oval(x, 3, 15, 8), gap: 7 }))] },
  { id: 'derevo', title: 'Дерево', about: 'Навпаки: ниткою заповнюють тло, а дерево лишається чистою дошкою. Цвяшків найбільше, зате колір один.', regions: [{ color: 'yellow', ring: frame, holes: [tree] }] },
];

// --------------------------------------------------------- цвяшки й нитка ---

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Точки вздовж замкненого контуру через gap. У кожному гострому куті точка є завжди. */
function nailed(ring, gap) {
  const n = ring.length, sharp = ring.map((q, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n]; return ((q[0] - a[0]) * (b[0] - q[0]) + (q[1] - a[1]) * (b[1] - q[1])) / (dist(q, a) * dist(b, q) || 1) < .72 ? i : -1; }).filter((i) => i >= 0);
  const starts = sharp.length ? sharp : [0], out = [];
  starts.forEach((from, s) => {
    const to = starts[s + 1] ?? starts[0] + n, path = Array.from({ length: to - from + 1 }, (_, i) => ring[(from + i) % n]), len = path.slice(1).map((q, i) => dist(q, path[i])), total = len.reduce((a, b) => a + b, 0), count = Math.max(1, Math.round(total / gap));
    for (let i = 0; i < count; i++) {
      let left = total * i / count, k = 0;
      while (k < len.length - 1 && left > len[k]) left -= len[k++];
      const t = len[k] ? left / len[k] : 0;
      out.push(path[k].map((v, j) => v + (path[k + 1][j] - v) * t));
    }
  });
  return out;
}
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const crosses = (a, b, c, d) => side(a, b, c) * side(a, b, d) < -1e-6 && side(c, d, a) * side(c, d, b) < -1e-6;
const within = (rings, [x, y]) => rings.reduce((odd, ring) => ring.reduce((o, a, i) => { const b = ring[(i + 1) % ring.length]; return (a[1] > y) !== (b[1] > y) && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]) ? !o : o; }, odd), false);
const area = (ring) => Math.abs(ring.reduce((sum, a, i) => { const b = ring[(i + 1) % ring.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

/** Одна безперервна нитка всередині контурів rings: список точок. Щоразу та сама, бо випадковість має зерно. */
function wound(rings, seed) {
  let state = seed * 7919 + 17;
  const random = () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
  const all = rings.flat(), edges = rings.flatMap((ring) => ring.map((a, i) => [a, ring[(i + 1) % ring.length]])), next = all.map(() => []);
  all.forEach((a, i) => all.slice(i + 1).forEach((b, k) => {
    if (dist(a, b) < 1 || edges.some(([c, d]) => crosses(a, b, c, d) || (a === c && b === d) || (a === d && b === c))) return;
    if (![.03, .25, .5, .75, .97].every((t) => within(rings, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]))) return;
    next[i].push(i + 1 + k); next[i + 1 + k].push(i);
  }));
  // Кожен новий відрізок вибираємо з дюжини випадкових: той, що йде найменш закритими місцями
  const need = rings.reduce((sum, ring, i) => sum + (i ? -1 : 1) * area(ring), 0) / 1.6, seen = new Map();
  const cells = (a, b) => { const n = Math.max(1, Math.ceil(dist(a, b) / 4)); return Array.from({ length: n }, (_, i) => { const t = (i + .5) / n; return `${Math.floor((a[0] + (b[0] - a[0]) * t) / 6)} ${Math.floor((a[1] + (b[1] - a[1]) * t) / 6)}`; }); };
  const thick = (a, b) => { const list = cells(a, b); return list.reduce((sum, c) => sum + (seen.get(c) || 0) ** 1.5, 0) / list.length - Math.min(dist(a, b), 60) / 60; };
  let at = next.findIndex((list) => list.length), long = 0;
  if (at < 0) return [];
  const path = [all[at]];
  while (long < need && path.length < 900) {
    const from = at, pick = Array.from({ length: 12 }, () => next[from][Math.floor(random() * next[from].length)]).map((i) => [thick(all[from], all[i]), i]).sort((p, q) => p[0] - q[0])[0][1];
    for (const c of cells(all[at], all[pick])) seen.set(c, (seen.get(c) || 0) + 1);
    long += dist(all[at], all[pick]); at = pick; path.push(all[at]);
  }
  return path;
}

const ready = new Map();
/** Усе, що рахується з розмірів: контури, цвяшки, нитка кожної ділянки. Точки від середини дощечки. */
function made(design, { W, H }) {
  const key = `${design.id} ${W} ${H}`;
  if (ready.has(key)) return ready.get(key);
  const [u0, u1, v0, v1] = bounds(design.regions.flatMap((r) => r.ring)), scale = Math.min((W - 2 * EDGE) / (u1 - u0), (H - 2 * EDGE) / (v1 - v0), PAGE[0] / (u1 - u0), PAGE[1] / (v1 - v0));
  const fit = (ring) => ring.map(([u, v]) => [(u - (u0 + u1) / 2) * scale, (v - (v0 + v1) / 2) * scale]), nails = [];
  /** Цвяшок, спільний для двох ділянок, забиваємо один раз. */
  const shared = (p) => { const old = nails.find((q) => dist(p, q) < GAP * .45); if (old) return old; nails.push(p); return p; };
  const regions = design.regions.map(({ color, ring, holes = [], gap = GAP }, i) => {
    const step = Math.max(5, gap * Math.min(1, scale)), rings = [ring, ...holes].map((r) => nailed(fit(r), step).map(shared).filter((p, k, list) => p !== list[k - 1]));
    return { color, rings, thread: wound(rings, i + 1) };
  });
  const long = {};
  // Справжня нитка довша за намальовану: петлі навколо цвяшків, подвійний контур і другий шар
  for (const { color, rings, thread } of regions) long[color] = (long[color] || 0) + (thread.slice(1).reduce((sum, p, i) => sum + dist(p, thread[i]), 0) * 1.6 + rings.reduce((sum, ring) => sum + ring.reduce((s, p, i) => s + dist(p, ring[(i + 1) % ring.length]), 0), 0) * 3) / 1000;
  const out = { nails, regions, w: Math.round((u1 - u0) * scale), h: Math.round((v1 - v0) * scale), long: Object.entries(long).map(([color, m]) => [color, Math.ceil(m + 1)]) };
  if (ready.size > 40) ready.clear();
  ready.set(key, out);
  return out;
}
const many = (n, one, few, lots) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? few : lots}`;

// ------------------------------------------------------------------ сцени ---

const DARK = 'bench', RAW = 'wood';
/**
 * Дощечка з малюнком. stand — стоїть, інакше лежить. nails — скільки цвяшків забито, частка від 0 до 1;
 * outline — скільки контурів обведено; fill — яку частку заповнено; paper — зверху шаблон
 */
function panel(s, design, cfg, { stand = false, mat = DARK, nails = 1, outline = 1, fill = 1, paper = false } = {}) {
  const { W, H, T } = cfg, m = made(design, cfg), put = stand ? ([u, v], h) => [u + W / 2, T + h, v + H / 2] : ([u, v], h) => [u + W / 2, H / 2 - v, T + h];
  const face = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]].map((p) => { const q = put(p, 0); return stand ? [q[0], q[2]] : [q[0], q[1]]; });
  s.slab('board', face(W / 2, H / 2), 0, T, stand ? 1 : 2, { mat, grain: Math.PI / 2, bevel: 1.4 });
  if (paper) s.slab('paper', face(m.w / 2 + 6, m.h / 2 + 6), T, T + .5, 2, { mat: 'white', over: [
    ...m.regions.flatMap((r) => r.rings.map((ring) => ({ path: [...ring, ring[0]].map((p) => put(p, .5)), stroke: '#8a97ad', width: .5 }))),
    ...m.nails.map((p) => ({ path: disc(...p, 1.3, 8).map((q) => put(q, .5)), fill: '#d3281f' })),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ path: [[-13, -5], [13, -5], [13, 5], [-13, 5]].map(([u, v]) => put([i * (m.w / 2 + 3) + u * .8 + v * .5 * i * j, j * (m.h / 2 + 3) + v * .8 - u * .5 * i * j], .5)), fill: 'rgb(244 190 80 / .8)' })),
  ] });
  const count = Math.round(m.nails.length * nails), low = put([-m.w / 2, -m.h / 2], paper ? .6 : .1), high = put([m.w / 2, m.h / 2], UP), pick = (f) => low.map((v, i) => f(v, high[i]));
  if (count) s.add('nails', pick(Math.min), pick(Math.max), 0, { framed: true, draw: ({ at, k, print }) => {
    const d = (path, h, closed) => `M${path.map((p) => at(put(p, h)).map((v) => v.toFixed(1)).join(' ')).join('L')}${closed ? 'Z' : ''}`, out = [];
    const strokes = (path, color, width, more = '') => `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"${more}/>`;
    const wide = Math.max(1.15 * k, .9), body = m.nails.slice(0, count).map((p) => d([p], 0) + d([p], UP).replace('M', 'L')).join('');
    const paths = m.regions.map((r, i) => {
      const full = i < outline * m.regions.length, part = r.thread.slice(0, Math.round(r.thread.length * Math.min(1, Math.max(0, fill * m.regions.length - (fill < 1 ? i : 0)))));
      return [r.color, full ? (h) => r.rings.map((ring) => d(ring, h, true)).join('') + (part.length > 1 ? d(part, h) : '') : () => ''];
    });
    // Тінь ниток на дошці, стрижні, самі нитки, головки
    if (!print) out.push(strokes(paths.map(([, path]) => path(0)).join('') || 'M0 0', '#1a0d06', wide * 1.1, ' stroke-opacity=".32"'));
    out.push(strokes(body, print ? '#000' : '#39434f', 1.5 * k + .8), strokes(body, print ? '#ccc' : '#c9d2de', Math.max(1.5 * k - .4, .6)));
    for (const [color, path] of paths) { const all = path(UP * .7); if (all) out.push(strokes(all, print ? '#000' : 'rgb(20 12 8 / .55)', wide + (print ? .5 : .6)), strokes(all, print && color !== 'black' ? '#fff' : COLOR[color][0], wide)); }
    const r = Math.max(1.5 * k, 1.1);
    out.push(`<path d="${m.nails.slice(0, count).map((p) => { const [x, y] = at(put(p, UP)); return `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0Z`; }).join('')}" fill="${print ? '#fff' : '#eef2f7'}" stroke="${print ? '#000' : '#39434f'}" stroke-width=".7"/>`);
    return out.join('');
  } });
  return { m, put };
}
/** Котушка нитки на столі, середина дна в точці p. */
const spool = ([x, y, z], color, r = 13, high = 34) => ({ at, polygon, print, k }) => {
  const ring = (h, q) => Array.from({ length: 28 }, (_, i) => at([x + q * Math.cos(i * Math.PI / 14), y + q * Math.sin(i * Math.PI / 14), z + h])), edge = print ? '#000' : '#5c4a30', wood = print ? '#fff' : '#e9cf9f', hue = print ? '#ddd' : COLOR[color][0];
  const half = (h, q) => Array.from({ length: 15 }, (_, i) => at([x + q * Math.cos(-Math.PI / 4 + i * Math.PI / 14), y + q * Math.sin(-Math.PI / 4 + i * Math.PI / 14), z + h])), fill = (pts, c) => `<path d="${polygon(pts)}" fill="${c}" stroke="${edge}" stroke-width="1"/>`;
  return fill([...half(0, r), ...half(4, r).reverse()], wood) + fill(ring(4, r), wood) + fill([...half(4, r * .82), ...half(high - 4, r * .82).reverse()], hue)
    + Array.from({ length: 6 }, (_, i) => `<path d="M${half(8 + i * (high - 14) / 5.4, r * .82).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="${Math.max(.5 * k, .6).toFixed(1)}"/>`).join('')
    + fill([...half(high - 4, r), ...half(high, r).reverse()], wood) + fill(ring(high, r), wood) + fill(ring(high, r * .3), print ? '#999' : '#7a5a2c');
};

function scene(design, title, cfg) {
  const { W, H, T } = cfg, s = createScene(), colors = [...new Set(design.regions.map((r) => r.color))];
  const spools = (x, y) => colors.forEach((color, i) => s.add(`spool${i}`, [x, y + i * 34, 0], [x + 26, y + 26 + i * 34, 34], 0, { framed: true, draw: spool([x + 13, y + 13 + i * 34, 0], color) }));
  const draw = {
    parts() {
      const { m } = panel(s, design, cfg, { mat: RAW, nails: 0 });
      s.slab('sheet', [[0, 0], [m.w + 12, 0], [m.w + 12, m.h + 12], [0, m.h + 12]].map(([u, v]) => [W + 26 + u, v]), 0, .5, 2, { mat: 'white', over: [...m.regions.flatMap((r) => r.rings.map((ring) => ({ path: [...ring, ring[0]].map(([u, v]) => [W + 32 + m.w / 2 + u, 6 + m.h / 2 - v, .5]), stroke: '#8a97ad', width: .5 }))), ...m.nails.map(([u, v]) => ({ path: disc(W + 32 + m.w / 2 + u, 6 + m.h / 2 - v, 1.3, 8).map((q) => [...q, .5]), fill: '#d3281f' }))] });
      spools(-46, H - 26 - (colors.length - 1) * 34);
      s.label([W * .5, 0, T], [1, -2.6], 'дощечка');
      s.label([W + 32 + m.w / 2, 0, .5], [1.6, -3], 'шаблон');
      s.label([-33, H - 26 - (colors.length - 1) * 34, 34], [-1, -2.8], 'нитки');
      s.pad = [2.6, 1.4, 1.4, 1.4];
      s.alt = `Дощечка, шаблон «${design.title}» з точками для цвяшків і котушки ниток`;
    },
    ready() {
      panel(s, design, cfg, { stand: true });
      s.alt = `Готове панно стрінг-арт «${design.title}»: нитки натягнуто між цвяшками на темній дощечці`;
    },
    sand() {
      panel(s, design, cfg, { mat: RAW, nails: 0 });
      s.add('block', [W * .3, H * .3, T + 2.5], [W * .3 + 46, H * .3 + 76, T + 34], 1, { mat: 'block' });
      s.add('grit', [W * .3, H * .3, T + .1], [W * .3 + 46, H * .3 + 76, T + 2.4], 1, { mat: 'sand' });
      const x = W * .3 + 23;
      s.arrows.push({ path: [[x, H * .3 + 84, T + 1], [x, H * .3 + 128, T + 1]], both: true });
      s.label([W * .3 + 46, H * .3 + 20, T + 18], [4, -2.4], 'папір 120,|далі 180');
      s.pad = [2, 3.6, 1.4, 1.4];
      s.alt = 'Дощечку шліфують бруском із папером уздовж волокон';
    },
    stain() {
      s.slab('raw', [[0, 0], [W, 0], [W, H], [0, H]], 0, T, 2, { mat: RAW, grain: Math.PI / 2, bevel: 1.4 });
      s.slab('coat', [[0, 0], [W, 0], [W, H * .56], [W * .8, H * .62], [W * .55, H * .57], [W * .3, H * .63], [0, H * .58]], T, T + .3, 2, { mat: DARK, grain: Math.PI / 2 });
      const p = [W * .55, H * .58, T + .4];
      s.add('brush', p, [p[0] + 70, p[1] + 20, p[2] + 80], 0, { framed: true, draw: brush(p, [.6, .5, .62], '#5f3422') });
      s.label([W * .16, H * .2, T], [-2.6, -2.2], 'морилка|вздовж волокон');
      s.pad = [2.6, 1.6, 1.4, 3.4];
      s.alt = 'Дощечку вкривають темною морилкою, рухаючи пензлем уздовж волокон';
    },
    tape() {
      const { m } = panel(s, design, cfg, { nails: 0, paper: true });
      s.label([W / 2 + m.w / 2, H / 2 - m.h / 2, T + .5], [2, -2.6], 'скотч');
      s.pad = [2.4, 2, 1.2, 1.2];
      s.alt = 'Паперовий шаблон приклеєно до дощечки скотчем за кутики';
    },
    nail() {
      const part = .62, { m, put } = panel(s, design, cfg, { nails: part, paper: true, outline: 0, fill: 0 }), [x, y, z] = put(m.nails[Math.round(m.nails.length * part) - 1], UP);
      s.add('head', [x - 30, y - 9, z + 30], [x + 26, y + 9, z + 48], 0, { mat: 'steel', fly: true });
      s.add('grip', [x - 6, y + 9.1, z + 34], [x + 4, y + 130, z + 44], 1, { mat: 'block', fly: true });
      s.arrows.push({ path: [[x, y, z + 26], [x, y, z + 6]] });
      s.label([x + 4, y + 90, z + 40], [2.6, 2], 'бий легко');
      s.pad = [1.4, 2.4, 1.4, 1.4];
      s.alt = 'Цвяшки забивають у точки шаблона маленьким молотком';
    },
    peel() {
      const { m, put } = panel(s, design, cfg, { outline: 0, fill: 0 }), top = m.nails.reduce((a, b) => (b[0] - b[1] * .2 > a[0] - a[1] * .2 ? b : a));
      s.label(put(top, UP), [2.8, -2.4], `усі на висоті|${UP} мм`);
      s.pad = [2.2, 3.8, 1.2, 1.2];
      s.alt = 'Шаблон знято, на дощечці лишилися рівні цвяшки';
    },
    outline() {
      panel(s, design, cfg, { fill: 0 });
      spools(W + 26, 10);
      s.pad = [1.4, 1.4, 1.4, 1.4];
      s.alt = 'Нитку проведено по контуру від цвяшка до цвяшка';
    },
    fill() {
      panel(s, design, cfg, { fill: .5 });
      spools(W + 26, 10);
      s.pad = [1.4, 1.4, 1.4, 1.4];
      s.alt = 'Середину заповнюють ниткою, натягуючи її від краю до краю';
    },
    hang() {
      s.slab('board', [[0, 0], [W, 0], [W, H], [0, H]], 0, T, 2, { mat: RAW, grain: Math.PI / 2, bevel: 1.4 });
      const x = W / 2, y = 24;
      s.slab('loop', [[x - 24, y - 6], [x + 24, y - 6], [x + 24, y + 6], [x - 24, y + 6]], T, T + 1.6, 2, { mat: 'steel', cuts: [[[x - 9, y - 2.5], [x + 9, y - 2.5], [x + 9, y + 2.5], [x - 9, y + 2.5]]], over: [-17, 17].map((d) => ({ path: disc(x + d, y, 2.6, 12).map((q) => [...q, T + 1.6]), fill: '#56647b' })) });
      s.label([x + 24, y, T + 1.6], [2.8, -2.8], 'петля точно|посередині');
      s.pad = [2.6, 3.6, 1.2, 1.2];
      s.alt = 'Зі зворотного боку дощечки прикручено металеву петлю для підвішування';
    },
  };
  (draw[title] || draw.ready)();
  return s;
}

// ------------------------------------------------------------------ кроки ---

const steps = (design) => (cfg) => {
  const m = made(design, cfg), one = m.long.length === 1;
  return [
    { id: 'sand', stage: 'Дощечка', title: 'Відшліфуй дощечку', text: [`Відпиляй дощечку ${cfg.W} × ${cfg.H} мм, якщо вона ще не готова.`, 'Пройди лицьовий бік і торці папером на бруску: зерно 120, потім 180. Рухайся вздовж волокон, гострі ребра трохи притупи. Пил витри сухою серветкою.'], checks: ['Поверхня гладенька', 'Скалок на краях немає'] },
    { id: 'stain', stage: 'Дощечка', title: 'Затонуй', text: ['Пензлем нанеси морилку на водній основі вздовж волокон, спершу торці, потім лице. Зайве за хвилину зніми серветкою.', 'На темному тлі нитку видно найкраще. Замість морилки підійде акрилова фарба.'], warn: 'Надягни рукавички й фартух: морилка не відпирається. Відчини вікно.', checks: ['Колір рівний, без патьоків', 'Торці теж зафарбовано'], pause: 'Дощечка має повністю висохнути, інакше папір прилипне. Час дивись на банці.' },
    { id: 'tape', stage: 'Цвяшки', title: 'Закріпи шаблон', text: ['Шаблон у натуральну величину надруковано на останній сторінці картки. Перевір лінійкою позначку 100 мм.', `Поклади його посередині дощечки й приклей скотчем за кутики. Малюнок займає ${m.w} × ${m.h} мм.`, 'Немає принтера? Перемалюй контур на папір по клітинках із вкладки «Креслення» й постав точки через 1 см.'], checks: ['Поля з обох боків однакові', 'Папір не ковзає'] },
    { id: 'nail', stage: 'Цвяшки', title: 'Забий цвяшки', text: [`Постав цвяшок ${NAIL} мм на точку й тримай вузькими плоскогубцями. Бий легко маленьким молотком, доки зовні лишиться ${UP} мм.`, 'Щоб усі були однакові, підкладай поруч брусочок такої висоти. Спершу кути й кінчики, потім решта по черзі.', `Усього ${many(m.nails.length, 'цвяшок', 'цвяшки', 'цвяшків')}.`],
      warn: 'Надягни захисні окуляри. Цвяшок тримай плоскогубцями, а не пальцями. Підклади під дощечку гумовий килимок.', checks: ['Забито всі точки', 'Цвяшки стоять прямо й не хитаються'], teacher: { text: 'Цвяшки перевірено, жоден не хитається' } },
    { id: 'peel', stage: 'Цвяшки', title: 'Зніми шаблон', text: ['Надірви папір із краю й потроху стягни через головки. Дрібні клаптики біля цвяшків витягни пінцетом.', 'Цвяшок нахилився? Вирівняй його плоскогубцями. Хитається? Витягни, капни в отвір клею ПВА й забий знову.'], checks: ['Паперу не лишилося', 'Висота цвяшків однакова'] },
    { id: 'outline', stage: 'Нитка', title: 'Обведи контур', text: ['Прив’яжи нитку подвійним вузлом до цвяшка на краю, кінчик лиши 5 см. Веди її від цвяшка до цвяшка й кожен обходь петлею.', 'Нитка має бути натягнута, як струна, але цвяшок не повинен гнутися. Пройди контур двічі.', ...(one ? [] : ['Кожен колір обводь і закінчуй окремо, починай із найбільшої ділянки. Спільні цвяшки обходь обома кольорами.'])], checks: ['Нитка натягнута', 'Пройдено кожен цвяшок'] },
    { id: 'fill', stage: 'Нитка', title: 'Заповни середину', text: [design.id === 'derevo' ? 'Не відрізай нитку. Веди її від рамки до дерева й назад, щоразу під іншим кутом. Саме дерево нитка не перетинає.' : 'Не відрізай нитку. Веди її навскоси до цвяшка на іншому боці, обходь петлею й вертайся під іншим кутом. За контур нитка не виходить.', 'Дивись, де дошка ще просвічує, і веди туди. Нитки опускай потроху нижче, щоб шари не злітали з головок.', `Нитки піде приблизно: ${m.long.map(([color, n]) => `${COLOR[color][1]} ${n} м`).join(', ')}.`], checks: ['Заповнено рівномірно', 'Нитка ніде не провисає'] },
    { id: 'hang', stage: 'Завершення', title: 'Закріпи нитку й петлю', text: ['Останній виток зав’яжи подвійним вузлом. На вузли капни ПВА, а коли висохне, обріж кінчики й сховай їх під нитку.', 'Поклади панно лицем на складений рушник, щоб не пом’яти цвяшки. Ззаду вгорі, точно посередині, прикрути петлю двома короткими шурупами.'], checks: ['Кінчиків не видно', 'Панно висить рівно'] },
    { id: 'final', stage: 'Завершення', title: 'Оціни свою роботу', rating: true, checks: [], text: ['Відійди на два кроки й подивися: чи впізнати малюнок? Проведи пальцем по нитках, вони мають пружинити. Тоді постав собі бали. Оцінку ставить учитель.'] },
  ];
};

// -------------------------------------------------------- креслення й шаблон ---

const CELL = 20;
function drawing(design, cfg, width) {
  const { W, H } = cfg, m = made(design, cfg), left = 40, k = Math.min((width - left - 14) / W, 380 / H), top = 26, floor = top + H * k, at = ([u, v]) => [left + (u + W / 2) * k, floor - (v + H / 2) * k], grid = [];
  for (let u = CELL; u < W; u += CELL) grid.push(line(left + u * k, top, left + u * k, floor, 'dim'));
  for (let v = CELL; v < H; v += CELL) grid.push(line(left, floor - v * k, left + W * k, floor - v * k, 'dim'));
  return plan(width, floor + 34, `Креслення: дощечка ${W} на ${H} мм, малюнок «${design.title}», ${m.nails.length} цвяшків, клітинка ${CELL} мм`, name(left, 14, `Клітинка ${CELL} мм`) + `<g opacity=".5">${grid.join('')}</g>` + box(left, top, W * k, H * k)
    + m.regions.flatMap((r) => r.rings.map((ring) => `<path d="M${ring.map((p) => at(p).map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="none" stroke="var(--mute)" stroke-width="1.2"/>`)).join('')
    + m.nails.map((p) => { const [x, y] = at(p); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="var(--ink)"/>`; }).join('') + along(top, floor, left - 16, left - 3, H) + across(left, left + W * k, floor + 24, floor + 3, W));
}

function pattern(design, cfg) {
  const m = made(design, cfg), at = ([u, v]) => [u + m.w / 2 + 3, m.h / 2 - v + 3];
  return [sheet(m.w + 6, m.h + 6, m.regions.flatMap((r) => r.rings.map((ring) => trace(ring.map(at), { width: .25, dash: '1.6 1' }))).join('')
    + m.nails.map((p) => { const [x, y] = at(p).map((v) => v.toFixed(2)); return `<circle cx="${x}" cy="${y}" r="1.1" fill="#fff" stroke="#000" stroke-width=".3"/><circle cx="${x}" cy="${y}" r=".35"/>`; }).join('')), ruler()];
}

const build = (d) => ({
  id: d.id, title: d.title, about: d.about, steps: steps(d), scene: (title, cfg) => scene(d, title, cfg), drawing: (cfg, width) => drawing(d, cfg, width), pattern: (cfg) => pattern(d, cfg),
  facts: (cfg) => { const m = made(d, cfg); return `${many(m.nails.length, 'цвяшок', 'цвяшки', 'цвяшків')}, ${many(m.long.length, 'колір', 'кольори', 'кольорів')}`; },
  parts: (cfg) => [{ name: 'Дощечка', count: 1, size: `${cfg.H} × ${cfg.W} × ${cfg.T}` }, { name: 'Цвяшок', count: made(d, cfg).nails.length, size: `1,4 × ${NAIL}` }, { name: 'Шаблон', count: 1, size: `${made(d, cfg).w} × ${made(d, cfg).h}` }],
  kit: (cfg) => { const m = made(d, cfg); return [
    ['Інструменти', ['захисні окуляри, рукавички для морилки', 'молоток 100–200 г', 'вузькі плоскогубці', `брусочок ${UP} мм для перевірки висоти`, 'папір шліфувальний 120 і 180, брусок', 'пензель, серветки', 'ножиці, пінцет, викрутка', 'гумовий килимок або рушник']],
    ['Матеріали', [`дощечка сосни або липи ${cfg.W} × ${cfg.H} × ${cfg.T} мм`, `цвяшки з головкою 1,4 × ${NAIL} мм, ${Math.ceil(m.nails.length * 1.1 / 5) * 5} шт.`, ...m.long.map(([color, n]) => `нитка «ірис» або муліне, ${COLOR[color][1]}, ${n} м`), 'морилка на водній основі', 'клей ПВА, скотч', 'петля для картини з двома шурупами 3 × 12 мм', 'надрукований шаблон']],
  ]; },
  advice: (cfg, sets) => { const m = made(d, cfg); return {
    summary: `Цвяшків ${Math.ceil(m.nails.length * 1.1 * sets / 50) * 50}, дощечок ${sets}. Ниток: ${m.long.map(([color, n]) => `${COLOR[color][1]} ${n * sets} м`).join(', ')}. Десяту частину цвяшків додано про запас.`,
    prepare: ['Цвяшки беріть із маленькою плоскою головкою: з гладенького стрижня нитка злітає.', 'Дощечка потрібна з м’якої породи й не тонша за 18 мм. Фанера 6 мм не втримає цвяшок. Дуб твердий, цвяшки в ньому гнуться.', 'Дощечки затонуйте за день до уроку або почніть із них тему: сохнуть вони довго.', 'Дрібні цвяшки видавайте в коробочках або на магніті й порахуйте їх наприкінці.',
      'Шум великий. Розкладіть килимки, а забивання чергуйте з намотуванням.', 'Нитку намотайте на шматочки картону: з великої котушки незручно. Щоб обводити цвяшки, протягніть її крізь корпус старої ручки.', 'Почніть із «Серця»: воно найпростіше. «Сова» й «Дерево» займуть удвічі більше часу.'],
  }; },
});
const built = designs.map(build);

export default withDesigns(built, {
  id: 'strinhart', tech: ['pletinnia'], title: 'Панно стрінг-арт', grade: '6–9 клас', material: 'дощечка, цвяшки, нитка, п’ять малюнків',
  about: 'Малюнок із ниток, натягнутих між цвяшками. Контур переносять за паперовим шаблоном, а нитку ведуть так, як підкаже око.',
  defaults: { design: '', W: 200, H: 280, T: 18 },
  summary: ({ design, W, H, T }) => `${design ? `усі роблять «${built.find((d) => d.id === design)?.title}»` : 'малюнок учні вибирають самі'}, дощечка ${W} × ${H} × ${T} мм`,
  sizesNote: 'Малюнок підлаштовується під дощечку, а шаблон завжди вміщається на аркуш А4.', sizes: [['W', 'Ширина дощечки'], ['H', 'Висота дощечки'], ['T', 'Товщина дощечки']], choices: [],
  looks: [['parts', 'Що треба'], ['ready', 'Готове']], intro: ['parts', 'ready'],
  cover: (cfg) => {
    const d = cfg.W + 20, s = together([[built[3].scene('ready', cfg), 0, 0], [built[2].scene('ready', cfg), d, 0]]);
    s.alt = 'Два панно стрінг-арт: сова й соняшник';
    return s;
  },
  validate({ W, H, T }) {
    if (!(W >= 150 && W <= 300)) return 'Ширина дощечки має бути від 150 до 300 мм.';
    if (!(H >= 200 && H <= 400)) return 'Висота дощечки має бути від 200 до 400 мм.';
    if (!(T >= 18 && T <= 40)) return 'Товщина дощечки має бути від 18 до 40 мм: тонша не втримає цвяшків.';
    return '';
  },
  criteria: [
    ['Цвяшки', 'стоять прямо, висота однакова', 'кілька нахилено', 'хитаються або випадають'],
    ['Нитка', 'натягнута, заповнено рівно', 'є провисання або просвіти', 'сповзає з цвяшків'],
    ['Малюнок', 'контур чіткий, упізнати легко', 'контур місцями збито', 'малюнка не видно'],
    ['Дощечка', 'гладенька, тон рівний', 'є плями або подряпини', 'не зачищено'],
  ],
});
