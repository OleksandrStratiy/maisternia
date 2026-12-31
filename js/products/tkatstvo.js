// Виріб «Килимок на картонному верстаті»: полотняне переплетення, підставка під чашку або закладка.
//
// Основа — вертикальні нитки через прорізи в картоні, піткання — рядки кольорової пряжі.
//   W, H — полотно, G — крок прорізів

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { scissors } from '../draw.js';
import { finish, steelRule } from './dribnytsi.js';
import { across, along, line, name, plan } from './plan.js';
import { dot, rect } from './shapes.js';
import { ruler, sheet, trace } from './shablon.js';

const T = 3, EDGE = 25, NOTCH = 8, ROW = 6, FRINGE = 22;       // картон, поля, глибина прорізу, висота рядка, китиці
const INK = { red: '#de4238', yellow: '#fcc842', white: '#fffaf0', green: '#409c62', sky: '#8cc6ee', denim: '#4a689c', orange: '#f08236', coal: '#3a3846', pink: '#f8acb8' };
// color(i, j, n, r) — колір рядка j у місці i; n — ниток основи, r — рядків
const designs = [
  { id: 'smuhy', title: 'Смуги', facts: 'Найпростіший, колір міняють рядками', warp: 'white', about: 'Кожні кілька рядків нова пряжа. Перший виріб, на якому рука звикає до ритму.', yarn: ['red', 'yellow', 'white'], color: (i, j) => ['red', 'red', 'red', 'red', 'white', 'white', 'yellow', 'yellow', 'yellow', 'yellow', 'white', 'white'][j % 12] },
  { id: 'hory', title: 'Гори', facts: 'Малюнок із двох кольорів', warp: 'white', about: 'Дві вершини під небом. У кожному рядку дві пряжі зчіплюються на межі кольорів.', yarn: ['denim', 'sky', 'white'], color: (i, j, n, r) => { const u = i / (n - 1), top = Math.max(.8 - Math.abs(u - .32) * 1.9, .62 - Math.abs(u - .78) * 1.7) * r; return j < top - 3 ? 'denim' : j < top ? 'white' : 'sky'; } },
  { id: 'kolony', title: 'Стовпчики', facts: 'Рядок одним кольором, рядок другим', warp: 'coal', about: 'Рядки чергують через один, і на полотні самі собою з’являються вертикальні смужки. Маленьке диво полотняного переплетення.', yarn: ['orange', 'green'], color: (i, j) => (j % 2 ? 'orange' : 'green') },
];
function sizes({ W, H, G }) {
  const n = Math.floor(W / G / 2) * 2 + 1, w = (n - 1) * G, rows = Math.round(H / ROW);
  return { n, w, rows, card: [w + 2 * EDGE, H + 2 * (FRINGE + NOTCH + 6)], warp: Math.ceil((n * (H + 2 * FRINGE + 40) + 300) / 100) / 10, weft: Math.ceil(rows * (w + 10) * 1.3 / 100) / 10 };
}

function scene(design, name, cfg) {
  const { H, G } = cfg, m = sizes(cfg), s = createScene(), [CW, CH] = m.card, y0 = CH - (CH - H) / 2, x = (i) => EDGE + i * G, y = (j) => y0 - (j + .5) * ROW;
  const notches = [0, CH - NOTCH].flatMap((v) => Array.from({ length: m.n }, (_, i) => ({ path: [[x(i), v, T], [x(i), v + NOTCH, T]], stroke: '#3a2412', width: 1 })));
  const warp = (z, from = 0, to = CH) => Array.from({ length: m.n }, (_, i) => ({ path: [[x(i), from, z], [x(i), to, z]], stroke: design.warp === 'coal' ? INK.coal : '#fffaf0', width: 1.6 }));
  /** Рядки від низу. Видно лише там, де пряжа йде над ниткою основи; прибиті рядки заходять один за одного. */
  const cloth = (count, z) => {
    const cell = (i, j) => { const w = G * .46, up = ROW * .93, a = x(i), b = y(j), low = Math.min(b + up, y0), top = Math.max(b - up, y(count - 1) - ROW / 2), r = ROW * .4; return { path: [[a - w, low - r], [a - w + r, low], [a + w - r, low], [a + w, low - r], [a + w, top + r], [a + w - r, top], [a - w + r, top], [a - w, top + r]].map((p) => [...p, z]), fill: INK[design.color(i, j, m.n, m.rows)] }; };
    const back = [[x(0) - G / 2, y0], [x(m.n - 1) + G / 2, y0], [x(m.n - 1) + G / 2, y(count - 1) - ROW / 2], [x(0) - G / 2, y(count - 1) - ROW / 2]].map((p) => [...p, z]);
    return [{ path: back, fill: '#1d2438' }, ...Array.from({ length: count }, (_, j) => Array.from({ length: m.n }, (_, i) => i).filter((i) => (i + j) % 2 === 0).map((i) => cell(i, j))).flat()];
  };
  const loom = (over = []) => s.slab('loom', rect(CW, CH), 0, T, 2, { mat: 'kraft', over: [...notches, ...over] });
  const rod = (id, a, b, wide, color) => s.add(id, a.map((v, i) => Math.min(v, b[i])), b.map((v, i) => Math.max(v, a[i]) + (i === 2 ? 2 : 0)), 0, { framed: true, draw: ({ at, stroke, print, k }) => stroke([a, b].map((p) => at(p)), print ? '#000' : '#14223c', wide * k + 2) + stroke([a, b].map((p) => at(p)), print ? '#fff' : color, wide * k) });
  /** Готове полотно окремо від картону. */
  const mat = () => {
    const z = 2.4; s.slab('fringe', [[x(0) - 4, y0 - H - FRINGE], [x(m.n - 1) + 4, y0 - H - FRINGE], [x(m.n - 1) + 4, y0 + FRINGE], [x(0) - 4, y0 + FRINGE]], 0, .2, 2, { mat: 'white', over: [{ path: rect(CW, CH).map(([u, v]) => [u, v, .2]), fill: 'var(--field)' }, ...warp(.3, y0 - H - FRINGE, y0 + FRINGE)] });
    s.slab('mat', [[x(0) - G / 2, y0 - H], [x(m.n - 1) + G / 2, y0 - H], [x(m.n - 1) + G / 2, y0], [x(0) - G / 2, y0]], .3, z, 2, { mat: 'canvas', over: cloth(m.rows, z) });
  };
  const half = Math.round(m.rows * .55), last = CW + 40;
  const draw = {
    parts() { loom(); design.yarn.forEach((c, i) => rod(`yarn${i}`, [CW + 40, 20 + i * 40, 10], [CW + 76, 20 + i * 40, 10], 24, INK[c])); s.label([CW * .5, CH, T], [-2, 2.4], 'картонний|верстат'); s.label([CW + 76, 20, 14], [1, -2.4], 'пряжа'); s.pad = [1.4, 3, 2.4, 1.4]; s.alt = 'Картон із прорізами вгорі та внизу, поруч мотки пряжі'; },
    ready() { mat(); s.ground = null; s.alt = `Готовий килимок «${design.title}» із китицями`; },
    loom() { loom(); steelRule(s, [0, NOTCH + 6, T + .1], CW); s.label([x(0), 0, T], [-1.6, -2.6], `проріз кожні|${G} мм`); s.pad = [2.6, 1.4, 1.4, 1.4]; s.alt = 'На картоні розмічають і надрізають прорізи через однакові проміжки'; },
    warp() { loom(warp(T)); s.label([x(m.n - 1), CH * .5, T], [3, -2], 'нитки|основи'); s.pad = [1.4, 3, 1.4, 1.4]; s.alt = 'Нитки основи натягнуто через прорізи'; },
    weave() { loom([...warp(T), ...cloth(3, T)]); rod('needle', [x(0) - 26, y(3.4), T + 3], [last, y(3.4), T + 3], 3, '#dfe6ee'); s.label([last, y(3.4), T + 3], [-1, -4], 'голка: над,|під, над'); s.pad = [1.4, 2, 1.4, 1.4]; s.alt = 'Голка з пряжею йде то над ниткою основи, то під нею'; },
    pattern() { loom([...warp(T), ...cloth(half, T)]); const top = y(half) - 4; Array.from({ length: 7 }, (_, i) => i).forEach((i) => rod(`tooth${i}`, [CW * .4 + i * 5, top, T + 3], [CW * .4 + i * 5, top - 18, T + 7], 1.6, '#f3cf94')); rod('comb', [CW * .4 - 4, top - 22, T + 9], [CW * .4 + 34, top - 22, T + 9], 9, '#f3cf94'); s.label([CW * .4 + 34, top - 22, T + 12], [2, -2.4], 'прибий рядки|гребінцем'); s.pad = [2, 2, 1.4, 1.4]; s.alt = 'Рядки притискають гребінцем, на полотні з’являється малюнок'; },
    cut() { loom([...warp(T), ...cloth(m.rows, T)]); const p = [x(m.n - 1), NOTCH + 6, T + 1]; s.add('scissors', [p[0], p[1] - 40, p[2]], [p[0] + 96, p[1] + 10, p[2] + 60], 0, { framed: true, draw: scissors(p, [.9, -.25, .4]) }); s.alt = 'Нитки основи розрізають біля прорізів і знімають полотно'; },
    fringe() { mat(); s.ground = null; s.label([x(1), y0 + FRINGE, 0], [-2, 2], 'вузлик на|дві нитки'); s.pad = [1.4, 1.4, 2.4, 3]; s.alt = 'Кінці основи зв’язують по два й підрівнюють: виходять китиці'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (design) => (cfg) => {
  const { W, H, G } = cfg, m = sizes(cfg);
  return [
    { id: 'loom', stage: 'Верстат', title: 'Зроби верстат', text: [`Виріж цупкий картон ${m.card[0]} × ${m.card[1]} мм. Угорі та внизу познач по ${m.n} прорізів: перший за ${EDGE} мм від краю, далі кожні ${G} мм.`, `Надріж їх ножицями на ${NOTCH} мм. Кількість має бути непарна, тоді краї полотна виходять рівні.`], checks: [`Прорізів угорі й унизу по ${m.n}`, 'Вони навпроти одні одних'] },
    { id: 'warp', stage: 'Верстат', title: 'Натягни основу', text: [`Візьми міцну нитку ${dot(m.warp)} м. Закріпи кінець ззаду скотчем, проведи нитку згори донизу, за проріз, поруч угору й так до кінця.`, 'Натягуй однаково: картон не має вигинатися, але нитка дзвенить, як струна.'], checks: ['Нитки паралельні', 'Натяг скрізь однаковий'], teacher: { text: 'Основу натягнуто рівно' } },
    { id: 'weave', stage: 'Полотно', title: 'Витчи перші рядки', text: ['Встав у голку пряжу завдовжки в розмах рук. Веди голку над першою ниткою, під другою, знову над. Назад навпаки: де була над, тепер під.', `Початок лиши 50 мм, потім заховаєш. Від краю картону до полотна має бути ${FRINGE + NOTCH + 6} мм на китиці.`], checks: ['Рядки чергуються правильно', 'Кінець пряжі не загубився'] },
    { id: 'pattern', stage: 'Полотно', title: `Витчи малюнок «${design.title}»`, text: [
      design.id === 'smuhy' ? 'Чотири рядки червоних, два білих, чотири жовтих, два білих, і знову. Новий колір починай біля краю.' : design.id === 'hory' ? 'Поклади під основу аркуш із малюнком гір і тчи за ним. Де зустрічаються два кольори, зачепи одну пряжу за другу, щоб не лишилося дірки.' : 'Один рядок помаранчевий, один зелений, і так до кінця. Працюй двома голками, другу пряжу не обрізай.',
      `Кожен рядок клади дугою, а потім прибивай гребінцем. Якщо тягнути пряжу прямо, полотно звужується. Усього рядків приблизно ${m.rows}.`], checks: [`Ширина скрізь ${m.w} мм`, 'Рядки щільні, основи майже не видно'] },
    { id: 'cut', stage: 'Оздоблення', title: 'Зніми з верстата', text: ['Кінці пряжі голкою заховай у полотно вздовж ниток основи.', 'Розріж нитки основи біля прорізів, спершу всі вгорі, потім унизу. Полотно не тягни.'], checks: ['Хвостики сховано', 'Китиці з обох боків однакові'] },
    { id: 'fringe', stage: 'Оздоблення', title: 'Зав’яжи китиці', text: ['Зв’яжи нитки основи по дві впритул до полотна, останню непарну приєднай до сусідньої пари. Підрівняй китиці.', 'Поклади під вологу серветку й книжку до наступного уроку: килимок стане плаский.'], checks: ['Вузлики щільно біля краю', 'Китиці рівні'] },
    finish('Оздоблення', 'Постав на килимок чашку: він має лежати рівно.'),
  ];
};

function drawing(design, cfg, width) {
  const { H, G } = cfg, m = sizes(cfg), left = 40, k = Math.min((width - left - 20) / m.w, 360 / (m.rows * ROW), 3), top = 26, X = (i) => left + i * G * k, dy = ROW * k, floor = top + m.rows * dy;
  const cells = Array.from({ length: m.rows }, (_, j) => Array.from({ length: m.n }, (_, i) => `<rect x="${(X(i) - G * k / 2).toFixed(1)}" y="${(floor - (j + 1) * dy).toFixed(1)}" width="${(G * k).toFixed(1)}" height="${dy.toFixed(1)}" fill="${(i + j) % 2 ? INK[design.warp] : INK[design.color(i, j, m.n, m.rows)]}" stroke="var(--mute)" stroke-width=".5"/>`).join('')).join('');
  return plan(width, floor + 40, `Схема переплетення: ${m.n} ниток основи, ${m.rows} рядків`, name(left, 14, 'Схема, рядки знизу вгору') + cells + along(top, floor, left - 22, left - G * k / 2 - 2, H) + across(X(0), X(m.n - 1), floor + 26, floor + 3, m.w));
}

function pattern(cfg) {
  const { G } = cfg, m = sizes(cfg), long = m.card[0];
  return [sheet(long + 2, 26, trace(rect(long, 22).map(([u, v]) => [u + 1, v + 1])) + Array.from({ length: m.n }, (_, i) => `<path d="M${1 + EDGE + i * G} 1v${NOTCH}" stroke="#000" stroke-width=".4"/>`).join('') + `<text x="${long / 2}" y="18" font-size="4.6" text-anchor="middle">прикладай до верхнього й нижнього краю картону</text>`), ruler()];
}

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps: steps(d), scene: (name, cfg) => scene(d, name, cfg), drawing: (cfg, width) => drawing(d, cfg, width), pattern,
  parts: (cfg) => { const m = sizes(cfg); return [{ name: 'Верстат, цупкий картон', count: 1, size: `${m.card[0]} × ${m.card[1]}` }, { name: 'Нитка основи', count: 1, size: String(Math.round(m.warp * 1000)) }]; },
  kit: (cfg) => { const m = sizes(cfg); return [['Інструменти', ['олівець, лінійка', 'ножиці', 'велика голка з тупим кінцем', 'гребінець або виделка']], ['Матеріали', ['надрукований шаблон прорізів', `цупкий картон ${m.card[0]} × ${m.card[1]} мм`, `міцна бавовняна нитка на основу, ${dot(m.warp)} м`, `товста пряжа, ${d.yarn.length} кольори, разом ${dot(m.weft)} м`, 'скотч']]]; },
  advice: (cfg, sets) => { const m = sizes(cfg); return { summary: `Нитки на основу треба ${Math.ceil(m.warp * sets)} м, товстої пряжі ${Math.ceil(m.weft * sets)} м. Мотків по 100 м: ${Math.ceil(m.weft * sets / 100)}.`,
    prepare: ['Підійдуть залишки пряжі з дому, головне, щоб товщина була однакова, 3–5 мм.', 'Тонку пряжу складіть удвоє або втроє.', 'Верстат витримує кілька робіт, підпишіть і збережіть.', 'Хто закінчив раніше, вигадує власну схему на папері в клітинку.', 'Поговоріть про решетилівські та гуцульські килими: переплетення в них таке саме.'] }; },
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'tkatstvo', tech: ['pletinnia'], title: 'Килимок на картонному верстаті', grade: '5–7 клас', material: 'картон, нитка, товста пряжа',
  theory: { loom: 'rozmichannia', fringe: 'vuzly' },
  about: 'Підставка під чашку, виткана на власному верстаті з картону. Так само, тільки на більшому верстаті, тчуть справжні килими.',
  defaults: { design: '', W: 100, H: 108, G: 8 },
  summary: ({ design, W, H }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'малюнок учні вибирають самі'}, ${W} × ${H} мм`,
  sizesNote: 'Вузьке й довге полотно стане закладкою.', sizes: [['W', 'Ширина полотна'], ['H', 'Довжина'], ['G', 'Крок прорізів']], choices: [],
  looks: [['parts', 'Верстат'], ['pattern', 'Ткання'], ['ready', 'Готовий']], intro: ['parts', 'pattern', 'ready'],
  cover: (cfg) => { const g = sizes(cfg).card[0], s = together([[ready[1].scene('ready', cfg), 0, 0], [ready[0].scene('ready', cfg), g * .95, -g * .3]]); s.ground = null; s.alt = 'Два виткані килимки: з горами й смугастий'; return s; },
  validate: ({ W, H, G }) => (!(W >= 40 && W <= 130) ? 'Ширина має бути від 40 до 130 мм.' : !(H >= 60 && H <= 200) ? 'Довжина має бути від 60 до 200 мм.' : !(G >= 6 && G <= 12) ? 'Крок прорізів має бути від 6 до 12 мм.' : ''),
  criteria: [
    ['Переплетення', 'без жодної помилки', 'одна-дві помилки', 'рядки збиті'],
    ['Краї', 'рівні, ширина однакова', 'трохи звужено', 'полотно стягнуте'],
    ['Малюнок', 'чіткий, як на схемі', 'є відхилення', 'не вгадується'],
    ['Китиці', 'вузлики рівні, хвостики сховано', 'один-два стирчать', 'не зав’язано'],
  ],
});
