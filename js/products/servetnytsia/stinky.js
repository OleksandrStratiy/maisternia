// Дизайн «Дві стінки»: основа й дві стінки з однієї дошки, шурупи знизу, на передній стінці випалений малюнок.
//
// Дошку пиляють лише впоперек, тому її ширина S — це і висота стінок, і ширина основи.

import { createScene } from '../../iso.js';
import { burner } from '../../draw.js';
import { sander, handsaw, benchClamp, drillBit } from '../tools.js';
import { box, line, circle, across, along, name, note, plan } from '../plan.js';
import { five, dot, nearest, put, curve } from '../shapes.js';
import { KERF, OILED, pencil, metres, trial, napkins, write, standing, SAW, DRILL, DRY, CLAMP, oilStep, finalStep, RAGS } from './shared.js';

/** Усе, що рахується з розмірів. */
function marks({ N, G, T, S }) {
  const w = five(N * .9), L = five(w + 3.5 * T), my = Math.floor((S - G - 5 - 2 * T) / 2);
  const x = (L - w) / 2 + five(w * .2), y = my + T / 2;
  return {
    L, D: S, t: T, w, h: S,                 // основа, товщина, стінка
    mx: (L - w) / 2, my, gap: S - 2 * (my + T),          // від кінця й від краю основи до стінки, між стінками
    x, y, holes: [[x, y], [L - x, y], [x, S - y], [L - x, S - y]],
    hole: 4.5, thread: 4, screw: nearest([25, 30, 35, 40, 45, 50, 60], T + 20),
    face: T < 15 ? 2 : 3,                   // ширина фаски
    plank: Math.ceil((2 * w + L + 3 * KERF + 20) / 10) * 10,
  };
}

/** Колосок для випалювання. Точки в частках висоти, [0, 0] — низ стебла. */
const EAR = (() => {
  const grain = (x, y, deg, long = .2) => put([...curve([[0, 0], [long * .45, .05], [long, 0]], 5), ...curve([[long, 0], [long * .45, -.05], [0, 0]], 5)], [x, y], deg);
  const leaf = (way) => curve([[0, .1], [way * .13, .3], [way * .27, .33]], 5);
  return [
    curve([[0, 0], [.008, .3], [0, .78]], 5), leaf(-1), leaf(1),
    ...[.38, .5, .62, .74].flatMap((y) => [grain(0, y, 122), grain(0, y, 58)]), grain(0, .8, 90),
  ];
})();

// ---------------------------------------------------------------- малюнки ---

function scene(name, cfg) {
  const { N, G, T, S } = cfg, m = marks(cfg), { L, w, my, x, y } = m;
  const s = createScene(), { lines, arrows, dims } = s, { wall, base, whole, below, join, oil } = standing(s, m);

  /** Колосок на площині: to переводить його точки на деталь, ready — скільки ліній уже випалено. */
  const ear = (to, a, b, ready = EAR.length) => s.add('ear', a, b, 0, { draw: ({ at, stroke, print, k }) => EAR.map((path, i) => (i < ready
    ? stroke(path.map((p) => at(to(p))), print ? '#000' : '#4d230a', Math.max(1.9 * k, 1.3).toFixed(1)) : stroke(path.map((p) => at(to(p))), print ? '#777' : '#6b5a4a', 1, { dash: '3 3' }))).join('') });
  const onFront = (up = 0) => ear(([u, v]) => [L / 2 + u * S, S - my, up + T + S * (.1 + v * .8)], [L / 2 - 30, S - my, up + T], [L / 2 + 30, S - my + .1, up + T + S]);
  const lay = (id, [x0, y0], long, look, text) => { const item = s.add(id, [x0, y0, 0], [x0 + long, y0 + S, T], 0, { ...look }); if (text) write(item, text); return item; };

  const draw = {
    parts() {
      lay('back', [0, 0], w, {}, ['стінка', `${w} × ${S}`]);
      lay('front', [w + 18, 0], w, {}, ['стінка', `${w} × ${S}`]);
      lay('base', [w + 9 - L / 2, S + 18], L, {}, ['основа', `${L} × ${S}`]);
      s.alt = 'Три деталі на столі: дві однакові стінки й довша основа';
    },

    apart() {
      const low = m.screw + S * .6;
      below(0);
      whole(OILED, { z: low, up: 46 });
      onFront(low + 46);
      for (const px of [x, L - x]) arrows.push({ path: [[px, S - my, low + T + 42], [px, S - my, low + T + 8]] });
      s.label([L - x, S - y, m.screw * .6], [2, 1], `4 шурупи|4 × ${m.screw}`);
      s.pad = [1.2, 3, 1.4, 1.4];
      s.alt = 'Серветницю розібрано: унизу чотири шурупи вістрям догори, над ними основа, а над основою дві стінки';
    },

    ready() {
      whole(OILED);
      napkins(s, [(L - N) / 2, my + T + 2, T], N, G);
      onFront();
      s.pad = [1, 1.2, 1.2, 1.2];
      s.alt = 'Готова серветниця: дві дерев’яні стінки на основі, між ними стос серветок, на передній стінці випалено колосок';
    },

    mark() {
      const from = [0, w + KERF, 2 * (w + KERF)], end = 2 * (w + KERF) + L;
      s.add('plank', [0, 0, 0], [end + 34, S, T], 0);
      for (const [i, long] of [w, w, L].entries()) {
        s.items[0].notes.push({ face: 2, at: [from[i] + long / 2, S / 2, T], lines: [i < 2 ? 'стінка' : 'основа'], size: 34, width: long * .7 });
        dims.push({ from: [from[i], S, 0], to: [from[i] + long, S, 0], out: [0, 1, 0], text: long });
        for (const cut of [from[i] + long, from[i] + long + KERF]) lines.push({ path: [[cut, 0, T], [cut, S, T], [cut, S, 0]], ...pencil });
      }
      s.add('stock', [end - 9, -13, T - 6], [end + 52, 0, T + 8], 0, { mat: 'dark' });
      s.add('blade', [end - 18, 0, T], [end, S * 1.12, T + 1.5], 1, { mat: 'steel' });
      s.label([w + KERF / 2, 0, T], [1.2, -2.6], `${KERF} мм на пропил`);
      s.label([end + 38, -6, T + 8], [.4, -2.2], 'косинець');
      s.pad = [2.6, 1.4, 3, 2.4];
      s.alt = 'На дошці одну за одною накреслено дві стінки й основу, між ними лишено місце на пропил';
    },

    cut() {
      s.add('back', [0, 0, 0], [w - .8, S, T], 0);
      s.add('rest', [w + .8, 0, 0], [w * 1.7, S, T], 0);
      benchClamp(s, { edge: w - 10, long: S, mid: S / 2, top: T, foot: 40 });
      handsaw(s, { x: w, to: S, z: T * .35, top: T + 66 });
      lines.push({ path: [[w, S, T], [w, S, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[w, -14, T + 82], [w, S * .7, T + 82]], both: true });
      s.label([w, S, 3], [1.4, 4], 'лінія близько|до краю верстака');
      s.label([-50, S / 2, T + 40], [-.6, -2.4], 'струбцина');
      s.ground = -28;
      s.pad = [1.6, 1.2, 2.6, 1.8];
      s.alt = 'Дошку притиснуто струбциною до верстака, біля самого краю її пиляють ножівкою впоперек';
    },

    /** Кінець дошки зблизька: бік зі знятою фаскою й лінії, до яких її сточують. */
    chamfer() {
      const f = m.face * 2.2, long = 104, deep = 88, high = T * 1.5, tilt = (u, v) => [long - f / 2 + (u + v) * Math.SQRT1_2, high - f / 2 + (v - u) * Math.SQRT1_2];
      s.slab('base', [[0, 0], [long, 0], [long, high - f], [long - f, high], [0, high]], 0, deep, 1, { mat: 'wood', grain: 0, rims: { 2: 'slat' } });
      lines.push({ path: [[0, deep, high - f], [long - 1, deep, high - f]], ...pencil }, { path: [[0, deep - f, high], [long - f, deep - f, high]], ...pencil });
      s.slab('paper', [tilt(-24, 0), tilt(24, 0), tilt(24, 2.5), tilt(-24, 2.5)], 18, 70, 1, { mat: 'sand' });
      s.slab('cork', [tilt(-24, 2.5), tilt(24, 2.5), tilt(24, 24), tilt(-24, 24)], 18, 70, 1, { mat: 'block', grain: 0 });
      const [ax, az] = tilt(0, 40);
      arrows.push({ path: [[ax, 10, az], [ax, 78, az]], both: true });
      s.label([long - f / 2, 80, high - f / 2], [2.2, 2], 'фаска|під 45°');
      s.label([long * .3, deep, high - f], [-1, 3.4], `лінія за ${m.face} мм|від ребра`);
      s.pad = [1.6, 3.4, 2.6, 1.4];
      s.alt = 'Кінець дошки зблизька: ребро сточують бруском під кутом 45 градусів до лінії олівцем';
    },

    drill() {
      s.add('board', [-14, -12, -12], [L + 14, S + 12, 0], 0, { mat: 'bench' });
      base(0, 0, {}, { drilled: [0, 1, 3] });
      for (const row of [y, S - y]) lines.push({ path: [[0, row, T], [L, row, T]], ...pencil });
      lines.push({ path: [[x, S - y - 9, T], [x, S - y + 9, T]], ...pencil });
      drillBit(s, [x, S - y, T], m.hole / 2);
      dims.push({ from: [L, S - y, T], to: [L, S, T], out: [1, 0, 0], text: dot(y) }, { from: [0, S, 0], to: [x, S, 0], out: [0, 1, 0], text: x });
      s.label([L * .5, y, T], [1.4, -5.6], 'лінія посередині|майбутньої стінки');
      s.label([L - x, y, T], [2.2, -2.2], 'лійка|під головку');
      s.ground = -12;
      s.pad = [1, 3.6, 3, 2];
      s.alt = 'Основа лежить низом догори, на ній дві лінії й чотири отвори, один ще свердлять';
    },

    sand() {
      lay('back', [0, 0], w, {});
      lay('front', [w + 18, 0], w, {});
      lay('base', [w + 9 - L / 2, S + 18], L, {});
      sander(s, w * .3, S * .3, T, 66, 46);
      const row = S * .3 + 23;
      arrows.push({ path: [[w * .3 + 74, row, T], [w - 8, row, T]], dark: true }, { path: [[w * .3 - 8, row, T], [8, row, T]], dark: true });
      s.label([w - 10, row, T], [2.4, -4.4], 'уздовж|волокон');
      s.pad = [1.8, 1.4, 1.4, 1.4];
      s.alt = 'Стінку шліфують бруском уздовж волокон, поруч друга стінка й основа';
    },

    burn() {
      const H = S * .8, to = ([u, v]) => [w / 2 + u * H, S * .9 - v * H, T], ready = 7, tip = to(EAR[ready].at(-4));
      lay('front', [0, 0], w, { bevel: 1.5 });
      ear(to, [w / 2 - 30, S * .1, T], [w / 2 + 30, S * .9, T + .1], ready);
      s.add('burner', [tip[0], tip[1], T + 1], [tip[0] + 90, tip[1] + 6, T + 90], 0, { framed: true, draw: burner(tip, [.9, .1, .72]) });
      s.label(to([.05, .92]), [.6, -3.4], 'ескіз олівцем');
      s.label([tip[0] + 78, tip[1] + 9, T + 62], [1, 3.4], 'тримай|за ручку');
      s.pad = [1.6, 3, 2.2, 1.6];
      s.alt = 'На стінці олівцем накреслено колосок, розжареним пером випалюють його лінії';
    },

    join() {
      join({}, () => ({ decals: [{ face: 2, a: [L / 2 - w / 2 + 6, 4, 0], b: [L / 2 + w / 2 - 6, T - 4, 0], fill: '#fff', stroke: '#8fa3cf' }] }));
      s.alt = 'Стінку затиснуто в лещатах нижньою кромкою догори, кромку намащено клеєм, зверху кладуть основу й вкручують два шурупи';
    },

    oil() {
      oil(OILED, -w * .2);
      onFront();
    },
  };

  (draw[name] || draw.ready)();
  return s;
}

// ------------------------------------------------------------------- кроки ---

function steps(cfg) {
  const { T, S } = cfg, m = marks(cfg);
  return [
    {
      id: 'mark', stage: 'Деталі', title: 'Розміть дошку',
      text: [
        'Перевір косинцем кінець дошки. Він косий? Проведи рівну лінію й відміряй від неї.',
        `Познач підряд дві стінки по ${m.w} мм і основу ${m.L} мм. Між деталями лишай ${KERF} мм на пропил.`,
        'Кожну лінію проведи за косинцем на пласті й на обох кромках: пилка піде рівніше.',
      ],
      checks: ['Стінки однакові', `Між деталями є ${KERF} мм`],
      teacher: { text: 'Розмітку перевірено' },
    },
    {
      id: 'cut', stage: 'Деталі', title: 'Відпиляй деталі',
      text: [CLAMP, 'Наприкінці притримай відрізок, щоб він не відколовся. Потім склади стінки разом: якщо одна довша, зрівняй її бруском.'],
      warn: SAW,
      checks: ['Торці рівні', 'Стінки збігаються, коли їх скласти'],
    },
    {
      id: 'chamfer', stage: 'Деталі', title: 'Зніми фаски',
      text: [
        'Фаска — це ребро, зрізане навскоси. Воно не коле руку й не сколюється.',
        `Проведи лінії за ${m.face} мм від ребра з обох боків. Сточуй ребро напилком або бруском під кутом 45°, доки не дійдеш до ліній. На торцях веди інструмент від краю до середини.`,
        'Фаски потрібні на верхніх ребрах основи й на ребрах стінок. Нижню кромку стінки не чіпай: на ній буде клей.',
      ],
      checks: ['Фаски однакові завширшки', 'Нижні кромки стінок рівні'],
    },
    {
      id: 'drill', stage: 'Деталі', title: 'Просвердли основу',
      text: [
        `Переверни основу. Проведи вздовж неї дві лінії, по ${dot(m.y)} мм від країв. На кожній познач два отвори, по ${m.x} мм від кінців.`,
        `Підклади обрізок і просвердли отвори наскрізь свердлом ${dot(m.hole)} мм. Зенкером зроби лійку, щоб головка шурупа сховалася.`,
      ],
      warn: DRILL,
      teacher: { text: 'Основу затиснуто, свердло закріплено', first: true },
      checks: ['Чотири отвори на лініях', 'Головка шурупа не стирчить'],
    },
    {
      id: 'sand', stage: 'Обробка', title: 'Відшліфуй',
      text: [
        'Води бруском уздовж волокон: зерно 80 знімає сліди пилки, 120 і 180 роблять дерево гладеньким. Подряпини впоперек волокон під олією стануть помітні.',
        'Внутрішні боки стінок шліфуй зараз: потім рука між ними не пролізе.',
      ],
      checks: ['Подряпин і скалок немає', 'Пил зметено щіткою'],
    },
    {
      id: 'burn', stage: 'Обробка', title: 'Випали малюнок',
      text: [
        'Вибери кращу стінку, вона стоятиме спереду. Намалюй ескіз на папері й переведи його на дерево копіркою. На малюнку колосок, а в тебе може бути листок, чашка чи ініціали.',
        'Спершу спробуй на обрізку. Веди перо рівно й не натискай. Там, де зупинишся, вийде темна пляма.',
      ],
      warn: 'Перо розжарене. Тримай випалювач лише за ручку, у перерві клади на підставку. Відчини вікно.',
      checks: ['Лінії рівні, без темних плям', 'Олівець стерто'],
    },
    {
      id: 'join', stage: 'Складання', title: 'Склей і прикрути',
      text: [
        `Затисни стінку в лещатах нижньою кромкою догори. Намасти кромку ПВА й поклади зверху основу лійками догори. Стінка має стати за ${m.my} мм від довгого краю основи й по ${m.mx} мм від її кінців.`,
        `Крізь отвори наколи кромку шилом і вкрути два шурупи ${m.thread} × ${m.screw}. Так само постав другу стінку.`,
        'Клей, що виступив, одразу зніми вологою ганчіркою: під олією він лишить світлі плями.',
      ],
      checks: ['Стінки стоять паралельно', 'Стос серветок вміщується'],
      pause: DRY,
    },
    oilStep('Поклади основу на стіл. Хитається? Потри її низ об шліфувальний папір, розкладений на рівному столі.'),
    finalStep,
  ];
}

// -------------------------------------------------------- деталі й креслення ---

function parts({ T, S, ...cfg }) {
  const m = marks({ T, S, ...cfg });
  return [{ name: 'Стінка', count: 2, size: `${m.w} × ${S} × ${T}` }, { name: 'Основа', count: 1, size: `${m.L} × ${S} × ${T}` }];
}

function kit(cfg) {
  const { T, S } = cfg, m = marks(cfg);
  return [
    ['Інструменти', ['олівець, лінійка, косинець', 'ножівка з дрібним зубом', 'струбцина, лещата', 'напилок, брусок для шліфування', `свердло ${dot(m.hole)} мм, зенкер`,
      'шило, викрутка', 'випалювач', 'захисні окуляри']],
    ['Матеріали', [`дошка ${S} × ${T} мм, ${m.plank / 10} см`, `4 шурупи ${m.thread} × ${m.screw}`, 'клей ПВА столярний', 'шліфувальний папір: зерно 80, 120, 180', 'папір і копірка', 'олія, дві ганчірки', trial(cfg)]],
  ];
}

/** Креслення: спереду, збоку й основа знизу. */
function drawing(cfg, width) {
  const { T, S } = cfg, m = marks(cfg), { L, w, mx, my, gap, x, y } = m;
  const left = 40, middle = 66, right = 18, top = 52, k = Math.min((width - left - middle - right) / (L + S), 1.7), px = (v) => v * k;
  const x0 = (width - (left + middle + right + px(L + S))) / 2 + left, x1 = x0 + px(L) + middle, floor = top + px(S), low = floor + px(T), y1 = low + 84;
  const front = name(x0, 14, 'Спереду') + box(x0 + px(mx), top, px(w), px(S)) + box(x0, floor, px(L), px(T))
    + across(x0 + px(mx), x0 + px(mx + w), top - 14, top - 3, w) + along(top, floor, x0 - 16, x0 + px(mx) - 3, S) + across(x0, x0 + px(L), low + 24, low + 3, L)
    + along(floor, low, x0 + px(L) + 12, x0 + px(L) + 3, T);
  const side = name(x1, 14, 'Збоку') + [my, S - my - T].map((v) => box(x1 + px(v), top, px(T), px(S))).join('') + box(x1, floor, px(S), px(T))
    + across(x1 + px(my + T), x1 + px(S - my - T), top - 14, top - 3, gap) + across(x1, x1 + px(S), low + 24, low + 3, S);
  const under = name(x0, y1 - 28, 'Основа знизу') + box(x0, y1, px(L), px(S)) + [y, S - y].map((v) => line(x0, y1 + px(v), x0 + px(L), y1 + px(v), 'dim')).join('')
    + m.holes.map(([u, v]) => circle(x0 + px(u), y1 + px(v), px(m.hole / 2))).join('')
    + across(x0, x0 + px(x), y1 - 8, y1 - 3, x) + along(y1 + px(S - y), y1 + px(S), x0 - 16, x0 - 3, dot(y));
  return plan(width, y1 + px(S) + 36, `Креслення серветниці: стінки ${w} на ${S} мм стоять на основі ${L} на ${S}, між ними ${gap} мм. В основі чотири отвори ${dot(m.hole)} мм`,
    front + side + under + note(Math.min(x0, width - 280), y1 + px(S) + 28, [`Отвори ${dot(m.hole)} мм, шурупи ${m.thread} × ${m.screw}, фаски ${m.face} мм`]));
}

// ------------------------------------------------------------------ учителю ---

function advice(cfg, sets) {
  const { T, S } = cfg, m = marks(cfg);
  return {
    summary: `Дошки ${S} × ${T} мм піде ${metres(m.plank * sets)} м, шурупів ${m.thread} × ${m.screw} треба ${4 * sets}. Пропили й невеликий запас на торці враховано.`,
    prepare: [
      `Беріть стругану дошку. Стінки такі заввишки, як вона завширшки, тож пиляти доведеться тільки впоперек. Кожному учневі дайте відрізок ${m.plank / 10} см.`,
      'Замість зенкера підійде свердло 9–10 мм: два-три оберти рукою, і лійка готова.',
      'Випалювачів зазвичай менше, ніж учнів. Поки одні випалюють, інші шліфують. Немає жодного? Хай намалюють ескіз тонким маркером і вкриють лаком, а не олією.',
      RAGS,
    ],
  };
}

export default {
  id: 'stinky',
  title: 'Дві стінки',
  facts: () => 'Три деталі, випалений малюнок',
  about: 'Дві стінки на основі, а між ними серветки. Усі деталі пиляєш упоперек з однієї дошки. Стінки тримають клей і шурупи, їх вкручуєш знизу.',
  scene, steps, parts, kit, drawing, advice,
};
