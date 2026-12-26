// Виріб «Листівка, що світиться»: коло з мідної стрічки, світлодіод, батарейка-таблетка.
//
// Коло збирають на внутрішній сторінці. Точки [u, v] у міліметрах від лівого нижнього кута сторінки.
// Батарейка лежить плюсом на доріжці «+», а кутик сторінки з кінцем доріжки «−» загинають на неї зверху: це й вимикач.
// Куди ляже кінець доріжки, рахуємо як віддзеркалення від лінії згину u - v = W - Q.
//   W, H — закрита листівка

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { cylinder, STEEL } from '../draw.js';
import { bar, finish, hold, lengthOf, loop } from './dribnytsi.js';
import { across, along, box, line, name, plan } from './plan.js';
import { arc, curve, disc, dot, rect } from './shapes.js';
import { ruler, sheet, trace, twin } from './shablon.js';

const TAPE = 5, Q = 46, CELL = 10;             // ширина стрічки, загнутий кутик, радіус батарейки CR2032
const COPPER = '#d9813f';
const heart = (r, u, v) => twin([[0, .55], ...curve([[0, .55], [.3, .95], [.75, .95], [1, .5], [.75, -.1], [0, -.9]], 4).slice(1)]).map(([x, y]) => [u + x * r, v + y * r]);
const star = (r, u, v) => Array.from({ length: 10 }, (_, i) => { const t = (90 + i * 36) * Math.PI / 180, q = i % 2 ? r * .42 : r; return [u + q * Math.cos(t), v + q * Math.sin(t)]; });

// Малюнок обкладинки в частках ширини: [матеріал, обрис]. Світло б’є крізь отвір у точці led.
const designs = [
  { id: 'lampochka', title: 'Лампочка', facts: 'Для ідеї або подяки', page: 'cream', led: [.5, .47], about: 'Лампочка, що справді вмикається: притиснеш кутик, і вона горить.',
    art: [['yellow', twin([...arc(0, .47, .17, 90, -50, 9), [.075, .27], [0, .27]]).map(([u, v]) => [u + .5, v])], ['grey', bar(.14, .03, .5, .235)], ['grey', bar(.12, .03, .5, .2)], ['coal', bar(.06, .02, .5, .18)]] },
  { id: 'sertse', title: 'Серце', facts: 'Для мами, на День закоханих', page: 'pink', led: [.5, .4], about: 'Серце з вогником усередині. Щоб світло було м’яке, під отвір підклеюють кальку.',
    art: [['red', heart(.2, .5, .4)], ['white', heart(.055, .2, .55)], ['white', heart(.04, .82, .5)], ['white', heart(.035, .76, .18)]] },
  { id: 'nich', title: 'Зоряна ніч', facts: 'Зірка над дахами', page: 'dark', led: [.62, .5], about: 'Над темними дахами засвічується зірка. Решту зірок можна проколоти голкою: крізь них теж піде світло.',
    art: [['yellow', star(.085, .62, .5)], ['coal', [[0, 0], [1, 0], [1, .16], [.93, .22], [.86, .16], [.72, .16], [.72, .22], [.6, .31], [.48, .22], [.48, .13], [.36, .13], [.36, .2], [.22, .3], [.08, .2], [0, .2]]], ...[[.2, .56], [.36, .46], [.84, .6], [.9, .4], [.12, .4]].map(([u, v]) => ['white', star(.018, u, v)]), ...[[.2, .14], [.58, .16], [.6, .06], [.8, .08]].map(([u, v]) => ['yellow', bar(.04, .05, u, v)])] },
];

/** Доріжки, батарейка й світлодіод для листівки W × H. */
function circuit(design, { W }) {
  const led = [Math.round(design.led[0] * W), Math.round(design.led[1] * W)], c = W - Q, cell = [W - 30, 36], end = [cell[1] + c, cell[0] - c];
  return { led, c, cell, end, plus: [[led[0] + 4, led[1]], [cell[0], led[1]], cell], minus: [[led[0] - 4, led[1]], [14, led[1]], [14, 8], [c + 8, 8], end], flap: [[c, 0], [W, 0], [W, Q]] };
}
const flip = ([u, v], c) => [v + c, u - c];
const metresOf = (design, cfg) => { const m = circuit(design, cfg); return Math.ceil((lengthOf(m.plus) + lengthOf(m.minus) + 30) / 10) * 10; };

function scene(design, name, cfg) {
  const { W, H } = cfg, m = circuit(design, cfg), s = createScene(), T = .8, at = ([u, v]) => [u, H - v], up = (p, z = T) => [...at(p), z];
  const strip = (path, z = T) => ({ path: path.map((p) => up(p, z)), stroke: COPPER, width: TAPE });
  const pencil = (path) => ({ path: path.map((p) => up(p)), stroke: '#22304a', width: .8, dash: [4, 3] });
  const inner = (over = []) => s.slab('inner', rect(W, H).map(at), 0, T, 2, { mat: 'white', over });
  const page = (over = []) => inner([...over, pencil([[m.c, 0], [W, Q]])]);
  const words = () => { s.label(up([m.led[0] + 20, m.led[1]]), [1, -3.4], '«+»'); s.label(up([14, m.led[1] * .5]), [-2, -2], '«−»'); };
  const led = (lift = 0) => {
    const [u, v] = at(m.led), z = T + lift;
    s.add('legs', [u - 14, v - 1, z], [u + 14, v + 1, z + .6], 0, { draw: ({ at: to, stroke, print, k }) => stroke([[u - 13, v, z + .6], [u + 13, v, z + .6]].map((p) => to(p)), print ? '#000' : '#56647b', Math.max(1.6 * k, 1.6).toFixed(1)) });
    s.add('led', [u - 3, v - 3, z + .7], [u + 3, v + 3, z + 7], 0, { framed: true, draw: cylinder([u, v], z + .7, z + 7, 3, ['#fff6cf', '#f2d571', '#fffbe8', '#8a6a1c']) });
  };
  const cell = (lift = 0) => { const [u, v] = at(m.cell); s.add('cell', [u - CELL, v - CELL, T + lift], [u + CELL, v + CELL, T + lift + 3.2], 0, { framed: true, draw: cylinder([u, v], T + lift, T + lift + 3.2, CELL, STEEL) }); };
  /** Обкладинка з малюнком. axis 1 — стоїть, 2 — лежить. lit — світиться. */
  const front = (axis, z, { lit = false, hole = true, drawn = true, extra = {} } = {}) => {
    const put = axis === 1 ? ([u, v]) => [u, v] : at, pt = (p, d) => { const [a, b] = put(p); return axis === 1 ? [a, z + d, b] : [a, b, z + d]; };
    const art = drawn ? design.art.map(([mat, shape]) => [mat, shape.map((p) => p.map((v) => v * W))]) : [];
    const glow = lit ? [26, 17, 10].map((r) => ({ path: disc(...m.led, r * W / 148, 28).map((p) => pt(p, T + .5)), fill: 'rgb(255 240 150 / .34)' })) : [];
    const spot = hole ? [{ path: disc(...m.led, 3.4, 16).map((p) => pt(p, T + .5)), fill: lit ? '#fffef0' : '#4a2b0e' }] : [];
    s.slab('front', rect(W, H).map(put), z, z + T, axis, { mat: design.page, ...extra });
    art.forEach(([mat, shape], i) => s.slab(`art${i}`, shape.map(put), z + T + i * .02, z + T + .4 + i * .02, axis, { mat, ...extra }));
    s.slab('spot', disc(...m.led, .5, 6).map(put), z + T + .45, z + T + .5, axis, { mat: 'white', over: [...glow, ...spot], ...extra });
  };
  const draw = {
    parts() { page([strip(m.plus), strip(m.minus)]); led(); cell(); words(); s.label(up([W - 12, 6]), [1.6, 2.4], 'кутик-|вимикач'); s.pad = [2.6, 2.6, 2.6, 2]; s.alt = 'Коло на внутрішній сторінці: доріжки з мідної стрічки, світлодіод, батарейка й кутик, що загинається'; },
    ready() { s.slab('behind', rect(W, H), -5, -4.2, 1, { mat: 'white' }); front(1, 0, { lit: true }); s.alt = `Листівка «${design.title}», крізь отвір в обкладинці світить світлодіод`; },
    picture() { front(2, 0, { hole: false }); const p = up(design.art[0][1][2].map((v) => v * W), T + .6); hold(s, p, [.6, -.2, .9], [[0, 10, 3, '#22304a'], [13, 84, 8, '#d3281f']]); s.pad = [2, 1.6, 1.4, 1.4]; s.alt = 'На обкладинці малюють і наклеюють малюнок'; },
    hole() { front(2, 0); const p = up(m.led, T + .6); hold(s, p, [.4, -.2, .9], [[0, 24, 2.4, '#dfe6ee'], [26, 74, 12, '#b4452f']]); s.label(p, [-3, -3], 'отвір|6 мм'); s.pad = [2.4, 1.6, 1.4, 1.6]; s.alt = 'В обкладинці проколюють отвір для світла'; },
    mark() { page([pencil(m.plus), pencil(m.minus), pencil(loop(disc(...m.cell, CELL)))]); words(); hold(s, up(m.plus[1]), [.6, -.2, .9], [[0, 9, 2, '#22304a'], [12, 84, 7, '#d3281f']]); s.pad = [2.6, 1.6, 1.4, 1.6]; s.alt = 'На внутрішній сторінці креслять доріжки, місце батарейки й лінію згину кутика'; },
    tape() { page([strip(m.plus), strip(m.minus.slice(0, 3)), pencil(m.minus.slice(2))]); const [a, b] = at(m.minus[2]); s.add('roll', [a + 40, b + 14, 0], [a + 66, b + 40, 6], 0, { framed: true, draw: cylinder([a + 53, b + 27], 0, 6, 13, ['#e8a061', '#b86a2c', '#f3bd8c', '#6b3410']) }); s.label(up([14, 8]), [-2, 3], 'кут згинай,|не розрізай'); s.pad = [1.6, 1.6, 3, 2.4]; s.alt = 'Мідну стрічку клеять по накреслених лініях, на поворотах її згинають'; },
    led() { page([strip(m.plus), strip(m.minus)]); led(16); const [u, v] = at(m.led); s.arrows.push({ path: [[u, v, 14], [u, v, 3]] }); s.label([u + 13, v, T + 17], [2, -3], 'довга|ніжка «+»'); s.label([u - 13, v, T + 17], [-2, -3], 'коротка|«−»'); s.pad = [3, 2, 1.4, 1.6]; s.alt = 'Світлодіод кладуть ніжками на кінці доріжок: довгу на плюс, коротку на мінус'; },
    test() {
      const bent = m.flap.map((p) => flip(p, m.c));
      s.slab('inner', [[0, 0], [m.c, 0], [W, Q], [W, H], [0, H]].map(at), 0, T, 2, { mat: 'white', over: [strip(m.plus), strip([...m.minus.slice(0, 3), [m.c + 3, 8]])] });
      led(); cell();
      s.slab('flap', bent.map(at), T + 3.4, T + 4.2, 2, { mat: 'white' });
      const [u, v] = at(m.led);
      s.add('shine', [u - 22, v - 22, 9], [u + 22, v + 22, 12], 0, { draw: ({ at: to, polygon, print }) => (print ? '' : [22, 14, 8].map((r) => `<path d="${polygon(disc(u, v, r, 24).map((p) => to([...p, 8])))}" fill="rgb(255 240 150 / .4)"/>`).join('')) });
      s.label([...at(flip([W - 8, 20], m.c)), T + 4.2], [2.4, -2.6], 'притисни —|засвітиться');
      s.pad = [2.4, 2.4, 1.4, 1.4]; s.alt = 'Кутик загнуто на батарейку, коло замкнулося, світлодіод світить';
    },
    close() { page([strip(m.plus), strip(m.minus)]); led(); cell(); [[8, H - 12], [W - 20, H - 12]].forEach(([u, v], i) => { const [a, b] = at([u, v]); s.add(`foam${i}`, [a, b, T], [a + 12, b + 8, T + 5], 0, { mat: 'white' }); }); front(2, 44, { extra: { fly: true } }); s.arrows.push({ path: [[W + 10, H * .5, 42], [W + 10, H * .5, 8]] }); s.label([W - 8, 14, 5], [1.8, 2.6], 'об’ємний|скотч'); s.pad = [1.6, 3, 1.4, 1.4]; s.alt = 'Обкладинку кладуть зверху на об’ємний скотч, отвір стає точно над світлодіодом'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (design) => (cfg) => {
  const { W, H } = cfg, m = circuit(design, cfg);
  return [
    { id: 'picture', stage: 'Обкладинка', title: 'Зроби малюнок', text: [`Склади навпіл аркуш ${2 * W} × ${H} мм. Спереду зроби малюнок «${design.title}»: обведи шаблон, розфарбуй або наклей кольоровий папір.`], checks: ['Згин рівний', 'Місце для вогника вільне'] },
    { id: 'hole', stage: 'Обкладинка', title: 'Проколи отвір для світла', text: [`Познач точку: ${m.led[0]} мм від згину, ${m.led[1]} мм від низу. Підклади картон і зроби отвір 6 мм шилом або діроколом.`, 'Закрий листівку й крізь отвір постав олівцем точку на внутрішній сторінці. Там буде світлодіод. Потім заклей отвір калькою зсередини.'], warn: 'Шилом проколюй на столі від себе, папір не тримай на долоні.', checks: ['Точка на внутрішній сторінці є', 'Отвір рівний'] },
    { id: 'mark', stage: 'Коло', title: 'Накресли коло', text: ['Перенеси на внутрішню сторінку доріжки з шаблона. Познач «+» і «−»: переплутаєш, і світлодіод не засвітиться.', `Обведи батарейку й накресли згин кутика: по ${Q} мм від кута в обидва боки.`], checks: ['Доріжки ніде не торкаються одна одної', '«+» і «−» підписано'], teacher: { text: 'Схему перевірено' } },
    { id: 'tape', stage: 'Коло', title: 'Приклей мідну стрічку', text: ['Відклеюй захисний папір потроху й притискай стрічку нігтем. На повороті не розрізай її, а загни: шматок, наклеєний на шматок, часто не проводить струм.', 'Доріжка «−» має зайти на кутик, що загинається.'], warn: 'Край мідної стрічки гострий, веди по ній не пальцем, а кісточкою чи ковпачком ручки.', checks: ['Доріжки суцільні', 'Між доріжками біля світлодіода є проміжок 8 мм'] },
    { id: 'led', stage: 'Коло', title: 'Постав світлодіод', text: ['Знайди довгу ніжку, це «+». Розведи ніжки в боки, поклади довгу на доріжку «+», коротку на «−».', 'Закріпи кожну ніжку шматочком мідної стрічки й добре притисни.'], checks: ['Довга ніжка на «+»', 'Ніжки не хитаються'] },
    { id: 'test', stage: 'Коло', title: 'Увімкни', text: ['Поклади батарейку плюсом донизу на доріжку «+», закріпи смужкою скотча збоку, щоб верх лишився відкритий. Загни кутик на неї й притисни.', 'Не світить? Переверни батарейку, перевір ніжки й притисни стрічку на поворотах.'], warn: 'Батарейку-таблетку не бери до рота й не лишай там, де її дістане малюк: проковтнута, вона дуже небезпечна, треба негайно викликати 103.', checks: ['Кутик притиснуто — світить', 'Відпущено — гасне'], teacher: { text: 'Коло працює, батарейку закріплено' } },
    { id: 'close', stage: 'Складання', title: 'Закрий обкладинку', text: ['Наклей по краях шматочки об’ємного скотча, щоб обкладинка не тиснула на світлодіод. Кутик-вимикач не заклеюй.', 'Познач на обкладинці, де натискати: «Тисни тут».'], checks: ['Отвір точно над світлодіодом', 'Батарейка не випадає, коли листівку струснути'] },
    finish('Складання', 'Дай листівку другові й нічого не пояснюй: він має здогадатися, як увімкнути світло.'),
  ];
};

function drawing(design, cfg, width) {
  const { W, H } = cfg, m = circuit(design, cfg), left = 40, k = Math.min((width - left - 20) / W, 2.6), top = 26, x = (u) => left + u * k, y = (v) => top + (H - v) * k, way = (path) => `<path d="M${path.map(([u, v]) => `${x(u).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}" fill="none" stroke="#d9813f" stroke-width="${TAPE * k}" stroke-linejoin="bevel" opacity=".75"/>`;
  const mark = (u, v, t) => `<text x="${x(u)}" y="${y(v)}" font-size="17" font-weight="700" fill="var(--ink)" text-anchor="middle">${t}</text>`;
  return plan(width, y(0) + 58, `Схема кола на сторінці ${W} на ${H} мм`, name(left, 14, 'Внутрішня сторінка') + box(x(0), y(H), W * k, H * k) + way(m.plus) + way(m.minus) + line(x(m.c), y(0), x(W), y(Q), 'hidden')
    + `<circle cx="${x(m.cell[0])}" cy="${y(m.cell[1])}" r="${CELL * k}" fill="none" stroke="var(--ink)" stroke-width="2"/><circle cx="${x(m.led[0])}" cy="${y(m.led[1])}" r="${3 * k}" fill="var(--paper, #fff)" stroke="var(--ink)" stroke-width="2"/>`
    + mark(m.led[0] + 18, m.led[1] + 6, '+') + mark(m.led[0] - 18, m.led[1] + 6, '−') + across(x(0), x(m.led[0]), y(0) + 22, y(m.led[1]) + 8, m.led[0]) + across(x(m.c), x(W), y(0) + 22, y(0) + 3, Q) + across(x(0), x(W), y(0) + 46, y(0) + 3, W) + along(y(m.led[1]), y(0), left - 14, left - 3, m.led[1]));
}

function pattern(design, cfg) {
  const { W, H } = cfg, m = circuit(design, cfg), at = ([u, v]) => [u + 1, H - v + 1], frame = trace(rect(W, H).map(at)), cross = trace(disc(...at(m.led), 3, 16), { width: .3 }), say = (u, v, t, size = 5) => { const [x, y] = at([u, v]); return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle">${t}</text>`; };
  const way = (path) => trace(path.map(at), { close: false, width: .3, dash: '2 1.5' });
  return [
    sheet(W + 2, H + 2, frame + design.art.map(([, shape]) => trace(shape.map((p) => at(p.map((v) => v * W))), { width: .35 })).join('') + cross),
    sheet(W + 2, H + 2, frame + way(m.plus) + way(m.minus) + trace(disc(...at(m.cell), CELL, 30), { width: .35 }) + trace([[m.c, 0], [W, Q]].map(at), { close: false, width: .5 }) + cross + say(m.led[0] + 16, m.led[1] + 3, '+', 7) + say(m.led[0] - 16, m.led[1] + 3, '−', 7) + say(m.cell[0], m.cell[1] - 1.6, 'плюсом униз', 3) + say(W - 9, 3, 'загнути', 3.2)), ruler(),
  ];
}

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps: steps(d), scene: (name, cfg) => scene(d, name, cfg),
  parts: ({ W, H }) => [{ name: 'Листівка, складена навпіл', count: 1, size: `${2 * W} × ${H}` }],
  kit: (cfg) => [['Інструменти', ['олівець, лінійка, ножиці', 'шило або дірокол 6 мм', 'кісточка чи ковпачок, щоб притискати стрічку']], ['Матеріали', ['надрукований шаблон', 'щільний папір 200 г/м², аркуш А4', `мідна клейка стрічка ${TAPE} мм: ${metresOf(d, cfg)} мм`, 'світлодіод 5 мм, білий або синій', 'батарейка CR2032, 3 В', 'калька, об’ємний скотч, прозорий скотч', 'кольоровий папір або фломастери']]],
  drawing: (cfg, width) => drawing(d, cfg, width), pattern: (cfg) => pattern(d, cfg),
  advice: (cfg, sets) => ({
    summary: `Мідної стрічки ${TAPE} мм треба ${dot(Math.ceil(metresOf(d, cfg) * sets / 100) / 10)} м, світлодіодів ${sets + Math.ceil(sets / 6)} із запасом, батарейок CR2032 ${sets}.`,
    prepare: ['Беріть стрічку з провідним клеєм: на ній так і написано. Зі звичайною з’єднання внахлест не працюють.', 'Білі, сині й зелені світлодіоди на 3 В світять від CR2032 напряму. Червоні й жовті яскравіші, але швидше розряджають батарейку.', 'Перевірте всі світлодіоди перед уроком: затисніть батарейку між ніжками, довга до плюса.', 'Видавайте батарейки під рахунок і збирайте зайві: для малих дітей вони смертельно небезпечні.', 'Одну батарейку на групу лишіть для перевірки, щоб учні шукали помилку в колі, а не в батарейці.'],
  }),
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'svitlo', tech: ['elektryka', 'papir'], title: 'Листівка, що світиться', grade: '6–8 клас', material: 'папір, мідна стрічка, світлодіод',
  theory: { hole: 'papir', mark: 'elektryka', tape: 'elektryka', led: 'elektryka', test: 'elektryka' },
  about: 'Перше електричне коло без паяльника: доріжки з мідної стрічки, світлодіод і батарейка. Вимикачем служить загнутий кутик.',
  defaults: { design: '', W: 148, H: 105 },
  summary: ({ design, W, H }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'малюнок учні вибирають самі'}, ${W} × ${H} мм`,
  sizesNote: 'Коло перерахується під розмір листівки.', sizes: [['W', 'Ширина закритої'], ['H', 'Висота']], choices: [],
  looks: [['parts', 'Коло'], ['test', 'Вимикач'], ['ready', 'Готова']], intro: ['parts', 'test', 'ready'],
  cover: (cfg) => { const g = cfg.W, s = together([[ready[2].scene('ready', cfg), 0, 0], [ready[1].scene('ready', cfg), g * .9, -g * .6]]); s.alt = 'Дві листівки, у кожній світиться вогник'; return s; },
  validate: ({ W, H }) => (!(W >= 130 && W <= 148) ? 'Ширина має бути від 130 до 148 мм: удвічі ширший аркуш має вміститися на А4.' : !(H >= 95 && H <= 130) ? 'Висота має бути від 95 до 130 мм.' : ''),
  criteria: [
    ['Коло', 'світить щоразу, коли натиснути', 'світить не завжди', 'не світить'],
    ['Доріжки', 'рівні, суцільні, підписані', 'є складки', 'стрічка порвана або відклеюється'],
    ['Малюнок', 'охайний, вогник у задуманому місці', 'вогник трохи збоку', 'не закінчено'],
    ['Пояснення', 'можеш показати шлях струму', 'плутаєш плюс і мінус', 'не можеш пояснити'],
  ],
});
