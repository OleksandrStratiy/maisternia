// Виріб «Тарілочка з листком»: пласт глини, відбиток справжнього листка, форма в мисці.
//
//   D — діаметр кола, яке вирізають, T — товщина пласта

import { createScene } from '../iso.js';
import { brush, cord, cylinder } from '../draw.js';
import { finish, hold, TIP } from './dribnytsi.js';
import { across, along, circle, name, note, plan } from './plan.js';
import { arc, curve, disc, dot } from './shapes.js';
import { ruler, sheet, trace, twin } from './shablon.js';

const CLAY = ['#fbf4e6', '#d8c9ab', '#fff9ec', '#8a7650'], BOWL = ['#7ea6d8', '#3f66a0', '#9cc0ea', '#1c2f55'], WOOD = { line: '#7a4c1c', fill: '#f3cf94' };
/** Листок заввишки 2, середина в нулі: обрис і прожилки. */
const LEAF = twin([[0, 1], ...curve([[0, 1], [.34, .5], [.5, 0], [.4, -.5], [0, -.86]], 5).slice(1)]);
const VEINS = [[[0, .92], [0, -1.12]], ...[[.42, .17], [.12, .33], [-.18, .42], [-.5, .37]].flatMap(([v, far]) => [-1, 1].map((k) => [[0, v - .12], [k * far, v + .2]]))];
const deep = (D) => Math.round(D * .16);                 // глибина готової тарілочки

function scene(name, { D, T }) {
  const s = createScene(), R = D / 2, c = [R, R], h = deep(D), k = R * .72;
  const turn = ([u, v]) => { const a = .5; return [c[0] + (u * Math.cos(a) - v * Math.sin(a)) * k, c[1] - (u * Math.sin(a) + v * Math.cos(a)) * k]; };
  const blob = Array.from({ length: 60 }, (_, i) => { const a = i / 30 * Math.PI, far = R * 1.22 + R * .05 * Math.sin(3 * a) + R * .03 * Math.cos(5 * a); return [R + far * Math.cos(a), R + far * Math.sin(a)]; });
  const clay = (over = []) => s.slab('clay', blob, 0, T, 2, { mat: 'cream', over });
  const print = (z) => [{ path: LEAF.map((p) => [...turn(p), z]), fill: '#e6d5b2' }, ...VEINS.map((path) => ({ path: path.map((p) => [...turn(p), z]), stroke: '#a88f60', width: 1.1 })), { path: [...LEAF, LEAF[0]].map((p) => [...turn(p), z]), stroke: '#a88f60', width: .9 }];
  /** Справжній листок лежить на глині. */
  const leaf = (z, x = 0) => s.slab('leaf', LEAF.map(turn).map(([u, v]) => [u + x, v]), z, z + .6, 2, { mat: 'green', over: VEINS.map((path) => ({ path: path.map(turn).map(([u, v]) => [u + x, v, z + .6]), stroke: '#134a2a', width: 1 })) });
  const roller = (y, z) => s.add('roller', [-60, y - 14, z], [D + 60, y + 14, z + 28], 0, { framed: true, draw: (tools) => cord([[-86, y, z + 14], [D + 86, y, z + 14]], 10, WOOD)(tools) + cord([[-52, y, z + 14], [D + 52, y, z + 14]], 26, WOOD)(tools) });
  /** Миска: глибина точки на відстані r від середини. tones — кольори, leafy — листок на дні. */
  const dish = ({ tones = CLAY, x = 0, lift = 0, r = R * .94, leafy = 'print', gold = false, id = 'dish' } = {}) => {
    const [x1, y1] = [c[0] + x, c[1]], z = (d) => lift + T + (h - T) * (d / r) ** 2;
    s.add(id, [x1 - r, y1 - r, lift], [x1 + r, y1 + r, lift + h], 0, { framed: true, cast: disc(x1, y1, r * .9, 24).map((p) => [...p, lift + 4]), draw: ({ at, polygon, print: paper }) => {
      const ring = (q, height) => disc(x1, y1, q, 48).map((p) => at([...p, height])), [light, dark, top, ink] = paper ? ['#fff', '#ddd', '#fff', '#000'] : tones, on = (p) => { const [u, v] = turn(p), d = Math.hypot(u - c[0], v - c[1]); return at([u + x, v, z(d)]); };
      const path = (points, fill, line, width = 1) => `<path d="${polygon(points)}" fill="${fill}" stroke="${line}" stroke-width="${width}" stroke-linejoin="round"/>`, rim = ring(r, lift + h), foot = ring(r * .55, lift);
      const all = [...rim, ...foot], [lo, hi] = [Math.min, Math.max].map((f) => f(...foot.map((p) => p[0])));
      const left = rim.reduce((a, p) => (p[0] < a[0] ? p : a)), right = rim.reduce((a, p) => (p[0] > a[0] ? p : a)), fl = foot.find((p) => p[0] === lo), fr = foot.find((p) => p[0] === hi), low = foot.filter((p) => p[1] >= Math.min(fl[1], fr[1])).sort((a, b) => a[0] - b[0]);
      const vein = (points) => `<path d="M${points.map((p) => on(p).map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${paper ? '#000' : gold ? '#c4962a' : '#a88f60'}" stroke-width="${gold ? 2 : 1.4}" stroke-linecap="round"/>`;
      return path([left, ...low, right], dark, ink) + path(rim, top, ink, 1.2) + path(ring(r * .93, lift + h - 1), light, ink, .5) + (paper ? '' : path(ring(r * .6, z(r * .6)), top, 'none'))
        + (leafy ? path(LEAF.map(on), paper ? '#eee' : leafy === 'green' ? '#7fbf8f' : '#e6d5b2', paper ? '#000' : gold ? '#c4962a' : '#a88f60', 1.2) + VEINS.map(vein).join('') : '') + (gold && !paper ? `<path d="${polygon(rim)}" fill="none" stroke="#e8b93a" stroke-width="3"/>` : '') + (all.length ? '' : '');
    } });
  };
  const ring = (z) => { const p = disc(R, R, R, 48); return { path: [...p, p[0]].map((q) => [...q, z]), stroke: '#7a5a2c', width: 1, dash: [4, 3] }; };
  const draw = {
    parts() { s.add('ball', [0, 0, 0], [70, 70, 52], 0, { framed: true, draw: cylinder([35, 35], 0, 46, 32, CLAY) }); leaf(0, 100); s.label([35, 35, 46], [-1, -3], 'глина'); s.label([R + 112, R, 1], [3, -2.6], 'листок'); s.pad = [2.6, 3, 1.4, 1.4]; s.alt = 'Шматок глини й живий листок із виразними прожилками'; },
    ready() { dish({ leafy: 'green', gold: true }); s.alt = 'Готова тарілочка з відбитком листка, край і прожилки золоті'; },
    roll() { [-46, D + 34].forEach((x, i) => s.add(`rail${i}`, [x, -30, 0], [x + 12, D + 40, T], 1, { mat: 'slat' })); clay(); roller(R, T); s.label([D + 40, D + 30, T], [1.6, 2], `рейка|${T} мм`); s.pad = [1.4, 2.4, 2.4, 1.4]; s.alt = 'Глину розкочують качалкою між двома рейками однакової товщини'; },
    press() { clay(); leaf(T); roller(D * .86, T + .6); s.label([...turn([0, .2]), T + 1], [-4, -4], 'прожилками|донизу'); s.pad = [3, 1.4, 1.4, 1.4]; s.alt = 'Листок кладуть на глину й прокочують качалкою'; },
    cut() { clay([...print(T), ring(T)]); hold(s, [...arc(R, R, R, 20, 20, 1)[0], T], [.5, -.1, .9], TIP); s.label([...arc(R, R, R, 100, 100, 1)[0], T], [-2, 3.4], `коло|${D} мм`); s.pad = [1.6, 1.6, 3, 1.4]; s.alt = 'Навколо відбитка вирізають рівне коло'; },
    form() { dish({ tones: BOWL, r: R * 1.08, leafy: '', id: 'bowl' }); dish({ lift: h + 16 }); s.arrows.push({ path: [[-R * .4, R, h * 2 + 20], [-R * .4, R, h * .6]] }); s.label([R, D * 1.06, h * .4], [2, 3], 'миска|з плівкою'); s.pad = [1.4, 1.4, 3, 2]; s.alt = 'Коло глини опускають у миску, вистелену плівкою'; },
    sand() { dish(); const p = [...arc(R, R, R * .94, 20, 20, 1)[0], h]; s.add('paper', [p[0] - 8, p[1] - 14, p[2] - 4], [p[0] + 16, p[1] + 14, p[2] + 8], 0, { mat: 'sand' }); s.label([p[0] + 16, p[1], p[2] + 8], [1.4, -2], 'папір|зерно 180'); s.pad = [1.6, 5, 1.4, 1.4]; s.alt = 'Край висохлої тарілочки зачищають дрібним папером'; },
    paint() { dish({ leafy: 'green' }); const p = [...turn([.1, .1]), T + 2]; s.add('brush', p, [p[0] + 80, p[1] + 4, p[2] + 90], 0, { framed: true, draw: brush(p, [.62, -.2, .9], '#4bb272') }); s.pad = [1.4, 1.4, 1.4, 1.4]; s.alt = 'Відбиток листка розфарбовують'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = ({ D, T }) => [
  { id: 'roll', stage: 'Пласт', title: 'Розкоти глину', text: ['Розімни глину в руках, доки перестане тріскатися на згині. Поклади на тканину або пергамент.', `Поклади обабіч дві рейки завтовшки ${T} мм і розкочуй, спираючись качалкою на них. Пласт сам вийде рівний.`], checks: [`Товщина скрізь ${T} мм`, 'Бульбашок і тріщин немає'] },
  { id: 'press', stage: 'Пласт', title: 'Відтисни листок', text: ['Поклади листок прожилками донизу: знизу вони виступають сильніше. Один раз повільно прокоти качалкою.', 'Підчепи листок голкою за хвостик і зніми. Не сподобалося? Збери глину в кулю й почни знову.'], checks: ['Видно дрібні прожилки', 'Листок знято повністю'] },
  { id: 'cut', stage: 'Форма', title: 'Виріж коло', text: [`Наклади шаблон або тарілку діаметром ${D} мм так, щоб відбиток був посередині. Обріж стекою.`, 'Край пригладь вологим пальцем, щоб він став округлий.'], checks: ['Край гладенький', 'Відбиток посередині'] },
  { id: 'form', stage: 'Форма', title: 'Надай форму в мисці', text: ['Вистели миску харчовою плівкою. Опусти коло й легенько притисни серединою долоні, щоб воно лягло по дну.', 'Напиши на дні своє ім’я зубочисткою.'], checks: ['Глина ніде не тріснула', 'Ім’я на дні є'], pause: 'Сушити 2–3 дні в мисці подалі від батареї. Через добу перевернути.' },
  { id: 'sand', stage: 'Оздоблення', title: 'Зачисть край', text: ['Суха глина світліша й не холодна на дотик. Пройди край папером зерном 180, потім 240.', 'Пил зітри ледь вологою серветкою, не здувай.'], warn: 'Глиняним пилом не дихай: шліфуй над вологою ганчіркою, парту потім протри.', checks: ['Край не дряпає', 'Пилу немає'] },
  { id: 'paint', stage: 'Оздоблення', title: 'Розфарбуй', text: ['Нанеси рідку фарбу на відбиток і зразу витри зверху серветкою: колір лишиться в прожилках, малюнок проступить сам.', 'Край проведи золотою фарбою. Коли висохне, покрий лаком двічі.'], checks: ['Прожилки видно', 'Лак сухий, не липне'] },
  finish('Оздоблення', 'Тарілочка для ключів, прикрас або скріпок. Для їжі й води вона не годиться.'),
];

function drawing({ D, T }, width) {
  const left = 40, k = Math.min((width - left - 30) / D, 2.4), top = 26, cx = left + D * k / 2, cy = top + D * k / 2, h = deep(D), y = top + D * k + 70, x = (u) => cx + u * k, r = D / 2 * .94;
  const leaf = (list, close) => `<path d="M${list.map(([u, v]) => `${(cx + u * D * .36 * k).toFixed(1)} ${(cy - v * D * .36 * k).toFixed(1)}`).join('L')}${close ? 'Z' : ''}" fill="none" stroke="var(--ink)" stroke-width="1.2"/>`;
  const bow = (low, q) => `M${x(-q)} ${y}Q${cx} ${y + (2 * h - low) * k} ${x(q)} ${y}`;
  return plan(width, y + h * k + 46, `Коло ${D} мм з відбитком листка й розріз тарілочки глибиною ${h} мм`, name(left, 14, 'Коло з пласта') + circle(cx, cy, D / 2 * k) + leaf(LEAF, true) + VEINS.map((p) => leaf(p)).join('') + across(x(-D / 2), x(D / 2), top + D * k + 26, cy, D)
    + name(left, y - 12, 'Розріз') + `<path d="${bow(0, r)}M${x(-r)} ${y}L${x(-r + T)} ${y}Q${cx} ${y + (2 * h - 2 * T) * k} ${x(r - T)} ${y}L${x(r)} ${y}" fill="none" stroke="var(--ink)" stroke-width="2"/>` + along(y, y + h * k, left - 14, x(-r), h) + note(x(-r) + 10, y + h * k + 30, [`Товщина ${T} мм, глибина ${h} мм`]));
}

export default {
  id: 'tarilochka', tech: ['lipka'], title: 'Тарілочка з листком', grade: '5–7 клас', material: 'глина, що твердне на повітрі',
  theory: { cut: 'rozmichannia', sand: 'shlifuvannia', paint: 'ozdoblennia' },
  about: 'Тарілочка для ключів і дрібничок із відбитком справжнього листка. Двох однакових не буває, а піч для неї не потрібна.',
  defaults: { D: 140, T: 6 }, summary: ({ D, T }) => `коло ${D} мм, пласт ${T} мм`,
  sizesNote: 'Глибину порахує сайт. Листок беріть на чверть менший за коло.', sizes: [['D', 'Діаметр кола'], ['T', 'Товщина пласта']], choices: [],
  looks: [['parts', 'Матеріал'], ['press', 'Відбиток'], ['ready', 'Готова']], intro: ['parts', 'press', 'ready'], cover: 'ready',
  scene, steps, drawing,
  pattern: ({ D }) => [sheet(D + 2, D + 2, trace(disc(D / 2 + 1, D / 2 + 1, D / 2, 60)) + `<path d="M${D / 2 - 4} ${D / 2 + 1}h10M${D / 2 + 1} ${D / 2 - 4}v10" stroke="#000" stroke-width=".25"/>`), ruler()],
  parts: ({ D, T }) => [{ name: 'Коло з пласта глини', count: 1, size: `Ø ${D} × ${T}` }],
  kit: ({ D, T }) => [['Інструменти', ['качалка', `дві рейки завтовшки ${T} мм`, 'стека або пластиковий ніж, голка', `миска діаметром ${Math.round(D * 1.1 / 10) * 10}–${Math.round(D * 1.3 / 10) * 10} мм`, 'пензлі']], ['Матеріали', [`глина, що твердне на повітрі, ${Math.ceil(D * D * T * .0019 / 50) * 50} г`, 'свіжий листок із товстими прожилками', 'харчова плівка, пергамент або тканина', 'шліфувальний папір: зерно 180 і 240', 'акрилові фарби, золота фарба, лак']]],
  validate: ({ D, T }) => (!(D >= 90 && D <= 180) ? 'Коло має бути від 90 до 180 мм.' : !(T >= 4 && T <= 10) ? 'Пласт має бути від 4 до 10 мм: тонший тріскається, товстий довго сохне.' : ''),
  advice(cfg, students, spare) {
    const sets = students + spare, clay = Math.ceil(cfg.D * cfg.D * cfg.T * .0019 / 50) * 50;
    return { summary: `Глини, що твердне на повітрі, треба ${dot(Math.ceil(clay * sets / 100) / 10)} кг.`,
      prepare: ['Восени й навесні листя збирайте свіже. Узимку підійдуть листки кімнатних рослин або капуста: прожилки в неї чудові.', 'Сушити краще на решітці: якщо одна сторона сохне швидше, тарілочку веде.', 'Тріщинку замажте рідкою глиною з водою й дайте висохнути ще раз.', 'Потрібно два уроки з перервою на сушіння: пласт і форма, потім оздоблення.', 'Якщо у школі є муфельна піч, візьміть звичайну глину й випаліть.'] };
  },
  criteria: [
    ['Пласт', 'рівний, без тріщин', 'є одна тріщинка', 'товщина різна, тріснув'],
    ['Відбиток', 'видно дрібні прожилки', 'видно лише головні', 'змазаний'],
    ['Форма', 'край рівний і гладенький', 'трохи хвилястий', 'перекошена'],
    ['Оздоблення', 'охайне, підкреслює малюнок', 'є патьоки', 'не закінчено'],
  ],
};
