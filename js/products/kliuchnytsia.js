// Виріб «Ключниця»: дощечка за шаблоном, гачки, випалений малюнок. Три обриси.
//
// Обрис і лінії в міліметрах для ширини 180, u від середини, v від низу. hooks — де вкручують гачки.
//   W — ширина, P — товщина фанери або дощечки

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { STEEL, cord, brush } from '../draw.js';
import { bar, finish, loop } from './dribnytsi.js';
import { screw } from './tools.js';
import { curve, disc } from './shapes.js';
import { DRILL, metres } from './servetnytsia/shared.js';
import { DONE, FRET, HOT, board, cleanStep, gridPlan, lying, markStep, piece, ruler, shift, sized, template, trace, upright } from './shablon.js';

const BORE = 1, BASE = 180;      // отвір під гачок 2 мм
const window4 = (u, v, w = 10, h = 12) => [loop(bar(w, h, u, v)), [[u, v], [u, v + h]], [[u - w / 2, v + h / 2], [u + w / 2, v + h / 2]]];

const designs = [
  { id: 'vulytsia', title: 'Вуличка', facts: 'П’ять дахів, п’ять гачків', about: 'П’ять будиночків у ряд, по гачку під кожним: у кожного в родині свій. Дахи з прямих ліній, пиляти легко.',
    outline: [[-90, 0], [90, 0], [90, 62], [72, 82], [54, 62], [54, 74], [36, 74], [36, 96], [18, 96], [18, 70], [0, 92], [-18, 70], [-18, 80], [-54, 80], [-54, 58], [-72, 78], [-90, 58]], hooks: [-72, -36, 0, 36, 72].map((u) => [u, 14]),
    lines: [...[-54, -18, 18, 54].map((u) => [[u, 0], [u, 58]]), ...window4(-72, 42), ...window4(-46, 54), ...window4(-28, 54), ...window4(-46, 32), ...window4(-28, 32), ...window4(0, 50), ...window4(27, 66), ...window4(44, 46), ...window4(27, 40), ...window4(72, 44)] },
  { id: 'kit', title: 'Довгий кіт', facts: 'Чотири гачки, хвіст трубою', about: 'Кіт розтягнувся на всю дошку, і ключі висять під ним, як клубочки. Лінії плавні, лише вушка гострі.',
    outline: [[-78, 0], [66, 0], ...curve([[72, 2], [76, 14], [74, 32]], 3), ...curve([[80, 40], [90, 56], [86, 76], [74, 84]], 4), ...curve([[66, 82], [72, 72], [74, 58], [64, 48]], 4), ...curve([[30, 46], [-20, 46], [-36, 50]], 4), [-38, 80], [-54, 70], [-70, 70], [-86, 80], ...curve([[-90, 60], [-90, 40], [-84, 22]], 4)], hooks: [-48, -14, 20, 54].map((u) => [u, 13]),
    lines: [loop(disc(-74, 52, 4, 14)), loop(disc(-52, 52, 4, 14)), [[-66, 44], [-60, 44], [-63, 40], [-66, 44]], curve([[-72, 38], [-67, 35], [-63, 40], [-59, 35], [-54, 38]], 3), ...[[-1, 1], [-1, -1], [1, 1], [1, -1]].map(([w, h]) => [[-63 + w * 9, 42 + h * 2], [-63 + w * 22, 42 + h * 5]]), ...[-8, 10, 28].map((u) => curve([[u, 45], [u + 5, 37], [u + 3, 28]], 3))] },
  { id: 'khmara', title: 'Хмара', facts: 'Чотири гачки-краплі', about: 'Хмара, з якої замість дощу звисають ключі. Самі дуги, жодного гострого кута зовні.',
    outline: [...curve([[-70, 4], [0, 0], [70, 4], [88, 20], [86, 42], [66, 54]], 5), ...curve([[62, 74], [40, 88], [18, 80]], 5), ...curve([[4, 98], [-28, 98], [-44, 74]], 5), ...curve([[-66, 74], [-88, 58], [-90, 28], [-70, 4]], 5).slice(0, -1)], hooks: [-51, -17, 17, 51].map((u) => [u, 15]),
    lines: [curve([[-52, 40], [-40, 50], [-28, 40]], 4), curve([[28, 40], [40, 50], [52, 40]], 4), curve([[-14, 34], [0, 26], [14, 34]], 4), ...[-51, -17, 17, 51].map((u) => shift(loop(curve([[0, 9], [3.4, 2], [0, -2], [-3.4, 2], [0, 9]], 3).slice(0, -1)), u, 21))] },
];
/** Обрис під ширину W разом із гачками. */
function shaped(d, W) {
  const art = sized({ ...d, cuts: [], hole: d.hooks[0] }, W), k = W / BASE, u0 = Math.min(...d.outline.map((p) => p[0])), v0 = Math.min(...d.outline.map((p) => p[1]));
  return { ...art, hooks: d.hooks.map(([u, v]) => [(u - u0) * k, (v - v0) * k]) };
}

function scene(design, name, cfg) {
  const { W, P } = cfg, art = shaped(design, W), s = createScene(), steps = board(s, art, P, BORE), at = lying(0, art.h), up = upright(0, 0), n = art.hooks.length;
  const hook = (i, y) => { const [x, z] = up(art.hooks[i]); s.add(`hook${i}`, [x - 3, y + .1, z - 6], [x + 3, y + 20, z + 12], 0, { framed: true, draw: cord([[x, y, z], [x, y + 12, z - 1], [x, y + 17, z + 2], [x, y + 17, z + 10]], 2.6, { line: STEEL[3], fill: STEEL[0] }) }); };
  const face = (extra) => piece(s, 'piece', art, up, 0, P, { axis: 1, look: DONE, burnt: 99, extra });
  const key = (i) => { const [x, z] = up(art.hooks[i]), y = P + 13; s.slab('bow', disc(x, z - 12, 10, 22), y, y + 2, 1, { mat: 'steel', cuts: [disc(x, z - 8, 3.4, 12)] }); s.slab('blade', [[x - 2.6, z - 21], [x + 2.6, z - 21], [x + 2.6, z - 34], [x + 7, z - 34], [x + 7, z - 38], [x + 2.6, z - 38], [x + 2.6, z - 43], [x + 7, z - 43], [x + 7, z - 48], [x - 2.6, z - 48]], y, y + 2, 1, { mat: 'steel' }); };
  const draw = {
    ...steps,
    drill() { steps.drill(); const item = s.items.find((i) => i.id === 'piece'); item.holes.push(...art.hooks.slice(1).map(([u, v]) => ({ face: 2, at: [9 + u, 9 + art.h - v], r: BORE, depth: P }))); },
    parts() { piece(s, 'piece', art, at, 0, P); art.hooks.forEach((_, i) => { s.add(`hook${i}`, [20 + i * 26, art.h + 20, 0], [44 + i * 26, art.h + 34, 4], 0, { framed: true, draw: cord([[20 + i * 26, art.h + 24, 2], [36 + i * 26, art.h + 24, 2], [40 + i * 26, art.h + 27, 2], [40 + i * 26, art.h + 34, 2]], 2.6, { line: STEEL[3], fill: STEEL[0] }) }); }); s.dims.push({ from: [0, 0, 0], to: [art.w, 0, 0], out: [0, -1, 0], text: art.w }); s.label([20, art.h + 26, 3], [-2, 1.4], `гачки,|${n} шт.`); s.pad = [3.2, 1.4, 1.6, 3]; s.alt = 'Дощечка за шаблоном і гачки'; },
    ready() { face(); art.hooks.forEach((_, i) => hook(i, P)); key(1); if (n > 4) key(n - 1); s.ground = null; s.alt = `Готова ключниця «${design.title}», на гачках висять ключі`; },
    varnish() { const p = [...at([art.w * .7, art.h * .4]), P]; piece(s, 'piece', art, at, 0, P, { look: DONE, burnt: 99 }); s.add('brush', p, [p[0] + 90, p[1] + 8, P + 100], 0, { framed: true, draw: brush(p, [.8, -.1, .8], '#f7e2b0') }); s.pad = [1.4, 2, 1.4, 1.4]; s.alt = 'Дощечку покривають лаком'; },
    hooks() { face(); art.hooks.slice(0, -1).forEach((_, i) => hook(i, P)); hook(n - 1, P + 26); const [x, z] = up(art.hooks[n - 1]); s.arrows.push({ path: [[x + 10, P + 40, z], [x + 10, P + 10, z]] }); s.label([x, P + 40, z + 6], [2, 2.4], 'крути|за годинниковою'); s.ground = null; s.pad = [1.4, 4, 2.6, 1.4]; s.alt = 'Гачки вкручують у просвердлені отвори'; },
    hang() { piece(s, 'piece', { ...art, lines: [] }, at, 0, P, { look: DONE }); [.2, .8].forEach((t, i) => { const [x, y] = at([art.w * t, art.h * .52]); s.slab(`plate${i}`, [[x - 8, y - 16], [x + 8, y - 16], [x + 8, y + 12], [x - 8, y + 12]], P, P + 1.4, 2, { mat: 'steel', cuts: [disc(x, y - 9, 4, 14)] }); screw(s, `screw${i}`, [x, y + 4], P + (i ? 22 : 1.6), i ? 12 : 3); }); s.label([...at([art.w * .2, art.h * .6]), P + 2], [-2, -3.4], 'вушко'); s.label([...at([art.w * .8, art.h * .45]), P + 30], [2, -2], `шуруп|3 × ${P - 1} мм`); s.pad = [2.6, 3, 1.4, 1.6]; s.alt = 'Зі зворотного боку пригвинчують два вушка для підвішування'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (design) => (cfg) => {
  const n = design.hooks.length;
  return [
    { ...markStep(cfg.P), teacher: { text: 'Розмітку перевірено' } },
    { id: 'drill', stage: 'Деталь', title: 'Просвердли отвори під гачки', text: [`Підклади обрізок, притисни струбциною. Просвердли ${n} отворів ${2 * BORE} мм на глибину ${cfg.P - 2} мм: щоб не пройти наскрізь, наклей на свердло смужку скотча.`.replace('4 отворів', '4 отвори'), 'Тримай дриль прямо: від цього залежить, чи стоятимуть гачки рівно.'], warn: DRILL, teacher: { text: 'Деталь затиснуто, свердло закріплено', first: true }, checks: ['Отвори на одній лінії', 'Жоден не пройшов наскрізь'] },
    { id: 'outer', stage: 'Деталь', title: 'Випиляй контур', text: ['Веди пилку поруч із лінією, вона має лишитися на деталі. Довгий низ зручніше відпиляти ножівкою.', 'У внутрішньому куті порухай пилкою на місці й поволі поверни фанеру.'], warn: FRET, checks: ['Лінію видно по всьому обрису', 'Низ рівний'] },
    cleanStep(false),
    { id: 'burn', stage: 'Оздоблення', title: 'Випали малюнок', text: ['Переведи копіркою лінії шаблона. Над кожним гачком можна випалити ім’я або значок того, чиї це ключі.', 'Веди перо рівно й не зупиняйся: де зупинишся, буде темна пляма.'], warn: HOT, checks: ['Лінії рівні', 'Олівець стерто'] },
    { id: 'varnish', stage: 'Оздоблення', title: 'Покрий лаком', text: ['Змети пил. Нанеси тонкий шар акрилового лаку, дай висохнути, зачисть зерном 240 і покрий удруге. Торці не пропускай.'], warn: 'Відчини вікно. Пензель одразу вимий водою.', checks: ['Патьоків немає', 'Отвори не залито'], pause: 'Гачки вкручуй, коли лак висохне.' },
    { id: 'hooks', stage: 'Складання', title: 'Вкрути гачки', text: ['Вкручуй пальцями, а останні оберти пасатижами через клаптик тканини. Зупинися, коли гачок дивиться вгору.', 'Туго йде? Викрути й потри різьбу милом.'], checks: ['Усі гачки дивляться вгору', 'Гачки не хитаються'] },
    { id: 'hang', stage: 'Складання', title: 'Пригвинти вушка', text: [`Зі споду, на однаковій висоті, пригвинти два вушка шурупами 3 × ${cfg.P - 1} мм. Спершу наколи місця шилом.`, `Довжина шурупа має бути менша за ${cfg.P} мм разом із вушком, інакше вістря вийде спереду.`], checks: ['Вушка на одній висоті', 'Вістря спереду не видно'] },
    finish('Складання', 'Повісь ключницю й почепи всі ключі: вона має висіти рівно.'),
  ];
};
const blank = (d, { W }) => { const { w, h } = shaped(d, W); return [w, h].map((v) => Math.ceil((v + 18) / 5) * 5); };

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps: steps(d), scene: (name, cfg) => scene(d, name, cfg),
  parts: ({ W, P }) => { const { w, h } = shaped(d, W); return [{ name: 'Дощечка за шаблоном', count: 1, size: `${w} × ${h} × ${P}` }, { name: 'Гачок', count: d.hooks.length, size: '25–30' }]; },
  kit: (cfg) => [['Інструменти', ['олівець, лінійка, копірка, скотч', 'лобзик, випилювальний столик, ножівка', `дриль, свердло ${2 * BORE} мм, струбцина`, 'надфілі, брусок для шліфування', 'випалювач, пензель', 'пасатижі, викрутка, шило', 'захисні окуляри']], ['Матеріали', ['надрукований шаблон', `фанера ${cfg.P} мм: ${blank(d, cfg).join(' × ')}`, `Г-подібні гачки з різьбою, 25–30 мм, ${d.hooks.length} шт.`, `2 вушка для картин, шурупи 3 × ${cfg.P - 1} мм`, 'акриловий лак на водній основі', 'пилки для лобзика, 3–4 штуки', 'шліфувальний папір: зерно 120, 180, 240']]],
  drawing: (cfg, width) => gridPlan(shaped(d, cfg.W), width, d.title, BORE),
  pattern: (cfg) => { const art = shaped(d, cfg.W), base = template(art, BORE), marks = art.hooks.slice(1).map(([u, v]) => trace(disc(u + 1, art.h - v + 1, BORE, 10), { width: .3 })).join(''); return [base.replace('</svg>', `${marks}</svg>`), ruler()]; },
  advice: (cfg, sets) => { const [w, h] = blank(d, cfg); return { summary: `Смуги фанери ${cfg.P} мм завширшки ${h} мм піде ${metres(w * sets)} м. Гачків ${d.hooks.length * sets}, вушок ${2 * sets}, пилок ${sets * 4}.`, prepare: ['Надрукуйте картку: шаблон на останній сторінці. Масштаб друку 100 %.', 'Замість фанери годиться соснова дощечка такої самої товщини, але тонкі місця мають іти вздовж волокон.', 'Гачки беріть із різьбою не довшою за товщину дощечки.', 'Просвердлити отвори до випилювання легше: велику заготовку зручно затиснути.'] }; },
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'kliuchnytsia', tech: ['lobzyk', 'vypaliuvannia'], title: 'Ключниця', grade: '6–8 клас', material: 'фанера, гачки, три обриси',
  theory: { drill: 'sverdlinnia', outer: 'lobzyk', clean: 'shlifuvannia', burn: 'ozdoblennia', varnish: 'ozdoblennia' },
  about: 'Дощечка біля дверей, на якій у кожного ключа є своє місце. Свердління на задану глибину, лобзик і випалювання.',
  defaults: { design: '', W: 180, P: 10 },
  summary: ({ design, W, P }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'обрис учні вибирають самі'}, ${W} мм, фанера ${P} мм`,
  sizesNote: 'До 180 мм шаблон вміщується на один аркуш А4.', sizes: [['W', 'Ширина'], ['P', 'Товщина']], choices: [],
  looks: [['parts', 'Деталі'], ['ready', 'Готова']], intro: ['parts', 'ready'],
  cover: (cfg) => { const g = cfg.W, s = together([[ready[1].scene('ready', cfg), 0, 0], [ready[0].scene('ready', cfg), g * .56, -g * .56]]); s.ground = null; s.alt = 'Дві ключниці: довгий кіт і вуличка'; return s; },
  validate: ({ W, P }) => (!(W >= 150 && W <= 180) ? 'Ширина має бути від 150 до 180 мм: більший шаблон не вміститься на аркуш А4.' : !(P >= 8 && P <= 15) ? 'Товщина має бути від 8 до 15 мм: у тоншій гачок не триматиметься.' : ''),
  criteria: [
    ['Випилювання', 'край збігається з лінією', 'пилка трохи з’їхала', 'обрис кривий або щось зламано'],
    ['Гачки', 'на одній лінії, стоять рівно', 'один трохи нахилений', 'хитаються або пройшли наскрізь'],
    ['Малюнок', 'лінії рівні, однакові', 'є темні плями', 'малюнок важко впізнати'],
    ['Покриття', 'гладеньке з усіх боків', 'є патьок', 'частину не покрито'],
  ],
});
