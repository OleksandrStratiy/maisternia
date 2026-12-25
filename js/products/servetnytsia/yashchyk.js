// Дизайн «Ящичок»: однакові рейки приклеєно до двох боковин, без цвяхів і шурупів.
//
// Проміжок між рейками дорівнює їхній товщині: його тримає обрізок рейки, поставлений руба.
// Дно теж із рейок, тому глибина ящичка кратна ширині рейки.

import { createScene } from '../../iso.js';
import { sander, handsaw, rag } from '../tools.js';
import { box, line, across, along, name, note, plan } from '../plan.js';
import { five } from '../shapes.js';
import { plural } from '../../ui.js';
import { KERF, OILED, pencil, metres, trial, napkins, write, SAW, DRY, CLAMP, oilStep, finalStep, RAGS } from './shared.js';

const GLUE = { fill: '#fff', stroke: '#8fa3cf' };

/** Усе, що рахується з розмірів. */
function marks({ N, G, T, B, R }) {
  const n = Math.max(2, Math.floor((N * .87 + 2 * R) / (B + R))), q = Math.max(1, Math.ceil((G + 4) / B)), L = five(N + 8 + 2 * T);
  return {
    n, q, L, inner: L - 2 * T,              // рейок у стінці, рейок у дні, довжина ящичка й дна
    H: n * (B + R) - R, D: q * B,           // боковина
    rows: Array.from({ length: n }, (_, i) => i * (B + R)),
    rail: Math.ceil((2 * n * (L + KERF) + q * (L - 2 * T + KERF) + 20) / 10) * 10,
  };
}

// ---------------------------------------------------------------- малюнки ---

function scene(name, cfg) {
  const { N, G, T, B, R } = cfg, m = marks(cfg), { n, q, L, inner, H, D, rows } = m;
  const s = createScene(), { lines, arrows, dims } = s;

  /** Ящичок стоїть. out, side, down — на скільки відсунуто рейки, боковини й дно. */
  function crate(look, { out = 0, side = 0, down = 0, z = 0 } = {}) {
    rows.forEach((v, i) => s.add(`rail-b${i}`, [0, -out, z + v], [L, R - out, z + v + B], 0, look));
    s.add('left', [-side, R, z], [T - side, R + D, z + H], 2, look);
    s.add('right', [L - T + side, R, z], [L + side, R + D, z + H], 2, look);
    for (let i = 0; i < q; i++) s.add(`floor-${i}`, [T, R + i * B, z - down], [L - T, R + (i + 1) * B, z - down + R], 0, look);
    rows.forEach((v, i) => s.add(`rail-f${i}`, [0, R + D + out, z + v], [L, 2 * R + D + out, z + v + B], 0, look));
  }

  /** Ящичок лежить на боці: по y його висота, по z глибина. z — на чому стоять боковини. */
  const ends = (z, extra) => ['left', 'right'].map((id, i) => s.add(id, [i ? L - T : 0, 0, z], [i ? L : T, H, z + D], 1, { ...extra }));
  const slats = (tag, z, up = []) => rows.map((v, i) => s.add(`rail-${tag}${i}`, [0, v, z + (up[i] || 0)], [L, v + B, z + R + (up[i] || 0)], 0, { fly: Boolean(up[i]) }));
  /** Обрізки рейки руба тримають проміжки. */
  const spacers = (z, count = n - 1) => rows.slice(0, count).forEach((v, i) => [T * .2, L - T * .2 - 36].forEach((x, j) => s.add(`gauge${i}-${j}`, [x, v + B, z], [x + 36, v + B + R, z + B], 0, { mat: 'block' })));

  const draw = {
    parts() {
      const step = B + 7;
      for (const [i, tag] of [...rows.map((_, j) => `b${j}`), ...rows.map((_, j) => `f${j}`)].entries()) {
        const item = s.add(`rail-${tag}`, [0, i * step, 0], [L, i * step + B, R], 0);
        if (i === n) write(item, `рейка ${L}`, 26, .7);
      }
      const x = L + 26;
      write(s.add('left', [x, 0, 0], [x + H, D, T], 0), ['боковина', `${H} × ${D}`], 24);
      write(s.add('right', [x, D + 14, 0], [x + H, 2 * D + 14, T], 0), 'боковина', 24);
      for (let i = 0; i < q; i++) { const y = 2 * D + 36 + i * step, item = s.add(`floor-${i}`, [x, y, 0], [x + inner, y + B, R], 0); if (!i) write(item, `дно ${inner}`, 26, .7); }
      s.alt = `Деталі на столі: ${2 * n} однакових рейок, дві боковини й рейки дна`;
    },

    apart() {
      crate(OILED, { out: 64, side: 34, z: 20 });
      s.ground = 0;
      for (const i of s.items) i.fly = true;
      s.pad = [1.2, 1.2, 1.2, 1.2];
      s.alt = 'Ящичок розсунуто: передні й задні рейки, дві боковини, між ними рейки дна';
    },

    ready() {
      crate(OILED);
      napkins(s, [T + (inner - N) / 2, R + 3, R], N, Math.min(G, D - 6));
      s.pad = [1, 1.2, 1.2, 1.2];
      s.alt = 'Готова серветниця: ящичок із рейок із проміжками, у ньому стос серветок';
    },

    // -------------------------------------------------------------- деталі ---

    mark() {
      s.add('rail', [0, 0, 0], [L + 110, B, R], 0);
      lines.push({ path: [[L, 0, R], [L, B, R], [L, B, 0]], ...pencil });
      s.add('stock', [L + 2, -13, R - 5], [L + 56, 0, R + 8], 0, { mat: 'dark' });
      s.add('blade', [L + 2, 0, R], [L + 18, B * 1.5, R + 1.5], 1, { mat: 'steel' });
      const y = B + 46, board = s.add('board', [0, y, 0], [2 * H + 44, y + D + 24, T], 0), corner = [[0, 0], [H, 0], [H, D], [0, D], [0, 0]];
      for (const [i, x] of [12, 12 + H + KERF].entries()) {
        lines.push({ path: corner.map(([u, v]) => [x + u, y + 10 + v, T]), ...pencil });
        board.notes.push({ face: 2, at: [x + H / 2, y + 10 + D / 2, T], lines: ['боковина', ...(i ? [] : [`${H} × ${D}`])], size: 26, width: H * .7 });
      }
      dims.push({ from: [0, B, 0], to: [L, B, 0], out: [0, 1, 0], text: L });
      s.label([L + 40, -6, R + 8], [.6, -2.2], 'косинець');
      s.label([12 + H * .5, y + D + 24, T * .6], [-1.6, 3], 'волокна вздовж|боковини');
      s.pad = [2.4, 1.4, 2.6, 1.4];
      s.alt = 'На рейці за косинцем позначено довжину першої деталі, на дошці накреслено дві боковини';
    },

    /** Стусло: рейка впирається в упор, пилка йде крізь прорізи. */
    cut() {
      const x0 = -34, x1 = L + 64, deep = B + 16, low = 12, top = low + R + 14, miter = { mat: 'block' };
      s.add('bed', [x0, -12, 0], [x1, deep + 12, low], 0, miter);
      for (const [id, y] of [['far', -12], ['near', deep]]) {
        s.add(`${id}-a`, [x0, y, low], [L - 1.2, y + 12, top], 0, miter);
        s.add(`${id}-b`, [L + 1.2, y, low], [x1, y + 12, top], 0, miter);
      }
      s.add('rail-b0', [0, 1, low], [L - .8, 1 + B, low + R], 0);
      s.add('rail', [L + .8, 1, low], [L + 130, 1 + B, low + R], 0);
      s.add('stop', [-26, 0, low], [0, deep, low + 24], 1, { mat: 'dark' });
      handsaw(s, { x: L, to: deep, z: low + R * .3, top: low + 56 });
      arrows.push({ path: [[L, -30, low + 78], [L, deep + 26, low + 78]], both: true });
      dims.push({ from: [0, deep + 12, 0], to: [L, deep + 12, 0], out: [0, 1, 0], text: L });
      s.label([-13, deep * .4, low + 24], [-.8, -3.4], 'упор');
      s.label([L + 40, deep + 12, low], [1.6, 2.6], 'стусло');
      s.pad = [2.4, 1.6, 2.4, 2];
      s.alt = 'Рейка лежить у стуслі й впирається в упор, ножівка йде крізь прорізи: усі рейки виходять однакові';
    },

    even() {
      const tape = [L * .18, L * .74].flatMap((x) => [{ face: 2, rel: true, a: [x, 0, 0], b: [x + 20, B, 0], fill: '#f3e3ae' }, { face: 1, rel: true, a: [x, 0, 0], b: [x + 20, 0, R], fill: '#e0cb8c' }]);
      for (let i = 0; i < n; i++) ['b', 'f'].forEach((tag, j) => s.add(`rail-${tag}${i}`, [0, j * B, i * R], [L, (j + 1) * B, (i + 1) * R], 0, { decals: tape.filter((d) => (d.face === 2 ? i === n - 1 : j === 1)) }));
      s.add('paper', [L + .5, -8, 1], [L + 3, 58, n * R + 8], 1, { mat: 'sand' });
      s.add('cork', [L + 3, -8, 1], [L + 27, 58, n * R + 8], 1, { mat: 'block' });
      arrows.push({ path: [[L + 42, -26, n * R * .5], [L + 42, 2 * B + 22, n * R * .5]], both: true });
      s.label([L * .82, 2 * B, n * R * .6], [-1, 4.4], `усі ${2 * n} торців|разом`);
      s.label([L * .18 + 10, B, n * R], [-1.4, -3], 'малярна стрічка');
      s.pad = [2.4, 3.6, 2.4, 1.4];
      s.alt = 'Рейки складено стосом і обмотано стрічкою, усі торці разом рівняють бруском';
    },

    sand() {
      for (let i = 0; i < 4; i++) s.add(`rail-b${i}`, [0, i * (B + 1), 0], [L, i * (B + 1) + B, R], 0);
      sander(s, L * .32, B * .7, R, 66, B * 2.4);
      const y = B * 1.9;
      arrows.push({ path: [[L * .32 + 76, y, R], [L - 10, y, R]], dark: true }, { path: [[L * .32 - 8, y, R], [10, y, R]], dark: true });
      s.label([L - 12, y, R], [1.8, -3.6], 'уздовж|волокон');
      s.pad = [2.2, 2.4, 1.4, 1.4];
      s.alt = 'Чотири рейки лежать поруч, їх шліфують одним бруском уздовж волокон';
    },

    // -------------------------------------------------------------- складання ---

    dry() {
      ends(0);
      slats('b', D);
      spacers(D);
      s.add('blade', [L * .5, H, D - 2], [L + 14, H + 2.5, D + 12], 0, { mat: 'steel' });
      s.add('stock', [L, H - 74, D - 2], [L + 14, H, D + 12], 1, { mat: 'dark' });
      s.label([T * .2 + 18, B + R / 2, D + B], [-1.4, -4], 'обрізок рейки|руба');
      s.label([L * .62, H + 2.5, D + 4], [-1.6, 3.4], 'косинець');
      s.pad = [2.8, 1.6, 2, 1.4];
      s.alt = 'Боковини лежать на столі, на них рейки, проміжки між рейками тримають обрізки, кут перевіряють косинцем';
    },

    side1() {
      const lift = 46, glued = ends(0);
      for (const end of glued) rows.slice(1).forEach((v) => end.decals.push({ face: 2, a: [end.a[0] + 2, v + 2, 0], b: [end.b[0] - 2, v + B - 2, 0], ...GLUE }));
      slats('b', D, rows.map((_, i) => (i === 1 ? lift : i > 1 ? null : 0))).forEach((item, i) => { if (i > 1) s.items.splice(s.items.indexOf(item), 1); });
      spacers(D, 1);
      for (const x of [L * .3, L * .7]) arrows.push({ path: [[x, B * 1.5 + R, D + lift - 4], [x, B * 1.5 + R, D + R + 4]] });
      s.label([L - T / 2, rows.at(-1) + B * .5, D], [2.6, 1.6], 'клей на кромці|боковини');
      s.label([T * .2 + 36, B + R, D + B * .8], [-3.4, 4.8], 'обрізок рейки');
      s.pad = [1.6, 3.4, 1.6, 1.6];
      s.alt = 'Кромки боковин намащено клеєм, рейки кладуть одну за одною, між ними обрізок для проміжку';
    },

    side2() {
      const lift = 40;
      slats('b', 0);
      ends(R).forEach((end) => rows.forEach((v) => end.decals.push({ face: 2, a: [end.a[0] + 2, v + 2, 0], b: [end.b[0] - 2, v + B - 2, 0], ...GLUE })));
      for (let i = 0; i < q; i++) s.add(`floor-${i}`, [T, 0, R + i * B], [L - T, R, R + (i + 1) * B], 0, { decals: i === q - 1 ? [{ face: 2, a: [T + 2, 2, 0], b: [L - T - 2, R - 2, 0], ...GLUE }] : [] });
      const top = R + D + lift;
      rows.forEach((v, i) => { if (i > 1) s.add(`rail-f${i}`, [0, v, top], [L, v + B, top + R], 0, { fly: true }); });
      arrows.push({ path: [[L * .5, rows.at(-1) + B * .5, top - 4], [L * .5, rows.at(-1) + B * .5, top - lift + R + 6]] });
      s.label([L * .3, R * .5, R + D], [-2.6, -2.8], 'дно з рейок,|на кромці клей');
      s.pad = [2, 2, 1.4, 1.4];
      s.alt = 'Готову стінку покладено донизу, між боковинами стоять рейки дна, на кромках клей, зверху кладуть рейки другої стінки';
    },

    oil() {
      crate(OILED);
      rag(s, L * .3, H, 2 * R + D, R + D - 20);
      s.label([L * .3 + 10, R + D, H + 14], [1.4, -1.8], 'ганчірка|з олією');
      s.label([L * .62, 2 * R + D, B + R / 2], [-2, 4.4], 'у проміжках|теж');
      s.pad = [2.6, 1.6, 1.8, 1.4];
      s.alt = 'Складений ящичок протирають ганчіркою з олією';
    },
  };

  (draw[name] || draw.ready)();
  return s;
}

// ------------------------------------------------------------------- кроки ---

function steps(cfg) {
  const { T, B, R } = cfg, m = marks(cfg), { n, q, L, inner, H, D } = m, all = plural(2 * n, 'рейка', 'рейки', 'рейок');
  return [
    {
      id: 'mark', stage: 'Деталі', title: 'Розміть рейку й боковини',
      text: [
        `Відміряй на рейці ${L} мм і проведи лінію за косинцем. Розмічати треба лише першу деталь: решту зупинить упор у стуслі.`,
        `На дошці ${T} мм накресли дві боковини ${H} × ${D} мм. Довгий бік має йти вздовж волокон, бо клей тримає кромку, а торець погано.`,
      ],
      checks: ['Лінії проведено за косинцем', 'Волокна йдуть уздовж боковини'],
      teacher: { text: 'Розмітку перевірено' },
    },
    {
      id: 'cut', stage: 'Деталі', title: 'Напиляй рейки',
      text: [
        `Поклади рейку в стусло так, щоб лінія стала навпроти прорізу. Упритул до другого кінця притисни струбциною упор, звичайний обрізок. Тепер усі ${all} вийдуть по ${L} мм.`,
        `Пересунь упор на ${inner} мм і відпиляй ${plural(q, 'рейку', 'рейки', 'рейок')} для дна.`,
        `Боковини випиляй ножівкою. ${CLAMP}`,
      ],
      warn: SAW,
      checks: [`Є ${all} по ${L} мм і ${q} по ${inner} мм`, 'Боковини однакові'],
    },
    {
      id: 'even', stage: 'Деталі', title: 'Зрівняй торці',
      text: [
        'Склади довгі рейки стосом, постукай торцями об стіл і обмотай стос малярною стрічкою у двох місцях.',
        'Води бруском по всіх торцях одразу, доки вони не стануть урівень. Поверни стос і зрівняй другий бік. Так само зрівняй боковини.',
      ],
      checks: ['Рейки однакові', 'Боковини збігаються, коли їх скласти'],
    },
    {
      id: 'sand', stage: 'Деталі', title: 'Відшліфуй деталі',
      text: [
        'Розклади рейки поруч і шліфуй по кілька одразу, уздовж волокон: зерно 120, потім 180. Гострі ребра притупи двома-трьома рухами.',
        'Кромки боковин, до яких клеїтимеш рейки, не заокруглюй: вони мають лишитися рівні.',
      ],
      checks: ['Скалок немає', 'Кромки боковин рівні'],
    },
    {
      id: 'dry', stage: 'Складання', title: 'Склади насухо',
      text: [
        `Поклади боковини на стіл кромкою догори, зовнішніми боками за ${L} мм одна від одної. Поклади на них ${plural(n, 'рейку', 'рейки', 'рейок')}, урівень із боковинами.`,
        `Між рейками постав руба обрізки тієї самої рейки: проміжки вийдуть рівно по ${R} мм.`,
        'Перевір кути косинцем. Познач на боковинах олівцем, де лежить кожна рейка.',
      ],
      checks: ['Проміжки однакові', 'Косинець прилягає в кутах', 'Місця рейок позначено'],
      teacher: { text: 'Складено рівно, можна клеїти' },
    },
    {
      id: 'side1', stage: 'Складання', title: 'Приклей першу стінку',
      text: [
        'Намасти кромки боковин ПВА між позначками. Клади рейки одну за одною, проміжки тримай обрізками.',
        'Ще раз перевір кути косинцем. Вийми обрізки, щоб не приклеїлися, поклади зверху дощечку й вантаж.',
        'Клей, що виступив, одразу зніми вологою ганчіркою.',
      ],
      checks: ['Рейки врівень із боковинами', 'Кути прямі'],
      pause: `Тримай під вантажем щонайменше 20 хвилин. ${DRY}`,
    },
    {
      id: 'side2', stage: 'Складання', title: 'Приклей дно й другу стінку',
      text: [
        'Переверни ящичок готовою стінкою донизу. Намасти клеєм кромки й торці рейок дна й постав їх між боковинами, біля нижньої рейки.',
        `Намасти кромки боковин і верхню кромку дна, поклади ще ${plural(n, 'рейку', 'рейки', 'рейок')} з такими самими проміжками.`,
        'Подивися збоку: боковини мають стояти прямо. Поклади дощечку й вантаж.',
      ],
      checks: ['Проміжки спереду й ззаду збігаються', 'Дно прилягає без щілин'],
      pause: `Тримай під вантажем щонайменше 20 хвилин. ${DRY}`,
    },
    oilStep('Зніми засохлий клей і зрівняй кінці рейок із боковинами: зерно 120, потім 180.'),
    finalStep,
  ];
}

// -------------------------------------------------------- деталі й креслення ---

function parts(cfg) {
  const { T, B, R } = cfg, m = marks(cfg);
  return [
    { name: 'Рейка стінки', count: 2 * m.n, size: `${m.L} × ${B} × ${R}` },
    { name: 'Рейка дна', count: m.q, size: `${m.inner} × ${B} × ${R}` },
    { name: 'Боковина', count: 2, size: `${m.H} × ${m.D} × ${T}` },
  ];
}

function kit(cfg) {
  const { T, B, R } = cfg, m = marks(cfg);
  return [
    ['Інструменти', ['олівець, лінійка, косинець', 'ножівка з дрібним зубом', 'стусло й обрізок для упору', 'струбцини', 'малярна стрічка', 'брусок для шліфування', 'пензель для клею', 'вантаж: книжки або пляшки з водою']],
    ['Матеріали', [`рейка ${B} × ${R} мм, ${metres(m.rail)} м`, `дошка ${T} мм: два шматки ${m.H} × ${m.D}`, 'клей ПВА столярний', 'шліфувальний папір: зерно 120, 180', 'плівка на стіл, волога ганчірка', 'олія, дві ганчірки', trial(cfg)]],
  ];
}

/** Креслення: спереду, збоку й зверху. */
function drawing(cfg, width) {
  const { T, B, R } = cfg, m = marks(cfg), { L, H, D, inner, rows, q } = m, W = D + 2 * R;
  const left = 40, middle = 74, right = 34, top = 26, k = Math.min((width - left - middle - right) / (L + W), 1.8), px = (v) => v * k;
  const x0 = (width - (left + middle + right + px(L + W))) / 2 + left, x1 = x0 + px(L) + middle, low = top + px(H), y1 = low + 72, up = (v) => low - px(v);
  const front = name(x0, 14, 'Спереду') + rows.map((v, i) => box(x0, up(v + B), px(L), px(B)) + (i ? [0, T, L - T, L].map((u) => line(x0 + px(u), up(v), x0 + px(u), up(v - R))).join('') : '')).join('')
    + line(x0 + px(T), up(R), x0 + px(L - T), up(R), 'hidden') + along(top, low, x0 - 16, x0 - 3, H) + across(x0, x0 + px(L), low + 24, low + 3, L)
    + along(up(B), low, x0 + px(L) + 22, x0 + px(L) + 3, B);
  const side = name(x1, 14, 'Збоку') + box(x1 + px(R), top, px(D), px(H)) + rows.map((v) => [0, R + D].map((u) => box(x1 + px(u), up(v + B), px(R), px(B))).join('')).join('')
    + across(x1 + px(R), x1 + px(R + D), low + 24, low + 3, D);
  const above = name(x0, y1 - 8, 'Зверху') + [0, R + D].map((v) => box(x0, y1 + px(v), px(L), px(R))).join('') + [0, L - T].map((u) => box(x0 + px(u), y1 + px(R), px(T), px(D))).join('')
    + Array.from({ length: q - 1 }, (_, i) => line(x0 + px(T), y1 + px(R + (i + 1) * B), x0 + px(L - T), y1 + px(R + (i + 1) * B))).join('')
    + across(x0 + px(T), x0 + px(L - T), y1 + px(W) + 24, y1 + px(W) + 3, inner) + along(y1, y1 + px(W), x0 - 16, x0 - 3, W);
  const foot = y1 + px(W) + 56;
  return plan(width, foot + 8, `Креслення ящичка: спереду ${L} на ${H} мм, рейки по ${B} мм із проміжками ${R} мм, глибина ${W} мм, дно завдовжки ${inner} мм`,
    front + side + above + note(Math.min(x0, width - 280), foot, [`Рейка ${B} × ${R}, проміжок ${R}, боковина ${T}`]));
}

// ------------------------------------------------------------------ учителю ---

function advice(cfg, sets) {
  const { T, B, R } = cfg, m = marks(cfg);
  return {
    summary: `Рейки ${B} × ${R} мм піде ${metres(m.rail * sets)} м. На боковини треба ${plural(2 * sets, 'шматок', 'шматки', 'шматків')} дошки ${T} мм, кожен ${m.H} × ${m.D} мм. Пропили враховано.`,
    prepare: [
      `Поміряйте рейку: у магазині вона буває на міліметр-два вужча. Впишіть справжні числа вище, бо від рейки залежать висота й ширина боковин.`,
      'Боковини краще нарізати наперед на циркулярній пилці. Рейки клеяться до їхніх кромок, і крива кромка дасть щілину.',
      'Одного стусла вистачає на двох-трьох учнів. Без нього рейки пиляють за косинцем, а торці рівняють стосом.',
      'Струбцин на всіх не вистачить: рейки добре притискають дощечка й пляшка з водою.',
      RAGS,
    ],
  };
}

export default {
  id: 'yashchyk',
  title: 'Ящичок',
  facts: (cfg) => { const { n, q } = marks(cfg); return `${plural(2 * n + q + 2, 'деталь', 'деталі', 'деталей')}, без цвяхів і шурупів`; },
  about: 'Ящичок із однакових рейок із проміжками. Рейки приклеєно до кромок двох боковин, там клей тримає міцно, тому цвяхи не потрібні. Проміжки виходять рівні, бо їх задає обрізок рейки.',
  scene, steps, parts, kit, drawing, advice,
};
