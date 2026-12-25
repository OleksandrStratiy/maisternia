// Дизайн «Яблуко»: дві фанерні стінки за шаблоном, шурупи знизу, зверху справжня гілка з листком.
//
// Товсту фанеру лобзиком пиляти довго, тому кути знімають ножівкою, лобзиком ідуть лише заглибини,
// а до лінії обрис доводять рашпілем, склавши обидві стінки разом.

import { createScene } from '../../iso.js';
import { cord, fretsaw, stick, BARK } from '../../draw.js';
import { handsaw, benchClamp, drillBit, vise } from '../tools.js';
import { box, line, circle, contour, across, along, name, note, plan } from '../plan.js';
import { five, rad, dot, nearest, rect, put, curve } from '../shapes.js';
import { KERF, OILED, pencil, metres, trial, napkins, write, standing, SAW, DRILL, DRY, oilStep, finalStep, RAGS } from './shared.js';

const DEEP = 15, CELL = 20;      // глибина отвору під гілку, клітинка сітки на кресленні
const THIN = 4;                  // фанера на листок
const PLY = { mat: 'ply', layers: 7 }, DONE = { ...OILED, layers: 7 };

/** Обрис яблука в частках половини ширини й висоти: заглибина зверху, бік до ніжки, виїмка знизу. */
const DIP = .83, SIDE = [[.2, .885], [.44, .985], [.63, 1], [.83, .94], [.96, .79], [1, .62], [.95, .44], [.84, .28], [.7, .13], [.56, 0]], ARCH = [[.24, 0], [.15, .055], [0, .08]];
const mirror = (points) => points.map(([u, v]) => [-u, v]).reverse();

/** Прямі зрізи ножівкою повз обрис: чотири кути. */
const CUTS = [[[1.05, .37], [.57, -.04]], [[-1.05, .37], [-.57, -.04]], [[.7, 1.04], [1.05, .76]], [[-.7, 1.04], [-1.05, .76]]];

/** n — скільки відрізків між точками: на кресленні більше, ніж на малюнку. [0, 0] — середина низу. */
const apple = ({ w, h }, n = 3) => [...curve([...mirror(SIDE), [0, DIP], ...SIDE], n), ...curve([...ARCH, ...mirror(ARCH.slice(0, 2))], n)].map(([u, v]) => [u * w / 2, v * h]);
/** Листок: [0, 0] — де він тримається гілки, далі вздовж u. */
const LEAF = [[0, 0], [.16, .25], [.42, .5], [.68, .42], [1, 0]];
const leaf = ([long, wide], n = 3) => [...curve(LEAF, n), ...curve(LEAF.map(([u, v]) => [u, -v]).reverse(), n).slice(1, -1)].map(([u, v]) => [u * long, v * wide]);

/** Усе, що рахується з розмірів. */
function marks({ N, G, P }) {
  const w = five(N * 1.25), h = five(N * .75), L = five(w * .58), D = five(G + 11 + 2 * P), my = 3, x = Math.round(L / 2 - w * .2), y = my + P / 2;
  return {
    L, D, t: P, w, h, shape: apple({ w, h }),        // основа, товщина, стінка
    my, gap: D - 2 * (my + P), x, y, holes: [[x, y], [L - x, y], [x, D - y], [L - x, D - y]],
    hole: 3.5, thread: 3, screw: nearest([20, 25, 30, 35, 40, 45], P + 18),
    dip: Math.round(h * DIP), stem: Math.min(6, Math.round(P / 2)), leaf: [five(N * .5), five(N * .24)],
    plank: [2 * (w + 8) + L + 10, h + 10],           // смуга фанери: дві стінки й основа підряд
  };
}

// ---------------------------------------------------------------- малюнки ---

function scene(name, cfg) {
  const { N, G, P } = cfg, m = marks(cfg), { L, D, w, h, my, shape, gap, x, y } = m, mid = L / 2, k = h / 125;
  const s = createScene(), { lines, arrows, dims } = s, { wall, base, whole, below, join, oil } = standing(s, m);

  const lay = (id, points, z, look, extra) => s.slab(id, points, z, z + (look.thick || P), 2, { grain: 0, ...look, ...extra });
  const trace = (points, z, look = pencil) => lines.push({ path: points.map((p) => [...p, z]), ...look });
  const loop = (points) => [...points, points[0]], real = ([u, v]) => [u * w / 2, v * h];
  /** Гілочка завтовшки d уздовж path, на кінці свіжий зріз. */
  const sprout = (id, path, d, cut = false) => s.add(id, ...[Math.min, Math.max].map((pick) => [0, 1, 2].map((i) => pick(...path.map((p) => p[i])))), 0, { framed: true, draw: (tools) => {
    const [px, py] = tools.at(path.at(-1)), r = d * tools.k / 2;
    return cord(path, d, BARK)(tools) + (cut ? `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * .6).toFixed(1)}" fill="${tools.print ? '#fff' : '#e8c48c'}" stroke="${BARK.line}"/>` : '');
  } });

  /** Гілка над заглибиною передньої стінки й листок перед нею. z — низ стінки, up — на скільки гілку підняли. */
  function twig(z, up = 0) {
    const top = z + m.dip + up, row = D - my - P / 2, out = D - my + 1;
    if (up) sprout('peg', [[mid, row, top - DEEP], [mid, row, top + 4]], m.stem);
    sprout('stem', [[mid, row, top + 1], [mid - 2, row, top + 28 * k], [mid + 3, row, top + 58 * k], [mid + 1, row, top + 84 * k]], 9, true);
    sprout('shoot', [[mid, out, top + 30 * k], [mid + 16 * k, out + 2, top + 36 * k], [mid + 34 * k, out + 3, top + 24 * k], [mid + 40 * k, out + 3, top + 8 * k]], 4.6);
    s.slab('leaf', put(leaf(m.leaf), [mid + 39 * k, top + 12 * k], 294), out + .5, out + .5 + THIN, 1, { mat: 'slat', grain: rad(294) });
  }

  const draw = {
    parts() {
      write(lay('back', put(shape, [w / 2, 0]), 0, PLY), ['стінка']);
      write(lay('front', put(shape, [w / 2, h + 12]), 0, PLY), ['стінка']);
      write(lay('base', put(rect(L, D), [w + 16, 0]), 0, PLY), ['основа', `${L} × ${D}`], 24);
      write(lay('leaf', put(leaf(m.leaf), [w + 18, D + 46]), 0, { mat: 'slat', thick: THIN }), 'листок', 18, .7);
      const row = D + 96;
      sprout('stem', [[w + 20, row, 4.5], [w + 52, row + 3, 4.5], [w + 86, row - 2, 4.5], [w + 118, row, 4.5]], 9, true);
      sprout('shoot', [[w + 60, row + 4, 5], [w + 74, row + 18, 4], [w + 98, row + 28, 3]], 4.6);
      s.alt = 'Деталі на столі: дві фанерні стінки у формі яблука, основа, листок і гілка';
    },

    apart() {
      const low = m.screw + D * .7;
      below(0);
      whole(DONE, { z: low, up: 42 });
      twig(low + P + 42, 40);
      for (const px of [x, L - x]) arrows.push({ path: [[px, D - my, low + P + 38], [px, D - my, low + P + 6]] });
      s.label([L - x, D - y, m.screw * .6], [2, 1], `4 шурупи|${m.thread} × ${m.screw}`);
      s.pad = [1.2, 1.4, 1.4, 1.4];
      s.alt = 'Серветницю розібрано: чотири шурупи, основа, дві стінки-яблука, над передньою гілка з листком';
    },

    ready() {
      whole(DONE);
      napkins(s, [mid - N / 2, my + P + 1, P], N, Math.min(G, gap - 2));
      twig(P);
      s.pad = [1, 1.2, 1.2, 1.2];
      s.alt = 'Готова серветниця: дві стінки у формі яблука, між ними стос серветок, зверху справжня гілка з дерев’яним листком';
    },

    // -------------------------------------------------------------- деталі ---

    mark() {
      const [long, wide] = m.plank, at = [w / 2 + 6, w * 1.5 + 12].map((u) => put(shape, [u, 5])), strip = put(rect(L, D), [2 * w + 18, 5]);
      const sheet = lay('sheet', rect(long, wide), 0, PLY), note = (u, v, text, width) => sheet.notes.push({ face: 2, at: [u, v, P], lines: [text], size: 32, width });
      trace(loop(at[0]), P);
      trace(loop(strip), P);
      lay('paper', at[1], P, { mat: 'white', thick: .8 });
      note(w / 2 + 6, 5 + h * .45, 'стінка', w * .5);
      note(2 * w + 18 + L / 2, 5 + D / 2, 'основа', L * .7);
      const tip = [w * 1.5 + 12 + w * .315, 5 + h, P + 1];
      s.add('pencil', tip, [tip[0] + 40, tip[1] + 8, P + 70], 0, { framed: true, draw: stick(tip) });
      s.label([w * 1.5 + 12 - w * .27, 5 + h * .985, P + 1], [-1.6, 3], 'паперовий|шаблон');
      s.pad = [1.2, 1.2, 1.6, 1.2];
      s.alt = 'На смузі фанери вже обведено одне яблуко, поруч лежить паперовий шаблон, його обводять удруге, далі накреслено основу';
    },

    /** Заготовку повернуто так, щоб лінія зрізу йшла вздовж краю верстака. */
    corners() {
      const [[a, b], ...rest] = CUTS.map((cut) => cut.map(real)), turn = 90 - Math.atan2(a[1] - b[1], a[0] - b[0]) * 180 / Math.PI, edge = 216 * k;
      const [bx, by] = put([b], [0, 0], turn)[0], on = (points) => put(points, [edge - bx, 60 * k - by], turn), look = { ...PLY, grain: rad(turn) };
      const [left, right, top, low] = [-w / 2 - 5, w / 2 + 5, h + 5, -5];
      lay('front', on([[left, low], [b[0] - 1, low], [right, a[1] + 1], [right, top], [left, top]]), 0, look);
      lay('waste', on([[b[0] + 2, low], [right, low], [right, a[1] - 2]]), 0, look, { fly: true });
      trace(loop(on(shape)), P);
      for (const cut of rest) trace(on(cut), P, { kind: 'cut', width: 2.8 });
      benchClamp(s, { edge: edge - 9, long: 176 * k, mid: 44 * k, top: P, foot: 40 });
      handsaw(s, { x: edge, to: 130 * k, z: P * .3, top: P + 60 });
      arrows.push({ path: [[edge, -14, P + 76], [edge, 100 * k, P + 76]], both: true });
      s.label(on([rest[1][0]])[0].concat(P), [-3, 3.6], 'наступні|зрізи');
      s.ground = -28;
      s.pad = [1.8, 1.4, 1.6, 1.6];
      s.alt = 'Фанеру з обрисом яблука притиснуто до верстака, ножівкою прямо спилюють кут поза лінією, решту зрізів позначено червоним';
    },

    /** Верх яблука звисає зі столу, лобзик іде заглибиною. */
    fret() {
      const on = (points) => put(points.map(real), [0, 0], -90), dip = curve([[.44, .985], [.2, .885], [0, DIP]], 6), way = on([[.5, 1.04], ...dip.slice(0, 9)]), [px, py] = way.at(-1);
      s.add('table', [-44, -h * .7, -14], [h * .5, h * .7, 0], 1, { mat: 'bench' });
      lay('front', on([...CUTS[1], ...CUTS[0].slice().reverse(), ...CUTS[2].slice().reverse(), ...CUTS[3]]), 0, { ...PLY, grain: Math.PI / 2 }, { fly: true });
      trace(loop(on(apple({ w: 2, h: 1 }))), P);
      trace(way, P, { kind: 'cut', width: 2.8 });
      s.add('saw', [px - 1, py - 132, P + .1], [px + 1, py, 80], 0, { framed: true, draw: fretsaw([px, py], -52, 78) });
      arrows.push({ path: [[px + 12, py + 14, 66], [px + 12, py + 14, 26]], both: true });
      s.label([h * .3, w * .3, P], [-1.6, 4.6], 'фанеру тримай|і повертай');
      s.label([...on([[-.35, .95]])[0], P], [-1, 4.2], 'заглибина');
      s.ground = -14;
      s.pad = [1.4, 2.4, 3, 1.4];
      s.alt = 'Верх яблука звисає за край столу, лобзиком випилюють заглибину по лінії';
    },

    round() {
      for (const [i, id] of ['back', 'front'].entries()) s.slab(id, put(shape, [mid, 0]), i * P, (i + 1) * P, 1, { ...PLY, grain: 0 });
      vise(s, mid - 50, mid + 50, 0, 2 * P, h * .34);
      const rx = mid + w * .315, near = 2 * P + 44;
      s.add('rasp', [rx - 12, -66, h + .3], [rx + 12, near, h + 6], 1, { mat: 'steel' });
      s.add('grip', [rx - 7, near, h - 3], [rx + 7, near + 76, h + 9], 1, { mat: 'block' });
      arrows.push({ path: [[rx, -50, h + 34], [rx, near, h + 34]], both: true });
      s.label([rx + 12, -50, h + 5], [1.8, 1.4], 'рашпіль');
      s.label([mid - w * .3, 2 * P, h * .66], [-2.2, 3.2], 'обидві стінки|разом');
      s.ground = -14;
      s.pad = [1.4, 3.2, 1.4, 2.8];
      s.alt = 'Дві стінки складено разом і затиснуто в лещатах, край сточують рашпілем одразу на обох';
    },

    drill() {
      const row = -104;
      wall('front', row, 0, PLY);
      vise(s, mid - 50, mid + 50, row, row + P, h * .4);
      drillBit(s, [mid, row + P / 2, m.dip], m.stem / 2);
      base(-40, -14, PLY, { drilled: [0, 1, 2, 3] });
      s.label([mid, row + P / 2, m.dip + 5], [4.4, 1], `отвір ${m.stem} мм,|завглибшки ${DEEP}`);
      s.label([x, D - y - 40, P - 14], [-1.6, 2.6], `чотири отвори|${dot(m.hole)} мм`);
      s.ground = -14;
      s.pad = [1.2, 4, 1.4, 4];
      s.alt = 'Стінку затиснуто в лещатах, у заглибині згори свердлять отвір під гілку. Поруч основа з чотирма отворами';
    },

    // -------------------------------------------------------------- складання ---

    join() {
      const foot = (a, b) => ({ path: [[a, 1.5], [b, 1.5], [b, P - 1.5], [a, P - 1.5]].map(([u, v]) => [mid + u * w / 2, v, h]), fill: '#fff' });
      join(PLY, (top) => ({ over: [foot(-.54, -.26), foot(.26, .54)].map((f) => ({ ...f, path: f.path.map(([u, v]) => [u, v, top]) })) }));
      s.alt = 'Стінку затиснуто в лещатах ніжками догори, їх намащено клеєм, зверху кладуть основу й вкручують два шурупи';
    },

    oil() { oil(DONE, -w * .315); },

    twig() {
      const up = 34, top = P + m.dip, row = D - my - P / 2;
      whole(DONE);
      twig(P, up);
      arrows.push({ path: [[mid - 20, row, top + up - 4], [mid - 20, row, top + 6]] });
      s.label([mid, row, top + up - DEEP + 5], [-3.4, -1.6], `застругай|до ${m.stem} мм`);
      s.label([mid + 39 * k, D - my + 3, top + up + 10 * k], [2.4, -2.6], 'листок на|краплі клею');
      s.pad = [1.2, 3.4, 1.2, 1.4];
      s.alt = 'Застругану гілку з листком вставляють в отвір у заглибині передньої стінки';
    },
  };

  (draw[name] || draw.ready)();
  return s;
}

// ------------------------------------------------------------------- кроки ---

function steps(cfg) {
  const { P } = cfg, m = marks(cfg);
  return [
    {
      id: 'mark', stage: 'Деталі', title: 'Перенеси шаблон',
      text: [
        'Шаблон яблука й листка в натуральну величину надруковано на останній сторінці картки. Перевір лінійкою позначку 100 мм, тоді виріж.',
        `Немає принтера? Накресли на папері клітинки по ${CELL} мм і перенеси обрис із вкладки «Креслення», точка за точкою.`,
        `Обведи шаблон на фанері двічі так, щоб волокна йшли вздовж яблука. Поруч накресли основу ${m.L} × ${m.D} мм.`,
      ],
      checks: ['Обидва яблука однакові', `Між деталями є ${KERF} мм`],
      teacher: { text: 'Розмітку перевірено' },
    },
    {
      id: 'corners', stage: 'Деталі', title: 'Спиляй кути ножівкою',
      text: [
        'Відпиляй усі три деталі одну від одної. Потім навколо кожного яблука проведи чотири прямі лінії, які ледь не торкаються обрису.',
        'Притисни фанеру струбциною так, щоб лінія зрізу йшла вздовж краю верстака. Після кожного зрізу поверни деталь.',
      ],
      warn: SAW,
      checks: ['Обрису ніде не зачеплено', 'Основу відпиляно рівно'],
    },
    {
      id: 'fret', stage: 'Деталі', title: 'Випиляй заглибини',
      text: [
        'Заглибину зверху й виїмку між ніжками випиляй лобзиком. Рама ходить угору-вниз на місці, а повертаєш фанеру.',
        `Фанера ${P} мм товста, тому не поспішай і не тисни: пилка нагріється й лусне. Лінія має лишитися на деталі.`,
      ],
      checks: ['Заглибина плавна', 'Лінію видно по всьому обрису'],
    },
    {
      id: 'round', stage: 'Деталі', title: 'Доведи обрис до лінії',
      text: [
        'Склади обидві стінки разом і затисни в лещатах. Рашпіль веди впоперек стосу, рівно, одразу по двох торцях: тоді яблука вийдуть однакові.',
        'Зніми рашпілем усе до лінії, сліди зрівняй напилком, у заглибині напівкруглим. Пройди зерном 120, потім 180.',
        'Роз’єднай стінки й притупи гострі ребра. Ніжки знизу не заокруглюй: на них буде клей.',
      ],
      checks: ['Стінки збігаються', 'Обрис плавний, без сходинок і скалок'],
    },
    {
      id: 'drill', stage: 'Деталі', title: 'Просвердли отвори',
      text: [
        `Основа: чотири отвори ${dot(m.hole)} мм, по ${m.x} мм від кінців і по ${dot(m.y)} мм від країв. Зенкером зроби лійки, щоб головки шурупів сховалися.`,
        `Передню стінку затисни в лещатах. У заглибині, точно посередині торця, просвердли отвір ${m.stem} мм під гілку. Глибину ${DEEP} мм познач на свердлі стрічкою.`,
      ],
      warn: DRILL,
      teacher: { text: 'Деталь затиснуто, свердло закріплено', first: true },
      checks: ['Головка шурупа не стирчить', 'Отвір під гілку не вийшов убік'],
    },
    {
      id: 'join', stage: 'Складання', title: 'Склей і прикрути',
      text: [
        `Затисни стінку в лещатах ніжками догори. Поклади зверху основу лійками догори: стінка має стати за ${m.my} мм від її довгого краю, посередині.`,
        `Крізь отвори основи просвердли в ніжках отвори 2 мм, завглибшки ${m.screw - P} мм. Без них фанера розшарується.`,
        `Намасти ніжки ПВА, поверни основу на місце й вкрути два шурупи ${m.thread} × ${m.screw}. Так само постав другу стінку. Зайвий клей зніми вологою ганчіркою.`,
      ],
      checks: ['Стінки стоять паралельно', 'Стос серветок вміщується'],
      pause: DRY,
    },
    oilStep('Пройди всі торці зерном 180: на них олія темніша, і видно кожну подряпину. В отвір під гілку олії не лий, бо не триматиме клей.'),
    {
      id: 'twig', stage: 'Складання', title: 'Постав гілку з листком',
      text: [
        `Листок обведи за шаблоном на фанері ${THIN} мм, випиляй лобзиком і зачисть.`,
        `Візьми суху гілку завтовшки 8–10 мм із тонким бічним пагоном. Кінець застругай ножем до ${m.stem} мм, завдовжки ${DEEP} мм.`,
        'Крапни в отвір клею і встав гілку. Листок приклей до пагона й притримай пів хвилини.',
      ],
      warn: 'Ніж веди від себе, а пальці тримай позаду леза.',
      checks: ['Гілка не хитається', 'Серветки виймаються й не чіпляють листка'],
    },
    finalStep,
  ];
}

// -------------------------------------------------------- деталі й креслення ---

function parts(cfg) {
  const { P } = cfg, m = marks(cfg);
  return [
    { name: 'Стінка за шаблоном', count: 2, size: `${m.w} × ${m.h} × ${P}` },
    { name: 'Основа', count: 1, size: `${m.L} × ${m.D} × ${P}` },
    { name: 'Листок за шаблоном', count: 1, size: `${m.leaf[0]} × ${m.leaf[1]} × ${THIN}` },
  ];
}

const strip = (m) => m.plank.map((v) => five(v + 2));

function kit(cfg) {
  const { P } = cfg, m = marks(cfg), [long, wide] = strip(m);
  return [
    ['Інструменти', ['олівець, лінійка, ножиці', 'ножівка з дрібним зубом', 'лобзик, випилювальний столик', 'рашпіль, напилки: плоский і напівкруглий', 'струбцина, лещата',
      `свердла 2, ${dot(m.hole)} і ${m.stem} мм, зенкер`, 'викрутка, ніж', 'захисні окуляри']],
    ['Матеріали', ['надрукований шаблон', `фанера ${P} мм: ${wide} × ${long}`, `фанера ${THIN} мм на листок: ${m.leaf[1] + 10} × ${m.leaf[0] + 10}`, 'суха гілка 8–10 мм із пагоном', `4 шурупи ${m.thread} × ${m.screw}`,
      'клей ПВА столярний', 'шліфувальний папір: зерно 120, 180', 'олія, дві ганчірки', trial(cfg)]],
  ];
}

/** Креслення: обрис стінки по клітинках, основа, вигляд збоку й листок. */
function drawing(cfg, width) {
  const { P } = cfg, m = marks(cfg), { w, h, L, D, x, y, my, gap } = m, left = 40;
  const k = Math.min((width - left - 12) / w, 2.2), top = 26, x0 = left, floor = top + h * k, mid = x0 + w * k / 2;
  const cells = [];
  for (let u = 0; u <= w / 2; u += CELL) for (const way of u ? [-1, 1] : [1]) cells.push(line(mid + way * u * k, top, mid + way * u * k, floor, 'dim'));
  for (let v = 0; v <= h; v += CELL) cells.push(line(x0, floor - v * k, x0 + w * k, floor - v * k, 'dim'));
  const at = (points, px, py, q) => points.map(([u, v]) => [px + u * q, py - v * q]), hole = [-1, 1].map((n) => line(mid + n * m.stem / 2 * k, floor - m.dip * k, mid + n * m.stem / 2 * k, floor - (m.dip - DEEP) * k, 'hidden')).join('');
  const wall = `<g opacity=".55">${cells.join('')}</g>` + name(x0, 14, `Стінка, 2 шт. Клітинка ${CELL} мм`) + contour(at(apple(m, 8), mid, floor, k)) + hole + along(top, floor, x0 - 16, x0 - 3, h) + across(x0, x0 + w * k, floor + 24, floor + 3, w);

  const q = Math.min((width - left - 74) / (L + D), 1.7), y1 = floor + 78, x1 = x0 + L * q + 60, low = y1 + (h + P) * q;
  const under = name(x0, y1 - 28, 'Основа знизу') + box(x0, y1, L * q, D * q) + m.holes.map(([u, v]) => circle(x0 + u * q, y1 + v * q, m.hole / 2 * q)).join('')
    + across(x0, x0 + x * q, y1 - 8, y1 - 3, x) + along(y1, y1 + D * q, x0 - 16, x0 - 3, D) + along(y1 + (D - y) * q, y1 + D * q, x0 + L * q + 12, x0 + L * q + 3, dot(y)) + across(x0, x0 + L * q, y1 + D * q + 24, y1 + D * q + 3, L);
  const side = name(x1, y1 - 28, 'Збоку') + [my, D - my - P].map((v) => box(x1 + v * q, y1, P * q, h * q)).join('') + box(x1, low - P * q, D * q, P * q) + across(x1 + (my + P) * q, x1 + (my + P + gap) * q, y1 - 8, y1 - 3, gap);
  const y2 = Math.max(y1 + D * q + 66, low - m.leaf[1] * q - 10), [long, wide] = m.leaf;
  const sheet = name(x0, y2 - 8, 'Листок') + contour(at(leaf(m.leaf, 8), x0, y2 + wide * q / 2, q)) + across(x0, x0 + long * q, y2 + wide * q + 20, y2 + wide * q + 3, long) + along(y2, y2 + wide * q, x0 - 16, x0 - 3, wide);
  return plan(width, Math.max(y2 + wide * q + 28, low + 8), `Креслення: стінка у формі яблука ${w} на ${h} мм на сітці ${CELL} мм, основа ${L} на ${D} мм з чотирма отворами ${dot(m.hole)} мм, листок ${long} на ${wide} мм`, wall + under + side + sheet);
}

/** Шаблони в натуральну величину для друку: одиниця у viewBox — один міліметр. */
function pattern(cfg) {
  const m = marks(cfg), { w, h } = m, [long, wide] = m.leaf, d = (points) => `<path d="M${points.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L')}Z" fill="none" stroke="#000" stroke-width=".5" stroke-linejoin="round"/>`;
  const thin = (path, dash = '') => `<path d="${path}" fill="none" stroke="#000" stroke-width=".3"${dash && ` stroke-dasharray="${dash}"`}/>`, text = (x, y, value, turn = 90) => `<text transform="translate(${x} ${y}) rotate(${turn})" font-size="5" text-anchor="middle">${value}</text>`;
  const sheet = (a, b, art) => `<svg width="${a}mm" height="${b}mm" viewBox="0 0 ${a} ${b}" font-family="FiraC,'Arial Narrow',sans-serif" font-weight="700">${art}</svg>`;
  // Яблуко повернуто боком: так воно вміщується на аркуші А4
  const wall = apple(m, 10).map(([u, v]) => [v + 1, u + w / 2 + 1]), axis = w / 2 + 1;
  return [
    sheet(h + 2, w + 2, d(wall) + thin(`M${h * .08 + 6} ${axis}H${m.dip - 2}`, '6 2 1 2') + thin(`M${m.dip - 3} ${axis}h9`)
      + text(h * .55, axis - w * .24, 'Стінка, обведи двічі') + text(h * .55 - 7, axis - w * .24, 'волокна вздовж напису') + text(m.dip - 7, axis + 22, 'отвір під гілку')),
    sheet(wide + 2, long + 2, d(leaf(m.leaf, 10).map(([u, v]) => [v + wide / 2 + 1, u + 1])) + text(wide / 2, long * .48, 'Листок')),
    sheet(104, 13, thin('M2 4H102M2 1V7M102 1V7M52 2V6') + text(52, 11.5, 'Тут рівно 100 мм', 0)),
  ];
}

// ------------------------------------------------------------------ учителю ---

function advice(cfg, sets) {
  const { P } = cfg, m = marks(cfg), [long, wide] = strip(m);
  return {
    summary: `Смуги фанери ${P} мм завширшки ${wide} мм піде ${metres(long * sets)} м, шурупів ${m.thread} × ${m.screw} треба ${4 * sets}. На листки вистачить обрізків фанери ${THIN} мм.`,
    prepare: [
      'Надрукуйте картку: шаблон на останній сторінці. У вікні друку поставте масштаб 100 %, інакше яблуко вийде меншим. Одного шаблона вистачає на двох учнів.',
      `Кожному учневі дайте смугу ${wide} × ${long} мм, волокна верхнього шару вздовж. Є електролобзик або стрічкова пилка? Випиляйте стінки самі, учні почнуть із рашпіля.`,
      `Отвір ${m.stem} мм у торці фанери зручніше робити на свердлильному верстаті. Якщо клас до нього не допущено, просвердліть самі. Крок «Просвердли отвори» учні пройдуть після вашої позначки.`,
      'Гілки назбирайте за кілька тижнів і висушіть у приміщенні. Сира гілка всохне вже в отворі й випаде.',
      RAGS,
    ],
  };
}

export default {
  id: 'yabluko',
  title: 'Яблуко',
  facts: () => 'Фанера за шаблоном і справжня гілка',
  about: 'Стінки мають форму яблука, а зверху в нього стоїть гілка з листком. Обрис переносиш із паперового шаблона, випилюєш і доводиш рашпілем одразу на двох стінках.',
  scene, steps, parts, kit, drawing, pattern, advice,
};
