// Виріб «Гідравлічний підйомник»: ножиці з рейок піднімає вода, яку переганяють між двома шприцами.
//
// Вид збоку: точки [x, z]. Два яруси ножиць, ліва нижня вісь нерухома, праву штовхає шприц на хід STROKE.
//   L — відстань між крайніми отворами рейки, W — відстань між боками

import { createScene } from '../iso.js';
import { cord, cylinder } from '../draw.js';
import { drillBit } from './tools.js';
import { finish, hold, GLUE } from './dribnytsi.js';
import { across, along, box, circle, line, name, note, plan } from './plan.js';
import { disc, dot, put, rad, rect } from './shapes.js';

const S = 14, T = 4, END = 8, PIN = 4, LOW = 20, STROKE = 50, BASE = 12;       // рейка, запас за отвором, вісь, найменший кут, хід поршня, основа
const WATER = { line: '#1c4f86', fill: '#5ab4f0' };
function sizes({ L, W }) {
  const c0 = L * Math.cos(rad(LOW)), high = Math.acos((c0 - STROKE) / L) * 180 / Math.PI, h = (deg) => Math.round(2 * L * Math.sin(rad(deg)));
  return { c0: Math.round(c0), high, low: h(LOW), top: h(high), strip: L + 2 * END, wide: W + 4 * T + 16, base: [Math.round(c0 + 150), W + 60], table: [Math.round(c0 + 30), W + 40] };
}

function scene(name, cfg) {
  const { L, W } = cfg, m = sizes(cfg), s = createScene(), x0 = 24, y0 = 30, z0 = BASE + S / 2 + 1;
  const strip = (id, [x, z], deg, y, mat = 'ply') => s.slab(id, put([[-END, -S / 2], [L + END, -S / 2], [L + END, S / 2], [-END, S / 2]], [x, z], deg), y, y + T, 1, { mat, holes: [0, L / 2, L].map((d) => ({ face: 1, at: put([[d, 0]], [x, z], deg)[0], r: PIN / 2, depth: T, floor: '#b98a4a', wall: '#7a4f22' })) });
  /** Ножиці під кутом deg: два боки, осі між ними. */
  const lift = (deg, { table = true, sides = 2, dx = 0 } = {}) => {
    const c = L * Math.cos(rad(deg)), h = L * Math.sin(rad(deg)), x = x0 + dx;
    [y0, y0 + W].slice(0, sides).forEach((y, side) => [0, 1].forEach((n) => { const z = z0 + n * h; strip(`a${side}${n}`, [x, z], deg, y + (n ? T : 0)); strip(`b${side}${n}`, [x + c, z], 180 - deg, y + (n ? 0 : T), 'slat'); }));
    if (sides > 1) [[0, 0], [c, 0], [0, h], [c, h], [0, 2 * h], [c, 2 * h]].forEach(([u, z], i) => s.add(`axle${i}`, [x + u - 2, y0 + 2 * T, z0 + z - 2], [x + u + 2, y0 + W, z0 + z + 2], 1, { mat: 'slat' }));
    if (table) s.add('table', [x - 15, y0 - 12, z0 + 2 * h + S / 2 + 1], [x - 15 + m.table[0], y0 - 12 + m.table[1], z0 + 2 * h + S / 2 + 5], 0, { mat: 'red' });
    return { x: x + c, top: z0 + 2 * h + S / 2 + 5 };
  };
  const base = () => { s.add('base', [0, 0, 0], [m.base[0], m.base[1], BASE], 0, { mat: 'wood' }); };
  /** Шприц лежить уздовж x: корпус від x, шток висунуто на out. */
  const syringe = (id, x, y, z, out, way = -1, full = 1) => { const r = 9, at = (u) => x + way * -1 * u, from = Math.min(at(-out - 8), at(84)), to = Math.max(at(-out - 8), at(84)); s.add(id, [from, y - r, z - r], [to, y + r, z + r], 0, { framed: true, cast: [[from, y - r, z - r], [to, y - r, z - r], [to, y + r, z + r], [from, y + r, z + r]], draw: (tools) => cord([[at(-out - 4), y, z], [at(4), y, z]], 7, { line: '#56647b', fill: '#fff' })(tools) + cord([[at(-out - 6), y, z], [at(-out - 4), y, z]], 17, { line: '#56647b', fill: '#fff' })(tools) + cord([[at(6), y, z], [at(66), y, z]], 18, { line: '#56647b', fill: '#eef4fb' })(tools) + (full > .05 ? cord([[at(66 - 56 * full), y, z], [at(66), y, z]], 14, WATER)(tools) : '') + cord([[at(72), y, z], [at(84), y, z]], 6, { line: '#56647b', fill: '#eef4fb' })(tools) }); return [at(84), y, z]; };
  const pusher = (deg, hose = true) => {
    const { x } = lift(deg), y = y0 + W / 2 + T, done = (x0 + L * Math.cos(rad(LOW)) - x) / STROKE, body = x0 + m.c0 + 14, end = syringe('push', body, y, z0, body - x - 4, -1, done);
    s.add('clamp', [body + 34, y - 15, BASE], [body + 44, y + 15, BASE + 4], 0, { mat: 'steel' });
    if (hose) { const hand = [m.base[0] - 30, m.base[1] + 70, 9], out = 6 + (1 - done) * 50, near = syringe('hand', hand[0], hand[1], hand[2], out, 1, 1 - done); s.add('hose', [m.base[0] - 60, y, 0], [m.base[0] + 50, hand[1], 12], 0, { framed: true, draw: cord([end, [end[0] + 30, y + 10, 8], [end[0] + 30, y + 80, 3], [near[0] - 30, near[1] - 10, 5], near], 5, WATER) }); }
  };
  const draw = {
    parts() { Array.from({ length: 8 }, (_, i) => s.slab(`strip${i}`, rect(m.strip, S).map(([u, v]) => [u, v + i * 22]), 0, T, 2, { mat: i % 2 ? 'slat' : 'ply', holes: [END, END + L / 2, END + L].map((u) => ({ face: 2, at: [u, S / 2 + i * 22], r: PIN / 2, depth: T })) })); [0, 1].forEach((i) => syringe(`syr${i}`, m.strip + 60, 30 + i * 60, 9, 8, -1, i)); s.label([m.strip * .5, 0, T], [2, -3.4], `рейки|${m.strip} мм, 8 шт.`); s.label([m.strip + 100, 30, 18], [1, -2.6], 'шприци|10 мл'); s.pad = [3, 3, 1.4, 1.4]; s.alt = 'Вісім однакових рейок із трьома отворами й два шприци'; },
    ready() { base(); pusher(m.high - 6); s.pad = [1.4, 1.4, 1.4, 1.4]; s.alt = 'Підйомник піднято: ножиці з рейок, угорі площадка, шприц штовхає нижню вісь'; },
    strips() { [7, 6, 5, 4, 3, 2, 1, 0].forEach((i) => s.slab(`strip${i}`, rect(m.strip, S), i * T, (i + 1) * T, 2, { mat: 'ply', holes: i === 7 ? [END, END + L / 2].map((u) => ({ face: 2, at: [u, S / 2], r: PIN / 2, depth: 10 })) : [] })); s.add('scrap', [-10, -12, -10], [m.strip + 10, S + 12, 0], 0, { mat: 'bench' }); s.ground = -10; drillBit(s, [END + L, S / 2, 8 * T], PIN / 2); s.dims.push({ from: [END, S, 0], to: [END + L, S, 0], out: [0, 1, 0], text: `${L} мм` }); s.pad = [1.4, 2.4, 3, 1.4]; s.alt = 'Рейки складено стосом і свердлять усі разом, щоб отвори збіглися'; },
    cross() { lift(38, { table: false, sides: 1 }); s.ground = null; s.label([x0 + L * Math.cos(rad(38)) / 2, y0 + 2 * T, z0 + L * Math.sin(rad(38)) / 2], [4, 1], 'вісь|посередині'); s.pad = [1.4, 5, 1.4, 1.4]; s.alt = 'Дві пари рейок з’єднано навхрест, один бік ножиць готовий'; },
    join() { lift(38, { table: false }); s.ground = null; s.label([x0, y0 + W * .5, z0 + 2 * L * Math.sin(rad(38))], [-2, -2], `осі|${m.wide} мм`); s.pad = [2, 1.4, 1.4, 4]; s.alt = 'Два боки ножиць з’єднано шістьма осями'; },
    base() { base(); lift(LOW + 6, { table: false }); s.label([x0, y0 + W + 2 * T, z0], [-2, 3], 'ця вісь|нерухома'); s.label([x0 + L * Math.cos(rad(LOW + 6)), y0 + W + 2 * T, z0], [2, 4], 'ця ковзає'); s.pad = [1.4, 2, 3.4, 2.4]; s.alt = 'Ножиці стоять на основі: ліву вісь закріплено, права ковзає'; },
    hydro() { const a = syringe('one', 0, 0, 9, 50, -1, 0), b = syringe('two', 230, 60, 9, 4, 1, 1); s.add('hose', [80, 0, 0], [150, 60, 12], 0, { draw: cord([a, [a[0] + 30, 4, 5], [b[0] - 34, 54, 5], b], 5, WATER) }); s.label([b[0], 60, 12], [-2, 3.4], 'вода без|бульбашок'); s.label([0, 0, 18], [-1, -3], 'порожній'); s.pad = [2.4, 1.4, 3, 1.4]; s.alt = 'Два шприци з’єднано трубкою, в одному вода'; },
    table() { base(); const { top } = lift(30); hold(s, [x0 + 20, y0 + W * .7, top], [.4, .1, .9], GLUE); s.pad = [1.4, 1.4, 1.4, 1.4]; s.alt = 'Зверху на ножиці поставлено площадку'; },
    test() { base(); pusher(LOW + 3); s.alt = 'Підйомник опущено, увесь поршень у руці висунуто, вода в ручному шприці'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (cfg) => {
  const { L, W } = cfg, m = sizes(cfg);
  return [
    { id: 'strips', stage: 'Ножиці', title: 'Зроби вісім рейок', text: [`Відпиляй 8 рейок ${m.strip} × ${S} × ${T} мм.`, `Склади їх стосом, стягни скотчем і просвердли разом три отвори ${PIN} мм: ${END} мм від кожного кінця й рівно посередині. Так усі рейки вийдуть однакові.`], warn: 'Стос притисни струбциною. Надягни окуляри, сховай волосся й рукави.', checks: ['Отвори в усіх рейках збігаються', `Між крайніми отворами ${L} мм`], teacher: { text: 'Стос затиснуто, свердло закріплено' } },
    { id: 'cross', stage: 'Ножиці', title: 'Збери боки', text: ['З’єднай по дві рейки навхрест через середній отвір. Потім кінці однієї пари з’єднай із кінцями другої: вийде два хрести один над одним.', 'Другий бік зроби дзеркально.'], checks: ['Бік складається й розкладається вільно', 'Обидва боки однакові'] },
    { id: 'join', stage: 'Ножиці', title: 'З’єднай боки осями', text: [`Відріж осі з паличок ${PIN} мм завдовжки ${m.wide} мм і просунь їх крізь крайні отвори обох боків, усього шість.`, 'Середні отвори кожного хреста з’єднай короткими осями. На кінці осей надінь шматочки гумової трубки, щоб не вискакували. Клеєм не заливай: усе має обертатися.'], checks: ['Ножиці ходять легко', 'Боки паралельні'] },
    { id: 'base', stage: 'Основа', title: 'Постав на основу', text: [`Випиляй основу ${m.base[0]} × ${m.base[1]} мм. Ліву нижню вісь закріпи двома петельками з бляхи або дроту.`, 'Праву притримай двома напрямними рейками зверху: вона має ковзати вперед і назад, але не підніматися.'], checks: ['Ліва вісь обертається, але не їздить', `Права проїжджає не менше ${STROKE} мм`] },
    { id: 'hydro', stage: 'Гідравліка', title: 'Заповни шприци водою', text: ['Набери повний шприц води, надінь трубку й натисни, щоб вода дійшла до її кінця. Другий шприц із засунутим поршнем приєднай до трубки.', 'Бульбашка повітря стискається, як пружина, і краде силу. Щоб її прибрати, тримай шприц кінчиком догори й постукай пальцем.'], warn: 'Шприци лише нові й без голок.', checks: ['Натискаєш один поршень — висувається другий', 'Бульбашок немає, не протікає'], teacher: { text: 'Голок немає, система не протікає' } },
    { id: 'test', stage: 'Гідравліка', title: 'Під’єднай до ножиць', text: [`Опусти ножиці до кута ${LOW}°. Поклади шприц уздовж основи, щоб поршень упирався в праву вісь, і закріпи корпус хомутами.`, `Нижче ${LOW}° ножиці не складай: з такого положення шприц їх не зрушить. Постав обмежувач.`], checks: ['Поршень штовхає точно посередині осі', 'Ножиці піднімаються й опускаються'] },
    { id: 'table', stage: 'Основа', title: 'Постав площадку', text: [`Площадку ${m.table[0]} × ${m.table[1]} мм закріпи на лівій верхній осі. По правій вона має ковзати.`, 'Пофарбуй деталі, лиши рухомі місця чистими.'], checks: ['Площадка лишається рівною на будь-якій висоті'] },
    finish('Основа', `Підніми вантаж 200 г від ${m.low} до ${m.top} мм і поясни, чому спочатку тиснути важче.`),
  ];
};

function drawing(cfg, width) {
  const { L } = cfg, m = sizes(cfg), left = 40, k = Math.min((width - left - 20) / m.strip, 2.6), top = 30, x = (u) => left + u * k, y1 = top + S * k + 60, q = Math.min((width - left - 60) / m.base[0], 200 / (m.top + 30), 1.3), floor = y1 + (m.top + 30) * q + 10;
  const legs = (deg, kind) => { const c = L * Math.cos(rad(deg)), h = L * Math.sin(rad(deg)), p = (u, z) => [left + 30 + u * q, floor - 12 - z * q]; return [0, 1].flatMap((n) => [[[0, n * h], [c, n * h + h]], [[c, n * h], [0, n * h + h]]]).map(([a, b]) => line(...p(...a), ...p(...b), kind)).join(''); };
  return plan(width, floor + 50, `Рейка ${m.strip} на ${S} мм з трьома отворами, хід підйомника від ${m.low} до ${m.top} мм`, name(left, 16, `Рейка, 8 шт., отвори ${PIN} мм`) + box(x(0), top, m.strip * k, S * k) + [END, END + L / 2, END + L].map((u) => circle(x(u), top + S * k / 2, PIN / 2 * k)).join('')
    + across(x(END), x(END + L / 2), top + S * k + 24, top + S * k + 3, dot(L / 2)) + across(x(END + L / 2), x(END + L), top + S * k + 24, top + S * k + 3, dot(L / 2)) + along(top, top + S * k, left - 14, left - 3, S)
    + name(left, y1 + 4, 'Опущено й піднято') + legs(m.high, 'edge') + legs(LOW, 'hidden') + line(left, floor - 4, left + m.base[0] * q, floor - 4) + along(floor - 12 - m.top * q, floor - 12, left + 30 + (m.c0 + 34) * q, left + 34 + (m.c0 - STROKE) * q, m.top) + across(left + 30 + (m.c0 - STROKE) * q, left + 30 + m.c0 * q, floor + 22, floor - 2, STROKE) + note(left + 30 + m.c0 * q + 50, floor - 70, ['хід поршня', `${STROKE} мм`]));
}

export default {
  id: 'pidiimach', tech: ['stolyarna'], title: 'Гідравлічний підйомник', grade: '7–9 клас', material: 'рейка або фанера, шприци, вода',
  theory: { strips: 'sverdlinnia', cross: 'ziednannia', join: 'ziednannia', base: 'pyliannia' },
  about: 'Справжня гідравліка, як в екскаваторі, тільки замість насоса рука. Натискаєш на один шприц, і площадка піднімається.',
  defaults: { L: 120, W: 60 }, summary: (cfg) => { const m = sizes(cfg); return `рейки ${m.strip} мм, піднімає від ${m.low} до ${m.top} мм`; },
  sizesNote: 'Висоту підйому пораховано для шприців на 10 мл із ходом поршня 50 мм.', sizes: [['L', 'Між крайніми отворами рейки'], ['W', 'Між боками']], choices: [],
  looks: [['parts', 'Деталі'], ['test', 'Опущено'], ['ready', 'Піднято']], intro: ['parts', 'test', 'ready'], cover: 'ready',
  scene, steps, drawing,
  parts: (cfg) => { const m = sizes(cfg); return [{ name: 'Рейка ножиць', count: 8, size: `${m.strip} × ${S} × ${T}` }, { name: `Вісь, паличка ${PIN} мм`, count: 6, size: String(m.wide) }, { name: `Коротка вісь ${PIN} мм`, count: 4, size: String(2 * T + 10) }, { name: 'Основа', count: 1, size: `${m.base[0]} × ${m.base[1]} × ${BASE}` }, { name: 'Площадка', count: 1, size: `${m.table[0]} × ${m.table[1]} × 4` }]; },
  kit: (cfg) => { const m = sizes(cfg); return [['Інструменти', ['олівець, лінійка, косинець', 'ножівка з дрібним зубом, стусло', `дриль, свердло ${PIN} мм`, 'струбцина, захисні окуляри', 'шліфувальний брусок', 'посудина з водою, ганчірка']], ['Матеріали', [`рейка ${S} × ${T} мм або смужки фанери ${T} мм: ${dot(Math.ceil(m.strip * 8 * 1.05 / 100) / 10)} м`, `бамбукова паличка ${PIN} мм: ${dot(Math.ceil((m.wide * 6 + 72) / 100) / 10)} м`, `дощечка ${m.base[0]} × ${m.base[1]} × ${BASE} мм`, `фанера ${T} мм, ${m.table[0]} × ${m.table[1]} мм`, 'шприци 10 мл без голок, 2 шт.', 'гнучка трубка 4 мм, 400 мм', 'хомути або дріт, гумова трубка на стопори', 'клей, шурупи 3 × 16 мм, фарба']]]; },
  validate: ({ L, W }) => (!(L >= 100 && L <= 160) ? 'Між отворами має бути від 100 до 160 мм: для інших розмірів ходу поршня не вистачить.' : !(W >= 45 && W <= 120) ? 'Між боками має бути від 45 до 120 мм.' : ''),
  advice(cfg, students, spare) {
    const sets = students + spare, m = sizes(cfg);
    return { summary: `Рейки ${S} × ${T} мм треба ${dot(Math.ceil(m.strip * 8 * sets * 1.05 / 100) / 10)} м, шприців на 10 мл ${2 * sets}, трубки ${dot(Math.ceil(sets * 4) / 10)} м.`,
      prepare: ['Проєкт для пари або трійки: один робить ножиці, другий основу й гідравліку.', 'Перевірте хід поршня своїх шприців: у різних виробників він від 50 до 60 мм.', 'Замість рейок можна взяти широкі медичні палички або товстий картон, склеєний удвоє.', 'Дослід: замініть ручний шприц на 5 мл. Тиснути буде вдвічі легше, але підніметься лише до половини ходу. Це і є закон Паскаля.', 'Підфарбуйте воду харчовим барвником: видно, як вона переходить.'] };
  },
  criteria: [
    ['Рейки', 'однакові, отвори збігаються', 'похибка до 1 мм', 'ножиці перекошені'],
    ['Рух', 'плавний, без заїдання', 'подекуди чіпляє', 'не рухається'],
    ['Гідравліка', 'без бульбашок і протікань', 'є бульбашка', 'протікає'],
    ['Пояснення', 'можеш пояснити, чому це працює', 'пояснюєш частково', 'не можеш пояснити'],
  ],
};
