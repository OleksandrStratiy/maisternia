// Виріб «Електровікторина»: торкаєшся щупами питання й відповіді, і лампочка світиться, коли пара правильна.
//
// Контакти — латунні скріпки-цвяшки у двох стовпчиках. Ззаду кожну пару з’єднує дріт в ізоляції.
//   W, H — картон, N — скільки питань

import { createScene } from '../iso.js';
import { cord, cylinder } from '../draw.js';
import { bar, finish, hold, lengthOf, loop, TIP } from './dribnytsi.js';
import { across, along, box, line, name, note, plan } from './plan.js';
import { disc, dot, rect } from './shapes.js';

const T = 3, EDGE = 18, TOP = 38, BRASS = '#e8b93a';
const ORDER = { 3: [1, 2, 0], 4: [2, 0, 3, 1], 5: [2, 4, 0, 3, 1], 6: [3, 0, 4, 1, 5, 2] };       // яка відповідь до якого питання
const TINT = [['#8a1c14', '#e2453a'], ['#1c4f86', '#5aa0e0'], ['#134a2a', '#4bb272'], ['#94690c', '#fcc842'], ['#5b2a78', '#b07ad6'], ['#14131c', '#6a6c80']].map(([line, fill]) => ({ line, fill }));
function sizes({ W, H, N }) {
  const gap = Math.round((H - TOP - EDGE) / N), rows = Array.from({ length: N }, (_, i) => H - TOP - gap * (i + .5)), u = [Math.round(W * .43), Math.round(W * .57)];
  const pairs = ORDER[N].map((to, from) => [[u[0], rows[from]], [u[1], rows[to]]]);
  return { gap, rows, u, pairs, wire: pairs.reduce((sum, p) => sum + Math.ceil((lengthOf(p) + 40) / 10) * 10, 0) + 600 };
}

function scene(name, cfg) {
  const { W, H } = cfg, m = sizes(cfg), s = createScene(), at = ([u, v]) => [u, H - v], dots = [m.u[0], m.u[1]].flatMap((u) => m.rows.map((v) => [u, v]));
  const flat = (shape, mat) => ({ path: shape.map((p) => [...at(p), T]), fill: mat });
  const cards = () => [...m.rows.flatMap((v) => [[EDGE, m.u[0] - 14], [m.u[1] + 14, W - EDGE]].flatMap(([a, b], side) => { const h = m.gap - 8, w = b - a; return [flat(bar(w, h, (a + b) / 2, v - h / 2), side ? '#cfe6fa' : '#fff3c9'), ...[.62, .34].map((q, i) => flat(bar(w * (i ? .4 : .7), Math.min(3, h * .12), a + w * (i ? .28 : .43), v - h / 2 + h * q), '#56647b'))]; })), flat(bar(W * .5, 10, W / 2, H - 24), '#1f4fc4')];
  const board = ({ papers = true, pins = true } = {}) => s.slab('board', rect(W, H), 0, T, 2, { mat: 'white', over: [...(papers ? cards() : []), ...(pins ? dots.flatMap((p) => [flat(disc(...p, 5, 16), '#7a5a10'), flat(disc(...p, 4.2, 16), BRASS)]) : dots.map((p) => flat(disc(...p, 1.8, 10), '#22304a')))] });
  /** Зворотний бік: контакти віддзеркалені. */
  const back = (n = m.pairs.length) => {
    s.slab('board', rect(W, H), 0, T, 2, { mat: 'kraft', over: dots.flatMap(([u, v]) => [flat(bar(16, 3, W - u, v - 1.5), BRASS), flat(disc(W - u, v, 2.6, 12), '#7a5a10')]) });
    m.pairs.slice(0, n).forEach(([a, b], i) => { const [p, q] = [a, b].map(([u, v]) => at([W - u, v])), z = T + 1.5 + i * 1.2, bulge = 34 + i * 6, side = i % 2 ? -1 : 1; s.add(`wire${i}`, [Math.min(p[0], q[0]), Math.min(p[1], q[1]), z], [Math.max(p[0], q[0]), Math.max(p[1], q[1]), z + 1], 0, { draw: cord([[...p, z], [(p[0] + q[0]) / 2 + bulge * side * .3, (p[1] * 2 + q[1]) / 3, z], [...q, z]], 2.6, TINT[i]) }); });
  };
  const LAMP = ['#fff6cf', '#f2d571', '#fffbe8', '#8a6a1c'], OFF = ['#fff', '#d6dde8', '#fff', '#56647b'];
  /** Батарейки, світлодіод і два щупи. ends — куди торкаються щупи. */
  const tester = (x, y, ends, lit) => {
    s.add('box', [x, y, 0], [x + 62, y + 34, 16], 0, { mat: 'dark' }); [0, 1].forEach((i) => s.add(`cell${i}`, [x + 4, y + 3 + i * 15, 16], [x + 56, y + 15 + i * 15, 22], 0, { mat: i ? 'red' : 'yellow' }));
    s.add('lamp', [x + 76, y + 12, 0], [x + 88, y + 24, 16], 0, { framed: true, draw: cylinder([x + 82, y + 18], 0, 15, 5.5, lit ? LAMP : OFF) });
    if (lit) s.add('shine', [x + 60, y - 4, 16.5], [x + 104, y + 40, 17], 0, { draw: ({ at: to, polygon, print }) => (print ? '' : [26, 17].map((r) => `<path d="${polygon(disc(x + 82, y + 18, r, 24).map((p) => to([...p, 10])))}" fill="rgb(255 240 150 / .4)"/>`).join('')) });
    const lead = (id, from, to, look) => { const top = [to[0] + 16, to[1] + 12, to[2] + 46]; s.add(id, [Math.min(from[0], to[0]), Math.min(from[1], to[1]), to[2] + .2], [Math.max(from[0], top[0]), Math.max(from[1], top[1]), top[2]], 0, { draw: cord([from, [(from[0] + top[0]) / 2, (from[1] + top[1]) / 2 + 10, 4], top], 2.6, look) }); hold(s, to, [.33, .25, .95], [[0, 12, 2.4, '#dfe6ee'], [14, 50, 8, look.fill]], `${id}-tip`); };
    lead('red', [x + 82, y + 24, 2], ends[1], TINT[0]); lead('blue', [x, y + 17, 6], ends[0], TINT[1]);
  };
  const touch = (i, wrong) => { const [a, b] = m.pairs[i]; return [[...at(a), T], [...at(wrong ? m.pairs[(i + 1) % m.pairs.length][1] : b), T]]; };
  const draw = {
    parts() { board({ papers: false }); tester(W + 30, H * .3, [[W + 40, H * .75, 0], [W + 90, H * .75, 0]], false); s.label([W + 60, H * .3, 22], [1, -3.4], 'батарейки'); s.label([W + 112, H * .3 + 18, 14], [.6, 3.4], 'світлодіод'); s.pad = [2.6, 5, 2, 1.4]; s.alt = 'Картон із двома рядами латунних контактів, батарейки, світлодіод і два щупи'; },
    ready() { board(); tester(W * .2, H + 24, touch(1), true); s.pad = [1.4, 1.4, 1.4, 1.4]; s.alt = 'Готова вікторина: щупи торкаються питання й правильної відповіді, світлодіод світиться'; },
    plan() { s.slab('sheet', rect(W, H), 0, .6, 2, { mat: 'white', over: [...m.rows.flatMap((v) => m.u.map((u) => ({ path: loop(disc(u, H - v, 4, 14)).map((p) => [...p, .6]), stroke: '#22304a', width: 1 }))), ...m.pairs.map((pair, i) => ({ path: pair.map((p) => [...at(p), .6]), stroke: TINT[i].fill, width: 2 }))] }); s.label([...at([m.u[0], m.rows[0]]), 1], [-3, -5], 'питання'); s.label([...at([m.u[1], m.rows[0]]), 1], [4, -3], 'відповіді'); s.pad = [2.4, 2.4, 1.4, 2]; s.alt = 'На папері накреслено, яка відповідь до якого питання'; },
    front() { board({ pins: false }); hold(s, [...at([m.u[1], m.rows[1]]), T], [.4, -.2, .9], TIP); s.alt = 'На лицьовому боці наклеєно картки, шилом проколюють отвори для контактів'; },
    pins() { board(); const p = [...at([m.u[1], m.rows[0]]), T]; s.items[0].over.splice(-2 * dots.length + 2 * m.rows.length, 2); s.add('pin', [p[0] - 5, p[1] - 5, T + 34], [p[0] + 5, p[1] + 5, T + 38], 0, { framed: true, draw: (tools) => cylinder(p, T + 14, T + 34, .9, ['#f4d477', '#c4962a', '#fff', '#7a5a10'])(tools) + cylinder(p, T + 34, T + 37, 4.6, ['#f4d477', '#c4962a', '#ffe49a', '#7a5a10'])(tools) }); s.arrows.push({ path: [[p[0] + 14, p[1], T + 32], [p[0] + 14, p[1], T + 6]] }); s.label([p[0], p[1], T + 36], [1.6, -2], 'латунна|скріпка-цвяшок'); s.pad = [2.6, 3, 1.4, 1.4]; s.alt = 'В отвори вставляють латунні скріпки-цвяшки'; },
    wires() { back(); s.label([W * .1, H, T], [0, 2.4], 'зворотний бік'); s.pad = [1.4, 1.4, 2.6, 1.4]; s.alt = 'На зворотному боці кожну пару контактів з’єднано окремим дротом'; },
    tester() { tester(0, 0, [[-10, 90, 0], [110, 90, 0]], false); s.label([30, 0, 22], [-2, -3], '2 батарейки|АА, 3 В'); s.label([82, 18, 15], [2, -3], 'світлодіод|і резистор 100 Ом'); s.label([-10, 90, 6], [-2, 1.6], 'щуп'); s.pad = [3, 6, 2, 3.4]; s.alt = 'Батарейки, світлодіод і два щупи з’єднані в одне коло'; },
    check() { board(); tester(W * .2, H + 24, touch(1, true), false); s.alt = 'Щупи торкаються неправильної пари, світлодіод не світиться'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (cfg) => {
  const { W, H, N } = cfg, m = sizes(cfg);
  return [
    { id: 'plan', stage: 'Задум', title: 'Придумай питання', text: [`Вибери тему й напиши ${N} питань із короткими відповідями. Це може бути історія, англійська, футбол або твій клас.`, 'Перемішай відповіді, щоб жодна не стояла навпроти свого питання. Накресли схему: яку пару з’єднає дріт.'], checks: ['На кожне питання лише одна відповідь', 'Схему з’єднань накреслено'], teacher: { text: 'Питання й схему перевірено' } },
    { id: 'front', stage: 'Лице', title: 'Зроби лицьовий бік', text: [`Виріж картон ${W} × ${H} мм. Наклей картки: питання ліворуч, відповіді праворуч, крок між рядами ${m.gap} мм.`, `Поруч із кожною карткою познач точку: ${m.u[0]} і ${m.u[1]} мм від лівого краю. Проколи отвори шилом, підклавши обрізок картону.`], warn: 'Шилом проколюй на столі, а не на долоні.', checks: [`Отворів ${2 * N}`, 'Картки наклеєно рівно'] },
    { id: 'pins', stage: 'Коло', title: 'Встав контакти', text: ['У кожен отвір встав латунну скріпку-цвяшок і розведи ніжки ззаду вбік.', 'Ніжки сусідніх контактів не мають торкатися. Зайву довжину відріж.'], checks: ['Контакти не хитаються', 'Ніжки ніде не дотикаються'] },
    { id: 'wires', stage: 'Коло', title: 'З’єднай пари ззаду', text: ['Переверни картон. Тепер питання праворуч, а відповіді ліворуч, усе навпаки!', 'Відріж дріт, зачисть кінці на 15 мм. Обмотай кінець навколо ніжки питання, другий навколо ніжки його відповіді, притисни й заклей ізострічкою.', 'Дроти можуть перетинатися, бо вони в ізоляції.'], checks: [`Дротів ${N}, по одному на пару`, 'Голий метал ніде не торкається чужого контакту'], teacher: { text: 'З’єднання звірено зі схемою' } },
    { id: 'tester', stage: 'Коло', title: 'Збери щупи', text: ['З’єднай по колу: плюс батарейок, резистор, довга ніжка світлодіода. Від короткої ніжки йде перший щуп, від мінуса батарейок другий.', 'Торкнись щупами один одного: світлодіод має засвітитися. Не світить? Переверни його.'], warn: 'Лише батарейки! Ніколи не підключай саморобку до розетки. Плюс і мінус батарейок не з’єднуй напряму: дріт миттю нагріється.', checks: ['Щупи разом — світить', 'З’єднання обмотано ізострічкою'] },
    { id: 'check', stage: 'Перевірка', title: 'Перевір усі пари', text: ['Торкнись кожного питання й по черзі всіх відповідей. Світити має лише правильна пара.', 'Світять дві? Десь торкаються ніжки. Не світить жодна? Перевір, чи добре зачищено кінці дроту.', 'Коли все працює, закрий зворотний бік другим картоном.'], checks: ['Кожна правильна пара світить', 'Неправильні не світять'] },
    finish('Перевірка', 'Дай вікторину трьом друзям і порахуй їхні правильні відповіді.'),
  ];
};

function drawing(cfg, width) {
  const { W, H } = cfg, m = sizes(cfg), left = 40, k = Math.min((width - left - 40) / W, 1.7), top = 26, x = (u) => left + u * k, y = (v) => top + (H - v) * k, low = y(0) + 70;
  const pin = ([u, v]) => `<circle cx="${x(u)}" cy="${y(v)}" r="${Math.max(4, 4 * k)}" fill="none" stroke="var(--ink)" stroke-width="2"/>`, cx = left + 16, cw = Math.min(width - left - 40, 300);
  const circuit = line(cx, low + 34, cx, low + 90) + `<path d="M${cx} ${low + 34}V${low + 14}H${cx + 46}M${cx + 90} ${low + 14}H${cx + cw * .55}M${cx + cw * .55 + 24} ${low + 14}H${cx + cw}V${low + 48}M${cx} ${low + 74}V${low + 108}H${cx + cw}V${low + 78}" fill="none" stroke="var(--ink)" stroke-width="2"/>`
    + box(cx + 46, low + 5, 44, 18) + `<path d="M${cx + cw * .55} ${low + 4}V${low + 24}L${cx + cw * .55 + 20} ${low + 14}ZM${cx + cw * .55 + 22} ${low + 4}V${low + 24}" fill="none" stroke="var(--ink)" stroke-width="2"/>` + line(cx - 14, low + 56, cx + 14, low + 56) + line(cx - 7, low + 66, cx + 7, low + 66);
  return plan(width, low + 128, `Розмітка контактів і схема щупів`, name(left, 14, 'Спереду: контакти') + box(x(0), y(H), W * k, H * k) + m.rows.map((v) => m.u.map((u) => pin([u, v])).join('')).join('')
    + along(y(m.rows[0]), y(m.rows[1]), x(W) + 26, x(m.u[1]) + 10, m.gap) + along(y(H), y(0), left - 14, left - 3, H) + across(x(0), x(m.u[0]), y(0) + 24, y(m.rows.at(-1)) + 10, m.u[0]) + across(x(0), x(W), y(0) + 48, y(0) + 3, W)
    + circuit.replace(line(cx, low + 34, cx, low + 90), line(cx, low + 34, cx, low + 56) + line(cx, low + 66, cx, low + 90)) + note(cx + 22, low + 56, ['Батарейки 3 В, резистор 100 Ом,', 'світлодіод, два щупи']));
}

export default {
  id: 'viktoryna', tech: ['elektryka', 'papir'], title: 'Електровікторина', grade: '5–8 клас', material: 'картон, дріт, світлодіод, батарейки',
  theory: { front: 'rozmichannia', wires: 'elektryka', tester: 'elektryka', check: 'elektryka' },
  about: 'Гра, яку учень придумує сам: торкаєшся щупами питання й відповіді, і вогник каже, чи правильно. Питання можна взяти з будь-якого предмета.',
  defaults: { W: 297, H: 210, N: 4 }, summary: ({ W, H, N }) => `${W} × ${H} мм, питань: ${N}`,
  sizesNote: 'Місця контактів перерахуються самі.', sizes: [['W', 'Ширина'], ['H', 'Висота'], ['N', 'Скільки питань']], choices: [],
  looks: [['parts', 'Складники'], ['wires', 'Ззаду'], ['ready', 'Гра']], intro: ['parts', 'wires', 'ready'], cover: 'ready',
  scene, steps, drawing,
  parts: ({ W, H, N }) => [{ name: 'Картон, лице й зворот', count: 2, size: `${W} × ${H}` }, { name: 'Картка з питанням або відповіддю', count: 2 * N, size: `${Math.round(W * .43) - 14 - EDGE} × ${sizes({ W, H, N }).gap - 8}` }],
  kit: (cfg) => [['Інструменти', ['олівець, лінійка, ножиці', 'шило, обрізок товстого картону', 'кусачки, знімач ізоляції']], ['Матеріали', [`цупкий картон ${cfg.W} × ${cfg.H} мм, 2 шт.`, `латунні скріпки-цвяшки, ${2 * cfg.N} шт.`, `гнучкий дріт в ізоляції, ${dot(Math.ceil(sizes(cfg).wire / 100) / 10)} м`, 'світлодіод 5 мм, резистор 100 Ом', 'тримач на 2 батарейки АА, батарейки', 'ізострічка, клей, папір для карток']]],
  validate: ({ W, H, N }) => (!(W >= 210 && W <= 420) ? 'Ширина має бути від 210 до 420 мм.' : !(H >= 150 && H <= 300) ? 'Висота має бути від 150 до 300 мм.' : !(Number.isInteger(N) && N >= 3 && N <= 6) ? 'Питань може бути від 3 до 6.' : (H - TOP - EDGE) / N < 22 ? 'Для стількох питань картон зробіть вищим.' : ''),
  advice(cfg, students, spare) {
    const sets = students + spare;
    return { summary: `Скріпок-цвяшків треба ${2 * cfg.N * sets}, дроту ${dot(Math.ceil(sizes(cfg).wire * sets / 1000))} м, світлодіодів і резисторів по ${sets + Math.ceil(sets / 6)}, батарейок АА ${2 * sets}.`,
      prepare: ['Скріпки-цвяшки ще називають брадсами, їх продають для скрапбукінгу. Лаковані кольорові не беріть: фарба не проводить струм.', 'Немає брадсів? Підійдуть канцелярські скріпки, надіті на край картону.', 'Щупи можна робити одні на двох учнів, тоді й батарейок треба вдвічі менше.', 'Замість світлодіода добре працює зумер на 3 В: учні чують відповідь.', 'Домовтеся з колегою-предметником про питання: гра стане в пригоді на його уроці.'] };
  },
  criteria: [
    ['Коло', 'усі пари працюють', 'одна пара не світить', 'світиться не те або нічого'],
    ['З’єднання', 'міцні, заізольовані', 'є одне слабке', 'дроти відпадають'],
    ['Питання', 'цікаві, без помилок', 'є одна неточність', 'відповіді плутані'],
    ['Вигляд', 'картки рівні, текст читається', 'є перекоси', 'не закінчено'],
  ],
};
