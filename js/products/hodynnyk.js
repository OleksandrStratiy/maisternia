// Виріб «Настінний годинник»: циферблат із фанери за шаблоном і готовий кварцовий механізм.
//
// Обрис і лінії записано для кола радіусом 100 із нулем у центрі. sized() доводить їх до діаметра D.
//   D — найбільша сторона циферблата, P — товщина фанери

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { brush } from '../draw.js';
import { finish } from './dribnytsi.js';
import { arc, curve, disc, put } from './shapes.js';
import { DRILL, metres } from './servetnytsia/shared.js';
import { DONE, FRET, HOT, board, cleanStep, gridPlan, kite, markStep, piece, ruler, sized, spin, template, upright, lying } from './shablon.js';

const BORE = 4, BOX = 56;        // радіус отвору під вісь, сторона механізму
const hours = Array.from({ length: 12 }, (_, i) => i * 30);
const wave = (r, a, n, shift = 0) => Array.from({ length: 144 }, (_, i) => { const t = i / 144 * 2 * Math.PI, q = r * (1 + a * Math.cos(n * t + shift)); return [q * Math.sin(t), q * Math.cos(t)]; });
const closed = (points) => [...points, points[0]];
const tick = (deg, r0, r1, half) => closed(spin([[-half, r0], [half, r0], [half, r1], [-half, r1]], -deg));

const designs = [
  { id: 'sontse', title: 'Сонце', facts: 'Дванадцять променів — дванадцять годин', about: 'Кожен промінь показує годину, тому цифри не потрібні. Обрис хвилястий, пилка йде плавно.',
    art: { outline: wave(92, .087, 12), hole: [0, 0], lines: [closed(disc(0, 0, 66, 48)), ...hours.map((d) => closed(spin(curve([[0, 72], [5, 80], [0, 90], [-5, 80], [0, 72]], 3), -d))), ...hours.map((d) => spin([[0, 57], [0, d % 90 ? 62 : 50]], -d))] } },
  { id: 'mandala', title: 'Мандала', facts: 'Дванадцять віконець, найскладніша', about: 'Коло з дванадцятьма прорізними пелюстками. Крізь них видно стіну, тож годинник змінюється разом із її кольором.',
    art: { outline: disc(0, 0, 100, 96), hole: [0, 0], cuts: hours.map((d) => spin(kite(52, 88, 74, 9.5), -d)), lines: [closed(disc(0, 0, 44, 40)), ...hours.map((d) => spin(kite(24, 40, 33, 4), -d)).map(closed), ...hours.map((d) => closed(spin(disc(0, 80, 3, 10), -d - 15)))] } },
  { id: 'kit', title: 'Кіт', facts: 'Вушка вгорі, вуса замість «дев’ятої» й «третьої»', about: 'Котяча голова, у якої стрілки ростуть із носа. Для дитячої кімнати або класу.',
    art: { outline: [...arc(0, -8, 88, 42, -222, 60), [-64, 100], ...curve([[-26, 76], [0, 80], [26, 76]], 4), [64, 100]], hole: [0, -8],
      lines: [...[-1, 1].flatMap((w) => [closed(disc(w * 30, 22, 10, 20)), closed(disc(w * 30, 20, 4, 10)), closed([[w * 59, 88], [w * 58, 67], [w * 40, 77]]), [[w * 22, -12], [w * 50, -8]], [[w * 22, -20], [w * 50, -24]]]), ...hours.map((d) => tick(d, 66, d % 90 ? 74 : 80, d % 90 ? 1 : 2.4).map(([u, v]) => [u, v - 8]))] } },
];
/** Стрілка від осі: години r, хвилини довша. */
const hand = (long, wide) => [[-wide, -10], [wide, -10], [wide * .9, long * .7], [0, long], [-wide * .9, long * .7]];

function scene(design, name, cfg) {
  const { D, P } = cfg, art = sized(design.art, D), s = createScene(), steps = board(s, art, P, BORE), up = upright(0, 0), [hx, hz] = up(art.hole), k = D / 200;
  const hands = (y, set = true) => { [[46 * k, 3.4, -55], [66 * k, 2.4, 60]].forEach(([long, wide, deg], i) => s.slab(`hand${i}`, put(hand(long, wide), [hx, hz], set ? -deg : 0), y + i * 2, y + i * 2 + 1.2, 1, { mat: 'coal' })); s.slab('nut', disc(hx, hz, 4.5, 16), y + 4, y + 7, 1, { mat: 'steel' }); };
  const face = (y, extra = {}) => piece(s, 'piece', art, up, y, P, { axis: 1, look: DONE, bore: BORE, burnt: 99, extra });
  const motor = (y, extra = {}) => { s.add('motor', [hx - BOX / 2, y, hz - BOX / 2], [hx + BOX / 2, y + 16, hz + BOX / 2], 0, { mat: 'coal', ...extra }); };
  const draw = {
    ...steps,
    parts() { face(0); motor(-70, { fly: true }); s.slab('shaft', disc(hx, hz, 3.6, 16), -54, -40, 1, { mat: 'yellow' }); hands(46, false); s.dims.push({ from: [0, P, 0], to: [art.w, P, 0], out: [0, 1, 0], text: art.w }); s.label([hx - BOX / 2, -54, hz + BOX / 2], [-1, -3.6], 'механізм'); s.pad = [2.8, 1.4, 3, 1.4]; s.alt = 'Циферблат, за ним механізм, попереду стрілки'; },
    ready() { motor(-16); face(0); hands(P + 1); s.alt = `Готовий годинник «${design.title}» показує за десять хвилин одинадцяту`; },
    varnish() { const at = lying(0, art.h), p = [...at([art.w * .7, art.h * .35]), P]; piece(s, 'piece', art, at, 0, P, { look: DONE, bore: BORE, burnt: 99 }); s.add('brush', p, [p[0] + 90, p[1] + 8, P + 100], 0, { framed: true, draw: brush(p, [.8, -.1, .8], '#f7e2b0') }); s.pad = [1.4, 2, 1.4, 1.4]; s.alt = 'Циферблат покривають лаком'; },
    motor() { motor(-64, { fly: true }); s.slab('shaft', disc(hx, hz, 3.6, 16), -48, -34, 1, { mat: 'yellow' }); face(0); s.slab('nut', disc(hx, hz, 8, 6), P + 40, P + 44, 1, { mat: 'yellow', fly: true }); s.arrows.push({ path: [[hx, P + 36, hz], [hx, P + 8, hz]] }); s.label([hx + 6, P + 44, hz], [3, 1.6], 'гайка'); s.label([hx - BOX / 2, -48, hz + BOX / 2], [-1, -4], 'механізм|ззаду'); s.pad = [3, 2.4, 1.4, 1.4]; s.alt = 'Вісь механізму проходить крізь отвір, спереду її закріплюють гайкою'; },
    hands() { motor(-16); face(0); hands(P + 30, false); s.arrows.push({ path: [[hx + 26, P + 34, hz], [hx + 26, P + 8, hz]] }); s.label([hx, P + 34, hz + 62 * k], [2.6, -2], 'усі стрілки|на 12'); s.pad = [2, 3, 1.4, 1.4]; s.alt = 'Стрілки одягають на вісь, обидві дивляться на дванадцяту'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (design) => (cfg) => {
  const windows = Boolean(design.art.cuts);
  return [
    { ...markStep(cfg.P), teacher: { text: 'Розмітку перевірено' } },
    { id: 'drill', stage: 'Деталь', title: 'Просвердли отвір під вісь', text: [`Підклади обрізок, притисни струбциною. У центрі просвердли спершу 3 мм, потім ${2 * BORE} мм: так свердло не піде вбік.`, windows ? 'У кожному віконці зроби отвір 3 мм під пилку.' : 'Виміряй вісь свого механізму: отвір має бути на пів міліметра ширший.'], warn: DRILL, teacher: { text: 'Деталь затиснуто, свердло закріплено', first: true }, checks: ['Отвір точно в центрі', 'Вісь механізму проходить вільно'] },
    ...(windows ? [{ id: 'windows', stage: 'Деталь', title: 'Випиляй пелюстки', text: ['Відпусти верхній кінець пилки, просунь її крізь отвір і натягни. Пиляй від широкого місця до гострого кута, потім з другого боку.', 'Випилюй пелюстки через одну: так деталь довше лишається міцною.'], warn: FRET, checks: ['Усі пелюстки однакові', 'Містки цілі'] }] : []),
    { id: 'outer', stage: 'Деталь', title: 'Випиляй контур', text: ['Веди пилку поруч із лінією, вона має лишитися на деталі. Повертай фанеру, а не лобзик.', 'Пропил починай там, де обрис найпряміший.'], warn: FRET, checks: ['Лінію видно по всьому обрису', 'Скалок зі споду немає'] },
    cleanStep(windows),
    { id: 'burn', stage: 'Оздоблення', title: 'Випали позначки годин', text: ['Переведи копіркою лінії шаблона. Спершу познач 12, 3, 6 і 9, потім решту: так помилку видно одразу.', 'Веди перо рівно й не зупиняйся. Замість випалювання можна намалювати акрилом.'], warn: HOT, checks: ['Дванадцять позначок на однаковій відстані', 'Дванадцята точно вгорі'] },
    { id: 'varnish', stage: 'Оздоблення', title: 'Покрий лаком', text: ['Змети пил. Нанеси тонкий шар акрилового лаку, дай висохнути, зачисть зерном 240 і покрий удруге. Отвір під вісь лаком не залий.'], warn: 'Відчини вікно. Пензель одразу вимий водою.', checks: ['Патьоків немає', 'Отвір чистий'], pause: 'Механізм став, коли лак висохне.' },
    { id: 'motor', stage: 'Складання', title: 'Постав механізм', text: ['Просунь вісь ззаду, петелькою для цвяха вгору, до дванадцятої. Спереду надягни шайбу й закрути гайку пальцями, а наприкінці чверть оберту ключем.'], checks: ['Механізм не прокручується', 'Петелька точно під дванадцятою'] },
    { id: 'hands', stage: 'Складання', title: 'Одягни стрілки', text: ['Обережно насади годинникову стрілку, потім хвилинну, обидві точно на 12, секундну останньою. Тисни біля осі, а не на кінчик.', 'Прокрути коліщатко ззаду на повне коло: стрілки не мають чіплятися одна за одну. Встав батарейку й постав час.'], checks: ['О дванадцятій стрілки збігаються', 'Стрілки не чіпляються'] },
    finish('Складання', 'Повісь годинник і звір час через добу.'),
  ];
};
const blank = (d, { D }) => { const { w, h } = sized(d.art, D); return [w, h].map((v) => Math.ceil((v + 18) / 5) * 5); };

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps: steps(d), scene: (name, cfg) => scene(d, name, cfg),
  parts: ({ D, P }) => { const { w, h } = sized(d.art, D); return [{ name: 'Циферблат за шаблоном', count: 1, size: `${w} × ${h} × ${P}` }]; },
  kit: (cfg) => [['Інструменти', ['олівець, лінійка, копірка, скотч', 'лобзик, випилювальний столик', `дриль, свердла 3 і ${2 * BORE} мм, струбцина`, 'надфілі', 'випалювач, пензель', 'захисні окуляри']], ['Матеріали', ['надрукований шаблон', `фанера ${cfg.P} мм: ${blank(d, cfg).join(' × ')}`, `кварцовий механізм зі стрілками, різьба осі довша за ${cfg.P + 4} мм`, 'батарейка АА', 'акриловий лак на водній основі', 'пилки для лобзика, 3–4 штуки', 'шліфувальний папір: зерно 120, 180, 240']]],
  drawing: (cfg, width) => gridPlan(sized(d.art, cfg.D), width, d.title, BORE), pattern: (cfg) => [template(sized(d.art, cfg.D), BORE), ruler()],
  advice: (cfg, sets) => { const [w, h] = blank(d, cfg); return { summary: `Смуги фанери ${cfg.P} мм завширшки ${h} мм піде ${metres(w * sets)} м. Механізмів і батарейок АА по ${sets}, пилок ${sets * 4}.`, prepare: ['Надрукуйте картку: шаблон на останній сторінці. Масштаб друку 100 %.', `Купуючи механізми, дивіться на довжину різьби: вона має бути на 3–5 мм більша за фанеру ${cfg.P} мм. Стрілки беріть до ${Math.round(cfg.D * .33)} мм.`, 'Плавний механізм («sweep») не цокає, його краще брати для класу чи спальні.', 'Перевірте кожен механізм батарейкою ще до уроку.', 'Лак сохне довше, ніж триває урок, тому механізм ставте на наступному.'] }; },
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'hodynnyk', tech: ['lobzyk', 'vypaliuvannia'], title: 'Настінний годинник', grade: '7–9 клас', material: 'фанера, механізм, три дизайни',
  theory: { drill: 'sverdlinnia', windows: 'lobzyk', outer: 'lobzyk', clean: 'shlifuvannia', burn: 'ozdoblennia', varnish: 'ozdoblennia' },
  about: 'Річ, якою користуються щодня. Циферблат випилюєш за шаблоном, а механізм купують готовий і ставлять за п’ять хвилин.',
  defaults: { design: '', D: 180, P: 6 },
  summary: ({ design, D, P }) => `${design ? `усі роблять «${ready.find((d) => d.id === design)?.title}»` : 'дизайн учні вибирають самі'}, ${D} мм, фанера ${P} мм`,
  sizesNote: 'До 180 мм шаблон вміщується на один аркуш А4.', sizes: [['D', 'Діаметр'], ['P', 'Товщина фанери']], choices: [],
  looks: [['parts', 'Будова'], ['ready', 'Готовий']], intro: ['parts', 'ready'],
  cover: (cfg) => { const g = cfg.D * 1.12, s = together([[ready[0].scene('ready', cfg), 0, 0], [ready[2].scene('ready', cfg), g, -g * .5]]); s.alt = 'Два годинники: сонце й кіт'; return s; },
  validate: ({ D, P }) => (!(D >= 140 && D <= 180) ? 'Діаметр має бути від 140 до 180 мм: більший шаблон не вміститься на аркуш А4.' : !(P >= 3 && P <= 8) ? 'Фанера має бути від 3 до 8 мм: для товстішої вісь механізму закоротка.' : ''),
  criteria: [
    ['Випилювання', 'край збігається з лінією', 'пилка трохи з’їхала', 'обрис кривий або щось зламано'],
    ['Циферблат', 'позначки рівні, на своїх місцях', 'одна трохи збоку', 'годину важко прочитати'],
    ['Покриття', 'гладеньке, без патьоків', 'є патьок', 'частину не покрито'],
    ['Механізм', 'іде точно, висить рівно', 'висить трохи косо', 'стрілки чіпляються або не йде'],
  ],
});
