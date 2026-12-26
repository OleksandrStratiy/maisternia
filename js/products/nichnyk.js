// Виріб «Нічник»: чотири стінки з фанери з прорізним малюнком, калька всередині, світлодіодна гірлянда.
//
// Малюнок — віконця [u, v] для стінки 110 × 160 мм: u від середини, v від низу. На інші розміри вони розтягуються.
// Місток між віконцями має бути хоча б 5 мм, інакше він відламається.
//   A — ширина зовні, H — висота, P — товщина фанери. Бічні стінки вужчі на дві товщини.

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { WIRE, cord } from '../draw.js';
import { GLUE, finish, hold } from './dribnytsi.js';
import { across, along, contour, name, plan } from './plan.js';
import { arc, dot, rect } from './shapes.js';
import { DRILL } from './servetnytsia/shared.js';
import { FRET, PLY, board, inside, kite, ruler, shift, template } from './shablon.js';

const FLOOR = 10, BORE = 1.5;      // дно, отвір під пилку
const star = (r, u, v) => Array.from({ length: 10 }, (_, i) => { const t = (90 + i * 36) * Math.PI / 180, q = i % 2 ? r * .45 : r; return [u + q * Math.cos(t), v + q * Math.sin(t)]; });
const spruce = (u, v, w, h) => [[u - w / 2, v], [u - w * .22, v + h * .36], [u - w * .36, v + h * .36], [u - w * .12, v + h * .7], [u - w * .24, v + h * .7], [u, v + h], [u + w * .24, v + h * .7], [u + w * .12, v + h * .7], [u + w * .36, v + h * .36], [u + w * .22, v + h * .36], [u + w / 2, v]];

const designs = [
  { id: 'nebo', title: 'Зоряне небо', facts: 'Місяць і зірки', about: 'Місяць і зірки, а на стінах кімнати від них лягають світлі плями. Віконця окремі, тому стінка міцна.',
    cuts: [[...arc(-14, 112, 25, 40, 320, 18), ...arc(-2, 112, 20, 305, 55, 12)], star(12, 27, 132), star(9, 30, 100), star(14, 20, 68), star(10, -28, 66), star(8, -4, 48), star(11, -24, 36), star(9, 28, 34)] },
  { id: 'lis', title: 'Ліс', facts: 'Одне велике віконце, багато кутів', about: 'Темні ялинки на тлі світлого неба. Віконце одне, але в кожному кутику пилку треба повертати на місці.',
    cuts: [[...[[-31, 42, 20, 50], [-12, 42, 18, 72], [10, 42, 22, 44], [32, 42, 18, 60]].flatMap((a) => spruce(...a)), [42, 146], [-42, 146]], star(9, 0, 27), star(6, -26, 26), star(6, 26, 26)] },
  { id: 'mereka', title: 'Мережка', facts: 'Прямі лінії, геометричний візерунок', about: 'Ромби рядами, як на рушниках. Усі лінії прямі, помилку видно менше, тому починати найкраще з неї.',
    cuts: [...[36, 80, 124].flatMap((v) => [-28, 0, 28].map((u) => shift(kite(-18, 18, 0, 11), u, v))), ...[58, 102].flatMap((v) => [-14, 14].map((u) => shift(kite(-14, 14, 0, 8), u, v))), ...[58, 102].flatMap((v) => [-36, 36].map((u) => shift(kite(-9, 9, 0, 5), u, v)))] },
];

/** Стінка завширшки w: малюнок той самий, стиснений під вужчу бічну. */
function panel(design, { A, H, P }, w = A - 2 * P) {
  const ku = (A - 2 * P) / 102, kv = H / 160, cuts = design.cuts.map((cut) => cut.map(([u, v]) => [w / 2 + u * ku, v * kv]));
  return { outline: rect(w, H), cuts, lines: [], hole: inside(cuts[0]), w, h: H };
}

function scene(design, name, cfg) {
  const { A, H, P } = cfg, s = createScene(), I = A - 2 * P, front = panel(design, cfg, A), side = panel(design, cfg);
  const steps = board(s, side, P, BORE);
  /** Стінка з віконцями: axis 1 — передня, 0 — права. */
  const wall = (id, axis, from, w, art, { lit = false, up = 0, extra = {} } = {}) => {
    const a = axis ? [0, from, up] : [from, P, up], b = axis ? [w, from + P, up + H] : [from + P, P + w, up + H], fill = lit ? '#fff2ad' : '#2a1c0e';
    return s.add(id, a, b, 2, { mat: 'ply', plates: art.cuts.map((cut) => ({ face: axis, shape: axis ? cut.map(([u, v]) => [v, u]) : cut, thick: .02, fill, side: fill })), ...extra });
  };
  const box = (lit, { front: closed = true, up = 0 } = {}) => {
    s.add('floor', [P, P, up], [A - P, A - P, up + FLOOR], 0, { mat: 'wood' });
    s.add('back', [0, 0, up], [A, P, up + H], 2, { mat: 'ply' }); s.add('left', [0, P, up], [P, A - P, up + H], 2, { mat: 'ply' });
    wall('right', 0, A - P, I, side, { lit, up });
    if (closed) wall('front', 1, A - P, A, front, { lit, up });
  };
  const lights = (z = FLOOR) => s.add('lights', [P + 6, P + 6, z], [A - P - 6, A - P - 6, z + H * .6], 0, { framed: true, draw: (tools) => {
    const R = I * .3, path = Array.from({ length: 25 }, (_, i) => { const t = i / 24 * 5 * Math.PI; return [A / 2 + R * Math.cos(t), A / 2 + R * Math.sin(t), z + 4 + i / 24 * H * .5]; });
    return cord(path, 1.4, WIRE)(tools) + path.filter((_, i) => i % 3 === 0).map((p) => { const [x, y] = tools.at(p), r = 4 * tools.k; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 2).toFixed(1)}" fill="${tools.print ? 'none' : 'rgb(255 240 150 / .4)'}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${tools.print ? '#fff' : '#fff6c8'}" stroke="#8a6a1c"/>`; }).join('');
  } });
  const draw = {
    ...steps,
    parts() {
      const g = 10; let x = 0;
      [front, front, side, side].forEach((art, i) => { s.slab(`wall${i}`, art.outline.map(([u, v]) => [x + u, H - v]), 0, P, 2, { ...PLY, grain: Math.PI / 2, cuts: art.cuts.map((c) => c.map(([u, v]) => [x + u, H - v])) }); x += art.w + g; });
      s.add('floor', [0, H + 16, 0], [I, H + 16 + I, FLOOR], 0);
      s.dims.push({ from: [0, H, 0], to: [0, 0, 0], out: [-1, 0, 0], text: H });
      s.label([I / 2, H + 16 + I / 2, FLOOR], [-3, 2], 'дно'); s.pad = [2.6, 1.2, 1.4, 1.8]; s.alt = 'Чотири стінки з віконцями й дно';
    },
    ready() { box(true); s.add('glow-back', [P, P, FLOOR], [A - P, P + .6, H - 3], 0, { mat: 'glow' }); s.add('glow-left', [P, P + .6, FLOOR], [P + .6, A - P, H - 3], 0, { mat: 'glow' }); s.alt = `Нічник «${design.title}» світиться крізь прорізи`; },
    paper() {
      s.slab('wall', side.outline.map(([u, v]) => [u, H - v]), 0, P, 2, { ...PLY, grain: Math.PI / 2, cuts: side.cuts.map((c) => c.map(([u, v]) => [u, H - v])) });
      s.slab('sheet', rect(I - 6, H - FLOOR - 8).map(([u, v]) => [u + 3, v + 4]), P + 40, P + 40.6, 2, { mat: 'white', fly: true });
      s.arrows.push({ path: [[I + 12, H * .5, P + 38], [I + 12, H * .5, P + 4]] }); hold(s, [I + 24, H * .9, 0], [.9, -.2, .4], GLUE, 'glue');
      s.label([I * .3, 6, P + 41], [-2, -3], 'калька|зі споду'); s.pad = [3, 1.6, 1.4, 1.6]; s.alt = 'Зі споду до стінки клеять кальку, вона розсіює світло';
    },
    box() {
      box(false, { front: false }); wall('front', 1, A + 46, A, front, { extra: { fly: true } });
      s.arrows.push({ path: [[A + 14, A + 60, H * .3], [A + 14, A + 8, H * .3]] }); s.label([A * .5, A - P, FLOOR * .6], [-6, -1], 'клей'); s.pad = [1.4, 1.6, 1.6, 1.6]; s.alt = 'Стінки клеять до дна й одна до одної, передню ставлять останньою';
    },
    light() {
      s.add('floor', [P, P, 0], [A - P, A - P, FLOOR], 0); lights();
      s.add('case', [A + 26, 10, 0], [A + 58, 78, 16], 0, { mat: 'coal' }); s.add('wire', [A - P, 40, 0], [A + 26, 48, 6], 0, { draw: cord([[A * .8, A * .5, FLOOR + 3], [A - 2, 46, FLOOR], [A + 12, 42, 3], [A + 27, 44, 6]], 1.6, WIRE) });
      s.label([A + 58, 44, 12], [1, -3], 'батарейки|2 × АА'); s.label([A * .5, A * .5, FLOOR + H * .5], [-3, -2.4], 'гірлянда|спіраллю'); s.pad = [3, 3, 1.4, 1.6]; s.alt = 'На дні закріплено гірлянду-спіраль, дріт іде до коробки з батарейками';
    },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (cfg) => {
  const { A, H, P } = cfg, I = A - 2 * P;
  return [
    { id: 'mark', stage: 'Стінки', title: 'Розміть чотири стінки', text: [`Дві стінки ${A} × ${H} мм і дві ${I} × ${H} мм. Накресли їх під косинець, пропил 3 мм між ними.`, 'Переведи малюнок копіркою на кожну стінку, серединою до середини. Познач, де в кожної низ.'], checks: ['Кути прямі', 'Малюнок на всіх стінках на одній висоті'], teacher: { text: 'Розмітку перевірено' } },
    { id: 'drill', stage: 'Стінки', title: 'Просвердли отвори під пилку', text: ['У кожному віконці, за 3–4 мм від лінії, просвердли отвір 3 мм. Підклади обрізок і притисни струбциною.'], warn: DRILL, teacher: { text: 'Деталь затиснуто, свердло закріплено', first: true }, checks: ['Отвір є в кожному віконці', 'Жоден не зачепив лінію'] },
    { id: 'windows', stage: 'Стінки', title: 'Випиляй віконця', text: ['Відпусти верхній кінець пилки, просунь її в отвір і знову натягни. Випилюй від середини стінки до країв, спершу дрібні віконця.', 'У гострому куті порухай пилкою на місці й поволі поверни фанеру. Не вийшло — витягни пилку й підійди до кута з другого боку.', 'Самі стінки відпиляй по контуру в останню чергу.'], warn: FRET, checks: ['Містки між віконцями цілі', 'Лінію видно'] },
    { id: 'clean', stage: 'Стінки', title: 'Зачисть', text: ['Віконця пройди надфілями, площини папером на бруску: зерно 120, потім 180. Склади парні стінки разом і зрівняй краї.'], checks: ['Скалок немає', 'Парні стінки однакові'] },
    { id: 'paper', stage: 'Складання', title: 'Підклей кальку', text: ['Покрий стінки лаком або морилкою знадвору й дай висохнути.', `Зі споду наклей кальку ${I - 6} × ${H - FLOOR - 8} мм. Від низу лиши ${FLOOR} мм вільними, там буде дно. Клей клади тонко, крапками.`], checks: ['Калька натягнута, без хвиль', 'Низ стінки вільний'] },
    { id: 'box', stage: 'Складання', title: 'Склей короб', text: [`Дно ${I} × ${I} мм з дошки ${FLOOR} мм. У задній стінці внизу пропиляй паз 5 мм для дроту.`, 'Приклей до дна задню стінку, потім бічні між передньою й задньою, останню передню. Стягни малярським скотчем або гумками й перевір косинцем.'], checks: ['Кути прямі', 'Зайвий клей витерто'], pause: 'Клей сохне щонайменше годину, краще до наступного уроку.', teacher: { text: 'Короб перевірено' } },
    { id: 'light', stage: 'Складання', title: 'Постав світло', text: ['Скрути гірлянду спіраллю навколо паперової трубки й закріпи трубку на дні. Дріт виведи крізь паз назад, коробку з батарейками приклей ззаду на двобічний скотч.', 'Увімкни й подивися в темряві: яскраву точку закрий ще одним шаром кальки.'], warn: 'Лише світлодіоди на батарейках. Справжню свічку чи лампу на 220 В ставити не можна: фанера й калька загоряться.', checks: ['Світить рівно', 'До вимикача легко дістати'] },
    finish('Складання', 'Вимкни світло в кімнаті й увімкни нічник: увесь малюнок має читатися.'),
  ];
};

function drawing(design, cfg, width) {
  const { A, H, P } = cfg, art = panel(design, cfg, A), k = Math.min((width - 60) / A, 300 / H), x0 = 44 + (width - 60 - A * k) / 2, top = 26, y = (v) => top + (H - v) * k, to = (c) => c.map(([u, v]) => [x0 + u * k, y(v)]);
  return plan(width, y(0) + 40, `Стінка нічника ${A} на ${H} мм`, name(4, 14, `Передня стінка. Бічна вужча: ${A - 2 * P} мм`) + contour(to(art.outline)) + art.cuts.map((c) => contour(to(c))).join('') + along(y(H), y(0), x0 - 18, x0 - 3, H) + across(x0, x0 + A * k, y(0) + 24, y(0) + 3, A));
}

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps, scene: (name, cfg) => scene(d, name, cfg),
  parts: ({ A, H, P }) => [{ name: 'Передня й задня стінки', count: 2, size: `${A} × ${H} × ${P}` }, { name: 'Бічна стінка', count: 2, size: `${A - 2 * P} × ${H} × ${P}` }, { name: 'Дно', count: 1, size: `${A - 2 * P} × ${A - 2 * P} × ${FLOOR}` }],
  kit: ({ A, H, P }) => [['Інструменти', ['олівець, лінійка, косинець, копірка', 'лобзик, випилювальний столик', 'дриль, свердло 3 мм, струбцина', 'надфілі, брусок для шліфування', 'малярський скотч або гумки', 'захисні окуляри']], ['Матеріали', ['надрукований шаблон', `фанера ${P} мм: ${2 * A + 2 * (A - 2 * P) + 20} × ${H + 10} мм`, `дощечка ${FLOOR} мм на дно`, 'калька або пергамент', 'гірлянда-роса на 2 батарейках АА, 1–2 м', 'клей ПВА, лак', 'пилки для лобзика, 5 штук', 'шліфувальний папір: зерно 120 і 180']]],
  drawing: (cfg, width) => drawing(d, cfg, width), pattern: (cfg) => [template(panel(d, cfg, cfg.A), BORE), ruler()],
  advice: (cfg, sets) => { const w = 2 * cfg.A + 2 * (cfg.A - 2 * cfg.P) + 20; return { summary: `Фанери ${cfg.P} мм треба ${sets} заготовок ${w} × ${cfg.H + 10} мм, це ${dot(Math.ceil(w * (cfg.H + 10) * sets / 1e5) / 10)} м². Гірлянд ${sets}, батарейок АА ${sets * 2}, пилок ${sets * 5}.`, prepare: ['Надрукуйте картку: шаблон на останній сторінці. На один нічник потрібні чотири копії або копірка.', 'Робота велика: добре йде в парах, по дві стінки на кожного.', 'Часу мало? Прорізними зробіть лише дві стінки, а дві бічні лишіть суцільними.', 'Беріть гірлянду-«росу» на тонкому дроті з коробкою на 2 АА: вона не гріється й має вимикач.', 'Скажіть учням прямо: жодних свічок усередині.'] }; },
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'nichnyk', tech: ['lobzyk', 'elektryka'], title: 'Нічник', grade: '7–9 клас', material: 'фанера, світлодіоди, три малюнки',
  theory: { mark: 'rozmichannia', drill: 'sverdlinnia', windows: 'lobzyk', clean: 'shlifuvannia', box: 'skleiuvannia', light: 'elektryka' },
  about: 'Ажурний ліхтар, у якому світиться сам малюнок. Випилювання всередині контуру, склеювання короба й безпечне світло на батарейках.',
  defaults: { design: '', A: 110, H: 160, P: 4 },
  summary: ({ design, A, H, P }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'малюнок учні вибирають самі'}, ${A} × ${A} × ${H} мм, фанера ${P} мм`,
  sizesNote: 'Малюнок розтягнеться разом зі стінкою.', sizes: [['A', 'Ширина'], ['H', 'Висота'], ['P', 'Товщина фанери']], choices: [],
  looks: [['parts', 'Деталі'], ['box', 'Складання'], ['ready', 'Готовий']], intro: ['parts', 'box', 'ready'],
  cover: (cfg) => { const g = cfg.A * 1.45, s = together([[ready[0].scene('ready', cfg), 0, 0], [ready[1].scene('ready', cfg), g, -g * .5]]); s.alt = 'Два нічники світяться: зоряне небо й ліс'; return s; },
  validate: ({ A, H, P }) => (!(A >= 100 && A <= 160) ? 'Ширина має бути від 100 до 160 мм: на вужчій містки між віконцями ламаються.' : !(H >= 140 && H <= 230) ? 'Висота має бути від 140 до 230 мм.' : !(P >= 3 && P <= 5) ? 'Фанера має бути від 3 до 5 мм.' : ''),
  criteria: [
    ['Випилювання', 'лінії рівні, містки цілі', 'є дрібні відхилення', 'містки зламано'],
    ['Короб', 'кути прямі, без щілин', 'є тонка щілина', 'короб перекошений'],
    ['Світло', 'рівне, дроту не видно', 'видно яскраві точки', 'не світить'],
    ['Оздоблення', 'гладенько, калька натягнута', 'є сліди клею', 'є скалки, калька відстає'],
  ],
});
