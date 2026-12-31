// Виріб «Перископ»: картонна труба з двома дзеркалами під кутом 45°.
//
// Осі: світло заходить угорі зліва (x = 0), виходить унизу справа (x = A). Дзеркала вставляють у прорізи бокових стінок.
//   A — сторона труби, H — висота

import { createScene } from '../iso.js';
import { bar, BONE, finish, GLUE, hold, KNIFE, loop, steelRule } from './dribnytsi.js';
import { across, along, box, line, name, plan } from './plan.js';
import { dot, rect } from './shapes.js';
import { ruler, sheet, trace } from './shablon.js';

const T = 1.6, FLAP = 15, RIM = 7, SLOT = 3, OUT = 4;       // картон, клапан, рамка віконця, ширина прорізу, виступ дзеркала
const sizes = ({ A, H }) => ({ win: A - 2 * RIM, slot: Math.round((A - 6) * Math.SQRT2), wide: A + 2 * OUT, sheet: [4 * A + FLAP, H] });
/** Проріз під дзеркало: смужка під кутом 45°, z — низ його квадрата. */
const slot = (A, z) => { const e = 3, d = SLOT / 2 * Math.SQRT1_2; return [[e + d, z + e - d], [A - e + d, z + A - e - d], [A - e - d, z + A - e + d], [e - d, z + e + d]]; };

function scene(name, cfg) {
  const { A, H } = cfg, m = sizes(cfg), s = createScene();
  const slots = [slot(A, 0), slot(A, H - A)], sides = slots.map((r) => r.map(([u, v]) => [A - u, v])), up = H - A + RIM;
  const dark = (path) => ({ path, fill: '#1b1410' });
  /** Труба: дві стінки з прорізами, між ними права з віконцем угорі. */
  const tube = ({ mirrors = true, bands = [] } = {}) => {
    s.add('body', [0, 0, 0], [A, A, H], 2, { mat: 'kraft', decals: [{ face: 0, a: [0, RIM, RIM], b: [0, A - RIM, RIM + m.win], fill: '#2a1c12', stroke: '#1b1410' }, ...bands.flatMap(([v0, v1, fill]) => [0, 1].map((face) => ({ face, a: [0, 0, H * v0], b: [A, A, H * v1], fill, stroke: '#1b1410' })))] });
    s.slab('slots', bar(1, 1, A / 2, 0), A, A + .1, 1, { mat: 'kraft', over: sides.map((r) => dark(r.map(([u, v]) => [u, A + .1, v]))) });
    if (mirrors) sides.forEach((r, i) => s.slab(`mirror${i}`, r, A + .1, A + OUT, 1, { mat: 'steel' }));
  };
  /** Розріз: ближню стінку знято. */
  const open = () => {
    s.slab('far', rect(A, H), 0, T, 1, { mat: 'kraft' }); s.add('left', [-T, 0, 0], [0, A, H - A + RIM], 2, { mat: 'kraft' }); s.add('low', [A, 0, A - RIM], [A + T, A, H], 2, { mat: 'kraft', fade: .3 });
    sides.forEach((r, i) => s.slab(`mirror${i}`, r, T, A, 1, { mat: 'steel', face: 'sky' }));
  };
  /** Розгортка на столі: чотири стінки поруч і клапан. */
  const net = ({ cut = true } = {}) => {
    const ink = (path) => ({ path: loop(path).map((p) => [...p, T]), stroke: '#22304a', width: 1 }), y = (v) => H - v;
    const holes = [[1, up], [3, RIM]].map(([n, v]) => bar(m.win, m.win, n * A + A / 2, v).map(([a, b]) => [a, y(b)])), cuts = [0, 2].flatMap((n) => slots.map((r) => r.map(([u, v]) => [n ? n * A + A - u : u, y(v)])));
    s.slab('net', [[0, 0], [4 * A, 0], [4 * A + FLAP, 10], [4 * A + FLAP, H - 10], [4 * A, H], [0, H]], 0, T, 2, { mat: 'kraft', over: [...[1, 2, 3, 4].map((n) => ({ path: [[n * A, 0, T], [n * A, H, T]], stroke: '#22304a', width: 1, dash: [6, 4] })), ...[...holes, ...cuts].map((r) => (cut ? { path: r.map((p) => [...p, T]), fill: 'var(--field)' } : ink(r)))] });
  };
  const ray = () => { const y = A / 2, z = H - A / 2, path = [[-A * 1.6, y, z], [A / 2, y, z], [A / 2, y, A / 2], [A * 2.4, y, A / 2]]; path.slice(1).forEach((p, i) => s.arrows.push({ path: [path[i], p], width: 3.4 })); };
  const draw = {
    parts() { net(); [0, 1].forEach((i) => s.slab(`glass${i}`, rect(m.slot, m.wide).map(([u, v]) => [4 * A + 50 + u, v + i * (m.wide + 24)]), 0, 2, 2, { mat: 'steel', face: 'sky' })); s.label([4 * A + 50 + m.slot, m.wide, 2], [1, 2.6], 'дзеркала'); s.pad = [1.4, 2, 2.4, 1.4]; s.alt = 'Розгортка труби з віконцями й косими прорізами, поруч два дзеркала'; },
    ready() { tube(); s.arrows.push({ path: [[-A * 1.7, A / 2, H - A / 2], [-A * .5, A / 2, H - A / 2]], width: 3.4 }, { path: [[A * 1.05, A / 2, A / 2], [A * 2.3, A / 2, A / 2]], width: 3.4 }); s.label([-A * 1.7, A / 2, H - A / 2], [-1, 2.6], 'звідси йде|світло'); s.label([A * 2.3, A / 2, A / 2], [1, -2.6], 'сюди|дивишся'); s.pad = [2, 6, 1.4, 7]; s.alt = 'Готовий перископ: унизу віконце для ока, збоку видно краї двох дзеркал, світло заходить угорі ззаду'; },
    mark() { net({ cut: false }); steelRule(s, [A - 18, 6, T + .1], H - 12, 1); s.label([A * 1.5, H - up - m.win / 2, T], [1, -5], 'верхнє|віконце'); s.label([A * 3.5, H - RIM, T], [1, 3], 'нижнє|віконце'); s.pad = [2.4, 2, 2.6, 1.4]; s.alt = 'На картоні накреслено чотири стінки, два віконця й чотири косі прорізи'; },
    cut() { net(); const p = [A * 2 + A - 3, H - A + 3, T]; hold(s, p, [.5, .3, .9], KNIFE); s.label([A * .5, H - A / 2, T], [-3, 2.4], 'проріз|під 45°'); s.pad = [1.6, 1.6, 2.4, 2.6]; s.alt = 'Ножем за лінійкою вирізають віконця й косі прорізи'; },
    fold() {
      s.add('base', [0, 0, 0], [A, H, T], 1, { mat: 'kraft' }); s.add('wall1', [-T, 0, 0], [0, H, A], 1, { mat: 'kraft' }); s.add('wall2', [A, 0, 0], [A + T, H, A], 1, { mat: 'kraft' }); s.add('lay', [A, 0, A], [2 * A + T, H, A + T], 1, { mat: 'kraft' }); s.add('flap', [2 * A + T, 10, A], [2 * A + T + FLAP, H - 10, A + T], 1, { mat: 'white' });
      hold(s, [2 * A + T + 8, H * .6, A + T], [.6, .1, .9], GLUE); s.label([2 * A + T + 8, H - 14, A + T], [1.6, 2.4], 'клапан'); s.pad = [1.4, 2.4, 2, 1.4]; s.alt = 'Стінки згинають по лініях, клапан мажуть клеєм';
    },
    mirror() { tube({ mirrors: false }); s.slab('mirror0', sides[0], A + .1, A + OUT, 1, { mat: 'steel' }); s.slab('mirror1', sides[1], A + 46, A + 46 + m.wide, 1, { mat: 'steel', face: 'sky', fly: true }); s.arrows.push({ path: [[-A * .3, A + 50, H - A * .1], [-A * .3, A + 12, H - A * .1]] }); s.pad = [1.6, 2, 1.4, 1.4]; s.alt = 'Дзеркало засувають у косий проріз збоку, воно проходить крізь трубу наскрізь'; },
    ray() { open(); ray(); s.label([-A * 1.6, A / 2, H - A / 2], [0, -2], 'світло'); s.label([A * 2.4, A / 2, A / 2], [.6, -2], 'до ока'); s.pad = [2.4, 5, 1.4, 4]; s.alt = 'Перископ у розрізі: промінь відбивається від верхнього дзеркала вниз, а від нижнього до ока'; },
    decor() { tube({ bands: [[.3, .36, '#fcc842'], [.38, .5, '#de4238'], [.52, .58, '#fcc842']] }); s.alt = 'Трубу прикрашено кольоровими смугами'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (cfg) => {
  const { A, H } = cfg, m = sizes(cfg);
  return [
    { id: 'mark', stage: 'Розгортка', title: 'Накресли розгортку', text: [`На картоні ${m.sheet[0]} × ${H} мм накресли чотири стінки по ${A} мм і клапан ${FLAP} мм.`, `У другій стінці вгорі, а в четвертій унизу познач віконця ${m.win} × ${m.win} мм, до країв по ${RIM} мм.`, 'У першій і третій стінках познач по два косі прорізи під 45°. Їх зручно обвести за шаблоном. На третій стінці шаблон переверни.'], checks: ['Віконця в різних стінках і на різній висоті', 'Прорізи на сусідніх стінках дивляться назустріч'], teacher: { text: 'Розгортку перевірено' } },
    { id: 'cut', stage: 'Розгортка', title: 'Виріж', text: ['Поклади картон на килимок. Виріж контур, віконця й прорізи ножем за металевою лінійкою, веди двічі-тричі без натиску.', 'Лінії згину не прорізай, лише продави кісточкою або порожньою ручкою.'], warn: 'Пальці на лінійці тримай далеко від краю, ніж веди повз руку. Лезо сховай, щойно закінчив різати.', checks: ['Дзеркало заходить у проріз туго', 'Лінії згину продавлено'] },
    { id: 'fold', stage: 'Складання', title: 'Зігни й склей трубу', text: ['Зсередини пофарбуй стінки в чорне: темна труба не дає зайвих відблисків. Дай висохнути.', 'Зігни стінки, намасти клапан і приклей його зсередини до першої стінки. Притримай прищіпками 5 хвилин.'], checks: ['Труба квадратна, не перекошена', 'Клапан тримається по всій довжині'] },
    { id: 'mirror', stage: 'Складання', title: 'Встав дзеркала', text: [`Дзеркала ${m.slot} × ${m.wide} мм засунь у прорізи наскрізь, щоб із кожного боку визирало по ${OUT} мм.`, 'Верхнє дзеркало дивиться у верхнє віконце й униз, нижнє вгору й у нижнє віконце. Обидва стоять паралельно.'], warn: 'Краї дзеркала заклей скотчем. Скляне дзеркало сам не ріж.', checks: ['Дзеркала паралельні', 'Блискучі боки дивляться одне на одне'] },
    { id: 'ray', stage: 'Перевірка', title: 'Простеж за променем', text: ['Подивись у нижнє віконце. Світло заходить угорі, відбивається вниз, а потім до ока.', 'Бачиш стінку замість кімнати? Одне дзеркало стоїть під іншим кутом: трохи поверни його й закріпи краплею клею.'], checks: ['Видно те, що за перешкодою', 'Зображення не перевернуте'] },
    { id: 'decor', stage: 'Оздоблення', title: 'Прикрась', text: ['Обклей трубу кольоровим папером або розмалюй. Віконця й прорізи лиши відкритими.'], checks: ['Папір не відстає', 'Віконця чисті'] },
    finish('Оздоблення', 'Сядь під парту й подивись, що на ній лежить.'),
  ];
};

function drawing(cfg, width) {
  const { A, H } = cfg, m = sizes(cfg), left = 40, k = Math.min((width - left - 12) / m.sheet[0], 380 / H), top = 26, x = (u) => left + u * k, y = (v) => top + (H - v) * k;
  const cuts = [0, 2].flatMap((n) => [0, H - A].map((z) => { const [a, b] = [[3, 3 + z], [A - 3, A - 3 + z]], u = (v) => (n ? 3 * A - v : v); return line(x(u(a[0])), y(a[1]), x(u(b[0])), y(b[1]), 'cut'); })).join('');
  const windows = [[1, H - A + RIM], [3, RIM]].map(([n, v]) => box(x(n * A + RIM), y(v + m.win), m.win * k, m.win * k)).join('');
  return plan(width, y(0) + 60, `Розгортка перископа ${m.sheet[0]} на ${H} мм`, name(left, 14, 'Розгортка, червоні лінії — прорізи') + box(x(0), y(H), 4 * A * k, H * k) + box(x(4 * A), y(H), FLAP * k, H * k) + [1, 2, 3].map((n) => line(x(n * A), y(0), x(n * A), y(H), 'hidden')).join('') + cuts + windows
    + along(y(H), y(0), left - 14, left - 3, H) + across(x(0), x(A), y(0) + 24, y(0) + 3, A) + across(x(A + RIM), x(2 * A - RIM), y(0) + 24, y(H - A + RIM) + 3, m.win) + across(x(0), x(4 * A), y(0) + 48, y(0) + 3, 4 * A));
}

function pattern(cfg) {
  const { A } = cfg, m = sizes(cfg), text = (x, y, t) => `<text x="${x}" y="${y}" font-size="4.6" text-anchor="middle">${t}</text>`;
  return [sheet(A + 2, A + 2, trace(rect(A, A).map(([u, v]) => [u + 1, v + 1])) + trace(slot(A, 0).map(([u, v]) => [u + 1, A - v + 1]), { width: .35 }) + text(A * .3, A * .3, 'проріз')),
    sheet(A + 2, A + 2, trace(rect(A, A).map(([u, v]) => [u + 1, v + 1])) + trace(rect(m.win, m.win).map(([u, v]) => [u + 1 + RIM, v + 1 + RIM]), { width: .35 }) + text(A / 2 + 1, A / 2 + 2, 'віконце')),
    sheet(m.slot + 2, m.wide + 2, trace(rect(m.slot, m.wide).map(([u, v]) => [u + 1, v + 1])) + text(m.slot / 2, m.wide / 2, 'дзеркало, 2 шт.')), ruler()];
}

export default {
  id: 'peryskop', tech: ['papir'], title: 'Перископ', grade: '5–7 клас', material: 'картон, два дзеркала',
  theory: { mark: 'rozmichannia', cut: 'papir', fold: 'papir' },
  about: 'Труба, крізь яку видно поверх паркана або з-за рогу. Два дзеркала під кутом 45° двічі повертають світло, і картинка лишається неперевернутою.',
  defaults: { A: 60, H: 280 }, summary: ({ A, H }) => `труба ${A} × ${A} мм, висота ${H} мм`,
  sizesNote: 'Прорізи й дзеркала рахуються від сторони труби.', sizes: [['A', 'Сторона труби'], ['H', 'Висота']], choices: [],
  looks: [['parts', 'Розгортка'], ['ray', 'Як працює'], ['ready', 'Готовий']], intro: ['parts', 'ray', 'ready'], cover: 'ready',
  scene, steps, drawing, pattern,
  parts: (cfg) => { const m = sizes(cfg); return [{ name: 'Розгортка труби, картон', count: 1, size: `${m.sheet[0]} × ${m.sheet[1]}` }, { name: 'Дзеркало', count: 2, size: `${m.slot} × ${m.wide}` }]; },
  kit: (cfg) => { const m = sizes(cfg); return [['Інструменти', ['олівець, металева лінійка, косинець', 'канцелярський ніж, килимок для різання', 'кісточка або порожня ручка для згинів', 'пензель, прищіпки']], ['Матеріали', ['надрукований шаблон', `картон до 1,5 мм, ${m.sheet[0]} × ${m.sheet[1]} мм`, `дзеркальний пластик 1–2 мм: 2 шматки ${m.slot} × ${m.wide} мм`, 'клей ПВА, скотч', 'чорна гуаш, кольоровий папір']]]; },
  validate: ({ A, H }) => (!(A >= 45 && A <= 80) ? 'Сторона труби має бути від 45 до 80 мм.' : !(H >= 3 * A && H <= 500) ? `Висота має бути від ${3 * A} до 500 мм.` : ''),
  advice(cfg, students, spare) {
    const sets = students + spare, m = sizes(cfg);
    return { summary: `Картону треба ${dot(Math.ceil(m.sheet[0] * m.sheet[1] * sets / 1e5) / 10)} м², дзеркал ${m.slot} × ${m.wide} мм ${2 * sets} шт.`,
      prepare: ['Беріть дзеркальний акрил або полістирол: він не б’ється й ріжеться ножем для пластику. Наріжте його самі.', 'Дешева заміна — картон, обклеєний дзеркальною плівкою без складок, але зображення буде мутніше.', 'Картон із коробок ріжте так, щоб хвиля йшла вздовж труби: згини будуть рівніші.', 'Тема разом із фізикою: кут падіння дорівнює куту відбивання.'] };
  },
  criteria: [
    ['Розгортка', 'розміри точні, кути прямі', 'похибка до 2 мм', 'стінки не сходяться'],
    ['Прорізи', 'дзеркала стоять туго під 45°', 'трохи хитаються', 'дзеркала випадають'],
    ['Зображення', 'видно чітко й повністю', 'видно частину', 'нічого не видно'],
    ['Оздоблення', 'охайне, без слідів клею', 'є плями', 'не закінчено'],
  ],
};
