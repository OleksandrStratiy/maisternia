// Виріб «Підставка під гаряче»: щит, склеєний із трьох рейок, дубова посередині, ялинові по боках, і випалений візерунок.
//
// Рейки лежать уздовж x, одна за одною вздовж y. Розміри в міліметрах:
//   L — довжина, D — ширина дубової рейки, Y — ширина ялинової, T — товщина всіх трьох

import { createScene } from '../iso.js';
import { burner } from '../draw.js';
import { sander, handsaw, benchClamp, rag } from './tools.js';
import { across, along, contour, line, name, note, plan } from './plan.js';
import { arc, rect } from './shapes.js';
import { CLAMP, SAW, RAGS, metres, pencil } from './servetnytsia/shared.js';
import { BURNT, HOT, kite, ruler, sheet, spin, trace } from './shablon.js';

const EXTRA = 10;                // запас на довжину: торці рівняємо вже в готовому щиті
const ROUND = 12;                // радіус кутів
const RAW = ['wood', 'oak', 'wood'], FINE = ['lac', 'oiledoak', 'lac'];
const marks = ({ L, D, Y }) => ({ W: 2 * Y + D, rough: L + EXTRA, wide: [Y, D, Y], from: [0, Y, Y + D] });

/** Візерунок: на дубі восьмикутна зірка й ромби, на ялині гілочки. Лінії окремо для кожної рейки. */
function pattern({ L, D, Y }) {
  const loop = (points) => [...points, points[0]], at = (points, x, y) => points.map(([u, v]) => [x + u, y + v]), r = Math.min(D * .4, L * .2), mid = Y + D / 2;
  const star = Array.from({ length: 8 }, (_, i) => at(loop(spin(kite(0, r, r * .56, r * .22), i * 45)), L / 2, mid)), small = r * .42, room = L / 2 - r - 12, n = Math.max(1, Math.floor(room / (small * 2.3)));
  const gems = Array.from({ length: n }, (_, i) => r + small * 1.25 + i * small * 2.3).flatMap((d) => [-d, d]).flatMap((d) => [1, .45].map((k) => at(loop([[0, small * k], [small * k, 0], [0, -small * k], [-small * k, 0]]), L / 2 + d, mid)));
  const twig = (y) => {
    const high = Math.min(Y * .27, 18), step = 11, count = Math.floor((L - 50) / 2 / step), stem = [[22, y], [L - 22, y]];
    return [stem, ...Array.from({ length: count }, (_, i) => 6 + i * step).flatMap((d) => [-1, 1].flatMap((way) => [-1, 1].map((side) => [[L / 2 + way * d, y], [L / 2 + way * (d + high * .8), y + side * high]])))];
  };
  return [twig(Y / 2), [...star, ...gems], twig(Y * 1.5 + D)];
}

function scene(name, cfg) {
  const { L, D, Y, T } = cfg, m = marks(cfg), { W, rough, wide, from } = m, s = createScene(), { lines, arrows, dims } = s;

  /** Три рейки. gap — відстань між ними, long — довжина, rounded — кути вже заокруглено. */
  const rails = (mats, { gap = 0, long = L, z = 0, rounded = false, over = [[], [], []], look = {}, x = 0 } = {}) => wide.map((w, i) => {
    const y = from[i] + gap * i, r = ROUND, plain = rect(long, w), first = [...arc(r, r, r, 180, 270, 6), ...arc(long - r, r, r, 270, 360, 6), [long, w], [0, w]];
    const last = [[0, 0], [long, 0], ...arc(long - r, w - r, r, 0, 90, 6), ...arc(r, w - r, r, 90, 180, 6)], shape = rounded && i !== 1 ? (i ? last : first) : plain;
    return s.slab(`rail${i}`, shape.map(([u, v]) => [u + x, v + y]), z, z + T, 2, { mat: mats[i], grain: 0, over: over[i], ...look });
  });
  const ornament = (ready = 1e3, z = T) => { let left = ready; return pattern(cfg).map((list) => list.map((path) => ({ path: path.map((p) => [...p, z]), ...(left-- > 0 ? { stroke: BURNT, width: 1.5 } : { stroke: '#6b5a4a', width: .6 }) }))); };
  const say = (items, words, size = 26) => items.forEach((item, i) => item.notes.push({ face: 2, at: [(item.a[0] + item.b[0]) / 2, (item.a[1] + item.b[1]) / 2, item.b[2]], lines: [words[i]], size, width: L * .6 }));
  const ready = (over = ornament()) => rails(FINE, { rounded: true, over, look: { bevel: 1.6 } });

  const draw = {
    parts() {
      say(rails(RAW, { gap: 22 }), ['ялина', 'дуб', 'ялина']);
      dims.push({ from: [0, W + 44, 0], to: [L, W + 44, 0], out: [0, 1, 0], text: L });
      wide.forEach((w, i) => dims.push({ from: [L, from[i] + 22 * i + w, 0], to: [L, from[i] + 22 * i, 0], out: [1, 0, 0], text: w }));
      s.pad = [1.4, 3, 3.2, 1.4];
      s.alt = 'Три рейки поруч: дубова посередині, ялинові по боках';
    },
    apart() {
      rails(FINE, { gap: 34 });
      for (const [y, way] of [[-34, 1], [W + 102, -1]]) arrows.push({ path: [[L / 2, y, T], [L / 2, y + way * 26, T]] });
      s.label([L * .8, from[1] + 34 + D, T * .5], [3, 1.4], 'клей|на кромки');
      s.label([L * .25, from[1] + 34 + D / 2, T], [-4, -2.6], 'дуб');
      s.pad = [2, 3, 2, 1.6];
      s.alt = 'Рейки розсунуто, стрілки показують, як їх стискають кромка до кромки';
    },
    ready() {
      ready();
      s.alt = 'Готова підставка: темна дубова рейка посередині зі зіркою з ромбів, на світлих ялинових випалено гілочки';
    },

    cut() {
      const x = rough;
      s.add('rail', [0, 0, 0], [x - .8, D, T], 0, { mat: 'oak' });
      s.add('rest', [x + .8, 0, 0], [x + 90, D, T], 0, { mat: 'oak' });
      benchClamp(s, { edge: x - 10, long: D + 20, mid: D / 2, top: T, foot: 40 });
      handsaw(s, { x, to: D, z: T * .35, top: T + 62 });
      lines.push({ path: [[x, D, T], [x, D, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[x, -14, T + 78], [x, D * .8, T + 78]], both: true });
      dims.push({ from: [0, D + 30, 0], to: [x - 10, D + 30, 0], out: [0, 1, 0], text: `${rough}` });
      s.ground = -28;
      s.pad = [1.6, 1.4, 3.2, 1.8];
      s.alt = 'Дубову рейку притиснуто до верстака й відпилюють ножівкою';
    },
    fit() {
      say(rails(RAW, { long: rough }), ['1', '2', '3'], 34);
      const a = [rough * .2, W - Y * .25, T], b = [rough * .2, Y * .25, T], c = [rough * .88, W / 2, T];
      lines.push({ path: [a, b, c, a], ...pencil, width: 2.6 });
      s.label([rough * .54, (b[1] + c[1]) / 2, T], [2.4, -4.4], 'трикутник|олівцем');
      s.label([rough, Y, T * .6], [2, 2.4], 'без щілин');
      s.pad = [2.4, 3.6, 1.4, 1.4];
      s.alt = 'Рейки складено без щілин, через усі три олівцем проведено трикутник';
    },
    glue() {
      const items = rails(RAW, { gap: 46, long: rough });
      for (const i of [0, 1]) items[i].over = [{ path: [[4, items[i].b[1], 3], [rough - 4, items[i].b[1], 3], [rough - 4, items[i].b[1], T - 3], [4, items[i].b[1], T - 3]], fill: '#fff' }];
      const p = [rough * .7, items[1].b[1], T * .6];
      s.add('stick', [p[0], p[1] + .1, p[2]], [p[0] + 60, p[1] + 14, T + 60], 0, { draw: ({ at, stroke, print }) => stroke([p, [p[0] + 46, p[1] + 10, T + 56]].map((q) => at(q)), print ? '#000' : '#7a4c1c', 9) + stroke([p, [p[0] + 46, p[1] + 10, T + 56]].map((q) => at(q)), print ? '#ddd' : '#f3d9ae', 6.6) });
      s.label([rough * .3, items[1].b[1], T * .5], [-3, 3.6], 'тонкий|суцільний шар');
      s.pad = [1.4, 1.6, 1.6, 1.6];
      s.alt = 'На кромки рейок паличкою намащують клей';
    },
    clamp() {
      rails(RAW, { long: rough });
      for (const [i, x] of [rough * .2, rough * .8].entries()) {
        s.add(`near${i}`, [x - 14, W + .1, -2], [x + 14, W + 9, T + 2], 0, { mat: 'block' });
        s.add(`far${i}`, [x - 14, -9, -2], [x + 14, -.1, T + 2], 0, { mat: 'block' });
        s.add(`jaw${i}`, [x - 8, W + 9.1, -4], [x + 8, W + 20, T + 22], 2, { mat: 'steel' });
        s.add(`end${i}`, [x - 8, -20, -4], [x + 8, -9.1, T + 22], 2, { mat: 'steel' });
        s.add(`bar${i}`, [x - 5, -20, T + 22.1], [x + 5, W + 74, T + 30], 1, { mat: 'dark' });
      }
      s.add('weight', [rough * .37, -6, T + .1], [rough * .63, W + 6, T + 13], 1, { mat: 'slat' });
      s.label([rough * .5, W * .4, T + 13], [2.6, -6], 'планка не дає|щиту вигнутись');
      s.label([rough * .8, W + 60, T + 30], [1.8, 1], 'струбцина');
      s.label([rough * .35, Y, T], [-4.4, -4], 'витри клей');
      s.ground = -4;
      s.pad = [2.2, 3, 1.4, 1.4];
      s.alt = 'Три рейки стиснуто двома струбцинами, зверху лежить рівна планка';
    },
    flat() {
      rails(RAW, { long: rough });
      sander(s, rough * .3, W * .36, T, 74, 48);
      const y = W * .36 + 24;
      arrows.push({ path: [[rough * .3 + 80, y, T], [rough - 8, y, T]], dark: true }, { path: [[rough * .3 - 6, y, T], [8, y, T]], dark: true });
      s.label([rough - 14, y, T], [2, -4.4], 'уздовж|волокон');
      s.label([rough * .8, Y + D, T], [2, 4], 'стик не відчутний|пальцем');
      s.pad = [2.4, 3, 2.6, 1.4];
      s.alt = 'Склеєний щит шліфують бруском уздовж волокон';
    },
    trim() {
      const x = rough - 6;
      rails(RAW, { long: x - .8 });
      benchClamp(s, { edge: x - 10, long: W + 10, mid: W / 2, top: T, foot: 40 });
      handsaw(s, { x, to: W, z: T * .4, top: T + 62 });
      lines.push({ path: [[x, W, T], [x, W, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[x, -14, T + 78], [x, W * .7, T + 78]], both: true });
      s.label([x, W, 3], [1.4, 3.4], 'одразу|три торці');
      s.ground = -28;
      s.pad = [1.6, 1.4, 2.6, 1.8];
      s.alt = 'Склеєний щит притиснуто до верстака, ножівкою рівняють торець одразу всіх трьох рейок';
    },
    corners() {
      rails(RAW, { rounded: true });
      const file = [[L - 4, W - 4, T * .5], [L + 60, W + 6, T * .5 + 30]];
      s.add('rasp', [L + .1, W - 30, 0], [L + 60, W + 6, T + 30], 0, { framed: true, draw: ({ at, stroke, print }) => stroke(file.map((p) => at(p)), print ? '#000' : '#56647b', 11) + stroke(file.map((p) => at(p)), print ? '#ddd' : '#dfe6ee', 8) });
      s.label([L + 40, W + 2, T + 14], [1.2, 2.4], 'напилок');
      s.label([L - 3, 3, T], [1.4, -2.6], `радіус ${ROUND} мм`);
      s.label([L * .4, W, T], [-2, 3.4], 'фаска 2 мм|по всіх ребрах');
      s.pad = [2, 4, 2.4, 1.4];
      s.alt = 'Кути щита заокруглюють напилком';
    },
    burn() {
      const over = ornament(pattern(cfg)[0].length + 5), path = over[1][5].path, p = path[2], back = path.slice(0, 3);
      rails(RAW, { rounded: true, over });
      s.items[1].over.push({ path: back, stroke: BURNT, width: 1.5 });
      s.add('burner', [p[0], p[1], T + 1], [p[0] + 90, p[1] + 6, T + 90], 0, { framed: true, draw: burner(p, [.9, .1, .72]) });
      s.label([p[0] + 78, p[1] + 9, T + 62], [1, 3.4], 'тримай|за ручку');
      s.pad = [1.4, 2.4, 1.4, 1.4];
      s.alt = 'По накресленому візерунку випалюють зірку на дубовій рейці';
    },
    oil() {
      ready();
      rag(s, L * .3, T, W * .8, W * .5);
      s.label([L * .3 + 10, W * .5 + 20, T + 16], [-3.6, 5.4], 'ганчірка|з олією');
      s.pad = [1.4, 1.4, 2, 1.4];
      s.alt = 'Підставку протирають ганчіркою з олією';
    },
  };
  (draw[name] || draw.ready)();
  return s;
}

function steps(cfg) {
  const { L, D, Y, T } = cfg, { rough, W } = marks(cfg);
  return [
    { id: 'cut', stage: 'Щит', title: 'Відпиляй три рейки',
      text: [`Познач косинцем на дубовій рейці (${D} мм завширшки) один відрізок ${rough} мм, на ялиновій (${Y} мм) два такі самі. Тут ${EXTRA} мм запасу: торці зрівняєш, коли щит буде склеєно.`, CLAMP, 'Дуб твердий, тому не тисни на ножівку, а веди її довгими рухами.'],
      warn: SAW, checks: ['Є три рейки однакової довжини', 'Товщина рейок однакова'] },
    { id: 'fit', stage: 'Щит', title: 'Припасуй кромки',
      text: ['Поклади рейки поруч, дубову посередині, і подивися крізь стики на світло. Видно щілину? Зніми виступ рубанком або бруском із зерном 80, поклавши папір на рівну дошку.',
        'Річні кільця на торцях сусідніх рейок поверни в різні боки: так щит менше жолобитиметься. Коли все сходиться, проведи через три рейки трикутник, щоб потім скласти їх так само.'],
      checks: ['Крізь стики не видно світла', 'Трикутник проведено'], teacher: { text: 'Стики перевірено' } },
    { id: 'glue', stage: 'Щит', title: 'Намасти кромки клеєм',
      text: ['Підклади папір. Нанеси столярний клей ПВА класу D3 тонким суцільним шаром на кромки, які торкатимуться. Дуб вбирає клей повільніше, тож намасти обидві його кромки.', 'Склади рейки за трикутником і трохи поводи ними туди-сюди: клей розійдеться рівно.'],
      checks: ['Сухих місць на кромках немає', 'Трикутник збігається'] },
    { id: 'clamp', stage: 'Щит', title: 'Стисни струбцинами',
      text: ['Постав дві струбцини впоперек рейок, під губки підклади дощечки. Затягуй по черзі, потроху, доки зі стиків виступлять дрібні краплі.', 'Зверху поклади рівну планку, загорнуту в плівку, і притисни: щит не вигнеться. Зайвий клей одразу зніми вологою ганчіркою, бо на ньому не ляже олія.'],
      checks: ['Рейки лежать в одній площині', 'Зайвий клей витерто'], pause: 'Щит має сохнути до наступного уроку. Струбцини не знімай, доки не дозволить учитель.' },
    { id: 'flat', stage: 'Щит', title: 'Вирівняй щит',
      text: ['Зішкреби засохлі краплі клею циклею або стамескою. Потім води бруском уздовж волокон: зерно 80, 120, 180.', 'Ялина м’якша за дуб і стирається швидше. Не затримуйся на ній, бо вийдуть ямки: щоразу проходь усі три рейки.'],
      checks: ['Стики не чіпляються за палець', 'Щит не хитається на рівному столі'] },
    { id: 'trim', stage: 'Щит', title: 'Зрівняй торці',
      text: [`Проведи косинцем лінію через увесь щит, відпиляй кілька міліметрів. Відміряй ${L} мм і відпиляй другий торець. Під кінець притримай обрізок.`],
      warn: SAW, checks: [`Щит має ${L} × ${W} мм`, 'Кути прямі'] },
    { id: 'corners', stage: 'Щит', title: 'Заокругли кути',
      text: [`Обведи на кутах монету або кришечку, радіус ${ROUND} мм. Сточи напилком до лінії, рухаючись від торця до середини, щоб не відколоти край.`, 'Зніми невелику фаску по всіх ребрах і пройди все зерном 180.'],
      checks: ['Чотири кути однакові', 'Гострих ребер немає'] },
    { id: 'burn', stage: 'Оздоблення', title: 'Випали візерунок',
      text: ['Переведи копіркою візерунок із останньої сторінки картки або намалюй свій. Тут на дубі зірка з ромбів, а на ялині гілочки.',
        'Спробуй на обрізках обох порід. Дуб темніє повільно, його веди неквапно. На ялині м’які й тверді смуги чергуються: перо стрибає, тому тисни легко й веди рівно.'],
      warn: HOT, checks: ['Лінії однаково темні на обох породах', 'Олівець стерто'] },
    { id: 'oil', stage: 'Оздоблення', title: 'Покрий олією',
      text: ['Змети пил. Нанеси лляну олію ганчіркою вздовж волокон, з обох боків і на торці. За 10 хвилин зітри зайве сухою.', 'Лаком не покривай: від гарячого дна він стане липким і побіліє.'],
      warn: 'Ганчірку з олією не бгай і не кидай у смітник, вона може загорітися сама. Віддай її вчителю.',
      checks: ['Покрито обидва боки й торці', 'Блискучих плям немає'], pause: 'Користуйся, коли олія повністю висохне, це кілька днів. Підставка витримає чайник і каструлю, а сковороду просто з духовки на неї не став: дерево обвуглиться.' },
    { id: 'final', stage: 'Оздоблення', title: 'Оціни свою роботу', rating: true, checks: [],
      text: ['Поклади підставку на стіл і натисни на кути: вона не має хитатися. Тоді постав собі бали й покажи роботу. Оцінку ставить учитель.'] },
  ];
}

function drawing(cfg, width) {
  const { L, D, Y, T } = cfg, { W, wide, from } = marks(cfg), left = 40, right = 34, k = Math.min((width - left - right) / L, 1.9), x0 = (width - left - right - L * k) / 2 + left, top = 26, low = top + W * k, r = ROUND;
  const at = ([u, v]) => [x0 + u * k, top + v * k], shape = [...arc(r, r, r, 180, 270), ...arc(L - r, r, r, 270, 360), ...arc(L - r, W - r, r, 0, 90), ...arc(r, W - r, r, 90, 180)];
  const burnt = pattern(cfg).flat().map((path) => `<path d="M${path.map((p) => at(p).map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(--mute)" stroke-width="1"/>`).join('');
  const above = name(x0, 14, 'Зверху') + contour(shape.map(at)) + [Y, Y + D].map((v) => line(x0, top + v * k, x0 + L * k, top + v * k)).join('') + burnt
    + along(top, low, x0 - 16, x0 - 3, W) + wide.map((w, i) => along(top + from[i] * k, top + (from[i] + w) * k, x0 + L * k + 20, x0 + L * k + 3, w)).join('') + across(x0, x0 + L * k, low + 24, low + 3, L);
  const y1 = low + 72, end = name(x0, y1 - 12, 'Торець') + wide.map((w, i) => contour([[0, 0], [w, 0], [w, T], [0, T]].map(([u, v]) => [x0 + (from[i] + u) * k, y1 + v * k]))).join('')
    + ['ялина', 'дуб', 'ялина'].map((text, i) => note(x0 + (from[i] + wide[i] / 2) * k - 18, y1 + T * k / 2 + 5, [text])).join('') + along(y1, y1 + T * k, x0 - 16, x0 - 3, T);
  return plan(width, y1 + T * k + 14, `Креслення підставки: щит ${L} на ${W} мм завтовшки ${T}, дубова рейка ${D} мм між двома ялиновими по ${Y} мм`, above + end);
}

/** Візерунок у натуральну величину. */
function stencil(cfg) {
  const { L, D, Y } = cfg, { W } = marks(cfg), at = (points) => points.map(([u, v]) => [v + 1, L - u + 1]);
  return [sheet(W + 2, L + 2, trace(at(rect(L, W))) + [Y, Y + D].map((v) => trace(at([[0, v], [L, v]]), { close: false, width: .25, dash: '3 2' })).join('') + pattern(cfg).flat().map((path) => trace(at(path), { close: false, width: .35 })).join('')), ruler()];
}

export default {
  id: 'pidhariache', tech: ['stolyarna', 'vypaliuvannia'], title: 'Підставка під гаряче', grade: '7–8 клас', material: 'дуб і ялина',
  lead: 'Три рейки, дві породи', about: 'Дубова рейка посередині, дві ялинові по боках. Рейки склеюють у щит, вирівнюють і випалюють на ньому візерунок. Темний дуб і світла ялина самі роблять половину оздоблення.',
  defaults: { L: 180, D: 60, Y: 60, T: 20 },
  summary: (cfg) => `${cfg.L} × ${marks(cfg).W} мм, дуб ${cfg.D} мм, ялина 2 × ${cfg.Y} мм`,
  sizesNote: 'Впишіть ширину рейок, які у вас є. Товщина в усіх трьох має бути однакова.',
  sizes: [['L', 'Довжина підставки'], ['D', 'Ширина дубової рейки'], ['Y', 'Ширина ялинової рейки'], ['T', 'Товщина рейок']], choices: [],
  looks: [['parts', 'Рейки'], ['apart', 'З’єднання'], ['ready', 'Готова']], intro: ['parts', 'apart', 'ready'], cover: 'ready',
  scene, steps, drawing, pattern: stencil,
  parts: (cfg) => [{ name: 'Рейка дубова', count: 1, size: `${marks(cfg).rough} × ${cfg.D} × ${cfg.T}` }, { name: 'Рейка ялинова', count: 2, size: `${marks(cfg).rough} × ${cfg.Y} × ${cfg.T}` }],
  kit: (cfg) => {
    const { rough } = marks(cfg);
    return [
      ['Інструменти', ['олівець, лінійка, косинець', 'ножівка з дрібним зубом', 'рубанок або брусок для шліфування', '2–3 струбцини, дощечки під губки', 'цикля або стамеска, напилок', 'випалювач, копірка']],
      ['Матеріали', [`рейка дубова ${cfg.D} × ${cfg.T} мм, ${Math.ceil((rough + 5) / 10)} см`, `рейка ялинова ${cfg.Y} × ${cfg.T} мм, ${Math.ceil((2 * rough + 10) / 10)} см`, 'клей ПВА столярний, клас D3', 'шліфувальний папір: зерно 80, 120, 180', 'лляна олія, дві ганчірки']],
    ];
  },
  validate({ L, D, Y, T }) {
    if (!(L >= 140 && L <= 250)) return 'Підставка має бути від 140 до 250 мм завдовжки.';
    if (!(D >= 25 && D <= 100 && Y >= 25 && Y <= 80)) return 'Дубова рейка має бути від 25 до 100 мм завширшки, ялинова від 25 до 80 мм.';
    if (2 * Y + D < 120) return 'Підставка завузька: три рейки разом мають дати хоча б 120 мм, інакше каструля стоятиме ненадійно.';
    if (2 * Y + D > 184) return 'Три рейки разом мають дати не більше ніж 184 мм, інакше шаблон візерунка не вміститься на аркуш А4.';
    if (!(T >= 12 && T <= 30)) return 'Рейки мають бути від 12 до 30 мм завтовшки.';
    return '';
  },
  advice(cfg, students, spare) {
    const { rough } = marks(cfg), sets = students + spare;
    return {
      summary: `Дубової рейки ${cfg.D} × ${cfg.T} мм піде ${metres((rough + 5) * sets)} м, ялинової ${cfg.Y} × ${cfg.T} мм ${metres(2 * (rough + 5) * sets)} м. Пропили враховано.`,
      prepare: ['Беріть сухі стругані рейки однакової товщини. Різниця навіть в 1 мм означає довге шліфування, бо дуб твердий.', 'Кромки краще прострогати на фуганку заздалегідь: від них залежить, чи буде видно стик.',
        `На кожен щит треба дві струбцини від ${Math.ceil((marks(cfg).W + 40) / 50) * 50} мм. Якщо їх мало, стискайте кілька щитів в одній парі, проклавши між ними плівку.`,
        'Дуб від вологого клею й заліза темніє: між струбциною і деревом кладіть дощечку, а ганчірку добре викручуйте.', 'Клей і висихання займають перерву між уроками, тож сплануйте склеювання на кінець заняття.', RAGS],
    };
  },
  criteria: [
    ['Склеювання', 'стиків майже не видно', 'є тонка щілина', 'рейки розходяться або зсунуті'],
    ['Площина', 'щит рівний, не хитається', 'ледь хитається', 'є сходинки між рейками'],
    ['Візерунок', 'лінії чіткі й однаково темні', 'є темні плями', 'лінії криві або уриваються'],
    ['Обробка', 'гладенька, кути однакові', 'є подряпини', 'є скалки або сліди клею'],
  ],
};
