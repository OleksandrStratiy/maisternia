// Виріб «Подарункова коробочка»: розгортка з картону. Дві форми: з кришкою і пірамідка на стрічці.
//
// Розгортка — це { outline, folds, holes }, нуль посередині дна, u вправо, v угору.
//   A — сторона дна, H — висота коробки з кришкою

import { createScene, edgeOf, tint } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { cord } from '../draw.js';
import { BONE, GLUE, KNIFE, finish, hold, loop, steelRule } from './dribnytsi.js';
import { across, along, contour, line, name, plan } from './plan.js';
import { disc, dot } from './shapes.js';
import { ruler, sheet, trace } from './shablon.js';

const RIBBON = { line: '#74150f', fill: '#de4238' }, GAP = 2;      // GAP — на скільки кришка ширша
const lidOf = ({ H }) => Math.max(16, Math.round(H * .45)), slant = (A) => Math.round(A * .8), high = (A) => Math.sqrt(slant(A) ** 2 - (A / 2) ** 2);

/** Коробка без верху: дно A, стінки h, на двох стінках клапани для клею. */
function tray(A, h) {
  const a = A / 2, t = Math.min(12, Math.round(h * .6)), c = [[a, a], [a + 2, a + t], [a + h - 4, a + t], [a + h, a]];
  return {
    outline: [[-a, a + h], [a, a + h], ...c, ...c.map(([u, v]) => [u, -v]).reverse(), [a, -a - h], [-a, -a - h], ...c.map(([u, v]) => [-u, -v]), ...c.map(([u, v]) => [-u, v]).reverse()],
    folds: [...[-a, a].flatMap((q) => [[[-a, q], [a, q]], [[q, -a], [q, a]]]), ...[-1, 1].flatMap((x) => [-a, a].map((v) => [[x * a, v], [x * (a + h), v]]))], holes: [], full: A + 2 * h, a, h,
  };
}
/** Пірамідка: до кожного боку дна прилягає трикутник, у його вершині отвір для стрічки. */
function pyramid(A) {
  const a = A / 2, S = slant(A), side = (i, [u, v]) => [[u, a + v], [a + v, -u], [-u, -a - v], [-a - v, u]][i];
  return { outline: [0, 1, 2, 3].flatMap((i) => [[-a, 0], [-3, S], [3, S]].map((p) => side(i, p))), folds: [0, 1, 2, 3].map((i) => [[-a, 0], [a, 0]].map((p) => side(i, p))), holes: [0, 1, 2, 3].map((i) => side(i, [0, S - 7])), full: A + 2 * S, a, h: S };
}

const designs = [
  { id: 'kryshka', title: 'З кришкою', facts: 'Міцна, потрібен клей', mat: 'sky', lid: 'cream', about: 'Дві однакові розгортки, кришка на 2 мм ширша за дно, тому сідає щільно, але знімається легко.', nets: (cfg) => [['Дно', tray(cfg.A, cfg.H)], ['Кришка', tray(cfg.A + GAP, lidOf(cfg))]] },
  { id: 'piramidka', title: 'Пірамідка', facts: 'Без клею, на стрічці', mat: 'yellow', about: 'Чотири пелюстки сходяться вгорі, і їх тримає сама стрічка. Клей не потрібен, розкривається одним рухом.', nets: (cfg) => [['Пірамідка', pyramid(cfg.A)]] },
];

/** Бант: дві петлі й два кінці, центр у точці p. */
const bow = (s, [x, y, z], r = 13) => s.add('bow', [x - 2 * r, y - 4, z], [x + 2 * r, y + 4, z + 1.6 * r], 0, { framed: true, draw: (tools) => {
  const go = (list) => cord(list.map(([u, v]) => [x + u * r, y + u * r * .25, z + v * r]), 3.6, RIBBON)(tools);
  return go([[0, .2], [-1.1, -.5], [-1.6, -.5]]) + go([[0, .2], [1.1, -.5], [1.6, -.4]]) + go([[0, .2], [-1, 1.3], [-1.7, 1], [-1.2, .3], [0, .2]]) + go([[0, .2], [1, 1.3], [1.7, 1], [1.2, .3], [0, .2]]) + go([[-.12, .2], [.12, .2]]);
} });

function scene(design, name, cfg) {
  const { A, H } = cfg, nets = design.nets(cfg), net = nets[0][1], s = createScene(), T = 1, C = net.full / 2, at = ([u, v]) => [C + u, C - v], up = (p) => [...at(p), T], tall = design.id === 'kryshka';
  const flat = (n, mat, dx = 0, id = 'net', { cut = true } = {}) => {
    const c = n.full / 2, to = ([u, v]) => [dx + c + u, c - v], over = n.folds.map((path) => ({ path: path.map((p) => [...to(p), T]), stroke: '#22304a', width: .9, dash: [4, 3] }));
    if (cut) return s.slab(id, n.outline.map(to), 0, T, 2, { mat, over, fly: true, holes: n.holes.map((p) => ({ face: 2, at: to(p), r: 2.4, depth: T })) });
    const m = c + 8;
    return s.slab(id, [[dx + c - m, c - m], [dx + c + m, c - m], [dx + c + m, c + m], [dx + c - m, c + m]], 0, T, 2, { mat, over: [...over, { path: loop(n.outline).map((p) => [...to(p), T]), stroke: '#22304a', width: .8 }] });
  };
  /** Відкрита коробка: дно й чотири стінки. front — чи піднято передню. */
  const box = (a, h, mat, [x, y, z] = [0, 0, 0], { front = true, id = 'b' } = {}) => {
    s.add(`${id}-floor`, [x, y, z], [x + a, y + a, z + T], 0, { mat });
    s.add(`${id}-back`, [x, y, z + T], [x + a, y + T, z + h], 0, { mat });
    s.add(`${id}-left`, [x, y + T, z + T], [x + T, y + a - T, z + h], 0, { mat });
    s.add(`${id}-right`, [x + a - T, y + T, z + T], [x + a, y + a - T, z + h], 0, { mat });
    if (front) s.add(`${id}-front`, [x, y + a - T, z + T], [x + a, y + a, z + h], 0, { mat }); else s.add(`${id}-front`, [x, y + a, z], [x + a, y + a + h, z + T], 0, { mat });
  };
  /** Закрита коробка зі стрічкою. */
  const closed = (tied) => {
    const F = lidOf(cfg), g = GAP / 2, m = A / 2, w = 5, red = '#de4238', strip = (face, z0, z1) => ({ face, a: [m - w, m - w, z0], b: [m + w, m + w, z1], fill: red });
    s.add('low', [0, 0, 0], [A, A, H - F + 1], 0, { mat: design.mat, decals: tied ? [strip(0, 0, H), strip(1, 0, H)] : [] });
    s.add('lid', [-g, -g, H - F + 1], [A + g, A + g, H + 2], 0, { mat: design.lid, decals: tied ? [strip(0, 0, H + 2), strip(1, 0, H + 2), { face: 2, a: [m - w, -g, 0], b: [m + w, A + g, 0], fill: red }, { face: 2, a: [-g, m - w, 0], b: [A + g, m + w, 0], fill: red }] : [] });
    if (tied) bow(s, [m, m, H + 3], A * .19);
  };
  /** Пірамідка: open 0 — закрито, більше — пелюстки розійшлися. */
  const petals = (open) => {
    const S = slant(A), lean = Math.acos(A / 2 / S) * (1 + open), out = S * Math.cos(lean), z = S * Math.sin(lean), a = A / 2;
    // Вершини трикутників: дальнього, лівого, ближнього й правого. out — наскільки вершина зайшла від ребра до середини
    const tip = [[a, out, z], [out, a, z], [a, A - out, z], [A - out, a, z]];
    const base = [[[0, 0, 0], [A, 0, 0]], [[0, A, 0], [0, 0, 0]], [[A, A, 0], [0, A, 0]], [[A, 0, 0], [A, A, 0]]], light = [.6, .55, .87, .72];
    s.add('pyr', [0, 0, 0], [A, A, z], 0, { framed: true, cast: [[0, 0, 0], [A, 0, 0], [0, A, 0], [A, A, 0], ...tip], draw: ({ at: to, polygon, print }) => {
      const face = (pts, l) => `<path d="${polygon(pts.map((p) => to(p)))}" fill="rgb(${tint(design.mat, l, print)})" stroke="${edgeOf(design.mat)}" stroke-width="${print ? .8 : 1.2}" stroke-linejoin="round"/>`;
      return face([[0, 0, 0], [A, 0, 0], [A, A, 0], [0, A, 0]], .8) + [0, 1, 2, 3].map((i) => face([...base[i], tip[i]], light[i])).join('');
    } });
    return tip;
  };
  const draw = {
    parts() {
      let x = 0;
      nets.forEach(([, n], i) => { flat(n, i ? design.lid : design.mat, x, `net${i}`); x += n.full + 14; });
      if (tall) s.dims.push({ from: [C - net.a, net.full, 0], to: [C + net.a, net.full, 0], out: [0, 1, 0], text: A });
      s.pad = [1.6, 1.4, 2.4, 1.8];
      s.alt = `Розгортка: ${nets.map(([t]) => t.toLowerCase()).join(' і ')}`;
    },
    ready() {
      if (tall) closed(true); else { petals(0); bow(s, [A / 2, A / 2, high(A) - 5], A * .2); }
      s.alt = `Готова коробочка «${design.title}», зав’язана червоною стрічкою`;
    },
    mark() {
      flat(net, design.mat, 0, 'net', { cut: false });
      const [u, v] = [net.a, net.a];
      steelRule(s, [C - u - 12, C - v - 18.5, T], A + 24);
      hold(s, [C + u, C - v, T], [.6, -.2, .9], [[0, 9, 2, '#22304a'], [12, 84, 7, '#d3281f']]);
      s.pad = [2, 2, 1.4, 1.4];
      s.alt = 'На картоні креслять розгортку коробочки';
    },
    score() {
      flat(net, design.mat, 0, 'net', { cut: false });
      steelRule(s, [C - net.a - 12, C + net.a - 18.5, T], A + 24);
      hold(s, [C + net.a * .4, C + net.a + .5, T], [.7, .5, .8], BONE);
      s.arrows.push({ path: [[C - net.a, C + net.a + 9, T], [C + net.a * .2, C + net.a + 9, T]] });
      s.label([C - net.a * .6, C + net.a, T], [-2.6, 3], 'спершу|згини');
      s.pad = [1.4, 1.6, 2.6, 2];
      s.alt = 'Лінії згину продавлюють уздовж лінійки, поки картон ще цілий';
    },
    cut() {
      flat(net, design.mat);
      const p = at(net.outline[1]), q = at(net.outline[0]);
      hold(s, [(p[0] + q[0]) / 2, p[1], T], [.5, -.3, .8], KNIFE);
      s.label(up(tall ? [-net.a - net.h * .4, net.a + 6] : [net.holes[3][0], net.holes[3][1]]), [-2, -4], tall ? 'клапан' : 'отвір|5 мм');
      s.pad = [3.4, 1.6, 1.4, 1.6];
      s.alt = 'Розгортку вирізано по зовнішній лінії';
    },
    fold() {
      if (tall) { box(A, H, design.mat, [0, 0, 0], { front: false }); s.arrows.push({ path: [[A / 2, A + H + 8, H * .3], [A / 2, A + 10, H * .9]] }); s.label([A / 2, A + H * .7, T], [-2.4, 2.4], 'стінку|вгору'); } else { petals(.45); s.arrows.push({ path: [[A + 26, A / 2, 26], [A * .82, A / 2, high(A) + 6]] }); }
      s.pad = [1.8, 1.6, 2.6, 2];
      s.alt = 'Стінки розгортки підіймають по продавлених згинах';
    },
    glue() {
      box(A, H, design.mat);
      const F = lidOf(cfg);
      s.add('lid-top', [-1, -1, H + 40], [A + 1, A + 1, H + 40 + F], 0, { mat: design.lid, fly: true });
      s.arrows.push({ path: [[A + 16, A / 2, H + 40], [A + 16, A / 2, H + 8]] });
      hold(s, [A + 6, A + 24, 4], [.9, -.1, .3], GLUE, 'glue');
      s.label([A, A * .9, H * .5], [3, -2], 'клапан|усередині');
      s.pad = [1.4, 3, 1.4, 1.4];
      s.alt = 'Клапани приклеєно зсередини, згори надягають кришку';
    },
    tie() { draw.ready(); s.pad = [1.6, 1.6, 1.6, 1.6]; s.alt = 'Коробочку зав’язують стрічкою'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (design) => (cfg) => {
  const tall = design.id === 'kryshka', { h } = design.nets(cfg)[0][1];
  return [
    { id: 'mark', stage: 'Розгортка', title: 'Накресли розгортку', text: [tall ? `Накресли посередині квадрат ${cfg.A} × ${cfg.A} мм. Від кожної сторони відклади назовні стінку ${h} мм, а на двох протилежних стінках додай клапани.` : `Накресли квадрат ${cfg.A} × ${cfg.A} мм. Від середини кожної сторони проведи назовні відрізок ${h} мм і з’єднай його кінець із кутами квадрата.`, tall ? `Кришка така сама, тільки квадрат ${cfg.A + GAP} мм, а стінки ${lidOf(cfg)} мм.` : 'За 7 мм від вершини кожного трикутника познач отвір.', 'Або обведи шаблон з останньої сторінки картки.'], checks: ['Кути квадрата прямі', tall ? 'Кришка на 2 мм ширша за дно' : 'Усі чотири трикутники однакові'], teacher: { text: 'Розгортку перевірено' } },
    { id: 'score', stage: 'Розгортка', title: 'Продави згини', text: ['Поклади лінійку вздовж кожного пунктиру й проведи кісточкою або порожньою ручкою з натиском. Роби це до вирізання: великий аркуш легше тримати.'], checks: ['Продавлено всі пунктирні лінії', 'Картон не прорізано'] },
    { id: 'cut', stage: 'Розгортка', title: 'Виріж', text: ['Прямі лінії ріж ножем уздовж металевої лінійки на килимку, у два-три легкі проходи. Кутики зручніше ножицями.', tall ? 'Клапани зріж навскіс, як на шаблоні: тоді вони не визиратимуть із кутів.' : 'Отвори 5 мм пробий діроколом або пробійником.'], warn: 'Пальці на лінійці тримай далі від краю. Лезо одразу ховай.', checks: ['Краї рівні', tall ? 'Усі клапани на місці' : 'Чотири отвори однакові'], teacher: { text: 'Робоче місце з ножем перевірено', first: true } },
    { id: 'fold', stage: 'Складання', title: 'Зігни по лініях', text: ['Загни всі стінки в один бік, продавленою лінією всередину згину. Кожен згин притисни кісточкою.', tall ? 'Склади коробочку без клею й перевір, чи сходяться кути.' : 'Зведи чотири вершини разом: отвори мають збігтися.'], checks: ['Кути сходяться без щілин'] },
    ...(tall ? [{ id: 'glue', stage: 'Складання', title: 'Склей кути', text: ['Намасти клапан тонким шаром, заведи за сусідню стінку зсередини й притисни на пів хвилини. По одному куту за раз.', 'Так само склей кришку й надягни її.'], checks: ['Кути прямі', 'Клею назовні не видно', 'Кришка сідає легко'] }] : []),
    { id: 'tie', stage: 'Оздоблення', title: tall ? 'Прикрась і зав’яжи' : 'Затягни стрічку', text: [tall ? 'Прикрась коробочку: штампом, аплікацією або малюнком. Обведи стрічкою навхрест і зав’яжи бант.' : 'Прикрась пелюстки знадвору. Протягни стрічку крізь чотири отвори по колу, поклади подарунок, затягни й зав’яжи бант.'], checks: ['Бант тримається й розв’язується', 'Поверхня чиста'] },
    finish('Оздоблення', 'Поклади всередину щось легке й обережно струсни: коробочка не має розкритися.'),
  ];
};

function drawing(design, cfg, width) {
  let y = 26, out = '';
  const nets = design.nets(cfg), widest = Math.max(...nets.map(([, n]) => n.full)), k = Math.min((width - 60) / widest, 2);
  for (const [title, n] of nets) {
    const c = n.full / 2, cx = 46 + widest * k / 2, x = (u) => cx + u * k, top = y, z = (v) => top + (c - v) * k;
    out += name(4, y - 12, title) + contour(n.outline.map(([u, v]) => [x(u), z(v)])) + n.folds.map(([p, q]) => line(x(p[0]), z(p[1]), x(q[0]), z(q[1]), 'hidden')).join('') + n.holes.map(([u, v]) => `<circle cx="${x(u)}" cy="${z(v)}" r="${2.5 * k}" fill="none" stroke="var(--ink)" stroke-width="1.4"/>`).join('')
      + along(z(n.a), z(-n.a), x(-c) - 14, x(-c) - 3, 2 * n.a) + along(z(c), z(n.a), x(-c) - 14, x(-n.a) - 3, n.h) + across(x(-c), x(c), z(-c) + 22, z(-c) + 3, n.full);
    y = z(-c) + 60;
  }
  return plan(width, y - 26, `Розгортка коробочки «${design.title}», дно ${cfg.A} мм`, out);
}

const pattern = (design, cfg) => [...design.nets(cfg).map(([title, n]) => { const c = n.full / 2, at = ([u, v]) => [u + c + 1, c - v + 1]; return sheet(n.full + 2, n.full + 2, trace(n.outline.map(at)) + n.folds.map((p) => trace(p.map(at), { close: false, width: .3, dash: '2 1.5' })).join('') + n.holes.map((p) => trace(disc(...at(p), 2.5, 16), { width: .3 })).join('') + `<text x="${c + 1}" y="${c + 3}" font-size="6" text-anchor="middle">${title}</text>`); }), ruler()];

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps: steps(d), scene: (name, cfg) => scene(d, name, cfg),
  parts: (cfg) => d.nets(cfg).map(([title, n]) => ({ name: title, count: 1, size: `${n.full} × ${n.full}` })),
  kit: (cfg) => [['Інструменти', ['олівець, лінійка, косинець', 'макетний ніж, металева лінійка, килимок', 'ножиці', 'кісточка для згинів або порожня ручка', ...(d.id === 'kryshka' ? [] : ['дірокол або пробійник 5 мм'])]], ['Матеріали', [`картон 250–300 г/м², аркушів А4: ${d.nets(cfg).length}`, ...(d.id === 'kryshka' ? ['клей ПВА або олівець'] : []), 'стрічка 6–10 мм, 70 см', 'папір, штампи або фломастери для оздоблення']]],
  drawing: (cfg, width) => drawing(d, cfg, width), pattern: (cfg) => pattern(d, cfg),
  advice: (cfg, sets) => ({ summary: `Картону А4 треба ${sets * d.nets(cfg).length} аркушів, стрічки ${dot(Math.ceil(sets * 7) / 10)} м.`, prepare: ['Надрукуйте картку: шаблони на останніх сторінках. Масштаб друку 100 %.', 'Картон 250–300 г/м². Годяться й коробки з-під печива чи взуття: тоді надрукований бік складають усередину.', 'Розгортку можна креслити, а можна обводити. Для 5 класу краще шаблон, для 7 — креслення за розмірами.', 'Запитайте наперед, що лежатиме в коробочці: від цього залежить розмір.'] }),
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'korobochka', tech: ['papir'], title: 'Подарункова коробочка', grade: '5–7 клас', material: 'картон, дві форми',
  theory: { mark: 'rozmichannia', score: 'papir', cut: 'papir', fold: 'papir', glue: 'skleiuvannia' },
  about: 'Плаский картон стає коробочкою: накреслити розгортку, продавити згини, скласти.',
  defaults: { design: '', A: 70, H: 45 },
  summary: ({ design, A, H }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'форму учні вибирають самі'}, дно ${A} мм, висота ${H} мм`,
  sizesNote: 'Висота стосується коробки з кришкою. Пірамідка рахується від дна.', sizes: [['A', 'Сторона дна'], ['H', 'Висота']], choices: [],
  looks: [['parts', 'Розгортка'], ['fold', 'Згини'], ['ready', 'Готова']], intro: ['parts', 'fold', 'ready'],
  cover: (cfg) => { const g = cfg.A * 1.35, s = together([[ready[0].scene('ready', cfg), 0, 0], [ready[1].scene('ready', cfg), g, -g * .45]]); s.alt = 'Дві коробочки зі стрічками: з кришкою й пірамідка'; return s; },
  validate: ({ A, H }) => (!(A >= 50 && A <= 70) ? 'Дно має бути від 50 до 70 мм, інакше розгортка не вміститься на аркуш А4.' : !(H >= 30 && H <= 60) ? 'Висота має бути від 30 до 60 мм.' : A + 2 * H > 184 ? 'Розгортка не вміститься на аркуш А4. Зменште дно або висоту.' : ''),
  criteria: [
    ['Креслення', 'розміри точні, кути прямі', 'похибка до 2 мм', 'стінки різні'],
    ['Згини', 'чіткі й рівні', 'один згин зламано', 'згини не по лінії'],
    ['Складання', 'кути сходяться, клею не видно', 'є щілина або слід клею', 'коробочка розходиться'],
    ['Оздоблення', 'охайне, пасує до подарунка', 'є дрібні огріхи', 'не закінчено'],
  ],
});
