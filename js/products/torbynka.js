// Виріб «Еко-торбинка»: один шматок бавовни, складений навпіл, дві ручки, малюнок через трафарет.
//
// Малюнок — список обрисів [u, v] у міліметрах від середини, найбільша сторона приблизно 150.
//   W, H — готова торбинка, R — довжина ручки
// Припуски сталі: збоку SEAM, угорі HEM. Дно без шва: там згин.

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { cord, needle, scissors } from '../draw.js';
import { bar, finish, hold, steelRule } from './dribnytsi.js';
import { across, along, box, line, name, plan } from './plan.js';
import { curve, disc, dot, rect } from './shapes.js';
import { bounds, kite, ruler, sheet, spin, trace } from './shablon.js';

const SEAM = 15, HEM = 40, WIDE = 80, THREAD = '#b4452f';       // WIDE — смуга на ручку, складена вчетверо дає 20 мм
const CLOTH = { line: '#94805a', fill: '#efe3c8' };
const leaf = (u, v, deg, r = 26) => spin([[0, 0], ...curve([[r * .42, r * .5], [r * .45, r], [0, r * 1.7]], 4), ...curve([[-r * .45, r], [-r * .42, r * .5]], 3)], deg).map(([x, y]) => [x + u, y + v]);

const designs = [
  { id: 'zirka', title: 'Восьмипроменева зірка', facts: 'Мотив української вишивки', paint: '#c0322a', about: 'Зірка з восьми ромбів, як на рушниках і сорочках. Усі прорізи трафарета прямі, вирізати легко.',
    art: [...[0, 1, 2, 3].flatMap((i) => [spin([[3, 6], [3, 42], [26, 72], [26, 30]], i * 90), spin([[-3, 6], [-3, 42], [-26, 72], [-26, 30]], i * 90)]), ...[45, 135, 225, 315].map((a) => spin(kite(66, 92, 79, 12), a))] },
  { id: 'hilka', title: 'Гілка', facts: 'Плавні листочки', paint: '#2f7d54', about: 'Гілка з листям. Кожен листок окремий проріз, тому трафарет міцний, а відтінки зеленого можна змішувати просто на тканині.',
    art: [...[-58, -28, 2, 32].flatMap((v, i) => [leaf(5, v, -58 + i * 6, 27 - i * 2), leaf(-5, v + 12, 58 - i * 6, 27 - i * 2)]), leaf(0, 62, 0, 22), bar(3.4, 134, 0, -78)] },
  { id: 'kyt', title: 'Кит', facts: 'Одна велика пляма', paint: '#2b5fae', about: 'Кит замість пакета в морі. Велика суцільна пляма вчить наносити фарбу рівно, без патьоків.',
    art: [[...curve([[-74, 2], [-66, 30], [-34, 42], [6, 34], [38, 10], [56, 8]], 5), ...curve([[60, 24], [76, 38]], 3), ...curve([[72, 16], [84, 2]], 3), ...curve([[60, -4], [42, -22], [6, -34], [-40, -34], [-70, -20]], 5)], ...[[-26, 56, 0], [-40, 60, 28], [-12, 60, -28]].map(([u, v, a]) => leaf(u, v, a, 12))], eye: [-48, 8] },
];

const sizes = ({ W, H, R }) => ({ w: W + 2 * SEAM, l: 2 * (H + HEM), strap: R + 2 * HEM });

function scene(design, name, cfg) {
  const { W, H, R } = cfg, m = sizes(cfg), s = createScene(), T = 2, half = m.l / 2, artK = Math.min(1.25, W * .72 / 150), mid = H * .46;
  const flat = (id, shape, z = 0, extra = {}) => s.slab(id, shape, z, z + T, 2, { mat: 'canvas', ...extra });
  const seam = (path, z) => ({ path: path.map((p) => [...p, z]), stroke: THREAD, width: 2, dash: [8, 5] });
  const dash = (path, z) => ({ path: path.map((p) => [...p, z]), stroke: '#22304a', width: 1.4, dash: [9, 7] });
  /** Малюнок: put переводить точку від середини малюнка в сцену. */
  const print = (put) => [...design.art.map((shape) => ({ path: shape.map(([u, v]) => put([u * artK, v * artK])), fill: design.paint })), ...(design.eye ? [{ path: disc(...design.eye, 4, 12).map(([u, v]) => put([u * artK, v * artK])), fill: '#f4ead4' }] : [])];
  const handle = (id, y, z, up = R * .42) => { const a = W * .27, b = W * .73, m2 = (a + b) / 2; s.add(id, [a - 12, y - .5, z - 30], [b + 12, y + .5, z + up], 0, { framed: true, draw: cord([[a, y, z - 26], [a + 4, y, z + up * .5], [m2 - (b - a) * .28, y, z + up * .9], [m2, y, z + up], [m2 + (b - a) * .28, y, z + up * .9], [b - 4, y, z + up * .5], [b, y, z - 26]], 18, CLOTH) }); };
  const whole = ({ painted = true } = {}) => {
    handle('strap-back', -2, H);
    s.slab('bag', [[4, 0], [W - 4, 0], [W, H], [0, H]], 0, 16, 1, { mat: 'canvas', over: [...(painted ? print(([u, v]) => [W / 2 + u, 16, mid + v]) : []), { path: [[1, 16, H - HEM + 8], [W - 1, 16, H - HEM + 8]], stroke: THREAD, width: 1.6, dash: [7, 5] }] });
    handle('strap-front', 18, H);
  };
  const cloth = (over = []) => flat('cloth', rect(m.w, m.l), 0, { over });
  const front = ([u, v]) => [m.w / 2 - u, half + mid + v, T];
  const straps = (x, count = 2) => { for (let i = 0; i < count; i++) flat(`strip${i}`, rect(WIDE, m.strap).map(([u, v]) => [x + i * (WIDE + 14) + u, v]), 0, { over: [1, 2, 3].map((n) => dash([[x + i * (WIDE + 14) + n * WIDE / 4, 4], [x + i * (WIDE + 14) + n * WIDE / 4, m.strap - 4]], T)) }); };
  const draw = {
    parts() {
      cloth([dash([[0, half], [m.w, half]], T), dash([[0, HEM], [m.w, HEM]], T), dash([[0, m.l - HEM], [m.w, m.l - HEM]], T)]);
      straps(m.w + 40);
      s.dims.push({ from: [0, m.l, 0], to: [m.w, m.l, 0], out: [0, 1, 0], text: m.w }, { from: [0, m.l, 0], to: [0, 0, 0], out: [-1, 0, 0], text: m.l });
      s.label([m.w * .7, half, T], [2, 5], 'згин: дно'); s.pad = [2.4, 1.4, 2.8, 2.6];
      s.alt = 'Крій: довгий прямокутник торбинки зі згином посередині й дві смуги на ручки';
    },
    ready() { whole(); s.alt = `Готова торбинка з малюнком «${design.title}» і двома ручками`; },
    cut() {
      cloth([dash([[0, half], [m.w, half]], T)]);
      const p = [m.w, m.l * .7, T];
      s.add('scissors', p, [p[0] + 150, p[1] + 60, 24], 0, { framed: true, draw: scissors(p, [.3, 1, .1]) });
      steelRule(s, [m.w * .1, m.l * .72, T], m.w * .7);
      s.label([m.w * .5, half, T], [2.6, -4], 'нитка вздовж|довгої сторони'); s.pad = [2.2, 2, 1.4, 1.4]; s.alt = 'Прямокутник викроюють із бавовни ножицями для тканини';
    },
    print() {
      cloth([...print(front), dash([[0, half], [m.w, half]], T)]);
      const c = front([0, 0]), r = 118 * artK;
      s.slab('film', bar(2 * r, 2 * r, c[0], c[1] - r), T + .2, T + .8, 2, { mat: 'white', cuts: design.art.map((shape) => shape.map(([u, v]) => front([u * artK, v * artK]).slice(0, 2))) });
      hold(s, [c[0] + 30, c[1] + 10, T + 2], [.6, -.2, .9], [[0, 34, 34, design.paint], [38, 120, 11, '#b4452f']]);
      s.label([c[0] - r * .8, c[1] + r * .7, T + 1], [-2, 2.6], 'трафарет'); s.pad = [1.6, 1.6, 2.4, 1.6]; s.alt = 'Крізь трафарет губкою наносять фарбу для тканини';
    },
    handles() {
      const L = m.strap, y0 = 0;
      flat('open', rect(WIDE, L).map(([u, v]) => [u, y0 + v]), 0, { over: [1, 2, 3].map((n) => dash([[n * WIDE / 4, 6], [n * WIDE / 4, L - 6]], T)) });
      flat('folded', rect(WIDE / 2, L).map(([u, v]) => [WIDE + 60 + u, v]), 0, { over: [dash([[WIDE * 1.25 + 60, 6], [WIDE * 1.25 + 60, L - 6]], T)] });
      s.add('done', [WIDE * 1.5 + 120, 0, 0], [WIDE * 1.75 + 120, L, 7], 1, { mat: 'canvas' });
      s.lines.push({ path: [[WIDE * 1.5 + 124, 10, 7.2], [WIDE * 1.5 + 124, L * .7, 7.2]], kind: 'cut', width: 2.2, dash: '7 5' });
      s.label([WIDE * .5, 20, T], [-3, -2], '1. запрасуй|згини'); s.label([WIDE * 1.2 + 60, 20, T], [-1, -4], '2. краї|до середини'); s.label([WIDE * 1.7 + 120, 20, 7], [2, -2.6], '3. навпіл|і простроч'); s.pad = [3.6, 3, 1.4, 2]; s.alt = 'Смугу складають уздовж учетверо й прошивають ручку';
    },
    hem() {
      flat('cloth', rect(m.w, H * .7).map(([u, v]) => [u, v + 12]));
      flat('fold', rect(m.w, HEM - 10).map(([u, v]) => [u, v + 12]), T, { over: [seam([[4, HEM - 4], [m.w - 4, HEM - 4]], 2 * T)] });
      const a = m.w * .3, b = m.w * .7;
      s.add('strap', [a - 12, -R * .4, 2 * T + .1], [b + 12, HEM, 2 * T + 6], 0, { framed: true, draw: cord([[a, HEM - 6, 5], [a, -10, 5], [a + 12, -R * .3, 5], [(a + b) / 2, -R * .38, 5], [b - 12, -R * .3, 5], [b, -10, 5], [b, HEM - 6, 5]], 18, CLOTH) });
      s.label([a, HEM * .6, 6], [-3, 3], 'квадрат|із хрестиком'); s.label([m.w * .9, HEM - 8, 2 * T], [1, 4], 'підгин 3 см'); s.pad = [1.4, 1.6, 2.4, 2]; s.alt = 'Верхній край підгинають двічі, під нього підкладають кінці ручки й прошивають';
    },
    sides() {
      flat('back', rect(m.w, H)); flat('front', rect(m.w, H), T + .4, { over: [seam([[SEAM, 4], [SEAM, H - 2]], 2 * T + .4), seam([[m.w - SEAM, 4], [m.w - SEAM, H * .6]], 2 * T + .4)] });
      const p = [m.w - SEAM, H * .6, 2 * T + 1];
      s.add('needle', p, [p[0] + 60, p[1] + 20, 60], 0, { framed: true, draw: needle(p, [.5, .1, .7], [[p[0] + 50, p[1] + 40, 20], [p[0] + 14, p[1] + 24, 8], [p[0], p[1] - 6, 5]], THREAD) });
      s.label([SEAM, H * .5, 5], [-3, 1], 'шов|15 мм'); s.label([m.w * .5, H, 3], [-1, 3], 'згин'); s.pad = [1.6, 2, 2.4, 2.8]; s.alt = 'Торбинку складено лицем усередину, бічні шви прошивають за 15 мм від краю';
    },
    turn() { whole(); s.add('iron', [W + 60, 0, 0], [W + 130, 60, 8], 0, { mat: 'steel' }); s.add('iron-body', [W + 66, 6, 8], [W + 124, 54, 34], 0, { mat: 'red' }); s.add('iron-grip', [W + 70, 24, 50], [W + 120, 36, 60], 0, { mat: 'dark' }); s.add('iron-post', [W + 72, 25, 34], [W + 84, 35, 50], 0, { mat: 'dark' }); s.alt = 'Вивернуту торбинку прасують'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (design) => (cfg) => {
  const m = sizes(cfg);
  return [
    { id: 'cut', stage: 'Крій', title: 'Розкрій тканину', text: [`Випери й випрасуй бавовну: нова тканина після прання сідає. Накресли прямокутник ${m.w} × ${m.l} мм, довга сторона вздовж кромки.`, `Окремо дві смуги на ручки, ${WIDE} × ${m.strap} мм. Познач середину довгої сторони: там буде дно.`], warn: 'Ножиці передавай кільцями вперед, не ріж на колінах.', checks: ['Кути прямі', 'Смуги однакові'], teacher: { text: 'Крій перевірено' } },
    { id: 'print', stage: 'Малюнок', title: 'Нанеси малюнок', text: [`Виріж трафарет «${design.title}» із самоклейної плівки або файлу. Приклади до лицьового боку, серединою за ${H2(cfg)} мм від згину дна. Під тканину поклади картон.`, 'Набери на губку трохи фарби для тканини, зайве відтисни на папір. Промокай згори вниз, не розмазуй: тоді фарба не затече під край.'], warn: 'Фарба для тканини не відпирається. Надягни фартух.', checks: ['Краї малюнка чіткі', 'На тканині немає зайвих плям'], pause: 'Фарба сохне приблизно добу. Час дивись на банці.' },
    { id: 'handles', stage: 'Пошиття', title: 'Заготуй ручки', text: ['Згини смугу вздовж навпіл і запрасуй. Розгорни, загни обидва краї до середини, запрасуй ще раз і склади навпіл: сирі краї сховалися всередині.', 'Приший уздовж за 2 мм від краю швом «назад голкою» або на машині.'], warn: 'Праска гаряча. Став її лише на підставку, шнур не має звисати.', checks: ['Ручки однакової ширини', 'Сирих країв не видно'] },
    { id: 'hem', stage: 'Пошиття', title: 'Підігни верх і вший ручки', text: [`Верхній край загни на 1 см, потім ще на 3 см, запрасуй. Під підгин підклади кінці ручок, за ${Math.round(cfg.W * .27)} мм від готових бічних країв. Ручка не має перекрутитися.`, 'Проший підгин уздовж нижнього краю. Відігни ручку вгору й закріпи кожен кінець квадратом із хрестиком: саме тут торбинка рветься найперше.'], checks: ['Обидві ручки на однаковій відстані від країв', 'Кінці закріплено квадратом із хрестиком'], teacher: { text: 'Ручки перевірено' } },
    { id: 'sides', stage: 'Пошиття', title: 'Зший боки', text: ['Склади торбинку навпіл лицем усередину, верхні краї разом. Сколи шпильками.', `Проший боки за ${SEAM} мм від краю швом «назад голкою» або на машині. На початку й наприкінці зроби закріпку. Краї обметай, щоб не сипалися.`], warn: 'На машині стеж за пальцями біля лапки, довге волосся збери.', checks: ['Шов рівний, без пропусків', 'Верхні краї збіглися', 'Усі шпильки витягнуто'] },
    { id: 'turn', stage: 'Оздоблення', title: 'Виверни й випрасуй', text: ['Виверни торбинку, кутики виправ тупим кінцем олівця. Прасуй крізь тканину з вивороту малюнка 3–5 хвилин: так фарба закріпиться й не змиється.'], warn: 'Праску лишати на тканині не можна. Відходиш — вимкни.', checks: ['Кутики виправлено', 'Малюнок сухий, не липне'] },
    finish('Оздоблення', 'Поклади в торбинку 3 кг книжок і підніми за ручки: шви мають витримати.'),
  ];
};
const H2 = (cfg) => Math.round(cfg.H * .46);

function drawing(design, cfg, width) {
  const { W, H } = cfg, m = sizes(cfg), left = 46, k = Math.min((width - left - 60) / (m.w + WIDE + 50), .62), top = 28, y = (v) => top + v * k, right = left + m.w * k, x2 = right + 50 * k + 18;
  return plan(width, y(m.l) + 54, `Крій торбинки: прямокутник ${m.w} на ${m.l} мм і дві смуги ${WIDE} на ${m.strap} мм`, name(left, 14, 'Торбинка') + name(x2, 14, 'Ручка, 2 шт.') + box(left, y(0), m.w * k, m.l * k)
    + [HEM, m.l / 2, m.l - HEM].map((v) => line(left, y(v), right, y(v), 'hidden')).join('') + [SEAM, m.w - SEAM].map((u) => line(left + u * k, y(HEM), left + u * k, y(m.l - HEM), 'hidden')).join('')
    + `<circle cx="${left + m.w * k / 2}" cy="${y(m.l / 2 + H * .46)}" r="${70 * k}" fill="none" stroke="var(--mute)" stroke-dasharray="3 3"/>` + name(left + m.w * k / 2 - 26, y(m.l / 2) - 5, 'згин')
    + along(y(0), y(m.l), left - 24, left - 3, m.l) + across(left, right, y(m.l) + 22, y(m.l) + 3, m.w) + across(left + SEAM * k, right - SEAM * k, y(m.l) + 46, y(m.l) + 3, W)
    + box(x2, y(0), WIDE * k, m.strap * k) + [1, 2, 3].map((n) => line(x2 + n * WIDE * k / 4, y(0), x2 + n * WIDE * k / 4, y(m.strap), 'hidden')).join('') + across(x2, x2 + WIDE * k, y(m.strap) + 22, y(m.strap) + 3, WIDE) + along(y(0), y(m.strap), x2 - 10, x2 - 3, m.strap));
}

function pattern(design, cfg) {
  const k = Math.min(1.05, cfg.W * .72 / 150), all = design.art.map((shape) => shape.map((p) => p.map((v) => v * k))), [u0, u1, v0, v1] = bounds(all.flat()), at = ([u, v]) => [u - u0 + 6, v1 - v + 6];
  return [sheet(Math.ceil(u1 - u0 + 12), Math.ceil(v1 - v0 + 12), all.map((shape) => trace(shape.map(at))).join('')), ruler()];
}

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps: steps(d), scene: (name, cfg) => scene(d, name, cfg),
  parts: (cfg) => { const m = sizes(cfg); return [{ name: 'Торбинка', count: 1, size: `${m.w} × ${m.l}` }, { name: 'Ручка', count: 2, size: `${WIDE} × ${m.strap}` }]; },
  kit: (cfg) => { const m = sizes(cfg); return [['Інструменти', ['ножиці для тканини, лінійка, крейда', 'голка, шпильки або швейна машина', 'праска й дошка', 'губка для фарби, картон', 'макетний ніж для трафарета']], ['Матеріали', [`бавовна або льон 200–280 г/м²: ${m.w + 2 * WIDE + 20} × ${m.l} мм`, 'міцні нитки в колір', 'фарба для тканини', 'самоклейна плівка або файл для трафарета', 'надрукований шаблон малюнка']]]; },
  drawing: (cfg, width) => drawing(d, cfg, width), pattern: (cfg) => pattern(d, cfg),
  advice: (cfg, sets) => { const m = sizes(cfg), per = Math.max(1, Math.floor(1500 / (m.w + 2 * WIDE + 20))); return { summary: `Тканини 150 см завширшки треба ${dot(Math.ceil(Math.ceil(sets / per) * m.l / 100) / 10)} м: поперек стають ${per} комплекти. Фарби приблизно ${sets * 8} мл.`.replace('стають 1 комплекти', 'стає 1 комплект'), prepare: ['Надрукуйте картку: малюнок для трафарета на останній сторінці.', 'Годяться старі простирадла, штори й сорочки: у цьому й сенс торбинки.', 'Тканину виперіть заздалегідь, інакше готова торбинка сяде й перекоситься.', 'Малюнок і пошиття плануйте на різні уроки: фарба має висохнути.', 'Якщо машин мало, хай половина класу друкує, а половина шиє ручки, потім помінятися.'] }; },
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'torbynka', tech: ['shyttia'], title: 'Еко-торбинка', grade: '6–8 клас', material: 'бавовна, три малюнки',
  theory: { cut: 'rozmichannia', handles: 'shvy', hem: 'shvy', sides: 'shvy' },
  about: 'Міцна торбинка для покупок, яка замінить сотні пакетів. Дно без шва, ручки закріплено хрестиком, малюнок через трафарет.',
  defaults: { design: '', W: 350, H: 380, R: 600 },
  summary: ({ design, W, H }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'малюнок учні вибирають самі'}, ${W} × ${H} мм`,
  sizesNote: 'Ручка 600 мм зручна на плече, 350 мм — щоб носити в руці.', sizes: [['W', 'Ширина'], ['H', 'Висота'], ['R', 'Довжина ручки']], choices: [],
  looks: [['parts', 'Крій'], ['sides', 'Шви'], ['ready', 'Готова']], intro: ['parts', 'sides', 'ready'],
  cover: (cfg) => { const g = cfg.W * .95, s = together([[ready[0].scene('ready', cfg), 0, 0], [ready[2].scene('ready', cfg), g, -g * .45]]); s.alt = 'Дві торбинки з малюнками: зірка й кит'; return s; },
  validate: ({ W, H, R }) => (!(W >= 220 && W <= 450) ? 'Ширина має бути від 220 до 450 мм.' : !(H >= 250 && H <= 450) ? 'Висота має бути від 250 до 450 мм.' : !(R >= 300 && R <= 750) ? 'Ручка має бути від 300 до 750 мм.' : ''),
  criteria: [
    ['Крій', 'кути прямі, ручки однакові', 'похибка до 5 мм', 'торбинка перекошена'],
    ['Шви', 'рівні, із закріпками', 'є пропуски стібків', 'шов розходиться'],
    ['Ручки', 'на одній висоті, витримують вагу', 'трохи нерівно', 'відриваються'],
    ['Малюнок', 'краї чіткі, фарба рівна', 'є затікання', 'малюнок розмазано'],
  ],
});
