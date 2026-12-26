// Виріб «Фігурка з полімерної глини»: панда, мишка або сніговик. Фігурка росте від кроку до кроку.
//
// Фігурку складено з еліпсоїдів. Осі дивляться так, як її бачить глядач: r — праворуч, f — до нас, u — вгору,
// a, b, c — півосі вздовж них. Частини малюються в тому порядку, у якому записані, тому дальні стоять раніше.
//   { step, name, color, r, f, u, a, b, c, turn, draw } — step: на якому кроці ліплення частина з’являється
//   turn — поворот у площині малюнка, градуси; draw: 'heart' | 'cone' | 'line' — не еліпсоїд
// Розміри записано для фігурки заввишки 60 мм, інші висоти масштабуються.
//   H — висота фігурки

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { across, along, name, plan } from './plan.js';
import { curve } from './shapes.js';

const COLOR = { white: ['#fbfaf6', 'біла'], black: ['#33323d', 'чорна'], sand: ['#dcb887', 'пісочна'], pink: ['#f3a9ae', 'рожева'], red: ['#d8392f', 'червона'], orange: ['#ef8430', 'помаранчева'], green: ['#5fa36a', 'зелена'], blue: ['#3f86c9', 'блакитна'] };
const X = Math.sqrt(1.5), F = Math.SQRT1_2;          // скільки на малюнку займає 1 мм праворуч і 1 мм до нас
const pair = (part) => [{ ...part, r: -part.r, turn: -(part.turn || 0), ...(part.path && { path: part.path.map(([r, f, u]) => [-r, f, u]) }) }, part];

const animals = [
  {
    id: 'panda', title: 'Панда', facts: 'Два кольори, круглі форми',
    about: 'Панда сидить і тримається на широкому тулубі. Кольорів лише два, зате білу глину треба берегти від чорної.',
    names: ['Зліпи тулуб і лапи', 'Зліпи голову', 'Зроби мордочку'],
    parts: [
      { step: 0, name: 'Тулуб', color: 'white', r: 0, f: 0, u: 15, a: 16, b: 14, c: 15 },
      { step: 0, name: 'Плечі', color: 'black', r: 0, f: 1, u: 25, a: 15.5, b: 13, c: 7 },
      ...pair({ step: 0, name: 'Передня лапа', color: 'black', r: 14.5, f: 6, u: 20, a: 4.8, b: 5, c: 9.5, turn: -24 }),
      ...pair({ step: 0, name: 'Задня лапа', color: 'black', r: 11, f: 15, u: 6.5, a: 6.6, b: 7, c: 6.5 }),
      ...pair({ step: 1, name: 'Вухо', color: 'black', r: 12, f: -2, u: 58, a: 4.6, b: 3, c: 4.8 }),
      { step: 1, name: 'Голова', color: 'white', r: 0, f: 3, u: 44, a: 16.5, b: 14, c: 13.5 },
      ...pair({ step: 2, name: 'Пляма ока', color: 'black', r: 6.4, f: 16, u: 48, a: 3.7, b: 1, c: 5.2, turn: 24 }),
      { step: 2, name: 'Мордочка', color: 'white', r: 0, f: 17, u: 41, a: 6, b: 4, c: 4.6 },
      { step: 2, name: 'Ніс', color: 'black', r: 0, f: 21, u: 45.4, a: 2.4, b: 1.6, c: 1.9 },
      ...pair({ step: 2, name: 'Блік ока', color: 'white', r: 5.8, f: 17, u: 50.4, a: 1, b: .5, c: 1.3 }),
    ],
    how: [
      ['Скачай велику білу кулю, трохи сплющ знизу: це тулуб, він має стояти сам.', 'Із чорної глини розкачай овал, приплюсни й накрий ним плечі. Дві ковбаски стануть передніми лапами, дві кульки задніми. Притисни їх і розгладь стики стеком.'],
      ['Скачай білу кулю й трохи сплющ. Устроми в тулуб зубочистку, залиш зовні 1 см і насади голову.', 'Дві чорні кульки приплюсни, зроби пальцем ямку в кожній і притисни згори до голови.'],
      ['Два чорні овали розкачай тонко, як монетка, і поклади навскіс: вони мають дивитися вниз і вбік. Білу кульку мордочки притисни між ними, нижче.', 'Зверху на мордочку поклади чорний носик, а в очі по крихті білої глини. Рот прокресли голкою.'],
    ],
  },
  {
    id: 'myshka', title: 'Мишка із серцем', facts: 'Одна форма й великі вуха',
    about: 'Мишка тримає серце, яке можна підписати й подарувати. Тулуб і голова — одна крапля, тому нічого не відпаде.',
    names: ['Зліпи тулуб краплею', 'Додай вуха й хвіст', 'Зроби мордочку, серце й лапки'],
    parts: [
      { step: 1, name: 'Хвіст', color: 'pink', draw: 'line', path: [[10, -4, 3], [19, -4, 2], [26, -4, 5], [28, -4, 12], [25, -4, 18]], a: 1.6 },
      ...pair({ step: 1, name: 'Вухо', color: 'sand', r: 14, f: -2, u: 49, a: 7.4, b: 2.4, c: 8.4, turn: 18 }),
      ...pair({ step: 1, name: 'Середина вуха', color: 'pink', r: 14, f: 0, u: 48.4, a: 4.8, b: 1, c: 5.8, turn: 18 }),
      { step: 0, name: 'Тулуб', color: 'sand', r: 0, f: 0, u: 25, a: 15.5, b: 15, c: 25, egg: .26 },
      ...pair({ step: 2, name: 'Око', color: 'black', r: 5.4, f: 12, u: 41, a: 1.7, b: 1, c: 2.1 }),
      { step: 2, name: 'Ніс', color: 'pink', r: 0, f: 14.5, u: 38, a: 2, b: 2, c: 1.7 },
      { step: 2, name: 'Серце', color: 'red', draw: 'heart', r: 0, f: 17, u: 23, a: 8.6, b: 3, c: 8.6 },
      ...pair({ step: 2, name: 'Лапка', color: 'sand', r: 9.6, f: 16, u: 22, a: 5.4, b: 2.6, c: 2.7, turn: 24 }),
    ],
    how: [
      ['Скачай кулю й покатай один її бік між долонями, доки вийде крапля. Широкий кінець постав на стіл і злегка пристукни: мишка має стояти сама.', 'Верх трохи нахили вперед, це буде голова.'],
      ['Дві кульки приплюсни в кружечки, на кожен поклади менший рожевий. Защипни знизу й притисни до голови з боків, стик ззаду розгладь.', 'Розкачай тонку рожеву ковбаску з гострим кінцем, приклади ззаду й обведи збоку навколо тулуба.'],
      ['Очі: дві чорні крихти, скачані в кульки. Ніс: рожева кулька між ними, трохи нижче.', 'Кулю червоної глини перетвори на краплю, приплюсни й зроби вгорі заглибину стеком: вийшло серце. Притисни його спереду, зверху поклади дві лапки.'],
    ],
  },
  {
    id: 'snihovyk', title: 'Сніговик', facts: 'Найпростіший: кулі одна на одній',
    about: 'Чотири сплющені кулі стоять трохи криво, ніби сніговик танцює. Усередині зубочистка, щоб він не розпався.',
    names: ['Склади кулі', 'Зроби обличчя', 'Додай шарф і руки'],
    parts: [
      { step: 0, name: 'Нижня куля', color: 'white', r: 0, f: 0, u: 9.5, a: 16, b: 15, c: 9.8 },
      { step: 0, name: 'Друга куля', color: 'white', r: 2.6, f: 0, u: 24, a: 13.4, b: 12.6, c: 8.4, turn: 5 },
      ...pair({ step: 2, name: 'Рука', color: 'sand', draw: 'line', r: 1, path: [[11, 1, 37], [18, 2, 41], [23, 2, 47]], a: 1.1 }),
      { step: 0, name: 'Третя куля', color: 'white', r: -1.8, f: 0, u: 36.6, a: 11.6, b: 11, c: 7.6, turn: -5 },
      { step: 2, name: 'Кінець шарфа', color: 'red', r: 6.4, f: 11, u: 36, a: 2.4, b: 1, c: 6.6, turn: -14 },
      { step: 2, name: 'Шарф', color: 'red', r: 0, f: 1, u: 43.4, a: 9.6, b: 9.6, c: 2.7 },
      { step: 0, name: 'Голова', color: 'white', r: 0, f: 0, u: 51.2, a: 10, b: 9.6, c: 8.8 },
      ...pair({ step: 1, name: 'Око', color: 'black', r: 3.4, f: 8.6, u: 54.4, a: 1.2, b: .8, c: 1.5 }),
      { step: 1, name: 'Ніс-морквина', color: 'orange', draw: 'cone', r: 0, f: 9, u: 51.6, a: 2.3, to: [10, 13, 51.4] },
      { step: 1, name: 'Ґудзик', color: 'black', r: -1.4, f: 11.6, u: 36, a: 1.2, b: .8, c: 1.2 },
      { step: 1, name: 'Ґудзик', color: 'black', r: 2, f: 13, u: 26, a: 1.3, b: .8, c: 1.3 },
      { step: 1, name: 'Ґудзик', color: 'black', r: 2.4, f: 13.4, u: 20.5, a: 1.3, b: .8, c: 1.3 },
    ],
    how: [
      ['Скачай чотири білі кулі, кожна менша за попередню. Кожну трохи притисни долонею.', 'Постав кулі одну на одну, трохи зсуваючи вбік, і проткни згори зубочисткою. Зверху насади голову. Нижня куля має стояти рівно.'],
      ['Морквину скачай із помаранчевої глини: кулька, потім конус. Зроби голкою кілька поперечних рисок і притисни посередині обличчя.', 'Очі й ґудзики зроби з чорних крихт, рот прокресли голкою.'],
      ['Розкачай червону смужку, оберни навколо шиї, кінець опусти на груди. Бахрому наріж стеком.', 'Руки зроби з двох шматочків дроту, обліплених пісочною глиною: інакше вони зламаються.'],
    ],
  },
];

const volume = ({ a, b = a, c = a, draw, path, to, f, u, r }) => {
  if (draw === 'line') return Math.PI * a * a * path.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, n) => v - path[i][n])), 0);
  if (draw === 'cone') return Math.PI * a * a * Math.hypot(to[0] - r, to[1] - f, to[2] - u) / 3;
  if (draw === 'heart') return 2.6 * a * c * b;
  return 4 / 3 * Math.PI * a * b * c;
};
/** Діаметр кульки, з якої виходить частина, у міліметрах. */
const ball = (part, k) => Math.max(1, Math.round(2 * k * Math.cbrt(volume(part) * .75 / Math.PI)));
/** Однакові частини разом: { name, color, count, d }. */
function balls(animal, { H }) {
  const out = [];
  for (const part of animal.parts) { const d = ball(part, H / 60), same = out.find((p) => p.name === part.name && p.color === part.color); if (same) same.count++; else out.push({ name: part.name, color: part.color, count: 1, d, step: part.step }); }
  return out.sort((a, b) => a.step - b.step || b.d - a.d);
}

const mix = (hex, to, t) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t))})`;
/** Частини фігурки, що стоїть у точці [x, y, z]. list — які саме, lift — підняти ті, чий крок дорівнює fresh. */
function clay(s, id, [x, y, z], list, k, { fresh = -1, lift = 0 } = {}) {
  const at3 = ([r, f, u], up) => [x + (r + f) * F * k, y + (f - r) * F * k, z + (u + up) * k], up = (p) => (p.step === fresh ? lift : 0), reach = (p) => (p.path ? p.path.map((q) => [q, p.a, p.a]) : [[[p.r, p.f, p.u], p.a, p.c || p.a]]);
  const ends = list.flatMap((p) => reach(p).flatMap(([q, a, c]) => [-1, 1].flatMap((i) => [-1, 1].map((j) => at3([q[0] + i * a, q[1], q[2] + j * c], up(p)))))), pick = (m) => [0, 1, 2].map((i) => m(...ends.map((p) => p[i])));
  const base = list.filter((p) => !p.path && p.u < 26), cast = (base.length ? base : list).filter((p) => p.r != null).flatMap((p) => Array.from({ length: 8 }, (_, i) => i * Math.PI / 4).flatMap((t) => [-.6, .6].map((h) => at3([p.r + p.a * .9 * Math.cos(t), p.f + (p.b || p.a) * .9 * Math.sin(t), p.u + h * (p.c || p.a)], 0))));
  const top = list.filter((p) => p.a > 8), casts = top.flatMap((p) => Array.from({ length: 8 }, (_, i) => i * Math.PI / 4).map((t) => at3([p.r + p.a * .8 * Math.cos(t), p.f + p.b * .8 * Math.sin(t), p.u], 0)));
  s.add(id, pick(Math.min), pick(Math.max), 0, { framed: true, cast: [...cast, ...casts], draw: ({ at, print, k: zoom }) => list.map((p) => {
    const hex = COLOR[p.color][0], edge = print ? '#000' : p.color === 'white' ? '#8d8a80' : mix(hex, 0, .55), thin = print ? .8 : 1.1, m = zoom * k, here = (q) => at(at3(q, up(p)));
    const tone = (t) => (print ? mix(hex, 255, .35 + .3 * t) : p.color === 'black' ? mix(hex, 255, .24 * t) : mix(hex, t < .5 ? 40 : 255, t < .5 ? (.5 - t) * .55 : (t - .5) * .5));
    if (p.draw === 'line') {
      const line = `M${curve(p.path.map(here), 6).map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}`, wide = p.a * 2 * m;
      return `<path d="${line}" fill="none" stroke="${edge}" stroke-width="${(wide + 2 * thin).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${line}" fill="none" stroke="${tone(.5)}" stroke-width="${wide.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    const c = here([p.r, p.f, p.u]);
    if (p.draw === 'cone') {
      const e = here(p.to), L = Math.hypot(e[0] - c[0], e[1] - c[1]) || 1, n = [-(e[1] - c[1]) / L * p.a * m, (e[0] - c[0]) / L * p.a * m];
      return `<path d="M${c[0] + n[0]} ${c[1] + n[1]}L${e[0]} ${e[1]}L${c[0] - n[0]} ${c[1] - n[1]}A${p.a * m} ${p.a * m} 0 0 1 ${c[0] + n[0]} ${c[1] + n[1]}Z" fill="${tone(.55)}" stroke="${edge}" stroke-width="${thin}" stroke-linejoin="round"/>`;
    }
    const rx = p.a * X * m, ry = Math.hypot(p.b * F, p.c) * m, egg = p.egg || 0;
    if (p.draw === 'heart') {
      const half = curve([[0, .5], [.32, .9], [.74, .88], [.98, .45], [.76, -.16], [0, -.95]], 4), ring = [...half, ...half.slice(1, -1).map(([u, v]) => [-u, v]).reverse()], path = (q, dx = 0, dy = 0) => `M${ring.map(([u, v]) => `${(c[0] + (u * q + dx) * rx).toFixed(1)} ${(c[1] - (v * q + dy) * ry).toFixed(1)}`).join('L')}Z`;
      return `<path d="${path(1)}" fill="${tone(.3)}" stroke="${edge}" stroke-width="${thin * 1.4}" stroke-linejoin="round"/>` + [[.9, .5], [.72, .62], [.5, .72]].map(([q, t]) => `<path d="${path(q, -.04, .05)}" fill="${tone(t)}"/>`).join('');
    }
    // Куля: темний край, далі дедалі світліші плями, зсунуті до світла ліворуч угорі. egg звужує верх
    const oval = (q, dx, dy) => (egg ? `<path d="M${Array.from({ length: 40 }, (_, i) => { const t = i / 20 * Math.PI, v = Math.sin(t); return `${(c[0] + rx * (dx + q * Math.cos(t) * (1 - egg * (v + .15)))).toFixed(1)} ${(c[1] - ry * (dy + q * v)).toFixed(1)}`; }).join('L')}Z"`
      : `<ellipse cx="${(c[0] + rx * dx).toFixed(1)}" cy="${(c[1] - ry * dy).toFixed(1)}" rx="${(rx * q).toFixed(1)}" ry="${(ry * q).toFixed(1)}"`);
    const small = rx < 5, body = `${oval(1, 0, 0)} fill="${tone(small ? .5 : .26)}" stroke="${edge}" stroke-width="${small ? thin * .7 : thin}"/>`;
    const glow = small ? '' : [[.93, -.03, .04, .36], [.84, -.07, .09, .45], [.72, -.12, .14, .53], [.56, -.18, .2, .62], [.38, -.24, .27, .72], [.18, -.3, .36, .86]].map(([q, dx, dy, t]) => `${oval(q, dx, dy)} fill="${tone(t)}"/>`).join('');
    return p.turn ? `<g transform="rotate(${p.turn} ${c[0].toFixed(1)} ${c[1].toFixed(1)})">${body}${glow}</g>` : body + glow;
  }).join('') });
}
const sphere = (color, d) => ({ step: 0, color, r: 0, f: 0, u: d / 2, a: d / 2, b: d / 2, c: d / 2 });

function scene(animal, name, cfg) {
  const k = cfg.H / 60, s = createScene(), { parts } = animal, upTo = (n) => parts.filter((p) => p.step <= n);
  /** Кульки рядами, як їх роблять перед ліпленням. */
  const row = (list, x0, y0, wide) => { let x = x0, y = y0, deep = 0; for (const [i, p] of list.entries()) for (let n = 0; n < p.count; n++) { const d = Math.max(p.d, 2.4); if (x + d > x0 + wide) { x = x0; y += deep + 5; deep = 0; } clay(s, `ball${i}-${n}`, [x + d / 2, y + d / 2, 0], [sphere(p.color, d)], 1); x += d + 5; deep = Math.max(deep, d); } };
  const building = (n) => () => {
    clay(s, 'figure', [0, 0, 0], upTo(n), k);
    s.pad = [1.4, 1.4, 1.4, 1.4];
    s.alt = `${animal.title}: ${animal.names[n].toLowerCase()}`;
    if (n < 2) return;
    s.alt = `${animal.title}: усі частини на місці`;
  };
  const oven = () => {
    s.slab('tray', [[0, 0], [150, 0], [150, 110], [0, 110]].map(([u, v]) => [u - 75, v - 55]), -5, 0, 2, { mat: 'steel' });
    s.slab('sheet', [[0, 0], [134, 0], [134, 94], [0, 94]].map(([u, v]) => [u - 67, v - 47]), .1, .8, 2, { mat: 'white' });
    s.ground = -5;
  };
  const draw = {
    parts() {
      row(balls(animal, cfg), 0, 0, 74 * k);
      s.label([ballsAt(animal, cfg)[0], ballsAt(animal, cfg)[1], balls(animal, cfg)[0].d], [2.4, -2.6], `кулька ${balls(animal, cfg)[0].d} мм`);
      s.pad = [3.4, 3, 1.4, 1.4];
      s.alt = `Кульки глини різного розміру, з яких вийде ${animal.title.toLowerCase()}`;
    },
    ready() {
      clay(s, 'figure', [0, 0, 0], parts, k);
      s.alt = `Готова фігурка з полімерної глини: ${animal.title.toLowerCase()}`;
    },
    knead() {
      const used = [...new Set(parts.map((p) => p.color))];
      used.forEach((color, i) => {
        const [mat, y] = [{ white: 'white', black: 'coal', sand: 'cream', pink: 'pink', red: 'red', orange: 'orange' }[color], i * 34];
        s.add(`block${i}`, [0, y, 0], [52, y + 24, 12], 0, { mat, decals: [1, 2, 3].map((n) => ({ face: 2, a: [n * 13 - .5, y, 0], b: [n * 13 + .5, y + 24, 0], fill: 'rgb(0 0 0 / .18)' })) });
        clay(s, `lump${i}`, [88, y + 12, 0], [sphere(color, 24)], 1);
        s.arrows.push({ path: [[58, y + 12, 6], [70, y + 12, 6]], width: 2.4 });
      });
      s.label([88, 12, 24], [2, -2.6], 'м’яка|й без тріщин');
      s.pad = [3.2, 3.4, 1.4, 1.2];
      s.alt = 'Брусочки полімерної глини розминають у руках до м’яких кульок';
    },
    step0: building(0), step1: building(1), step2: building(2),
    bake() {
      oven();
      clay(s, 'figure', [0, 0, 1], parts, k);
      s.label([60, 10, 1], [1, 3.4], 'пергамент');
      s.label([75, 40, -3], [1.4, 2.4], 'деко');
      s.pad = [1.2, 2.4, 2.4, 1.2];
      s.alt = 'Фігурка стоїть на деку, застеленому пергаментом, перед запіканням';
    },
  };
  draw.balls = draw.parts;
  (draw[name] || draw.ready)();
  return s;
}
const ballsAt = (animal, cfg) => { const { d } = balls(animal, cfg)[0]; return [d / 2, d / 2]; };

const steps = (animal) => (cfg) => {
  const k = cfg.H / 60, list = balls(animal, cfg), say = (n) => list.filter((p) => p.step === n).map((p) => `${p.name.toLowerCase()} ${p.count > 1 ? `${p.count} × ` : ''}${p.d} мм`).join(', ');
  return [
    { id: 'knead', stage: 'Підготовка', title: 'Розімни глину', text: ['Застели стіл пергаментом або склом, помий руки. Кожен колір розминай 3–5 хвилин, доки він стане м’яким і не тріскатиметься на згині.', 'Починай зі світлого. Після темного руки протри вологою серветкою: чорна крихта на білому лишиться назавжди.'], warn: 'Глину не бери до рота, а стек і форми після неї не клади до посуду, з якого їдять.', checks: ['Глина не тріскається', 'Руки й стіл чисті'] },
    { id: 'balls', stage: 'Підготовка', title: 'Відміряй кульки', text: ['Кожна частина починається з кульки. Діаметри є в таблиці деталей і на картці: скачай кульку й приклади до лінійки.', 'Парні частини роби з однієї ковбаски, розрізаної навпіл: так вони вийдуть однакові. Готові кульки накрий плівкою, щоб не збирали пил.'], checks: ['Парні кульки однакові', 'Є всі кульки з таблиці'], teacher: { text: 'Кульки перевірено' } },
    ...animal.names.map((title, n) => ({ id: `step${n}`, stage: 'Ліплення', title, text: [`Кульки для цього кроку: ${say(n)}.`, ...animal.how[n]], checks: [['Фігурка стоїть сама', 'Частини тримаються міцно', 'Сидить рівно, обидва боки однакові'][n], ['Відбитків пальців немає', 'Стики розгладжено', 'Дрібні деталі притиснуто'][n]] })),
    { id: 'bake', stage: 'Запікання', title: 'Запечи', text: ['Постав фігурку на пергамент. Відбитки пальців розгладь вологим пальцем: після запікання їх уже не прибрати.', `Температуру й час візьми з упаковки саме своєї глини: у різних марок вони різні. Для багатьох це 110–130 °C, а час залежить від найтовщого місця. Тут воно ${Math.round(2 * k * Math.max(...animal.parts.map((p) => Math.min(p.a, p.b || 99, p.c || 99))))} мм.`, 'Фігурка м’яка, доки гаряча. Не чіпай її, доки повністю не охолоне.'],
      warn: 'Запікає лише дорослий, з увімкненою витяжкою або відчиненим вікном. Перегріта глина темніє й виділяє їдкий дим: тоді вимкни духовку, відчини вікна й вийди з кімнати.', teacher: { text: 'Фігурку запечено, вона охолола' }, checks: ['Температуру звірено з упаковкою'], pause: 'Запікання й охолодження займають решту уроку. Можна забрати фігурки на запікання й віддати наступного разу.' },
    { id: 'final', stage: 'Запікання', title: 'Оціни свою роботу', rating: true, checks: [], text: ['Постав фігурку на стіл і подуй на неї: вона має стояти. Дрібну деталь, що відпала, приклей суперклеєм разом із учителем. Тоді постав собі бали. Оцінку ставить учитель.'] },
  ];
};

/** Вага глини кожного кольору, г: густина приблизно 1,8 г/см³, запас п’ята частина. */
const weights = (animal, { H }) => { const sum = {}; for (const p of animal.parts) sum[p.color] = (sum[p.color] || 0) + volume(p) * (H / 60) ** 3 * 1.8 / 1000 * 1.2; return Object.entries(sum).map(([color, g]) => [COLOR[color][1], Math.max(1, Math.ceil(g))]); };

/** Креслення: фігурка спереду з розмірами й кульки в натуральну величину, якщо вистачає місця. */
function drawing(animal, cfg, width) {
  const k = cfg.H / 60, boxes = animal.parts.flatMap((p) => (p.path ? p.path.map((q) => [q[0], q[2], p.a, p.a]) : [[p.r, p.u, p.a, p.c || p.a]])), left = Math.min(...boxes.map((b) => b[0] - b[2])), right = Math.max(...boxes.map((b) => b[0] + b[2])), top = Math.max(...boxes.map((b) => b[1] + b[3]));
  const z = Math.min((width - 60) / ((right - left) * k), 210 / (top * k), 4), y0 = 26 + top * k * z, x0 = 46 - left * k * z, q = (v) => (v * k * z).toFixed(1), fill = (c) => `fill="${COLOR[c][0]}" stroke="var(--ink)" stroke-width="1.4"`;
  const front = animal.parts.map((p) => {
    if (p.draw === 'line') return `<path d="M${curve(p.path.map((e) => [x0 + e[0] * k * z, y0 - e[2] * k * z]), 5).map((e) => e.map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(--ink)" stroke-width="${(p.a * 2 * k * z + 2.4).toFixed(1)}" stroke-linecap="round"/><path d="M${curve(p.path.map((e) => [x0 + e[0] * k * z, y0 - e[2] * k * z]), 5).map((e) => e.map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${COLOR[p.color][0]}" stroke-width="${q(p.a * 2)}" stroke-linecap="round"/>`;
    const [cx, cy] = [x0 + p.r * k * z, y0 - p.u * k * z];
    if (p.draw === 'heart') { const h = curve([[0, .5], [.32, .9], [.74, .88], [.98, .45], [.76, -.16], [0, -.95]], 4), ring = [...h, ...h.slice(1, -1).map(([u, v]) => [-u, v]).reverse()]; return `<path d="M${ring.map(([u, v]) => `${(cx + u * p.a * k * z).toFixed(1)} ${(cy - v * p.c * k * z).toFixed(1)}`).join('L')}Z" ${fill(p.color)}/>`; }
    if (p.egg) return `<path d="M${Array.from({ length: 40 }, (_, i) => { const t = i / 20 * Math.PI, v = Math.sin(t); return `${(cx + p.a * k * z * Math.cos(t) * (1 - p.egg * (v + .15))).toFixed(1)} ${(cy - p.c * k * z * v).toFixed(1)}`; }).join('L')}Z" ${fill(p.color)}/>`;
    if (p.draw === 'cone') return `<path d="M${cx.toFixed(1)} ${(cy - p.a * k * z).toFixed(1)}L${(x0 + p.to[0] * k * z).toFixed(1)} ${(y0 - p.to[2] * k * z).toFixed(1)}L${cx.toFixed(1)} ${(cy + p.a * k * z).toFixed(1)}Z" ${fill(p.color)}/>`;
    return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${q(p.a)}" ry="${q(p.c)}" ${fill(p.color)}${p.turn ? ` transform="rotate(${p.turn} ${cx.toFixed(1)} ${cy.toFixed(1)})"` : ''}/>`;
  }).join('');
  return plan(width, y0 + 34, `Креслення: ${animal.title} спереду, заввишки ${Math.round(top * k)} мм`, name(46, 14, 'Спереду') + front + along(26, y0, 30, 43, Math.round(top * k)) + across(46, 46 + (right - left) * k * z, y0 + 24, y0 + 3, Math.round((right - left) * k)));
}

const build = (a) => ({
  id: a.id, title: a.title, facts: () => a.facts, about: a.about, steps: steps(a), scene: (name, cfg) => scene(a, name, cfg), drawing: (cfg, width) => drawing(a, cfg, width),
  parts: (cfg) => balls(a, cfg).map((p) => ({ name: `${p.name}, ${COLOR[p.color][1]}`, count: p.count, size: `кулька ⌀ ${p.d}` })),
  kit: (cfg) => [
    ['Інструменти', ['скло, плитка або пергамент на стіл', 'стек або пластиковий ніж', 'голка чи зубочистка для дрібних ліній', 'лінійка', 'вологі серветки', 'деко, духовка з термометром (для вчителя)']],
    ['Матеріали', [...weights(a, cfg).map(([color, g]) => `полімерна глина ${color}, ${g} г`), 'дерев’яна зубочистка всередину', ...(a.id === 'snihovyk' ? ['дріт 1 мм на руки, 6 см'] : []), 'плівка, щоб накривати']],
  ],
  advice: (cfg, sets) => ({
    summary: `Глини на ${sets} фігурок: ${weights(a, cfg).map(([color, g]) => `${color} ${g * sets} г`).join(', ')}. П’яту частину додано про запас.`,
    prepare: ['Купуйте глину однієї марки: температура запікання в них різна, і в одній духовці можна спекти лише однакову. Температуру й час читайте на упаковці.', 'Перевірте духовку окремим термометром: шкільні та домашні часто показують неточно. Спершу спечіть пробну кульку.', 'Посуд і форми, у яких пекли глину, для їжі більше не використовуйте.',
      'Білу глину видавайте першою, чорну й червону останніми.', 'Тверду глину покладіть на пів години в пакеті в теплу, не гарячу воду. Мікрохвильовка не підходить.', 'Фігурки складайте на деко з іменами на пергаменті.'],
  }),
});
const ready = animals.map(build);

export default withDesigns(ready, {
  id: 'figurka', tech: ['lipka'], title: 'Фігурка з полімерної глини', grade: '5–7 клас', material: 'полімерна глина, три фігурки',
  about: 'Фігурку ліплять із кульок, які відміряють лінійкою, а потім дорослий запікає її в духовці. Після цього вона тверда й не боїться води.',
  defaults: { design: '', H: 60 },
  summary: ({ design, H }) => `${design ? `усі ліплять «${ready.find((d) => d.id === design)?.title}»` : 'фігурку учні вибирають самі'}, приблизно ${H} мм заввишки`,
  sizesNote: 'Від висоти залежать усі кульки. Що товща фігурка, то довше її запікати.', sizes: [['H', 'Висота фігурки']], choices: [],
  looks: [['parts', 'Кульки'], ['ready', 'Готова']], intro: ['parts', 'ready'],
  cover: (cfg) => {
    const d = cfg.H * .56, s = together([[ready[0].scene('ready', cfg), -d, d], [ready[2].scene('ready', cfg), 0, 0], [ready[1].scene('ready', cfg), d, -d]]);
    s.alt = 'Три фігурки з полімерної глини: панда, сніговик і мишка із серцем';
    return s;
  },
  validate: ({ H }) => (H >= 40 && H <= 90 ? '' : 'Фігурка має бути від 40 до 90 мм: у меншій надто дрібні деталі, а товща не пропечеться.'),
  criteria: [
    ['Форма', 'схожа, пропорції правильні', 'одна частина завелика або замала', 'важко впізнати'],
    ['З’єднання', 'усе тримається, стики гладенькі', 'видно один стик', 'частини відпадають'],
    ['Чистота', 'кольори чисті, без відбитків', 'є кілька відбитків', 'кольори змішалися або багато пилу'],
    ['Стійкість', 'стоїть сама', 'трохи хитається', 'падає'],
  ],
});
