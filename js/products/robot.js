// Дерев’яний робот: два бруски, чотири кубики й шнур на вузлах.
//
// Розміри в міліметрах:
//   W ширина голови й тулуба, B висота тулуба, H висота голови, T товщина всіх деталей,
//   A довжина кубиків (руки й ноги), D діаметр очей, C товщина шнура
//   cut: 'pupil' — деталі відпилюють учні, 'teacher' — учитель дає готові
//   tie: 'yes' — краватка з фанери, 'no' — без неї

import { createScene } from '../iso.js';
import { cord, knot, fluff, wire, tube, cylinder, twistBit, forstner, brush, fretsaw, DARK, STEEL } from '../draw.js';
import { sander, handsaw, benchClamp } from './tools.js';
import { box, line, circle, across, along, name, note, plan } from './plan.js';

const KERF = 3;          // скільки деревини забирає пропил
const EYE_DEEP = 5, MOUTH_DEEP = 4;
const PAINT = { floor: '#19b8af', wall: '#0c7f7a' }, RAW = { floor: '#e2ae69', wall: '#a86f34' };

const five = (v) => Math.max(5, Math.round(v / 5) * 5);

/** Усе, що рахується з розмірів: де свердлити й скільки різати шнура. */
function marks({ W, B, H, T, A, C }) {
  return {
    hole: C + 2,                  // шнур має проходити вільно, а вузол ні
    deep: Math.round(T * .3),     // шия стільки від спини, руки й ноги стільки від переду: отвори не зустрінуться
    arm: five(B * .22),           // отвір для рук від верху тулуба
    leg: five(B * .17),           // отвір для ніг від низу
    eyeX: five(W * .28), eyeTop: five(H * .37), mouth: five(H * .25),
    cord: Math.ceil((Math.max(H + B, W + 2 * A) + 270) / 50) * 5,       // кожен із трьох шматків, см
    tie: B - 12,
  };
}

// ---------------------------------------------------------------- малюнки ---

function scene(name, cfg) {
  const { W, B, H, T, A, D, C, tie } = cfg, m = marks(cfg);
  const s = createScene();
  const { items, lines, arrows, dims } = s;
  const front = T - m.deep, dot = Math.max(1.6, D * .15);

  // Деталі стоять обличчям до нас: перед дивиться вздовж y, спина на y = 0.
  // flat: true — лежать на спині, обличчям догори, верх деталі на x = 0.
  // done — скільки вже зроблено: 0 брусок, 1 отвори, 2 очі й рот, 3 фарба.
  const hole = (face, u, v) => ({ face, at: [u, v], r: m.hole / 2 });
  const add = (id, p, size, grain, extra) => s.add(id, p, p.map((v, i) => v + size[i]), grain, extra);

  function body(p, { done = 1, dressed = false, flat = false, ...extra } = {}) {
    const w = W / 90, L = m.tie, shape = [[0, -13], [0, 13], [15, 5], [L * .78, 11], [L, 0], [L * .78, -11], [15, -5]];
    const tieOn = { face: flat ? 2 : 1, thick: 3, fill: '#a63d24', side: '#6f2412',
      shape: shape.map(([down, side]) => [flat ? 1 + down : B - 1 - down, W / 2 + side * w]) };
    return add('body', p, flat ? [B, W, T] : [W, T, B], flat ? 0 : 2, {
      holes: !done ? [] : flat ? [hole(0, W / 2, m.deep), hole(1, front, m.arm), hole(1, front, B - m.leg)]
        : [hole(2, W / 2, m.deep), hole(0, front, B - m.arm), hole(0, front, m.leg)],
      plates: dressed && tie === 'yes' ? [tieOn] : [],
      ...extra,
    });
  }

  /** looks — вигляд лівого й правого ока, якщо вони різні. */
  function head(p, { done = 1, flat = false, looks = [done, done], ...extra } = {}) {
    const eyes = [m.eyeX, W - m.eyeX].flatMap((side, i) => (looks[i] < 2 ? [] : [{
      face: flat ? 2 : 1, at: [flat ? m.eyeTop : H - m.eyeTop, side], r: D / 2, depth: EYE_DEEP,
      ...(looks[i] === 2 ? RAW : PAINT), dot: looks[i] === 3 ? dot : 0,
    }]));
    const z = flat ? H - m.mouth : m.mouth, fill = done === 3 ? PAINT.wall : '#6d4115';
    const mouth = flat ? [{ face: 2, a: [z - 1.5, 0, 0], b: [z + 1.5, W, 0] }, { face: 1, a: [z - 1.5, 0, T - MOUTH_DEEP], b: [z + 1.5, 0, T] }]
      : [{ face: 1, a: [0, 0, z - 1.5], b: [W, 0, z + 1.5] }, { face: 0, a: [0, T - MOUTH_DEEP, z - 1.5], b: [0, T, z + 1.5] }];
    return add('head', p, flat ? [H, W, T] : [W, T, H], flat ? 0 : 2, {
      holes: [...(done ? [flat ? hole(0, W / 2, m.deep) : hole(2, W / 2, m.deep)] : []), ...eyes],
      decals: done > 1 ? mouth.map((d) => ({ ...d, rel: true, fill })) : [],
      ...extra,
    });
  }

  /** Кубик. way — куди дивиться отвір: 2 вгору (рука висить), 1 на нас (нога лежить). */
  const cube = (id, p, way, { done = 1, ...extra } = {}) =>
    add(id, p, way === 2 ? [T, T, A] : [T, A, T], way, { holes: done ? [hole(way, T / 2, T / 2)] : [], ...extra });

  // Межі шнура й вузлів потрібні лише для порядку малювання, тому вони менші за самі малюнки
  const near = (p, d) => [p.map((v) => v - d), p.map((v) => v + d)];
  const rope = (id, path, extra) => s.add(id, ...[Math.min, Math.max].map((pick) => [0, 1, 2].map((i) => pick(...path.map((p) => p[i])))), 0, { draw: cord(path, C), ...extra });
  const tied = (id, p, extra) => s.add(id, ...near(p, 3), 0, { draw: knot(p, C), ...extra });
  const tuft = (id, p, r, seed, extra) => s.add(id, ...near(p, r * .45), 0, { draw: fluff(p, r, seed), ...extra });
  const oiled = { mat: 'lac', bevel: 2, done: 3 };

  /** Готовий робот сидить на столі: ноги перед тулубом, руки з боків. */
  function sitting() {
    const gap = 14, side = 12, y = T + 2, low = B - m.arm - A - 8, h = B - m.arm, mid = T / 2, c = mid + 2;
    const shade = { face: 2, rel: true, a: [gap * .4, 0, 0], b: [W, T - gap * .2, 0], fill: 'rgba(66,30,4,.34)' };
    body([0, 0, 0], { ...oiled, dressed: true, decals: [shade] });
    head([0, 0, B + gap], oiled);
    tied('neck', [W / 2, m.deep, B + gap / 2]);
    tied('crown', [W / 2, m.deep, B + gap + H + C]);
    tuft('hair', [W / 2, m.deep, B + gap + H + 19], 13, 5, { framed: true });
    cube('armR', [W + side, 2, low], 2, oiled);
    cube('armL', [-side - T, 2, low], 2, oiled);
    rope('ropeR', [[W, front, h], [W + side * .9, front + 1, h + 6], [W + side + T * .4, c + 1, h + 4], [W + side + mid, c, low + A]]);
    rope('ropeL', [[0, front, h], [-side * .9, front + 1, h + 6], [-side - T * .4, c + 1, h + 4], [-side - mid, c, low + A]]);
    tuft('cuffR', [W + side + mid, c + 6, low - 9], 9, 7);
    tuft('cuffL', [-side - mid, c + 6, low - 9], 9, 9);
    cube('legR', [W + 2, y, 0], 1, oiled);
    cube('legL', [-2 - T, y, 0], 1, oiled);
    rope('thighR', [[W, front, m.leg], [W + mid * .7, front + 1, m.leg + 2], [W + 2 + mid, T - 2, mid], [W + 2 + mid, y, mid]]);
    rope('thighL', [[0, front, m.leg], [-mid * .7, front + 1, m.leg + 2], [-2 - mid, T - 2, mid], [-2 - mid, y, mid]]);
    tuft('footR', [W + 2 + mid, y + A + 6, mid], 12, 3);
    tuft('footL', [-2 - mid, y + A + 6, mid], 12, 4);
  }

  /** Усі шість деталей у ряд на столі. */
  function row(look, dressed = false) {
    const gap = 26, step = T + gap * .7;
    head([-W - gap, 0, 0], look);
    body([0, 0, 0], { ...look, dressed });
    ['armL', 'legL', 'legR', 'armR'].forEach((id, i) => cube(id, [-W - gap + 14 + i * step, T + gap * 1.6, 0], 1, look));
  }

  /** Деталі висять довкола своїх місць. */
  function apart(look, dressed = false) {
    const lift = 46, out = 44, low = -24, z = B - m.arm - A;
    head([0, 0, B + lift], { ...look, fly: true });
    body([0, 0, 0], { ...look, dressed, fly: true });
    cube('armL', [-out - T, 2, z], 2, { ...look, fly: true });
    cube('armR', [W + out, 2, z], 2, { ...look, fly: true });
    cube('legL', [-out * .55 - T, T + lift, low], 1, { ...look, fly: true });
    cube('legR', [W + out * .55, T + lift, low], 1, { ...look, fly: true });
    s.ground = low;
  }
  const write = (item, text, size, width) => {
    const at = item.a.map((v, i) => (v + item.b[i]) / 2);
    at[1] = item.b[1];
    item.notes.push({ face: 1, at, lines: [].concat(text), size, width: (width || item.b[0] - item.a[0]) * .84 });
  };
  const pencil = { kind: 'pencil', width: 2.2 };
  /** Хрестик олівцем у точці p, a і b — напрямки рисок. */
  const cross = (p, a, b) => [a, b].forEach((d) => lines.push({ path: [-6, 6].map((n) => p.map((v, i) => v + d[i] * n)), ...pencil }));

  const draw = {
    parts() {
      apart({ done: 0 });
      const [h, b, ...cubes] = items;
      write(h, ['голова', `${W} × ${H}`], 26);
      write(b, ['тулуб', `${W} × ${B}`], 26);
      cubes.forEach((c, i) => write(c, i < 2 ? 'рука' : 'нога', 20));
      s.pad = [1, 1.2, 1.2, 1.2];
      s.alt = 'Шість деталей робота окремо: голова, тулуб, дві руки й дві ноги';
    },

    /** Ті самі деталі, вже оброблені: з них робот складається на початковій сторінці. */
    apart() {
      apart(oiled, true);
      s.pad = [1.6, 1, 1.6, 1];
      s.alt = 'Оброблені деталі робота перед складанням';
    },

    /** Крізь прозорі деталі видно, куди йдуть отвори. */
    holes() {
      const gap = 30, z = B + gap, x = -T - 52, r = m.hole / 2, aqua = '#35d6ca', sun = '#ffc873';
      const glass = (id, a, b) => s.add(id, a, b, 0, { draw: wire(a, b), framed: true });
      const pipe = (id, a, b, color) => s.add(id, a, b, 0, { draw: tube(a, b, r, color) });
      glass('head', [0, 0, z], [W, T, z + H]);
      pipe('neckHead', [W / 2, m.deep, z], [W / 2, m.deep, z + H], aqua);
      glass('body', [0, 0, 0], [W, T, B]);
      pipe('neckBody', [W / 2, m.deep, 0], [W / 2, m.deep, B], aqua);
      pipe('arms', [0, front, B - m.arm], [W, front, B - m.arm], sun);
      pipe('legs', [0, front, m.leg], [W, front, m.leg], sun);
      glass('cube', [x, 6, 0], [x + T, 6 + T, A]);
      pipe('cubes', [x + T / 2, 6 + T / 2, 0], [x + T / 2, 6 + T / 2, A], sun);
      s.label([W / 2, m.deep, z + H], [2.6, -1.4], `шия: ${m.deep} мм від спини`);
      s.label([W, front, B - m.arm], [2.6, -2.6], `руки: ${m.arm} мм від верху,|${m.deep} мм від переду`);
      s.label([W, front, m.leg], [2.6, .4], `ноги: ${m.leg} мм від низу,|${m.deep} мм від переду`);
      s.label([x + T / 2, 6 + T / 2, A], [-.6, -2.6], 'посередині');
      s.pad = [1.4, 9.4, 1.2, 1.2];
      s.alt = `Отвори крізь деталі. Шия за ${m.deep} мм від спини, руки й ноги за ${m.deep} мм від переду, тому всередині тулуба вони не зустрічаються`;
    },

    ready() {
      sitting();
      s.pad = [1.2, 1, 1.4, 1];
      s.alt = 'Готовий робот сидить: дерев’яні голова й тулуб, чотири кубики на шнурі, бірюзові очі' + (tie === 'yes' ? ', червона краватка' : '');
    },

    // ------------------------------------------------------------ заготовки ---

    mark() {
      const long = B + H + KERF + 26, y = W + 42, small = 4 * A + 3 * KERF + 22;
      s.add('bar', [0, 0, 0], [long, W, T], 0).notes.push(
        { face: 2, at: [B / 2, W / 2, T], lines: ['тулуб', `${B}`], width: B * .8, size: 25 },
        { face: 2, at: [B + KERF + H / 2, W / 2, T], lines: ['голова', `${H}`], width: H * .8, size: 25 });
      const stick = s.add('stick', [0, y, 0], [small, y + T, T], 0);
      const ring = (x, y0, y1) => lines.push({ path: [[x, y0, T], [x, y1, T], [x, y1, 0]], ...pencil });
      for (const x of [B, B + KERF, B + KERF + H]) ring(x, 0, W);
      for (let i = 0; i < 4; i++) {
        const x = i * (A + KERF);
        ring(x + A, y, y + T);
        if (i < 3) ring(x + A + KERF, y, y + T);
        stick.notes.push({ face: 2, at: [x + A / 2, y + T / 2, T], lines: [`${A}`], width: A * .7, size: 21 });
      }
      const edge = B + KERF + H;
      s.add('stock', [edge, -13, T - 6], [edge + 58, 0, T + 6], 0, { mat: 'dark' });
      s.add('blade', [edge, 0, T], [edge + 20, W * .92, T + 1.5], 1, { mat: 'steel' });
      s.label([B + KERF / 2, 0, T], [.8, -2.6], `${KERF} мм на пропил`);
      s.label([edge + 40, -6, T + 6], [1.4, -2.2], 'косинець');
      s.pad = [2.6, 2, 1.4, 1];
      s.alt = 'На широкому бруску розмічено тулуб і голову, на вузькому чотири кубики. Лінії проведено за косинцем';
    },

    kit() {
      row({ done: 0 });
      write(items[0], 'П', 46);
      write(items[1], 'П', 46);
      s.label([-W / 2 - 26, 0, H], 'top', 'П означає перед');
      s.pad = [2.8, 1.2, 1.2, 1.2];
      s.alt = 'Голова, тулуб і чотири кубики на столі. Передній бік позначено літерою П';
    },

    cut() {
      const x = B, long = B + KERF + H + 20;
      s.add('bar', [0, 0, 0], [x - .8, W, T], 0);
      s.add('rest', [x + .8, 0, 0], [long, W, T], 0);
      benchClamp(s, { edge: x - 10, long: W, mid: W * .5, top: T, foot: 34 });
      handsaw(s, { x, to: W, z: T * .42, top: T + 58 });
      lines.push({ path: [[x, W, T], [x, W, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[x, -14, T + 74], [x, W * .7, T + 74]], both: true });
      s.label([x, W, 3], [1, 3.8], 'лінія близько|до краю верстака');
      s.label([-50, W * .5, T + 40], [-.6, -2.4], 'струбцина');
      s.ground = -28;
      s.pad = [2, 1.2, 2.6, 1.6];
      s.alt = 'Брусок притиснуто струбциною до верстака, лінія розпилу біля самого краю, по ній іде ножівка';
    },

    // --------------------------------------------------------------- отвори ---

    centers() {
      const x = W + 66, far = -W - 34;
      write(head([far, 0, 0], { done: 0 }), 'П', 42);
      write(body([0, 0, 0], { done: 0 }), 'П', 42);
      cube('cube', [x, 0, 0], 2, { done: 0 });
      cross([far + W / 2, m.deep, H], [1, 0, 0], [0, 1, 0]);
      cross([W / 2, m.deep, B], [1, 0, 0], [0, 1, 0]);
      cross([W, front, B - m.arm], [0, 1, 0], [0, 0, 1]);
      cross([W, front, m.leg], [0, 1, 0], [0, 0, 1]);
      lines.push({ path: [[x, 0, A], [x + T, T, A]], ...pencil }, { path: [[x, T, A], [x + T, 0, A]], ...pencil });
      s.label([W / 2, m.deep, B], 'top', `шия: ${m.deep} мм від спини`);
      s.label([W, front, B - m.arm], [3.2, -5.4], `руки: ${m.arm} мм від верху,|${m.deep} мм від переду`);
      s.label([W, front, m.leg], [-1.2, 5.6], `ноги: ${m.leg} мм від низу,|${m.deep} мм від переду`);
      s.label([x + T / 2, T / 2, A], [1.4, -2.4], 'дві діагоналі');
      s.pad = [2.8, 3.6, 2.8, 1.2];
      s.alt = 'На голові, тулубі й кубику хрестиками позначено центри отворів';
    },

    drill() {
      const x = W / 2, y = m.deep, z = B + 12;
      s.add('board', [-34, -50, -12], [W + 34, T + 46, 0], 0, { mat: 'bench' });
      s.add('jaw1', [-16, -22, 0], [W + 16, 0, 32], 0, { mat: 'steel' });
      body([0, 0, 0], { holes: [hole(2, x, y)] });
      s.add('jaw2', [-16, T, 0], [W + 16, T + 20, 32], 0, { mat: 'steel' });
      s.add('bit', [x - 8, y - 8, z], [x + 8, y + 8, z + 52], 0, { draw: twistBit([x, y, z], 50, Math.max(m.hole / 2, 2.6)) });
      const chuck = [cylinder([x, y], z + 48, z + 58, 9, DARK), cylinder([x, y], z + 58, z + 86, 15, DARK), cylinder([x, y], z + 86, z + 106, 19, STEEL)];
      s.add('chuck', [x - 16, y - 16, z + 52], [x + 16, y + 16, z + 104], 0, { framed: true, draw: (tools) => chuck.map((part) => part(tools)).join('') });
      arrows.push({ path: [[x + 40, y, z + 64], [x + 40, y, z + 18]] });
      s.label([x, y, z + 34], [-3, -1.4], `свердло|${m.hole} мм`);
      s.label([W + 16, T + 12, 22], [1.4, 2.6], 'лещата');
      s.label([-10, T + 46, -6], [-.4, 2.2], 'дощечка під деталлю');
      s.ground = -12;
      s.pad = [1, 1.6, 3, 1.6];
      s.alt = 'Тулуб затиснуто в лещатах, під ним дощечка. Згори опускається свердло, нахилу немає';
    },

    face() {
      const x = m.eyeTop, y = m.eyeX, z = T + 16, r = D / 2;
      head([0, 0, 0], { done: 2, flat: true, looks: [0, 2] });
      cross([x, y, T], [1, 0, 0], [0, 1, 0]);
      s.add('bit', [x - r, y - r, z], [x + r, y + r, z + 70], 0, { framed: true, draw: D > 12 ? forstner([x, y, z], 66, r) : twistBit([x, y, z], 60, r) });
      arrows.push({ path: [[x + r + 20, y - r, z + 58], [x + r + 20, y - r, z + 16]] });
      dims.push({ from: [0, W, 0], to: [m.eyeTop, W, 0], out: [0, 1, 0], text: m.eyeTop });
      dims.push({ from: [H - m.mouth, W, 0], to: [H, W, 0], out: [0, 1, 0], text: m.mouth });
      dims.push({ from: [H, W - m.eyeX, 0], to: [H, W, 0], out: [1, 0, 0], text: m.eyeX });
      s.label([m.eyeTop, W - m.eyeX, T - 2], [-3.4, -4.6], `око ${D} мм,|углиб ${EYE_DEEP} мм`);
      s.label([H - m.mouth, W * .2, T], [3.4, -3], `рот: пропил|${MOUTH_DEEP} мм углиб`);
      s.pad = [1, 4.6, 2.6, 3];
      s.alt = 'Голова лежить обличчям догори. Одне око вже висвердлено, над другим свердло, ближче до підборіддя пропиляно рот';
    },

    // -------------------------------------------------------------- обробка ---

    sand() {
      const w = Math.min(60, W * .7), x = W * .1;
      head([-W - 40, 0, 0], { done: 2, bevel: 2.4 });
      body([0, 0, 0], { bevel: 2.4 });
      cube('cube', [W + 50, 6, 0], 1, { bevel: 2.4 });
      sander(s, x, -2, B, w, T + 4);
      arrows.push({ path: [[x + w * .2, T / 2, B + 44], [x + w, T / 2, B + 44]], both: true });
      s.label([W, 0, B], [2, -2.4], 'фаска 2 мм|на кожному ребрі');
      s.pad = [2, 3.4, 1.4, 1.2];
      s.alt = 'Голова, тулуб і кубик зі знятими фасками. По тулубу водять бруском зі шліфувальним папером';
    },

    paint() {
      const jar = [H * .62, -64], at = [m.eyeTop + 2, m.eyeX + 2, T - 2];
      head([0, 0, 0], { done: 3, flat: true, looks: [2, 3], bevel: 2 });
      s.add('drop', at, [at[0] + 40, at[1] + 1, T + 80], 0, { draw: brush(at, [.2, -.5, .9], PAINT.floor) });
      const tin = [cylinder(jar, 0, 32, 19, ['#f4f7fb', '#c9d3e2', '#eef2f7', '#4b5a72']), cylinder(jar, 31, 32, 15.5, [PAINT.wall, PAINT.wall, PAINT.floor, '#0c5f5b'])];
      s.add('tin', [jar[0] - 20, jar[1] - 20, 0], [jar[0] + 20, jar[1] + 20, 36], 0, { framed: true, draw: (tools) => tin.map((part) => part(tools)).join('') });
      s.label([H - m.mouth, W * .5, T], [2.4, 5.4], 'зайве зітре|шліфувальний папір');
      s.pad = [3.6, 1.4, 2.6, 1.4];
      s.alt = 'Очі й рот фарбують бірюзовим, у готовому оці чорна зіниця. Поруч баночка з фарбою';
    },

    tie() {
      const L = m.tie, w = W / 90, sheet = [L + 56, 74], mid = sheet[1] / 2, at = (down, side) => [22 + down, mid + side * w, 3];
      const shape = [[0, -13], [0, 13], [15, 5], [L * .78, 11], [L, 0], [L * .78, -11], [15, -5]].map((p) => at(...p)), p = at(L * .4, 7.4);
      s.add('table', [-20, -14, -14], [sheet[0] * .34, sheet[1] + 14, 0], 1, { mat: 'bench' });
      s.add('sheet', [0, 0, 0], [sheet[0], sheet[1], 3], 0, { mat: 'ply', fly: true });
      lines.push({ path: [...shape, shape[0]], ...pencil }, { path: [[0, mid + 13 * w, 3], shape[1], shape[2], p], kind: 'cut', width: 2.8 });
      s.add('saw', [p[0] - 1, p[1] - 132, 3.1], [p[0] + 1, p[1], 80], 0, { framed: true, draw: fretsaw([p[0], p[1]], -52, 74) });
      arrows.push({ path: [[p[0] - 16, p[1] + 10, 62], [p[0] - 16, p[1] + 10, 24]], both: true });
      dims.push({ from: [22, sheet[1], 0], to: [22 + L, sheet[1], 0], out: [0, 1, 0], text: L });
      s.label([sheet[0], 20, 1.5], [1, -2.6], 'фанера 3 мм');
      s.ground = -14;
      s.pad = [1, 1.4, 3.4, 1.4];
      s.alt = 'На фанері намальовано краватку, її випилюють лобзиком по контуру';
    },

    oil() {
      row(oiled, true);
      const x = W * .3, rag = [[-26, 2, 1], [-18, 32, 1], [-2, 36, 2], [10, 38, 0], [26, 24, 3], [22, 4, 2], [8, 0, 14], [-6, 4, 19], [-20, 8, 11]], fold = [[-14, 12, 12], [-2, 24, 6], [14, 20, 7]];
      s.add('rag', [x - 24, 2, B + .1], [x + 26, T - 2, B + 18], 0, { draw: ({ at, polygon, stroke, print }) => {
        const put = (list) => list.map(([a, b, c]) => at([x + a, b, B + c])), line = print ? '#000' : '#5d6c86';
        return `<path d="${polygon(put(rag))}" fill="${print ? '#eee' : '#e9eef7'}" stroke="${line}" stroke-width="1.2" stroke-linejoin="round"/>` + stroke(put(fold), print ? '#666' : '#8b99b2', 1.4);
      } });
      s.label([x + 8, 6, B + 14], [1.2, -2.2], 'ганчірка|з олією');
      s.pad = [2.4, 1.2, 1.4, 1.2];
      s.alt = 'Усі деталі розкладено, ганчіркою їх укривають олією';
    },

    // -------------------------------------------------------------- складання ---

    cords() {
      const L = 190, wave = (y, seed) => Array.from({ length: 7 }, (_, i) => [i * L / 6, y + Math.sin(i * 1.6 + seed) * 6, 1]);
      [0, 34, 68].forEach((y, n) => {
        const path = wave(y, n), thick = C * 1.25;
        const tape = (from, to) => ({ at, stroke, print, k }) => stroke([at(from), at(from.map((v, i) => v + (to[i] - v) * .4))], print ? '#999' : '#f0c06a', Math.max(thick * k, 2.4) + 2.4);
        const ends = [tape(path[0], path[1]), tape(path[6], path[5])], line = cord(path, thick);
        s.add('cord' + n, [0, y - 7, 0], [L, y + 7, .1], 0, { framed: true, draw: (tools) => line(tools) + ends.map((end) => end(tools)).join('') });
      });
      dims.push({ from: [0, 82, 0], to: [L, 82, 0], out: [0, 1, 0], text: `${m.cord} см` });
      const c = [L + 46, -2, 0], p = [c[0] + T / 2, c[1] + A + 4, T / 2];
      cube('cube', c, 1, oiled);
      rope('tail', [p, [p[0] + 3, p[1] + 14, p[2] - 5], [p[0] - 4, p[1] + 26, p[2] - 14], [p[0] + 2, p[1] + 38, 1]]);
      tied('knot', p);
      s.label([0, 0, 1], [1.4, -2.2], 'малярна стрічка');
      s.label(p, [2.4, 3.8], 'вузол більший|за отвір');
      s.pad = [2.4, 1.4, 2.8, 2.6];
      s.alt = `Три шматки шнура по ${m.cord} см, кінці обмотано стрічкою. Вузол не проходить в отвір кубика`;
    },

    neck() {
      const base = 40, gap = 46, x = W / 2, y = m.deep, low = base + B, high = low + gap, top = high + H;
      body([0, 0, base], { ...oiled, dressed: true });
      head([0, 0, high], { ...oiled, fly: true });
      rope('mid', [[x, y, low], [x + 1, y, low + gap / 2], [x, y, high]]);
      tied('neck', [x, y, low + C]);
      rope('top', [[x, y, top], [x + 1, y, top + 16], [x + 8, y, top + 30]]);
      tied('last', [x, y, top + C], { framed: true });
      rope('tail', [[x, y, base], [x - 1, y, base - 32], [x + 6, y + 12, 1], [x + 14, y + 34, 1]], { framed: true });
      tied('first', [x - 1, y, base - 33]);
      for (const side of [8, W - 8]) arrows.push({ path: [[side, T, high - 6], [side, T, low + 12]] });
      s.label([x, y, top + C], [-2.6, -.8], 'третій вузол');
      s.label([x, y, low + C], [5.6, -1.6], 'другий вузол: шия');
      s.label([x - 1, y, base - 33], [3.4, 1.6], 'перший вузол');
      s.ground = 0;
      s.pad = [2.4, 5, 2, 3];
      s.alt = 'Шнур іде знизу крізь тулуб і голову. На ньому три вузли: під тулубом, між деталями й над головою';
    },

    arms() {
      const gap = 14, free = 30, x = H + gap, y = W / 2, c = x + m.arm, mid = T / 2;
      head([0, 0, 0], { ...oiled, flat: true });
      body([x, 0, 0], { ...oiled, flat: true, dressed: true });
      tied('neck', [H + gap / 2, y, m.deep]);
      tied('crown', [-C, y, m.deep]);
      tuft('hair', [-20, y, m.deep], 13, 5, { framed: true });
      for (const [id, side, from] of [['armL', 1, W], ['armR', -1, 0]]) {
        const near1 = from + side * free, far = near1 + side * A;
        cube(id, [c - mid, Math.min(near1, far), 0], 1, oiled);
        rope('rope' + id, [[c, from, front], [c, from + side * free * .5, front - 6], [c, near1, mid]]);
        tied('knot' + id, [c, far + side * C, mid]);
        rope('end' + id, [[c, far + side * C, mid], [c + 3, far + side * 18, mid * .5], [c - 2, far + side * 40, 1]], { framed: true });
      }
      dims.push({ from: [c + mid, W, 0], to: [c + mid, W + free, 0], out: [1, 0, 0], text: `${free / 10} см` });
      s.label([c, W + free + A + C, mid], [2.2, 3], 'вузол');
      s.pad = [1.2, 1.4, 2.4, 2.4];
      s.alt = 'Робот лежить обличчям догори. Шнур пройшов крізь верхній отвір тулуба, з обох боків на ньому кубики й вузли';
    },

    legs() {
      sitting();
      s.label([W + 2 + T / 2, T + 2 + A + 8, T / 2], [2.2, 3.2], 'кінці розпушено');
      s.label([-2 - T / 2, T + 2, T], [-1.4, -4.2], 'ноги перед|тулубом');
      s.pad = [1.2, 2, 2.6, 2.4];
      s.alt = 'Робот сидить: ноги лежать перед тулубом, кінці шнура розпушено';
    },
  };

  (draw[name] || draw.ready)();
  return s;
}

// ------------------------------------------------------------------- кроки ---

function steps(cfg) {
  const { B, H, A, D, cut, tie } = cfg, m = marks(cfg), dressed = tie === 'yes';
  const all = {
    mark: {
      stage: 'Заготовки', title: 'Розміть деталі',
      text: [
        `На широкому бруску відміряй тулуб, ${B} мм, і голову, ${H} мм. На вузькому чотири кубики по ${A} мм: це руки й ноги.`,
        `Між деталями лишай ${KERF} мм, стільки деревини забере пропил. Кожну лінію проведи за косинцем на всіх чотирьох боках: по ній піде ножівка.`,
      ],
      checks: ['Лінії зійшлися на всіх боках', `Між деталями є ${KERF} мм`],
      teacher: { text: 'Розмітку перевірено' },
    },
    cut: {
      stage: 'Заготовки', title: 'Відпиляй деталі',
      text: [
        'Притисни брусок струбциною так, щоб лінія була біля самого краю верстака: тоді брусок не дрижить.',
        'Почни пропил кількома легкими рухами на себе, далі пиляй на всю довжину полотна. Поглядай на лінію і згори, і збоку.',
        'Наприкінці пиляй повільно й притримай відрізок, щоб він не відколовся.',
      ],
      warn: 'Вільну руку тримай далі від полотна. Тирсу змітай щіткою, не здувай.',
      checks: ['Є всі шість деталей', 'Кожна стоїть рівно й не хитається'],
    },
    kit: {
      stage: 'Заготовки', title: 'Перевір комплект',
      text: [
        'Розклади деталі: голова, тулуб і чотири кубики. Розміри звір на вкладці «Креслення».',
        'Вибери найгарніший бік голови й тулуба. Це буде перед, познач його олівцем літерою П.',
      ],
      checks: ['Є всі шість деталей', 'Перед голови й тулуба позначено'],
    },
    centers: {
      stage: 'Отвори', title: 'Познач центри отворів',
      text: [
        ...(cut === 'teacher' ? [] : ['Вибери найгарніший бік голови й тулуба. Це буде перед, познач його літерою П.']),
        `Шия: зверху й знизу на голові та тулубі, посередині ширини, ${m.deep} мм від спини.`,
        `Руки й ноги: на обох боках тулуба, ${m.deep} мм від переду. Руки за ${m.arm} мм від верху, ноги за ${m.leg} мм від низу.`,
        'Кубики: проведи на торці дві діагоналі, центр там, де вони перетнулися. Кожен центр наколи шилом, щоб свердло не з’їхало.',
      ],
      checks: ['Шия ближче до спини, руки й ноги ближче до переду', 'Усі центри наколото шилом'],
      teacher: { text: 'Центри перевірено' },
    },
    drill: {
      stage: 'Отвори', title: 'Просвердли отвори',
      text: [
        `Свердло ${m.hole} мм. Під деталь поклади непотрібну дощечку, а саму деталь затисни в лещатах.`,
        'Тулуб і голову свердли з двох боків, щоразу трохи далі середини: отвори зустрінуться. Кубики свердли наскрізь.',
        'Часто піднімай свердло, щоб вийшла стружка.',
      ],
      warn: 'Надягни окуляри, застебни рукави, сховай волосся. Рукавиць не надягай: свердло може їх намотати. Деталь у руці не тримай.',
      teacher: { text: 'Деталь затиснуто, свердло закріплено', first: true },
      checks: ['Шнур проходить крізь кожен отвір', 'Отвори всередині тулуба не перетнулися'],
    },
    face: {
      stage: 'Отвори', title: 'Зроби очі й рот',
      text: [
        `Поклади голову обличчям догори. Центри очей за ${m.eyeX} мм від боків і ${m.eyeTop} мм від верху. ${D > 12 ? `Свердло Форстнера ${D} мм` : `Свердло ${D} мм`}, углиб ${EYE_DEEP} мм.`,
        `Рот: проведи лінію за ${m.mouth} мм від низу й притисни вздовж неї рівну рейку. Веди ножівку по рейці, доки пропил не стане ${MOUTH_DEEP} мм завглибшки.`,
      ],
      checks: ['Очі на одній висоті й однаково глибокі', 'Рот рівний'],
    },
    sand: {
      stage: 'Обробка', title: 'Зніми фаски й відшліфуй',
      text: [
        'Тримай брусок зі шліфувальним папером 80 під кутом 45° і проведи ним по кожному ребру, доки не з’явиться рівна смужка 2 мм. Це фаска.',
        'Потім відшліфуй усі боки вздовж волокон: спершу зерном 120, далі 180. Ліній олівця не має лишитися.',
      ],
      checks: ['Гострих ребер немає', 'Боки гладенькі, олівця не видно'],
    },
    paint: {
      stage: 'Обробка', title: 'Пофарбуй очі й рот',
      text: [
        'Зафарбуй акрилом дно очей і пропил рота. Фарба вилізла за край? Нічого страшного.',
        'Коли висохне, пройди обличчя зерном 180. Зайве зітреться, а в заглибинах колір лишиться. Тоді постав чорні зіниці.',
      ],
      checks: ['Фарба лишилася тільки в очах і роті', 'Зіниці дивляться в один бік'],
      pause: dressed ? 'Поки фарба сохне, виріж краватку: це наступний крок.' : 'Скільки сохне фарба, дивись на банці.',
    },
    tie: {
      stage: 'Обробка', title: 'Виріж краватку',
      text: [
        `Намалюй краватку на фанері 3 мм, завдовжки ${m.tie} мм. Випиляй лобзиком: рама ходить угору-вниз на місці, а повертаєш фанеру.`,
        'Зачисть краї, пофарбуй. Приклей ПВА посередині тулуба, під самим верхом, і притисни на 20 хвилин.',
      ],
      checks: ['Краї краватки гладенькі', 'Краватка приклеєна рівно'],
    },
    oil: {
      stage: 'Обробка', title: 'Покрий олією або воском',
      text: [
        'Змети пил. Ганчіркою нанеси тонкий шар уздовж волокон, а за 10 хвилин зітри зайве сухою.',
        'В отвори не лий: шнур забрудниться.',
      ],
      warn: 'Ганчірку з олією не бгай і не кидай у смітник, вона може загорітися сама. Віддай її вчителю.',
      checks: ['Покрито всі шість деталей', 'Зайве зітерто, блискучих плям немає'],
      pause: 'Складатимеш на іншому уроці, коли поверхня висохне.',
    },
    cords: {
      stage: 'Складання', title: 'Наріж шнур',
      text: [
        `Відріж три шматки по ${m.cord} см. Кінці туго обмотай малярною стрічкою, щоб вони не розтріпалися й легко пройшли в отвір.`,
        'Зав’яжи на кінці одного шматка простий вузол: зроби петлю, просунь у неї кінець і затягни. Прикладай до отвору: вузол не має пролізти. Пролазить? В’яжи подвійний.',
      ],
      checks: ['Є три однакові шматки', 'Вузол не пролазить в отвір'],
    },
    neck: {
      stage: 'Складання', title: 'З’єднай голову й тулуб',
      text: [
        'Зав’яжи вузол за 4 см від кінця. Просунь шнур знизу крізь тулуб, натягни й зав’яжи другий вузол над самим тулубом: це шия.',
        'Надягни голову й зав’яжи третій вузол згори. Перш ніж затягнути, підсунь його до дерева шилом або олівцем.',
      ],
      checks: [dressed ? 'Очі й краватка дивляться в один бік' : 'Очі дивляться вперед', 'Голова тримається й не бовтається'],
    },
    arms: {
      stage: 'Складання', title: 'Прив’яжи руки',
      text: [
        'Просунь другий шматок крізь верхній отвір тулуба й вирівняй кінці.',
        'З кожного боку надягни кубик, лиши між ним і тулубом 3 см шнура й зав’яжи вузол.',
      ],
      checks: ['Руки висять на однаковій висоті', 'Вузли тугі'],
    },
    legs: {
      stage: 'Складання', title: 'Прив’яжи ноги й посади робота',
      text: [
        'Третій шматок просунь крізь нижній отвір і так само прив’яжи ноги.',
        'Посади робота, поклавши ноги перед тулубом. Падає? Пересунь вузли: коротший шнур тримає міцніше.',
        'Зніми стрічку, підріж кінці до 3 см і розпуши їх.',
      ],
      checks: ['Робот сидить сам', 'Кінці розпушено, вони однакові'],
    },
    final: {
      stage: 'Складання', title: 'Оціни свою роботу', rating: true, checks: [],
      text: ['Постав собі бали за кожним критерієм і покажи робота. Оцінку ставить учитель.'],
    },
  };
  const order = [...(cut === 'teacher' ? ['kit'] : ['mark', 'cut']), 'centers', 'drill', 'face', 'sand', 'paint',
    ...(dressed ? ['tie'] : []), 'oil', 'cords', 'neck', 'arms', 'legs', 'final'];
  return order.map((id) => ({ id, ...all[id] }));
}

// -------------------------------------------------------- деталі й креслення ---

function parts(cfg) {
  const { W, B, H, T, A, C, tie } = cfg, m = marks(cfg);
  return [
    { name: 'Тулуб', count: 1, size: `${W} × ${B} × ${T}` },
    { name: 'Голова', count: 1, size: `${W} × ${H} × ${T}` },
    { name: 'Рука, нога', count: 4, size: `${T} × ${T} × ${A}` },
    { name: `Шнур ${C} мм`, count: 3, size: m.cord * 10 },
    ...(tie === 'yes' ? [{ name: 'Краватка, фанера 3 мм', count: 1, size: `${Math.round(26 * W / 90)} × ${m.tie}` }] : []),
  ];
}

function kit(cfg) {
  const { D, C, cut, tie } = cfg, m = marks(cfg), saws = cut === 'pupil', dressed = tie === 'yes';
  return [
    ['Інструменти', ['олівець, лінійка, косинець', 'ножівка з дрібним зубом, струбцина', 'шило', `свердло ${m.hole} мм, лещата`,
      D > 12 ? `свердло Форстнера ${D} мм` : `свердло ${D} мм`, ...(dressed ? ['лобзик'] : []), 'брусок для шліфування', 'тонкий пензель', 'захисні окуляри']],
    ['Матеріали', [saws ? 'два бруски, розміри в таблиці' : 'готові деталі за таблицею', `бавовняний шнур ${C} мм`, ...(dressed ? ['фанера 3 мм, клей ПВА'] : []),
      'акрилова фарба: кольорова й чорна', 'шліфувальний папір: зерно 80, 120, 180', 'олія або віск, дві ганчірки', 'малярна стрічка']],
  ];
}

/** Креслення: голова й тулуб спереду, тулуб збоку, вигляд зверху, кубик. Пунктиром ідуть отвори всередині. */
function drawing(cfg, width) {
  const { W, B, H, T, A, D } = cfg, m = marks(cfg), front = T - m.deep;
  const left = 46, middle = 92, right = 48;
  const k = Math.min((width - left - middle - right) / (W + T), 2);
  const [w, h, b, t, a, r] = [W, H, B, T, A, m.hole / 2].map((v) => v * k);
  const x0 = (width - (left + middle + right + w + t)) / 2 + left, x1 = x0 + w + middle, far = x0 + w + 26, from = x0 + w + 4;
  const y0 = 50, y1 = y0 + h + 60, y2 = y1 + b + 78, height = y2 + t + 30;
  const down = (x, ya, yb) => line(x - r, ya, x - r, yb, 'hidden') + line(x + r, ya, x + r, yb, 'hidden');
  const over = (y) => line(x0, y - r, x0 + w, y - r, 'hidden') + line(x0, y + r, x0 + w, y + r, 'hidden');

  const eyes = [m.eyeX, W - m.eyeX].map((x) => circle(x0 + x * k, y0 + m.eyeTop * k, D / 2 * k)).join('');
  const head = name(x0, y0 - 36, 'Голова') + box(x0, y0, w, h) + eyes + line(x0, y0 + h - m.mouth * k, x0 + w, y0 + h - m.mouth * k) + down(x0 + w / 2, y0, y0 + h)
    + across(x0, x0 + m.eyeX * k, y0 - 14, y0 - 3, m.eyeX) + along(y0, y0 + h, x0 - 22, x0 - 3, H)
    + along(y0, y0 + m.eyeTop * k, far, from, m.eyeTop) + along(y0 + h - m.mouth * k, y0 + h, far, from, m.mouth);
  const body = name(x0, y1 - 9, 'Тулуб') + box(x0, y1, w, b) + down(x0 + w / 2, y1, y1 + b) + over(y1 + m.arm * k) + over(y1 + b - m.leg * k)
    + along(y1, y1 + b, x0 - 22, x0 - 3, B) + across(x0, x0 + w, y1 + b + 28, y1 + b + 3, W)
    + along(y1, y1 + m.arm * k, far, from, m.arm) + along(y1 + b - m.leg * k, y1 + b, far, from, m.leg);
  const side = name(x1, y1 - 9, 'Збоку') + box(x1, y1, t, b) + down(x1 + m.deep * k, y1, y1 + b)
    + circle(x1 + front * k, y1 + m.arm * k, r) + circle(x1 + front * k, y1 + b - m.leg * k, r) + across(x1 + front * k, x1 + t, y1 + b + 28, y1 + b + 3, m.deep);
  const above = name(x0, y2 - 9, 'Зверху') + box(x0, y2, w, t) + circle(x0 + w / 2, y2 + m.deep * k, r) + name(x0, y2 + t + 19, 'тут перед')
    + along(y2, y2 + m.deep * k, far, from, m.deep) + along(y2, y2 + t, x0 - 22, x0 - 3, T);
  const cube = name(x1, y0 - 9, 'Кубик') + box(x1, y0, t, a) + down(x1 + t / 2, y0, y0 + a)
    + across(x1, x1 + t, y0 + a + 28, y0 + a + 3, T) + along(y0, y0 + a, x1 + t + 30, x1 + t + 3, A);

  return plan(width, height, `Креслення. Голова ${W} на ${H} мм, тулуб ${W} на ${B}, товщина ${T}, кубики ${T} на ${T} на ${A}. Отвори ${m.hole} мм`,
    head + cube + body + side + above + note(x1 - 22, y2 + 15, [`отвори ${m.hole} мм`, `очі ${D} мм`]));
}

// ------------------------------------------------------------------ учителю ---

function validate(cfg) {
  const { W, B, H, T, A, D, C } = cfg;
  if ([W, B, H, T, A, D, C].some((v) => !(v > 0))) return 'Уведіть усі розміри.';
  if (C < 2 || C > 8) return 'Шнур має бути від 2 до 8 мм завтовшки.';
  if (W > 200 || B > 250 || H > 200 || T > 80 || A > 120) return 'Для такого робота ця картка замала: межа 200 × 250 мм, товщина 80 мм.';
  const m = marks(cfg), wall = T - 2 * m.deep - m.hole, least = Math.ceil((m.hole + 4) / .4);
  if (wall < 3 || m.deep - m.hole / 2 < 3) return `Для шнура ${C} мм деталі мають бути товщі, хоча б ${least} мм: інакше отвори зустрінуться всередині.`;
  if (W < 50 || B < 50 || H < 45) return 'Голова й тулуб замалі: хоча б 50 мм завширшки, тулуб 50 мм, голова 45 мм заввишки.';
  if (A < 20) return 'Кубики мають бути хоча б 20 мм завдовжки.';
  if (D < 6 || D > Math.min(W * .4, H * .45)) return `Око має бути від 6 до ${Math.floor(Math.min(W * .4, H * .45))} мм.`;
  if (T < EYE_DEEP + 10) return 'Деталі затонкі для очей.';
  return '';
}

/** Скільки матеріалу піде на клас і що підготувати до уроку. */
function advice(cfg, students, spare) {
  const { W, B, H, T, A, C, cut, tie } = cfg, m = marks(cfg), sets = students + spare;
  const metres = (mm) => (Math.ceil(mm / 100) / 10).toFixed(1).replace('.', ',');
  const wide = sets * (B + H + 2 * KERF + 20), thin = sets * (4 * (A + KERF) + 20), deepest = Math.max(B, H);
  return {
    summary: `Бруска ${W} × ${T} мм піде ${metres(wide)} м, бруска ${T} × ${T} мм ${metres(thin)} м, шнура ${metres(sets * 3 * m.cord * 10)} м. Пропили й невеликий запас на торці враховано.`,
    prepare: [
      ...(cut === 'teacher' ? ['Деталі відпиляйте рівно під 90°: на кривому торці робот не сидітиме.']
        : [`Наріжте кожному по два бруски: ${B + H + 2 * KERF + 20} мм широкого й ${4 * (A + KERF) + 20} мм вузького. Беріть сухі, без сучків.`]),
      ...(deepest > 50 ? [`Отвір у найвищій деталі ${deepest} мм завдовжки, а звичайне свердло ${m.hole} мм стільки не бере. Тому в картці свердлять із двох боків. З довгим свердлом можна наскрізь.`] : []),
      'Перший тулуб просвердліть самі й покажіть у розрізі або на просвіт, що шия проходить позаду отворів для рук і ніг.',
      'Якщо клас до свердлильного верстата не допущено, просвердліть деталі самі. Крок «Просвердли отвори» учні пройдуть після вашої позначки.',
      `Шнур краще бавовняний: його кінці гарно розпушуються. Інша товщина? Впишіть її вище, і отвори перерахуються${C === 4 ? '' : `: зараз ${m.hole} мм`}.`,
      ...(tie === 'yes' ? ['На краватки підуть обрізки фанери 3 мм. Молодшим класам дайте готовий шаблон.'] : []),
      'Ганчірки з лляною олією розкладіть сушитися поодинці надворі або залийте водою: зібгані вони можуть зайнятися.',
    ],
  };
}

export default {
  id: 'robot',
  title: 'Дерев’яний робот',
  grade: '5–7 клас',
  material: 'дерево, шнур',
  lead: 'Шість деталей на трьох шнурках',
  about: 'Голова, тулуб і чотири кубики тримаються на шнурі з вузлами, тому робот сидить, киває й махає руками. Очі висвердлюєш, рот пропилюєш, а фарба лишається тільки в заглибинах.',

  defaults: { W: 90, B: 90, H: 80, T: 40, A: 40, D: 20, C: 4, cut: 'pupil', tie: 'yes' },
  summary: ({ W, B, H, T, A, C }) => `голова ${W} × ${H}, тулуб ${W} × ${B}, товщина ${T} мм, кубики ${A} мм, шнур ${C} мм`,
  sizesNote: 'Ширина й товщина в голови й тулуба однакові.',
  sizes: [['W', 'Ширина'], ['B', 'Висота тулуба'], ['H', 'Висота голови'], ['T', 'Товщина'], ['A', 'Довжина кубика'], ['D', 'Діаметр ока'], ['C', 'Товщина шнура']],
  choices: [
    { key: 'cut', title: 'Деталі відпилюють', options: [['pupil', 'учні'], ['teacher', 'ви, учні отримують готові']] },
    { key: 'tie', title: 'Краватка', options: [['yes', 'з фанери, лобзиком'], ['no', 'без краватки']] },
  ],

  looks: [['parts', 'Деталі'], ['holes', 'Отвори'], ['ready', 'Готовий']],
  intro: ['apart', 'ready'],
  cover: 'ready',
  scene, steps, parts, kit, drawing, validate, advice,

  // Критерій, далі що означає 3, 2 і 1 бал
  criteria: [
    ['Деталі', 'розміри точні, торці рівні', 'одна деталь трохи крива', 'кілька деталей різних розмірів'],
    ['Отвори', 'по центру, шнур іде вільно', 'один отвір з’їхав', 'отвори криві або перетнулися'],
    ['Обробка', 'гладенько, фаски рівні, фарба лише в очах і роті', 'є подряпини або плями фарби', 'багато нерівностей'],
    ['Складання', 'робот сидить сам, вузли тугі', 'один вузол слабкий', 'робот падає або розсипається'],
  ],
};
