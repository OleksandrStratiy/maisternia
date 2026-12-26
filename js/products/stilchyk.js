// Виріб «Складаний стільчик»: дві рами навхрест на болтах, сидіння з міцної тканини.
//
// Збоку стільчик — літера X: нижні кінці ніжок на відстані S, верхні так само, висота H.
// Зовнішня рама ширша за внутрішню на дві товщини ніжки й проміжок, тому внутрішня складається в неї.
// Поперечки стоять на вузьких краях ніжок, із зовнішнього боку: так вони не заважають складатися.
//   H — висота, W — ширина зовнішньої рами

import { createScene } from '../iso.js';
import { finish, steelRule } from './dribnytsi.js';
import { benchClamp, drillBit, handsaw, rag } from './tools.js';
import { across, along, contour, line, name, note, plan } from './plan.js';
import { disc, dot, rect } from './shapes.js';
import { DRILL, RAGS, SAW, metres } from './servetnytsia/shared.js';
import { ruler, sheet, trace } from './shablon.js';

const B = 45, T = 20, GAP = 2, FOOT = 60, WRAP = 140;     // рейка, проміжок біля болта, нижня поперечка від кінця, запас тканини на обмотку
const RAW = { mat: 'wood' }, OIL = { mat: 'lac' };

function sizes({ H, W }) {
  const S = Math.round(H * .8 / 5) * 5, L = Math.hypot(S, H), a = Math.atan2(H, S);
  return { S, a, deg: Math.round(a * 180 / Math.PI), leg: Math.ceil((L + B / 2 / Math.tan(a)) / 5) * 5, mid: L / 2, long: L, outer: W, inner: W - 2 * T - 2 * GAP, cloth: [W - 2 * T - 2 * GAP - 20, S + 2 * WRAP] };
}

/** Обриси збоку. way: 1 — ніжка йде вправо вгору, -1 — вліво. */
function profile(cfg, way) {
  const { S, a, long } = sizes(cfg), c = Math.cos(a), s = Math.sin(a), h = B / 2 / s, x = (u) => (way > 0 ? u : S - u);
  const at = (t, q) => [x(t * c + q * s), t * s - q * c];            // t уздовж ніжки від землі, q упоперек, назовні додатне
  return {
    leg: [[x(-h), 0], [x(h), 0], at(long, B / 2), at(long, -B / 2)],
    top: [at(long - B, B / 2), at(long, B / 2), at(long, B / 2 + T), at(long - B, B / 2 + T)],
    foot: [at(FOOT, -B / 2 - T), at(FOOT + B, -B / 2 - T), at(FOOT + B, -B / 2), at(FOOT, -B / 2)],
    tip: at(long - B * .3, B / 2 + T),
  };
}

function scene(name, cfg) {
  const { H, W } = cfg, m = sizes(cfg), { S } = m, s = createScene(), A = profile(cfg, 1), Z = profile(cfg, -1), in0 = T + GAP;
  const bore = [{ face: 1, at: [S / 2, H / 2], r: 4, depth: T }];
  /** Рама: outer — зовнішня. y — зсув уздовж. */
  const frame = (outer, look, y = 0, { drilled = false } = {}) => {
    const p = outer ? A : Z, id = outer ? 'out' : 'in', y0 = y + (outer ? 0 : in0), y1 = y + W - (outer ? 0 : in0), holes = drilled ? bore : [];
    s.slab(`${id}-far`, p.leg, y0, y0 + T, 1, { ...look, grain: outer ? m.a : -m.a, holes });
    s.slab(`${id}-near`, p.leg, y1 - T, y1, 1, { ...look, grain: outer ? m.a : -m.a, holes });
    s.slab(`${id}-top`, p.top, y0, y1, 1, look); s.slab(`${id}-foot`, p.foot, y0, y1, 1, look);
  };
  const bolts = (y = 0) => { s.slab('washer', disc(S / 2, H / 2, 11, 20), W + y + .1, W + y + 2, 1, { mat: 'steel' }); s.slab('nut', disc(S / 2, H / 2, 7, 6), W + y + 2, W + y + 9, 1, { mat: 'steel' }); };
  const seat = () => {
    const [x1, z1] = A.tip, [x0] = Z.tip, n = 14, sag = 22, y0 = in0 + 10, up = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x0 + (x1 - x0) * t, z1 + 12 - sag * 4 * t * (1 - t)]; });
    s.slab('seat', [...up, ...up.map(([x, z]) => [x, z - 3]).reverse()], y0, W - y0, 1, { mat: 'canvas' });
    [[x0, -1], [x1, 1]].forEach(([x, w], i) => s.slab(`fold${i}`, [[x, z1 + 12], [x + w * 3, z1 + 12], [x + w * 3, z1 - 26], [x, z1 - 26]], y0, W - y0, 1, { mat: 'canvas' }));
  };
  const bars = (list, x0 = 0) => { let y = 0; list.forEach(([id, long, count, extra = {}]) => { for (let i = 0; i < count; i++) { s.add(`${id}${i}`, [x0, y, 0], [x0 + long, y + B, T], 0, { ...RAW, ...extra }); y += B + 12; } }); return y; };
  const draw = {
    parts() {
      const y = bars([['leg', m.leg, 4], ['bar', m.outer, 2], ['short', m.inner, 2]]);
      s.slab('cloth', rect(...m.cloth).map(([u, v]) => [m.leg + 50 + u, v]), 0, 2, 2, { mat: 'canvas' });
      s.dims.push({ from: [0, y - 12, 0], to: [m.inner, y - 12, 0], out: [0, 1, 0], text: m.inner }, { from: [0, 0, 0], to: [m.leg, 0, T], out: [0, -1, 0], text: m.leg });
      s.label([m.leg + 50 + m.cloth[0] * .6, m.cloth[1] * .6, 2], [2, 3.4], 'сидіння'); s.pad = [3, 1.4, 3, 1.6]; s.alt = 'Чотири ніжки, чотири поперечки й тканина для сидіння';
    },
    ready() { frame(false, OIL); frame(true, OIL); bolts(); seat(); s.alt = 'Готовий складаний стільчик із тканинним сидінням'; },
    mark() {
      const c = 1 / Math.tan(m.a) * B, X = Math.min(m.leg, 330); s.add('leg', [0, 0, 0], [X, B, T], 0, RAW);
      s.lines.push({ path: [[8, B, T + .2], [8 + c, 0, T + .2]], kind: 'cut', width: 2.6 }, { path: [[X * .8 - 8, B / 2, T + .2], [X * .8 + 8, B / 2, T + .2]], kind: 'pencil' }, { path: [[X * .8, B / 2 - 8, T + .2], [X * .8, B / 2 + 8, T + .2]], kind: 'pencil' });
      steelRule(s, [30 + c, B + 14, 0], 200); s.label([8 + c / 2, B / 2, T], [-2, -3.4], `зріз|${m.deg}°`); s.label([X * .8, B / 2, T], [2, -3.4], 'отвір під болт,|посередині'); s.pad = [3.4, 3.4, 1.6, 2]; s.alt = 'На рейці позначено косий зріз і центр отвору';
    },
    cut() { s.add('leg', [0, 40, 0], [260, 40 + B, T], 0, RAW); benchClamp(s, { edge: 180, long: 120, mid: 40 + B / 2, top: T, foot: 40 }); handsaw(s, { x: 214, to: 40 + B, z: T, top: 110 }); s.ground = -28; s.pad = [1.4, 1.6, 1.4, 1.4]; s.alt = 'Рейку притиснуто струбциною до верстака, кінець відпилюють ножівкою'; },
    drill() { const X = 220; s.add('scrap', [-20, -20, -14], [X + 20, B + 20, 0], 0, { mat: 'bench' }); s.add('low', [0, 0, 0], [X, B, T], 0, RAW); s.add('up', [0, 0, T], [X, B, 2 * T], 0, { ...RAW, holes: [{ face: 2, at: [X / 2, B / 2], r: 4, depth: 2 * T }] }); drillBit(s, [X / 2, B / 2, 2 * T], 4); s.label([X * .84, B * .5, 2 * T], [2, -3], 'дві ніжки|разом'); s.label([X / 2, B / 2, 2 * T], [-4, -2], 'отвір 8 мм'); s.ground = -14; s.pad = [1.2, 3, 1.4, 3]; s.alt = 'Дві ніжки складено разом і просвердлено наскрізь'; },
    sand() { const X = 240; s.add('leg', [0, 0, 0], [X, B, T], 0, { ...RAW, bevel: 2 }); s.add('paper', [70, 2, T], [136, 42, T + 2.5], 0, { mat: 'sand' }); s.add('cork', [70, 2, T + 2.5], [136, 42, T + 28], 0, { mat: 'block' }); s.arrows.push({ path: [[20, B + 16, T], [190, B + 16, T]], both: true }); s.pad = [1.4, 1.4, 2, 1.4]; s.alt = 'Рейки шліфують уздовж волокон, ребра притуплюють'; },
    frames() { frame(true, RAW, 0, { drilled: true }); const y = W + 130; frame(false, RAW, y - in0, { drilled: true }); s.label([A.tip[0], W * .5, A.tip[1]], [2.4, -1.6], `зовнішня|${m.outer} мм`); s.label([Z.tip[0], y + m.inner * .8, Z.tip[1]], [-1.6, 3.4], `внутрішня|${m.inner} мм`); s.pad = [1.6, 4, 1.4, 3]; s.alt = 'Дві рами: у кожній дві ніжки й дві поперечки'; },
    bolt() { frame(false, RAW); frame(true, RAW, 0, { drilled: true }); const c = [S / 2, H / 2]; s.slab('washer', disc(...c, 11, 20), W + 34, W + 36, 1, { mat: 'steel', fly: true }); s.slab('nut', disc(...c, 7, 6), W + 60, W + 67, 1, { mat: 'steel', fly: true }); s.arrows.push({ path: [[c[0], W + 100, c[1]], [c[0], W + 72, c[1]]] }); s.label([c[0], W + 67, c[1] + 6], [3, 1], 'самоконтрівна|гайка М8'); s.pad = [1.4, 4, 1.6, 1.4]; s.alt = 'Внутрішню раму вставлено в зовнішню, крізь отвори проходять болти'; },
    oil() { const X = 240; s.add('leg', [0, 0, 0], [X, B, T], 0, { ...OIL, bevel: 2 }); rag(s, X * .5, T, B, 2); s.label([X * .5 + 8, B - 10, T + 14], [2.4, -2], 'олія або|лак'); s.pad = [2.4, 3, 1.4, 1.4]; s.alt = 'Деталі рами покривають олією'; },
    seat() { frame(false, OIL); frame(true, OIL); bolts(); seat(); const [x, z] = A.tip; s.arrows.push({ path: [[x + 40, W * .45, z + 34], [x + 40, W * .45, z - 30], [x + 8, W * .45, z - 40]] }); s.label([x + 3, W * .72, z - 10], [2.4, 2], 'обмотай рейку|й закріпи'); s.pad = [1.4, 4.4, 1.4, 1.4]; s.alt = 'Тканину обмотано навколо верхніх поперечок і закріплено'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

function steps(cfg) {
  const m = sizes(cfg);
  return [
    { id: 'mark', stage: 'Деталі', title: 'Розміть рейки', text: [`Рейка ${B} × ${T} мм без сучків. Познач чотири ніжки по ${m.leg} мм, дві поперечки ${m.outer} мм і дві ${m.inner} мм.`, `Нижній кінець кожної ніжки косий, ${m.deg}°: обведи шаблон з останньої сторінки картки. Центр отвору за ${Math.round(m.mid)} мм від середини косого зрізу, рівно посередині ширини.`], checks: ['Усі чотири ніжки однакові', 'Косі зрізи нахилені в один бік'], teacher: { text: 'Розмітку перевірено' } },
    { id: 'cut', stage: 'Деталі', title: 'Відпиляй', text: ['Притисни рейку струбциною так, щоб лінія була біля краю верстака. Пиляй поруч із лінією, з боку обрізка.', 'Косий зріз зручно пиляти в стусло з потрібним кутом або вздовж притиснутого бруска.'], warn: SAW, checks: ['Ніжки, складені разом, однакові', 'Скалок на краях немає'] },
    { id: 'drill', stage: 'Деталі', title: 'Просвердли отвори під болти', text: ['Склади ніжки парами, косими зрізами в один бік, і стягни струбциною на обрізку. Просвердли наскрізь спершу 4 мм, потім 8 мм: так отвори точно збіжаться.', `У поперечках просвердли по два отвори 4 мм за ${T / 2} мм від кожного кінця.`], warn: DRILL, teacher: { text: 'Деталі затиснуто, свердло закріплено', first: true }, checks: ['Отвори збігаються', 'Болт проходить без натиску'] },
    { id: 'sand', stage: 'Деталі', title: 'Зачисть', text: ['Пройди всі рейки папером на бруску вздовж волокон: зерно 80, потім 120. Ребра заокругли на 2 мм, особливо на верхніх поперечках: там лежатиме тканина.'], checks: ['Скалок немає', 'Верхні поперечки без гострих ребер'] },
    { id: 'frames', stage: 'Складання', title: 'Збери дві рами', text: [`Зовнішня рама: дві ніжки й поперечки ${m.outer} мм. Внутрішня: дві ніжки й поперечки ${m.inner} мм. Верхню поперечку став урівень із верхнім кінцем, нижню за ${FOOT} мм від низу, з протилежного краю ніжки.`, 'Намасти клеєм, закріпи по два шурупи 4 × 50 мм у кожне з’єднання. Отвори в ніжках насвердли 2,5 мм, інакше рейка трісне. Перевір діагоналі: вони мають бути однакові.'], warn: DRILL, checks: ['Діагоналі рами однакові', 'Внутрішня рама вільно входить у зовнішню'], teacher: { text: 'Рами перевірено' }, pause: 'Клей має висохнути до наступного уроку.' },
    { id: 'bolt', stage: 'Складання', title: 'З’єднай рами болтами', text: ['Встав внутрішню раму в зовнішню навхрест. У кожен отвір болт М8 × 60 головкою зсередини, між ніжками шайба, зовні шайба й гайка.', 'Гайка потрібна самоконтрівна: звичайна від складання відкрутиться. Затягни так, щоб рами рухалися, але не хиталися.'], warn: 'Не клади пальці між рамами: під час складання вони працюють, як ножиці.', checks: ['Рами складаються й розкладаються', 'Усі чотири ніжки стоять на підлозі'] },
    { id: 'oil', stage: 'Оздоблення', title: 'Покрий раму', text: ['Змети пил. Нанеси тонкий шар олії або водного лаку. За 10 хвилин зайву олію зітри.'], warn: 'Ганчірку з олією не бгай і не кидай у смітник, вона може загорітися сама. Віддай її вчителю.', checks: ['Патьоків немає'], pause: 'Сидіння став, коли покриття висохне.' },
    { id: 'seat', stage: 'Оздоблення', title: 'Зроби сидіння', text: [`Викрой щільну тканину ${m.cloth[0] + 40} × ${m.cloth[1]} мм: брезент, джинс у два шари або стропу. Довгі краї підігни на 2 см і проший двічі.`, `Розклади стільчик так, щоб низ ніжок розійшовся на ${m.S} мм. Обмотай тканиною верхню поперечку повний оберт і закріпи зі споду скобами через кожні 3 см або шістьма шурупами з шайбами. Так само другу.`], warn: 'Скоби забивають сильно: степлер тримай щільно до дерева, пальці далі.', checks: ['Тканина натягнута рівно', 'Кріплення сховане знизу'] },
    finish('Оздоблення', `Постав на рівну підлогу. Спершу натисни на сидіння руками, потім хай учитель сяде повільно, тримаючись за стіл. Ставати на стільчик ногами не можна.`),
  ];
}

function drawing(cfg, width) {
  const { H, W } = cfg, m = sizes(cfg), A = profile(cfg, 1), Z = profile(cfg, -1), left = 74, k = Math.min((width - left - 60) / m.S, .8), top = 40, x = (u) => left + u * k, y = (v) => top + (H - v) * k, put = (shape) => contour(shape.map(([u, v]) => [x(u), y(v)])), floor = y(0);
  const y2 = floor + 86, q = Math.min((width - 100) / m.leg, .62), c = B / Math.tan(m.a), leg = [[0, B], [c, 0], [m.leg, 0], [m.leg, B]].map(([u, v]) => [40 + u * q, y2 + v * q]);
  return plan(width, y2 + B * q + 128, `Складаний стільчик: висота ${H}, розхил ${m.S}, ширина ${W} мм`, name(4, 14, 'Збоку') + put(Z.leg) + put(A.leg) + [Z.top, Z.foot, A.top, A.foot].map(put).join('') + `<circle cx="${x(m.S / 2)}" cy="${y(H / 2)}" r="${Math.max(4 * k, 3)}" fill="var(--ink)"/>` + line(x(-60), floor, x(m.S + 60), floor, 'dim')
    + along(y(H), floor, left - 56, x(-10), H) + across(x(0), x(m.S), floor + 24, floor + 3, m.S)
    + name(4, y2 - 14, 'Ніжка, 4 шт.') + contour(leg) + `<circle cx="${40 + (c / 2 + m.mid) * q}" cy="${y2 + B * q / 2}" r="4" fill="none" stroke="var(--ink)" stroke-width="2"/>` + across(40, 40 + m.leg * q, y2 + B * q + 26, y2 + B * q + 3, m.leg) + along(y2, y2 + B * q, 40 + m.leg * q + 14, 40 + m.leg * q + 3, B) + name(40 + c * q + 8, y2 + B * q / 2 + 5, `${m.deg}°`)
    + note(4, y2 + B * q + 62, [`Поперечки зовнішньої рами: 2 × ${m.outer} мм`, `Поперечки внутрішньої рами: 2 × ${m.inner} мм`, `Уся рейка ${B} × ${T} мм`]));
}

function pattern(cfg) {
  const m = sizes(cfg), c = B / Math.tan(m.a), w = 110;
  return [sheet(w + 2, B + 2, trace([[1, B + 1], [1 + c, 1], [w + 1, 1], [w + 1, B + 1]]) + `<text x="${w * .62}" y="${B / 2 + 2}" font-size="5" text-anchor="middle">низ ніжки, ${m.deg}°</text>`), ruler()];
}

export default {
  id: 'stilchyk', tech: ['stolyarna', 'shyttia'], title: 'Складаний стільчик', grade: '8–9 клас', material: 'рейка, болти, міцна тканина',
  theory: { mark: 'rozmichannia', cut: 'pyliannia', drill: 'sverdlinnia', sand: 'shlifuvannia', frames: 'ziednannia', bolt: 'ziednannia', oil: 'ozdoblennia', seat: 'shvy' },
  lead: 'Дві рами навхрест', about: 'Стільчик для риболовлі, походу чи саду, що складається однією рукою. Проєкт на чверть: точна розмітка, рухоме з’єднання на болтах і пошите сидіння.',
  defaults: { H: 400, W: 360 },
  summary: ({ H, W }) => `висота ${H} мм, ширина ${W} мм, рейка ${B} × ${T} мм`,
  sizesNote: 'Розхил ніжок і кут зрізу рахуються від висоти: так стільчик стоїть стійко.', sizes: [['H', 'Висота'], ['W', 'Ширина']], choices: [],
  looks: [['parts', 'Деталі'], ['frames', 'Рами'], ['ready', 'Готовий']], intro: ['parts', 'frames', 'ready'], cover: 'ready',
  scene, steps, drawing, pattern,
  parts: (cfg) => { const m = sizes(cfg); return [{ name: 'Ніжка', count: 4, size: `${m.leg} × ${B} × ${T}` }, { name: 'Поперечка зовнішньої рами', count: 2, size: `${m.outer} × ${B} × ${T}` }, { name: 'Поперечка внутрішньої рами', count: 2, size: `${m.inner} × ${B} × ${T}` }, { name: 'Тканина на сидіння, з підгином', count: 1, size: `${m.cloth[0] + 40} × ${m.cloth[1]}` }]; },
  kit: (cfg) => { const m = sizes(cfg), all = 4 * m.leg + 2 * m.outer + 2 * m.inner + 80; return [['Інструменти', ['олівець, лінійка, косинець', 'ножівка, стусло', 'дриль, свердла 2,5, 4 і 8 мм', 'струбцини, 2–4 штуки', 'викрутка, ключ на 13', 'брусок для шліфування', 'степлер або викрутка для сидіння', 'голка чи швейна машина', 'захисні окуляри']], ['Матеріали', ['надрукований шаблон кута', `рейка ${B} × ${T} мм без сучків: ${metres(all)} м`, '2 болти М8 × 60, 6 шайб, 2 самоконтрівні гайки', '16 шурупів 4 × 50 мм', 'клей ПВА, клас D3', `брезент або щільний джинс: ${m.cloth[0] + 40} × ${m.cloth[1]} мм`, 'скоби 10 мм або 12 шурупів із шайбами', 'олія або водний лак', 'шліфувальний папір: зерно 80 і 120']]]; },
  validate: ({ H, W }) => (!(H >= 280 && H <= 450) ? 'Висота має бути від 280 до 450 мм.' : !(W >= 300 && W <= 420) ? 'Ширина має бути від 300 до 420 мм.' : ''),
  advice(cfg, students, spare) {
    const sets = students + spare, m = sizes(cfg), all = 4 * m.leg + 2 * m.outer + 2 * m.inner + 80;
    return { summary: `Рейки ${B} × ${T} мм треба ${metres(all * sets)} м, болтів М8 × 60 і самоконтрівних гайок ${sets * 2}, шурупів 4 × 50 мм ${sets * 16}, тканини ${dot(Math.ceil((m.cloth[0] + 40) * m.cloth[1] * sets / 1e5) / 10)} м².`,
      prepare: ['Рейку беріть із ясена, бука або сосни без сучків: сучок біля болта — місце, де ніжка зламається.', 'Зручно робити в парах, один стільчик на двох учнів.', 'Зробіть стусло з потрібним кутом заздалегідь: усі косі зрізи вийдуть однакові.', 'Перше навантаження робіть самі й поступово. Розхитаний або тріснутий стільчик не видавайте.', `Розраховано на учня вагою до 80 кг. Тканина має бути міцна: брезент від 400 г/м² або стропа.`, RAGS] };
  },
  criteria: [
    ['Деталі', 'ніжки однакові, зрізи точні', 'похибка до 2 мм', 'стільчик хитається через різні ніжки'],
    ['Рами', 'кути прямі, з’єднання міцні', 'одна рама трохи перекошена', 'з’єднання рухається'],
    ['Механізм', 'складається легко, не хитається', 'йде туго', 'заїдає або розхитаний'],
    ['Сидіння', 'натягнуте рівно, шви міцні', 'є перекіс', 'тканина відривається'],
  ],
};
