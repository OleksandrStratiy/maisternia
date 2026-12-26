// Виріб «Лабіринт із кулькою»: фанерне дно з отворами-пастками, бортики й перегородки з рейки. Три складності.
//
// Лабіринт — сітка клітинок. Стінки між ними лишає grown(): прохід від старту до фінішу завжди один, а в кожному
// глухому куті стоїть пастка. Рейки перегородок лежать на лініях сітки. Розміри в міліметрах:
//   C — клітинка, від середини рейки до середини сусідньої; P — фанера дна

import { createScene } from '../iso.js';
import { withDesigns } from './designs.js';
import { brush } from '../draw.js';
import { sander, handsaw, benchClamp, drillBit } from './tools.js';
import { across, along, box, name, plan } from './plan.js';
import { disc, rect } from './shapes.js';
import { CLAMP, DRILL, SAW, metres } from './servetnytsia/shared.js';
import { sheet } from './shablon.js';

const R = 10, HIGH = 20;         // товщина рейок; висота бортика, перегородки R × R
const TRAP = 14, BALL = 10;      // діаметр пастки й кульки
const PLY = { mat: 'ply', layers: 5 }, WOOD = { mat: 'wood' }, LAC = { mat: 'lac' };

const plans = [
  { id: 'lehkyi', title: 'Легкий', n: 6, m: 5, seed: 9, wild: .1, about: 'Довгі коридори й мало пасток. Добрий, щоб навчитися нахиляти поле обережно.' },
  { id: 'serednii', title: 'Середній', n: 8, m: 6, seed: 4, wild: .3, about: 'Більше поворотів і глухих кутів. Перш ніж котити кульку, знайди шлях очима.' },
  { id: 'skladnyi', title: 'Складний', n: 9, m: 6, seed: 21, wild: .55, about: 'Багато розгалужень, і майже кожне має свою пастку. Для терплячих рук.' },
];

/** Виростити лабіринт n × m. wild — як часто гілка починається з випадкової клітинки, а не з останньої. */
function grown({ n, m, seed, wild }) {
  let state = seed * 7919 + 31;
  const random = () => { state = (state * 16807) % 2147483647; return state / 2147483647; }, key = (i, j) => j * n + i, links = Array.from({ length: n * m }, () => []), seen = new Set([0]), live = [0];
  while (live.length) {
    const at = random() < wild ? Math.floor(random() * live.length) : live.length - 1, cell = live[at], [i, j] = [cell % n, Math.floor(cell / n)];
    const free = [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < m && !seen.has(key(a, b)));
    if (!free.length) { live.splice(at, 1); continue; }
    const next = key(...free[Math.floor(random() * free.length)]);
    links[cell].push(next); links[next].push(cell); seen.add(next); live.push(next);
  }
  // Фініш — найдальша клітинка, пастки — решта глухих кутів
  const from = Array(n * m).fill(-1), far = Array(n * m).fill(0), queue = [0];
  for (const cell of queue) for (const next of links[cell]) if (next && from[next] < 0) { from[next] = cell; far[next] = far[cell] + 1; queue.push(next); }
  const goal = far.indexOf(Math.max(...far)), way = [goal], traps = links.flatMap((list, cell) => (list.length === 1 && cell && cell !== goal ? [cell] : []));
  while (way.at(-1)) way.push(from[way.at(-1)]);
  // Стінки: рейки вздовж довгої сторони цілі, поперечні впираються в них
  const wallH = (i, j) => !links[key(i, j - 1)].includes(key(i, j)), wallV = (i, j) => !links[key(i - 1, j)].includes(key(i, j)), rows = [], cols = [], taken = new Set();
  for (let j = 1; j < m; j++) for (let i = 0; i < n; i++) if (wallH(i, j)) { const a = i; while (i < n && wallH(i, j)) i++; rows.push([a, i, j]); for (let q = a; q <= i; q++) taken.add(`${q} ${j}`); }
  for (let i = 1; i < n; i++) for (let j = 0; j < m; j++) if (wallV(i, j)) { const a = j; j++; while (j < m && wallV(i, j) && !taken.has(`${i} ${j}`)) j++; cols.push([i, a, j, a === 0 || taken.has(`${i} ${a}`), j === m || taken.has(`${i} ${j}`)]); j--; }
  return { n, m, goal, traps, way: way.reverse(), rows, cols };
}
const mazes = new Map(plans.map((p) => [p.id, grown(p)]));

/** Лабіринт у міліметрах. Нуль — зовнішній кут дна, усі рейки [x, y, довжина вздовж x, вздовж y]. */
function made(id, { C }) {
  const maze = mazes.get(id), { n, m } = maze, r = R / 2, A = n * C + R, B = m * C + R, mid = (cell) => [r + (cell % n + .5) * C, r + (Math.floor(cell / n) + .5) * C];
  const rows = maze.rows.map(([a, b, j]) => { const x0 = r + a * C + (a ? -r : r), x1 = r + b * C + (b === n ? -r : r); return [x0, j * C, x1 - x0, R]; });
  const cols = maze.cols.map(([i, a, b, stop0, stop1]) => { const y0 = r + a * C + (stop0 ? r : -r), y1 = r + b * C + (stop1 ? -r : r); return [i * C, y0, R, y1 - y0]; }), walls = [...rows, ...cols].sort((p, q) => Math.max(q[2], q[3]) - Math.max(p[2], p[3]));
  const lengths = new Map(); for (const w of walls) { const long = Math.max(w[2], w[3]); lengths.set(long, (lengths.get(long) || 0) + 1); }
  return { A, B, walls, lengths: [...lengths], traps: maze.traps.map(mid), start: mid(0), goal: mid(maze.goal), way: maze.way.map(mid), frame: [[0, 0, A, R], [0, B - R, A, R], [0, R, R, B - 2 * R], [A - R, R, R, B - 2 * R]], rail: walls.reduce((sum, w) => sum + Math.max(w[2], w[3]) + 3, 0) };
}

const ball = ([x, y, z], d = BALL) => ({ at, k, print }) => {
  const [cx, cy] = at([x, y, z + d / 2]), r = d / 2 * 1.2247 * k, dot2 = (q, dx, dy, fill, more = '') => `<circle cx="${(cx + dx * r).toFixed(1)}" cy="${(cy + dy * r).toFixed(1)}" r="${(r * q).toFixed(1)}" fill="${fill}"${more}/>`;
  return dot2(1, 0, 0, print ? '#ccc' : '#7d8ba1', ` stroke="${print ? '#000' : '#2c3648'}" stroke-width="1.2"`) + dot2(.8, -.08, -.1, print ? '#ddd' : '#a9b5c6') + dot2(.5, -.2, -.24, print ? '#eee' : '#d4dce7') + dot2(.22, -.32, -.36, '#fff');
};

function scene(design, title, cfg) {
  const { P } = cfg, m = made(design.id, cfg), { A, B } = m, s = createScene(), { lines, arrows, dims } = s;
  const spot = ([x, y], r, fill, z = P) => ({ path: disc(x, y, r, 24).map((q) => [...q, z]), fill });
  const base = ({ z = 0, look = PLY, holes = true, marks = false, ends = false } = {}) => s.slab('base', rect(A, B), z, z + P, 2, { ...look, grain: 0,
    holes: holes ? m.traps.map((at) => ({ face: 2, at, r: TRAP / 2, depth: P, floor: 'var(--field)' })) : [],
    over: [...(ends ? [spot(m.start, TRAP / 2, '#4fae62', z + P), spot(m.goal, TRAP / 2, '#e2473e', z + P), spot(m.goal, TRAP / 4, '#fff3dc', z + P)] : []),
      ...(marks ? [...[...m.walls, ...m.frame].map(([x, y, w, h]) => ({ path: [...rect(w, h), [0, 0]].map(([u, v]) => [x + u, y + v, z + P]), stroke: '#6b5a4a', width: .7 })), ...(holes ? [] : m.traps.map((at) => ({ path: [...disc(...at, TRAP / 2, 20), [at[0] + TRAP / 2, at[1]]].map((q) => [...q, z + P]), stroke: '#6b5a4a', width: .7 })))] : [])] });
  const frame = (look = LAC, z = P) => m.frame.forEach(([x, y, w, h], i) => s.add(`edge${i}`, [x, y, z], [x + w, y + h, z + HIGH], w > h ? 0 : 1, look));
  const walls = (look = LAC, z = P, count = 1e3) => m.walls.slice(0, count).forEach(([x, y, w, h], i) => s.add(`wall${i}`, [x, y, z], [x + w, y + h, z + R], w > h ? 0 : 1, look));
  const roller = ([x, y], z = P) => s.add('ball', [x - BALL / 2, y - BALL / 2, z + .1], [x + BALL / 2, y + BALL / 2, z + BALL], 0, { draw: ball([x, y, z]) });

  const draw = {
    parts() {
      base();
      m.frame.slice(0, 2).forEach((_, i) => s.add(`edge${i}`, [0, B + 16 + i * (R + 8), 0], [A, B + 16 + i * (R + 8) + R, HIGH], 0, WOOD));
      m.frame.slice(2).forEach((_, i) => s.add(`side${i}`, [A + 16 + i * (R + 8), 0, 0], [A + 16 + i * (R + 8) + R, B - 2 * R, HIGH], 1, WOOD));
      let x = 0, y = B + 62;
      m.walls.forEach((w, i) => { const long = Math.max(w[2], w[3]); if (x + long > A + 50) { x = 0; y += R + 7; } s.add(`wall${i}`, [x, y, 0], [x + long, y + R, R], 0, WOOD); x += long + 8; });
      s.label([A * .5, 0, P], [1, -2.6], 'дно з пастками');
      s.label([A + 16 + 2 * R + 8, B * .3, HIGH], [2, -2], 'бортики');
      s.label([20, y + R, R * .4], [-2, 2.6], 'перегородки');
      s.pad = [2.6, 5, 2.6, 2];
      s.alt = `Деталі лабіринту: дно з отворами, чотири бортики й ${m.walls.length} перегородок різної довжини`;
    },
    ready() {
      base({ look: { mat: 'ply', layers: 5 }, ends: true }); frame(); walls(); roller(m.way[Math.min(2, m.way.length - 1)]);
      s.alt = `Готовий лабіринт «${design.title}»: у коробочці перегородки, круглі пастки й металева кулька`;
    },
    mark() {
      base({ holes: false, marks: true });
      dims.push({ from: [0, B, 0], to: [A, B, 0], out: [0, 1, 0], text: A }, { from: [A, B, 0], to: [A, 0, 0], out: [1, 0, 0], text: B });
      s.label(m.traps[0].concat(P), [2.4, -4.4], 'пастка');
      s.pad = [2.6, 2.6, 3, 2.6];
      s.alt = 'На фанерне дно переведено лінії перегородок і центри пасток';
    },
    drill() {
      s.add('scrap', [-12, -12, -12], [A + 12, B + 12, 0], 0, { mat: 'bench' });
      base({ marks: true });
      const p = m.traps.reduce((a, b) => (Math.hypot(b[0] - A / 2, b[1] - B / 2) < Math.hypot(a[0] - A / 2, a[1] - B / 2) ? b : a));
      drillBit(s, [...p, P], TRAP / 2);
      s.label([A + 12, B * .6, -6], [1.6, 2], 'обрізок');
      s.ground = -12; s.pad = [1, 3.4, 1.6, 1.4];
      s.alt = `У дні свердлять отвори-пастки по ${TRAP} мм, знизу підкладено обрізок`;
    },
    smooth() {
      base({ marks: true }); sander(s, A * .3, B * .3, P, 62, 42);
      const y = B * .3 + 21;
      arrows.push({ path: [[A * .3 + 68, y, P], [A - 8, y, P]], dark: true });
      s.pad = [2, 1.4, 1.4, 1.4];
      s.alt = 'Дно шліфують бруском уздовж волокон';
    },
    frame() {
      base({ marks: true });
      m.frame.forEach(([x, y, w, h], i) => { const up = i === 1 ? 34 : 0; s.add(`edge${i}`, [x, y, P + up], [x + w, y + h, P + HIGH + up], w > h ? 0 : 1, WOOD); });
      for (const q of [.25, .75]) arrows.push({ path: [[A * q, B + 8, P + 40], [A * q, B + 8, P + 12]] });
      s.label([A, B * .4, P + HIGH * .6], [2.6, 1.6], 'коротші між|довгими');
      s.pad = [1.4, 4.4, 2, 1.4];
      s.alt = 'По краях дна приклеюють чотири бортики';
    },
    saw() {
      const x = 170;
      s.add('rail', [0, 0, 0], [x - .8, R, R], 0, WOOD); s.add('rest', [x + .8, 0, 0], [x + 100, R, R], 0, WOOD);
      benchClamp(s, { edge: x - 10, long: 60, mid: R / 2, top: R, foot: 40 });
      handsaw(s, { x, to: R, z: R * .35, top: R + 62 });
      s.add('stop', [x + 100.1, -14, -6], [x + 112, R + 14, R + 6], 1, { mat: 'block' });
      lines.push({ path: [[x, R, R], [x, R, 0]], kind: 'cut', width: 3 });
      s.label([x + 112, 0, R + 6], [1, -2.6], 'упор: усі|однакові');
      s.ground = -28; s.pad = [1.6, 3, 2, 1.8];
      s.alt = 'Рейку пиляють на перегородки, упор робить їх однаковими';
    },
    walls() {
      const now = Math.max(1, Math.round(m.walls.length * .55)), [x, y, w, h] = m.walls[now];
      base({ marks: true }); frame(WOOD); walls(WOOD, P, now);
      s.add('next', [x, y, P + 44], [x + w, y + h, P + 44 + R], w > h ? 0 : 1, WOOD);
      arrows.push({ path: [[x + w / 2, y + h / 2, P + 42], [x + w / 2, y + h / 2, P + 6]] });
      s.label([x + w, y, P + 50], [2.4, -3], 'спершу|найдовші');
      s.pad = [3, 1.6, 1.4, 1.4];
      s.alt = 'Перегородки приклеюють на лінії, починаючи з найдовших';
    },
    paint() {
      base({ ends: true }); frame(); walls();
      const p = [...m.goal, P];
      s.add('brush', [p[0], p[1], P + HIGH + 1], [p[0] + 70, p[1] + 10, P + 90], 0, { framed: true, draw: brush(p, [.5, 0, .8], '#e2473e') });
      s.label([...m.start, P], [-3, -4], 'старт');
      s.label([...m.goal, P], [-3.4, 4.6], 'фініш');
      s.pad = [2.6, 1.4, 2, 2.4];
      s.alt = 'Зеленим кружечком позначено старт, червоним фініш';
    },
    play() {
      draw.ready();
      for (const [x, way] of [[-22, 1], [A + 22, -1]]) arrows.push({ path: [[x, B / 2, P + 34], [x, B / 2, P - 14]], both: way > 0 });
      s.pad = [1.4, 1.6, 1.4, 1.6];
      s.alt = 'Лабіринт нахиляють руками, кулька котиться коридором';
    },
  };
  (draw[title] || draw.ready)();
  return s;
}

const many = (n, one, few, lots) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? few : lots}`;
const steps = (design) => (cfg) => {
  const m = made(design.id, cfg), { A, B } = m;
  return [
    { id: 'mark', stage: 'Дно', title: 'Випиляй дно й переведи план', text: [`Випиляй із фанери ${cfg.P} мм дно ${A} × ${B} мм. Перевір косинцем кути.`, 'Поклади копірку, на неї шаблон із останньої сторінки картки, закріпи скотчем. Обведи за лінійкою всі смужки, центри пасток накерни шилом.', `Немає принтера? Накресли сітку з кроком ${cfg.C} мм і перенеси лінії з вкладки «Креслення».`], warn: SAW, checks: ['Лінії паралельні краям', 'Усі центри пасток видно'], teacher: { text: 'Розмітку перевірено' } },
    { id: 'drill', stage: 'Дно', title: 'Просвердли пастки', text: [`Поклади під дно обрізок і притисни струбциною. Просвердли ${many(m.traps.length, 'отвір', 'отвори', 'отворів')} пір’яним свердлом або свердлом Форстнера ${TRAP} мм.`, `Кулька має ${BALL} мм, тому провалюється вільно.`], warn: DRILL, checks: ['Отвори стоять у глухих кутах', 'Краї без сколів'] },
    { id: 'smooth', stage: 'Дно', title: 'Відшліфуй дно', text: ['Пройди дно вздовж волокон, зерно 120, потім 180. Краї пасток зачисть папером, загорнутим навколо олівця.', 'Зроби це зараз: коли стоятимуть перегородки, брусок не влізе. Лінії плану ще мають бути помітні.'], checks: ['Кулька котиться без перешкод', 'Лінії видно'] },
    { id: 'frame', stage: 'Складання', title: 'Приклей бортики', text: [`Відпиляй від рейки ${HIGH} × ${R} мм два бортики по ${A} мм і два по ${B - 2 * R} мм. Довгі йдуть від краю до краю, короткі стоять між ними.`, 'Намасти ПВА, приклей урівень із краями дна, притисни струбцинами або малярним скотчем.'], warn: SAW, checks: ['Щілин у кутах немає', 'Зайвий клей витерто'] },
    { id: 'saw', stage: 'Складання', title: 'Напиляй перегородки', text: [`Рейка ${R} × ${R} мм. Довжини: ${m.lengths.map(([long, count]) => `${count} × ${long} мм`).join(', ')}.`, CLAMP, 'Для однакових постав упор: притисни брусочок на потрібній відстані й пиляй усі підряд. Торці зачисть.'], warn: SAW, checks: [`Є ${many(m.walls.length, 'перегородка', 'перегородки', 'перегородок')}`, 'Торці прямі'] },
    { id: 'walls', stage: 'Складання', title: 'Приклей перегородки', text: ['Розклади всі насухо й перевір план: від старту до фінішу має бути прохід. Лише тоді клей.', 'Починай із найдовших, до них приставляй короткі. Клею бери небагато: тонку смужку посередині. Те, що видавилося, зніми паличкою, бо кулька зачепиться.'], checks: ['Кулька проходить усі коридори', 'Перегородки не хитаються'], pause: 'Хай клей висохне до наступного уроку.', teacher: { text: 'Прохід перевірено' } },
    { id: 'paint', stage: 'Оздоблення', title: 'Познач старт і фініш', text: ['Старт познач зеленим кружечком, фініш червоним. На фініші можна приклеїти шайбу: кулька в ній зупиниться.', 'Покрий бортики й перегородки олією або лаком на водній основі. На дно багато не лий: патьоки зіб’ють кульку.'], warn: 'Ганчірку з олією не кидай у смітник, вона може загорітися сама. Віддай її вчителю.', checks: ['Старт і фініш видно', 'На дні немає патьоків'], pause: 'Грай, коли все висохне.' },
    { id: 'play', stage: 'Оздоблення', title: 'Пройди лабіринт', text: ['Постав кульку на старт, візьми лабіринт обома руками й потроху нахиляй. Випала крізь пастку? Починай спочатку.', 'Засічи час трьох вдалих спроб і запиши найкращий. Дай пройти сусідові.'], warn: 'Кульку не бери до рота й не давай малюкам.', checks: ['Лабіринт пройдено', 'Час записано'] },
    { id: 'final', stage: 'Оздоблення', title: 'Оціни свою роботу', rating: true, checks: [], text: ['Проведи пальцем по коридорах: ніде не має чіплятися. Тоді постав собі бали. Оцінку ставить учитель.'] },
  ];
};

function drawing(design, cfg, width) {
  const m = made(design.id, cfg), { A, B } = m, left = 40, k = Math.min((width - left - 14) / A, 1.9), top = 26, x = (v) => left + v * k, y = (v) => top + v * k;
  const dotAt = (p, r, more) => `<circle cx="${x(p[0]).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="${(r * k).toFixed(1)}" stroke="var(--ink)" stroke-width="1.6" ${more}/>`, word = (p, text) => `<text x="${x(p[0]).toFixed(1)}" y="${(y(p[1]) + 5).toFixed(1)}" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">${text}</text>`;
  return plan(width, y(B) + 34, `План лабіринту «${design.title}»: ${A} на ${B} мм, клітинка ${cfg.C} мм, пасток ${m.traps.length}`, name(left, 14, `Зверху. С — старт, Ф — фініш`) + [...m.frame, ...m.walls].map(([a, b, w, h]) => box(x(a), y(b), w * k, h * k)).join('')
    + m.traps.map((p) => dotAt(p, TRAP / 2, 'fill="none"')).join('') + word(m.start, 'С') + word(m.goal, 'Ф') + along(y(0), y(B), left - 16, left - 3, B) + across(x(0), x(A), y(B) + 24, y(B) + 3, A));
}

/** План у натуральну величину, повернутий боком: x іде вздовж аркуша. */
function pattern(design, cfg) {
  const m = made(design.id, cfg), { A, B } = m, at = ([x, y]) => [B - y + 1, x + 1], bar = ([x, y, w, h]) => `<rect x="${B - y - h + 1}" y="${x + 1}" width="${h}" height="${w}" fill="none" stroke="#000" stroke-width=".35"/>`;
  const trap = (p) => { const [x, y] = at(p); return `<circle cx="${x}" cy="${y}" r="${TRAP / 2}" fill="none" stroke="#000" stroke-width=".35"/><path d="M${x - 2} ${y}h4M${x} ${y - 2}v4" stroke="#000" stroke-width=".25"/>`; }, word = (p, text) => { const [x, y] = at(p); return `<text x="${x}" y="${y + 2}" font-size="5" text-anchor="middle">${text}</text>`; };
  return [sheet(B + 2, A + 2, [...m.frame, ...m.walls].map(bar).join('') + m.traps.map(trap).join('') + word(m.start, 'старт') + word(m.goal, 'фініш')
    + `<path d="M${B / 2 - 49} ${A - 6}h100M${B / 2 - 49} ${A - 8}v4M${B / 2 + 51} ${A - 8}v4" fill="none" stroke="#000" stroke-width=".3"/><text x="${B / 2 + 1}" y="${A - 1.6}" font-size="4" text-anchor="middle">тут рівно 100 мм</text>`)];
}

const build = (d) => ({
  id: d.id, title: d.title, about: d.about, steps: steps(d), scene: (title, cfg) => scene(d, title, cfg), drawing: (cfg, width) => drawing(d, cfg, width), pattern: (cfg) => pattern(d, cfg),
  facts: (cfg) => { const m = made(d.id, cfg); return `${many(m.traps.length, 'пастка', 'пастки', 'пасток')}, ${many(m.walls.length, 'перегородка', 'перегородки', 'перегородок')}`; },
  parts: (cfg) => { const m = made(d.id, cfg); return [{ name: 'Дно', count: 1, size: `${m.A} × ${m.B} × ${cfg.P}` }, { name: 'Бортик довгий', count: 2, size: `${m.A} × ${HIGH} × ${R}` }, { name: 'Бортик короткий', count: 2, size: `${m.B - 2 * R} × ${HIGH} × ${R}` }, ...m.lengths.map(([long, count]) => ({ name: 'Перегородка', count, size: `${long} × ${R} × ${R}` }))]; },
  kit: (cfg) => { const m = made(d.id, cfg); return [
    ['Інструменти', ['олівець, лінійка, косинець, шило', 'ножівка з дрібним зубом', `дриль, пір’яне свердло ${TRAP} мм`, 'струбцини або малярний скотч', 'брусок для шліфування', 'копірка, пензлик', 'секундомір']],
    ['Матеріали', [`фанера ${cfg.P} мм: ${m.A} × ${m.B}`, `рейка ${HIGH} × ${R} мм, ${Math.ceil((2 * m.A + 2 * m.B) / 10)} см`, `рейка ${R} × ${R} мм, ${Math.ceil(m.rail / 10)} см`, `металева кулька ⌀ ${BALL} мм, ще одна запасна`, 'клей ПВА', 'шліфувальний папір, зерно 120 і 180', 'фарба зелена й червона, олія або лак']],
  ]; },
  advice: (cfg, sets) => { const m = made(d.id, cfg); return {
    summary: `Дна з фанери ${cfg.P} мм ${m.A} × ${m.B} мм треба ${sets}, рейки ${HIGH} × ${R} мм ${metres((2 * m.A + 2 * m.B) * sets)} м, рейки ${R} × ${R} мм ${metres(m.rail * sets)} м, кульок ⌀ ${BALL} мм ${sets}.`,
    prepare: ['Кульки беріть зі старих підшипників або купіть окремо. Скляна кулька легша і котиться гірше.', `Поміряйте рейку: якщо вона не ${R} мм, коридор стане вужчим або ширшим. Кулька має проходити із запасом хоча б 4 мм.`, 'Зробіть кілька стусел з упором: перегородки пиляються швидко й однаково.', 'Фанера має бути рівна. Поведена не дасть кульці спокою.', 'Хто закінчив раніше, хай придумає свій план: у глухому куті пастка, до фінішу лише один шлях.', 'Готові лабіринти добре підходять для змагання на час.'],
  }; },
});
const built = plans.map(build);

export default withDesigns(built, {
  id: 'labirynt', tech: ['stolyarna'], title: 'Лабіринт із кулькою', grade: '6–8 клас', material: 'фанера й рейка, три складності',
  about: 'Гра, яку роблять самі: нахиляй поле й веди металеву кульку від старту до фінішу повз пастки. Обери легкий, середній або складний план.',
  defaults: { design: '', C: 27, P: 6 },
  summary: ({ design, C, P }) => `${design ? `усі роблять «${built.find((d) => d.id === design)?.title}»` : 'складність учні вибирають самі'}, клітинка ${C} мм, фанера ${P} мм`,
  sizesNote: `Коридор вужчий за клітинку на ${R} мм, бо стільки займає рейка.`, sizes: [['C', 'Клітинка'], ['P', 'Товщина дна']], choices: [],
  looks: [['parts', 'Деталі'], ['ready', 'Готовий']], intro: ['parts', 'ready'],
  cover: (cfg) => { const s = built[1].scene('ready', cfg); s.alt = 'Лабіринт із кулькою: перегородки з рейки, круглі пастки, старт і фініш'; return s; },
  validate({ C, P }) {
    if (!(C >= 25 && C <= 27)) return 'Клітинка має бути від 25 до 27 мм: у вужчій кулька застрягне, а ширша не вміститься на шаблон А4.';
    if (!(P >= 4 && P <= 10)) return 'Дно має бути від 4 до 10 мм завтовшки.';
    return '';
  },
  criteria: [
    ['План', 'перегородки точно на лініях, прохід є', 'одна зсунута', 'прохід перекрито'],
    ['Пастки', 'отвори чисті, на своїх місцях', 'є сколи', 'отвори зсунуто'],
    ['Складання', 'щілин немає, клею не видно', 'є сліди клею', 'перегородки відпадають'],
    ['Гра', 'кулька котиться вільно всюди', 'десь чіпляється', 'застрягає'],
  ],
});
