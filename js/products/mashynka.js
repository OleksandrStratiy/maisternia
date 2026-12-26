// Виріб «Машинка на гумовому моторі»: рама з рейок, чотири фанерні колеса, гумка закручується навколо задньої осі.
//
// Машинка їде праворуч уздовж x, осі коліс — уздовж y. Розміри в міліметрах:
//   L, W — довжина й ширина рами, D — діаметр колеса, P — фанера на колеса

import { createScene } from '../iso.js';
import { handsaw, benchClamp, drillBit, fretwork } from './tools.js';
import { across, along, box, circle, line, name, plan } from './plan.js';
import { disc, dot, rect } from './shapes.js';
import { DRILL, SAW, CLAMP, metres } from './servetnytsia/shared.js';
import { FRET, ruler, sheet } from './shablon.js';

const T = 10, HIGH = 20;         // рейка рами: товщина й висота
const AXLE = 6, HOLE = 7;        // вісь і отвір для неї в рамі: вісь має крутитися вільно
const BEAD = 4, TIP = 5;         // намистина між колесом і рамою; кінчик осі зовні
const BACK = 40, BAR = 20;       // вісь від краю рами; ширина поперечки
const LAC = { mat: 'lac' }, WOOD = { mat: 'wood' }, HUE = '#ef7d2e', DARK = '#2c2b38';

const marks = ({ L, W, D, P }) => ({ R: D / 2, axle: W + 2 * (BEAD + P + TIP), wheel: [-BEAD - P, W + BEAD], xs: [BACK, L - BACK], hook: Math.round(L - BACK - D / 2 - 12), lap: Math.round(Math.PI * D), turn: Math.PI * AXLE });

function scene(title, cfg) {
  const { L, W, D, P } = cfg, m = marks(cfg), { R, xs, hook, wheel } = m, s = createScene(), { lines, arrows, dims } = s, z0 = R - HIGH / 2, deck = z0 + HIGH;
  const ring = (x, z, r, n = 40) => disc(x, z, r, n), rod = (id, x, y0, y1, z = R, extra = {}) => s.slab(id, ring(x, z, AXLE / 2, 14), y0, y1, 1, { mat: 'slat', ...extra });
  /** Вісь малюємо шматками: рама й колеса її закривають. */
  const axle = (id, x, far = true, near = true) => {
    if (far) { rod(`${id}-0`, x, wheel[0] - TIP, wheel[0]); s.slab(`${id}-b0`, ring(x, R, 5, 16), -BEAD, 0, 1, { mat: 'red' }); } else rod(`${id}-0`, x, wheel[0] - TIP, 0);
    rod(`${id}-1`, x, T, W - T);
    if (near) { s.slab(`${id}-b1`, ring(x, R, 5, 16), W, W + BEAD, 1, { mat: 'red' }); rod(`${id}-2`, x, W + BEAD + P, W + BEAD + P + TIP); } else rod(`${id}-2`, x, W, W + BEAD + P + TIP);
  };
  const roll = (id, x, y, { tyre = false, paint = true, spin = 0 } = {}) => {
    const shape = ring(x, R, R), face = (r, n = 40) => ring(x, R, r, n).map(([u, v]) => [u, y + P, v]);
    const spokes = Array.from({ length: 5 }, (_, i) => { const t = (i * 72 + spin) * Math.PI / 180; return { path: disc(x + R * .5 * Math.cos(t), R + R * .5 * Math.sin(t), R * .13, 14).map(([u, v]) => [u, y + P, v]), fill: '#fff3dc' }; });
    s.slab(id, shape, y, y + P, 1, { mat: 'ply', grain: 0, rims: tyre ? Object.fromEntries(shape.map((_, i) => [i, 'coal'])) : {}, over: paint ? [{ path: face(R * .82), fill: HUE }, ...spokes, { path: [...face(R * (tyre ? .95 : .82)), face(R * (tyre ? .95 : .82))[0]], stroke: tyre ? DARK : '#8a3d0c', width: tyre ? R * .1 : 1 }] : [] });
  };
  const wheels = (opts = {}) => xs.forEach((x, i) => wheel.forEach((y, j) => roll(`wheel${i}${j}`, x, y, { tyre: !i, spin: i * 30, ...opts })));
  const rails = (look = LAC, { gap = 0, holes = true } = {}) => [[-gap, 'rail0'], [W - T + gap, 'rail1']].map(([y, id]) => s.slab(id, rect(L, HIGH).map(([u, v]) => [u, v + z0]), y, y + T, 1, { ...look, grain: 0, holes: holes ? xs.map((x) => ({ face: 1, at: [x, R], r: HOLE / 2, depth: T })) : [] }));
  const bars = (look = LAC, up = 0) => [[0, 'bar0'], [hook, 'bar1']].map(([x, id]) => s.add(id, [x, 0, deck + up], [x + BAR, W, deck + T + up], 1, look));
  const frame = (look = LAC) => { rails(look, { holes: false }); bars(look); };
  const stroke2 = (path, wide, dark, light) => ({ at, stroke, print, k }) => stroke(path.map((p) => at(p)), print ? '#000' : dark, wide * k + 1.6) + stroke(path.map((p) => at(p)), print ? '#ddd' : light, wide * k);
  /** Гумка від гачка до штифта на осі. laps — скільки разів її вже намотано. */
  const rubber = (laps = 0) => {
    const mid = W / 2, x = BACK, end = [hook - 6, mid, deck - 4];
    s.add('peg', [x - 2, mid - 1.5, R + AXLE / 2], [x + 2, mid + 1.5, R + AXLE / 2 + 9], 2, { draw: stroke2([[x, mid, R + AXLE / 2 - 1], [x, mid, R + AXLE / 2 + 8]], 1.8, '#39434f', '#dfe5ee') });
    s.add('hook', [hook - 10, mid - 3, deck - 8], [hook + 4, mid + 3, deck - .1], 0, { draw: stroke2([[hook + 3, mid, deck], [hook + 1, mid, deck - 5], [hook - 6, mid, deck - 6], [hook - 8, mid, deck - 1]], 1.8, '#39434f', '#dfe5ee') });
    s.add('band', [x + 4, mid - 4, R], [hook - 6.1, mid + 4, deck - 2], 0, { draw: (tools) => [-2.6, 2.6].map((d) => stroke2([[x, mid + d * .7, R + AXLE / 2 + (laps ? 1 : 2)], [end[0], mid + d, end[2]]], 1.7, '#8a3a1c', '#e8a27a')(tools)).join('')
      + Array.from({ length: laps }, (_, i) => stroke2([-.9, -.3, .3, .9, 1.5].map((t) => [x + 4.2 * Math.sin(t), mid - 6 + i * 12 / Math.max(1, laps - 1), R + 4.2 * Math.cos(t)]), 1.7, '#8a3a1c', '#e8a27a')(tools)).join('') });
  };
  const whole = (laps = 4) => { wheels(); xs.forEach((x, i) => axle(`axle${i}`, x)); frame(); rubber(laps); };

  const draw = {
    parts() {
      const flat = (id, x, y, long, wide, look = WOOD) => s.add(id, [x, y, 0], [x + long, y + wide, T], 0, look);
      flat('rail0', 0, 0, L, HIGH); flat('rail1', 0, HIGH + 14, L, HIGH);
      flat('bar0', 0, 2 * (HIGH + 14), W, BAR); flat('bar1', W + 16, 2 * (HIGH + 14), W, BAR);
      for (let i = 0; i < 4; i++) s.slab(`wheel${i}`, disc(R + i * (D + 12), 3 * (HIGH + 14) + R + 4, R, 40), 0, P, 2, { mat: 'ply', grain: 0, holes: [{ face: 2, at: [R + i * (D + 12), 3 * (HIGH + 14) + R + 4], r: AXLE / 2, depth: P, floor: 'var(--field)' }] });
      for (const i of [0, 1]) s.slab(`rod${i}`, disc(L + 26 + i * 18, AXLE / 2, AXLE / 2, 14), 0, m.axle, 1, { mat: 'slat' });
      s.label([L * .7, 0, T], [1, -2.6], 'рейки рами');
      s.label([L + 44, 6, AXLE], [2.4, -1.6], 'осі');
      s.label([R, 3 * (HIGH + 14) + D, P], [-1.6, 2.6], 'колеса');
      s.label([2 * W + 16, 2 * (HIGH + 14) + 14, T], [2.6, 1.6], 'поперечки');
      s.pad = [2.6, 3, 2.4, 1.6];
      s.alt = 'Деталі машинки: дві рейки, дві поперечки, чотири колеса, дві осі';
    },
    apart() {
      const far = 44;
      xs.forEach((x, i) => { roll(`wheel${i}0`, x, wheel[0] - far, { tyre: !i }); roll(`wheel${i}1`, x, wheel[1] + far, { tyre: !i }); axle(`axle${i}`, x, false, false); });
      rails(LAC, { holes: false }); bars(LAC, 40);
      for (const x of xs) arrows.push({ path: [[x, wheel[1] + far - 6, R], [x, wheel[1] + 16, R]] });
      s.label([hook + BAR, W * .5, deck + 40 + T], [3, -2], 'поперечка');
      s.label([L, W, R], [2.6, 1.4], 'рейка');
      s.pad = [2.4, 4, 1.6, 1.4];
      s.alt = 'Машинку розібрано: колеса відсунуто від рами, поперечки підняті';
    },
    ready() { whole(); s.alt = 'Готова машинка: дерев’яна рама, чотири помаранчеві колеса, гумка натягнута від гачка до задньої осі'; },
    cut() {
      const x = L * .7;
      s.add('rail', [0, 0, 0], [x - .8, HIGH, T], 0, WOOD); s.add('rest', [x + .8, 0, 0], [x + 90, HIGH, T], 0, WOOD);
      benchClamp(s, { edge: x - 10, long: 60, mid: HIGH / 2, top: T, foot: 40 });
      handsaw(s, { x, to: HIGH, z: T * .35, top: T + 62 });
      lines.push({ path: [[x, HIGH, T], [x, HIGH, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[x, -14, T + 78], [x, HIGH + 20, T + 78]], both: true });
      s.ground = -28; s.pad = [1.6, 1.4, 2, 1.8];
      s.alt = 'Рейку притиснуто до верстака й відпилюють ножівкою';
    },
    holes() {
      s.add('scrap', [-14, -14, -12], [L + 14, HIGH + 14, 0], 0, { mat: 'bench' });
      for (const i of [0, 1]) s.slab(`rail${i}`, rect(L, HIGH), i * T, i * T + T, 2, { ...WOOD, grain: 0, holes: xs.map((x) => ({ face: 2, at: [x, HIGH / 2], r: HOLE / 2, depth: T, floor: '#4a2b0e' })) });
      drillBit(s, [xs[1], HIGH / 2, 2 * T], HOLE / 2);
      s.label([xs[0], HIGH / 2, 2 * T], [-2, -3], `отвір ${HOLE} мм|крізь обидві`);
      s.label([L * .45, HIGH, T], [-1, 3.6], 'рейки складено|разом');
      s.ground = -12; s.pad = [1, 1.6, 2.6, 2.2];
      s.alt = 'Дві рейки складено стосом і просвердлено отвори для осей одразу в обох';
    },
    frame() {
      rails(WOOD); bars(WOOD, 30);
      for (const x of [BAR / 2, hook + BAR / 2]) arrows.push({ path: [[x, W + 8, deck + 34], [x, W + 8, deck + 12]] });
      s.label([hook + BAR, W / 2, deck + 34], [3, -1.6], 'клей|і шурупи');
      dims.push({ from: [0, W, z0], to: [L, W, z0], out: [0, 1, 0], text: L }, { from: [L, W, z0], to: [L, 0, z0], out: [1, 0, 0], text: W });
      s.pad = [2, 3.6, 3, 2.4];
      s.alt = 'Дві рейки з’єднують поперечками в раму';
    },
    wheels() {
      const size = 2 * D + 40, c = [size - R - 14, R + 14], at = (r) => disc(...c, r, 40).map((p) => [...p, P]), p = [c[0], c[1] + R];
      s.add('desk', [-60, -30, -14], [c[0] - R * .5, size * .62 + 30, 0], 1, { mat: 'bench' }); s.ground = -14;
      s.slab('ply', rect(size, D + 28), 0, P, 2, { mat: 'ply', layers: 5, grain: 0, fly: true, over: [c, [c[0] - D - 12, c[1]]].map((q) => ({ path: [...disc(...q, R, 40), [q[0] + R, q[1]]].map((v) => [...v, P]), stroke: '#22304a', width: 1 })), holes: [c, [c[0] - D - 12, c[1]]].map((q) => ({ face: 2, at: q, r: AXLE / 2, depth: P, floor: '#4a2b0e' })) });
      lines.push({ path: at(R).slice(0, 11), kind: 'cut', width: 2.8 });
      fretwork(s, p, P);
      s.label([c[0] - D - 12, c[1], P], [-3, -3], `отвір ${AXLE} мм|спершу`);
      s.pad = [1.6, 1.4, 1.4, 1.4];
      s.alt = 'Колеса випилюють лобзиком по колу, отвір у центрі вже просвердлено';
    },
    round() {
      const x = 0, y = 0;
      for (let i = 0; i < 4; i++) s.slab(`wheel${i}`, disc(x, R, R, 40), y + i * (P + .1), y + i * (P + .1) + P, 1, { mat: 'ply', grain: 0 });
      rod('rod', 0, -30, y, R); rod('rod2', 0, 4 * (P + .1), 4 * P + 40, R);
      s.add('sand', [R + 1, -8, R - 26], [R + 4, 4 * P + 12, R + 30], 1, { mat: 'sand', fly: true });
      s.add('block', [R + 4.1, -8, R - 26], [R + 26, 4 * P + 12, R + 30], 1, { mat: 'block', fly: true });
      arrows.push({ path: [[R + 40, 2 * P, R - 18], [R + 40, 2 * P, R + 30]], both: true });
      s.label([-R * .7, 4 * P, R + R * .7], [-2.4, -2.6], 'чотири|разом');
      s.pad = [2.6, 2.4, 1.4, 3];
      s.alt = 'Чотири колеса надіто на одну вісь і вирівняно бруском зі шліфувальним папером';
    },
    axles() {
      xs.forEach((x, i) => { roll(`wheel${i}0`, x, wheel[0], { tyre: !i }); roll(`wheel${i}1`, x, wheel[1] + 34, { tyre: !i }); axle(`axle${i}`, x, true, false); });
      frame(LAC);
      for (const x of xs) arrows.push({ path: [[x + R * .5, wheel[1] + 26, R], [x + R * .5, wheel[1] + 8, R]] });
      s.label([xs[1], W + 6, R], [4.6, -3], 'спершу|намистина');
      s.label([xs[0] - R * .6, wheel[1] + 34 + P, R * 1.6], [-2.4, -1.4], 'гумова|шина');
      s.pad = [2, 4.4, 1.4, 2.6];
      s.alt = 'На осі надягають намистини й колеса';
    },
    motor() {
      wheels({}); xs.forEach((x, i) => axle(`axle${i}`, x)); frame(); rubber(0);
      s.items = s.items.filter((i) => !['wheel01', 'wheel11'].includes(i.id));
      s.label([BACK, W / 2, R + 10], [-3, -5], 'штифт|на осі');
      s.label([hook - 6, W / 2, deck - 2], [2.4, -5.4], 'гачок');
      s.label([(BACK + hook) / 2, W / 2, deck - 6], [-.4, -6], 'гумка');
      s.pad = [3, 1.6, 1.4, 1.6];
      s.alt = 'Гумку надягнуто одним кінцем на гачок під поперечкою, другим на штифт задньої осі';
    },
    test() {
      whole(6);
      arrows.push({ path: [[L + 16, W / 2, 6], [L + 66, W / 2, 6]] });
      const a = Array.from({ length: 9 }, (_, i) => { const t = (150 - i * 14) * Math.PI / 180; return [xs[0] + (R + 12) * Math.cos(t), W + BEAD + P, R + (R + 12) * Math.sin(t)]; });
      arrows.push({ path: a.reverse() });
      s.label(a.at(-1), [-1.6, -2.6], 'крути|назад');
      s.label([L + 50, W / 2, 6], [1, -3], 'поїде|вперед');
      s.pad = [3, 6, 4, 2.4];
      s.alt = 'Задні колеса закручують назад, гумка намотується на вісь, і машинка їде вперед';
    },
  };
  (draw[title] || draw.ready)();
  return s;
}

function steps(cfg) {
  const { L, W, D, P } = cfg, m = marks(cfg), cm = dot((m.lap / 10).toFixed(1));
  return [
    { id: 'cut', stage: 'Рама', title: 'Відпиляй рейки', text: [`Від рейки ${HIGH} × ${T} мм відпиляй дві довгі деталі по ${L} мм і дві поперечки по ${W} мм. Від круглої палички ${AXLE} мм відпиляй дві осі по ${m.axle} мм.`, CLAMP, 'Торці зачисть папером. Кінчики осей трохи загостри: на них легше надіти колеса.'], warn: SAW, checks: ['Парні деталі однакові', 'Торці прямі'] },
    { id: 'holes', stage: 'Рама', title: 'Просвердли рами під осі', text: [`Склади дві довгі рейки разом і обмотай скотчем. Познач середину ширини на відстані ${BACK} мм від кожного кінця.`, `Просвердли обидві одразу свердлом ${HOLE} мм. Вісь має ${AXLE} мм, тож крутитиметься вільно. Свердло тримай строго прямо: від цього залежить, чи їхатиме машинка рівно.`], warn: DRILL, checks: ['Отвори збігаються', 'Вісь проходить вільно'] },
    { id: 'frame', stage: 'Рама', title: 'Збери раму', text: [`Поклади поперечки на рейки: одну врівень із заднім краєм, другу за ${m.hook} мм від нього. Приклей і закріпи шурупами 3 × 20 мм, по одному в кожен стик. Спершу просвердли 2 мм.`, 'Просунь осі в отвори, доки клей не схопився: вони допоможуть поставити рейки рівно.'], warn: DRILL, checks: ['Кути прямі', 'Осі паралельні й крутяться'], pause: 'Хай клей висохне. Тим часом роби колеса.' },
    { id: 'wheels', stage: 'Колеса', title: 'Випиляй колеса', text: [`Накресли циркулем на фанері ${P} мм чотири кола ⌀ ${D} мм. Слід від голки циркуля і є центр.`, `Спершу просвердли в центрах отвори ${AXLE} мм, потім випиляй кола лобзиком. Свердло має стояти прямо, інакше колесо буде хитатися.`], warn: FRET, checks: ['Чотири колеса', 'Отвори точно в центрі'] },
    { id: 'round', stage: 'Колеса', title: 'Вирівняй колеса разом', text: ['Надінь усі чотири на одну вісь, стисни рукою й обертай на бруску з папером, зерно 80, далі 120. Так вони стануть однаковими й круглими.', 'Пофарбуй: гуаш або акрил, а коли висохне, лак.'], checks: ['Колеса котяться по столу рівно', 'Усі одного розміру'] },
    { id: 'axles', stage: 'Складання', title: 'Постав колеса', text: ['Просунь вісь крізь раму, з обох боків надінь по намистині, потім колеса. Намистина не дає колесу терти об раму.', 'Крапни клею ПВА в отвір колеса й насади його на вісь. На раму клей не має потрапити. Лиши 1 мм вільного ходу.', 'На задні колеса натягни шини: широкі канцелярські гумки або смужки повітряної кульки. Без них колесо буксуватиме.'], checks: ['Осі крутяться разом із колесами', 'Машинка котиться прямо від легкого поштовху'], teacher: { text: 'Хід перевірено' } },
    { id: 'motor', stage: 'Складання', title: 'Зроби мотор', text: ['Посередині задньої осі просвердли отвір 1,5 мм і вклей штифт: відрізок цвяшка, що стирчить на 6–7 мм. Знизу на передній поперечці вкрути маленький гачок.', 'Зв’яжи ланцюжком дві-три гумки. Один кінець зачепи за гачок, другий накинь на штифт. Не прив’язуй: у кінці гумка має зіскочити, і тоді машинка покотиться далі.'], checks: ['Штифт сидить міцно', 'Гумка зіскакує сама'], warn: 'Не розтягуй гумку в бік обличчя. Надягни окуляри, коли вставляєш штифт.' },
    { id: 'test', stage: 'Випробування', title: 'Випробуй і поміряй', text: ['Обома руками закрути задні колеса назад, постав машинку на підлогу й відпусти.', `За один оберт колеса вона проїжджає його довжину кола: 3,14 × ${D} ≈ ${m.lap} мм, це ${cm} см.`, 'Запусти тричі з 4 обертами, тричі з 6 і тричі з 8. Запиши відстань і порахуй середню. Подумай, чому після якогось числа машинка починає буксувати.'], checks: ['Записано дев’ять запусків', 'Пораховано три середні'] },
    { id: 'final', stage: 'Випробування', title: 'Оціни свою роботу', rating: true, checks: [], text: ['Влаштуйте перегони: чия машинка заїде далі? Повертає вбік? Перевір, чи осі паралельні. Тоді постав собі бали. Оцінку ставить учитель.'] },
  ];
}

function drawing(cfg, width) {
  const { L, W, D, P } = cfg, m = marks(cfg), { R, xs, hook } = m, left = 46, k = Math.min((width - left - 34) / L, 1.6), x = (v) => left + v * k, y0 = 26 + D * k, z = (v) => y0 - v * k;
  const side = name(4, 14, 'Збоку') + box(x(0), z(R + HIGH / 2), L * k, HIGH * k) + [0, hook].map((v) => box(x(v), z(R + HIGH / 2 + T), BAR * k, T * k)).join('') + xs.map((v) => circle(x(v), z(R), R * k) + circle(x(v), z(R), AXLE / 2 * k)).join('')
    + across(x(0), x(xs[0]), y0 + 24, y0 + 3, BACK) + across(x(xs[0]), x(xs[1]), y0 + 24, y0 + 3, L - 2 * BACK) + along(z(D), z(0), left - 16, left - 3, D);
  const y1 = y0 + 76 + (BEAD + P + TIP) * k, y = (v) => y1 + v * k;
  const top = name(4, y0 + 58, 'Зверху') + [0, W - T].map((v) => box(x(0), y(v), L * k, T * k)).join('') + [0, hook].map((v) => box(x(v), y(0), BAR * k, W * k)).join('') + xs.map((v) => m.wheel.map((w) => box(x(v - R), y(w), D * k, P * k)).join('') + [-1, 1].map((d) => line(x(v + d * AXLE / 2), y(-BEAD - P - TIP), x(v + d * AXLE / 2), y(W + BEAD + P + TIP))).join('')).join('')
    + along(y(0), y(W), left - 16, left - 3, W) + along(y(-BEAD - P - TIP), y(W + BEAD + P + TIP), x(L) + 20, x(xs[1]) + 5, m.axle) + across(x(0), x(hook), y(W + BEAD + P + TIP) + 24, y(W) + 3, hook);
  return plan(width, y(W + BEAD + P + TIP) + 60, `Креслення машинки: рама ${L} на ${W} мм, колеса діаметром ${D} мм`, side + top + across(x(0), x(L), y(W + BEAD + P + TIP) + 48, y(W) + 3, L));
}

/** Рейка й колесо в натуральну величину. */
function pattern({ L, D }) {
  const cross = (x, y) => `<path d="M${x - 3} ${y}h6M${x} ${y - 3}v6" stroke="#000" stroke-width=".25"/>`, c = 40 + D / 2;
  return [sheet(c + D / 2 + 2, L + 2, `<rect x="1" y="1" width="${HIGH}" height="${L}" fill="none" stroke="#000" stroke-width=".5"/>` + [BACK, L - BACK].map((y) => `<circle cx="${1 + HIGH / 2}" cy="${y + 1}" r="${HOLE / 2}" fill="none" stroke="#000" stroke-width=".4"/>${cross(1 + HIGH / 2, y + 1)}`).join('')
    + `<circle cx="${c}" cy="${D / 2 + 1}" r="${D / 2}" fill="none" stroke="#000" stroke-width=".5"/><circle cx="${c}" cy="${D / 2 + 1}" r="${AXLE / 2}" fill="none" stroke="#000" stroke-width=".4"/>${cross(c, D / 2 + 1)}<text x="${c}" y="${D + 9}" font-size="5" text-anchor="middle">колесо, 4 шт.</text><text x="28" y="${L / 2}" font-size="5" text-anchor="middle" transform="rotate(-90 28 ${L / 2})">рейка, 2 шт.</text>`), ruler()];
}

export default {
  id: 'mashynka', tech: ['stolyarna', 'lobzyk'], title: 'Машинка на гумовому моторі', grade: '5–7 клас', material: 'рейка, фанера, гумка',
  lead: 'Їде сама, без батарейок', about: 'Гумка намотується на задню вісь, розкручується й штовхає машинку вперед. Після складання учні міряють, скільки вона проїжджає за різної кількості обертів, і влаштовують перегони.',
  defaults: { L: 240, W: 60, D: 60, P: 8 },
  summary: (cfg) => `рама ${cfg.L} × ${cfg.W} мм, колеса ⌀ ${cfg.D} мм`,
  sizesNote: 'Довша рама дає місце довшій гумці, а більше колесо проїжджає більше за один оберт.', sizes: [['L', 'Довжина рами'], ['W', 'Ширина рами'], ['D', 'Діаметр колеса'], ['P', 'Фанера на колеса']], choices: [],
  looks: [['parts', 'Деталі'], ['apart', 'З’єднання'], ['ready', 'Готова']], intro: ['parts', 'apart', 'ready'], cover: 'ready',
  scene, steps, drawing, pattern,
  parts: (cfg) => { const m = marks(cfg); return [{ name: 'Рейка', count: 2, size: `${cfg.L} × ${HIGH} × ${T}` }, { name: 'Поперечка', count: 2, size: `${cfg.W} × ${BAR} × ${T}` }, { name: 'Колесо', count: 4, size: `⌀ ${cfg.D} × ${cfg.P}` }, { name: 'Вісь', count: 2, size: `⌀ ${AXLE} × ${m.axle}` }]; },
  kit: (cfg) => [
    ['Інструменти', ['олівець, лінійка, косинець, циркуль', 'ножівка з дрібним зубом, лобзик', `дриль, свердла 1,5, 2, ${AXLE} і ${HOLE} мм`, 'струбцина, викрутка, плоскогубці', 'брусок для шліфування', 'захисні окуляри', 'рулетка для випробувань']],
    ['Матеріали', [`рейка ${HIGH} × ${T} мм, ${Math.ceil((2 * cfg.L + 2 * cfg.W + 20) / 10)} см`, `фанера ${cfg.P} мм: ${2 * cfg.D + 30} × ${2 * cfg.D + 30}`, `кругла паличка ⌀ ${AXLE} мм, ${Math.ceil((2 * marks(cfg).axle + 10) / 10)} см`, `4 дерев’яні намистини з отвором ${HOLE} мм`, '4 шурупи 3 × 20 мм, гачок, цвяшок', '3 канцелярські гумки, ще 2 широкі на шини', 'клей ПВА, фарба, папір 80 і 120']],
  ],
  validate({ L, W, D, P }) {
    if (!(L >= 200 && L <= 250)) return 'Рама має бути від 200 до 250 мм завдовжки: у коротшій гумці нема де розтягтися, а довша не вміститься на шаблон.';
    if (!(W >= 50 && W <= 100)) return 'Рама має бути від 50 до 100 мм завширшки.';
    if (!(D >= 45 && D <= 75)) return 'Колесо має бути від 45 до 75 мм у діаметрі.';
    if (!(P >= 6 && P <= 12)) return 'Фанера на колеса має бути від 6 до 12 мм: тонше колесо хитатиметься на осі.';
    return '';
  },
  advice(cfg, students, spare) {
    const sets = students + spare, m = marks(cfg);
    return { summary: `Рейки ${HIGH} × ${T} мм треба ${metres((2 * cfg.L + 2 * cfg.W + 20) * sets)} м, круглої палички ⌀ ${AXLE} мм ${metres((2 * m.axle + 10) * sets)} м. Коліс ⌀ ${cfg.D} мм піде ${4 * sets}, намистин ${4 * sets}, гумок ${5 * sets}.`,
      prepare: [`Колеса швидше вирізати кільцевою пилкою. Її центральне свердло часто 6 мм, саме як вісь.`, 'Перевірте палички: погнуті не беріть, машинка хитатиметься. Отвір у колесі має сидіти на осі туго.', 'Немає намистин? Підійдуть шайби або відрізки трубочки для соку.', 'Зробіть зразок і знайдіть, скільки обертів витримують ваші гумки. Тримайте запасні.', 'Для випробувань розмітьте на підлозі доріжку 5 м малярним скотчем, поділки через 10 см.', 'Добре поєднується з фізикою: енергія пружини, тертя, середнє значення.'] };
  },
  criteria: [
    ['Рама', 'прямокутна, стики міцні', 'трохи перекошена', 'хитається'],
    ['Колеса', 'круглі, однакові, без биття', 'одне трохи хитається', 'труться об раму'],
    ['Хід', 'їде прямо, далі ніж 1 м', 'їде, але повертає', 'не їде'],
    ['Випробування', 'записи повні, середні пораховано', 'бракує запусків', 'записів немає'],
  ],
};
