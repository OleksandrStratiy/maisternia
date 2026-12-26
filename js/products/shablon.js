// shablon.js: спільне для плоских виробів із фанери за шаблоном: брелока і ялинкових прикрас.
//
// Обрис (art) — це { outline, cuts, lines, hole }: зовнішня лінія, віконця, лінії для випалювання й центр отвору.
// Точки [u, v] у міліметрах, u вправо, v угору. sized() доводить обрис до потрібного розміру.
//   P — товщина фанери

import { burner, stick } from '../draw.js';
import { drillBit, fretwork, sander } from './tools.js';
import { line, contour, circle, across, along, name, plan } from './plan.js';
import { arc, rect } from './shapes.js';

export const BURNT = '#4d230a';
export const PLY = { mat: 'ply', layers: 3 }, DONE = { mat: 'lac', layers: 3, bevel: 1.2 };
const pencil = { stroke: '#22304a', width: .7 };
const CELL = 10;                 // клітинка на кресленні

/** Симетричний обрис: праву половину згори донизу відбиваємо ліворуч. */
export const twin = (half) => [...half, ...half.map(([u, v]) => [-u, v]).reverse().filter(([u]) => u)];
export const spin = (points, deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return points.map(([u, v]) => [u * c - v * s, u * s + v * c]); };
/** Ромб від (0, r0) до (0, r1), найширший на висоті mid. */
export const kite = (r0, r1, mid, half) => [[0, r1], [half, mid], [0, r0], [-half, mid]];
export const shift = (points, du, dv) => points.map(([u, v]) => [u + du, v + dv]);
/** Вушко з отвором угорі, продовжує праву половину обрису. */
export const lug = (v, r = 5.5) => arc(0, v, r, 90, -45, 8);

export const bounds = (points) => [0, 1].flatMap((i) => [Math.min, Math.max].map((pick) => pick(...points.map((p) => p[i]))));

/** Обрис, у якого найбільша сторона дорівнює size. Нуль — у лівому нижньому куті, w і h — розміри. */
export function sized(art, size) {
  const [u0, u1, v0, v1] = bounds(art.outline), k = size / Math.max(u1 - u0, v1 - v0), to = (list) => list.map(([u, v]) => [(u - u0) * k, (v - v0) * k]);
  return { outline: to(art.outline), cuts: (art.cuts || []).map(to), lines: (art.lines || []).map(to), hole: to([art.hole])[0], w: Math.round((u1 - u0) * k), h: Math.round((v1 - v0) * k) };
}

/** Точка всередині віконця, де свердлять отвір під пилку. */
export const inside = (cut) => {
  const [u0, u1, v0, v1] = bounds(cut), mid = [(u0 + u1) / 2, (v0 + v1) / 2], edges = cut.map((p, i) => [p, cut[(i + 1) % cut.length]]);
  const within = ([u, v]) => edges.filter(([a, b]) => (a[1] > v) !== (b[1] > v) && u < a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1])).length % 2 === 1;
  if (within(mid)) return mid;
  // Середина поза віконцем, як у місяця: шукаємо точку, найдальшу від країв
  const gap = ([u, v]) => Math.min(...edges.map(([[a, b], [c, d]]) => { const L = (c - a) ** 2 + (d - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / L)); return Math.hypot(u - a - t * (c - a), v - b - t * (d - b)); }));
  const grid = Array.from({ length: 625 }, (_, i) => [u0 + (u1 - u0) * (i % 25 + .5) / 25, v0 + (v1 - v0) * (Math.floor(i / 25) + .5) / 25]).filter(within);
  return grid.reduce((best, p) => (gap(p) > gap(best) ? p : best), grid[0] || mid);
};

/** Куди потрапляє точка обрису: деталь лежить на столі або стоїть. */
export const lying = (x, y) => ([u, v]) => [x + u, y - v];
export const upright = (x, z) => ([u, v]) => [x + u, z + v];

/** Готова деталь. burnt — скільки ліній уже випалено, bore — радіус отвору. */
export function piece(s, id, art, move, from, P, { axis = 2, look = PLY, bore = 0, burnt = 0, cuts = art.cuts, extra } = {}) {
  const to = from + P, on = (p) => { const [a, b] = move(p); return axis === 1 ? [a, to, b] : [a, b, to]; };
  return s.slab(id, art.outline.map(move), from, to, axis, {
    ...look, cuts: cuts.map((cut) => cut.map(move)),
    holes: bore ? [{ face: axis, at: move(art.hole), r: bore, depth: P, wall: '#a86f34', floor: 'var(--field)' }] : [],
    over: art.lines.slice(0, burnt).map((path) => ({ path: path.map(on), stroke: BURNT, width: 1.3 })), ...extra,
  });
}

/** Малюнки, однакові для всіх виробів за шаблоном. bore — радіус отвору для кільця чи нитки. */
export function board(s, art, P, bore) {
  const { w, h } = art, edge = 9, W = w + 2 * edge, H = h + 2 * edge, at = lying(edge, edge + h), on = (p) => [...at(p), P];
  const loop = (points) => [...points, points[0]].map(on), windows = art.cuts.length > 0, starts = art.cuts.map(inside);
  const drawn = [art.outline, ...art.cuts].map((ring) => ({ path: loop(ring), ...pencil }));
  /** Заготовка з накресленим обрисом. open — скільки віконець уже випиляно, holes — чи просвердлено. */
  const blank = ({ open = 0, holes = false, extra } = {}) => s.slab('piece', rect(W, H), 0, P, 2, {
    ...PLY, grain: 0, cuts: art.cuts.slice(0, open).map((cut) => cut.map(at)), over: drawn,
    holes: holes ? [{ face: 2, at: at(art.hole), r: bore, depth: P, floor: '#4a2b0e' }, ...starts.slice(open).map((p) => ({ face: 2, at: at(p), r: 1.4, depth: P }))] : [], ...extra,
  });
  const desk = (to, y0 = -30, y1 = H + 30) => { s.add('desk', [-70, y0, -14], [to, y1, 0], 1, { mat: 'bench' }); s.ground = -14; };

  return {
    mark() {
      blank();
      const tip = on(art.outline[Math.round(art.outline.length * .3)]);
      s.slab('paper', rect(W, H).map(([u, v]) => [u - W * .82, v + H * .34]), P + .1, P + .7, 2, { mat: 'white', over: [art.outline, ...art.cuts].map((ring) => ({ path: [...ring, ring[0]].map(at).map(([x, y]) => [x - W * .82, y + H * .34, P + .7]), stroke: '#56647b', width: .6 })) });
      s.add('pencil', tip, [tip[0] + 40, tip[1] + 8, P + 70], 0, { framed: true, draw: stick(tip) });
      s.label([-W * .5, H * 1.2, P + .7], [-1, 2.6], 'шаблон|і копірка');
      s.pad = [1.2, 1.4, 1.8, 1.4];
      s.alt = 'Обрис переведено з паперового шаблона на фанеру, поруч лежить шаблон';
    },
    drill() {
      s.add('scrap', [-10, -10, -12], [W + 10, H + 10, 0], 0, { mat: 'bench' });
      blank({ holes: true });
      drillBit(s, on(art.hole), bore);
      s.label(on(art.hole), [-3.4, -2.4], `отвір|${2 * bore} мм`);
      if (windows) s.label(on(starts.at(-1)), [2, 5], 'отвір у кожному|віконці');
      s.label([W * .2, H + 10, -6], [-1.4, 2.4], 'обрізок');
      s.ground = -12;
      s.pad = [1, 3.4, 2, 2.4];
      s.alt = 'Під фанеру підкладено обрізок, у ній свердлять отвори';
    },
    windows() {
      const n = Math.floor(art.cuts.length / 2), cut = art.cuts[n], p = at(cut[0]);
      desk(p[0] - 20);
      blank({ open: n, holes: true, extra: { fly: true } });
      s.lines.push({ path: cut.slice(0, Math.max(2, Math.ceil(cut.length / 3))).map(on), kind: 'cut', width: 2.8 });
      fretwork(s, p, P);
      s.label([W * .16, H * .86, P], [-2, 3.4], 'фанеру притискай|і повертай');
      s.pad = [1.2, 1.6, 1.6, 1.6];
      s.alt = 'Пилку лобзика просунуто крізь отвір, нею випилюють віконце всередині обрису';
    },
    outer() {
      const ring = art.outline, right = ring.reduce((best, p, i) => (p[0] > ring[best][0] ? i : best), 0), p = at(ring[right]);
      desk(p[0] - 26);
      const gone = [[W, edge + h - ring[right][1]], p];
      blank({ open: art.cuts.length, holes: true, extra: { fly: true } });
      s.lines.push({ path: [...gone.map((q) => [...q, P]), ...[1, 2, 3].map((n) => on(ring[(right + ring.length - n) % ring.length]))].slice(0, 2), kind: 'cut', width: 2.8 });
      fretwork(s, p, P);
      s.label([W * .16, H * .86, P], [-2, 3.4], 'лінія лишається|на деталі');
      s.pad = [1.2, 1.6, 1.6, 1.6];
      s.alt = 'Лобзиком починають випилювати деталь по зовнішній лінії';
    },
    clean() {
      piece(s, 'piece', art, at, 0, P, { bore });
      sander(s, W + 6, H * .5, 0, 48, 32);
      const a = [W * .8, edge + 4, P], b = [W * .8 + 26, -70, P + 16], between = a.map((v, i) => v + (b[i] - v) * .62);
      s.add('file', [a[0], b[1], P + .1], [b[0], a[1], P + 16], 0, { framed: true, draw: ({ at: to, stroke, print }) => stroke([a, b].map((p) => to(p)), print ? '#000' : '#56647b', 6) + stroke([a, b].map((p) => to(p)), print ? '#ddd' : '#dfe6ee', 3.6)
        + stroke([between, b].map((p) => to(p)), print ? '#777' : '#b4452f', 10) });
      s.label(between, [-2.4, -1.4], 'надфіль');
      s.label([W + 34, H * .5 + 20, 26], [1.4, 3.4], 'папір|на бруску');
      s.pad = [2.6, 1.4, 2.4, 1.4];
      s.alt = 'Випиляну деталь зачищають надфілем і шліфувальним папером';
    },
    burn() {
      const now = Math.floor(art.lines.length / 2), path = art.lines[now], half = Math.max(2, Math.ceil(path.length * .6)), p = on(path[half - 1]);
      piece(s, 'piece', art, at, 0, P, { bore, burnt: now, extra: {} }).over.push(
        ...art.lines.slice(now).map((l) => ({ path: l.map(on), ...pencil, width: .5 })), { path: path.slice(0, half).map(on), stroke: BURNT, width: 1.3 });
      s.add('burner', [p[0], p[1], P + 1], [p[0] + 76, p[1] + 6, P + 76], 0, { framed: true, draw: burner(p, [.9, .1, .72]) });
      s.label([p[0] + 72, p[1] + 9, P + 57], [.6, 3.4], 'тримай|за ручку');
      s.pad = [2, 3.4, 1.4, 1.4];
      s.alt = 'Лінії малюнка на деталі випалюють розжареним пером';
    },
  };
}

// -------------------------------------------------------- креслення й шаблон ---

/** Обрис на клітинках: хто не має принтера, переносить його точка за точкою. */
export function gridPlan(art, width, title, bore) {
  const left = 40, k = Math.min((width - left - 14) / art.w, 330 / art.h, 5), top = 26, floor = top + art.h * k, x0 = left + (width - left - 14 - art.w * k) / 2, at = ([u, v]) => [x0 + u * k, floor - v * k], grid = [];
  for (let u = 0; u <= art.w; u += CELL) grid.push(line(x0 + u * k, top, x0 + u * k, floor, 'dim'));
  for (let v = 0; v <= art.h; v += CELL) grid.push(line(x0, floor - v * k, x0 + art.w * k, floor - v * k, 'dim'));
  return plan(width, floor + 34, `Креслення: ${title}, ${art.w} на ${art.h} мм на сітці ${CELL} мм`, `<g opacity=".5">${grid.join('')}</g>` + name(x0, 14, `Клітинка ${CELL} мм`)
    + [art.outline, ...art.cuts].map((ring) => contour(ring.map(at))).join('') + circle(...at(art.hole), bore * k)
    + art.lines.map((path) => `<path d="M${path.map((p) => at(p).map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="5 3"/>`).join('')
    + along(top, floor, x0 - 16, x0 - 3, art.h) + across(x0, x0 + art.w * k, floor + 24, floor + 3, art.w));
}

export const sheet = (w, h, content) => `<svg width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" font-family="FiraC,'Arial Narrow',sans-serif" font-weight="700">${content}</svg>`;
export const trace = (points, { close = true, width = .5, dash = '' } = {}) => `<path d="M${points.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L')}${close ? 'Z' : ''}" fill="none" stroke="#000" stroke-width="${width}" stroke-linejoin="round"${dash && ` stroke-dasharray="${dash}"`}/>`;
export const ruler = () => sheet(104, 13, '<path d="M2 4H102M2 1V7M102 1V7M52 2V6" fill="none" stroke="#000" stroke-width=".3"/><text x="52" y="11.5" font-size="5" text-anchor="middle">Тут рівно 100 мм</text>');

/** Шаблон у натуральну величину. Хрестики — центри отворів, пунктир — лінії для випалювання. */
export function template(art, bore) {
  const at = ([u, v]) => [u + 1, art.h - v + 1], cross = (p) => { const [x, y] = at(p); return `<path d="M${(x - 1.6).toFixed(2)} ${y.toFixed(2)}h3.2M${x.toFixed(2)} ${(y - 1.6).toFixed(2)}v3.2" stroke="#000" stroke-width=".25"/>`; };
  const [x, y] = at(art.hole);
  return sheet(art.w + 2, art.h + 2, [art.outline, ...art.cuts].map((ring) => trace(ring.map(at))).join('') + art.lines.map((path) => trace(path.map(at), { close: false, width: .3, dash: '1.6 1' })).join('')
    + `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${bore}" fill="none" stroke="#000" stroke-width=".3"/>` + [art.hole, ...art.cuts.map(inside)].map(cross).join(''));
}

// ------------------------------------------------------------------- кроки ---

export const FRET = 'Пилка тонка й гостра: пальці тримай збоку від неї, а не попереду. Лопнула? Зупинись, витягни уламок і поклич учителя.';
export const HOT = 'Перо розжарене. Тримай випалювач лише за ручку, у перерві клади на підставку. Відчини вікно.';
export const markStep = (P) => ({
  id: 'mark', stage: 'Деталь', title: 'Перенеси шаблон',
  text: [
    'Шаблон у натуральну величину надруковано на останній сторінці картки. Перевір лінійкою позначку 100 мм.',
    `Поклади на фанеру ${P} мм копірку темним боком донизу, на неї шаблон, і закріпи скотчем. Обведи всі лінії, а центри отворів познач хрестиками.`,
    'Немає принтера? Перенеси обрис по клітинках із вкладки «Креслення».',
  ],
  checks: ['Усі лінії видно', 'Навколо обрису лишилося хоча б 5 мм фанери'],
});
export const cleanStep = (windows) => ({
  id: 'clean', stage: 'Деталь', title: 'Зачисть краї',
  text: [
    `Зрівняй краї надфілем: плоским прямі місця, круглим і тригранним ${windows ? 'віконця й кутики' : 'заглибини'}. Веди його в один бік, від лицьового боку вглиб, щоб не відколоти шпон.`,
    'Обидва боки пройди папером на бруску вздовж волокон: зерно 120, потім 180. Гострі ребра трохи притупи.',
  ],
  checks: ['Скалок немає, краї гладенькі', 'Ліній олівця й копірки не видно'],
});
