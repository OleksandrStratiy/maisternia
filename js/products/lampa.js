// Лампа-песик: фанерна голова зі світлодіодною стрічкою всередині, тулуб і лапи на двох болтах.
//
// Розміри в міліметрах:
//   K довжина тулуба, P довжина лапи, F ширина й висота голови спереду, G глибина голови,
//   T товщина фанери, S ширина рейки й лап, N товщина рейки (шия, хвіст, проставка)
//   cut: 'pupil' — деталі випилюють учні, 'teacher' — учитель дає готові
//
// Песик складений шарами: лапа, бік тулуба, шия або хвіст, другий бік, друга лапа.

import { createScene, hull } from '../iso.js';
import { cord, cylinder, brush, STEEL, WIRE } from '../draw.js';
import { sander, handsaw, benchClamp, drillBit, rag } from './tools.js';
import { contour, line, circle, across, along, name, note, plan } from './plan.js';
import { plural } from '../ui.js';

const KERF = 3;                  // скільки деревини забирає пропил
const HOLE = 6.5, PLUG = 20;     // отвір під болт М6 і під штекер USB
const TAIL = 128, EAR = 138;     // куди дивляться хвіст і вушка, градуси від напряму вперед
const GLUE = '#fff', EDGE = 'rgba(96,56,18,.5)';

const five = (v) => Math.max(5, Math.round(v / 5) * 5);
const rad = (deg) => deg * Math.PI / 180;
const dot = (v) => String(v).replace('.', ',');
const nearest = (list, least) => list.find((v) => v >= least) || list.at(-1);

/** Усе, що рахується з розмірів. */
function marks({ K, P, F, G, T, S, N }) {
  const R = S / 2, E = five(F * .72), gap = five(S * 1.3), panel = Math.hypot(G, (F - E) / 2);
  return {
    R, E, gap,                              // радіус заокруглення, висота голови ззаду, від болта до голови
    L: K - S,                               // між болтами
    deep: five(S * 2.2), chest: five((K - S) * .8),      // висота тулуба в грудях і де вони, від заднього болта
    inner: F - 2 * T,                       // ширина верху, низу й задньої стінки
    panel: Math.round(panel), wall: Math.round(E - 2 * T * panel / G),
    neck: five(R + gap + E - 10), tail: five(K * .55), tip: Math.round(R * .9), nib: Math.round(R * .6), block: five(K - 2 * S - 20), ear: five(F * .9),
    pegX: five(G * .3), pegY: five(E * .28),               // шуруп вушка: від заднього краю голови й від верху
    port: five((F - 2 * T) * .22), rise: five((E - 2 * T) * .22),      // отвір під штекер від краю стінки, шурупи від її верху й низу
    bolt: nearest([40, 45, 50, 60, 70, 80, 90, 100, 120], 4 * T + N + 14),
    neckScrew: nearest([20, 25, 30, 35, 40, 45, 50], T + 18), earScrew: [30, 25, 20, 16, 13].find((v) => v <= 2 * T) || 13,
    loops: Math.max(1, Math.round(1000 / (2 * (F - 2 * T) + F + E - 4 * T))),       // витків стрічки 1 м
  };
}

// ----------------------------------------------------------------- обриси ---
// Точка (0, 0) кожної деталі — отвір під болт або шуруп.

const arc = (x, y, r, from, to, n = 9) => Array.from({ length: n + 1 }, (_, i) => {
  const t = rad(from + (to - from) * i / n);
  return [x + r * Math.cos(t), y + r * Math.sin(t)];
});
const disc = (x, y, r, n = 22) => arc(x, y, r, 0, 360 * (1 - 1 / n), n - 1);
const rect = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
/** Смужка вздовж u: біля болта півколо радіусом r, на іншому кінці півколо радіусом tip або рівний зріз. */
const strip = (long, r, tip, n) => [...arc(0, 0, r, 90, 270, n), ...(tip ? arc(long - r - tip, 0, tip, -90, 90, n) : [[long - r, -r], [long - r, r]])];
/** Точка на відрізку від a до b, t від 0 до 1. */
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Поворот на turn градусів і зсув у точку pin. */
const put = (shape, [x, y], turn = 0) => {
  const c = Math.cos(rad(turn)), s = Math.sin(rad(turn));
  return shape.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
};

/** n — скільки відрізків у півколі: на кресленні більше, ніж на малюнку. */
function shapes(cfg, n = 11) {
  const { P, F, G, T, S } = cfg, m = marks(cfg), { R, E, L, gap } = m, d = (F - E) / 2, long = Math.hypot(d, G);
  // Голова в осях шиї: u вздовж шиї вгору, v назад. Задня стінка лягає на передній край шиї.
  const top = [[gap + E, -R], [gap + E + d, -R - G]], low = [[gap, -R], [gap - d, -R - G]], b = [gap + E / 2 - m.wall / 2, gap + E / 2 + m.wall / 2];
  const board = ([p, q], way) => [p, q, ...[q, p].map(([u, v]) => [u - way * G / long * T, v - d / long * T])];
  return {
    leg: strip(P, R, R, n), neck: strip(m.neck, R, 0, n), tail: strip(m.tail, R, m.tip / 2, n), ear: strip(m.ear, R, m.nib / 2, n),
    body: hull([...disc(0, 0, R, 2 * n + 2), ...disc(L, 0, R, 2 * n + 2), ...arc(m.chest, R + 8 - m.deep, 8, -120, 0, 6)]),
    block: rect(m.block, S).map(([u, v]) => [u + (L - m.block) / 2, v - R]),
    side: [top[0], top[1], low[1], low[0]], top: board(top, 1), low: board(low, -1),
    back: [[b[0], -R - T], [b[1], -R - T], [b[1], -R], [b[0], -R]],
    peg: [gap + E - m.pegY, -R - m.pegX],
  };
}

/** Поза на столі: лапи нахилено вперед на rear і front градусів, шию на lean. pin0 і pin1 — задній і передній болти. */
function stand({ K, P, S }, { rear = 6, front = 36, lean = 16 } = {}) {
  const high = (deg) => (P - S) * Math.cos(rad(deg)) + S / 2, h0 = high(rear), h1 = high(front), tilt = Math.asin((h1 - h0) / (K - S));
  return { rear, front, up: 90 - lean, tilt: tilt * 180 / Math.PI, pin0: [0, h0], pin1: [(K - S) * Math.cos(tilt), h1] };
}

/** Вага в грамах, центр ваги й точки опори вздовж столу, мм від заднього болта. */
function balance(cfg, pose) {
  const { P, T, S, N } = cfg, m = marks(cfg), form = shapes(cfg), { rear, front, up, tilt, pin0, pin1 } = stand(cfg, pose);
  const ply = .00068, pine = .0005, peg = put([form.peg], pin1, up)[0];           // г/мм³
  const parts = [
    [form.leg, pin0, rear - 90, 2 * T * ply], [form.leg, pin1, front - 90, 2 * T * ply], [form.body, pin0, tilt, 2 * T * ply],
    [form.block, pin0, tilt, N * pine], [form.tail, pin0, TAIL, N * pine], [form.neck, pin1, up, N * pine], [form.ear, peg, EAR, 2 * T * ply],
    [form.side, pin1, up, 2 * T * ply], ...['top', 'low', 'back'].map((id) => [form[id], pin1, up, m.inner * ply]),
  ].map(([shape, pin, turn, dense]) => {
    let area = 0, sum = 0;
    put(shape, pin, turn).forEach(([x0, y0], i, all) => {
      const [x1, y1] = all[(i + 1) % all.length], cross = x0 * y1 - x1 * y0;
      area += cross / 2;
      sum += (x0 + x1) * cross / 6;
    });
    return [Math.abs(area) * dense, sum / area];
  });
  const weight = parts.reduce((sum, [g]) => sum + g, 0);
  return { weight, x: parts.reduce((sum, [g, x]) => sum + g * x, 0) / weight, rear: pin0[0] + (P - S) * Math.sin(rad(rear)), front: pin1[0] + (P - S) * Math.sin(rad(front)) };
}

// ---------------------------------------------------------------- малюнки ---

function scene(name, cfg) {
  const { K, P, F, G, T, S, N } = cfg, m = marks(cfg), form = shapes(cfg), { R, L, E, gap } = m, w = F / 2;
  const s = createScene();
  const { lines, arrows, dims } = s;
  const ply = (done) => ({ mat: done ? 'lac' : 'ply', layers: 7, bevel: done ? 1.2 : 0 });
  const bar = (done) => ({ mat: done ? 'lac' : 'wood', bevel: done ? 1.2 : 0 });
  const bolt = (pin) => ({ at: pin, r: HOLE / 2, depth: T });
  const pencil = { kind: 'pencil', width: 2.2 };

  /** Деталь лежить на висоті z. Отвори holes задано в осях самої деталі. */
  const lay = (id, shape, pin, turn, z, look, { thick = T, holes = [[0, 0]], r = HOLE / 2, ...extra } = {}) => s.slab(id, put(shape, pin, turn), z, z + thick, 2,
    { ...look, grain: rad(turn), holes: put(holes, pin, turn).map((at) => ({ at, r, depth: thick })), ...extra });
  const write = (item, text, size = 22, share = .84) => {
    const face = item.axis || 1, at = item.a.map((v, i) => (v + item.b[i]) / 2);
    at[face] = item.b[face];
    item.notes.push({ face, at, lines: [].concat(text), size, width: (item.b[0] - item.a[0]) * share });
  };
  const screw = (id, [x, y], z, long) => s.add(id, [x - 4, y - 4, z], [x + 4, y + 4, z + long], 0, { framed: true, draw: (tools) =>
    [cylinder([x, y], z, z + long - 2, 1.8, STEEL), cylinder([x, y], z + long - 2, z + long, 3.8, STEEL)].map((part) => part(tools)).join('') });

  /** Лапи, тулуб, хвіст і шия шарами. spread — відстань між шарами. */
  function dog({ spread = 0, ...pose } = {}) {
    const at = stand(cfg, pose), { pin0, pin1, up, tilt, rear, front } = at;
    const layer = (n) => (n ? [n > 0 ? N / 2 + (n - 1) * T : -N / 2 + n * T, n > 0 ? N / 2 + n * T : -N / 2 + (n + 1) * T].map((y) => y + n * spread) : [-N / 2, N / 2]);
    const add = (id, shape, pin, turn, n, look, holes) => s.slab(id, put(shape, pin, turn), ...layer(n), 1, { ...look, grain: rad(turn), holes: holes.map(bolt) });
    for (const [side, n] of [['F', -1], ['N', 1]]) {
      add(`rear${side}`, form.leg, pin0, rear - 90, 2 * n, ply(true), [pin0]);
      add(`front${side}`, form.leg, pin1, front - 90, 2 * n, ply(true), [pin1]);
      add(`body${side}`, form.body, pin0, tilt, n, ply(true), [pin0, pin1]);
    }
    add('block', form.block, pin0, tilt, 0, bar(true), []);
    add('tail', form.tail, pin0, TAIL, 0, bar(true), [pin0]);
    add('neck', form.neck, pin1, up, 0, bar(true), [pin1]);
    const near = N / 2 + 2 * T + 2 * spread;
    [pin0, pin1].forEach((pin, i) => {
      if (spread) [-2, -1, 0, 1, 2].forEach((n) => s.slab(`bolt${i}${n}`, disc(...pin, 3), layer(n)[1], layer(n)[1] + (n === 2 ? spread * .45 : spread), 1, { mat: 'steel' }));
      wing(`nut${i}`, pin, near + spread * .45);
    });
    return { ...at, near };
  }

  /** Шайба й гайка-баранчик на болті, ближчий бік. */
  function wing(id, pin, y) {
    const wings = [[-5, -3], [5, -3], [15, 5], [15, 11], [10, 11], [4, 4], [-4, 4], [-10, 11], [-15, 11], [-15, 5]];
    [[disc(...pin, 9), 0, 1.6], [disc(...pin, 5.4), 1.6, 5], [put(wings, pin, 24), 5, 8], [disc(...pin, 3), 8, 12]]
      .forEach(([shape, from, to], i) => s.slab(id + i, shape, y + from, y + to, 1, { mat: 'steel' }));
  }

  /**
   * Голова на шиї: pin — передній болт, up — куди дивиться шия. inside — чим укрито стінки всередині,
   * ears — скільки до ближнього вушка від голови, без вушок null, open — без ближнього боку, taped — зі стрічкою.
   */
  function head(pin, up, { done = true, inside = 'white', ears = 0, open = false, taped = false } = {}) {
    const at = (shape) => put(shape, pin, up), peg = at([form.peg])[0], y0 = T - w, y1 = w - T;
    const look = { ...ply(done), grain: rad(up - 90), fly: inside === 'glow' };
    const side = (id, from, extra) => s.slab(id, at(form.side), from, from + T, 1, { ...look, ...extra });
    const ear = (id, from) => s.slab(id, put(form.ear, peg, EAR), from, from + T, 1, { ...look, grain: rad(EAR), holes: [{ at: peg, r: 2, depth: T }] });

    /** Дошка між боками: edge — ребро, на якому видно шари фанери, inner — ребро, повернуте всередину. */
    const board = (id, edge, inner, over = []) => {
      const shape = at(form[id]), layers = (edge ? [.2, .5, .8] : []).map((t) => {
        const [x, z] = between(shape[edge], shape[edge + 1], t);
        return { path: [[x, y0, z], [x, y1, z]], stroke: EDGE, width: T / 9 };
      });
      s.slab(id, shape, y0, y1, 1, { ...look, layers: 0, rims: { [inner]: inside }, over: [...layers, ...over] });
    };

    // Витки стрічки: видно, як вони йдуть угору дальнім боком і поперек низу
    const turns = Array.from({ length: taped ? m.loops : 0 }, (_, i) => .22 + i * .56 / Math.max(1, m.loops - 1))
      .map((t) => ['low', 'top'].map((id) => { const q = at(form[id]); return between(q[3], q[2], t); }));
    const led = (path) => [['#c9d3e4', 9], ['#fbfcff', 7.6], ['#f0b429', 3.6, [.1, 11]]].map(([stroke, width, dash]) => ({ path, stroke, width, dash }));

    const roof = at(form.top), grain = [.18, .4, .62, .84].map((t) => {
      const y = y0 + (y1 - y0) * t, ends = [.04 + t * .1, .97 - t * .08].map((f) => between(roof[0], roof[1], f));
      return { path: ends.map(([x, z]) => [x, y, z]), stroke: 'rgba(96,56,18,.32)', width: .5 };
    });

    if (ears !== null) ear('earF', -w - T);
    side('sideF', -w, { face: inside, over: turns.flatMap((ends) => led(ends.map(([x, z]) => [x, y0, z]))) });
    board('back', 0, 0);
    board('low', 1, 2, turns.flatMap(([[x, z]]) => led([[x, y0, z], [x, y1, z]])));
    board('top', 1, 2, grain);
    if (!open) side('sideN', w - T);
    if (ears !== null) {
      const out = w + T + ears * 1.7;
      ear('earN', w + ears);
      s.slab('pegWasher', disc(...peg, 5.4), out, out + 1.6, 1, { mat: 'steel' });
      s.slab('pegHead', disc(...peg, 3.2), out + 1.6, out + 3, 1, { mat: 'steel' });
      if (ears) s.slab('pegScrew', disc(...peg, 1.7), w + ears * .4, w + ears, 1, { mat: 'steel' });
    }
  }

  /** Світло з голови лягає на стіл: кілька прозорих плям, ближче яскравіше. */
  function beam(pin, up) {
    const [a, b] = put([form.side[1], form.side[2]], pin, up), y = w - T, near = b[0] + b[1] / Math.tan(rad(132 - up));
    const patch = (far) => [-1, 1].flatMap((n) => [[a[0], n * y, a[1]], [b[0], n * y, b[1]], [near, n * y * 1.2, 0], [near + far, n * (y * 1.2 + far * .3), 0]]);
    s.add('beam', [b[0], -y, 0], [near + G * 2, y, a[1]], 0, { draw: ({ at, polygon, print }) => {
      if (print) return '';
      const spots = [.4, .8, 1.2, 1.7, 2.3].map((n) => `<path d="${polygon(hull(patch(G * n).map((p) => at(p))))}" fill="rgba(255,226,150,.16)"/>`);
      return `<g style="mix-blend-mode:screen">${spots.join('')}</g>`;
    } });
  }

  /** Провід виходить із задньої стінки, спадає повз тулуб і лежить на столі. */
  function wire({ pin1, up, near }) {
    const [[x0, z0], [x1, z1]] = put([[gap + E * .45, -R], [gap + E * .4, R + 8]], pin1, up), x = pin1[0] - R * 2.4;
    const path = [[x0, N / 2 + 12, z0], [x1, N / 2 + 18, z1], [x + 6, near + 6, pin1[1] * .75], [x, near + 12, 26], [x - 26, near + 26, 2],
      [x - 110, near + 44, 1.5], [-R * 3, near + 26, 1.5], [-R * 6, near + 40, 1.5]];
    s.add('wire', [x - 20, N / 2 + 12, 0], [x0, near + 12, z1], 0, { draw: cord(path, 4, WIRE) });
  }

  const draw = {
    /** Усі деталі рядами на столі, щоразу новий ряд, коли в старому немає місця. */
    parts() {
      const wide = 2 * K + 14, row = { x: 0, y: 0, high: 0 };
      const place = (id, text, shape, [long, high], pin, extra, look = ply(), turn = 0) => {
        if (row.x && row.x + long > wide) Object.assign(row, { x: 0, y: row.y + row.high + 14, high: 0 });
        write(lay(id, shape, [row.x + pin[0], row.y + pin[1]], turn, 0, look, extra), text, 24, .8);
        Object.assign(row, { x: row.x + long + 14, high: Math.max(row.high, high) });
      };
      const none = { holes: [] }, thick = { thick: N }, side = form.side.map(([u, v]) => [u - form.side[2][0], v + R + G]);
      for (const id of ['bodyF', 'bodyN']) place(id, 'бік тулуба', form.body, [K, m.deep], [K - R, R], {}, ply(), 180);
      for (const id of ['sideF', 'sideN']) place(id, ['бік', 'голови'], side, [F, G], [0, 0], none);
      place('top', 'верх', rect(m.inner, m.panel), [m.inner, m.panel], [0, 0], none);
      place('low', 'низ', rect(m.inner, m.panel), [m.inner, m.panel], [0, 0], none);
      for (const id of ['rearF', 'frontF', 'rearN', 'frontN']) place(id, 'лапа', form.leg, [P, S], [R, R]);
      place('neck', 'шия', form.neck, [m.neck, S], [R, R], thick, bar());
      place('tail', 'хвіст', form.tail, [m.tail, S], [R, R], thick, bar());
      place('block', 'проставка', form.block, [m.block, S], [(m.block - L) / 2, R], { ...thick, ...none }, bar());
      place('back', ['задня', 'стінка'], rect(m.inner, m.wall), [m.inner, m.wall], [0, 0], { holes: [[m.inner - m.port, m.wall / 2]], r: PLUG / 2 });
      for (const id of ['earF', 'earN']) place(id, 'вушко', form.ear, [m.ear, S], [R, R], { r: 2 });
      s.pad = [1.2, 1.2, 1.2, 1.2];
      s.alt = 'Шістнадцять деталей лампи на столі: боки тулуба й голови, чотири лапи, шия, хвіст, проставка, вушка';
    },
    kit() { draw.parts(); },

    ready() {
      const d = dog();
      wire(d);
      head(d.pin1, d.up, { inside: 'glow' });
      beam(d.pin1, d.up);
      s.pad = [1.2, 4, 1.4, 1.2];
      s.alt = 'Готова лампа-песик світить на стіл: голова-коробка на шиї, вушка, чотири лапи й хвіст на двох болтах із баранчиками';
    },

    /** Шари розсунуто вздовж болтів. */
    apart() {
      const d = dog({ spread: 32 });
      head(d.pin1, d.up);
      s.pad = [1.2, 1.2, 1.4, 1.2];
      s.alt = 'Деталі песика розсунуто вздовж болтів: лапа, бік тулуба, шия з головою, другий бік, друга лапа';
    },

    // -------------------------------------------------------------- деталі ---

    mark() {
      const y = S + 34, x = K + 50, trace = (shape, pin, turn = 0) => { const q = put(shape, pin, turn); lines.push({ path: [...q, q[0]].map((p) => [...p, T]), ...pencil }); };
      const plank = (id, at, size) => lay(id, rect(...size), at, 0, 0, ply(), { holes: [] });
      const [legs, body, side] = [plank('stripS', [0, 0], [2 * P + KERF + 40, S]), plank('stripB', [0, y], [K + 26, m.deep]), plank('stripF', [x, y], [G + 26, F])];
      for (const from of [0, P + KERF]) {
        trace(form.leg, [from + R, R]);
        legs.notes.push({ face: 2, at: [from + P / 2, R, T], lines: ['лапа'], size: 24, width: P * .5 });
      }
      trace(form.body, [K - R, y + R], 180);
      body.notes.push({ face: 2, at: [K * .45, y + m.deep * .42, T], lines: ['бік тулуба'], size: 24, width: K * .6 });
      trace(form.side, [x - R, y - form.side[2][0]], 90);
      side.notes.push({ face: 2, at: [x + G * .5, y + F / 2, T], lines: ['бік', 'голови'], size: 24, width: G * .7 });
      const edge = 2 * P + KERF;
      s.add('stock', [edge, -13, T - 5], [edge + 54, 0, T + 7], 0, { mat: 'dark' });
      s.add('blade', [edge, 0, T], [edge + 18, S * 1.5, T + 1.5], 1, { mat: 'steel' });
      lines.push({ path: [[edge, 0, T], [edge, S, T]], ...pencil });
      s.label([P + KERF / 2, 0, T], [1, -2.4], `${KERF} мм на пропил`);
      s.label([edge + 40, -6, T + 7], [.4, -2.4], 'косинець');
      s.pad = [2.8, 1.4, 1.2, 1.2];
      s.alt = 'На смугах фанери олівцем накреслено лапи, бік тулуба й бік голови, між деталями лишено місце на пропил';
    },

    cut() {
      const x = P * .62;
      lay('bar', rect(x - .8, S), [0, 0], 0, 0, ply(), { holes: [] });
      lay('rest', rect(P * .55, S), [x + .8, 0], 0, 0, ply(), { holes: [] });
      benchClamp(s, { edge: x - 10, long: S, mid: S / 2, top: T, foot: 34 });
      handsaw(s, { x, to: S, z: T * .3, top: T + 58 });
      lines.push({ path: [[x, S, T], [x, S, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[x, -14, T + 74], [x, S * .7 + 20, T + 74]], both: true });
      s.label([x, S, 2], [1, 3.8], 'лінія близько|до краю верстака');
      s.label([-50, S / 2, T + 40], [-.6, -2.4], 'струбцина');
      s.ground = -28;
      s.pad = [2, 1.2, 2.6, 1.6];
      s.alt = 'Смугу фанери притиснуто струбциною до верстака, біля самого краю її пиляють ножівкою';
    },

    round() {
      const long = P * .66, end = long - R, c = R * (2 - Math.SQRT2), step = S + 28;
      const tips = [[[end, -R], [end, R]], [[end - c, -R], [end, c - R], [end, R - c], [end - c, R]], arc(end - R, 0, R, -90, 90, 16)];
      tips.forEach((tip, i) => {
        const pin = [R, R + i * step], item = lay(`tip${i}`, [[-R, R], [-R, -R], ...tip], pin, 0, 0, ply(), { holes: [] });
        const line = (path, look) => lines.push({ path: put(path, pin).map((p) => [...p, T]), ...look });
        item.notes.push({ face: 2, at: [R * 1.4, pin[1], T], lines: [`${i + 1}`], size: 34, width: 60 });
        if (i < 2) { line(arc(end - R, 0, R, -90, 90), pencil); line([[end - R - 5, 0], [end - R + 5, 0]], pencil); line([[end - R, -5], [end - R, 5]], pencil); }
        if (!i) for (const n of [-1, 1]) line([[end - c, n * R], [end, n * (R - c)]], { kind: 'cut', width: 2.8 });
      });
      const y = R + 2 * step, x = long + 9;
      s.add('rasp', [x, y - 58, 0], [x + 6, y + 44, T + 3], 1, { mat: 'steel' });
      s.add('grip', [x - 3, y + 44, -1], [x + 9, y + 112, T + 4], 1, { mat: 'block' });
      arrows.push({ path: [[x + 26, y - 40, 6], [x + 26, y + 34, 6]], both: true });
      s.label([long - R, R, T], [2.6, -2.6], `вісь: ${R} мм|від кінця`);
      s.label([x + 3, y - 50, T + 3], [2.4, -1.4], 'рашпіль');
      s.pad = [2.4, 4.4, 1.2, 1.2];
      s.alt = 'Три кінці лапи: на першому накреслено півколо й скоси, на другому кути спиляно, третій заокруглено рашпілем';
    },

    // ----------------------------------------------------- отвори й склеювання ---

    drill() {
      const y = m.deep + 34, bodyPin = [K - R, R], x = P * .52;
      s.add('board', [-18, -18, -12], [K + 18, y + S + 16, 0], 0, { mat: 'bench' });
      for (const i of [0, 1]) lay(`body${i ? 'N' : 'F'}`, form.body, bodyPin, 180, i * T, ply(), { holes: i ? [[0, 0], [L, 0]] : [] });
      ['rearF', 'frontF', 'rearN', 'frontN'].forEach((id, i) => lay(id, form.leg, [R, y + R], 0, i * T, ply(), i < 3 ? { holes: [] } : { over: [
        { path: [[x, y, 4 * T], [x + 20, y, 4 * T], [x + 20, y + S, 4 * T], [x, y + S, 4 * T]], fill: '#f3c878' },
        { path: [[x, y + S, 4 * T], [x + 20, y + S, 4 * T], [x + 20, y + S, 0], [x, y + S, 0]], fill: '#dfae58' }] }));
      drillBit(s, [R, R, 2 * T + 12], HOLE / 2);
      s.label([R, R, 2 * T + 44], [-3, -1.2], `свердло|${dot(HOLE)} мм`);
      s.label([x + 20, y + S, 2 * T], [1.6, 2.6], 'чотири лапи|одним стосом');
      s.label([K * .72, m.deep * .42, 2 * T], [2.6, -3.6], 'два боки разом');
      s.ground = -12;
      s.pad = [1, 3.4, 2.4, 1.4];
      s.alt = 'Два боки тулуба складено разом і свердлять наскрізь. Поруч стос із чотирьох лап, обмотаний стрічкою, отвір уже є';
    },

    neck() {
      const x = [form.back[1][0], form.back[0][0]].map((u) => -u), mid = (x[0] + x[1]) / 2, screws = [x[0] + m.rise, x[1] - m.rise], top = S + T;
      s.slab('neck', put(form.neck, [0, R], 180), -N / 2, N / 2, 1, { ...bar(), grain: 0, holes: [bolt([0, R])] });
      s.add('jaw1', [x[0], -N / 2 - 18, -14], [x[1] + 14, -N / 2, 20], 0, { mat: 'steel' });
      s.add('jaw2', [x[0], N / 2, -14], [x[1] + 14, N / 2 + 18, 20], 0, { mat: 'steel' });
      lay('back', rect(x[1] - x[0], m.inner), [x[0], -m.inner / 2], 0, S, ply(), { holes: [] }).holes.push(
        { at: [mid, m.inner / 2 - m.port], r: PLUG / 2, depth: T }, ...screws.map((at) => ({ at: [at, 0], r: 2.4, depth: T })));
      screws.forEach((at, i) => {
        screw(`screw${i}`, [at, 0], top + 10 + i * 16, m.neckScrew);
        arrows.push({ path: [[at + 9, -9, top + m.neckScrew + 6 + i * 16], [at + 9, -9, top + 10 + i * 16]], width: 2.4 });
      });
      s.label([mid, m.inner / 2 - m.port, top], [-2.6, 3], `отвір ${PLUG} мм|під штекер`);
      s.label([0, N / 2, R], [1.6, 2.6], 'тут буде|болт');
      s.label([screws[1], 0, top + 10 + 16 + m.neckScrew], [2, -.8], `шуруп|3,5 × ${m.neckScrew}`);
      s.ground = -14;
      s.pad = [1.6, 4, 2.4, 2.4];
      s.alt = 'Шию затиснуто в лещатах вузьким боком догори, на ній лежить задня стінка, згори в неї йдуть два шурупи';
    },

    box() {
      const lift = 62, flat = (id, shape, z, thick, look, extra) => lay(id, shape, [0, 0], 90, z, look, { thick, holes: [], ...extra });
      const glued = (shape) => {
        const q = put(shape, [0, 0], 90), center = [0, 1].map((i) => q.reduce((sum, p) => sum + p[i] / 4, 0));
        return { over: [{ path: q.map((p) => [...between(center, p, .94), T + m.inner]), fill: GLUE }] };
      };
      flat('neck', form.neck, T + m.inner / 2 - N / 2, N, bar());
      flat('sideF', form.side, 0, T, ply());
      for (const id of ['back', 'low', 'top']) flat(id, form[id], T, m.inner, { ...ply(), layers: 0 }, glued(form[id]));
      flat('sideN', form.side, T + m.inner + lift, T, ply(), { fly: true });
      const z = T + m.inner, front = R + G - 12;
      for (const u of [gap + 8, gap + E - 8]) arrows.push({ path: [[front, u, z + lift - 6], [front, u, z + 14]] });
      s.label(put([[gap + E + 4, -R - G * .5]], [0, 0], 90)[0].concat(z), [-2.4, -4.6], 'клей|на торцях');
      s.label([0, m.neck - R, T + m.inner / 2], [-1, 3], 'шия');
      s.pad = [1.2, 1.4, 1.4, 3];
      s.alt = 'Голову склеюють лежма: на нижньому боці стоять верх, низ і задня стінка з шиєю, на торцях клей, згори опускають другий бік';
    },

    body() {
      const pin = [K - R, R], lift = 46, top = 2 * T + N + lift, two = { holes: [[0, 0], [L, 0]] };
      lay('bodyF', form.body, pin, 180, 0, ply(), two);
      lay('tail', form.tail, pin, 0, T, bar(), { thick: N });
      const q = put(form.block, pin, 180).map(([x, y]) => [x + (x > K / 2 ? -5 : 5), y + (y > R ? -5 : 5), T + N]);
      lay('block', form.block, pin, 180, T, bar(), { thick: N, holes: [], over: [{ path: q, fill: GLUE }] });
      lay('bodyN', form.body, pin, 180, T + N + lift, ply(), { ...two, fly: true });
      for (const [i, x] of [K - R, R].entries()) {
        const z = top + 14;
        s.add(`rod${i}`, [x - 5, R - 5, z], [x + 5, R + 5, z + m.bolt * .8], 0, { framed: true, draw: (tools) =>
          [cylinder([x, R], z, z + m.bolt * .8, 3, STEEL), cylinder([x, R], z + m.bolt * .8, z + m.bolt * .8 + 5, 5.4, STEEL)].map((part) => part(tools)).join('') });
      }
      arrows.push({ path: [[K / 2, m.deep * .8, T + N + lift - 6], [K / 2, m.deep * .8, T + N + 14]] });
      s.label([K / 2, S - 8, T + N], [-3.4, 4], 'проставка,|клей з обох боків');
      s.label([K - R + m.tail * .5, R, T + N], [1.4, -3], 'хвіст без клею:|перевіряє зазор');
      s.label([R, R, top + 40], [-1.6, -1.2], `болт М6 × ${m.bolt}`);
      s.pad = [2, 2.4, 3, 3];
      s.alt = 'Між боками тулуба лежить проставка з клеєм, згори опускають другий бік, два болти тримають отвори один навпроти одного';
    },

    // -------------------------------------------------------------- обробка ---

    sand() {
      const z = m.deep - R, half = N / 2 + T, y = half + 44;
      for (const [id, from] of [['bodyF', -half], ['bodyN', N / 2]]) s.slab(id, put(form.body, [0, z]), from, from + T, 1, { ...ply(), bevel: 1.6, grain: 0, holes: [bolt([0, z]), bolt([L, z])] });
      s.slab('block', put(form.block, [0, z]), -N / 2, N / 2, 1, { ...bar(), grain: 0 });
      const x = L * .5, tape = (from) => ({ over: [
        { path: [[x, from + T, S], [x + 20, from + T, S], [x + 20, from + T, 0], [x, from + T, 0]], fill: '#dfae58' }, { path: [[x, y, S], [x + 20, y, S], [x + 20, from + T, S], [x, from + T, S]], fill: '#f3c878' }] });
      ['rearF', 'frontF', 'rearN', 'frontN'].forEach((id, i) => s.slab(id, put(form.leg, [0, R]), y + i * T, y + (i + 1) * T, 1, { ...ply(), bevel: 1.2, grain: 0, holes: [bolt([0, R])], ...(i === 3 ? tape(y + 3 * T) : {}) }));
      sander(s, L * .28, -half - 2, m.deep, 66, 2 * half + 4);
      arrows.push({ path: [[L * .34, 0, m.deep + 44], [L * .34 + 66, 0, m.deep + 44]], both: true });
      s.label([P - 2 * R + 10, y + 4 * T, S * .7], [2, 1.6], 'лапи шліфуй|стосом');
      s.pad = [1.4, 3.4, 2.2, 1.2];
      s.alt = 'Склеєний тулуб шліфують бруском, поруч стос із чотирьох лап, обмотаний стрічкою';
    },

    paint() {
      const jar = [8, w + 14], tin = [cylinder(jar, 0, 32, 19, ['#f4f7fb', '#c9d3e2', '#eef2f7', '#4b5a72']), cylinder(jar, 31, 32, 15.5, ['#fff', '#fff', '#fff', '#aab4c5'])];
      s.slab('neck', put(form.neck, [0, R], 180), -N / 2, N / 2, 1, { ...bar(), bevel: 1.2, grain: 0, holes: [bolt([0, R])] });
      head([0, R], 180, { done: false, ears: null });
      const tip = [-gap - E * .55, -w + T + 3, S + G * .62];
      s.add('drop', tip, [tip[0] + 20, w + 40, S + G + 90], 0, { framed: true, draw: brush(tip, [.24, .5, .84], '#fff') });
      s.add('tin', [jar[0] - 20, jar[1] - 20, 0], [jar[0] + 20, jar[1] + 20, 34], 0, { framed: true, draw: (tools) => tin.map((part) => part(tools)).join('') });
      s.label([-gap - E * .3, -w + T, S + G * .8], [3.4, -2.6], 'біла стінка|відбиває світло');
      s.pad = [1.2, 3.6, 1.4, 1.2];
      s.alt = 'Голова стоїть отвором догори, пензлем її фарбують усередині білою фарбою';
    },

    oil() {
      const pin = [K - R, R], y = m.deep + 26, thick = 2 * T + N;
      for (const [id, z] of [['bodyF', 0], ['bodyN', T + N]]) lay(id, form.body, pin, 180, z, ply(true), { holes: [[0, 0], [L, 0]] });
      lay('block', form.block, pin, 180, T, bar(true), { thick: N, holes: [] });
      ['rearF', 'frontF', 'rearN', 'frontN'].forEach((id, i) => lay(id, form.leg, [R + (i % 2) * (P + 16), y + R + (i >> 1) * (S + 14)], 0, 0, ply(true)));
      lay('earF', form.ear, [K + 22 + R, R], 0, 0, ply(true), { r: 2 });
      lay('earN', form.ear, [K + 22 + R, R + S + 12], 0, 0, ply(true), { r: 2 });
      rag(s, K * .52, thick, 38);
      s.label([K * .52 + 8, 6, thick + 14], [1.2, -2.2], 'ганчірка|з олією');
      s.label([K - R, R, thick], [1.6, -3.6], 'біля болтів|олії не треба');
      s.pad = [2.8, 2, 1.4, 1.2];
      s.alt = 'Тулуб, лапи й вушка розкладено на столі, ганчіркою їх укривають олією';
    },

    // -------------------------------------------------------------- складання ---

    axles() {
      const d = dog({ spread: 32 }), y = (n) => N / 2 + n * T + n * 32, [x, z] = d.pin1;
      head(d.pin1, d.up);
      s.label([x, d.near + 14, z], [-1.4, 3.8], 'шайба|й баранчик');
      s.label(put([[P * .5, 0]], d.pin1, d.front - 90)[0].toSpliced(1, 0, y(2)), [2.4, 2.2], 'лапа');
      s.label(put([[L * .5, -R * .6]], d.pin0, d.tilt)[0].toSpliced(1, 0, y(1)), [-3.6, 4.6], 'бік|тулуба');
      s.label(put([[m.tail * .6, 0]], d.pin0, TAIL)[0].toSpliced(1, 0, N / 2), [1.8, -1.2], 'хвіст між боками');
      s.label([d.pin0[0], y(1) + 14, d.pin0[1]], [-1.6, -3.6], `болт М6 × ${m.bolt}`);
      s.pad = [1.4, 1.2, 2.6, 2.8];
      s.alt = 'Шари розсунуто вздовж двох болтів: баранчик, шайба, лапа, бік тулуба, шия або хвіст, другий бік, лапа';
    },

    ears() {
      const pin = [0, R], up = 80;
      s.slab('neck', put(form.neck, pin, up), -N / 2, N / 2, 1, { ...bar(true), grain: rad(up), holes: [bolt(pin)] });
      head(pin, up, { ears: 40 });
      const [x, z] = put([form.peg], pin, up)[0], y = w + T + 68 + 6;
      lines.push({ path: [[x, w, z], [x, y - 6, z]], width: 1.4, dash: '5 5' });
      arrows.push({ path: [-34, -23, -12, -1, 10, 21, 32].map((n) => { const [a, b] = put([[m.ear - R + 14, 0]], [x, z], EAR + n)[0]; return [a, w + 40 + T, b]; }), both: true, width: 2.6 });
      s.label([x, y, z], [-1.4, 3.4], `шуруп 3,5 × ${m.earScrew}|із шайбою`);
      s.ground = null;
      s.pad = [2, 1.4, 2.6, 2.6];
      s.alt = 'Вушко прикручують до боку голови одним шурупом із шайбою, воно повертається';
    },

    light() {
      const pin = [0, R], up = 90, back = [form.back[1][0], form.back[0][0]], x = R, z = R + (back[0] + back[1]) / 2;
      s.slab('neck', put(form.neck, pin, up), -N / 2, N / 2, 1, { ...bar(true), grain: rad(up), holes: [bolt(pin)] });
      head(pin, up, { ears: null, open: true, taped: true });
      const y = N / 2 + 16, path = [[x + 1, y, z], [x - 26, y + 4, z + 6], [-R - 22, y + 8, z - 34], [-R - 8, y, R + gap * .7], [-R - 14, y + 6, R], [-R - 60, y + 22, 8], [-R - 118, y + 10, 6]];
      s.add('wire', [-R - 118, y - 4, 0], [x, y + 8, z + 8], 0, { framed: true, draw: cord(path, 4, WIRE) });
      const c = path.at(-1);
      s.add('plug', [c[0] - 26, c[1] - 8, 0], [c[0], c[1] + 8, 9], 0, { mat: 'dark' });
      s.add('metal', [c[0] - 40, c[1] - 6, 2], [c[0] - 26, c[1] + 6, 7], 0, { mat: 'steel' });
      s.add('button', [-R - 74, path[5][1] - 9, 0], [-R - 42, path[5][1] + 9, 13], 0, { mat: 'dark' });
      s.add('tie', [-R - 2, -N / 2 - 1.5, R + gap * .66], [R + 1.5, N / 2 + 1.5, R + gap * .66 + 5], 0, { mat: 'dark' });
      s.label([x + T + G * .5, T - w, z], [3.2, -5.4], `стрічка USB, 5 В,|${plural(m.loops, 'виток', 'витки', 'витків')}`);
      s.label([-R - 58, path[5][1] + 9, 5], [-.8, 2.6], 'вимикач');
      s.label([-R - 1, N / 2 + 1.5, R + gap * .66 + 3], [-1.2, -8], 'стяжка|на шиї');
      s.pad = [1.4, 3.4, 1.8, 1.6];
      s.alt = 'Голова без ближнього боку: на стінках витками приклеєно світлодіодну стрічку, провід виходить крізь задню стінку, прихоплений до шиї стяжкою';
    },

    pose() {
      const d = dog(), { x } = balance(cfg), [px, pz] = d.pin1, far = m.neck - R + 34;
      wire(d);
      head(d.pin1, d.up, { inside: 'glow' });
      beam(d.pin1, d.up);
      const bend = (from, to) => Array.from({ length: 7 }, (_, i) => { const t = rad(from + (to - from) * i / 6); return [px + far * Math.cos(t), 0, pz + far * Math.sin(t)]; });
      arrows.push({ path: bend(d.up + 26, d.up - 8), both: true });
      lines.push({ path: [[x, d.near, d.pin0[1] * .72], [x, d.near, 0]], width: 2, dash: '6 5' });
      s.label([x, d.near, 0], [-1.6, 3.2], 'центр ваги|між лапами');
      s.label([px + (P - S) * Math.sin(rad(d.front)), d.near, R], [1.8, 1.4], 'передні лапи|вперед');
      s.pad = [2, 1.6, 2.6, 1.6];
      s.alt = 'Лампа світить на стіл. Передні лапи виставлено вперед, центр ваги між передніми й задніми лапами, шия нахиляється';
    },
  };

  (draw[name] || draw.ready)();
  return s;
}

// ------------------------------------------------------------------- кроки ---

const DRY = 'Тримай у струбцинах щонайменше 20 хвилин. Наступний крок буде на іншому уроці, коли клей висохне.';

function steps(cfg) {
  const { K, P, T, S, N, cut } = cfg, m = marks(cfg), form = shapes(cfg);
  const all = {
    mark: {
      stage: 'Деталі', title: 'Розміть деталі',
      text: [
        `На смузі фанери ${S} мм розміть чотири лапи й два вушка. На ширших смугах розміть боки тулуба, боки голови, верх, низ і задню стінку, на рейці шию, хвіст і проставку. Розміри бери на вкладці «Креслення».`,
        `Лінії проводь за косинцем, між деталями лишай ${KERF} мм на пропил.`,
        'Бік тулуба, бік голови й вушко накресли по одному разу. Випиляєш перший, обведеш його, і другий вийде такий самий.',
      ],
      checks: ['Є місце для всіх 16 деталей', `Між деталями є ${KERF} мм`],
      teacher: { text: 'Розмітку перевірено' },
    },
    cut: {
      stage: 'Деталі', title: 'Відпиляй деталі',
      text: [
        'Притисни смугу струбциною так, щоб лінія була біля самого краю верстака.',
        'Пиляй поруч із лінією, з боку обрізка: лінія має лишитися на деталі. Наприкінці притримай відрізок, щоб він не відколовся.',
        'Скоси тулуба, голови, хвоста й вушок пиляй так само. Щоразу повертай деталь, щоб лінія йшла вздовж краю верстака.',
      ],
      warn: 'Вільну руку тримай далі від полотна. Тирсу змітай щіткою, не здувай.',
      checks: ['Є всі 16 деталей', 'Однакові деталі збігаються, коли їх скласти разом'],
    },
    round: {
      stage: 'Деталі', title: 'Заокругли кінці',
      text: [
        `Познач точку: ${m.R} мм від кінця, посередині ширини. Постав туди циркуль і проведи півколо радіусом ${m.R} мм. У цій самій точці потім буде отвір.`,
        'Спиляй два кути навскоси, не заходячи за лінію. Решту зніми рашпілем, тоді напилком.',
        'Лапи круглі з обох кінців, шия, хвіст і вушка з одного. Бік тулуба заокругли біля обох болтів.',
      ],
      checks: ['Кінці круглі, без сходинок', 'Чотири лапи однакові'],
    },
    kit: {
      stage: 'Деталі', title: 'Перевір комплект',
      text: [
        'Розклади всі 16 деталей і звір їх із таблицею на вкладці «Креслення».',
        `Познач центри отворів: ${m.R} мм від круглого кінця, посередині ширини. На боках тулуба таких центрів два.`,
      ],
      checks: ['Є всі 16 деталей', 'Центри отворів позначено'],
    },
    drill: {
      stage: 'Отвори', title: 'Просвердли отвори',
      text: [
        'Складені разом деталі обмотай малярною стрічкою: два боки тулуба, окремо чотири лапи. Так отвори зійдуться.',
        `Свердло ${dot(HOLE)} мм: болт М6 проходить вільно, але не бовтається. Шию й хвіст просвердли окремо.`,
        `У задній стінці потрібні отвір ${PLUG} мм під штекер і два по 4 мм під шурупи, у вушках по одному 4 мм.`,
      ],
      warn: 'Надягни окуляри, застебни рукави, сховай волосся. Рукавиць не надягай: свердло може їх намотати. Деталь у руці не тримай, під неї поклади дощечку.',
      teacher: { text: 'Деталі затиснуто, свердло закріплено', first: true },
      checks: ['Болт проходить крізь увесь стос', 'Штекер проходить крізь задню стінку'],
    },
    neck: {
      stage: 'Склеювання', title: 'Прикрути шию до задньої стінки',
      text: [
        'Зроби це зараз: коли голову склеєно, викруткою туди дістати важко.',
        `Затисни шию в лещатах вузьким боком догори. Намасти його клеєм і поклади стінку: від центру отвору в шиї до краю стінки має бути ${Math.round(form.back[0][0])} мм.`,
        `Крізь отвори стінки наколи шию шилом і вкрути два шурупи 3,5 × ${m.neckScrew}.`,
      ],
      checks: ['Стінка стоїть рівно поперек шиї', 'Головки шурупів не стирчать'],
    },
    box: {
      stage: 'Склеювання', title: 'Склей голову',
      text: [
        'Спершу склади голову без клею: бік на столі, на ньому верх, низ і задня стінка. Щілин немає? Розбери й склеюй.',
        'Намасти торці ПВА, постав дошки на нижній бік, накрий другим. Стягни голову малярною стрічкою й струбцинами.',
        'Клей, що виступив, одразу зніми вологою ганчіркою, особливо всередині.',
      ],
      checks: ['Щілин немає', 'Отвір спереду рівний: діагоналі однакові'],
      pause: DRY,
    },
    body: {
      stage: 'Склеювання', title: 'Склей тулуб',
      text: [
        'Кілька разів проведи проставкою по шліфувальному паперу: вона має бути трохи тонша за шию. Тоді болт затисне шию, а не проставку.',
        'Намасти проставку клеєм з обох боків, поклади між отворами й накрий другим боком. Просунь обидва болти, вони не дадуть деталям з’їхати.',
        'Встав хвіст без клею й поверни його. Рухається туго? Стискай струбцинами.',
      ],
      checks: ['Обидва болти виймаються вільно', 'Хвіст повертається між боками'],
      pause: DRY,
    },
    sand: {
      stage: 'Обробка', title: 'Відшліфуй',
      text: [
        'Лапи шліфуй стосом, не знімаючи стрічки: вийдуть однакові. Зерно 80 знімає сліди пилки, 120 і 180 роблять дерево гладеньким.',
        'Гострі ребра притупи тим самим бруском. Стики голови й тулуба зрівняй.',
      ],
      checks: ['Скалок і гострих ребер немає', 'Клею на дереві не видно'],
    },
    paint: {
      stage: 'Обробка', title: 'Пофарбуй голову всередині білим',
      text: [
        'Біла стінка відбиває світло, і лампа світить яскравіше. А ще до фарби добре липне стрічка.',
        'Обклей край голови малярною стрічкою. Нанеси тонкий шар, дай висохнути й нанеси другий.',
      ],
      checks: ['Дерева всередині не видно', 'Патьоків немає'],
      pause: 'Скільки сохне фарба, дивись на банці.',
    },
    oil: {
      stage: 'Обробка', title: 'Покрий олією',
      text: [
        'Змети пил. Ганчіркою нанеси тонкий шар уздовж волокон, а за 10 хвилин зітри зайве сухою.',
        'Усередину голови олії не лий: стрічка відклеїться. Біля отворів під болти теж не треба, бо лапи ковзатимуть.',
      ],
      warn: 'Ганчірку з олією не бгай і не кидай у смітник, вона може загорітися сама. Віддай її вчителю.',
      checks: ['Покрито всі деталі зовні', 'Зайве зітерто, блискучих плям немає'],
      pause: 'Складатимеш на іншому уроці, коли поверхня висохне.',
    },
    axles: {
      stage: 'Складання', title: 'Збери песика на болтах',
      text: [
        'Передній болт: шайба, лапа, бік тулуба, шия, другий бік, лапа, шайба, баранчик. На задньому все так само, але замість шиї хвіст.',
        'Затягни баранчики пальцями. Лапи мають повертатися туго й не падати самі.',
      ],
      checks: ['Лапи зовні, шия й хвіст усередині', 'Голова не падає під своєю вагою'],
    },
    ears: {
      stage: 'Складання', title: 'Прикрути вушка',
      text: [
        `Познач місце на обох боках голови: ${m.pegX} мм від заднього краю, ${m.pegY} мм від верху. Наколи шилом.`,
        `Вкрути шуруп 3,5 × ${m.earScrew} із шайбою, але не до кінця: вушко має повертатися туго.`,
      ],
      checks: ['Вушка на однаковій висоті', 'Шуруп не виліз усередину голови'],
    },
    light: {
      stage: 'Складання', title: 'Вклей стрічку',
      text: [
        'Бери готову стрічку USB на 5 вольт із вимикачем на проводі. До розетки 220 вольт її дротів не приєднуй ніколи.',
        `Просунь штекер зсередини в отвір задньої стінки. Знімай захисну плівку потроху й клей стрічку витками, від задньої стінки до краю. Одного метра вистачить приблизно на ${plural(m.loops, 'виток', 'витки', 'витків')}. У кутах гни плавно.`,
        'Провід прихопи до шиї стяжкою. Перед нею лиши петлю, щоб він не натягувався.',
      ],
      warn: 'Не вмикай стрічку, доки вона змотана: перегріється.',
      checks: ['Стрічка тримається й у кутах', 'Провід не натягнуто, коли шия рухається'],
      teacher: { text: 'Провід цілий, можна вмикати' },
    },
    pose: {
      stage: 'Складання', title: 'Постав песика й увімкни',
      text: [
        'Голова важка й висить спереду, тому передні лапи виставляють уперед. Постав їх прямо, нахили голову, і песик клюне носом.',
        'Під’єднай штекер до повербанка, комп’ютера або зарядки телефона. Нахили голову так, щоб світло падало на зошит, а не в очі.',
        'Спробуй інші пози: песик сидить, тягнеться, слухає.',
      ],
      checks: ['Песик стоїть сам і не хитається', 'Світло не б’є в очі'],
    },
    final: {
      stage: 'Складання', title: 'Оціни свою роботу', rating: true, checks: [],
      text: ['Постав собі бали за кожним критерієм і покажи лампу. Оцінку ставить учитель.'],
    },
  };
  const order = [...(cut === 'teacher' ? ['kit'] : ['mark', 'cut', 'round']), 'drill', 'neck', 'box', 'body', 'sand', 'paint', 'oil', 'axles', 'ears', 'light', 'pose', 'final'];
  return order.map((id) => ({ id, ...all[id] }));
}

// -------------------------------------------------------- деталі й креслення ---

function parts(cfg) {
  const { K, P, F, G, T, S, N } = cfg, m = marks(cfg);
  return [
    { name: 'Бік тулуба', count: 2, size: `${K} × ${m.deep} × ${T}` },
    { name: 'Лапа', count: 4, size: `${P} × ${S} × ${T}` },
    { name: 'Бік голови', count: 2, size: `${F} × ${G} × ${T}` },
    { name: 'Верх і низ голови', count: 2, size: `${m.panel} × ${m.inner} × ${T}` },
    { name: 'Задня стінка', count: 1, size: `${m.inner} × ${m.wall} × ${T}` },
    { name: 'Вушко', count: 2, size: `${m.ear} × ${S} × ${T}` },
    { name: 'Шия, рейка', count: 1, size: `${m.neck} × ${S} × ${N}` },
    { name: 'Хвіст, рейка', count: 1, size: `${m.tail} × ${S} × ${N}` },
    { name: 'Проставка, рейка', count: 1, size: `${m.block} × ${S} × ${N}` },
  ];
}

/** Смуги фанери на один комплект: { ширина: довжина }. Однакові за шириною складаємо. */
function strips(cfg) {
  const { K, P, F, G, S } = cfg, m = marks(cfg), out = {};
  for (const [wide, pieces] of [[S, [P, P, P, P, m.ear, m.ear]], [m.deep, [K, K]], [F, [G, G]], [m.inner, [m.panel, m.panel, m.wall]]]) {
    out[wide] = (out[wide] || 0) + pieces.reduce((sum, v) => sum + v + KERF, 0);
  }
  return Object.entries(out).map(([wide, long]) => [Number(wide), Math.ceil((long + 20) / 10) * 10]);
}
const lath = (m) => Math.ceil((m.neck + m.tail + m.block + 3 * KERF + 20) / 10) * 10;
const cuts = (cfg) => strips(cfg).map((size) => size.join('\u00a0×\u00a0')).join(', ');

function kit(cfg) {
  const { T, S, N, cut } = cfg, m = marks(cfg), saws = cut === 'pupil';
  return [
    ['Інструменти', ['олівець, лінійка, косинець', ...(saws ? ['циркуль', 'ножівка з дрібним зубом', 'рашпіль, напилок'] : []), 'струбцини, лещата', 'малярна стрічка',
      `свердла 4 і ${dot(HOLE)} мм, Форстнера ${PLUG} мм`, 'шило, викрутка', 'брусок для шліфування', 'пензель', 'захисні окуляри']],
    ['Матеріали', [...(saws ? [`фанера ${T} мм: ${cuts(cfg)}`, `рейка ${S} × ${N} мм, ${lath(m) / 10} см`] : ['готові деталі за таблицею']),
      `2 болти М6 × ${m.bolt} з баранчиками`, '4 широкі шайби', `2 шурупи 3,5 × ${m.neckScrew}`, `2 шурупи 3,5 × ${m.earScrew} із шайбами`, 'стрічка USB 5 В, 1 м, з вимикачем', 'стяжка для проводу',
      'клей ПВА', 'біла акрилова фарба', 'шліфувальний папір: зерно 80, 120, 180', 'олія, дві ганчірки']],
  ];
}

/** Креслення: кожна деталь окремо, у дві колонки, на вузькому екрані в одну. */
function drawing(cfg, width) {
  const { K, P, F, G, S } = cfg, m = marks(cfg), form = shapes(cfg, 30), { R, L, E } = m;
  const two = width >= 330, left = 27, right = 34, wide = [Math.max(K, P, m.neck, m.tail, m.block), Math.max(m.panel, G, m.inner, m.ear)];
  const k = Math.min((width - (left + right) * (two ? 2 : 1)) / (two ? wide[0] + wide[1] : wide[0]), 1.5);
  const at = (shape, x, y) => shape.map(([u, v]) => [x + (u + R) * k, y + (R - v) * k]), sheet = (x, y, w, h) => contour([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  const long = (x, y, value) => across(x, x + value * k, y + 20, y + 3, value), high = (x, y, value) => along(y, y + value * k, x - 9, x - 3, value);

  /** Деталь із круглим кінцем і отвором: tip — ширина вузького кінця. */
  const band = (title, shape, length, r, tip) => ({ title, high: S, art: (x, y) => contour(at(shape, x, y)) + circle(x + R * k, y + R * k, r * k) + high(x, y, S) + long(x, y + S * k, length)
    + (tip ? along(y + (R - tip / 2) * k, y + (R + tip / 2) * k, x + length * k + 9, x + length * k + 3, tip) : '') });
  // top і low — додаткові рядки розмірів над деталлю й під нею
  const cells = [[
    { title: 'Бік тулуба, 2 шт.', high: m.deep, top: 1, low: 1, art: (x, y) => contour(at(form.body, x, y)) + [0, L].map((u) => circle(x + (R + u) * k, y + R * k, HOLE / 2 * k)).join('')
      + across(x + R * k, x + (R + L) * k, y - 6, y + R * k - 8, L) + high(x, y, m.deep) + along(y, y + R * k, x + K * k + 9, x + K * k + 3, R)
      + long(x, y + m.deep * k, R + m.chest) + long(x, y + m.deep * k + 21, K) },
    band('Лапа, 4 шт.', form.leg, P, HOLE / 2), band('Шия, рейка', form.neck, m.neck, HOLE / 2), band('Хвіст, рейка', form.tail, m.tail, HOLE / 2, m.tip),
    { title: 'Проставка, рейка', high: S, art: (x, y) => sheet(x, y, m.block * k, S * k) + high(x, y, S) + long(x, y + S * k, m.block) },
  ], [
    { title: 'Бік голови, 2 шт.', high: F, top: 1, art: (x, y) => {
      const mid = y + F / 2 * k, end = x + G * k, peg = [end - m.pegX * k, mid - (E / 2 - m.pegY) * k];
      return contour([[x, y], [end, mid - E / 2 * k], [end, mid + E / 2 * k], [x, y + F * k]]) + circle(...peg, 2)
        + high(x, y, F) + along(mid - E / 2 * k, mid + E / 2 * k, end + 20, end + 3, E) + across(peg[0], end, y - 6, peg[1] - 8, m.pegX) + long(x, y + F * k, G);
    } },
    { title: 'Верх і низ, 2 шт.', high: m.inner, art: (x, y) => sheet(x, y, m.panel * k, m.inner * k) + high(x, y, m.inner) + long(x, y + m.inner * k, m.panel) },
    { title: 'Задня стінка', high: m.wall, top: 1, art: (x, y) => {
      const [w, h] = [m.inner * k, m.wall * k], port = x + w - m.port * k;
      return sheet(x, y, w, h) + circle(port, y + h / 2, PLUG / 2 * k) + [m.rise, m.wall - m.rise].map((v) => circle(x + w / 2, y + v * k, 2 * k)).join('') + high(x, y, m.wall)
        + across(port, x + w, y - 6, y + h / 2 - PLUG / 2 * k - 8, m.port) + along(y + h - m.rise * k, y + h, x + w + 9, x + w + 3, m.rise) + long(x, y + h, m.inner);
    } },
    band('Вушко, 2 шт.', form.ear, m.ear, 2, m.nib),
  ]];
  let art = '', height = 0;
  (two ? cells : [cells.flat()]).forEach((column, i) => {
    const x = left + i * (wide[0] * k + left + right);
    let y = 0;
    for (const cell of column) {
      const down = y + (cell.top ? 48 : 26);
      art += name(x, y + 14, cell.title) + cell.art(x, down);
      y = down + cell.high * k + (cell.low ? 58 : 37);
    }
    height = Math.max(height, y);
  });
  const rows = [`Отвір ${dot(HOLE)} мм у центрі заокруглення,`, `${R} мм від краю, у вушках 4 мм`];
  return plan(width, height + 44, `Креслення деталей лампи. Тулуб ${K} на ${m.deep} мм, лапи ${P} на ${S}, голова спереду ${F}, ззаду ${E}, завглибшки ${G}. Отвори під болти ${dot(HOLE)} мм`,
    art + note(left, height + 14, rows));
}

// ------------------------------------------------------------------ учителю ---

function validate(cfg) {
  const { K, P, F, G, T, S, N } = cfg;
  if ([K, P, F, G, T, S, N].some((v) => !(v > 0))) return 'Уведіть усі розміри.';
  if (T < 6 || T > 15) return 'Фанера має бути від 6 до 15 мм завтовшки.';
  if (S < 25 || S > 60 || N < 12 || N > 40) return 'Рейка має бути від 25 до 60 мм завширшки й від 12 до 40 мм завтовшки.';
  if (K > 400 || P > 320 || F > 200 || G > 200) return 'Для такої лампи ця картка замала: межа 400 мм для тулуба, 320 для лапи, 200 для голови.';
  const m = marks(cfg);
  if (m.block < 40) return `Тулуб закороткий: хоча б ${2 * S + 60} мм, інакше між шиєю та хвостом не стане проставка.`;
  if (P < 2.5 * S) return `Лапи закороткі: хоча б ${Math.ceil(2.5 * S)} мм.`;
  if (m.inner < 60 || m.wall < 40 || m.port + PLUG / 2 > (m.inner - N) / 2) return 'Голова замала: усередину має пролізти рука зі стрічкою, а в задню стінку поруч із шиєю вміститися отвір під штекер.';
  if (G < 60) return 'Голова має бути хоча б 60 мм завглибшки, інакше стрічка світитиме в очі.';
  if (4 * T + N + 14 > 120) return 'Деталі разом затовсті: болта М6 такої довжини не знайти.';
  const { x, front } = balance(cfg);
  if (front - x < 30) return 'Голова заважка для таких лап, песик клюватиме носом. Зменште голову або подовжте лапи.';
  return '';
}

/** Скільки матеріалу піде на клас і що підготувати до уроку. */
function advice(cfg, students, spare) {
  const { T, S, N, cut } = cfg, m = marks(cfg), sets = students + spare, metres = (mm) => dot((Math.ceil(mm / 100) / 10).toFixed(1));
  const list = strips(cfg), area = list.reduce((sum, [wide, long]) => sum + (wide + KERF) * long, 0) * sets / 1e6;
  return {
    summary: `Фанери ${T} мм піде ${dot((Math.ceil(area * 10) / 10).toFixed(1))} м², рейки ${S} × ${N} мм ${metres(lath(m) * sets)} м. Болтів М6 × ${m.bolt} і баранчиків по ${2 * sets}, широких шайб ${4 * sets}, стрічок USB ${sets}. Пропили й невеликий запас на торці враховано.`,
    prepare: [
      `Розпустіть лист на смуги: ${list.map(([wide, long]) => `${wide} мм завширшки, разом ${metres(long * sets)} м`).join('; ')}. ${cut === 'teacher' ? 'З них випиляйте деталі за таблицею й заокругліть кінці.' : `Кожному учневі дайте відрізки: ${cuts(cfg)} мм.`}`,
      `Рейку поміряйте штангенциркулем. Якщо вона не ${S} × ${N} мм, впишіть свої числа вище, і довжина болтів та креслення перерахуються.`,
      'Стрічку беріть готову: USB, 5 В, 1 м, самоклейну, з кнопкою на проводі. Такі споживають близько 5 Вт, тож вистачає зарядки телефона або повербанка.',
      'Лампу на 220 В у фанерну голову не ставте навіть для показу: вона гріється, а провід лежить просто на столі.',
      `Отвори ${dot(HOLE)} і ${PLUG} мм зручніше робити на свердлильному верстаті. Якщо клас до нього не допущено, просвердліть деталі самі. Крок «Просвердли отвори» учні пройдуть після вашої позначки.`,
      'Шайби беріть широкі, 18 мм: вузька вдавлюється у фанеру, і баранчик не тримає лапу.',
      'Ганчірки з лляною олією розкладіть сушитися поодинці надворі або залийте водою: зібгані вони можуть зайнятися.',
    ],
  };
}

export default {
  id: 'lampa',
  title: 'Лампа-песик',
  grade: '8–9 клас',
  material: 'фанера, USB-стрічка',
  lead: 'Шістнадцять деталей на двох болтах',
  about: 'Усередині голови світить стрічка, що живиться від USB. Шию, хвіст і лапи затиснуто на двох болтах, тому песик присідає, тягнеться й нахиляє світло туди, куди треба.',

  defaults: { K: 220, P: 180, F: 110, G: 110, T: 10, S: 40, N: 20, cut: 'pupil' },
  summary: ({ K, P, F, G, T, S, N }) => `тулуб ${K} мм, лапи ${P} мм, голова ${F} × ${F} × ${G}, фанера ${T} мм, рейка ${S} × ${N} мм`,
  sizesNote: 'Лапи й вушка такі завширшки, як рейка.',
  sizes: [['K', 'Довжина тулуба'], ['P', 'Довжина лапи'], ['F', 'Голова спереду'], ['G', 'Глибина голови'], ['T', 'Товщина фанери'], ['S', 'Ширина рейки'], ['N', 'Товщина рейки']],
  choices: [
    { key: 'cut', title: 'Деталі випилюють', options: [['pupil', 'учні'], ['teacher', 'ви, учні отримують готові']] },
  ],

  looks: [['parts', 'Деталі'], ['apart', 'Шари'], ['ready', 'Готова']],
  intro: ['apart', 'ready'],
  cover: 'ready',
  scene, steps, parts, kit, drawing, validate, advice,

  // Критерій, далі що означає 3, 2 і 1 бал
  criteria: [
    ['Деталі й отвори', 'лапи однакові, болти проходять вільно', 'одна деталь трохи крива', 'отвори не збігаються, деталі різні'],
    ['Голова', 'без щілин, усередині рівний білий колір', 'є щілина або патьоки фарби', 'голова перекошена, клей розтікся'],
    ['Рухомі частини', 'повертаються туго й тримають позу', 'одна лапа або вушко бовтається', 'голова падає, песик не стоїть'],
    ['Світло', 'стрічка рівна, провід закріплено, в очі не світить', 'стрічка десь відклеїлася', 'провід натягнутий або світло б’є в очі'],
  ],
};
