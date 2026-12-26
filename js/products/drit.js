// Виріб «Підвіска з дроту»: один шматок дроту, вигнутий на цвяхах за шаблоном. Чотири малюнки.
//
// Малюнок — одна лінія path, точки [u, v] у міліметрах для висоти 50. Її довжина й є довжиною дроту.
//   pins — номери точок, біля яких забивають цвяшки: там дріт повертає
//   H — висота підвіски, D — товщина дроту

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { WIRE, cord } from '../draw.js';
import { finish, hold, lengthOf } from './dribnytsi.js';
import { across, along, name, plan } from './plan.js';
import { arc, curve, disc, dot, rect } from './shapes.js';
import { bounds, ruler, sheet, trace } from './shablon.js';

const COPPER = { line: '#6b3410', fill: '#e39a63' }, RING = 4;      // RING — радіус вушка
/** Вушко вгорі: повне коло, починається й закінчується внизу. */
const eye = (u, v, r = RING, from = -90, way = 1) => arc(u, v + r, r, from, from + way * 360, 18);

const designs = [
  { id: 'sertse', title: 'Серце', facts: 'Найпростіше, один гострий кут', about: 'Дві дуги й один гострий кут унизу. Вушко закручують посередині, тому серце висить рівно.',
    path: [...eye(0, 35, 4.6), ...curve([[0, 35], [5, 39], [13, 41], [22, 36], [23, 25], [14, 11], [0, -4]], 6).slice(1), ...curve([[0, -4], [-14, 11], [-23, 25], [-22, 36], [-13, 41], [-5, 39], [-1, 35.5]], 6).slice(1)], pins: [[0, 39.6], [13, 31], [-13, 31], [0, 0]] },
  { id: 'lystok', title: 'Листок', facts: 'З прожилкою всередині', about: 'Дріт обходить листок по краю й повертається всередину прожилкою. Її ледь хвилясту лінію видно з обох боків.',
    path: [...eye(0, 42, 4), ...curve([[0, 42], [12, 33], [17, 19], [11, 5], [0, -4]], 6).slice(1), ...curve([[0, -4], [-11, 5], [-17, 19], [-12, 33], [-2, 41]], 6).slice(1), ...curve([[-2, 41], [2, 30], [-2, 18], [1, 6]], 5).slice(1)], pins: [[0, 46], [9, 19], [-9, 19], [0, -1]] },
  { id: 'ryba', title: 'Рибка', facts: 'Лінія перетинає сама себе', about: 'Одна лінія без відриву: хвіст, спинка, вушко на носі й черевце. Там, де дріт перетинається, його розплющують або скручують.',
    path: [...curve([[-13, -2], [-6, 6], [4, 14], [15, 24], [13, 38], [0, 46]], 5), ...eye(0, 46, 4).slice(1), ...curve([[0, 46], [-13, 38], [-15, 24], [-4, 14], [6, 6], [13, -2]], 5).slice(1), ...curve([[13, -2], [0, 2], [-12, -2]], 4).slice(1)], pins: [[0, 50], [9, 28], [-9, 28], [-11, 0], [11, 0]] },
  { id: 'spiral', title: 'Равлик', facts: 'Спіраль, майже без цвяшків', about: 'Спіраль закручують навколо самої себе, цвяшки тримають лише середину й вушко. Відстань між витками тримають на око.',
    path: [...Array.from({ length: 64 }, (_, i) => { const t = i / 63 * 5.5 * Math.PI, r = 2 + 19 * i / 63; return [r * Math.sin(t + .5 * Math.PI), 18 + r * Math.cos(t + .5 * Math.PI)]; }), ...eye(0, 39, 4).slice(1)], pins: [[0, 18], [0, 43]] },
];

/** Лінія, доведена до висоти H: нуль у лівому нижньому куті. */
function wire(d, { H }) {
  const [u0, u1, v0, v1] = bounds(d.path), k = H / (v1 - v0), to = ([u, v]) => [(u - u0) * k, (v - v0) * k], path = d.path.map(to);
  return { path, pins: d.pins.map(to), w: Math.round((u1 - u0) * k), h: H, long: Math.ceil((lengthOf(path) + 30) / 10) * 10 };
}

function scene(design, name, cfg) {
  const m = wire(design, cfg), { D } = cfg, s = createScene(), E = 16, B = 14, W = m.w + 2 * E, L = m.h + 2 * E, at = ([u, v]) => [E + u, E + m.h - v];
  const thick = Math.max(D, 1.6);
  const jig = (drawn = true) => s.slab('jig', rect(W, L), 0, B, 2, { mat: 'wood', over: drawn ? [{ path: m.path.map((p) => [...at(p), B]), stroke: '#22304a', width: .8, dash: [3, 2] }] : [] });
  const nail = (p, i) => { const [x, y] = at(p); s.add(`nail${i}`, [x - 1.4, y - 1.4, B], [x + 1.4, y + 1.4, B + 12], 2, { mat: 'steel' }); };
  /** Дріт на висоті z, part — яка частка лінії вже вигнута. */
  const bent = (z, part = 1, tail) => { const n = Math.max(2, Math.round(m.path.length * part)), way = m.path.slice(0, n).map((p) => [...at(p), z]); if (tail) way.push(tail(way.at(-1), way.at(-2))); const xs = [0, 1].map((i) => way.map((p) => p[i])); return s.add('wire', [Math.min(...xs[0]), Math.min(...xs[1]), z], [Math.max(...xs[0]), Math.max(...xs[1]), z + thick], 0, { framed: true, draw: cord(way, thick, COPPER) }); };
  const pliers = (p, dir) => hold(s, p, dir, [[0, 26, 4, '#dfe6ee'], [22, 34, 9, '#56647b'], [36, 100, 11, '#e2453a']], 'pliers');
  /** Підвіска висить на картці-підставці. */
  const shown = () => {
    const w = m.w + 34, h = m.h + 42, y = 5, up = ([u, v]) => [17 + u, y, 12 + v], [tu, tv] = m.path.reduce((a, p) => (p[1] > a[1] ? p : a)), [x, , z] = up([tu, tv]);
    s.slab('card', rect(w, h), 0, 3, 1, { mat: 'dark' });
    s.add('wire', [17, 4, 12], [17 + m.w, 7, z], 0, { draw: (tools) => cord([[x - 13, y, h - 1], [x - 5, y, z + 10], [x, y + 1, z - 3], [x + 5, y, z + 10], [x + 13, y, h - 1]], 1.2, WIRE)(tools) + cord(m.path.map(up), thick * 1.25, COPPER)(tools) });
  };
  const draw = {
    parts() { s.add('straight', [0, -26, 0], [m.long * .8, -22, 3], 0, { framed: true, draw: cord([[0, -24, 1], [m.long * .4, -24, 1], [m.long * .8, -24, 1]], thick, COPPER) }); jig(); m.pins.forEach(nail); s.label([m.long * .5, -24, 2], [2, -3], `дріт|${m.long} мм`); s.label([E, L, B], [-2, 2.4], 'дощечка|з цвяшками'); s.pad = [2.6, 2, 2.4, 2.4]; s.alt = 'Відрізок дроту й дощечка з цвяшками за шаблоном'; },
    ready() { shown(); s.alt = `Готова підвіска «${design.title}» на ланцюжку, за нею темна картка`; },
    jig() { jig(); m.pins.forEach((p, i) => i < m.pins.length - 1 && nail(p, i)); const [x, y] = at(m.pins.at(-1)); s.add('nail-last', [x - 1.4, y - 1.4, B], [x + 1.4, y + 1.4, B + 20], 2, { mat: 'steel' }); s.add('hammer', [x - 11, y - 9, B + 30], [x + 30, y + 9, B + 46], 0, { mat: 'steel' }); s.add('handle', [x + 4, y + 9, B + 33], [x + 13, y + 80, B + 43], 1, { mat: 'wood' }); s.arrows.push({ path: [[x - 18, y, B + 44], [x - 18, y, B + 18]] }); s.pad = [1.4, 1.6, 2, 1.6]; s.alt = 'У дощечку за шаблоном забивають цвяшки'; },
    straight() { s.add('cloth', [m.long * .32, -12, 0], [m.long * .32 + 34, 12, 12], 0, { mat: 'canvas' }); s.add('straight', [0, -2, 5], [m.long, 2, 8], 0, { framed: true, draw: cord([[0, 5, 6], [m.long * .1, -4, 6], [m.long * .2, 5, 6], [m.long * .32, 0, 6]], thick, COPPER) }); s.add('straight2', [m.long * .32 + 34, -2, 5], [m.long, 2, 8], 0, { framed: true, draw: cord([[m.long * .32 + 34, 0, 6], [m.long * .7, 0, 6], [m.long, 0, 6]], thick, COPPER) }); s.arrows.push({ path: [[m.long * .32, 22, 6], [m.long * .08, 22, 6]] }); s.label([m.long * .32 + 17, 0, 12], [1, -4], 'клаптик|тканини'); s.pad = [4, 1.4, 1.4, 1.4]; s.alt = 'Дріт випрямляють, протягуючи крізь клаптик тканини'; },
    bend() { jig(); m.pins.forEach(nail); bent(B + 3, .62, ([x, y, z], [a, b]) => { const n = Math.hypot(x - a, y - b) || 1; return [x + (x - a) / n * 34, y + (y - b) / n * 34, z]; }); s.pad = [1.6, 1.6, 1.6, 1.6]; s.alt = 'Дріт огинають навколо цвяшків по накресленій лінії'; },
    eye() { bent(1); const top = m.path.reduce((a, p) => (p[1] > a[1] ? p : a)); pliers([...at(top), 3], [.7, -.5, .5]); s.label([...at(top), 3], [-3, -2], 'вушко'); s.pad = [2, 1.6, 1.4, 2]; s.alt = 'Круглогубцями закривають вушко'; },
    flat() { s.add('anvil', [-6, -6, -22], [W + 6, L + 6, 0], 0, { mat: 'steel' }); bent(.6); const [x, y] = at([m.w / 2, m.h * .2]); s.add('head', [x - 12, y - 12, 34], [x + 12, y + 12, 62], 0, { mat: 'wood' }); s.add('handle', [x - 5, y + 12, 43], [x + 5, y + 90, 53], 1, { mat: 'block' }); s.arrows.push({ path: [[x - 20, y, 52], [x - 20, y, 14]] }); s.label([x + 12, y, 50], [2, -2.4], 'дерев’яний|молоток'); s.ground = -22; s.pad = [2, 3, 1.4, 1.4]; s.alt = 'Вигнутий дріт легенько розплющують на металевій плиті'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (design) => (cfg) => {
  const m = wire(design, cfg), snail = design.id === 'spiral';
  return [
    { id: 'jig', stage: 'Підготовка', title: 'Зроби пристосування', text: ['Наклей надрукований шаблон на дощечку. У кожній позначеній точці забий цвяшок на третину, а капелюшок відкуси кусачками.', 'Торці цвяшків зачисть напилком: об них легко подряпатися. Одне пристосування служить усьому ряду.'], warn: 'Надягни окуляри. Відкушуючи, прикрий капелюшок пальцем, щоб не відлетів.', checks: ['Цвяшки стоять прямо', 'Гострих торців немає'], teacher: { text: 'Пристосування перевірено' } },
    { id: 'straight', stage: 'Підготовка', title: 'Відріж і випрями дріт', text: [`Відкуси ${m.long} мм дроту. Затисни один кінець у лещатах або пасатижах і кілька разів протягни дріт крізь складений клаптик тканини.`, 'Обидва кінці зачисть надфілем.'], warn: 'Кінець дроту може відскочити в око: окуляри не знімай.', checks: ['Дріт прямий', 'Кінці не дряпаються'] },
    { id: 'bend', stage: 'Згинання', title: 'Вигни за шаблоном', text: [snail ? 'Захопи кінчик круглогубцями й зроби маленьке колечко. Далі клади його плазом і потроху докручуй, притискаючи дріт пальцем до попереднього витка.' : 'Почни з вушка: закрути кінець навколо верхнього цвяшка. Далі веди дріт по лінії, притискаючи великим пальцем біля самого цвяшка.', snail ? 'Проміжок між витками тримай однаковий. Останній виток виведи вгору до вушка.' : 'Дугу гни пальцями, гострий кут пасатижами. Двічі в одному місці не гни: дріт наклепується, твердне й ламається.'], checks: ['Лінія збігається з шаблоном', 'Дріт ніде не надламано'] },
    { id: 'eye', stage: 'Згинання', title: 'Закрий вушко', text: ['Круглогубцями доведи вушко до повного кола, а кінчик притисни впритул до лінії. Стань до вушка так, щоб воно дивилося вбік: тоді підвіска висітиме лицем.', 'Кінці всередині малюнка притисни до сусідньої лінії або закрути маленькою петелькою.'], checks: ['Вушко замкнене', 'Жоден кінець не стирчить'] },
    { id: 'flat', stage: 'Оздоблення', title: 'Розплющ і відполіруй', text: ['Поклади на металеву плиту й легенько простукай дерев’яним або гумовим молотком: форма стане жорсткою й рівною. Місця перетину не бий, дріт там перерубається.', 'Відполіруй повстю або м’яким папером зерном 600. Покрий безбарвним лаком, щоб мідь не темніла.'], warn: 'Пальці тримай далі від удару.', checks: ['Підвіска лежить пласко', 'Поверхня блищить, кінці гладенькі'] },
    finish('Оздоблення', 'Проведи підвіскою по тканині: вона не має чіплятися.'),
  ];
};

function drawing(design, cfg, width) {
  const m = wire(design, cfg), left = 50, k = Math.min((width - left - 30) / m.w, 300 / m.h, 6), top = 26, x0 = left + (width - left - 30 - m.w * k) / 2, at = ([u, v]) => [x0 + u * k, top + (m.h - v) * k], floor = top + m.h * k;
  return plan(width, floor + 36, `Підвіска «${design.title}» ${m.w} на ${m.h} мм, дріт ${m.long} мм`, name(4, 14, `Дріт ${dot(cfg.D)} мм, довжина ${m.long} мм`) + `<path d="M${m.path.map((p) => at(p).map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`
    + m.pins.map((p) => { const [x, y] = at(p); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="none" stroke="var(--cut)" stroke-width="2"/>`; }).join('') + along(top, floor, x0 - 20, x0 - 3, m.h) + across(x0, x0 + m.w * k, floor + 24, floor + 3, m.w));
}

function pattern(design, cfg) {
  const m = wire(design, cfg), at = ([u, v]) => [u + 6, m.h - v + 6];
  return [...Array.from({ length: 2 }, () => sheet(m.w + 12, m.h + 12, trace(rect(m.w + 11, m.h + 11).map(([u, v]) => [u + .5, v + .5]), { width: .2 }) + trace(m.path.map(at), { close: false, width: .4 }) + m.pins.map((p) => trace(disc(...at(p), .9, 10), { width: .4 })).join(''))), ruler()];
}

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps: steps(d), scene: (name, cfg) => scene(d, name, cfg),
  parts: (cfg) => { const m = wire(d, cfg); return [{ name: `Дріт ${dot(cfg.D)} мм`, count: 1, size: String(m.long) }, { name: 'Дощечка-пристосування', count: 1, size: `${m.w + 32} × ${m.h + 32}` }]; },
  kit: (cfg) => { const m = wire(d, cfg); return [['Інструменти', ['круглогубці, пасатижі, кусачки', 'молоток, дерев’яний або гумовий молоток', 'металева плитка чи ковадло', 'надфіль', 'захисні окуляри']], ['Матеріали', ['надрукований шаблон', `мідний дріт ${dot(cfg.D)} мм: ${m.long} мм`, `дощечка ${m.w + 32} × ${m.h + 32} мм`, `цвяшки 2 × 25 мм, ${d.pins.length} шт.`, 'папір зерном 600 або повсть', 'безбарвний лак', 'ланцюжок, шнурок або кільце для ключів']]]; },
  drawing: (cfg, width) => drawing(d, cfg, width), pattern: (cfg) => pattern(d, cfg),
  advice: (cfg, sets) => { const m = wire(d, cfg); return { summary: `Мідного дроту ${dot(cfg.D)} мм треба ${dot(Math.ceil(m.long * sets * 1.3 / 100) / 10)} м, разом із запасом на проби.`, prepare: ['Годиться жила з кабелю ВВГ або ПВ-1, з якої знято ізоляцію: 1,5 мм² має діаметр 1,4 мм, а 2,5 мм² — 1,8 мм.', 'Для першої спроби дайте алюмінієвий дріт: він м’якший і дешевший.', 'Одне пристосування на двох-трьох учнів, зробіть їх наперед із сильнішою групою.', 'Затверділу мідь можна відпустити: нагріти до темно-червоного й охолодити. Це робить лише вчитель.', 'Якщо підвіску носитимуть на тілі, спитайте про алергію на метали.'] }; },
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'drit', tech: ['metal'], title: 'Підвіска з дроту', grade: '6–8 клас', material: 'мідний дріт, чотири малюнки',
  theory: { straight: 'drit', bend: 'drit', eye: 'drit', flat: 'drit' },
  about: 'Підвіска або брелок з одного шматка дроту. Гнуть його навколо цвяшків, тому в усіх виходить однаково рівно.',
  defaults: { design: '', H: 50, D: 1.5 },
  summary: ({ design, H, D }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'малюнок учні вибирають самі'}, ${H} мм, дріт ${dot(D)} мм`,
  sizesNote: 'Довжину дроту порахує сайт за малюнком.', sizes: [['H', 'Висота підвіски'], ['D', 'Товщина дроту']], choices: [],
  looks: [['parts', 'Заготовка'], ['bend', 'Згинання'], ['ready', 'Готова']], intro: ['parts', 'bend', 'ready'],
  cover: (cfg) => { const g = cfg.H * 1.6, s = together([[ready[0].scene('ready', cfg), 0, 0], [ready[1].scene('ready', cfg), g, -g * .55]]); s.alt = 'Дві підвіски з мідного дроту: серце й листок'; return s; },
  validate: ({ H, D }) => (!(H >= 35 && H <= 90) ? 'Висота має бути від 35 до 90 мм.' : !(D >= 1 && D <= 2.5) ? 'Дріт має бути від 1 до 2,5 мм: тонший не тримає форму, товстіший важко гнути.' : ''),
  criteria: [
    ['Форма', 'збігається з шаблоном', 'є невелике відхилення', 'малюнок важко впізнати'],
    ['Лінія', 'плавна, без зламів', 'є один злам', 'дріт пом’ято пасатижами'],
    ['Кінці', 'сховано, не дряпають', 'один трохи стирчить', 'гострі'],
    ['Оздоблення', 'пласка, блищить', 'є подряпини', 'не закінчено'],
  ],
});
