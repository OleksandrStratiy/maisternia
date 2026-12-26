// Виріб «Органайзер»: фанерна коробочка для ручок. Два дизайни: проста й із відділами.
//
// Довга сторона вздовж x, висота вздовж z. Розміри в міліметрах:
//   L, W — довжина й ширина зовні, H — висота стінки (дно приклеєне знизу й додає свою товщину), P — фанера

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { burner, cylinder } from '../draw.js';
import { sander, handsaw, benchClamp, vise, rag } from './tools.js';
import { across, along, box, line, name, plan } from './plan.js';
import { dot, five, rect } from './shapes.js';
import { KERF, OILED, SAW, CLAMP, DRY, RAGS, pencil } from './servetnytsia/shared.js';
import { BURNT, HOT, kite, spin } from './shablon.js';

const PLY = { mat: 'ply', layers: 5 }, NAIL = 20;

function marks({ L, W, H, P }) {
  const inner = W - 2 * P, low = five(H * .75), long = L - 2 * P, cross = Math.round(long * .36);      // перегородки: висота, довжина довгої, де стоїть коротка
  return { inner, low, long, half: low / 2, cross, rows: [2 * L + KERF, L + 2 * inner + 2 * KERF, long + inner + KERF] };
}
/** Аркуш фанери, на якому вміщуються всі деталі. */
const plate = (cfg, divided) => { const m = marks(cfg); return [Math.max(...m.rows.slice(0, divided ? 3 : 2)), cfg.H + Math.max(cfg.H, cfg.W) + KERF + (divided ? m.low + KERF : 0)].map((v) => Math.ceil((v + 6) / 10) * 10); };

/** Смужка ромбів на передній стінці. */
const ornament = ({ L, H }) => {
  const r = Math.min(H * .16, 16), n = Math.max(1, Math.floor((L - 30) / (r * 2.3))), y = H * .52, loop = (points, x) => [...points, points[0]].map(([u, v]) => [x + u, y + v]);
  return [[[12, y - r * 1.5], [L - 12, y - r * 1.5]], [[12, y + r * 1.5], [L - 12, y + r * 1.5]], ...Array.from({ length: n }, (_, i) => L / 2 + (i - (n - 1) / 2) * r * 2.3)
    .flatMap((x) => [loop([[0, r], [r, 0], [0, -r], [-r, 0]], x), ...[45, 135, 225, 315].map((deg) => loop(spin(kite(0, r * .55, r * .3, r * .14), deg), x))])];
};

function scene(divided, name, cfg) {
  const { L, W, H, P } = cfg, m = marks(cfg), { inner, low, long, half, cross } = m, s = createScene(), { lines, arrows, dims } = s, mid = W / 2;
  const text = (item, face, words, size = 26) => { const at = item.a.map((v, i) => (v + item.b[i]) / 2); at[face] = item.b[face]; item.notes.push({ face, at, lines: [].concat(words), size, width: (item.b[0] - item.a[0]) * .84 }); return item; };
  const heads = (face) => (face === 1 ? [P / 2, L - P / 2].flatMap((x) => [.2, .8].map((k) => [1, x, 0, H * k])) : []);
  const burnt = (y, z, n = 1e3) => ornament(cfg).map((path, i) => ({ path: path.map(([u, v]) => [u, y, z + v]), ...(i < n ? { stroke: BURNT, width: 1.4 } : { stroke: '#6b5a4a', width: .6 }) }));

  /** Стінки на висоті z; out — на скільки їх відсунуто. */
  const walls = (look, { z = 0, out = 0, over = [], nails = false } = {}) => {
    s.slab('back', rect(L, H).map(([u, v]) => [u, v + z]), -out, P - out, 1, { ...look, grain: 0 });
    s.add('left', [-out, P, z], [P - out, W - P, z + H], 1, look);
    s.add('right', [L - P + out, P, z], [L + out, W - P, z + H], 1, look);
    s.slab('front', rect(L, H).map(([u, v]) => [u, v + z]), W - P + out, W + out, 1, { ...look, grain: 0, over });
    if (nails) for (const [, x, , q] of heads(1)) s.items.at(-1).over.push({ path: Array.from({ length: 10 }, (_, i) => [x + 1.3 * Math.cos(i * .628), W + out, z + q + 1.3 * Math.sin(i * .628)]), fill: '#46546d' });
  };
  const bottom = (z, look) => s.slab('bottom', rect(L, W), z, z + P, 2, { ...look, grain: 0 });
  /** Довга перегородка стоїть уздовж x, паз згори до середини. */
  const lengthwise = (z, look, y = mid - P / 2) => s.slab('long', [[0, 0], [long, 0], [long, low], [cross + P, low], [cross + P, half], [cross, half], [cross, low], [0, low]].map(([u, v]) => [u + P, v + z]), y, y + P, 1, { ...look, grain: 0, split: true });
  /** Коротка поперек, паз знизу. Складена, вона обходить довгу. */
  const crosswise = (z, look, inPlace = true) => {
    const x = P + cross, parts = inPlace ? [['cross0', P, mid - P / 2, 0], ['cross1', mid + P / 2, W - P, 0], ['crossmid', mid - P / 2, mid + P / 2, half]] : [['cross', P, W - P, 0]];
    for (const [id, y0, y1, from] of parts) s.add(id, [x, y0, z + from], [x + P, y1, z + low], 1, { ...look, decals: inPlace ? [] : [{ face: 0, a: [0, mid - P / 2, z], b: [0, mid + P / 2, z + half], fill: 'var(--field)', stroke: '#7a5a2c' }] });
  };
  const whole = (look, over = []) => { bottom(0, look); walls(look, { z: P, over }); if (divided) { lengthwise(P, look); crosswise(P, look); } };
  const pen = (x, y, high, tones, tip) => s.add(`pen${x}`, [x - 4, y - 4, P + .1], [x + 4, y + 4, P + high], 2, { draw: (tools) => {
    const c = tools.at([x, y, P + high + 14]), r = 3.6 * 1.2247 * tools.k, b = tools.at([x, y, P + high]);
    return cylinder([x, y], P, P + high, 3.6, tones)(tools) + `<path d="M${b[0] - r} ${b[1]}L${c[0]} ${c[1]}L${b[0] + r} ${b[1]}Z" fill="${tools.print ? '#fff' : '#f3d9ae'}" stroke="${tools.print ? '#000' : tones[3]}" stroke-width="1"/><circle cx="${c[0]}" cy="${c[1] + 1}" r="${Math.max(1, tools.k)}" fill="${tip}"/>`;
  } });
  const RED = ['#e2453a', '#b02a20', '#f2867d', '#5e1f12'], GREEN = ['#43a56c', '#2c7a4c', '#7fcf9f', '#14402a'], YELLOW = ['#ffd24d', '#d9a520', '#ffe694', '#6b4d05'];
  const hammer = ([x, y, z]) => {
    s.add('head', [x - 9, y - 6, z + 10], [x + 9, y + 32, z + 26], 1, { mat: 'steel', fly: true });
    s.add('grip', [x + 9.1, y + 8, z + 13], [x + 104, y + 18, z + 23], 0, { mat: 'block', fly: true });
  };
  const stand = -14;

  const draw = {
    parts() {
      const gap = 14, flat = (id, w, h, x, y, words, extra) => text(s.slab(id, rect(w, h).map(([u, v]) => [u + x, v + y]), 0, P, 2, { ...PLY, grain: 0, ...extra }), 2, words, 22);
      flat('back', L, H, 0, 0, ['стінка', `${L} × ${H}`]);
      flat('front', L, H, 0, H + gap, ['стінка', `${L} × ${H}`]);
      flat('left', inner, H, L + gap, 0, ['бік', `${inner} × ${H}`]);
      flat('right', inner, H, L + gap, H + gap, ['бік', `${inner} × ${H}`]);
      flat('bottom', L, W, 0, 2 * (H + gap), ['дно', `${L} × ${W}`]);
      if (divided) {
        const x = L + inner + 2 * gap;
        s.slab('long', [[0, 0], [long, 0], [long, low], [cross + P, low], [cross + P, half], [cross, half], [cross, low], [0, low]].map(([u, v]) => [u + x, low - v]), 0, P, 2, { ...PLY, grain: 0, split: true });
        s.slab('cross', [[0, 0], [inner / 2 - P / 2, 0], [inner / 2 - P / 2, half], [inner / 2 + P / 2, half], [inner / 2 + P / 2, 0], [inner, 0], [inner, low], [0, low]].map(([u, v]) => [u + x, 2 * low + gap - v]), 0, P, 2, { ...PLY, grain: 0, split: true });
        s.label([x + long * .7, low * .5, P], [1.4, -3], 'перегородки|з пазами');
      }
      s.pad = [divided ? 2.6 : 1.4, divided ? 3 : 1.2, 1.4, 1.2];
      s.alt = `Деталі органайзера з фанери: чотири стінки, дно${divided ? ' і дві перегородки з пазами' : ''}`;
    },
    apart() {
      bottom(-46, OILED);
      walls(OILED, { out: 30 });
      if (divided) { lengthwise(H + 26, OILED); crosswise(H + 26 + half + 26, OILED, false); }
      arrows.push({ path: [[L / 2, W + 78, H / 2], [L / 2, W + 44, H / 2]] }, { path: [[L + 82, mid, H / 2], [L + 46, mid, H / 2]] });
      s.label([L * .3, W * .9, -46 + P], [-4, 3], 'дно');
      if (divided) s.label([P + cross + P, mid, H + 60 + half], [5, -2.4], 'паз у паз');
      s.ground = -46;
      s.pad = [1.6, 3, 2, 2];
      s.alt = 'Органайзер розібрано: стінки розсунуто, дно під ними' + (divided ? ', перегородки над коробочкою' : '');
    },
    ready() {
      whole(OILED, burnt(W, P));
      const x = P + cross * .5, x2 = P + cross + P + (long - cross) * .4, y = divided ? P + (inner / 2 - P / 2) / 2 : mid;
      pen(x, y, H + 34, RED, '#8a1f16');
      pen(x2, y, H + 46, GREEN, '#14402a');
      pen(x2 + 14, y + 3, H + 26, YELLOW, '#22304a');
      if (divided) s.add('ruler', [P + cross + P + 12, W - P - (inner / 2) * .5, P + .2], [P + cross + P + 40, W - P - (inner / 2) * .5 + 2, H + 52], 2, { mat: 'yellow', decals: Array.from({ length: 9 }, (_, i) => ({ face: 1, a: [P + cross + P + 12, 0, H + 44 - i * 7], b: [P + cross + P + (i % 2 ? 18 : 23), 0, H + 45 - i * 7], fill: '#6b4d05' })) });
      s.pad = [3, 1.2, 1.2, 1.2];
      s.alt = `Готовий органайзер${divided ? ' із чотирма відділами' : ''}, у ньому олівці, на передній стінці випалено ромби`;
    },

    mark() {
      const [a, b] = plate(cfg, divided), y2 = H + KERF, y3 = y2 + Math.max(H, W) + KERF, put = [[0, 0, L, H, 'стінка'], [L + KERF, 0, L, H, 'стінка'], [0, y2, L, W, 'дно'], [L + KERF, y2, inner, H, 'бік'], [L + inner + 2 * KERF, y2, inner, H, 'бік'],
        ...(divided ? [[0, y3, long, low, 'перегородка'], [long + KERF, y3, inner, low, 'коротка']] : [])];
      const all = s.slab('sheet', rect(a, b), 0, P, 2, { ...PLY, grain: 0 });
      for (const [x, y, w, h, words] of put) {
        lines.push({ path: [...rect(w, h), [0, 0]].map(([u, v]) => [x + u + 2, y + v + 2, P]), ...pencil });
        all.notes.push({ face: 2, at: [x + w / 2, y + h / 2, P], lines: [words], size: 32, width: w * .8 });
      }
      dims.push({ from: [0, b, 0], to: [a, b, 0], out: [0, 1, 0], text: a }, { from: [a, b, 0], to: [a, 0, 0], out: [1, 0, 0], text: b });
      s.pad = [1.4, 4, 3.2, 3];
      s.alt = 'На аркуші фанери накреслено всі деталі, між ними лишено місце на пропил';
    },
    cut() {
      s.slab('piece', rect(L - .8, H), 0, P, 2, { ...PLY, grain: 0 });
      s.slab('rest', rect(L * .8, H).map(([u, v]) => [u + L + .8, v]), 0, P, 2, { ...PLY, grain: 0 });
      benchClamp(s, { edge: L - 10, long: H, mid: H / 2, top: P, foot: 40 });
      handsaw(s, { x: L, to: H, z: P * .3, top: P + 62 });
      lines.push({ path: [[L, H, P], [L, H, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[L, -14, P + 78], [L, H * .7, P + 78]], both: true });
      s.label([L, H, 2], [1.4, 3.6], 'пропил поруч|із лінією');
      s.ground = -28;
      s.pad = [1.6, 1.2, 2.6, 1.8];
      s.alt = 'Фанеру притиснуто до верстака, деталь відпилюють ножівкою з дрібним зубом';
    },
    inside() {
      for (const [i, id] of ['back', 'front'].entries()) s.slab(id, rect(L, H).map(([u, v]) => [u, v + i * (H + 14)]), 0, P, 2, { ...PLY, grain: 0 });
      sander(s, L * .3, H * .3, P, 62, 42);
      const y = H * .3 + 21;
      arrows.push({ path: [[L * .3 + 66, y, P], [L - 6, y, P]], dark: true }, { path: [[L * .3 - 4, y, P], [6, y, P]], dark: true });
      s.label([L - 10, y, P], [2, -3.6], 'уздовж|волокон');
      s.pad = [2, 3.6, 1.4, 1.4];
      s.alt = 'Внутрішній бік стінок шліфують до складання';
    },
    slots() {
      const x = P + cross + 1;
      lengthwise(0, PLY, 0);
      vise(s, P + cross - 66, P + cross + P + 50, 0, P, low * .3);
      s.items[0].shape = [[0, 0], [long, 0], [long, low], [cross + P, low], [cross + P, half], [cross + P - 1.6, half], [cross + P - 1.6, low], [0, low]].map(([u, v]) => [u + P, v]);
      handsaw(s, { x, to: P, z: low * .72, top: low * .72 + 62 });
      lines.push({ path: [[x, P, low], [x, P, low * .72]], kind: 'cut', width: 3 }, { path: [[x, P, low * .72], [x, P, half], [x + P - 2, P, half]], ...pencil });
      arrows.push({ path: [[x, -14, low + 54], [x, P + 40, low + 54]], both: true });
      s.label([P + cross + P - 1, P, low * .8], [4, -2], 'готовий|пропил');
      s.label([x + P / 2, P, half], [5, 1.6], `до середини,|${dot(half)} мм`);
      s.ground = stand;
      s.pad = [1.4, 2, 1.4, 1.4];
      s.alt = 'Перегородку затиснуто в лещатах, у ній пиляють паз до середини висоти';
    },
    cross() {
      lengthwise(0, PLY);
      crosswise(half + 24, PLY, false);
      const x = P + cross + P / 2;
      arrows.push({ path: [[x + 26, W - P + 8, low + 40], [x + 26, W - P + 8, low * .6]] });
      s.label([P + cross + P, mid, half + 24 + half * .6], [4.6, -2.6], 'паз знизу');
      s.label([P + cross + P * .5, mid, half], [-5, 3], 'паз згори');
      s.pad = [1.4, 3.4, 1.6, 2.4];
      s.alt = 'Коротку перегородку насаджують на довгу, паз у паз';
    },
    walls() {
      walls(PLY, { out: 0, nails: true });
      s.items.find((i) => i.id === 'front').over.splice(1);
      const x = L - P / 2, z = H * .8;
      s.add('nail', [x - 1, W + .1, z - 1], [x + 1, W + 14, z + 1], 0, { draw: ({ at, stroke, print }) => stroke([[x, W, z], [x, W + 13, z]].map((p) => at(p)), print ? '#000' : '#dfe6ee', 2.6) });
      hammer([x, W + 20, z - 18]);
      s.label([P / 2, W, H * .2], [-1.6, 3.4], 'цвяшок посередині|торця');
      s.label([L, mid, H], [3, -2.6], 'бік між|стінками');
      s.pad = [2, 1.6, 2.4, 2];
      s.alt = 'Чотири стінки склеєно, довгу прибивають до торців бічних';
    },
    bottom() {
      walls(PLY);
      s.slab('bottom', rect(L, W), H + 34, H + 34 + P, 2, { ...PLY, grain: 0, over: [.12, .5, .88].flatMap((k) => [P / 2, W - P / 2].map((y) => [L * k, y])).map(([x, y]) => ({ path: Array.from({ length: 10 }, (_, i) => [x + 1.5 * Math.cos(i * .628), y + 1.5 * Math.sin(i * .628), H + 34 + P]), fill: '#46546d' })) });
      for (const x of [L * .2, L * .8]) arrows.push({ path: [[x, W + 6, H + 30], [x, W + 6, H + 6]] });
      s.label([L, W * .6, H], [2.4, 1.4], 'клей на|всі ребра');
      s.label([L * .5, mid, H + 34 + P], [2.8, -4.6], 'дно догори');
      s.pad = [2.6, 3, 1.4, 1.4];
      s.alt = 'Коробочку перевернуто, на неї згори кладуть дно';
    },
    insert() {
      bottom(0, PLY);
      walls(PLY, { z: P });
      lengthwise(P + H + 20, PLY);
      crosswise(P + H + 20, PLY);
      arrows.push({ path: [[L + 12, mid, H + P + 56], [L + 12, mid, H + P + 14]] });
      s.pad = [1.4, 1.6, 1.4, 1.4];
      s.alt = 'Складені навхрест перегородки опускають у коробочку';
    },
    smooth() {
      whole(PLY);
      sander(s, L * .34, W - P - 14, P + H, 62, 38);
      s.label([L * .5, W, P + H + 14], [2.4, 3.6], 'усі краї|в одну площину');
      s.label([L, W, P + H * .4], [2, 2], 'ребро трохи|притупи');
      s.pad = [1.4, 3.2, 2, 1.4];
      s.alt = 'Верхні краї коробочки шліфують бруском';
    },
    burn() {
      const n = 9, over = burnt(W, P, n), path = over[n].path, p = path[2];
      over.push({ path: path.slice(0, 3), stroke: BURNT, width: 1.4 });
      whole(PLY, over);
      s.add('burner', [p[0], W + 1, p[2]], [p[0] + 90, W + 30, p[2] + 80], 0, { framed: true, draw: burner(p, [.8, .5, .6]) });
      s.label([p[0] + 62, W + 40, p[2] + 44], [1, 3.4], 'тримай|за ручку');
      s.pad = [1.4, 2, 1.4, 1.4];
      s.alt = 'На передній стінці випалюють смужку ромбів';
    },
    oil() {
      whole(OILED, burnt(W, P));
      rag(s, L * .3, P + H, W, W - P - 12);
      s.label([L * .3 + 8, W - 8, P + H + 14], [-2.4, -3.6], 'ганчірка|з олією');
      s.pad = [3, 1.4, 1.4, 1.4];
      s.alt = 'Органайзер протирають ганчіркою з олією';
    },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (divided) => (cfg) => {
  const { L, W, H, P } = cfg, { inner, low, long, half, cross } = marks(cfg), [a, b] = plate(cfg, divided);
  return [
    { id: 'mark', stage: 'Деталі', title: 'Накресли деталі',
      text: [`Візьми фанеру ${a} × ${b} мм. Від рівного краю за косинцем накресли дві стінки ${L} × ${H}, два боки ${inner} × ${H} і дно ${L} × ${W} мм.${divided ? ` Перегородки: довга ${long} × ${low}, коротка ${inner} × ${low} мм.` : ''}`,
        `Між деталями лишай ${KERF} мм на пропил. Боки коротші за ширину органайзера на дві товщини фанери, бо стоять між стінками.`],
      checks: ['Кути прямі, перевірено косинцем', 'Кожну деталь підписано'], teacher: { text: 'Розмітку перевірено' } },
    { id: 'cut', stage: 'Деталі', title: 'Випиляй деталі', text: [CLAMP, 'Щоб фанера не кришилася, проведи по лінії ножем і пиляй ножівкою з дрібним зубом. Парні деталі склади разом і зрівняй бруском.'], warn: SAW, checks: ['Парні деталі однакові', 'Краї рівні'] },
    ...(divided ? [
      { id: 'slots', stage: 'Деталі', title: 'Випиляй пази',
        text: [`З’єднання «у півдерева»: у кожній перегородці паз до середини висоти, ${dot(half)} мм, завширшки як товщина фанери. У довгій він згори, за ${cross} мм від кінця. У короткій знизу, посередині.`,
          'Зроби два пропили по внутрішньому боку ліній, а дно паза вибий стамескою або випиляй лобзиком.'],
        warn: SAW, checks: ['Пази доходять до середини', 'Боки пазів рівні'] },
      { id: 'cross', stage: 'Деталі', title: 'Склади перегородки', text: ['Насади коротку перегородку на довгу, паз у паз. Туго? Сточи паз напилком, потроху, і щоразу приміряй. Не забивай молотком.'], checks: ['Верхні краї на одному рівні', 'Перегородки стоять під прямим кутом'] },
    ] : []),
    { id: 'inside', stage: 'Деталі', title: 'Відшліфуй зсередини', text: ['Зроби це зараз: у складену коробочку брусок не влізе. Води вздовж волокон, зерно 120, потім 180.', 'Торці не заокруглюй, на них буде клей.'], checks: ['Внутрішні боки гладенькі', 'Торці рівні'] },
    { id: 'walls', stage: 'Складання', title: 'Збери стінки',
      text: [`Намасти клеєм ПВА торці бічної деталі, пристав довгу стінку врівень із краєм. Забий два цвяшки 1,2 × ${NAIL} мм, по середині товщини фанери. Так само інші кути.`,
        'Притримуй цвяшок плоскогубцями або картонкою з прорізом, а не пальцями. Постав коробочку на рівний стіл і поміряй дві діагоналі: вони мають бути однакові.'],
      warn: 'Перевір, чи міцно сидить молоток на ручці. Надягни окуляри.', checks: ['Діагоналі однакові', 'Цвяшки не вийшли назовні', 'Клей витерто'] },
    { id: 'bottom', stage: 'Складання', title: 'Приклей дно',
      text: ['Переверни коробочку, намасти нижні ребра клеєм і поклади дно. Вирівняй краї: дно саме поставить стінки під прямим кутом.', `Забий вісім цвяшків ${NAIL} мм: по три вздовж довгих країв і по одному посередині коротких.`],
      checks: ['Дно врівень зі стінками', 'Органайзер стоїть рівно'], pause: DRY },
    ...(divided ? [{ id: 'insert', stage: 'Складання', title: 'Встав перегородки', text: ['Опусти складені перегородки в коробочку. Не заходять? Сточи торці бруском. Крапни клею на дно й у кутики паличкою.'], checks: ['Перегородки не хитаються', 'Зайвий клей витерто'] }] : []),
    { id: 'smooth', stage: 'Оздоблення', title: 'Зачисть зовні', text: ['Утопи головки цвяшків добійником на 1 мм. Зрівняй бруском верхні краї та кути, зерно 120, потім 180. Гострі ребра трохи притупи.'], checks: ['Кути врівень', 'Скалок немає, особливо згори'] },
    { id: 'burn', stage: 'Оздоблення', title: 'Випали візерунок', text: ['Розміть смужку олівцем і лінійкою: тут ромби, а в тебе може бути ім’я або власний орнамент. Ромби починай від середини, тоді краї вийдуть однакові.', 'Спершу спробуй на обрізку. Верхній шар фанери тонкий, тому не тисни.'], warn: HOT, checks: ['Візерунок посередині', 'Олівець стерто'] },
    { id: 'oil', stage: 'Оздоблення', title: 'Покрий олією', text: ['Змети пил. Ганчіркою нанеси тонкий шар олії, а за 10 хвилин зітри зайве сухою. Усередину проштовхни ганчірку паличкою.'], warn: 'Ганчірку з олією не бгай і не кидай у смітник, вона може загорітися сама. Віддай її вчителю.', checks: ['Покрито зовні й усередині', 'Зайве зітерто'], pause: 'Олівці й зошити клади, коли олія висохне, інакше на папері будуть плями.' },
    { id: 'final', stage: 'Оздоблення', title: 'Оціни свою роботу', rating: true, checks: [], text: ['Постав в органайзер ручки й лінійку. Вони не мають його перекидати. Тоді постав собі бали й покажи роботу. Оцінку ставить учитель.'] },
  ];
};

function drawing(divided, cfg, width) {
  const { L, W, H, P } = cfg, { inner, low, long, half, cross } = marks(cfg), left = 40, k = Math.min((width - left - 40) / L, 1.7), x0 = left, y0 = 26, hid = (x, y, w, h) => line(x, y, x + w, y, 'hidden') + line(x, y, x, y + h, 'hidden') + line(x + w, y, x + w, y + h, 'hidden');
  const front = name(x0, 14, 'Спереду') + box(x0, y0, L * k, H * k) + box(x0, y0 + H * k, L * k, P * k) + along(y0, y0 + (H + P) * k, x0 - 16, x0 - 3, H + P) + across(x0, x0 + L * k, y0 + (H + P) * k + 24, y0 + (H + P) * k + 3, L)
    + (divided ? hid(x0 + P * k, y0 + (H - low) * k, long * k, low * k) + along(y0 + (H - low) * k, y0 + H * k, x0 + L * k + 20, x0 + L * k + 3, low) : '');
  const y1 = y0 + (H + P) * k + 66, inBox = [x0 + P * k, y1 + P * k];
  const above = name(x0, y1 - 12, 'Зверху') + box(x0, y1, L * k, W * k) + line(x0, y1 + P * k, x0 + L * k, y1 + P * k) + line(x0, y1 + (W - P) * k, x0 + L * k, y1 + (W - P) * k) + line(x0 + P * k, inBox[1], x0 + P * k, inBox[1] + inner * k) + line(x0 + (L - P) * k, inBox[1], x0 + (L - P) * k, inBox[1] + inner * k)
    + along(y1, y1 + W * k, x0 - 16, x0 - 3, W) + along(y1, y1 + P * k, x0 + L * k + 14, x0 + L * k + 3, P)
    + (divided ? box(...inBox.map((v, i) => v + (i ? (inner - P) / 2 * k : 0)), long * k, P * k) + box(inBox[0] + cross * k, inBox[1], P * k, inner * k) + across(inBox[0], inBox[0] + cross * k, y1 + W * k + 24, y1 + W * k + 3, cross) : '');
  let y = y1 + W * k + 40, more = '';
  if (divided) {
    y += 26;
    const q = k, slot = (x, w, at, up) => { const pts = up ? [[0, 0], [at, 0], [at, half], [at + P, half], [at + P, 0], [w, 0], [w, low], [0, low]] : [[0, 0], [w, 0], [w, low], [at + P, low], [at + P, low - half], [at, low - half], [at, low], [0, low]]; return `<path d="M${pts.map(([u, v]) => `${(x + u * q).toFixed(1)} ${(y + v * q).toFixed(1)}`).join('L')}Z" fill="none" stroke="var(--ink)" stroke-width="2"/>`; };
    more = name(x0, y - 12, 'Перегородки') + slot(x0, long, cross, true) + across(x0, x0 + long * q, y + low * q + 24, y + low * q + 3, long) + along(y, y + half * q, x0 - 16, x0 - 3, dot(half));
    y += low * q + 58;
    more += slot(x0, inner, (inner - P) / 2, false) + across(x0, x0 + inner * q, y + low * q + 24, y + low * q + 3, inner) + along(y, y + low * q, x0 - 16, x0 - 3, low);
    y += low * q + 34;
  }
  return plan(width, y, `Креслення органайзера: ${L} на ${W} мм, висота ${H + P} мм, фанера ${P} мм`, front + above + more);
}

const build = (id, title, divided, facts, about) => ({
  id, title, facts: () => facts, about, steps: steps(divided),
  scene: (name, cfg) => scene(divided, name, cfg), drawing: (cfg, width) => drawing(divided, cfg, width),
  parts: (cfg) => {
    const { L, W, H, P } = cfg, { inner, low, long } = marks(cfg);
    return [{ name: 'Стінка', count: 2, size: `${L} × ${H} × ${P}` }, { name: 'Бік', count: 2, size: `${inner} × ${H} × ${P}` }, { name: 'Дно', count: 1, size: `${L} × ${W} × ${P}` },
      ...(divided ? [{ name: 'Перегородка довга', count: 1, size: `${long} × ${low} × ${P}` }, { name: 'Перегородка коротка', count: 1, size: `${inner} × ${low} × ${P}` }] : [])];
  },
  kit: (cfg) => [
    ['Інструменти', ['олівець, лінійка, косинець, ніж', 'ножівка з дрібним зубом, струбцина', ...(divided ? ['лещата, стамеска, напилок'] : []), 'молоток, добійник, плоскогубці', 'брусок для шліфування', 'випалювач, захисні окуляри']],
    ['Матеріали', [`фанера ${cfg.P} мм: ${plate(cfg, divided).join(' × ')}`, `16 цвяшків 1,2 × ${NAIL} мм`, 'клей ПВА столярний', 'шліфувальний папір: зерно 120, 180', 'олія, дві ганчірки']],
  ],
  advice: (cfg, sets) => {
    const [a, b] = plate(cfg, divided);
    return {
      summary: `Фанери ${cfg.P} мм треба ${sets} заготовок ${a} × ${b} мм, це ${dot((a * b * sets / 1e6).toFixed(1))} м². Цвяшків 1,2 × ${NAIL} мм візьміть ${sets * 18}.`,
      prepare: [`Наріжте фанеру на заготовки ${a} × ${b} мм. Для молодших класів розпиляйте смуги ${cfg.H} мм завширшки: лишаться самі короткі пропили.`,
        `Товщину фанери поміряйте штангенциркулем: від неї залежить довжина боків${divided ? ' і ширина пазів' : ''}. Якщо вона не ${cfg.P} мм, впишіть свою вище.`,
        'Цвяшки в торець фанери йдуть важко. Проколіть місця шилом або просвердліть 1 мм.', 'Немає цвяшків? Склейте й стягніть малярним скотчем або гумками до наступного уроку.', RAGS],
    };
  },
});
const designs = [
  build('korobochka', 'Коробочка', false, 'П’ять деталей, один простір', 'Чотири стінки й дно. Найпростіша коробочка: навчишся точно розмічати, збирати на клей і цвяшки та перевіряти прямі кути.'),
  build('viddily', 'З відділами', true, 'Дві перегородки навхрест', 'Та сама коробочка, а всередині дві перегородки, з’єднані в півдерева. Виходить чотири відділи: малі для гумок і скріпок, більші для ручок і лінійки.'),
];

export default withDesigns(designs, {
  id: 'organizer', tech: ['stolyarna', 'vypaliuvannia'], title: 'Органайзер', grade: '6–8 клас', material: 'фанера, два дизайни',
  about: 'Коробочка для ручок і всього, що губиться на столі. Зроби просту або з чотирма відділами.',
  defaults: { design: '', L: 160, W: 100, H: 100, P: 8 },
  summary: ({ design, L, W, H, P }) => `${design ? `усі роблять «${designs.find((d) => d.id === design)?.title}»` : 'дизайн учні вибирають самі'}, ${L} × ${W} мм, стінка ${H} мм, фанера ${P} мм`,
  sizesNote: 'Довжина й ширина зовнішні. Ручка має виглядати з органайзера хоча б на третину.',
  sizes: [['L', 'Довжина'], ['W', 'Ширина'], ['H', 'Висота стінки'], ['P', 'Товщина фанери']], choices: [],
  looks: [['parts', 'Деталі'], ['apart', 'З’єднання'], ['ready', 'Готовий']], intro: ['apart', 'ready'],
  cover: (cfg) => {
    const s = together([[designs[0].scene('ready', cfg), 0, 0], [designs[1].scene('ready', cfg), cfg.L * .72, -cfg.L * 1.02]]);
    s.pad = [3, 1, 1, 1];
    s.alt = 'Два органайзери з олівцями: проста коробочка й коробочка з відділами';
    return s;
  },
  validate({ L, W, H, P }) {
    if (!(L >= 100 && L <= 260)) return 'Довжина має бути від 100 до 260 мм.';
    if (!(W >= 70 && W <= 160) || W > L) return 'Ширина має бути від 70 до 160 мм і не більша за довжину.';
    if (!(H >= 60 && H <= 130)) return 'Стінка має бути від 60 до 130 мм заввишки.';
    if (!(P >= 6 && P <= 12)) return 'Фанера має бути від 6 до 12 мм: у торець тоншої цвяшок не ввійде.';
    return '';
  },
  criteria: [
    ['Деталі', 'розміри точні, кути прямі', 'одна деталь трохи більша', 'деталі різні, краї криві'],
    ['Складання', 'щілин немає, стоїть рівно', 'є тонка щілина', 'перекошений або хитається'],
    ['Обробка', 'гладенький зовні й усередині', 'є подряпини або сліди клею', 'є скалки або видно цвяшки'],
    ['Візерунок', 'рівний, посередині', 'трохи зсунутий', 'лінії криві, є плями'],
  ],
});
