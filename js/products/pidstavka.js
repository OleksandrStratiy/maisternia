// Підставка для телефона: дві деталі з однієї дошки, без клею й шурупів.
//
// Спинка стоїть похило. Полиця впирається в неї спереду, а її довгий шип проходить крізь гніздо
// в спинці, спускається до столу й стає задньою ніжкою.
//
// Складену підставку рахуємо й малюємо прямою: спинка вздовж z, шип уздовж −y, нуль у задньому нижньому
// ребрі спинки. Потім усе нахиляє scene.hinge, і кінець шипа лягає на стіл.

import { createScene, turn } from '../iso.js';
import { burner, cord, fretsaw, WIRE } from '../draw.js';
import { sander, handsaw, benchClamp, drillBit, vise, rag } from './tools.js';
import { box, line, circle, across, along, contour, name, note, plan } from './plan.js';
import { five, arc, curve, put, rect } from './shapes.js';
import { KERF, OILED, pencil, metres, write, SAW, DRILL, CLAMP, RAGS } from './servetnytsia/shared.js';

const LOW = 55;                  // від столу до полиці: тут згинається кабель
const LEDGE = 30;                // на скільки полиця виступає вперед
const PORT = 18;                 // отвір під штекер
const ARCH = 30, AXIS = 20;      // арка для кабелю: ширина й висота центра
const TURN = Math.PI / 2;

/** Усе, що рахується з розмірів. */
function marks({ F, S, T, L }) {
  const H = five(LOW + T + F * .95), n = five(S * .55), side = (S - n) / 2, tilt = Math.atan2(LOW, L);
  const drill = [6, 8, 10, 12, 14, 16, 18, 20].filter((d) => d <= T - 4 && 2 * d + 3 <= n).at(-1), count = Math.min(4, Math.floor((n - drill - 2) / (drill + 1)) + 1);
  const first = side + 1 + drill / 2, step = (n - 2 - drill) / (count - 1);
  return {
    H, n, side, tilt, B: LEDGE + T + L,                         // спинка, шип, перемичка збоку гнізда, полиця з шипом
    angle: 90 - Math.round(tilt * 180 / Math.PI),
    drill, holes: Array.from({ length: count }, (_, i) => [first + i * step, LOW + T / 2]),      // отвори в гнізді
    port: LEDGE - PORT / 2,                                     // від переднього краю полиці до центра отвору
    plank: Math.ceil((H + LEDGE + T + L + 2 * KERF + 20) / 10) * 10,
  };
}

/** Спинка: u — упоперек, v — від низу догори. Полиця: v — від переднього краю до кінця шипа. */
const board = (S, H) => [[0, 0], [S / 2 - ARCH / 2, 0], ...arc(S / 2, AXIS, ARCH / 2, 180, 0, 14), [S / 2 + ARCH / 2, 0], [S, 0], [S, H], [0, H]];
const slot = ({ side, n }, T) => rect(n, T).map(([u, v]) => [side + u, LOW + v]);
const shelf = ({ side, n, B }, S) => [[0, 0], [S, 0], [S, LEDGE], [side + n, LEDGE], [side + n, B], [side, B], [side, LEDGE], [0, LEDGE]];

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
  const { F, S, T, L } = cfg, m = marks(cfg), { H, B, n, side, holes } = m;
  const s = createScene(), { lines, arrows, dims } = s, mid = S / 2, hinge = { angle: m.tilt, y: 0, z: 0 };
  const tip = (x, y, z) => turn([x, y, z], hinge);              // точка складеної підставки на її справжньому місці

  /** Дерево на спинці. to переводить точки спинки в точки сцени, ready — скільки ліній уже випалено. */
  const tree = (to, ready = TREE.length) => {
    const free = H - LOW - T, high = Math.min(free * .8, S * .98), from = LOW + T + (free - high) * .46;
    return TREE.map((path, i) => ({ path: path.map(([u, v]) => to(mid + u * high, from + v * high)), ...(i < ready ? { stroke: BURNT, width: 1.5 } : { stroke: '#6b5a4a', width: .6, dash: [3, 3] }) }));
  };

  /** Складена підставка. pull — на скільки шип витягнуто вперед, up — висота столу. */
  const stand = (look, { pull = 0, burnt = true } = {}) => {
    const own = { ...look, lid: true, grain: TURN }, port = [{ face: 2, at: [mid, T + PORT / 2 + pull], r: PORT / 2, depth: T }];
    s.hinge = hinge;
    s.slab('back', board(S, H), 0, T, 1, { ...own, cuts: [slot(m, T)], over: burnt ? tree((u, v) => [u, T, v]) : [] });
    // Шип пронизує спинку, тому малюємо його двома частинами: перед нею й за нею
    if (pull < L) s.slab('tail', put(rect(n, L - pull), [side, pull - L]), LOW, LOW + T, 2, own);
    const ahead = shelf({ ...m, B: Math.min(B, LEDGE + pull) }, S);
    s.slab('ledge', ahead.map(([u, v]) => [u, T + LEDGE - v + pull]), LOW, LOW + T, 2, { ...own, holes: port });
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

  /** Деталь лежить уздовж x: низ спинки й передній край полиці праворуч. */
  const flat = (id, shape, long, [x, y], { cuts = [], ...extra } = {}) => {
    const lay = (list) => list.map(([u, v]) => [x + long - v, y + u]);
    return s.slab(id, lay(shape), 0, T, 2, { grain: 0, cuts: cuts.map(lay), ...extra });
  };
  const on = (long, [x, y]) => (u, v, z = T) => [x + long - v, y + u, z];

  /** Розмітка олівцем: гніздо, арка й шип. */
  const drawn = (at) => {
    for (const v of [LOW, LOW + T]) lines.push({ path: [at(side - 8, v), at(side + n + 8, v)], ...pencil });
    for (const u of [side, side + n]) lines.push({ path: [at(u, LOW - 8), at(u, LOW + T + 8)], ...pencil });
    lines.push({ path: board(S, H).slice(1, 18).map(([u, v]) => at(u, v)), ...pencil });
  };
  const tongue = (at) => {
    lines.push({ path: [at(0, LEDGE), at(S, LEDGE)], ...pencil });
    for (const u of [side, side + n]) lines.push({ path: [at(u, LEDGE), at(u, B)], ...pencil });
  };
  const cross = (at, [u, v]) => lines.push({ path: [at(u - 4, v), at(u + 4, v)], ...pencil }, { path: [at(u, v - 4), at(u, v + 4)], ...pencil });
  const bore = (at, [u, v], r) => ({ face: 2, at: at(u, v).slice(0, 2), r, depth: T });

  const draw = {
    parts() {
      const z = [H - B, S + 20];
      flat('back', board(S, H), H, [0, 0], { cuts: [slot(m, T)] });
      flat('shelf', shelf(m, S), B, z, { holes: [bore(on(B, z), [mid, m.port], PORT / 2)] });
      s.label(on(H, [0, 0])(side + n * .5, LOW + T * .5), [1.2, -4.4], 'гніздо');
      s.label(on(B, z)(mid, B - 26), [-1, 3.8], 'шип');
      s.items[0].notes.push({ face: 2, at: [(H - LOW - T) / 2, mid, T], lines: ['спинка', `${H} × ${S}`], size: 24, width: (H - LOW - T) * .8 });
      s.pad = [2.6, 1.2, 2.4, 1.6];
      s.alt = 'Дві деталі на столі: спинка з прямокутним гніздом і аркою та полиця з довгим шипом і круглим отвором';
    },

    apart() {
      stand(OILED, { pull: L + T + 26 });
      const y = T + 24, z = LOW + T / 2;
      arrows.push({ path: [tip(side - 14, y + L * .5, z + 6), tip(side - 14, y - 12, z + 6)] });
      s.label(tip(side + n * .7, T, LOW + T * .7), [5, -3], 'гніздо');
      s.label(tip(mid, T + 60, LOW + T), [-5.4, -2.4], 'шип');
      s.pad = [1.2, 2, 1.4, 1.4];
      s.alt = 'Підставку розібрано: шип полиці входить у гніздо похилої спинки';
    },

    stand() {
      stand(OILED);
      s.label(tip(side + n * .9, -L * .9, LOW + T), [1.6, -4.6], 'шип став|ніжкою');
      s.pad = [1.2, 3, 1.2, 1.2];
      s.alt = 'Підставка без телефона: на спинці випалено дерево, знизу полиця з отвором, ззаду видно шип, що спирається на стіл';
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
      drawn(a);
      tongue(b);
      holes.forEach((at) => cross(a, at));
      cross(a, [mid, AXIS]);
      cross(b, [mid, m.port]);
      dims.push({ from: a(0, 0), to: a(0, LOW), out: [0, -1, 0], text: LOW }, { from: b(S, 0, 0), to: b(S, LEDGE, 0), out: [0, 1, 0], text: LEDGE },
        { from: b(side, 0, 0), to: b(side + n, 0, 0), out: [1, 0, 0], text: n });
      s.label(a(side + n, LOW + T * .5), [-5, -3.6], 'гніздо');
      s.label(b(mid, B * .72), [-1.6, 5.2], 'шип посередині');
      for (const u of [0, side + n]) for (let i = 1; i < 6; i++) lines.push({ path: [b(u + 2, LEDGE + (B - LEDGE) * i / 6), b(u + side - 2, LEDGE + (B - LEDGE) * i / 6 + side * .6)], kind: 'pencil', width: 1 });
      s.pad = [3, 3, 3, 1.6];
      s.alt = 'На спинці олівцем накреслено гніздо, арку й центри отворів, на полиці — шип, обрізки обабіч нього заштриховано';
    },

    drill() {
      const low = [H - B, S + 22], a = on(H, [0, 0]), b = on(B, low);
      s.add('board', [-14, -12, -12], [H + 14, 2 * S + 34, 0], 0, { mat: 'bench' });
      flat('back', rect(S, H), H, [0, 0], { holes: [...holes.map((at) => bore(a, at, m.drill / 2)), bore(a, [mid, AXIS], ARCH / 2)] });
      flat('shelf', rect(S, B), B, low);
      drawn(a);
      tongue(b);
      drillBit(s, b(mid, m.port), PORT / 2);
      s.label(a(...holes[0]), [-3, -5], `${m.drill} мм`);
      s.label(a(mid - 8, AXIS), [2.6, -2.8], `${ARCH} мм`);
      s.label(b(mid + 7, m.port), [1.6, 3.4], `${PORT} мм|під кабель`);
      s.ground = -12;
      s.pad = [1, 3, 2.4, 1.6];
      s.alt = 'У спинці просвердлено отвори гнізда й арки, на полиці свердлять отвір під кабель';
    },

    tongue() {
      const down = LEDGE + (B - LEDGE) * .5, x = side - 1;
      s.slab('shelf', [[0, 0], [S, 0], [S, LEDGE + 1], [side + n, LEDGE + 1], [side + n, B], [0, B]], 0, T, 1, { grain: TURN });
      vise(s, -8, S + 8, 0, T, LEDGE * .55);
      handsaw(s, { x, to: T, z: down, top: down + 66 });
      lines.push({ path: [[x, T, B], [x, T, down]], kind: 'cut', width: 3 }, { path: [[x, T, down], [x, T, LEDGE], [0, T, LEDGE]], ...pencil });
      arrows.push({ path: [[x, -14, B + 30], [x, T + 40, B + 30]], both: true });
      s.label([S - side * .4, T * .6, LEDGE + 1], [1.6, -2.6], 'уступ');
      s.label([side * .4, T, B - 26], [-2.6, -.4], 'обрізок');
      s.ground = -14;
      s.pad = [2.2, 3, 1.4, 3];
      s.alt = 'Полицю затиснуто в лещатах шипом догори, ножівкою пиляють уздовж лінії до уступу';
    },

    window() {
      const a = on(H, [0, 0]), at = a(...holes.at(-1), 0), edge = H - LOW - T - 14;
      flat('back', rect(S, H), H, [0, 0], { holes: [...holes.map((p) => bore(a, p, m.drill / 2)), bore(a, [mid, AXIS], ARCH / 2)] });
      benchClamp(s, { edge, long: S, mid, top: T, foot: 40 });
      drawn(a);
      const [u, v] = [side + n - 2, LOW + T - 2];
      s.add('fretsaw', [at[0] - 3, -140, -70], [at[0] + 3, u + 2, T + 60], 0, { framed: true, draw: fretsaw([H - v, u], -46, T + 40) });
      lines.push({ path: [a(u, LOW + T / 2), a(u, v), a(side + n * .45, v)], kind: 'cut', width: 3 });
      for (const w of [mid - ARCH / 2, mid + ARCH / 2]) lines.push({ path: [a(w, AXIS), a(w, 0), a(w, 0, 0)], kind: 'cut', width: 3 });
      s.label(a(mid + ARCH / 2, 6), [1.2, 3.4], 'два пропили|до арки');
      s.label(a(u, v), [-3.4, 4.6], 'лінія|лишається');
      s.ground = -28;
      s.pad = [1.2, 3, 2.4, 1.6];
      s.alt = 'Спинку притиснуто до верстака, крізь отвір протягнуто пилку лобзика й випилюють гніздо';
    },

    fit() {
      const pull = L * .55, y = T + pull;
      stand({}, { pull, burnt: false });
      s.alt = 'Шип полиці вставляють у гніздо спинки спереду';
      arrows.push({ path: [tip(side - 12, y - 4, LOW + T), tip(side - 12, y - 48, LOW + T)] });
      s.label(tip(side + n * .9, (pull - L) * .8, LOW + T), [1.6, -3.4], 'шип');
      s.label(tip(S - 6, y, LOW + T * .5), [3, 3.6], 'уступ дійде|до спинки');
      s.pad = [1.2, 3, 1.6, 1.4];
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
      const low = [H - B, S + 20];
      flat('back', board(S, H), H, [0, 0], { cuts: [slot(m, T)] });
      flat('shelf', shelf(m, S), B, low, { holes: [bore(on(B, low), [mid, m.port], PORT / 2)] });
      const x = (H - LOW - T) * .3, row = S * .3 + 22;
      sander(s, x, S * .3, T, 60, 44);
      arrows.push({ path: [[x + 66, row, T], [H - LOW - T - 4, row, T]], dark: true }, { path: [[x - 6, row, T], [6, row, T]], dark: true });
      s.label([H - LOW - T - 10, row, T], [2.4, -4.8], 'уздовж|волокон');
      s.label(on(B, low)(side + n * .5, B * .7), [-1.4, 4.4], 'шип|не шліфуй');
      s.pad = [1.8, 1.4, 2.6, 1.4];
      s.alt = 'Спинку шліфують бруском уздовж волокон, поруч лежить полиця';
    },

    burn() {
      const to = (u, v) => [u, H - v, T], ready = 5, over = tree(to, ready), p = over[ready].path[22];
      over.push({ path: over[ready].path.slice(0, 23), stroke: BURNT, width: 1.5 });
      s.slab('panel', board(S, H).map(([u, v]) => [u, H - v]), 0, T, 2, { grain: TURN, cuts: [slot(m, T).map(([u, v]) => [u, H - v])], over });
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
  const { T } = cfg, m = marks(cfg), { H, B, n } = m;
  return [
    {
      id: 'mark', stage: 'Деталі', title: 'Розміть дошку',
      text: [
        'Перевір косинцем кінець дошки. Він косий? Проведи рівну лінію й відміряй від неї.',
        `Познач підряд спинку ${H} мм і полицю ${B} мм. Між ними лишай ${KERF} мм на пропил.`,
        `Поглянь, чи немає сучків у нижній частині спинки. Там буде гніздо, а сучок біля нього трісне.`,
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
      id: 'lines', stage: 'Деталі', title: 'Накресли гніздо й шип',
      text: [
        `Полиця: проведи лінію за ${LEDGE} мм від переднього торця. За нею буде шип, ${n} мм завширшки, рівно посередині. Обрізки обабіч заштрихуй.`,
        `Спинка: відміряй знизу ${LOW} мм. Там починається гніздо, ${n} мм завширшки. Його висоту зніми з самої дошки: постав її кромкою й обведи.`,
        `Познач центри отворів. Арка: посередині, ${AXIS} мм від низу спинки. Кабель: посередині полиці, ${m.port} мм від переднього торця.`,
      ],
      checks: ['Шип і гніздо однакові завширшки', 'Обрізки заштриховано'],
      teacher: { text: 'Розмітку перевірено' },
    },
    {
      id: 'drill', stage: 'Деталі', title: 'Просвердли отвори',
      text: [
        `Підклади обрізок і притисни деталь струбциною. У полиці просвердли отвір ${PORT} мм під кабель. Він має торкнутися лінії, від якої починається шип.`,
        `У спинці просвердли арку свердлом ${ARCH} мм. У гнізді зроби підряд отвори по ${m.drill} мм, усього ${holes(m)}. За лінії не заходь.`,
      ],
      warn: DRILL,
      teacher: { text: 'Деталь затиснуто, свердло закріплено', first: true },
      checks: ['Штекер твого кабелю проходить в отвір', 'Лінії гнізда цілі'],
    },
    {
      id: 'tongue', stage: 'З’єднання', title: 'Випиляй шип',
      text: [
        'Затисни полицю в лещатах шипом догори. Пиляй уздовж двох ліній, з боку обрізка, і зупинись на лінії уступу.',
        'Поклади полицю на верстак, притисни струбциною й відпиляй обидва обрізки впоперек. Вийдуть два уступи, ними полиця впреться в спинку.',
      ],
      warn: SAW,
      checks: ['Шип рівний завширшки', 'Уступи на одній лінії'],
    },
    {
      id: 'window', stage: 'З’єднання', title: 'Випиляй гніздо й арку',
      text: [
        'Протягни пилку лобзика крізь отвір і випиляй гніздо, лишаючи лінію на дереві. Кути й боки доведи напилком.',
        'Від арки зроби два пропили до низу спинки. Вийдуть дві ніжки, а між ними пройде кабель.',
      ],
      warn: 'Пальці тримай збоку від пилки. Не тисни на неї, бо лусне.',
      checks: ['Боки гнізда рівні', 'Арка без задирок'],
    },
    {
      id: 'fit', stage: 'З’єднання', title: 'Підгони шип',
      text: [
        'Натри шип м’яким олівцем і встав у гніздо спереду. Де в гнізді лишився темний слід, там сточуй напилком. Потроху, і щоразу приміряй.',
        'Шип має зайти від руки, туго, до самих уступів. Молотком не забивай: боки гнізда тонкі й тріснуть.',
      ],
      checks: ['Шип заходить від руки й не бовтається', 'Уступи прилягають до спинки'],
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
        'Шип і гніздо не шліфуй: з’єднання ослабне, і спинка хилитатиметься.',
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
        'Змети пил. Ганчіркою нанеси тонкий шар уздовж волокон, а за 10 хвилин зітри зайве сухою. Кінець шипа й низ ніжок теж покрий.',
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
const holes = (m) => m.holes.length;

// -------------------------------------------------------- деталі й креслення ---

function parts({ S, T, ...cfg }) {
  const m = marks({ S, T, ...cfg });
  return [{ name: 'Спинка', count: 1, size: `${m.H} × ${S} × ${T}` }, { name: 'Полиця з шипом', count: 1, size: `${m.B} × ${S} × ${T}` }];
}

function kit(cfg) {
  const { F, S, T } = cfg, m = marks(cfg);
  return [
    ['Інструменти', ['олівець, лінійка, косинець, транспортир', 'ножівка з дрібним зубом', 'лобзик', 'струбцина, лещата', `свердла ${[...new Set([m.drill, PORT, ARCH])].join(', ')} мм`,
      'напилок, брусок для шліфування', 'випалювач', 'захисні окуляри']],
    ['Матеріали', [`дошка ${S} × ${T} мм, ${m.plank / 10} см`, 'шліфувальний папір: зерно 80, 120, 180', 'папір і копірка', 'олія, дві ганчірки', `телефон до ${F} мм заввишки й кабель, щоб приміряти`]],
  ];
}

/** Креслення: спинка, полиця зверху й складена підставка збоку. */
function drawing(cfg, width) {
  const { S, T, L } = cfg, m = marks(cfg), { H, B, n, side, tilt } = m;
  const c = Math.cos(tilt), q = Math.sin(tilt), spin = ([y, z]) => [y * c - z * q, y * q + z * c];
  const back = [[0, 0], [T, 0], [T, H], [0, H]].map(spin), rest = [[T, LOW], [T + LEDGE, LOW], [T + LEDGE, LOW + T], [T, LOW + T]].map(spin), tail = [[0, LOW], [-L, LOW], [-L, LOW + T], [0, LOW + T]].map(spin);
  const all = [...back, ...rest, ...tail], y0 = Math.min(...all.map((p) => p[0])), deep = Math.max(...all.map((p) => p[0])) - y0, high = Math.max(...all.map((p) => p[1]));
  const wide = width >= 560, left = 34, middle = 70, right = 44, top = 30;
  const k = Math.min((width - left - middle - right - (wide ? 20 : 0)) / (2 * S + (wide ? deep : 0)), 1.5), px = (v) => v * k;
  const used = left + middle + right + px(2 * S + (wide ? deep : 0)) + (wide ? 20 : 0), x0 = (width - used) / 2 + left, x1 = x0 + px(S) + middle;
  const floor = top + px(H), at = ([u, v]) => [x0 + px(u), floor - px(v)];
  const front = name(x0, 14, 'Спинка') + contour(board(S, H).map(at)) + contour(slot(m, T).map(at))
    + across(x0 + px(side), x0 + px(side + n), floor - px(LOW + T) - 14, floor - px(LOW + T) - 3, n) + across(x0, x0 + px(S), floor + 24, floor + 3, S)
    + along(top, floor, x0 - 16, x0 - 3, H) + along(floor - px(LOW), floor, x0 + px(S) + 24, x0 + px(S) + 3, LOW);
  const end = top + px(B), bt = ([u, v]) => [x1 + px(u), end - px(v)];
  const plate = name(x1, 14, 'Полиця') + contour(shelf(m, S).map(bt)) + circle(...bt([S / 2, m.port]), px(PORT / 2))
    + along(top, end, x1 - 16, x1 + px(side) - 3, B) + along(end - px(LEDGE), end, x1 + px(S) + 22, x1 + px(S) + 3, LEDGE)
    + across(x1, x1 + px(S), end + 24, end + 3, S);
  const far = wide ? k : Math.max(k, 1), sx = wide ? x1 + px(S) + 50 : (width - deep * far) / 2, below = wide ? floor : floor + 74 + high * far, st = ([y, z]) => [sx + (y - y0) * far, below - z * far];
  const foot = st([0, 0]), r = 30, turnAt = Math.PI / 2 + tilt, ray = (t) => [foot[0] + r * Math.cos(t), foot[1] - r * Math.sin(t)];
  const aside = name(sx, below - high * far - 14, 'Збоку') + contour(back.map(st)) + contour(rest.map(st)) + contour(tail.map(st)) + line(sx - 6, below, sx + deep * far + 6, below, 'dim')
    + `<path d="M${ray(Math.PI).map((v) => v.toFixed(1)).join(' ')}A${r} ${r} 0 0 1 ${ray(turnAt).map((v) => v.toFixed(1)).join(' ')}" fill="none" stroke="var(--mute)" stroke-width="1"/>`
    + note(foot[0] - r - 6, below + 18, [`${m.angle}°`]);
  const rows = [`Гніздо ${n} × ${T}, шип ${n} мм`, `Арка: отвір ${ARCH}, центр ${AXIS} мм від низу`, `Під кабель: отвір ${PORT}, центр ${m.port} мм від краю`], foots = below + (wide ? 58 : 46);
  return plan(width, foots + 46, `Креслення підставки: спинка ${H} на ${S} мм із гніздом ${n} на ${T}, полиця ${B} на ${S} з шипом ${n} мм, спинка нахилена під ${m.angle} градусів`,
    front + plate + aside + note(Math.max(6, Math.min(x0, width - 300)), foots, rows));
}

function validate(cfg) {
  const { F, S, T, L } = cfg;
  if ([F, S, T, L].some((v) => !(v > 0))) return 'Уведіть усі розміри.';
  if (F < 110 || F > 200) return 'Телефон має бути від 110 до 200 мм заввишки. Для планшета потрібна ширша підставка.';
  if (S < 70 || S > 130) return 'Дошка має бути від 70 до 130 мм завширшки.';
  if (T < 12 || T > 25) return 'Дошка має бути від 12 до 25 мм завтовшки: у тоншій шип хитатиметься, а товща закриє штекер.';
  const least = Math.max(80, five(F * .6));
  if (L < least) return `Шип закороткий: хоча б ${least} мм, інакше підставка перекинеться назад, коли торкнутися екрана вгорі.`;
  if (L > 160) return 'Шип задовгий: щонайбільше 160 мм, інакше спинка стане майже прямо й телефон падатиме вперед.';
  return '';
}

function advice(cfg, students, spare) {
  const { S, T } = cfg, m = marks(cfg), sets = students + spare;
  return {
    summary: `Дошки ${S} × ${T} мм піде ${metres(m.plank * sets)} м. Ні клею, ні шурупів не треба. Пропили й невеликий запас на торці враховано.`,
    prepare: [
      `Беріть суху стругану дошку без сучків. Кожному учневі дайте відрізок ${m.plank / 10} см. Обрізки з боків шипа лишіть: на них зручно пробувати випалювач.`,
      `Товщину дошки поміряйте штангенциркулем. Якщо вона не ${T} мм, впишіть свою вище: від неї залежить висота гнізда.`,
      'Кут спинки задає довжина шипа: довший шип ставить її прямше. Дайте групам різну довжину, і хай порівняють кути. Тангенс кута дорівнює довжині шипа, поділеній на 55.',
      `Отвори ${PORT} і ${ARCH} мм свердліть перовим свердлом або свердлом Форстнера, найкраще на верстаті. Немає ${ARCH} мм? Арку можна випиляти лобзиком.`,
      'Гніздо в товстій дошці ручним лобзиком пиляти довго. Якщо час обмежений, пройдіть його електролобзиком самі, а учням лишіть підгонку напилком.',
      'Щоб дерево було темне, як горіх, покрийте його морилкою до олії. Випалений малюнок на темному видно гірше, тому лінії робіть глибші.',
      RAGS,
    ],
  };
}

export default {
  id: 'pidstavka',
  title: 'Підставка для телефона',
  grade: '7–8 клас',
  material: 'дерево',
  lead: 'Дві деталі, жодного шурупа',
  about: 'Шип полиці проходить крізь спинку, спускається до столу й стає задньою ніжкою. Тому підставка тримається без клею й розбирається. Кабель іде крізь отвір у полиці та арку, тож телефон заряджається стоячи.',

  defaults: { F: 160, S: 90, T: 18, L: 120 },
  summary: (cfg) => `телефон до ${cfg.F} мм, дошка ${cfg.S} × ${cfg.T} мм, шип ${cfg.L} мм, нахил ${marks(cfg).angle}°`,
  sizesNote: 'Телефон міряйте в чохлі, під нього рахується висота спинки. Довжину шипа міряйте позаду спинки: що він довший, то пряміше стоїть спинка.',
  sizes: [['F', 'Висота телефона'], ['S', 'Ширина дошки'], ['T', 'Товщина дошки'], ['L', 'Довжина шипа']],
  choices: [],

  looks: [['parts', 'Деталі'], ['apart', 'З’єднання'], ['ready', 'Готова']],
  intro: ['apart', 'stand'],
  cover: 'ready',
  scene, steps, parts, kit, drawing, validate, advice,

  // Критерій, далі що означає 3, 2 і 1 бал
  criteria: [
    ['З’єднання', 'шип заходить туго, уступи прилягають', 'шип трохи бовтається', 'шип випадає або гніздо тріснуло'],
    ['Стійкість', 'не хитається, телефон стоїть надійно', 'ледь хитається', 'телефон сповзає або підставка падає'],
    ['Отвори', 'кабель проходить вільно, краї чисті', 'є сколи навколо отворів', 'штекер не проходить'],
    ['Оздоблення', 'малюнок чіткий, дерево гладеньке', 'є подряпини або темні плями', 'багато нерівностей, лінії криві'],
  ],
};
