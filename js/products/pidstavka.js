// Підставка для телефона: дві дощечки, складені навхрест у півдерева, без клею й шурупів.
//
// Спинка стоїть похило. Полиця спереду тримає телефон, а ззаду спускається до столу й стає ніжкою.
// У кожній дощечці паз до середини: завширшки як товщина дошки, завдовжки в половину ширини.
//
// Складену підставку рахуємо й малюємо прямою: спинка вздовж z, полиця вздовж y, нуль у задньому нижньому
// ребрі спинки. Потім усе нахиляє scene.hinge, і кінець полиці лягає на стіл.

import { createScene, turn } from '../iso.js';
import { burner, cord, WIRE } from '../draw.js';
import { sander, handsaw, benchClamp, drillBit, vise, rag } from './tools.js';
import { line, circle, across, along, contour, name, note, plan } from './plan.js';
import { dot, five, arc, curve, put, rect } from './shapes.js';
import { KERF, OILED, pencil, metres, SAW, DRILL, CLAMP, RAGS } from './servetnytsia/shared.js';

const LOW = 55;                  // від столу до полиці: тут згинається кабель
const LEDGE = 35;                // на скільки полиця виступає вперед
const PORT = 18;                 // отвір під штекер
const ARCH = 30, AXIS = 20;      // арка для кабелю: ширина й висота центра
const TURN = Math.PI / 2;

/** Усе, що рахується з розмірів. */
function marks({ F, S, T, L }) {
  const H = five(LOW + T + F * .95), B = LEDGE + T + L, tilt = Math.atan2(LOW, L), half = S / 2;
  const drill = [6, 8, 10, 12, 14, 16, 18, 20, 22].filter((d) => d <= T - 2).at(-1);
  return {
    H, B, half, tilt,                       // спинка, полиця, довжина паза
    angle: 90 - Math.round(tilt * 180 / Math.PI),
    drill, end: half - drill / 2,           // отвір у кінці паза: свердло й відстань від кромки до центра
    port: LEDGE - PORT / 2,                 // від переднього краю полиці до центра отвору під кабель
    plank: Math.ceil((H + B + 2 * KERF + 20) / 10) * 10,
  };
}

/** Спинка: u — упоперек, v — від низу догори. Полиця: v — від переднього краю до кінця ніжки. Пази відкриті там, де u = 0. */
const board = (S, H, T) => [[0, 0], [S / 2 - ARCH / 2, 0], ...arc(S / 2, AXIS, ARCH / 2, 180, 0, 14), [S / 2 + ARCH / 2, 0], [S, 0], [S, H], [0, H],
  [0, LOW + T], [S / 2, LOW + T], [S / 2, LOW], [0, LOW]];
const shelf = (S, B, T) => [[0, 0], [S, 0], [S, B], [0, B], [0, LEDGE + T], [S / 2, LEDGE + T], [S / 2, LEDGE], [0, LEDGE]];

/** Дерево для випалювання. Точки в частках висоти, [0, 0] — між коренями. */
const TREE = (() => {
  const both = (list) => list.flatMap((path) => [path, path.map(([u, v]) => [-u, v])]);
  const curl = (x, y, r, from, way) => Array.from({ length: 15 }, (_, i) => { const t = from + way * i * .42, q = r * (1 - i / 17); return [x + q * Math.cos(t), y + q * Math.sin(t)]; });
  const crown = Array.from({ length: 67 }, (_, i) => { const t = i / 66 * 2 * Math.PI, r = .93 + .09 * Math.abs(Math.sin(t * 5.5)); return [.4 * r * Math.sin(t), .69 - .3 * r * Math.cos(t)]; });
  return [
    ...both([
      curve([[.3, .02], [.2, .05], [.1, .09], [.06, .2], [.055, .34], [.1, .46]], 5),
      curve([[.17, 0], [.09, .02], [.03, .08]], 5),
    ]),
    curve([[-.015, .1], [.01, .24], [-.01, .38], [0, .5]], 5),
    crown,
    ...both([
      [...curve([[.055, .36], [.1, .5], [.17, .55]], 4), ...curl(.21, .6, .06, -2.2, 1)],
      [...curve([[.03, .4], [.05, .58], [.08, .66]], 4), ...curl(.15, .75, .07, -2.4, 1)],
    ]),
    [...curve([[0, .5], [-.01, .68], [-.02, .76]], 4), ...curl(.01, .87, .055, -2.3, 1)],
  ];
})();
const BURNT = '#4d230a';

// ---------------------------------------------------------------- малюнки ---

function scene(name, cfg) {
  const { F, S, T, L } = cfg, m = marks(cfg), { H, B, half, end, port } = m;
  const s = createScene(), { lines, arrows, dims } = s, mid = S / 2, hinge = { angle: m.tilt, y: 0, z: 0 };
  const tip = (x, y, z) => turn([x, y, z], hinge);              // точка складеної підставки на її справжньому місці

  /** Дерево на спинці. to переводить точки спинки в точки сцени, ready — скільки ліній уже випалено. */
  const tree = (to, ready = TREE.length) => {
    const free = H - LOW - T, high = Math.min(free * .8, S * .98), from = LOW + T + (free - high) * .46;
    return TREE.map((path, i) => ({ path: path.map(([u, v]) => to(mid + u * high, from + v * high)), ...(i < ready ? { stroke: BURNT, width: 1.5 } : { stroke: '#6b5a4a', width: .6, dash: [3, 3] }) }));
  };

  /** Складена підставка. slide — на скільки полицю відсунуто вбік. */
  const stand = (look, { slide = 0, burnt = true } = {}) => {
    const own = { ...look, lid: true, grain: TURN, split: true }, hole = [{ face: 2, at: [mid - slide, T + PORT / 2], r: PORT / 2, depth: T }];
    s.hinge = hinge;
    s.slab('back', board(S, H, T), 0, T, 1, { ...own, over: burnt ? tree((u, v) => [u, T, v]) : [] });
    if (slide) {
      s.slab('cross', shelf(S, B, T).map(([u, v]) => [S - u - slide, T + LEDGE - v]), LOW, LOW + T, 2, { ...own, holes: hole });
      return;
    }
    // Полиця пронизує спинку, тому малюємо її двома частинами: перед спинкою й за нею
    s.slab('tail', put(rect(S, L), [0, -L]), LOW, LOW + T, 2, own);
    s.slab('ledge', put(rect(S, LEDGE), [0, T]), LOW, LOW + T, 2, { ...own, holes: hole });
  };

  /** Телефон на полиці й кабель, що йде крізь арку назад. */
  const phone = () => {
    const w = F * .48, x = mid - w / 2, z = LOW + T, y = T + 9, round = (d, r) => [[d, d + r, 180], [w - d, d + r, 270], [w - d, F - d - r, 0], [d, F - d - r, 90]]
      .flatMap(([u, v, from], i) => arc(x + u + (i % 3 ? -r : r), z + v, r, from, from + 90, 6));
    const face = (list, look) => ({ path: list.map(([u, v]) => [u, y, v]), ...look });
    const cw = w * .5, ch = w * .25, [cx, cz] = [mid - cw / 2, z + F * .56], g = ch * .13, bolt = [[.56, .84], [.36, .46], [.49, .46], [.44, .16], [.64, .54], [.51, .54]];
    s.slab('phone', round(0, 10), T, y, 1, { mat: 'dark', lid: true, over: [
      face(round(2.4, 8), { fill: '#16357f' }),
      face(put(rect(cw, ch), [cx, cz]), { fill: '#fff' }),
      face(put(rect(ch * .22, ch * .46), [cx + cw, cz + ch * .27]), { fill: '#fff' }),
      face(put(rect(cw - 2 * g, ch - 2 * g), [cx + g, cz + g]), { fill: '#16357f' }),
      face(put(rect((cw - 2 * g) * .68, ch - 2 * g), [cx + g, cz + g]), { fill: '#35c46a' }),
      face(bolt.map(([u, v]) => [cx + u * cw, cz + v * ch]), { fill: '#fff' }),
    ] });
    const turnAt = tip(mid, T + 1, 13);
    s.add('plug', [mid - 6, T + 3, LOW - 14], [mid + 6, T + 10, LOW - .1], 2, { mat: 'white', lid: true });
    s.add('cable', [mid - 3, T + .1, 8], [mid + 3, T + 24, LOW - 14.2], 0, { lid: true, draw: cord([[mid, T + 7, LOW - 14], [mid, T + 13, 30], [mid, T + 8, 17], [mid, T + 1, 13]], 4, WIRE) });
    s.add('wire', [mid - 3, -L * 1.5, 0], [S + 60, 10, 6], 0, { draw: cord([[mid, turnAt[1] + 5, turnAt[2] + 3], turnAt, [mid + 2, -16, 3], [mid + 20, -L * .55, 3], [S + 22, -L * .8, 3], [S + 64, -L * .62, 3]], 4, WIRE) });
  };

  /** Деталь лежить уздовж x: низ спинки й передній край полиці праворуч, паз відкритий до нас. */
  const on = (long, [x, y]) => (u, v, z = T) => [x + long - v, y + S - u, z];
  const flat = (id, shape, long, from, extra) => s.slab(id, shape.map(([u, v]) => on(long, from)(u, v).slice(0, 2)), 0, T, 2, { grain: 0, split: true, ...extra });

  /** Розмітка олівцем: паз, що починається на висоті low, і арка. */
  const groove = (at, low) => lines.push({ path: [at(0, low, 0), at(0, low), at(half, low), at(half, low + T), at(0, low + T), at(0, low + T, 0)], ...pencil });
  const arch = (at) => lines.push({ path: board(S, H, T).slice(1, 18).map(([u, v]) => at(u, v)), ...pencil });
  const cross = (at, [u, v]) => lines.push({ path: [at(u - 4, v), at(u + 4, v)], ...pencil }, { path: [at(u, v - 4), at(u, v + 4)], ...pencil });
  const bore = (at, [u, v], r) => ({ face: 2, at: at(u, v).slice(0, 2), r, depth: T });

  const draw = {
    parts() {
      const z = [H - B, S + 20], a = on(H, [0, 0]), b = on(B, z);
      flat('back', board(S, H, T), H, [0, 0]);
      flat('shelf', shelf(S, B, T), B, z, { holes: [bore(b, [mid, port], PORT / 2)] });
      s.label(a(half * .8, LOW + T * .5), [2.6, -5], 'паз');
      s.label(b(half * .6, LEDGE + T * .5), [2.4, 2.8], 'паз');
      s.items[0].notes.push({ face: 2, at: [(H - LOW - T) / 2, mid, T], lines: ['спинка', `${H} × ${S}`], size: 24, width: (H - LOW - T) * .8 });
      s.items[1].notes.push({ face: 2, at: [z[0] + L / 2, z[1] + mid, T], lines: ['полиця', `${B} × ${S}`], size: 24, width: L * .8 });
      s.pad = [2.6, 1.6, 2.4, 1.2];
      s.alt = 'Дві дощечки на столі: спинка з аркою й полиця з круглим отвором, у кожній паз від кромки до середини';
    },

    apart() {
      stand(OILED, { slide: S + 70 });
      arrows.push({ path: [tip(-64, T + LEDGE * .5, LOW + T), tip(-14, T + LEDGE * .5, LOW + T)] });
      s.label(tip(half * .5, T, LOW + T * .5), [-1, 6.4], 'паз спинки');
      s.label(tip(-70 - half * .6, T * .45, LOW + T), [.6, -5], 'паз полиці');
      s.pad = [1.2, 1.2, 1.4, 1.4];
      s.alt = 'Підставку розібрано: полиця збоку, її паз навпроти паза спинки';
    },

    stand() {
      stand(OILED);
      s.label(tip(S * .95, -L * .9, LOW + T), [1.6, -4.6], 'полиця стала|ніжкою');
      s.pad = [1.2, 3, 1.2, 1.2];
      s.alt = 'Підставка без телефона: на спинці випалено дерево, знизу полиця з отвором, ззаду полиця спирається на стіл';
    },

    ready() {
      stand(OILED);
      phone();
      s.pad = [1, 1.2, 1.2, 1.2];
      s.alt = 'Телефон стоїть на дерев’яній підставці й заряджається, кабель іде крізь отвір у полиці та арку';
    },

    mark() {
      const at = H + KERF, end = at + B;
      s.add('plank', [0, 0, 0], [end + 34, S, T], 0);
      for (const [from, long, text] of [[0, H, 'спинка'], [at, B, 'полиця']]) {
        s.items[0].notes.push({ face: 2, at: [from + long / 2, S / 2, T], lines: [text], size: 34, width: long * .6 });
        dims.push({ from: [from, S, 0], to: [from + long, S, 0], out: [0, 1, 0], text: long });
        for (const cut of [from + long, from + long + KERF]) lines.push({ path: [[cut, 0, T], [cut, S, T], [cut, S, 0]], ...pencil });
      }
      s.add('stock', [end - 9, -13, T - 6], [end + 52, 0, T + 8], 0, { mat: 'dark' });
      s.add('blade', [end - 18, 0, T], [end, S * 1.12, T + 1.5], 1, { mat: 'steel' });
      s.label([H + KERF / 2, 0, T], [1.2, -2.6], `${KERF} мм на пропил`);
      s.label([end + 38, -6, T + 8], [.4, -2.2], 'косинець');
      s.pad = [2.6, 1.4, 3, 2.4];
      s.alt = 'На дошці одну за одною накреслено спинку й полицю, між ними лишено місце на пропил';
    },

    cut() {
      s.add('back', [0, 0, 0], [H - .8, S, T], 0);
      s.add('rest', [H + .8, 0, 0], [H + B * .6, S, T], 0);
      benchClamp(s, { edge: H - 10, long: S, mid, top: T, foot: 40 });
      handsaw(s, { x: H, to: S, z: T * .35, top: T + 66 });
      lines.push({ path: [[H, S, T], [H, S, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[H, -14, T + 82], [H, S * .7, T + 82]], both: true });
      s.label([H, S, 3], [1.4, 4], 'лінія близько|до краю верстака');
      s.label([-50, mid, T + 40], [-.6, -2.4], 'струбцина');
      s.ground = -28;
      s.pad = [1.6, 1.2, 2.6, 1.8];
      s.alt = 'Дошку притиснуто струбциною до верстака, біля самого краю її пиляють ножівкою впоперек';
    },

    lines() {
      const low = [H - B, S + 22], a = on(H, [0, 0]), b = on(B, low);
      flat('back', rect(S, H), H, [0, 0]);
      flat('shelf', rect(S, B), B, low);
      groove(a, LOW);
      groove(b, LEDGE);
      arch(a);
      for (const [at, p] of [[a, [end, LOW + T / 2]], [b, [end, LEDGE + T / 2]], [a, [mid, AXIS]], [b, [mid, port]]]) cross(at, p);
      dims.push({ from: a(S, 0), to: a(S, LOW), out: [0, -1, 0], text: LOW }, { from: b(0, 0, 0), to: b(0, LEDGE, 0), out: [0, 1, 0], text: LEDGE },
        { from: b(0, 0, 0), to: b(half, 0, 0), out: [1, 0, 0], text: dot(half) });
      s.label(a(half * .9, LOW + T * .8), [-4.4, -4.4], 'паз');
      s.label(b(half * .4, LEDGE + T * .9), [-3, 3.6], 'паз до середини');
      s.pad = [3, 3, 3, 1.6];
      s.alt = 'На спинці олівцем накреслено паз і арку, на полиці такий самий паз і центр отвору під кабель';
    },

    drill() {
      const low = [H - B, S + 22], a = on(H, [0, 0]), b = on(B, low);
      s.add('board', [-14, -12, -12], [H + 14, 2 * S + 34, 0], 0, { mat: 'bench' });
      flat('back', rect(S, H), H, [0, 0], { holes: [bore(a, [end, LOW + T / 2], m.drill / 2), bore(a, [mid, AXIS], ARCH / 2)] });
      flat('shelf', rect(S, B), B, low, { holes: [bore(b, [end, LEDGE + T / 2], m.drill / 2)] });
      groove(a, LOW);
      groove(b, LEDGE);
      arch(a);
      drillBit(s, b(mid, port), PORT / 2);
      s.label(a(end, LOW + T / 2), [-3.4, -5], `${m.drill} мм`);
      s.label(a(mid - 8, AXIS), [2.6, -2.8], `${ARCH} мм`);
      s.label(b(mid - 7, port), [1.6, 3.4], `${PORT} мм|під кабель`);
      s.ground = -12;
      s.pad = [1, 3, 2.4, 1.6];
      s.alt = 'У кінцях пазів і посередині арки просвердлено отвори, на полиці свердлять отвір під кабель';
    },

    /** Спинка стоїть кромкою догори, один пропил готовий, другий пиляють. */
    slots() {
      const x0 = H - LOW - T, x1 = H - LOW, down = S * .74, x = x0 + 1;
      s.slab('edge', [[0, 0], [H, 0], [H, S], [x1, S], [x1, half + 2], [x1 - 2, half + 2], [x1 - 2, S], [0, S]], 0, T, 1, {
        grain: 0, split: true, holes: [{ face: 1, at: [x0 + T / 2, S - end], r: m.drill / 2, depth: T }],
      });
      vise(s, x0 - 62, x1 + 40, 0, T, S * .22);
      handsaw(s, { x, to: T, z: down, top: down + 66 });
      lines.push({ path: [[x, T, S], [x, T, down]], kind: 'cut', width: 3 }, { path: [[x, T, down], [x, T, half]], ...pencil });
      arrows.push({ path: [[x, -14, S + 50], [x, T + 40, S + 50]], both: true });
      s.label([x1 - 1, T, S * .8], [3, -3.4], 'готовий|пропил');
      s.label([x0 + T / 2, T, S - end], [5, 3.4], 'пиляй|до отвору');
      s.ground = -14;
      s.pad = [1.6, 2.4, 1.4, 1.4];
      s.alt = 'Спинку затиснуто в лещатах кромкою догори, ножівкою пиляють уздовж лінії паза до просвердленого отвору';
    },

    /** Спинка стоїть низом догори, нижче губок її не видно. */
    arch() {
      const high = LOW + T + 46, down = high - AXIS * .5, x = mid - ARCH / 2 + 1, turned = (list) => list.map(([u, v]) => [S - u, high - v]);
      s.slab('foot', turned([[0, 0], [S, 0], [S, high], [0, high], [0, LOW + T], [half, LOW + T], [half, LOW], [0, LOW]]), 0, T, 1, {
        grain: TURN, split: true, holes: [{ face: 1, at: [mid, high - AXIS], r: ARCH / 2, depth: T }],
      });
      vise(s, -8, S + 8, 0, T, 28);
      handsaw(s, { x, to: T, z: down, top: down + 66 });
      lines.push({ path: [[x, T, high], [x, T, down]], kind: 'cut', width: 3 }, { path: [[x, T, down], [x, T, high - AXIS]], ...pencil },
        { path: [[x + ARCH - 2, 0, high], [x + ARCH - 2, T, high], [x + ARCH - 2, T, high - AXIS]], ...pencil });
      s.label([x + ARCH - 2, T, high - 8], [4.6, -2.4], 'друга|лінія');
      s.label([S - half * .4, T, high - LOW], [2.6, 2], 'паз');
      s.ground = -14;
      s.pad = [1.4, 3, 1.4, 3];
      s.alt = 'Спинку затиснуто низом догори, двома пропилами з’єднують отвір арки з нижнім краєм';
    },

    fit() {
      stand({}, { slide: S + 56, burnt: false });
      arrows.push({ path: [tip(-64, T + LEDGE * .5, LOW + T), tip(-14, T + LEDGE * .5, LOW + T)] });
      s.label(tip(half * .9, T, LOW + T * .5), [.6, 6.4], 'кінці пазів|зустрінуться');
      s.pad = [1.2, 1.2, 1.6, 1.4];
      s.alt = 'Полицю засувають у спинку збоку, пазом у паз';
    },

    feet() {
      stand({}, { burnt: false });
      s.add('sheet', [-30, -L - 34, -1.5], [S + 34, 62, -.1], 0, { mat: 'sand' });
      arrows.push({ path: [[S + 18, 52, 0], [S + 18, -40, 0]], both: true });
      const p = tip(0, T, LOW * .4);
      s.label([S + 24, -L * .7, 0], [1.6, 2.6], 'папір зерном|догори');
      s.label([4, p[1] - T, 0], [-2.6, 2.6], 'ребро|сточиться');
      s.ground = -1.5;
      s.pad = [1.2, 3, 2.4, 1.6];
      s.alt = 'Складену підставку водять по аркушу шліфувального паперу, щоб вона стала рівно';
    },

    sand() {
      const low = [H - B, S + 20], a = on(H, [0, 0]), b = on(B, low);
      flat('back', board(S, H, T), H, [0, 0]);
      flat('shelf', shelf(S, B, T), B, low, { holes: [bore(b, [mid, port], PORT / 2)] });
      const x = (H - LOW - T) * .3, row = S * .3 + 22;
      sander(s, x, S * .3, T, 60, 44);
      arrows.push({ path: [[x + 66, row, T], [H - LOW - T - 4, row, T]], dark: true }, { path: [[x - 6, row, T], [6, row, T]], dark: true });
      s.label([H - LOW - T - 10, row, T], [2.4, -4.8], 'уздовж|волокон');
      s.label(b(half * .5, LEDGE + T), [-3, 4.6], 'паз|не шліфуй');
      s.pad = [1.8, 1.4, 2.6, 1.4];
      s.alt = 'Спинку шліфують бруском уздовж волокон, поруч лежить полиця';
    },

    burn() {
      const to = (u, v) => [u, H - v, T], ready = 5, over = tree(to, ready), p = over[ready].path[22];
      over.push({ path: over[ready].path.slice(0, 23), stroke: BURNT, width: 1.5 });
      s.slab('panel', board(S, H, T).map(([u, v]) => [u, H - v]), 0, T, 2, { grain: TURN, split: true, over });
      s.add('burner', [p[0], p[1], T + 1], [p[0] + 90, p[1] + 6, T + 90], 0, { framed: true, draw: burner(p, [.9, .1, .72]) });
      s.label(over[ready].path[48], [-2, -3.6], 'ескіз олівцем');
      s.label([p[0] + 78, p[1] + 9, T + 62], [1, 3.4], 'тримай|за ручку');
      s.pad = [2, 5, 1.4, 1.6];
      s.alt = 'На спинці олівцем накреслено дерево, розжареним пером випалюють його лінії';
    },

    oil() {
      stand(OILED);
      rag(s, mid + S * .2, LOW + T, T + LEDGE - 2, T - 4);
      s.items.at(-1).lid = true;
      s.label(tip(mid + S * .3, T + 20, LOW + T + 12), [4, 1.6], 'ганчірка|з олією');
      s.pad = [1.2, 3, 1.2, 1.4];
      s.alt = 'Складену підставку протирають ганчіркою з олією';
    },
  };

  (draw[name] || draw.ready)();
  return s;
}

// ------------------------------------------------------------------- кроки ---

function steps(cfg) {
  const { T } = cfg, m = marks(cfg), { H, B } = m, half = dot(m.half);
  return [
    {
      id: 'mark', stage: 'Деталі', title: 'Розміть дошку',
      text: [
        'Перевір косинцем кінець дошки. Він косий? Проведи рівну лінію й відміряй від неї.',
        `Познач підряд спинку ${H} мм і полицю ${B} мм. Між ними лишай ${KERF} мм на пропил.`,
        `Поглянь, чи немає сучків там, де будуть пази й арка: дерево біля сучка тріскається.`,
      ],
      checks: ['Лінії проведено за косинцем', `Між деталями є ${KERF} мм`],
    },
    {
      id: 'cut', stage: 'Деталі', title: 'Відпиляй деталі',
      text: [CLAMP, 'Наприкінці притримай відрізок, щоб він не відколовся. Торці зрівняй бруском.'],
      warn: SAW,
      checks: ['Торці рівні й прямі'],
    },
    {
      id: 'lines', stage: 'Деталі', title: 'Накресли пази',
      text: [
        `З’єднання зветься «у півдерева»: у кожній дощечці паз на половину ширини, ${half} мм. Паз починається за ${LOW} мм від низу спинки й за ${LEDGE} мм від переднього краю полиці.`,
        'Ширину паза зніми з самої дошки: постав другу дощечку на ребро біля лінії й обведи. Паз має бути рівно такий, як товщина дошки.',
        `Познач центри отворів. У пазах: посередині ширини паза, ${dot(m.end)} мм від кромки. Арка: посередині, ${AXIS} мм від низу спинки. Кабель: посередині, ${m.port} мм від переднього краю полиці.`,
      ],
      checks: ['Пази доходять рівно до середини', 'Паз такий завширшки, як товщина дошки'],
      teacher: { text: 'Розмітку перевірено' },
    },
    {
      id: 'drill', stage: 'Деталі', title: 'Просвердли отвори',
      text: [
        `Підклади обрізок і притисни деталь струбциною. У кінці кожного паза просвердли отвір ${m.drill} мм, не заходячи за лінії: він зупинить пилку й випустить обрізок.`,
        `У спинці просвердли арку свердлом ${ARCH} мм, у полиці отвір ${PORT} мм під кабель. Він має торкнутися лінії паза, бо гніздо телефона майже біля спинки.`,
      ],
      warn: DRILL,
      teacher: { text: 'Деталь затиснуто, свердло закріплено', first: true },
      checks: ['Штекер твого кабелю проходить в отвір', 'Лінії пазів цілі'],
    },
    {
      id: 'slots', stage: 'З’єднання', title: 'Випиляй пази',
      text: [
        'Затисни дощечку в лещатах пазом догори. Зроби два пропили до отвору, по внутрішньому боку ліній: лінії мають лишитися на дереві. Обрізок випаде.',
        'Кінець паза й боки вирівняй напилком. Так само зроби паз у другій дощечці.',
      ],
      warn: SAW,
      checks: ['Боки пазів рівні', 'Кінець паза прямий, без заокруглень'],
    },
    {
      id: 'arch', stage: 'З’єднання', title: 'Випиляй арку',
      text: [
        'Переверни спинку й затисни її низом догори. Зроби два пропили від низу до країв отвору.',
        'Зачисти арку напилком. Вийшли дві ніжки, між ними пройде кабель. Між аркою й пазом дерева небагато, тому не вигинай ніжки руками.',
      ],
      warn: SAW,
      checks: ['Арка без задирок'],
    },
    {
      id: 'fit', stage: 'З’єднання', title: 'Склади навхрест',
      text: [
        'Поверни полицю пазом до паза спинки й засунь дощечки одну в одну збоку, до кінця. Отвір під кабель має бути спереду.',
        'Не йде? Сточи бік паза напилком, потроху, і щоразу приміряй. Молотком не забивай: дощечка трісне вздовж волокон.',
      ],
      checks: ['Складається від руки й не бовтається', 'Бічні кромки обох дощечок збігаються'],
    },
    {
      id: 'feet', stage: 'З’єднання', title: 'Постав рівно',
      text: [
        'Поклади на рівний стіл аркуш шліфувального паперу зерном догори. Постав на нього складену підставку й поводи нею вперед і назад. Нижні ребра сточаться, і вона перестане хитатися.',
        `Поміряй транспортиром кут між спинкою і столом: має бути близько ${m.angle}°. Постав телефон і під’єднай кабель.`,
      ],
      checks: ['Підставка не хитається', 'Телефон стоїть, кабель не затиснуто'],
      teacher: { text: 'З’єднання перевірено' },
    },
    {
      id: 'sand', stage: 'Оздоблення', title: 'Відшліфуй',
      text: [
        'Розбери підставку. Води бруском уздовж волокон: зерно 80 знімає сліди пилки, 120 і 180 роблять дерево гладеньким. Гострі ребра трохи заокругли.',
        'Боки пазів і місця біля них не шліфуй: з’єднання ослабне, і спинка хилитатиметься.',
      ],
      checks: ['Подряпин і скалок немає', 'Пил зметено щіткою'],
    },
    {
      id: 'burn', stage: 'Оздоблення', title: 'Випали малюнок',
      text: [
        'Намалюй ескіз на папері й переведи його на спинку копіркою. Тут дерево, а в тебе може бути ім’я, візерунок чи улюблений герой.',
        'Спершу спробуй на обрізку. Веди перо рівно й не натискай. Там, де зупинишся, вийде темна пляма.',
      ],
      warn: 'Перо розжарене. Тримай випалювач лише за ручку, у перерві клади на підставку. Відчини вікно.',
      checks: ['Лінії рівні, без темних плям', 'Олівець стерто'],
    },
    {
      id: 'oil', stage: 'Оздоблення', title: 'Покрий олією',
      text: [
        'Змети пил. Ганчіркою нанеси тонкий шар уздовж волокон, а за 10 хвилин зітри зайве сухою. Торці й низ ніжок теж покрий.',
        'Дай деталям висохнути, тоді склади підставку.',
      ],
      warn: 'Ганчірку з олією не бгай і не кидай у смітник, вона може загорітися сама. Віддай її вчителю.',
      checks: ['Покрито всі боки', 'Зайве зітерто, блискучих плям немає'],
      pause: 'Телефон став, коли олія висохне, інакше на чохлі лишаться плями.',
    },
    {
      id: 'final', stage: 'Оздоблення', title: 'Оціни свою роботу', rating: true, checks: [],
      text: ['Постав телефон, під’єднай кабель і торкнися екрана: підставка не має ні хитатися, ні їхати. Тоді постав собі бали й покажи роботу. Оцінку ставить учитель.'],
    },
  ];
}

// -------------------------------------------------------- деталі й креслення ---

function parts({ S, T, ...cfg }) {
  const m = marks({ S, T, ...cfg });
  return [{ name: 'Спинка', count: 1, size: `${m.H} × ${S} × ${T}` }, { name: 'Полиця', count: 1, size: `${m.B} × ${S} × ${T}` }];
}

function kit(cfg) {
  const { F, S, T } = cfg, m = marks(cfg);
  return [
    ['Інструменти', ['олівець, лінійка, косинець, транспортир', 'ножівка з дрібним зубом', 'струбцина, лещата', `свердла ${[...new Set([m.drill, PORT, ARCH])].sort((a, b) => a - b).join(', ')} мм`,
      'напилок, брусок для шліфування', 'випалювач', 'захисні окуляри']],
    ['Матеріали', [`дошка ${S} × ${T} мм, ${m.plank / 10} см`, 'шліфувальний папір: зерно 80, 120, 180', 'папір і копірка', 'олія, дві ганчірки', `телефон до ${F} мм заввишки й кабель, щоб приміряти`]],
  ];
}

/** Креслення: спинка, полиця зверху й складена підставка збоку. */
function drawing(cfg, width) {
  const { S, T, L } = cfg, m = marks(cfg), { H, B, tilt } = m, half = dot(m.half);
  const c = Math.cos(tilt), q = Math.sin(tilt), spin = ([y, z]) => [y * c - z * q, y * q + z * c];
  const back = [[0, 0], [T, 0], [T, H], [0, H]].map(spin), rest = [[T, LOW], [T + LEDGE, LOW], [T + LEDGE, LOW + T], [T, LOW + T]].map(spin), tail = [[0, LOW], [-L, LOW], [-L, LOW + T], [0, LOW + T]].map(spin);
  const all = [...back, ...rest, ...tail], y0 = Math.min(...all.map((p) => p[0])), deep = Math.max(...all.map((p) => p[0])) - y0, high = Math.max(...all.map((p) => p[1]));
  const wide = width >= 560, left = 34, middle = 70, right = 44, top = 30;
  const k = Math.min((width - left - middle - right - (wide ? 20 : 0)) / (2 * S + (wide ? deep : 0)), 1.5), px = (v) => v * k;
  const used = left + middle + right + px(2 * S + (wide ? deep : 0)) + (wide ? 20 : 0), x0 = (width - used) / 2 + left, x1 = x0 + px(S) + middle;
  const floor = top + px(H), at = ([u, v]) => [x0 + px(u), floor - px(v)];
  const front = name(x0, 14, 'Спинка') + contour(board(S, H, T).map(at))
    + (px(m.half) < 34 ? '' : across(x0, x0 + px(m.half), floor - px(LOW + T) - 14, floor - px(LOW + T) - 3, half)) + across(x0, x0 + px(S), floor + 24, floor + 3, S)
    + along(top, floor, x0 - 16, x0 - 3, H) + along(floor - px(LOW), floor, x0 + px(S) + 24, x0 + px(S) + 3, LOW);
  const end = top + px(B), bt = ([u, v]) => [x1 + px(u), end - px(v)];
  const plate = name(x1, 14, 'Полиця') + contour(shelf(S, B, T).map(([u, v]) => bt([S - u, v]))) + circle(...bt([S / 2, m.port]), px(PORT / 2))
    + along(top, end, x1 - 16, x1 - 3, B)
    + (px(m.half) < 34 ? '' : across(x1 + px(m.half), x1 + px(S), end - px(LEDGE + T) - 14, end - px(LEDGE + T) - 3, half)) + along(end - px(LEDGE), end, x1 + px(S) + 22, x1 + px(S) + 3, LEDGE)
    + across(x1, x1 + px(S), end + 24, end + 3, S);
  const far = wide ? k : Math.max(k, 1), sx = wide ? x1 + px(S) + 50 : (width - deep * far) / 2, below = wide ? floor : floor + 74 + high * far, st = ([y, z]) => [sx + (y - y0) * far, below - z * far];
  const foot = st([0, 0]), r = 30, turnAt = Math.PI / 2 + tilt, ray = (t) => [foot[0] + r * Math.cos(t), foot[1] - r * Math.sin(t)];
  const aside = name(sx, below - high * far - 14, 'Збоку') + contour(back.map(st)) + contour(rest.map(st)) + contour(tail.map(st)) + line(sx - 6, below, sx + deep * far + 6, below, 'dim')
    + `<path d="M${ray(Math.PI).map((v) => v.toFixed(1)).join(' ')}A${r} ${r} 0 0 1 ${ray(turnAt).map((v) => v.toFixed(1)).join(' ')}" fill="none" stroke="var(--mute)" stroke-width="1"/>`
    + note(foot[0] - r - 6, below + 18, [`${m.angle}°`]);
  const rows = [`Пази ${half} × ${T} мм, до середини дошки`, `Арка: отвір ${ARCH}, центр ${AXIS} мм від низу`, `Під кабель: отвір ${PORT}, центр ${m.port} мм від краю`], foots = below + (wide ? 58 : 46);
  return plan(width, foots + 46, `Креслення підставки: спинка ${H} на ${S} мм і полиця ${B} на ${S}, у кожній паз ${half} на ${T} мм, спинка нахилена під ${m.angle} градусів`,
    front + plate + aside + note(Math.max(6, Math.min(x0, width - 300)), foots, rows));
}

function validate(cfg) {
  const { F, S, T, L } = cfg;
  if ([F, S, T, L].some((v) => !(v > 0))) return 'Уведіть усі розміри.';
  if (F < 110 || F > 200) return 'Телефон має бути від 110 до 200 мм заввишки. Для планшета потрібна ширша підставка.';
  if (S < 70 || S > 130) return 'Дошка має бути від 70 до 130 мм завширшки.';
  if (T < 8 || T > 25) return 'Дошка має бути від 8 до 25 мм завтовшки: тонша в пазах зламається, а товща закриє штекер.';
  const least = Math.max(80, five(F * .6));
  if (L < least) return `Ніжка закоротка: хоча б ${least} мм, інакше підставка перекинеться назад, коли торкнутися екрана вгорі.`;
  if (L > 160) return 'Ніжка задовга: щонайбільше 160 мм, інакше спинка стане майже прямо й телефон падатиме вперед.';
  return '';
}

function advice(cfg, students, spare) {
  const { S, T } = cfg, m = marks(cfg), sets = students + spare;
  return {
    summary: `Дошки ${S} × ${T} мм піде ${metres(m.plank * sets)} м. Ні клею, ні шурупів не треба. Пропили й невеликий запас на торці враховано.`,
    prepare: [
      `Беріть суху стругану дошку без сучків. Кожному учневі дайте відрізок ${m.plank / 10} см. Дошку, тоншу за 15 мм, краще взяти бамбукову або замінити фанерою: соснова біля паза легко тріскається.`,
      `Товщину дошки поміряйте штангенциркулем. Якщо вона не ${T} мм, впишіть свою вище: від неї залежить ширина пазів.`,
      'Кут спинки задає довжина ніжки: довша ставить її пряміше. Дайте групам різну довжину, і хай порівняють кути. Тангенс кута дорівнює довжині ніжки, поділеній на 55.',
      `Отвори ${PORT} і ${ARCH} мм свердліть перовим свердлом або свердлом Форстнера, найкраще на верстаті. Немає ${ARCH} мм? Арку можна випиляти лобзиком.`,
'Перед роботою дайте всім випиляти пробний паз на обрізку. На з’єднанні в півдерева видно кожен зайвий міліметр: з широким пазом спинка хилитатиметься.',
      'Щоб дерево було темне, як горіх, покрийте його морилкою до олії. Випалений малюнок на темному видно гірше, тому лінії робіть глибші.',
      RAGS,
    ],
  };
}

export default {
  id: 'pidstavka', tech: ['stolyarna', 'vypaliuvannia'],
  title: 'Підставка для телефона',
  grade: '7–8 клас',
  material: 'дерево',
  lead: 'Дві деталі, жодного шурупа',
  about: 'Дві дощечки складено навхрест у півдерева: у кожній паз до середини, і вони заходять одна в одну. Полиця спереду тримає телефон, а ззаду стає ніжкою. Клею й шурупів немає, тому підставка розбирається й лягає в сумку. Кабель іде крізь отвір у полиці та арку.',

  defaults: { F: 160, S: 90, T: 18, L: 120 },
  summary: (cfg) => `телефон до ${cfg.F} мм, дошка ${cfg.S} × ${cfg.T} мм, ніжка ${cfg.L} мм, нахил ${marks(cfg).angle}°`,
  sizesNote: 'Телефон міряйте в чохлі, під нього рахується висота спинки. Ніжка — це частина полиці позаду спинки: що вона довша, то пряміше стоїть спинка.',
  sizes: [['F', 'Висота телефона'], ['S', 'Ширина дошки'], ['T', 'Товщина дошки'], ['L', 'Довжина ніжки']],
  choices: [],

  looks: [['parts', 'Деталі'], ['apart', 'З’єднання'], ['ready', 'Готова']],
  intro: ['apart', 'stand'],
  cover: 'ready',
  scene, steps, parts, kit, drawing, validate, advice,

  // Критерій, далі що означає 3, 2 і 1 бал
  criteria: [
    ['З’єднання', 'складається туго, кромки збігаються', 'трохи бовтається', 'розпадається або дощечка тріснула'],
    ['Стійкість', 'не хитається, телефон стоїть надійно', 'ледь хитається', 'телефон сповзає або підставка падає'],
    ['Отвори', 'кабель проходить вільно, краї чисті', 'є сколи навколо отворів', 'штекер не проходить'],
    ['Оздоблення', 'малюнок чіткий, дерево гладеньке', 'є подряпини або темні плями', 'багато нерівностей, лінії криві'],
  ],
};
