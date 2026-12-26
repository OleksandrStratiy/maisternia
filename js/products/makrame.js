// Виріб «Макраме»: квадратний вузол і два вироби з нього, браслет і підвісне кашпо.
//
// Вузол однаковий в обох: дві нитки посередині стоять, дві крайні їх обплітають, раз ліворуч, раз праворуч.
//   L — обхват зап’ястя для браслета, D — діаметр горщика для кашпо

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { cord, cylinder, scissors } from '../draw.js';
import { finish } from './dribnytsi.js';
import { across, along, line, name, plan } from './plan.js';
import { dot } from './shapes.js';

const COTTON = { line: '#8f7a4e', fill: '#fff5dd' }, SEA = { line: '#0f4a52', fill: '#38a3a5' }, CORAL = { line: '#8a2f1c', fill: '#f0785a' };
const THIN = 2, THICK = 4, DROP = 450, STEP = 2.6;      // шнур браслета й кашпо, підвіс кашпо, крок вузла в товщинах шнура
const round = (v, n) => Math.ceil(v / n) * n;
const bracelet = ({ L }) => { const long = L - 20, knots = Math.round(long / (THIN * STEP)); return { long, knots, core: round(2 * (L + 200), 50), work: round(2 * (long * 3.2 + 160), 50) }; };
const hanger = ({ D }) => ({ each: round(2 * ((DROP + D * 1.4) * 1.75 + 220), 100), first: 8, gap: 100, second: Math.round(D * .55), pot: Math.round(D * .85), full: DROP + D + 200 });

/** Ланцюжок квадратних вузлів від a до b. side — куди виступають петлі. */
const chain = (a, b, side, d, look, work = look) => (tools) => {
  const go = (t, q) => a.map((v, i) => v + (b[i] - v) * t + side[i] * q), n = Math.max(2, Math.round(Math.hypot(...a.map((v, i) => b[i] - v)) / (d * STEP))), r = d * 1.35;
  let svg = [-.55, .55].map((q) => cord([go(0, q * d), go(.5, q * d), go(1, q * d)], d, look)(tools)).join('');
  for (let i = 0; i < n; i++) { const way = i % 2 ? -1 : 1, t = (v) => (i + v) / n; svg += cord([go(t(.05), way * r), go(t(.35), way * (r + d * .55)), go(t(.8), way * r * .9), go(t(.95), 0)], d, work)(tools) + cord([go(t(.1), -way * r * 1.05), go(t(.42), 0), go(t(.72), way * r * 1.05)], d, work)(tools); }
  return svg;
};

/** Навчальний малюнок: чотири нитки на столі. second — друга половина вузла, перша вже затягнута вище. */
function halfKnot(s, second) {
  const d = 8, X = 75, way = second ? -1 : 1, top = second ? 44 : 0, at = (u, v) => [X + u * way, 20 + top + v, 5];
  const over = SEA, under = CORAL;       // та сама нитка щоразу йде поверх, лише з іншого боку
  s.slab('board', [[0, 0], [150, 0], [150, 190], [0, 190]], -8, 0, 2, { mat: 'bench' });
  s.add('knot', [10, 6, 1], [140, 186, 10], 0, { draw: (tools) => {
    const go = (list, look) => cord(list, d, look)(tools), p = (list) => list.map(([u, v]) => at(u, v)), flat = (list) => list.map(([x, y]) => [X + x, y, 5]);
    let svg = second ? go(flat([[30, 32], [0, 21], [-26, 13]]), CORAL) : '';
    svg += go(p([[34, 62], [22, 56], [0, 42], [-22, 28], [-34, 21]]), under);
    svg += [-6, 6].map((u) => go(flat([[u, 4], [u, 95], [u, 186]]), COTTON)).join('');
    if (second) svg += go(flat([[-34, 4], [-34, 18], [-20, 27], [0, 30], [20, 33], [33, 42], [34, 72]]), SEA) + go(flat([[34, 4], [35, 24], [30, 32], [27, 31]]), CORAL) + go(flat([[-24, 14], [-38, 12], [-42, 32], [-34, 72]]), CORAL);
    svg += go(p([[-34, second ? 4 : -16], [-35, 30], [-26, 46], [0, 56], [26, 62], [44, 72], [48, 110]]), over);
    svg += go(p([[34, second ? 4 : -16], [36, 30], [38, 52], [34, 62], [28, 60]]), under) + go(p([[-22, 28], [-36, 20], [-52, 26], [-56, 60]]), under);
    return svg;
  } });
  s.arrows.push({ path: [at(48, 114), at(50, 134)] }, { path: [at(-56, 64), at(-58, 84)] });
  s.label(at(0, 56), way > 0 ? [-5, 4.4] : [7, 2], second ? 'тепер права|поверх середніх' : 'ліва поверх|середніх');
  s.label(at(-46, 22), way > 0 ? [-3, -2] : [4, -5], 'друга знизу|і крізь петлю');
  s.ground = -8; s.pad = [2, 3, 2.4, 3];
  s.alt = second ? 'Друга половина вузла: те саме дзеркально, права нитка лягає поверх середніх' : 'Перша половина квадратного вузла: ліва нитка лягає поверх двох середніх, права проходить під ними й виходить крізь ліву петлю';
}

function braslet(name, cfg) {
  const s = createScene(), m = bracelet(cfg), k = 1, y = 0, z = 2, side = [0, 1, 0], L = m.long;
  const strap = (from, to, tail = true) => s.add('chain', [from, -7, 0], [to + (tail ? 60 : 0), 7, 5], 0, { framed: true, draw: (tools) => (tail ? [-2, 2].map((q) => cord([[to - 4, q, z], [to + 20, q * 2.4, z], [to + 58, q * 5, z]], THIN, COTTON)(tools)).join('') : '') + chain([from, y, z], [to, y, z], side, THIN * k, COTTON, SEA)(tools) });
  const draw = {
    parts() { [[COTTON, 0, m.core], [SEA, 34, m.work]].forEach(([look, dy, long], i) => { s.add(`cord${i}`, [0, dy, 0], [150, dy + 22, 4], 0, { framed: true, draw: cord([[0, dy + 4, 2], [40, dy + 18, 2], [75, dy + 6, 2], [110, dy + 18, 2], [150, dy + 6, 2]], 3, look) }); s.label([110, dy + 18, 3], [2, i ? 3 : -3.4], `${i ? 'робоча' : 'осьова'}|${long} мм`); }); s.pad = [3, 3, 3, 1.4]; s.alt = 'Два шнури: світлий для осі й кольоровий робочий'; },
    ready() { s.add('ring', [-44, -32, 0], [44, 32, 16], 0, { framed: true, cast: [[-34, -34, 0], [34, -34, 0], [34, 34, 0], [-34, 34, 0]], draw: (tools) => {
      const n = 48, R = L / 2 / Math.PI + 6, p = (i, dz, dr = 0) => { const t = i / n * 2 * Math.PI; return [(R + dr) * Math.cos(t), (R + dr) * Math.sin(t), 8 + dz]; }, order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.cos(a / n * 2 * Math.PI - .785) - Math.cos(b / n * 2 * Math.PI - .785));
      return [-1.1, 1.1].map((dz) => cord(Array.from({ length: n + 1 }, (_, i) => p(i, dz)), THIN, COTTON)(tools)).join('') + order.map((i) => { const w = i % 2 ? -1 : 1; return cord([p(i, 3.4 * w), p(i + .5, 0, .8), p(i + 1, -3.4 * w)], THIN * 1.3, SEA)(tools); }).join('') + cord([[R * .7, R * .7, 8], [R * .95, R * .85, 2], [R * 1.3, R * .8, 1]], THIN, COTTON)(tools) + cord([[R * .7, R * .7, 8], [R * .8, R * 1, 2], [R * .75, R * 1.35, 1]], THIN, COTTON)(tools);
    } }); s.pad = [1.6, 1.6, 1.6, 1.6]; s.alt = 'Готовий браслет із квадратних вузлів'; },
    tie() { s.slab('board', [[-20, -34], [130, -34], [130, 34], [-20, 34]], -6, 0, 2, { mat: 'bench' }); s.add('tape', [-16, -12, .2], [-4, 12, .8], 0, { mat: 'white' }); s.add('cords', [-10, -20, 0], [120, 20, 4], 0, { framed: true, draw: (tools) => [-2, 2].map((q) => cord([[-10, q, 2], [60, q, 2], [126, q, 2]], THIN * 1.4, COTTON)(tools)).join('') + cord([[126, -24, 2], [60, -18, 2], [26, -10, 2], [20, 0, 3], [26, 10, 2], [60, 18, 2], [126, 24, 2]], THIN * 1.4, SEA)(tools) }); s.label([22, 0, 4], [-2, -4], 'середина|робочої'); s.label([-10, 10, 1], [-1.6, 3], 'скотч'); s.ground = -6; s.pad = [3.4, 1.4, 2.4, 2]; s.alt = 'Осьовий шнур складено вдвоє й приклеєно до дощечки, робочий підкладено під нього серединою'; },
    left() { halfKnot(s, false); }, right() { halfKnot(s, true); },
    braid() { strap(0, L * .6); s.dims.push({ from: [0, 8, 0], to: [L * .6, 8, 0], out: [0, 1, 0], text: `до ${L} мм` }); s.pad = [1.6, 1.6, 3, 1.6]; s.alt = 'Вузли один за одним утворюють смужку браслета'; },
    close() { strap(0, L); const p = [L + 40, 12, 3]; s.add('scissors', p, [p[0] + 60, p[1] + 90, 12], 0, { framed: true, draw: scissors(p, [.3, 1, .1]) }); s.label([L, 0, 4], [-1, -4], 'кінці|в петлю'); s.pad = [3, 1.6, 1.4, 1.4]; s.alt = 'Кінці робочого шнура заправляють у вузли й обрізають'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

function kashpo(name, cfg) {
  const s = createScene(), { D } = cfg, m = hanger(cfg), r = D / 2, h = m.pot, long = DROP * .62, top = h + long;      // на малюнку підвіс коротший, ніж насправді
  /** Кашпо висить. upto: скільки зроблено — 1 ланцюжки, 2 перша сітка, 3 друга, 4 усе з горщиком. */
  const hang = (upto) => {
    const low = -m.second * .5 - 40, ang = [225, 315, 135, 45], P = (deg, R, z) => [R * Math.cos(deg * Math.PI / 180), R * Math.sin(deg * Math.PI / 180), z], side = (deg) => { const t = (deg + 90) * Math.PI / 180; return [Math.cos(t), Math.sin(t), 0]; };
    const k1 = top - 60 - long * .45, rim = h + 18, mid = h * .42, pot = upto === 4, R = pot ? r + 3 : r * .8;
    s.add('hanger', [-r - 6, -r - 6, low - 90], [r + 6, r + 6, top + 26], 0, { framed: true, cast: [[-r, -r, low], [r, -r, low], [r, r, low], [-r, r, low]], draw: (tools) => {
      const one = (list) => cord(list, THICK, COTTON)(tools), column = (deg) => {
        const a = P(deg, 6, top - 14), b = P(deg, R * .32, top - 60), c = P(deg, R * .32 + (R * .5) * .6, k1), e = P(deg, R, rim), q = side(deg), off = (p, v) => p.map((x, i) => x + q[i] * v);
        let svg = [-5, -2, 2, 5].map((v) => one([a, off(b, v * .8)])).join('') + chain(b, c, q, THICK, COTTON)(tools);
        if (upto < 2) return svg + [-6, -2, 2, 6].map((v) => one([off(c, v), off(P(deg, R * .8, k1 - 60), v * 1.6), off(P(deg, R * .8, k1 - 130), v * 2.4)])).join('');
        return svg + [-1, 1].map((w) => [0, 3].map((d) => one([off(c, w * (2 + d)), off(e, w * (R * .3 + d)), P(deg + w * (44 - d), R, mid + 26)])).join('')).join('');
      };
      const net = (deg) => { const a = P(deg + 45, R, mid + 28), b = P(deg + 45, R * .98, mid - 14), q = side(deg + 45); let svg = chain(a, b, q, THICK, COTTON)(tools); if (upto >= 3) svg += [-1, 1].map((w) => [2, 5].map((d) => one([b.map((x, i) => x + q[i] * w * d), P(deg + 45 + w * 22, R * .8, -6), P(deg + 45 + w * 5, 5, low + 6)])).join('')).join(''); else svg += [-5, -2, 2, 5].map((v) => one([b.map((x, i) => x + q[i] * v), b.map((x, i) => (i === 2 ? x - 90 : x + q[i] * v * 2))])).join(''); return svg; };
      const back = (deg) => Math.cos((deg - 45) * Math.PI / 180) < -.01, all = upto >= 2 ? ang : [];
      const potSvg = pot ? ((t) => cylinder([0, 0], 0, h, r * .94, ['#e08a5c', '#b35c34', '#5a3a22', '#6e3013'])(t) + cylinder([0, 0], h, h + 14, r, ['#ea9a6c', '#c06a40', '#4a2f1a', '#6e3013'])(t) + [[-.3, .1, 60], [.2, -.2, 84], [.35, .3, 52], [-.05, .2, 74], [-.35, -.3, 66]].map(([x, y, z], i) => leafy([x * r, y * r, h + 12], z, i)(t)).join(''))(tools) : '';
      const tail = upto >= 3 ? [-9, -5, -1, 3, 7].map((v) => one([[v * .3, -v * .3, low], [v, -v, low - 80]])).join('') + [0, 5, 10].map((v) => one([[-8, 8, low + 2 - v], [0, 0, low - 4 - v], [8, -8, low + 2 - v]])).join('') : '';
      return ang.filter(back).map(column).join('') + all.filter((a) => back(a + 45)).map(net).join('') + potSvg + tail + ang.filter((a) => !back(a)).sort((a, b) => Math.cos((a - 45) * Math.PI / 180) - Math.cos((b - 45) * Math.PI / 180)).map(column).join('') + all.filter((a) => !back(a + 45)).map(net).join('')
        + cord(Array.from({ length: 25 }, (_, i) => { const t = i / 12 * Math.PI; return [16 * Math.cos(t), -16 * Math.cos(t), top + 6 + 20 * Math.sin(t)]; }), 5, { line: '#7a4c1c', fill: '#e0ab66' })(tools);
    } });
    s.ground = null;
  };
  const draw = {
    parts() { s.add('coil', [0, 0, 0], [150, 150, 24], 0, { framed: true, draw: (tools) => [0, 1, 2, 3, 4].map((i) => cord(Array.from({ length: 37 }, (_, n) => { const t = n / 18 * Math.PI, R = 62 - (i % 2) * 5; return [75 + R * Math.cos(t), 75 + R * Math.sin(t), 2 + i * 4]; }), THICK, COTTON)(tools)).join('') }); s.add('ring', [170, 40, 0], [230, 100, 5], 0, { framed: true, draw: cord(Array.from({ length: 37 }, (_, n) => { const t = n / 18 * Math.PI; return [200 + 25 * Math.cos(t), 70 + 25 * Math.sin(t), 3]; }), 7, { line: '#7a4c1c', fill: '#e0ab66' }) }); s.label([75, 137, 20], [-1.6, 3], `8 шнурів по|${m.each} мм`); s.label([200, 95, 4], [1.4, 2.4], 'кільце|40–50 мм'); s.pad = [1.4, 1.4, 3, 2]; s.alt = 'Моток шнура й дерев’яне кільце'; },
    ready() { hang(4); s.pad = [1, 1.2, 1, 1.2]; s.alt = 'Горщик із рослиною висить у плетеному кашпо, унизу китиця'; },
    tie() { s.add('ring', [-30, -10, 0], [30, 10, 60], 0, { framed: true, draw: (tools) => [-13, -9, -5, -1, 3, 7, 11, 15].map((x) => cord([[x, 0, 6], [x, 0, -70]], THICK, COTTON)(tools) + cord([[x + 2, 0, 6], [x + 2.4, 0, -70]], THICK, COTTON)(tools)).join('') + cord(Array.from({ length: 37 }, (_, n) => { const t = n / 18 * Math.PI; return [25 * Math.cos(t) + 1, 0, 30 + 25 * Math.sin(t)]; }), 6, { line: '#7a4c1c', fill: '#e0ab66' })(tools) + [-13, -9, -5, -1, 3, 7, 11, 15].map((x) => cord([[x, 1, -6], [x + .6, 2, 6 + Math.abs(x) * .18], [x + 2, 1, 14 + Math.abs(x) * .3]], THICK, COTTON)(tools)).join('') + [0, 5, 10].map((v) => cord([[-18, 3, -14 - v], [1, 4, -17 - v], [20, 3, -14 - v]], THICK, SEA)(tools)).join('') }); s.items[0].a = [-30, -10, -70]; s.ground = null; s.label([18, 3, -18], [3, 1], 'обмотка'); s.label([20, 0, 46], [3, -2], 'середина шнурів|у кільці'); s.pad = [1.6, 7, 1.4, 1.4]; s.alt = 'Вісім шнурів перекинуто через кільце серединою і стягнуто обмоткою'; },
    left() { halfKnot(s, false); }, right() { halfKnot(s, true); },
    braid() { hang(1); s.label([0, 0, top - 120], [5, -1], `чотири ланцюжки|по ${m.first} вузлів`); s.pad = [1.2, 6, 1.2, 1.2]; s.alt = 'З кільця звисають чотири ланцюжки квадратних вузлів'; },
    close() { hang(3); s.label([r * .5, r * .8, h * .42], [4, -1], 'по дві нитки|від сусідів'); s.label([0, 0, -m.second * .5 - 44], [4, 0], 'обмотка|й китиця'); s.pad = [1.2, 6, 1.2, 1.2]; s.alt = 'Сусідні ланцюжки з’єднано вузлами в сітку, унизу всі нитки стягнуто'; },
  };
  (draw[name] || draw.ready)();
  return s;
}
/** Листок рослини: стебло й пляма. */
const leafy = ([x, y, z], up, i) => ({ at, polygon, stroke, print }) => { const lean = (i - 2) * 11, tip = [x + lean, y - lean * .4, z + up], w = 9; const a = at([x, y, z]), b = at(tip), n = [(b[1] - a[1]), -(b[0] - a[0])], L = Math.hypot(...n) || 1, k = Math.hypot(b[0] - a[0], b[1] - a[1]) / up; const q = (t, v) => [a[0] + (b[0] - a[0]) * t + n[0] / L * v * k, a[1] + (b[1] - a[1]) * t + n[1] / L * v * k]; return `<path d="${polygon([q(0, 1), q(.4, w), q(.7, w * .8), q(1, 0), q(.7, -w * .8), q(.4, -w), q(0, -1)])}" fill="${print ? '#ddd' : ['#3f9a68', '#57b37f', '#2f7d54'][i % 3]}" stroke="${print ? '#000' : '#0f3d2c'}" stroke-width="1" stroke-linejoin="round"/>` + stroke([q(.05, 0), q(.9, 0)], print ? '#777' : '#1f5c3c', 1); };

const HALF = [
  (stage) => ({ id: 'left', stage, title: 'Перша половина вузла', text: ['Дві середні нитки натягни й не чіпай, працюють лише крайні. Ліву поклади поверх середніх, як цифру 4.', 'Праву опусти поверх лівої, заведи під середні й виведи вгору крізь петлю ліворуч. Потягни обидві крайні в боки.'], checks: ['Середні нитки лишилися прямими', 'Вузол затягнуто щільно'] }),
  (stage) => ({ id: 'right', stage, title: 'Друга половина вузла', text: ['Тепер дзеркально: права лягає поверх середніх, ліва поверх неї, під середні й крізь петлю праворуч. Затягни. Обидві половини разом — один квадратний вузол.', 'Загубив, з якого боку починати? Подивися на вертикальну петельку збоку вузла: з її боку й починай.'], checks: ['Вузол плаский, не закручується', 'Петельки по боках чергуються'], teacher: { text: 'Перший вузол перевірено' } }),
];
const designs = [
  {
    id: 'braslet', title: 'Браслет', facts: () => 'Один урок, два кольори', about: 'Смужка квадратних вузлів за один урок. На ньому найлегше навчитися самого вузла.', scene: braslet,
    steps: (cfg) => { const m = bracelet(cfg); return [
      { id: 'tie', stage: 'Підготовка', title: 'Відріж і закріпи шнури', text: [`Відріж осьовий шнур ${m.core} мм і робочий ${m.work} мм іншого кольору. Осьовий склади навпіл, петлю приклей скотчем до столу або дощечки.`, 'Робочий підклади серединою під осьовий, за 2 см від петлі. Посередині дві осьові нитки, по боках робочі.'], checks: ['Кінці робочого шнура однакові', 'Осьові нитки натягнуто'] },
      ...HALF.map((f) => f('Плетіння')),
      { id: 'braid', stage: 'Плетіння', title: 'Плети смужку', text: [`Повторюй обидві половини по черзі, щоразу підсуваючи вузол угору. Потрібна смужка ${m.long} мм, це приблизно ${m.knots} половинок.`, 'Тягни щоразу з однаковою силою. Помилився — розпусти до помилки, а не ховай її.'], checks: ['Краї рівні', `Довжина ${m.long} мм`] },
      { id: 'close', stage: 'Завершення', title: 'Закріпи кінці', text: ['Кінці робочого шнура протягни голкою під два останні вузли зі споду й відріж за 2 мм. Краплина клею втримає їх.', 'Застібка: кінці осьового шнура зав’яжи разом товстим вузлом, який проходить у петлю на другому кінці.'], checks: ['Кінці не вилазять', 'Вузол тримається в петлі'] },
      finish('Завершення', 'Надягни браслет і поворуши рукою: він не має розстібнутися чи закрутитися.'),
    ]; },
    parts: (cfg) => { const m = bracelet(cfg); return [{ name: `Осьовий шнур ${THIN} мм`, count: 1, size: String(m.core) }, { name: `Робочий шнур ${THIN} мм`, count: 1, size: String(m.work) }]; },
    kit: (cfg) => { const m = bracelet(cfg); return [['Інструменти', ['ножиці, лінійка', 'скотч, дощечка або планшет із затискачем', 'голка з великим вушком']], ['Матеріали', [`бавовняний або вощений шнур ${THIN} мм: ${m.core} мм одного кольору й ${m.work} мм другого`, 'краплина клею']]]; },
    advice: (cfg, sets) => { const m = bracelet(cfg); return { summary: `Шнура ${THIN} мм треба ${dot(Math.ceil(m.core * sets / 100) / 10)} м для осі та ${dot(Math.ceil(m.work * sets / 100) / 10)} м робочого.`, prepare: ['Відміряйте шнури заздалегідь: на це йде найбільше часу.', 'Почніть із великого вузла на дошці з товстої мотузки чотирьох кольорів.', 'Шнур того самого кольору плутає: для першого разу беріть вісь і робочий різні.', 'Хто закінчив раніше, хай вплете намистину: її надягають на дві осьові нитки.'] }; },
    drawing(cfg, width) { const m = bracelet(cfg), k = Math.min((width - 60) / (m.long + 60), 2), x = 30, y = 60; return plan(width, 150, `Браслет: сплетена смужка ${m.long} мм, петля й вузол`, name(4, 14, 'Готовий браслет') + `<circle cx="${x + 8 * k}" cy="${y}" r="${8 * k}" fill="none" stroke="var(--ink)" stroke-width="2"/>` + `<rect x="${x + 18 * k}" y="${y - 7}" width="${m.long * k}" height="14" fill="none" stroke="var(--ink)" stroke-width="2"/>` + Array.from({ length: Math.floor(m.long / 6) }, (_, i) => line(x + (18 + i * 6) * k, y - 7, x + (22 + i * 6) * k, y + 7, 'dim')).join('') + line(x + (18 + m.long) * k, y, x + (38 + m.long) * k, y) + `<circle cx="${x + (40 + m.long) * k}" cy="${y}" r="5" fill="var(--ink)"/>` + across(x + 18 * k, x + (18 + m.long) * k, y + 38, y + 10, m.long) + name(4, 130, 'Петля') + name(x + (m.long - 20) * k, 130, 'Вузол-ґудзик')); },
  },
  {
    id: 'kashpo', title: 'Кашпо', facts: ({ D }) => `Для горщика ${D} мм`, about: 'Підвіс для вазона з восьми шнурів. Той самий вузол, що й у браслеті, а сітка внизу сама обіймає горщик.', scene: kashpo,
    steps: (cfg) => { const m = hanger(cfg); return [
      { id: 'tie', stage: 'Підготовка', title: 'Навісь шнури на кільце', text: [`Відріж 8 шнурів по ${m.each} мм. Перекинь усі через кільце так, щоб воно було посередині: униз звисає 16 ниток.`, 'Стягни їх під кільцем обмоткою: півметровий шматок шнура намотай щільно 6–8 разів, кінець протягни в петлю. Повісь кільце на гачок на рівні очей.'], checks: ['Усі кінці однакові завдовжки', 'Обмотка не сповзає'] },
      ...HALF.map((f) => f('Плетіння')),
      { id: 'braid', stage: 'Плетіння', title: 'Сплети чотири ланцюжки', text: [`Поділи 16 ниток на чотири групи по чотири. У кожній сплети ${m.first} квадратних вузлів підряд, починай за 5 см від обмотки.`, 'Рахуй вузли вголос або став позначки: ланцюжки мають бути однакові.'], checks: [`У кожному ланцюжку ${m.first} вузлів`, 'Ланцюжки закінчуються на одній висоті'], teacher: { text: 'Ланцюжки перевірено' } },
      { id: 'close', stage: 'Плетіння', title: 'З’єднай у сітку й стягни', text: [`Відступи ${m.gap} мм. Візьми дві праві нитки одного ланцюжка й дві ліві сусіднього і сплети два вузли. Так по колу чотири рази, останній з’єднує четвертий ланцюжок із першим.`, `Відступи ще ${m.second} мм і стягни всі 16 ниток обмоткою. Постав горщик і перевір, чи сидить рівно. Кінці підріж і розпуши в китицю 12 см.`], warn: 'Приміряй із порожнім пластиковим горщиком і над столом.', checks: ['Чотири вузли сітки на одній висоті', 'Горщик стоїть рівно й не вислизає'] },
      finish('Завершення', 'Повісь кашпо з горщиком і легенько розгойдай: нахилу немає, вузли не повзуть.'),
    ]; },
    parts: (cfg) => [{ name: `Шнур ${THICK} мм`, count: 8, size: String(hanger(cfg).each) }, { name: 'Кільце', count: 1, size: '40–50' }],
    kit: (cfg) => [['Інструменти', ['ножиці, рулетка', 'гачок або спинка стільця, щоб підвісити', 'гребінець для китиці']], ['Матеріали', [`бавовняний шнур ${THICK} мм: ${dot(hanger(cfg).each * 8 / 1000)} м`, 'дерев’яне або металеве кільце 40–50 мм', `горщик діаметром ${cfg.D} мм`]]],
    advice: (cfg, sets) => { const m = hanger(cfg); return { summary: `Шнура ${THICK} мм треба ${Math.ceil((m.each * 8 / 1000 + .5) * sets)} м, кілець ${sets}. Кашпо плетуть і вдвох, тоді всього вдвічі менше.`, prepare: ['Продумайте, де висітимуть кільця: спинки стільців, штанга, мотузка між партами.', 'Якщо клас не знає квадратного вузла, спершу дайте урок із браслетом.', 'Шнура краще відміряти із запасом: дотягнути закороткий неможливо, а довгий стане китицею.', 'Горщик із землею важить до 2 кг. Гачок у стелі чи стіні має кріпити дорослий.'] }; },
    drawing(cfg, width) {
      const m = hanger(cfg), H = 30 + DROP * .6 + m.gap + m.second + 160, k = Math.min(430 / H, 1), cx = width / 2, y0 = 30, y = (v) => y0 + v * k, a = 60, b = a + DROP * .5, c = b + m.gap, e = c + 26, f = e + m.second, xs = [-1.5, -.5, .5, 1.5].map((v) => cx + v * Math.min(70, width * .17));
      return plan(width, y(f + 130), `Схема кашпо: ланцюжки, сітка через ${m.gap} мм, стягнути ще за ${m.second} мм`, `<circle cx="${cx}" cy="${y(10)}" r="${20 * k}" fill="none" stroke="var(--ink)" stroke-width="3"/>` + xs.map((x) => line(cx, y(34), x, y(a)) + `<rect x="${x - 6}" y="${y(a)}" width="12" height="${(b - a) * k}" fill="none" stroke="var(--ink)" stroke-width="2"/>`).join('')
        + xs.flatMap((x, i) => [i ? line(x, y(b), (x + xs[i - 1]) / 2, y(c)) : line(x, y(b), x - 20, y(c), 'hidden'), i < 3 ? line(x, y(b), (x + xs[i + 1]) / 2, y(c)) : line(x, y(b), x + 20, y(c), 'hidden')]).join('') + xs.slice(1).map((x, i) => { const u = (x + xs[i]) / 2; return `<rect x="${u - 6}" y="${y(c)}" width="12" height="${26 * k}" fill="none" stroke="var(--ink)" stroke-width="2"/>` + line(u, y(e), cx, y(f)); }).join('')
        + `<rect x="${cx - 7}" y="${y(f)}" width="14" height="${20 * k}" fill="none" stroke="var(--ink)" stroke-width="2"/>` + [-12, -6, 0, 6, 12].map((v) => line(cx, y(f + 20), cx + v, y(f + 125))).join('') + along(y(b), y(c), xs[3] + 38, xs[3] + 8, m.gap) + along(y(e), y(f), xs[3] + 38, xs[3] - 20, m.second) + name(4, y((a + b) / 2), `${m.first} вузлів`) + name(4, y(c + 18), '2 вузли') + name(4, y(f + 14), 'обмотка'));
    },
  },
];

export default withDesigns(designs, {
  id: 'makrame', tech: ['pletinnia'], title: 'Макраме', grade: '5–8 клас', material: 'шнур, браслет або кашпо',
  theory: { left: 'vuzly', right: 'vuzly', braid: 'vuzly' },
  about: 'Один вузол, який варто вивчити раз, і з нього виходить браслет або підвісне кашпо. Інструментів майже не треба.',
  defaults: { design: '', L: 160, D: 130 },
  summary: ({ design, L, D }) => (design === 'braslet' ? `усі плетуть браслет, зап’ястя ${L} мм` : design === 'kashpo' ? `усі плетуть кашпо, горщик ${D} мм` : `браслет на ${L} мм або кашпо для горщика ${D} мм`),
  sizesNote: 'Довжину шнурів порахує сайт, із запасом на вузли.', sizes: [['L', 'Обхват зап’ястя, для браслета'], ['D', 'Діаметр горщика, для кашпо']], choices: [],
  looks: [['parts', 'Шнури'], ['left', 'Вузол'], ['ready', 'Готове']], intro: ['parts', 'left', 'ready'],
  cover: (cfg) => { const s = together([[kashpo('ready', cfg), 0, 0]]); s.alt = 'Плетене кашпо з рослиною'; s.pad = [.8, 1, .8, 1]; s.ground = null; return s; },
  validate: ({ L, D }) => (!(L >= 130 && L <= 200) ? 'Обхват зап’ястя має бути від 130 до 200 мм.' : !(D >= 100 && D <= 200) ? 'Горщик має бути від 100 до 200 мм.' : ''),
  criteria: [
    ['Вузли', 'усі однакові, затягнуті щільно', 'кілька слабших', 'вузли різні або розв’язуються'],
    ['Рівність', 'смужки прямі, не закручені', 'в одному місці закрутилося', 'плетіння перекошене'],
    ['Розміри', 'за карткою', 'похибка до 1 см', 'не підходить за розміром'],
    ['Завершення', 'кінці сховано або підрізано рівно', 'видно один кінець', 'кінці розпускаються'],
  ],
});
