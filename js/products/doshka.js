// Виріб «Кухонна дошка або лопатка»: суцільна деревина, ручка з отвором, харчова олія.
//
// Обрис — [u, v] від середини низу, v угору до ручки. Довжина L спільна, решта розмірів рахується від неї.
//   L — довжина разом із ручкою, W — ширина дошки, P — товщина дошки (лопатка завжди з дощечки 10 мм)

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { finish } from './dribnytsi.js';
import { drillBit, rag, sander } from './tools.js';
import { across, along, circle, contour, line, name, plan } from './plan.js';
import { arc, curve, disc, dot, rect } from './shapes.js';
import { CLAMP, DRILL, RAGS, SAW, metres } from './servetnytsia/shared.js';
import { FRET } from './shablon.js';

const PAN = 10, OIL = { mat: 'lac', bevel: 2 };
const mirror = (half) => [...half, ...half.map(([u, v]) => [-u, v]).reverse().filter(([u]) => u)];

const designs = [
  {
    id: 'doshka', title: 'Дошка', facts: 'Для хліба й сиру, з ручкою', about: 'Дошка з ручкою й отвором, щоб повісити. Деталь лише одна, тому все вирішує обробка: рівні краї, гладенькі кути, олія.',
    model({ L, W, P }) {
      const grip = Math.round(L * .3), body = L - grip, r = 14, w = 23, n = 22;
      return { w: W, l: L, t: P, body, grip, hole: [0, L - 22], bore: 8, side: 2 * w, r,
        shape: mirror([...arc(0, L - w, w, 90, 0, 8), [w, body + n], ...arc(w + n, body + n, n, 180, 270, 6).slice(1), ...arc(W / 2 - r, body - r, r, 90, 0, 6), ...arc(W / 2 - r, r, r, 0, -90, 6)]) };
    },
  },
  {
    id: 'lopatka', title: 'Лопатка', facts: 'Для пательні, край скошено', about: 'Лопатка для пательні з антипригарним покриттям: дерево його не дряпає. Робочий край скошують, щоб легко підчепити млинець.',
    model({ L }) {
      const w = Math.round(L * .22), body = Math.round(L * .36), h = 11;
      return { w, l: L, t: PAN, body, grip: L - body, hole: [0, L - 16], bore: 4, side: 2 * h, r: 8, slope: 30,
        shape: mirror([...arc(0, L - h, h, 90, 0, 7), ...curve([[h - 1, L * .62], [h, body + 22], [w * .34, body], [w / 2, body * .72]], 5), ...arc(w / 2 - 8, 8, 8, 0, -90, 5)]) };
    },
  },
];

function scene(design, name, cfg) {
  const m = design.model(cfg), { w, l, t } = m, edge = 8, s = createScene(), at = ([u, v]) => [u + w / 2 + edge, l + edge - v], W = w + 2 * edge, H = l + 2 * edge;
  const draw2 = (path) => ({ path: path.map((p) => [...at(p), t]), stroke: '#22304a', width: 1 });
  const blank = (over = [], extra = {}) => s.slab('piece', rect(W, H), 0, t, 2, { mat: 'wood', grain: Math.PI / 2, over, ...extra });
  const sketch = [draw2([...m.shape, m.shape[0]]), draw2(disc(...m.hole, m.bore, 16).concat([[m.hole[0] + m.bore, m.hole[1]]]))];
  const piece = (look = { mat: 'wood' }, extra = {}) => s.slab('piece', m.shape.map(at), 0, t, 2, { grain: Math.PI / 2, holes: [{ face: 2, at: at(m.hole), r: m.bore, depth: t, floor: 'var(--field)' }], ...look, ...extra });
  const desk = (x1, y1) => { s.add('desk', [-60, -30, -16], [x1, y1, 0], 1, { mat: 'bench' }); s.ground = -16; };
  const bevel = () => (m.slope ? [{ path: [[-w / 2 + 9, m.slope], [w / 2 - 9, m.slope]].map((p) => [...at(p), t]), stroke: '#744312', width: 1 }] : []);
  const draw = {
    parts() { piece({ mat: 'wood' }, { over: bevel() }); s.dims.push({ from: [edge, H - edge, 0], to: [W - edge, H - edge, 0], out: [0, 1, 0], text: w }, { from: [edge, H - edge, 0], to: [edge, edge, 0], out: [-1, 0, 0], text: l }); s.pad = [1.6, 1.4, 2.8, 2.8]; s.alt = `${design.title}: одна деталь із ручкою й отвором`; },
    ready() { piece(OIL, { over: bevel() }); s.alt = `Готова ${design.title.toLowerCase()}, покрита олією`; },
    mark() { blank(sketch); s.label([W * .5, H * .6, t], [4, 3], 'волокна|вздовж'); s.pad = [1.4, 3, 2, 1.4]; s.alt = 'На дощечці накреслено обрис, волокна йдуть уздовж'; },
    drill() { s.add('scrap', [-10, -10, -14], [W + 10, H * .5, 0], 0, { mat: 'bench' }); blank(sketch, { holes: [{ face: 2, at: at(m.hole), r: m.bore, depth: t, floor: '#4a2b0e' }] }); drillBit(s, [...at(m.hole), t], m.bore); s.label([...at(m.hole), t], [-3.4, -2.4], `отвір|${2 * m.bore} мм`); s.label([W + 10, H * .4, -7], [1.6, 2.4], 'обрізок'); s.ground = -14; s.pad = [1.2, 3, 1.4, 3]; s.alt = 'У ручці свердлять отвір, під дощечкою обрізок'; },
    cut() {
      const saw = m.shape.reduce((best, p) => (p[0] > best[0] || (p[0] === best[0] && p[1] > best[1]) ? p : best)), q = at(saw);
      desk(q[0] - 30, H + 20); blank(sketch, { fly: true });
      const blade = [q[0], q[1] - 10, t];
      s.lines.push({ path: [[W, q[1] - 12, t + .2], [...at([saw[0] - 6, saw[1] + 3]), t + .2]], kind: 'cut', width: 2.8 });
      s.add('saw', [blade[0] - 2, blade[1] - 160, t + .1], [blade[0] + 2, blade[1], 100], 0, { framed: true, draw: ({ at: to, stroke, print }) => { const p = [[blade[0], blade[1], 90], [blade[0], blade[1] - 140, 90], [blade[0], blade[1] - 154, 76], [blade[0], blade[1] - 154, t + 4]].map((v) => to(v)); return stroke(p, print ? '#000' : '#0b1326', 9) + stroke(p, print ? '#666' : '#22304f', 6.6) + stroke([[blade[0], blade[1], 90], blade].map((v) => to(v)), print ? '#000' : '#eef2f7', 2); } });
      s.label([W * .3, H * .7, t], [-3, 3], 'лінія лишається|на деталі'); s.pad = [1.4, 1.6, 2.6, 2]; s.alt = 'Заготовка притиснута до столу, обрис випилюють по лінії';
    },
    shape() {
      piece({ mat: 'wood' }, { over: bevel() }); const p = [...at(m.shape[Math.round(m.shape.length * .28)]), t * .6], b = [p[0] + 120, p[1] + 30, t + 50];
      s.add('rasp', p, b, 0, { framed: true, draw: ({ at: to, stroke, print, k }) => { const c = p.map((v, i) => v + (b[i] - v) * .66); return stroke([p, c].map((v) => to(v)), print ? '#000' : '#56647b', 14 * k) + stroke([p, c].map((v) => to(v)), print ? '#ddd' : '#dfe6ee', 11 * k) + stroke([c, b].map((v) => to(v)), print ? '#000' : '#5e1f12', 19 * k) + stroke([c, b].map((v) => to(v)), print ? '#777' : '#b4452f', 16 * k); } });
      if (m.slope) s.label([...at([0, m.slope]), t], [-3, 2.6], 'скіс до|2 мм'); s.pad = [1.4, 1.6, 2, m.slope ? 3 : 1.4]; s.alt = 'Краї зрівнюють рашпілем і заокруглюють';
    },
    sand() { piece({ mat: 'wood', bevel: 1.6 }, { over: bevel() }); const y = at([0, m.body * .5])[1]; sander(s, W * .5 - 30, y - 22, t, Math.min(66, w), 44); s.arrows.push({ path: [[W * .5 + 46, y + 40, t + 8], [W * .5 + 46, y - 46, t + 8]], both: true }); s.label([W * .5, y, t + 26], [-4, -3], 'уздовж|волокон'); s.pad = [1.6, 1.4, 1.4, 2]; s.alt = 'Поверхню шліфують уздовж волокон'; },
    oil() { piece(OIL, { over: bevel() }); const [x, y] = at([0, m.body * .5]); rag(s, x, t, y + 36, y); s.label([x + 8, y + 24, t + 12], [3, -2], 'харчова|лляна олія'); s.pad = [1.4, 3, 1.4, 1.4]; s.alt = 'Дерево протирають ганчіркою з харчовою олією'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (design) => (cfg) => {
  const m = design.model(cfg), pan = design.id === 'lopatka';
  return [
    { id: 'mark', stage: 'Деталь', title: 'Накресли обрис', text: [`Візьми суху дощечку без сучків ${m.w + 10} × ${m.l + 10} × ${m.t} мм, волокна вздовж. Проведи вісь посередині.`, pan ? `Відклади робочу частину ${m.body} мм завдовжки й ${m.w} мм завширшки, далі ручка ${m.side} мм. З’єднай плавною лінією.` : `Відклади дошку ${m.body} мм, далі ручка ${m.side} мм завширшки. Кути заокругли: зручно обвести монету чи кришечку.`, 'Щоб боки були однакові, накресли половину на папері, виріж і обведи з обох боків від осі.'], checks: ['Обидві половини однакові', 'Волокна йдуть уздовж ручки'], teacher: { text: 'Розмітку перевірено' } },
    { id: 'drill', stage: 'Деталь', title: 'Просвердли отвір', text: [`Підклади обрізок, притисни струбциною. Отвір ${2 * m.bore} мм на осі, за ${m.l - m.hole[1]} мм від кінця ручки.`, m.bore > 5 ? 'Великий отвір свердли перовим свердлом або свердлом Форстнера на малих обертах.' : 'Наприкінці тисни слабше, щоб не відколоти низ.'], warn: DRILL, teacher: { text: 'Деталь затиснуто, свердло закріплено', first: true }, checks: ['Отвір на осі', 'Зі споду немає сколів'] },
    { id: 'cut', stage: 'Деталь', title: 'Випиляй', text: [`${CLAMP}`, 'Прямі ділянки пиляй ножівкою, дуги лобзиком для дерева. Де дуга крута, спершу зроби кілька прямих надрізів до лінії.'], warn: `${SAW} ${FRET.split('. ')[0]}.`, checks: ['Лінію видно по всьому обрису', 'Ручку не надпиляно'] },
    { id: 'shape', stage: 'Обробка', title: pan ? 'Скоси край, заокругли ручку' : 'Заокругли краї', text: ['Рашпілем, а потім напилком зніми сліди пилки. Веди вздовж краю, від широкого місця до вузького, щоб не відколоти волокна.', pan ? `Робочий край скоси з одного боку: ${m.slope} мм завдовжки, на кінці лишається 2 мм. Ручку заокругли, щоб лежала в долоні.` : 'Усі ребра заокругли на 2–3 мм: гострі швидко зминаються, об них незручно братися.'], warn: 'Притисни деталь струбциною: рашпіль легко зісковзує.', checks: ['Слідів пилки немає', pan ? 'Скіс рівний по всій ширині' : 'Ребра однаково заокруглені'] },
    { id: 'sand', stage: 'Обробка', title: 'Відшліфуй і підніми ворс', text: ['Шліфуй уздовж волокон: зерно 80, потім 120, потім 180.', 'Протри вологою ганчіркою й дай висохнути. Дерево стане шорсткувате: піднявся ворс. Зніми його зерном 240. Без цього дошка стане шорсткою після першого миття.'], checks: ['Поперечних подряпин немає', 'Після змочування поверхня лишається гладенькою'], teacher: { text: 'Поверхню перевірено' } },
    { id: 'oil', stage: 'Обробка', title: 'Просочи олією', text: ['Нанеси харчову лляну або мінеральну олію, щедро, особливо на торці: вони п’ють найбільше. За 20 хвилин зітри все зайве насухо.', 'Лак і меблева олія не годяться: дошка торкається їжі.'], warn: 'Ганчірку з лляною олією не бгай і не кидай у смітник, вона може загорітися сама. Віддай її вчителю.', checks: ['Торці просочено', 'Поверхня не липне'], pause: 'Лляна олія твердне кілька днів. Краще два-три тонкі шари, ніж один товстий.' },
    finish('Обробка', 'Проведи долонею по всіх краях і крапни води: вона має стояти краплею. Мий руками, не в посудомийній машині.'),
  ];
};

function drawing(design, cfg, width) {
  const m = design.model(cfg), left = 50, k = Math.min((width - left - 60) / m.w, 420 / m.l, 2), top = 26, cx = left + m.w * k / 2, at = ([u, v]) => [cx + u * k, top + (m.l - v) * k], right = cx + m.w * k / 2, floor = top + m.l * k;
  return plan(width, floor + 58, `${design.title}: ${m.w} на ${m.l} мм`, name(4, 14, `Товщина ${m.t} мм`) + contour(m.shape.map(at)) + circle(...at(m.hole), m.bore * k) + line(cx, top - 6, cx, floor + 6, 'dim') + (m.slope ? line(...at([-m.w / 2, m.slope]), ...at([m.w / 2, m.slope]), 'hidden') + along(at([0, m.slope])[1], floor, right + 22, right + 3, m.slope) : '')
    + along(top, floor, left - 22, left - 3, m.l) + along(at([0, m.body])[1], floor, right + (m.slope ? 46 : 22), right + 3, m.body) + across(cx - m.side / 2 * k, cx + m.side / 2 * k, floor + 22, at([0, m.body + 40])[1], m.side) + across(cx - m.w / 2 * k, right, floor + 46, floor + 3, m.w));
}

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps: steps(d), scene: (name, cfg) => scene(d, name, cfg),
  parts: (cfg) => { const m = d.model(cfg); return [{ name: d.title, count: 1, size: `${m.l} × ${m.w} × ${m.t}` }]; },
  kit: (cfg) => { const m = d.model(cfg); return [['Інструменти', ['олівець, лінійка, косинець', 'ножівка, лобзик для дерева', `дриль, свердло ${2 * m.bore} мм, струбцини`, 'рашпіль, напилок', 'брусок для шліфування', 'захисні окуляри']], ['Матеріали', [`дощечка бука, дуба, ясена або берези: ${m.l + 10} × ${m.w + 10} × ${m.t} мм`, 'шліфувальний папір: зерно 80, 120, 180, 240', 'харчова лляна або мінеральна олія', 'ганчірка без ворсу', ...(d.id === 'doshka' ? ['шнур, щоб повісити'] : [])]]]; },
  drawing: (cfg, width) => drawing(d, cfg, width),
  advice: (cfg, sets) => { const m = d.model(cfg); return { summary: `Дошки завширшки ${m.w + 10} мм і завтовшки ${m.t} мм треба ${metres((m.l + 13) * sets)} м, олії приблизно ${Math.ceil(sets * (d.id === 'doshka' ? 15 : 5) / 10) * 10} мл.`, prepare: ['Беріть листяні породи: бук, дуб, ясен, березу, клен. Сосна й ялина м’які, мають смолу й дають запах.', 'Фанера, ДСП і клеєний щит невідомого походження для їжі не годяться: у них клей. Меблевий щит беріть лише з харчовим клеєм D3.', 'Спитайте про алергію на горіхи: волоську чи арахісову олію для просочення не використовуйте.', 'Лопатку зручно робити за два уроки, дошку за три-чотири.', RAGS] }; },
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'doshka', tech: ['stolyarna'], title: 'Кухонна дошка або лопатка', grade: '7–8 клас', material: 'бук, дуб або береза',
  theory: { mark: 'rozmichannia', drill: 'sverdlinnia', cut: 'pyliannia', shape: 'shlifuvannia', sand: 'shlifuvannia', oil: 'ozdoblennia' },
  about: 'Подарунок для кухні з одного шматка дерева. Нічого не складаєш, зате вчишся доводити поверхню до ідеальної.',
  defaults: { design: '', L: 300, W: 160, P: 18 },
  summary: ({ design, L, W, P }) => (design === 'lopatka' ? `усі роблять лопатку, ${L} мм` : `${design ? 'усі роблять дошку' : 'дошка або лопатка, як вирішить учень'}, ${L} × ${W} × ${P} мм`),
  sizesNote: 'Ширина й товщина стосуються дошки. Лопатка завжди з дощечки 10 мм.', sizes: [['L', 'Довжина'], ['W', 'Ширина дошки'], ['P', 'Товщина дошки']], choices: [],
  looks: [['parts', 'Деталь'], ['ready', 'Готова']], intro: ['parts', 'ready'],
  cover: (cfg) => { const s = together([[ready[0].scene('ready', cfg), 0, 0], [ready[1].scene('ready', cfg), cfg.W + 34, 0]]); s.alt = 'Кухонна дошка з ручкою й дерев’яна лопатка'; return s; },
  validate: ({ L, W, P }) => (!(L >= 240 && L <= 400) ? 'Довжина має бути від 240 до 400 мм.' : !(W >= 120 && W <= 220) ? 'Ширина дошки має бути від 120 до 220 мм.' : !(P >= 14 && P <= 25) ? 'Товщина дошки має бути від 14 до 25 мм: тонша жолобиться.' : ''),
  criteria: [
    ['Форма', 'боки однакові, лінії плавні', 'одна дуга трохи крива', 'обрис перекошений'],
    ['Краї', 'заокруглено однаково', 'є гостре місце', 'є скалки'],
    ['Поверхня', 'гладенька навіть після змочування', 'є поперечні подряпини', 'шорстка'],
    ['Просочення', 'рівне, торці теж', 'є плями', 'олія липне або частину пропущено'],
  ],
});
