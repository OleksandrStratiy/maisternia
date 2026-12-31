// Виріб «Повітряний змій»: ромб із двох рейок і плівки, вуздечка, хвіст із бантиками.
//
// Точки [u, v]: u від осі, v від нижнього кута. Поперечка стоїть на 3/4 висоти.
//   H — висота (довга рейка), W — розмах (поперечка)

import { createScene } from '../iso.js';
import { cord, scissors, WIRE } from '../draw.js';
import { finish, hold, lengthOf, loop, TIP } from './dribnytsi.js';
import { across, along, contour, line, name, plan } from './plan.js';
import { curve, dot, rect } from './shapes.js';

const B = 6, HEM = 20, STRING = { line: '#7a4c1c', fill: '#fff3d6' };       // рейка, підгин
const sizes = ({ H, W }) => {
  const mid = Math.round(H * .75), shape = [[0, 0], [W / 2, mid], [0, H], [-W / 2, mid]], tie = [mid + (H - mid) * .2, H * .25].map(Math.round), out = H * .45;
  return { mid, shape, tie, tail: H * 6, bows: Math.round(H * 6 / 250), bridle: Math.ceil((Math.hypot(out, tie[0] - mid * .92) + Math.hypot(out, mid * .92 - tie[1])) / 10) * 10 + 80, rim: Math.round(lengthOf(loop(shape))), pull: [out, mid * .92] };
};
/** Обрис із підгином. */
const wide = ({ H, W }, mid) => [[0, -HEM * 1.6], [W / 2 + HEM * 1.4, mid], [0, H + HEM * 1.5], [-W / 2 - HEM * 1.4, mid]];

function scene(name, cfg) {
  const { H, W } = cfg, m = sizes(cfg), s = createScene(), at = ([u, v]) => [W / 2 + u, H - v], z = 1;
  const halves = [['red', [[0, 0], [0, m.mid], [-W / 2, m.mid]]], ['yellow', [[0, 0], [W / 2, m.mid], [0, m.mid]]], ['yellow', [[0, m.mid], [0, H], [-W / 2, m.mid]]], ['red', [[0, m.mid], [W / 2, m.mid], [0, H]]]];
  const lying = (hem = false) => { if (hem) s.slab('hem', wide(cfg, m.mid).map(at), 0, .5, 2, { mat: 'cream' }); halves.forEach(([mat, shape], i) => s.slab(`sail${i}`, shape.map(at), .5, z, 2, { mat })); };
  const cross = (h = z, tied = true) => {
    s.add('spine', [W / 2 - B / 2, 0, h], [W / 2 + B / 2, H, h + B], 1, { mat: 'slat' }); s.add('spar', [0, H - m.mid - B / 2, h + B], [W, H - m.mid + B / 2, h + 2 * B], 0, { mat: 'slat' });
    if (tied) { const [x, y] = at([0, m.mid]), t = h + 2 * B + 1; s.add('knot', [x - 14, y - 14, t], [x + 14, y + 14, t + 3], 0, { draw: (tools) => [[[x - 9, y - 9, t], [x + 9, y + 9, t]], [[x - 9, y + 9, t], [x + 9, y - 9, t]]].map((p) => cord(p, 4, STRING)(tools)).join('') }); }
  };
  const bow = (id, [x, y, h], mat) => s.add(id, [x - 44, y - 2, h - 24], [x + 44, y + 2, h + 24], 0, { framed: true, draw: ({ at: to, polygon, print }) => [-1, 1].map((k) => `<path d="${polygon([[x, y, h], [x + k * 44, y, h + 24], [x + k * 44, y, h - 24]].map((p) => to(p)))}" fill="${print ? '#ddd' : mat}" stroke="${print ? '#000' : '#0e182d'}" stroke-width="1" stroke-linejoin="round"/>`).join('') });
  const draw = {
    parts() { cross(0, false); s.items.at(-1).a = [0, H + 40, 0]; s.items.at(-1).b = [W, H + 40 + B, B]; s.slab('film', rect(W * .8, H * .7).map(([u, v]) => [W * 1.05 + u, v]), 0, 1, 2, { mat: 'red' }); s.label([W / 2, H * .3, B], [-3, -3], `рейка|${H} мм`); s.label([W * .2, H + 46, B], [-2, 3], `рейка|${W} мм`); s.label([W * 1.5, H * .2, 1], 'top', 'плівка'); s.pad = [2.4, 1.4, 2.6, 3]; s.alt = 'Дві рейки різної довжини й шматок плівки'; },
    ready() {
      s.ground = null; const L = H * 1.1, up = ([u, v]) => [W / 2 + u, v + L]; halves.forEach(([mat, shape], i) => s.slab(`sail${i}`, shape.map(up), 0, 1, 1, { mat }));
      const tail = curve([[W / 2, 1, L], [W / 2 - 60, 1, L * .8], [W / 2 + 60, 1, L * .5], [W / 2 - 50, 1, L * .22], [W / 2 + 40, 1, 0]], 6);
      s.add('tail', [0, 0, 0], [W, 2, L], 0, { framed: true, draw: cord(tail, 3, WIRE) }); [[6, '#fcc842'], [12, '#de4238'], [18, '#fcc842'], [24, '#de4238']].forEach(([i, mat], n) => bow(`bow${n}`, tail[i], mat));
      const pull = [W / 2, m.pull[0], L + m.pull[1]]; s.add('line', [W / 2 - 2, 2, L], [W / 2 + 2, m.pull[0] * 2.4, L + H], 0, { draw: (tools) => [m.tie.map((v) => [W / 2, 2, L + v])].flat().map((p) => cord([p, pull], 2, WIRE)(tools)).join('') + cord([pull, [W / 2 + 10, m.pull[0] * 1.8, L * .9], [W / 2 + 20, m.pull[0] * 2.4, L * .45]], 2, WIRE)(tools) });
      s.pad = [1.2, 1.6, 1.2, 3]; s.alt = 'Змій у небі: червоно-жовтий ромб, вуздечка й хвіст із бантиками';
    },
    frame() { cross(0); s.label([W / 2, H - m.mid, 2 * B], [3, -4], `${m.mid} мм|від низу`); s.pad = [2.6, 2.6, 1.4, 1.4]; s.alt = 'Поперечку прив’язано до довгої рейки навхрест'; },
    string() { cross(0); s.add('rim', [0, 0, B + 1], [W, H, B + 3], 0, { draw: cord(loop(m.shape).map((p) => [...at(p), B + 1]).flatMap((p, i, all) => (i ? [p] : [p])), 2.4, STRING) }); s.items.at(-1).draw = ({ at: to, stroke, print }) => stroke(loop(m.shape).map((p) => to([...at(p), B + 1])), print ? '#000' : '#fff3d6', 2.6); s.label([...at([W / 4, m.mid / 2]), B], [2.4, 2], 'нитка|по колу'); s.pad = [1.4, 2.4, 1.6, 1.4]; s.alt = 'Кінці рейок з’єднано натягнутою ниткою, вийшов ромб'; },
    sail() { lying(true); s.add('cutter', at([W / 2 + 20, m.mid]).concat(1), [W + 90, H - m.mid + 20, 70], 0, { framed: true, draw: scissors([...at([W * .3, m.mid * .5]), 2], [.8, .5, .3]) }); s.label([...at([-W * .238, m.mid * .45]), 1], [-2, 2.6], `припуск|${HEM} мм`); s.pad = [1.4, 1.4, 2.6, 3]; s.alt = 'З плівки вирізають ромб, більший за рамку на припуск'; },
    glue() { lying(true); cross(z); const p = at([W * .2, m.mid + (H - m.mid) * .46]); s.arrows.push({ path: [[p[0] + 70, p[1] - 60, 30], [p[0], p[1], 6]] }); s.label([p[0] + 70, p[1] - 60, 30], [1, -2], 'загни|на нитку'); s.pad = [2, 3, 1.4, 1.4]; s.alt = 'Рамку покладено на плівку, краї загинають на нитку й клеять'; },
    bridle() { lying(); const top = at([0, m.tie[0]]), low = at([0, m.tie[1]]), p = [...at([0, m.pull[1]]), m.pull[0]]; s.add('bridle', [W / 2 - 2, p[1] - 4, z], [W / 2 + 2, low[1], p[2]], 0, { framed: true, draw: (tools) => cord([[...top, z], p], 3, STRING)(tools) + cord([[...low, z], p], 3, STRING)(tools) }); hold(s, [...low, z], [.9, .3, .6], TIP); s.label(p, [2, -1], 'петелька для|линви'); s.label([...low, z], [1.4, 5], 'два отвори|біля рейки'); s.pad = [2, 4, 3.4, 1.4]; s.alt = 'До рейки крізь плівку прив’язано вуздечку, на ній петелька'; },
    tail() { lying(); const way = curve([[...at([0, 0]), 1], [W * .7, H * 1.25, 1], [W * 1.3, H * 1.15, 1], [W * 1.5, H * .7, 1], [W * 1.9, H * .6, 1]], 6); s.add('tail', [W / 2, H * .5, 0], [W * 1.9, H * 1.3, 2], 0, { framed: true, draw: cord(way, 3, STRING) }); [5, 10, 15, 20].forEach((i, n) => bow(`bow${n}`, [way[i][0], way[i][1], 8], n % 2 ? '#de4238' : '#fcc842')); s.alt = 'До нижнього кута прив’язано хвіст із бантиками'; },
  };
  draw.fly = draw.ready;
  (draw[name] || draw.ready)();
  return s;
}

const steps = (cfg) => {
  const { H, W } = cfg, m = sizes(cfg);
  return [
    { id: 'frame', stage: 'Рамка', title: 'Зв’яжи рейки', text: [`Відпиляй рейки ${H} мм і ${W} мм. Познач на довгій ${m.mid} мм від низу, на короткій середину.`, 'Склади їх навхрест по позначках, крапни клеєм і обмотай ниткою хрест-навхрест разів десять.', 'На всіх чотирьох торцях пропиляй неглибокий паз під нитку.'], checks: ['Кут між рейками прямий', 'Поперечка врівноважена: на пальці не переважує'] },
    { id: 'string', stage: 'Рамка', title: 'Натягни нитку по колу', text: [`Проведи міцну нитку через усі пази, це ${m.rim} мм і ще трохи на вузол. Зав’яжи внизу.`, 'Нитка має бути натягнута, але рейки не гнуться.'], checks: ['Обидві половини однакові', 'Нитка не вискакує з пазів'], teacher: { text: 'Рамку перевірено' } },
    { id: 'sail', stage: 'Вітрило', title: 'Викрій вітрило', text: [`Поклади рамку на плівку й обведи з припуском ${HEM} мм з усіх боків. Виріж.`, 'Можна склеїти ромб із кількох кольорів скотчем ще до вирізання.'], checks: ['Припуск однаковий', 'Складок немає'] },
    { id: 'glue', stage: 'Вітрило', title: 'Закріпи на рамці', text: ['На кутах зроби вирізи, щоб рейки визирали. Загни припуск на нитку й приклей скотчем: спершу посередині кожного боку, потім до кутів.', 'Легенько потягни за краї: вітрило має бути рівне, як барабан.'], checks: ['Вітрило натягнуте', 'Кути заклеєно подвійно'] },
    { id: 'bridle', stage: 'Керування', title: 'Прив’яжи вуздечку', text: [`Відріж ${m.bridle} мм нитки. Прив’яжи її до довгої рейки у двох місцях: ${m.tie[1]} і ${m.tie[0]} мм від низу. Місця проколів спершу заклей скотчем.`, 'Підніми змія за нитку й знайди точку, де ніс трохи вищий за хвіст. Зав’яжи там петельку: до неї піде линва.'], checks: ['Змій висить рівно, не хилиться вбік', 'Ніс трохи піднятий'] },
    { id: 'tail', stage: 'Керування', title: 'Зроби хвіст', text: [`Прив’яжи до нижнього кута нитку ${dot(m.tail / 1000)} м і через кожні 250 мм бантик із плівки, усього ${m.bows}.`, 'Крутиться в повітрі? Подовж хвіст. Погано піднімається? Вкороти.'], checks: ['Бантики не сповзають'] },
    { id: 'fly', stage: 'Політ', title: 'Запусти', text: ['Стань спиною до вітру. Помічник відходить на 15 кроків і тримає змія носом угору. На сигнал він відпускає, а ти натягуєш линву.', 'Добрий вітер той, що ворушить дрібні гілки.'], warn: 'Запускай лише на відкритому полі. Ніколи біля дротів, дороги чи в грозу. Під час повітряної тривоги змія не запускають. Линву не намотуй на руку.', checks: ['Поруч немає дротів і дерев'], teacher: { text: 'Місце й погоду дозволено' } },
    finish('Політ', 'Порівняй із друзями, чий змій тримався в небі довше, і подумай чому.'),
  ];
};

function drawing(cfg, width) {
  const { H, W } = cfg, m = sizes(cfg), left = 56, k = Math.min((width - left - 50) / W, 380 / H), top = 26, cx = left + W * k / 2, at = ([u, v]) => [cx + u * k, top + (H - v) * k], floor = top + H * k, right = cx + W * k / 2;
  return plan(width, floor + 40, `Рамка змія: рейки ${H} і ${W} мм, поперечка на ${m.mid} мм від низу`, name(left, 14, 'Рамка') + contour(m.shape.map(at)) + line(cx, top, cx, floor) + line(cx - W * k / 2, at([0, m.mid])[1], right, at([0, m.mid])[1])
    + m.tie.map((v) => `<circle cx="${cx}" cy="${at([0, v])[1]}" r="5" fill="none" stroke="var(--cut)" stroke-width="2"/>`).join('') + along(at([0, m.mid])[1], floor, right + 22, right - 4, m.mid) + along(top, floor, left - 24, cx - 4, H) + across(cx - W * k / 2, right, floor + 26, at([0, m.mid])[1] + 4, W) + along(at([0, m.tie[1]])[1], floor, cx + 40, cx + 6, m.tie[1]));
}

export default {
  id: 'zmii', tech: ['papir', 'stolyarna'], title: 'Повітряний змій', grade: '5–8 клас', material: 'рейка 6 × 6 мм, плівка, нитка',
  theory: { frame: 'vuzly', string: 'vuzly', sail: 'rozmichannia', bridle: 'vuzly' },
  about: 'Класичний ромб із хвостом, який справді літає. Наприкінці весь клас виходить надвір і перевіряє, чий піднявся вище.',
  defaults: { H: 700, W: 600 }, summary: ({ H, W }) => `рейки ${H} і ${W} мм`,
  sizesNote: 'Місце поперечки, вуздечка й хвіст рахуються від висоти.', sizes: [['H', 'Висота, довга рейка'], ['W', 'Розмах, поперечка']], choices: [],
  looks: [['parts', 'Заготовки'], ['glue', 'Рамка й вітрило'], ['ready', 'У небі']], intro: ['parts', 'glue', 'ready'], cover: 'ready',
  scene, steps, drawing,
  parts: (cfg) => { const m = sizes(cfg); return [{ name: 'Довга рейка', count: 1, size: `${cfg.H} × ${B} × ${B}` }, { name: 'Поперечка', count: 1, size: `${cfg.W} × ${B} × ${B}` }, { name: 'Вітрило з припуском', count: 1, size: `${cfg.W + 2 * HEM + 20} × ${cfg.H + 2 * HEM + 20}` }, { name: 'Хвіст', count: 1, size: String(m.tail) }]; },
  kit: (cfg) => [['Інструменти', ['олівець, рулетка', 'ножівка з дрібним зубом', 'ножиці, шило', 'надфіль для пазів']], ['Матеріали', [`соснова або бамбукова рейка ${B} × ${B} мм: ${cfg.H} і ${cfg.W} мм`, `тонка плівка або пакет, ${cfg.W + 60} × ${cfg.H + 60} мм`, 'міцна капронова нитка для рамки й вуздечки', 'линва 30–50 м на котушці', 'скотч, клей ПВА', 'обрізки кольорової плівки на бантики']]],
  validate: ({ H, W }) => (!(H >= 450 && H <= 1000) ? 'Висота має бути від 450 до 1000 мм.' : !(W >= H * .7 && W <= H) ? `Розмах має бути від ${Math.ceil(H * .7)} до ${H} мм, інакше змій буде нестійкий.` : ''),
  advice(cfg, students, spare) {
    const sets = students + spare;
    return { summary: `Рейки ${B} × ${B} мм треба ${dot(Math.ceil((cfg.H + cfg.W) * sets * 1.05 / 100) / 10)} м, плівки ${dot(Math.ceil((cfg.W + 60) * (cfg.H + 60) * sets / 1e5) / 10)} м², котушок із линвою вистачить однієї на трьох.`,
      prepare: ['Рейку беріть без сучків: на сучку вона зламається від першого пориву.', 'Плівка для квітів або тонкі сміттєві пакети легші й міцніші за папір. Папір теж літає, але боїться роси.', 'Металізовану плівку й дріт не використовуйте: вони проводять струм.', 'Запуск плануйте далеко від ліній електропередач, доріг та аеродромів, за правилами безпеки у вашій громаді.'] };
  },
  criteria: [
    ['Рамка', 'рівна, вузли міцні', 'трохи хитається', 'рейки розходяться'],
    ['Вітрило', 'натягнуте, без складок', 'є кілька складок', 'відклеюється'],
    ['Рівновага', 'висить рівно на вуздечці', 'трохи хилиться', 'перевертається'],
    ['Політ', 'тримається в небі', 'злітає ненадовго', 'не злітає'],
  ],
};
