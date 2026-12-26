// Виріб «Об’ємна листівка»: один аркуш, прорізи й згини, без клею всередині. Чотири дизайни.
//
// Коли листівку відкрито під прямим кутом, кожна сходинка — це коробочка біля згину:
//   { u, w, h, d, on } — середина, ширина, висота, виступ уперед; on — номер сходинки, на якій вона стоїть.
// На аркуші сходинка лежить від v = b + h до v = b - d (b — висота, на якій вона стоїть), а її ребро на b + h - d.
// Щоб прикраса не визирала із закритої листівки, виступ разом із висотою має бути меншим за сторінку.
//   W — ширина листівки. Висота сторінки з неї рахується сама.

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { BONE, GLUE, KNIFE, bar, finish, hold, loop, steelRule } from './dribnytsi.js';
import { across, along, contour, line, name, plan } from './plan.js';
import { curve, disc, rect } from './shapes.js';
import { ruler, sheet, trace, twin } from './shablon.js';

const BASE = 148, PAGE = .71;    // розміри в дизайнах записано для листівки 148 мм
const heart = (r, u = 0, v = 0) => twin([[0, .55], ...curve([[0, .55], [.3, .95], [.75, .95], [1, .5], [.75, -.1], [0, -.9]], 3).slice(1)]).map(([x, y]) => [u + x * r, v + y * r]);
const star = (r, u = 0, v = 0) => Array.from({ length: 10 }, (_, i) => { const t = (90 + i * 36) * Math.PI / 180, q = i % 2 ? r * .42 : r; return [u + q * Math.cos(t), v + q * Math.sin(t)]; });
const roof = (w, h, v) => [[-w / 2 - 3, v], [w / 2 + 3, v], [0, v + h]];

const designs = [
  {
    id: 'tort', title: 'Торт', facts: 'День народження, три яруси', mat: 'cream', cover: 'pink',
    about: 'Триярусний торт зі свічками виростає, щойно листівку відкрити. Кожен ярус стоїть на попередньому.',
    boxes: [{ u: 0, w: 96, h: 26, d: 46 }, { u: 0, w: 66, h: 24, d: 32, on: 0 }, { u: 0, w: 36, h: 20, d: 18, on: 1 }],
    // Прикраси клеять на передню стінку сходинки: точки від середини її нижнього краю
    decor: [
      [0, 'pink', bar(92, 22, 0, 2)], [1, 'yellow', bar(62, 20, 0, 2)], [2, 'pink', bar(32, 16, 0, 2)],
      ...[-10, 0, 10].flatMap((u) => [[2, 'sky', bar(3, 9, u, 19)], [2, 'red', [[u - 2, 28], [u + 2, 28], [u, 33]]]]),
      ...[-34, -17, 0, 17, 34].map((u) => [0, 'red', disc(u, 13, 3.6, 12)]), ...[-20, 0, 20].map((u) => [1, 'white', disc(u, 12, 3.4, 12)]),
    ],
  },
  {
    id: 'yalynka', title: 'Ялинка', facts: 'Новий рік і Різдво', mat: 'white', cover: 'red',
    about: 'Ялинка з трьох ярусів і зірка на верхівці. Прикраси можна вирізати діроколом.',
    boxes: [{ u: 0, w: 92, h: 24, d: 44 }, { u: 0, w: 64, h: 24, d: 30, on: 0 }, { u: 0, w: 36, h: 23, d: 16, on: 1 }],
    decor: [
      ...[[90, 24], [62, 24], [34, 23]].map(([w, h], n) => [n, 'green', [[-w / 2, 0], [w / 2, 0], [w * .3, h], [-w * .3, h]]]),
      [2, 'yellow', star(8.5, 0, 24)],
      ...[[0, -28, 8], [0, 0, 11], [0, 27, 7], [1, -15, 12], [1, 14, 7], [2, 0, 8]].map(([n, u, v], i) => [n, i % 2 ? 'yellow' : 'red', disc(u, v, 3.2, 12)]),
    ],
  },
  {
    id: 'sertse', title: 'Серця', facts: 'Для мами, друга чи подруги', mat: 'white', cover: 'red',
    about: 'Серця стоять на вузьких сходинках і ніби висять у повітрі. Прорізів найменше, тому починати найлегше з неї.',
    boxes: [{ u: 0, w: 24, h: 34, d: 32 }, { u: -48, w: 14, h: 22, d: 26 }, { u: 48, w: 14, h: 22, d: 26 }],
    decor: [[0, 'red', heart(27, 0, 42)], [1, 'pink', heart(16, 0, 26)], [2, 'pink', heart(16, 0, 26)]],
  },
  {
    id: 'misto', title: 'Будиночки', facts: 'Новосілля, вітання з села чи міста', mat: 'sky', cover: 'kraft',
    about: 'Вуличка з трьох будиночків різної висоти. Вікна світяться, якщо підклеїти жовтий папір.',
    boxes: [{ u: -44, w: 36, h: 50, d: 30 }, { u: 0, w: 38, h: 34, d: 42 }, { u: 44, w: 34, h: 60, d: 24 }],
    decor: [
      ...[[36, 50, 'cream'], [38, 34, 'pink'], [34, 60, 'cream']].flatMap(([w, h, mat], n) => [[n, mat, bar(w - 4, h - 3, 0, 1)], [n, 'red', roof(w, 15, h - 2)], [n, 'brown', bar(8, 14, n === 1 ? -9 : 0, 1)]]),
      ...[[0, -8, 32], [0, 8, 32], [1, 8, 14], [2, -8, 24], [2, 8, 24], [2, -8, 42], [2, 8, 42]].map(([n, u, v]) => [n, 'yellow', bar(8, 9, u, v)]),
    ],
  },
];

/** Розміри для ширини W: сходинки з висотою b, на якій вони стоять, і прикраси. */
function model({ boxes, decor }, W) {
  const k = W / BASE, out = [];
  for (const { u, w, h, d, on } of boxes) {
    const [q, r, t] = [w, h, d].map((v) => Math.round(v * k)), b = on == null ? 0 : out[on].b + out[on].h;
    out.push({ u: Math.round(u * k), w: q, h: r, d: t, b, top: b + r, low: b - t, edge: b + r - t });
  }
  return { k, W, H: Math.round(W * PAGE), boxes: out, decor: decor.map(([n, mat, shape]) => ({ n, mat, shape: shape.map(([u, v]) => [u * k, v * k]) })) };
}

function scene(design, name, cfg) {
  const m = model(design, cfg.W), { W, H, boxes, decor } = m, s = createScene(), Z = .8;
  const on = ([u, v]) => [u + W / 2, H - v], up = (p) => [...on(p), Z];
  const cuts = boxes.flatMap(({ u, w, top, low }) => [-1, 1].map((way) => [[u + way * w / 2, top], [u + way * w / 2, low]]));
  const folds = boxes.flatMap(({ u, w, top, low, edge }) => [top, edge, low].map((v) => [[u - w / 2, v], [u + w / 2, v]]));
  // Середній згин уривається там, де його перетинають сходинки
  const gaps = boxes.filter((b) => !b.b).map((b) => [b.u - b.w / 2, b.u + b.w / 2]).sort((a, b) => a[0] - b[0]);
  const middle = [-W / 2, ...gaps.flat(), W / 2].reduce((list, u, i, all) => (i % 2 ? [...list, [[all[i - 1], 0], [u, 0]]] : list), []);
  const flat = ({ cut = 0, fold = true } = {}) => s.slab('page', rect(W, 2 * H), 0, Z, 2, {
    mat: design.mat, over: [
      ...(fold ? [...folds, ...middle].map((path) => ({ path: path.map(up), stroke: '#22304a', width: .8, dash: [4, 3] })) : []),
      ...cuts.map((path, i) => ({ path: path.map(up), stroke: i < cut ? '#d3281f' : '#22304a', width: i < cut ? 1.6 : .7 })),
    ],
  });
  /** Відкрита листівка: glued — скільки прикрас уже на місці. */
  const open = ({ glued = decor.length, cover = true } = {}) => {
    if (cover) { s.slab('cover-back', rect(W, H).map(([u, v]) => [u, v]), -2, -1, 1, { mat: design.cover }); s.slab('cover-floor', rect(W, H).map(([u, v]) => [u, v - 1]), -2, -1, 2, { mat: design.cover }); }
    s.slab('back', rect(W, H), -1, 0, 1, { mat: design.mat });
    s.slab('floor', rect(W, H), -1, 0, 2, { mat: design.mat });
    boxes.forEach((b, i) => s.add(`box${i}`, [W / 2 + b.u - b.w / 2, 0, b.b], [W / 2 + b.u + b.w / 2, b.d, b.top], 0, { mat: design.mat }));
    decor.slice(0, glued).forEach((q, i) => { const b = boxes[q.n], near = b.d + .1 + .5 * decor.slice(0, i).filter((o) => o.n === q.n).length; s.slab(`decor${i}`, q.shape.map(([u, v]) => [W / 2 + b.u + u, b.b + v]), near, near + .5, 1, { mat: q.mat }); });
    s.ground = -2;
  };
  const draw = {
    parts() {
      flat({ cut: cuts.length });
      s.dims.push({ from: [0, 2 * H, 0], to: [W, 2 * H, 0], out: [0, 1, 0], text: W }, { from: [W, 2 * H, 0], to: [W, 0, 0], out: [1, 0, 0], text: 2 * H });
      s.label(up([boxes[0].u - boxes[0].w / 2, (boxes[0].top + boxes[0].low) / 2]), [-3, -3], 'червоне|різати');
      s.pad = [1.4, 3, 3, 2.4];
      s.alt = `Розгортка листівки «${design.title}»: прорізи червоні, згини пунктирні`;
    },
    ready() { open(); s.alt = `Відкрита листівка «${design.title}», фігури стоять на сходинках`; },
    mark() {
      flat();
      steelRule(s, [W * .08, H + 1, Z], W * .84);
      hold(s, up([W * .28, 0]), [.6, -.2, .9], [[0, 9, 2, '#22304a'], [12, 84, 7, '#d3281f']]);
      s.pad = [2, 1.4, 1.4, 1.4];
      s.alt = 'На аркуш під лінійку переносять лінії прорізів і згинів';
    },
    score() {
      flat();
      const b = boxes[0], y = on([0, b.low])[1];
      steelRule(s, [W / 2 + b.u - b.w / 2 - 14, y - 19, Z], b.w + 34);
      hold(s, [W / 2 + b.u + b.w * .2, y + .5, Z], [.7, .5, .8], BONE);
      s.arrows.push({ path: [[W / 2 + b.u - b.w * .4, y + 12, Z], [W / 2 + b.u + b.w * .1, y + 12, Z]] });
      s.label([W / 2 + b.u - b.w * .3, y, Z], [-2.4, 3], 'продави,|не розріж');
      s.pad = [1.6, 1.6, 2.4, 1.6];
      s.alt = 'Лінію згину продавлюють уздовж лінійки тупим кінчиком';
    },
    cut() {
      s.slab('mat', [[-22, -16], [W + 22, -16], [W + 22, 2 * H + 16], [-22, 2 * H + 16]], -3, 0, 2, { mat: 'green' });
      flat({ cut: 1 });
      const [a, b] = cuts[1].map(on);
      steelRule(s, [a[0] - 19, a[1] - 14, Z], b[1] - a[1] + 28, 1);
      s.lines.push({ path: [[...a, Z + .2], [a[0], a[1] + (b[1] - a[1]) * .6, Z + .2]], kind: 'cut', width: 2.8 });
      hold(s, [a[0], a[1] + (b[1] - a[1]) * .6, Z], [.5, .5, .8], KNIFE);
      s.label([W + 8, 2 * H * .3, 0], [1, -3], 'килимок');
      s.ground = -3;
      s.pad = [2, 2, 1.4, 1.4];
      s.alt = 'Прорізи роблять макетним ножем уздовж металевої лінійки на килимку';
    },
    fold() {
      open({ glued: 0, cover: false });
      const b = boxes[0];
      s.arrows.push({ path: [[W / 2 + b.u, b.d + 4, b.h * .5], [W / 2 + b.u, b.d + 38, b.h * .5]] });
      s.label([W / 2 + b.u + b.w * .3, b.d, b.h], [3, 3.6], 'ребро|до себе');
      s.label([W * .06, 0, H * .5], [-1.2, -3], 'згин сторінки|від себе');
      s.pad = [3, 2.4, 2, 2];
      s.alt = 'Листівку відкрито під прямим кутом, сходинки виштовхнуто вперед';
    },
    decor() {
      const n = Math.ceil(decor.length / 2), q = decor[n - 1], b = boxes[q.n], mid = q.shape.reduce((a, p) => [a[0] + p[0] / q.shape.length, a[1] + p[1] / q.shape.length], [0, 0]), x = W / 2 + b.u + mid[0], z = b.b + mid[1];
      open({ glued: n - 1, cover: false });
      s.slab('next', q.shape.map(([u, v]) => [W / 2 + b.u + u, b.b + v]), b.d + 34, b.d + 34.6, 1, { mat: q.mat, fly: true });
      s.arrows.push({ path: [[x, b.d + 32, z], [x, b.d + 6, z]] });
      hold(s, [W + 30, H * .75, 10], [.1, -.9, .5], GLUE, 'glue');
      s.pad = [1.4, 1.4, 1.6, 1.4];
      s.alt = 'На передні стінки сходинок клеять деталі з кольорового паперу';
    },
    cover() {
      open({ cover: false });
      s.slab('cover-back', rect(W + 4, H + 2).map(([u, v]) => [u - 2, v]), -44, -43, 1, { mat: design.cover, fly: true });
      s.slab('cover-floor', rect(W + 4, H + 2).map(([u, v]) => [u - 2, v]), -30, -29, 2, { mat: design.cover, fly: true });
      s.arrows.push({ path: [[W + 14, 10, -26], [W + 14, 10, -3]] });
      s.ground = -30;
      s.label([W * .8, H, -29], [2, 2], 'обкладинка');
      s.pad = [1.4, 2, 2.4, 1.4];
      s.alt = 'Знизу й ззаду листівку підклеюють до обкладинки, що закриває прорізи';
    },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (cfg) => {
  const H = Math.round(cfg.W * PAGE);
  return [
    { id: 'mark', stage: 'Аркуш', title: 'Перенеси лінії', text: [`Відріж аркуш ${cfg.W} × ${2 * H} мм. Поклади під надрукований шаблон і познач кінці всіх ліній, легко проколовши їх голкою або шилом.`, 'З’єднай проколи тонким олівцем із вивороту. Без принтера перенеси розміри з вкладки «Креслення».'], checks: ['Лівий і правий бік однакові', 'Лінії тонкі, без натиску'] },
    { id: 'score', stage: 'Аркуш', title: 'Продави згини', text: ['Поклади лінійку вздовж пунктиру й проведи кісточкою, порожньою ручкою або тупим боком ножиць. Це називають бігуванням: папір потім згинається рівно, без зламів.', 'Середній згин продавлюй лише там, де його не перетинають сходинки.'], checks: ['Кожен згин продавлено', 'Папір ніде не прорізано'] },
    { id: 'cut', stage: 'Аркуш', title: 'Зроби прорізи', text: ['Поклади аркуш на килимок. Ріж лише суцільні лінії вздовж металевої лінійки, ножем на себе, у два легкі проходи.', 'Починай і закінчуй точно в кутах: довший проріз видно, а коротший не дасть скласти.'], warn: 'Пальці на лінійці тримай далі від краю, другу руку не клади перед ножем. Лезо одразу ховай.', checks: ['Прорізи закінчуються точно на згинах', 'Нічого зайвого не розрізано'], teacher: { text: 'Робоче місце з ножем перевірено', first: true } },
    { id: 'fold', stage: 'Аркуш', title: 'Склади сходинки', text: ['Зігни аркуш навпіл від себе й відкрий під прямим кутом. Пальцем із вивороту виштовхни кожну сходинку вперед, від нижньої до верхньої.', 'Обережно закрий листівку до кінця й проведи по згинах кісточкою. Відкрий знову: сходинки мають стати самі.'], checks: ['Листівка закривається повністю', 'Сходинки стоять рівно'] },
    { id: 'decor', stage: 'Оздоблення', title: 'Наклей фігури', text: ['Виріж деталі з кольорового паперу за шаблоном або придумай свої. Клей олівцем лише на передні стінки сходинок.', 'Після кожної деталі закривай листівку: нічого не має визирати з країв і чіплятися за згин.'], checks: ['Згини не заклеєно', 'Із закритої листівки нічого не видно'] },
    { id: 'cover', stage: 'Оздоблення', title: 'Приклей обкладинку', text: [`Обкладинку ${cfg.W + 4} × ${2 * H + 4} мм зігни навпіл. Намасти клеєм одну половину листівки з вивороту, але не сходинки, приклади згин до згину. Потім другу.`, 'Закрий і поклади під книжку на 10 хвилин. Напиши привітання.'], checks: ['Згини збіглися', 'Сходинки не прилипли до обкладинки'] },
    finish('Оздоблення', 'Відкрий і закрий листівку п’ять разів: усе має рухатися вільно.'),
  ];
};

function drawing(design, cfg, width) {
  const m = model(design, cfg.W), { W, H, boxes } = m, left = 40, k = Math.min((width - left - 46) / W, 2.2), top = 26, x = (u) => left + (u + W / 2) * k, y = (v) => top + (H - v) * k, right = x(W / 2), side = boxes.at(-1), first = boxes[0];
  const body = boxes.map(({ u, w, top: t, low, edge }) => [-1, 1].map((q) => line(x(u + q * w / 2), y(t), x(u + q * w / 2), y(low), 'cut')).join('') + [t, edge, low].map((v) => line(x(u - w / 2), y(v), x(u + w / 2), y(v), 'hidden')).join('')).join('');
  return plan(width, y(-H) + 58, `Розгортка листівки ${W} на ${2 * H} мм`, name(left, 14, 'Червоне різати, пунктир згинати') + contour(rect(W, 2 * H).map(([u, v]) => [x(u - W / 2), y(v - H)])) + body
    + line(x(-W / 2), y(0), x(Math.min(...boxes.filter((b) => !b.b).map((b) => b.u - b.w / 2))), y(0), 'hidden') + line(x(Math.max(...boxes.filter((b) => !b.b).map((b) => b.u + b.w / 2))), y(0), right, y(0), 'hidden')
    + along(y(H), y(0), left - 16, left - 3, H) + along(y(0), y(-H), left - 16, left - 3, H)
    + along(y(side.top), y(0), right + 18, x(side.u + side.w / 2) + 3, side.top) + along(y(0), y(first.low), right + 18, x(first.u + first.w / 2) + 3, first.d)
    + across(x(first.u - first.w / 2), x(first.u + first.w / 2), y(-H) + 22, y(first.low) + 3, first.w) + across(x(-W / 2), right, y(-H) + 46, y(-H) + 3, W));
}

function pattern(design, cfg) {
  const m = model(design, cfg.W), { W, H, boxes, decor } = m, at = ([u, v]) => [u + W / 2 + 1, H - v + 1], open = { close: false };
  const page = sheet(W + 2, 2 * H + 2, trace(rect(W, 2 * H).map(([u, v]) => [u + 1, v + 1])) + boxes.map(({ u, w, top, low, edge }) => [-1, 1].map((q) => trace([[u + q * w / 2, top], [u + q * w / 2, low]].map(at), { ...open, width: .6 })).join('')
    + [top, edge, low].map((v) => trace([[u - w / 2, v], [u + w / 2, v]].map(at), { ...open, width: .3, dash: '2 1.5' })).join('')).join('') + trace([[-W / 2, 0], [-W / 2 + 12, 0]].map(at), { ...open, width: .3, dash: '2 1.5' }) + trace([[W / 2 - 12, 0], [W / 2, 0]].map(at), { ...open, width: .3, dash: '2 1.5' }));
  const seen = new Map();
  for (const { shape } of decor) { const us = shape.map((p) => p[0]), vs = shape.map((p) => p[1]), u0 = Math.min(...us), v1 = Math.max(...vs), w = Math.max(...us) - u0, h = v1 - Math.min(...vs), key = [w, h, shape.length].map((v) => v.toFixed(1)).join(); if (seen.has(key)) seen.get(key).n++; else seen.set(key, { n: 1, w, h, shape: shape.map(([u, v]) => [u - u0 + 1, v1 - v + 1]) }); }
  return [page, ...[...seen.values()].map(({ n, w, h, shape }) => sheet(Math.max(12, Math.ceil(w + 2)), Math.ceil(h + 8), trace(shape, { width: .4 }) + `<text x="1" y="${(h + 6.4).toFixed(1)}" font-size="3.6">${n} шт.</text>`)), ruler()];
}

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps, scene: (name, cfg) => scene(d, name, cfg),
  parts: (cfg) => { const H = Math.round(cfg.W * PAGE); return [{ name: 'Аркуш зі сходинками', count: 1, size: `${cfg.W} × ${2 * H}` }, { name: 'Обкладинка', count: 1, size: `${cfg.W + 4} × ${2 * H + 4}` }]; },
  kit: () => [['Інструменти', ['макетний ніж і металева лінійка', 'килимок для різання', 'кісточка для згинів або порожня ручка', 'олівець, голка або шило', 'ножиці']], ['Матеріали', ['надрукований шаблон', 'папір 160–200 г/м², 2 аркуші А4 різного кольору', 'обрізки кольорового паперу', 'клей-олівець']]],
  drawing: (cfg, width) => drawing(d, cfg, width), pattern: (cfg) => pattern(d, cfg),
  advice: (cfg, sets) => ({
    summary: `Щільного паперу А4 треба ${sets * 2} аркушів, клею-олівця один на чотирьох учнів, ножів і килимків ${Math.ceil(sets / 2)}, якщо працювати парами.`,
    prepare: ['Надрукуйте картку: шаблон на останній сторінці. У вікні друку поставте масштаб 100 %.', 'Папір потрібен 160–200 г/м². Тонший сходинок не втримає, товстий картон ламається на згині.', 'Для молодших ножі можна замінити ножицями: скласти аркуш навпіл і надрізати від згину. Так роблять сходинки, у яких висота дорівнює виступу.', 'Зробіть один зразок самі: учням легше зрозуміти, куди гнути, коли вони бачать готову листівку.'],
  }),
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'lystivka', tech: ['papir'], title: 'Об’ємна листівка', grade: '5–7 клас', material: 'папір, чотири дизайни',
  theory: { mark: 'rozmichannia', score: 'papir', cut: 'papir', fold: 'papir', cover: 'skleiuvannia' },
  about: 'Відкриваєш, і фігура встає сама. Уся хитрість в одному аркуші: кілька прорізів і згини у правильний бік.',
  defaults: { design: '', W: 148 },
  summary: ({ design, W }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'дизайн учні вибирають самі'}, ширина ${W} мм`,
  sizesNote: 'За ширини 148 мм закрита листівка вміщується у звичайний конверт C5.', sizes: [['W', 'Ширина листівки']], choices: [],
  looks: [['parts', 'Розгортка'], ['fold', 'Сходинки'], ['ready', 'Готова']], intro: ['parts', 'fold', 'ready'],
  cover: (cfg) => { const g = cfg.W * 1.12, s = together([[ready[0].scene('ready', cfg), 0, 0], [ready[1].scene('ready', cfg), g, -g * .62]]); s.alt = 'Дві відкриті листівки: торт і ялинка'; return s; },
  validate: ({ W }) => (W >= 120 && W <= 175 ? '' : 'Ширина має бути від 120 до 175 мм: на вужчій сходинки задрібні, а ширша не вміститься на аркуш А4.'),
  criteria: [
    ['Прорізи', 'рівні, точно до згину', 'один трохи довший', 'папір порвано або прорізано зайве'],
    ['Згини', 'чіткі, листівка закривається повністю', 'один згин пішов убік', 'сходинки не складаються'],
    ['Оздоблення', 'деталі рівні, наклеєні охайно', 'є сліди клею', 'деталі визирають або відпадають'],
    ['Задум', 'є своя ідея й привітання', 'зроблено точно за зразком', 'роботу не закінчено'],
  ],
});
