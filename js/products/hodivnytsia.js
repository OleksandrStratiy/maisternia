// Виріб «Годівничка для птахів»: дно, два фронтони з віконцем, бортики й двосхилий дах.
//
// Фронтони стоять упоперек y: дальній біля y = 0, ближній біля y = D. Птахи залітають з боків, де x = 0 і x = L.
// Розміри в міліметрах:
//   L — ширина фронтону, D — глибина годівнички, H — висота фронтону до початку схилу, P — фанера

import { createScene } from '../iso.js';
import { brush, cord } from '../draw.js';
import { sander, handsaw, benchClamp, drillBit, fretwork, screw } from './tools.js';
import { across, along, box, contour, line, name, plan } from './plan.js';
import { curve, dot, five, rect } from './shapes.js';
import { CLAMP, DRILL, KERF, SAW, metres, pencil } from './servetnytsia/shared.js';
import { FRET, ruler, sheet, shift, trace, twin } from './shablon.js';

const OUT = 30;                  // на скільки дах виступає за фронтони
const LIP = 35, RIDGE = 20;      // висота бортика; переріз бруска під коником
const PLY = { mat: 'ply', layers: 7 }, BARE = { mat: 'ply' }, ROOF = { mat: 'orange' }, SCREW = 30;

function marks({ L, D, H, P }) {
  const rise = five(L * .35), t = rise / (L / 2), cos = 1 / Math.hypot(1, t), sin = t * cos, slope = five((L / 2 + 35) / cos);
  return { rise, t, cos, sin, slope, peak: H + rise, inner: D - 2 * P, roof: D + 2 * OUT, deg: Math.round(Math.atan(t) * 180 / Math.PI) };
}
/** Аркуш фанери: угорі два фронтони й дно, нижче схили й бортики. Кожна деталь: [x, y, ширина, висота, напис]. */
function layout(cfg) {
  const { L } = cfg, { peak, inner, slope, roof } = marks(cfg), K = KERF, y = Math.max(peak, L) + K;
  const put = [[0, 0, L, peak, 'фронтон'], [L + K, 0, L, peak, 'фронтон'], [2 * (L + K), 0, inner, L, 'дно'], [0, y, roof, slope, 'схил'], [roof + K, y, roof, slope, 'схил'], ...[0, 1].map((i) => [2 * (roof + K) + i * (LIP + K), y, LIP, inner, 'бортик'])];
  return { put, size: [0, 1].map((i) => Math.ceil((Math.max(...put.map((p) => p[i] + p[i + 2])) + 6) / 10) * 10) };
}
const gable = ({ L, H }, peak) => [[0, 0], [L, 0], [L, H], [L / 2, peak], [0, H]];
/** Віконце-серце. Воно вище за бортик, тому зерно крізь нього не висиплеться. */
const heart = (cfg) => { const r = Math.min(cfg.L * .15, cfg.H * .26); return shift(twin(curve([[0, .5], [.32, .9], [.74, .88], [.98, .45], [.76, -.16], [0, -.95]], 5).map(([u, v]) => [u * r, v * r])), cfg.L / 2, Math.max(cfg.H * .78, cfg.P + LIP + r + 8)); };

function scene(title, cfg) {
  const { L, D, H, P } = cfg, m = marks(cfg), { peak, inner, cos, sin, slope, roof } = m, s = createScene(), { lines, arrows, dims } = s, window = heart(cfg);
  const face = gable(cfg, peak), say = (item, words, size = 24) => { const at = item.a.map((v, i) => (v + item.b[i]) / 2); at[2] = item.b[2]; item.notes.push({ face: 2, at, lines: [words], size, width: (item.b[0] - item.a[0]) * .8 }); return item; };
  const stand = (y, id, look = PLY, extra = {}) => s.slab(id, face, y, y + P, 1, { ...look, grain: 0, cuts: [window], ...extra });
  const drains = [[.2, .25], [.8, .25], [.2, .75], [.8, .75], [.5, .5]].map(([u, v]) => [L * u, P + inner * v]);
  const floor = (z = 0, look = PLY, holes = true) => s.slab('floor', rect(L, inner).map(([u, v]) => [u, v + P]), z, z + P, 2, { ...look, grain: 0, holes: holes ? drains.map((at) => ({ face: 2, at, r: 2.5, depth: P, floor: '#4a2b0e' })) : [] });
  const lips = (z = P, look = PLY, out = 0) => [[0 - out, 'lip0'], [L - P + out, 'lip1']].map(([x, id]) => s.add(id, [x, P, z], [x + P, D - P, z + LIP], 1, { mat: look.mat }));
  const ridge = (z = peak) => s.add('ridge', [L / 2 - RIDGE / 2, P, z - RIDGE - RIDGE / 2 * m.t], [L / 2 + RIDGE / 2, D - P, z - RIDGE / 2 * m.t], 1, { mat: 'wood' });
  /** Схил: way = -1 лівий, 1 правий. up — на скільки його піднято. */
  const pitch = (way, look = BARE, up = 0) => {
    const b = [L / 2, peak], a = [L / 2 + way * slope * cos, peak - slope * sin], n = [way * sin * P, cos * P], ring = [a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]].map(([u, v]) => [u + way * up * sin, v + up * cos]);
    return s.slab(way < 0 ? 'roof0' : 'roof1', way < 0 ? ring : ring.reverse(), -OUT, D + OUT, 1, { ...look, grain: 0 });
  };
  const strip = (up = 0) => {
    const top = peak + P / cos + up, far = 26, side = (way, d, h) => [L / 2 + way * (d * cos + h * sin), top - d * sin + h * cos];
    return s.slab('strip', [side(-1, far, 0), [L / 2, top], side(1, far, 0), side(1, far, 2.4), [L / 2, top + 2.8], side(-1, far, 2.4)], -OUT, D + OUT, 1, { mat: 'coal', grain: 0 });
  };
  const seeds = () => s.add('seeds', [P + 4, P + 4, P + .1], [L - P - 4, D - P - 4, P + 14], 0, { draw: ({ at, k, print }) => {
    let q = 7; const random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    const spots = Array.from({ length: 150 }, () => { const r = Math.sqrt(random()), t = random() * 6.283, z = (1 - r) * 12; return [L / 2 + r * (L / 2 - P - 8) * Math.cos(t), D / 2 + r * (inner / 2 - 8) * Math.sin(t), P + z]; }).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
    return spots.map((p, i) => { const c = at(p); return `<ellipse cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" rx="${(4.4 * k).toFixed(1)}" ry="${(2.2 * k).toFixed(1)}" transform="rotate(${(i * 47) % 180} ${c[0].toFixed(1)} ${c[1].toFixed(1)})" fill="${print ? '#fff' : i % 4 ? '#3a3640' : '#f0cf86'}" stroke="${print ? '#000' : '#15131a'}" stroke-width=".7"/>`; }).join('');
  } });
  const loop = () => {
    const top = peak + P / cos + 3;
    for (const [i, y] of [P + 24, D - P - 24].entries()) s.add(`eye${i}`, [L / 2 - 1, y - 6, top], [L / 2 + 1, y + 6, top + 14], 0, { framed: true, draw: ({ at, print, k }) => { const c = at([L / 2, y, top + 8]); return `<circle cx="${c[0]}" cy="${c[1]}" r="${(5.5 * k).toFixed(1)}" fill="none" stroke="${print ? '#000' : '#39434f'}" stroke-width="${(3 * k + 1.6).toFixed(1)}"/><circle cx="${c[0]}" cy="${c[1]}" r="${(5.5 * k).toFixed(1)}" fill="none" stroke="${print ? '#fff' : '#dfe5ee'}" stroke-width="${(3 * k).toFixed(1)}"/>`; } });
    const path = [[L / 2, P + 24, top + 10], [L / 2, D * .36, top + 62], [L / 2, D / 2, top + 88], [L / 2, D * .64, top + 62], [L / 2, D - P - 24, top + 10]];
    s.add('rope', [L / 2 - 1, P + 24, top + 14.1], [L / 2 + 1, D - P - 24, top + 88], 0, { framed: true, draw: cord(path, 5) });
  };
  const body = (look = PLY) => { stand(0, 'far', look); floor(0, look); lips(P, look); stand(D - P, 'near', look); };
  const heads = (item, spots, face3) => { item.over = [...(item.over || []), ...spots.map((p) => ({ path: Array.from({ length: 12 }, (_, i) => { const t = i * Math.PI / 6; return face3(p, 3.4 * Math.cos(t), 3.4 * Math.sin(t)); }), fill: '#46546d' }))]; };

  const draw = {
    parts() {
      const gap = 16, flat = (id, shape, x, y, words, extra = {}) => say(s.slab(id, shape.map(([u, v]) => [u + x, v + y]), 0, P, 2, { ...PLY, grain: 0, ...extra }), words, 26), over = (ring, x, y) => ring.map(([u, v]) => [x + u, y + peak - v]);
      for (const i of [0, 1]) {
        const x = i * (L + gap);
        s.slab(`gable${i}`, over(face, x, 0), 0, P, 2, { ...PLY, grain: 0, cuts: [over(window, x, 0)] });
        flat(`slope${i}`, rect(roof, slope), i * (roof + gap), Math.max(peak, L) + gap, 'схил');
      }
      flat('floor', rect(inner, L), 2 * (L + gap), 0, 'дно');
      for (const i of [0, 1]) flat(`lip${i}`, rect(LIP, inner), 2 * (roof + gap) + i * (LIP + gap), Math.max(peak, L) + gap, '');
      s.label([L * .5, 0, P], [1, -2.6], 'фронтон, 2 шт.');
      s.label([2 * (roof + gap) + 2 * LIP + gap, Math.max(peak, L) + gap + inner * .8, P], [2, 2], 'бортики');
      s.pad = [2.8, 3, 1.4, 1.4];
      s.alt = 'Деталі годівнички з фанери: два фронтони з віконцем-серцем, дно, два схили даху й бортики';
    },
    apart() {
      const far = 70;
      stand(-far, 'far'); floor(); lips(P, PLY, 40); stand(D - P + far, 'near');
      pitch(-1, ROOF, 90); pitch(1, ROOF, 90);
      arrows.push({ path: [[L * .16, D - P + far - 8, H * .3], [L * .16, D + 8, H * .3]] });
      s.label([L - P + 40 + P, D * .7, P + LIP * .6], [2.6, 2.6], 'бортик');
      s.label([L * .25, D - P + far + P, H * .35], [-2.6, 3.4], 'фронтон');
      s.label([L / 2 + slope * cos * .8, D * .5, peak + 90], [3, -1], 'схил');
      s.pad = [1.4, 4.4, 2.4, 1.4];
      s.alt = 'Годівничку розібрано: фронтони відсунуто від дна, дах піднято';
    },
    ready() {
      body({ mat: 'lac', layers: 7 }); seeds(); ridge(); pitch(-1, ROOF); pitch(1, ROOF); strip(); loop();
      s.alt = 'Готова годівничка: двосхилий помаранчевий дах, віконце-серце у фронтоні, всередині зерно, згори мотузка';
    },
    mark() {
      const { put, size } = layout(cfg), all = s.slab('sheet', rect(...size), 0, P, 2, { ...PLY, grain: 0 });
      for (const [x, y, w, h, words] of put) {
        const ring = words === 'фронтон' ? gable(cfg, peak).map(([u, v]) => [x + u, y + peak - v]) : rect(w, h).map(([u, v]) => [x + u, y + v]);
        lines.push({ path: [...ring, ring[0]].map((p) => [p[0] + 2, p[1] + 2, P]), ...pencil });
        if (w > 60) all.notes.push({ face: 2, at: [x + w / 2, y + h / 2, P], lines: [words], size: 38, width: w * .8 });
      }
      dims.push({ from: [0, size[1], 0], to: [size[0], size[1], 0], out: [0, 1, 0], text: size[0] }, { from: [size[0], size[1], 0], to: [size[0], 0, 0], out: [1, 0, 0], text: size[1] });
      s.pad = [1.4, 4, 3.2, 3];
      s.alt = 'На аркуші фанери накреслено всі деталі годівнички';
    },
    cut() {
      s.slab('piece', rect(L - .8, inner), 0, P, 2, { ...PLY, grain: 0 });
      s.slab('rest', rect(L * .6, inner).map(([u, v]) => [u + L + .8, v]), 0, P, 2, { ...PLY, grain: 0 });
      benchClamp(s, { edge: L - 10, long: inner, mid: inner / 2, top: P, foot: 40 });
      handsaw(s, { x: L, to: inner, z: P * .3, top: P + 62 });
      lines.push({ path: [[L, inner, P], [L, inner, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[L, -14, P + 78], [L, inner * .7, P + 78]], both: true });
      s.ground = -28;
      s.pad = [1.6, 1.4, 2, 1.8];
      s.alt = 'Фанеру притиснуто до верстака, деталь відпилюють ножівкою';
    },
    window() {
      const at = ([u, v]) => [u, peak - v], cut = window.map(at), p = cut[Math.round(cut.length * .25)];
      s.add('desk', [-60, -30, -14], [Math.min(...cut.map((q) => q[0])) - 14, peak + 30, 0], 1, { mat: 'bench' });
      s.ground = -14;
      s.slab('piece', face.map(at), 0, P, 2, { ...PLY, grain: 0, fly: true, over: [{ path: [...cut, cut[0]].map((q) => [...q, P]), stroke: '#22304a', width: 1 }] });
      lines.push({ path: cut.slice(0, Math.round(cut.length * .25) + 1).map((q) => [...q, P]), kind: 'cut', width: 2.8 });
      fretwork(s, p, P);
      s.label([L * .2, peak - 20, P], [-2, 3.4], 'спершу отвір,|потім пилка');
      s.pad = [1.4, 1.6, 2.4, 1.6];
      s.alt = 'У фронтоні лобзиком випилюють віконце у формі серця';
    },
    drill() {
      s.add('scrap', [-10, P - 10, -12], [L + 10, D - P + 10, 0], 0, { mat: 'bench' });
      floor();
      drillBit(s, [...drains[4], P], 2.5);
      s.label([...drains[1], P], [2.6, -2.4], '5 отворів|по 5 мм');
      s.label([L * .3, D - P + 10, -6], [-1.4, 2.4], 'обрізок');
      s.ground = -12;
      s.pad = [1, 3.4, 2, 1.6];
      s.alt = 'У дні свердлять п’ять отворів, щоб стікала вода';
    },
    smooth() {
      const at = ([u, v]) => [u, peak - v];
      s.slab('gable', face.map(at), 0, P, 2, { ...PLY, grain: 0, cuts: [window.map(at)] });
      sander(s, L * .08, peak - 54, P, 66, 44);
      arrows.push({ path: [[L * .08 + 72, peak - 32, P], [L - 8, peak - 32, P]], dark: true });
      s.label([L / 2 + 20, peak - H * .7, P], [4.4, -2.6], 'край віконця|теж');
      s.pad = [2, 3.4, 1.4, 1.4];
      s.alt = 'Деталі годівнички шліфують, краї віконця зачищають надфілем';
    },
    body() {
      stand(0, 'far'); floor();
      const near = stand(D - P + 46, 'near');
      heads(near, [.2, .5, .8].map((u) => [L * u, P / 2]), ([u, v], a, b) => [u + a, D + 46, v + b]);
      for (const u of [.2, .5, .8]) arrows.push({ path: [[L * u, D + 100, P / 2], [L * u, D + 56, P / 2]] });
      s.label([L * .8, D + 46, P / 2], [2.2, 2.2], `шуруп 3 × ${SCREW}`);
      s.label([L * .6, D - P, P / 2], [4.6, -.6], 'клей');
      s.pad = [1.4, 3.4, 2.4, 1.4];
      s.alt = 'Фронтони прикручують до торців дна, по три шурупи в кожен';
    },
    lips() {
      body();
      const lip = s.items.find((i) => i.id === 'lip1');
      lip.a[0] += 44; lip.b[0] += 44;
      arrows.push({ path: [[L + 90, D / 2, P + LIP / 2], [L + 54, D / 2, P + LIP / 2]] });
      s.label([L + 44, D * .72, P + LIP], [2.6, 3], 'бортик не дає|вітру здути корм');
      s.pad = [1.4, 3.6, 2, 1.4];
      s.alt = 'З обох відкритих боків ставлять низькі бортики';
    },
    roof() {
      body(); ridge(); pitch(-1); pitch(1, BARE, 60);
      const mid = [L / 2 + slope * cos * .5 + sin * 60, peak + 60 * cos - slope * sin * .5];
      arrows.push({ path: [[mid[0] - 14 * sin, D + OUT + 6, mid[1] - 14 * cos], [mid[0] - 46 * sin, D + OUT + 6, mid[1] - 46 * cos]] });
      s.label([L / 2, D - P, peak - RIDGE], [-7, -4.4], 'брусок|20 × 20');
      s.label([L / 2 - slope * cos * .8, D + OUT, peak - slope * sin * .8], [-1.2, 3.4], `виступ ${OUT} мм`);
      s.pad = [1.6, 1.6, 1.4, 4];
      s.alt = 'Під коник вставлено брусок, на фронтони кладуть схили даху';
    },
    paint() {
      body(); ridge(); pitch(-1, ROOF); pitch(1); strip();
      const p = [L / 2 + slope * cos * .45 + sin * P, D * .62, peak - slope * sin * .45 + cos * P];
      s.add('brush', [p[0] + .1, p[1], p[2]], [p[0] + 70, p[1] + 10, p[2] + 80], 0, { framed: true, draw: brush(p, [.6, -.1, .7], '#ef8236') });
      s.label([L / 2 - 20 * cos, D * .3, peak + P / cos], [-3.6, -2.4], 'смуга|на коник');
      s.label([L * .5, D, P + LIP], [-2.6, 5], 'всередині|не фарбуй');
      s.pad = [2.6, 1.6, 1.6, 2];
      s.alt = 'Дах фарбують, коник закрито гнучкою смугою';
    },
    hang() { draw.ready(); s.label([L / 2, D / 2, peak + P / cos + 91], [3, -.6], 'мотузка'); s.label([L, D * .6, P + LIP * .5], [2.6, 2], 'корм:|2–3 жмені'); s.pad = [1.4, 4, 1.4, 1.4]; s.alt = 'У коник вкручено два гачки-кільця, до них прив’язано мотузку, у годівничку насипано корм'; },
  };
  (draw[title] || draw.ready)();
  return s;
}

function steps(cfg) {
  const { L, H, P } = cfg, m = marks(cfg), [a, b] = layout(cfg).size;
  return [
    { id: 'mark', stage: 'Деталі', title: 'Накресли деталі', text: [`Візьми вологостійку фанеру ${a} × ${b} мм. Накресли деталі за розмірами з таблиці, між ними лишай ${KERF} мм на пропил.`, `Фронтон: прямокутник ${L} × ${m.peak} мм. На бічних краях познач ${H} мм від низу, вгорі середину, і з’єднай три точки. Серце переведи з шаблона.`], checks: ['Обидва фронтони однакові', 'Кути перевірено косинцем'], teacher: { text: 'Розмітку перевірено' } },
    { id: 'cut', stage: 'Деталі', title: 'Випиляй деталі', text: [CLAMP, 'Довгі прямі пиляй ножівкою. Фронтони склади разом, затисни в лещатах і зрівняй схили рубанком або бруском: від них залежить, чи ляже дах.'], warn: SAW, checks: ['Парні деталі однакові', 'Схили фронтонів збігаються'] },
    { id: 'window', stage: 'Деталі', title: 'Випиляй віконце', text: ['Просвердли всередині серця отвір 4 мм, просунь крізь нього пилку лобзика й закріпи. Поверни деталь, а не лобзик.', 'Крізь віконце видно, скільки лишилося корму, і птахам усередині світліше.'], warn: FRET, checks: ['Віконця випиляно в обох фронтонах', 'Лінії плавні'] },
    { id: 'drill', stage: 'Деталі', title: 'Просвердли дно', text: ['Познач п’ять точок: одну посередині, чотири ближче до кутів. Поклади під дно обрізок, накерни шилом і просвердли наскрізь свердлом 5 мм.', 'Крізь отвори стече вода від снігу, і корм не запліснявіє.'], warn: DRILL, checks: ['Отвори наскрізні', 'Знизу немає скалок'] },
    { id: 'smooth', stage: 'Деталі', title: 'Зачисть', text: ['Пройди всі деталі папером на бруску, зерно 120. Край віконця зачисть напівкруглим надфілем, гострі ребра притупи: птахи чіпляються за них лапками.'], checks: ['Скалок немає', 'Віконце гладеньке'] },
    { id: 'body', stage: 'Складання', title: 'Прикрути фронтони', text: ['Намасти торець дна водостійким клеєм D3. Пристав фронтон так, щоб низ був урівень, і притисни струбциною.', `Просвердли крізь фронтон три отвори 2 мм по середині товщини дна, вкрути шурупи 3 × ${SCREW} мм. Без отворів фанера розшарується. Так само другий фронтон.`], warn: DRILL, checks: ['Фронтони стоять прямо', 'Вістря шурупів не вийшли назовні'] },
    { id: 'lips', stage: 'Складання', title: 'Постав бортики', text: [`Приклей бортики на дно з двох відкритих боків, урівень із його краєм. Крізь фронтони закріпи кожен двома цвяшками 1,2 × 25 мм.`, `Перевір: між бортиком і дахом має лишитися хоча б 5 см, щоб синиця вільно залітала.`], checks: ['Бортики не хитаються', 'Зайвий клей витерто'], pause: 'До наступного уроку клей має висохнути.' },
    { id: 'roof', stage: 'Складання', title: 'Збери дах', text: [`Між вершинами фронтонів устав брусок ${RIDGE} × ${RIDGE} мм, ${m.inner} мм завдовжки. Прикрути його крізь фронтони по одному шурупу.`, `Поклади перший схил, край до вершини, виступ ${OUT} мм з обох боків. Закріпи двома шурупами в кожен фронтон. Потім другий схил, впритул до першого.`], checks: ['Дах виступає однаково', 'Шурупи потрапили в торець фронтону'], teacher: { text: 'Складання перевірено' } },
    { id: 'paint', stage: 'Оздоблення', title: 'Захисти від дощу', text: ['Щілину на конику закрий смугою руберойду або старої велокамери, приклей і притисни кнопками.', 'Пофарбуй дах і зовнішні стінки фасадною фарбою на водній основі, двічі. Торці фанери зафарбуй найретельніше: крізь них заходить вода. Усередині й бортики не фарбуй, там їдять.'], checks: ['Усі торці зафарбовано', 'Усередині чисте дерево'], pause: 'Вивішуй, коли фарба повністю висохне й перестане пахнути.' },
    { id: 'hang', stage: 'Оздоблення', title: 'Повісь і насип корму', text: ['Просвердли крізь щілину коника два отвори 2 мм у брусок, вкрути гачки-кільця й прив’яжи мотузку. Посмикай: годівничка має триматися міцно.', 'Повісь на висоті 1,5–2 м, подалі від місць, де може сховатися кіт. Насип несмаженого й несолоного насіння соняшника, проса або вівса. Шматочок несолоного сала повісь окремо.', 'Хліба, солоного й смаженого птахам не давай. Раз на тиждень вимітай старий корм і лушпиння. Почав годувати взимку? Не кидай до весни.'], checks: ['Годівничка висить рівно', 'Корм несолоний і несмажений'], warn: 'На драбину без дорослого не лізь.' },
    { id: 'final', stage: 'Оздоблення', title: 'Оціни свою роботу', rating: true, checks: [], text: ['Полий дах водою зі склянки: усередині має лишитися сухо. Тоді постав собі бали. А наступного тижня запиши, хто прилітав. Оцінку ставить учитель.'] },
  ];
}

function drawing(cfg, width) {
  const { L, D, H, P } = cfg, m = marks(cfg), { peak, slope, cos, sin } = m, half = slope * cos + sin * P, left = 46, k = Math.min((width - left - 34) / (2 * half), 1.2), top = 26, x0 = left + half * k - L / 2 * k, y0 = top + (peak + P / cos) * k, at = ([u, v]) => [x0 + u * k, y0 - v * k];
  const pitch = (way) => { const b = [L / 2, peak], a = [L / 2 + way * slope * cos, peak - slope * sin], n = [way * sin * P, cos * P]; return contour([a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]].map(at)); };
  const front = name(4, 14, 'Спереду') + contour(gable(cfg, peak).map(at)) + contour(heart(cfg).map(at)) + pitch(-1) + pitch(1) + line(...at([0, P]), ...at([L, P]), 'hidden')
    + along(at([0, H])[1], y0, x0 - 16, x0 - 3, H) + along(at([0, peak])[1], y0, x0 + L * k + 20, x0 + L * k + 3, peak) + across(x0, x0 + L * k, y0 + 24, y0 + 3, L);
  const y1 = y0 + 76, q = Math.min((width - left - 34) / (D + 2 * OUT), 1.2), z = (v) => y1 + (peak + P / cos - v) * q, x = (v) => left + (v + OUT) * q, eave = peak - slope * sin;
  const side = name(4, y1 - 14, 'Збоку') + box(x(-OUT), z(peak + P * cos), (D + 2 * OUT) * q, (peak + P * cos - eave) * q) + box(x(0), z(0) - eave * q, P * q, eave * q) + box(x(D - P), z(0) - eave * q, P * q, eave * q) + box(x(P), z(P + LIP), m.inner * q, LIP * q) + box(x(P), z(P), m.inner * q, P * q)
    + across(x(0), x(D), z(0) + 24, z(0) + 3, D) + across(x(-OUT), x(D + OUT), z(0) + 48, z(0) + 3, m.roof) + along(z(P + LIP), z(P), left - 16, left + OUT * q, LIP);
  return plan(width, z(0) + 60, `Креслення годівнички: фронтон ${L} на ${peak} мм, глибина ${D} мм, дах ${m.roof} мм завдовжки`, front + side);
}

/** Верх фронтону з віконцем: половини досить, щоб перевести серце й кут схилу. */
function pattern(cfg) {
  const { L, H } = cfg, { peak, deg } = marks(cfg), ring = heart(cfg), low = Math.min(...ring.map((p) => p[1])) - 8, wide = Math.min(L, 180), edge = (L - wide) / 2, at = ([u, v]) => [u - edge + 1, peak - v + 1], cutAt = Math.max(H, 0) + (edge ? edge * (peak - H) / (L / 2) : 0);
  const shape = [[edge, low], [edge, cutAt], [L / 2, peak], [L - edge, cutAt], [L - edge, low]];
  return [sheet(wide + 2, dot(Math.round(peak - low + 2)), trace(shape.map(at), { close: false }) + trace(ring.map(at)) + trace([[L / 2, low], [L / 2, peak]].map(at), { close: false, width: .25, dash: '3 2' }) + `<text x="${wide / 2 + 1}" y="${(peak - low - 1).toFixed(1)}" font-size="4.4" text-anchor="middle">вершина фронтону, схил ${deg}°</text>`), ruler()];
}

export default {
  id: 'hodivnytsia', tech: ['stolyarna', 'lobzyk'], title: 'Годівничка для птахів', grade: '6–8 клас', material: 'вологостійка фанера',
  lead: 'Справжній дах і віконце-серце', about: 'Маленький будиночок із двосхилим дахом. Бортики не дають вітру здути корм, крізь отвори в дні стікає вода, а крізь віконце видно, коли час підсипати.',
  defaults: { L: 220, D: 200, H: 150, P: 10 },
  summary: (cfg) => `${cfg.L} × ${cfg.D} мм, заввишки ${marks(cfg).peak} мм, фанера ${cfg.P} мм`,
  sizesNote: 'Нахил даху рахується сам, приблизно 35°: сніг із нього з’їжджає.', sizes: [['L', 'Ширина фронтону'], ['D', 'Глибина'], ['H', 'Висота до схилу'], ['P', 'Товщина фанери']], choices: [],
  looks: [['parts', 'Деталі'], ['apart', 'З’єднання'], ['ready', 'Готова']], intro: ['parts', 'apart', 'ready'], cover: 'ready',
  scene, steps, drawing, pattern,
  parts: (cfg) => { const { L, P } = cfg, m = marks(cfg); return [{ name: 'Фронтон', count: 2, size: `${L} × ${m.peak} × ${P}` }, { name: 'Дно', count: 1, size: `${L} × ${m.inner} × ${P}` }, { name: 'Схил даху', count: 2, size: `${m.roof} × ${m.slope} × ${P}` }, { name: 'Бортик', count: 2, size: `${m.inner} × ${LIP} × ${P}` }, { name: 'Брусок коника', count: 1, size: `${m.inner} × ${RIDGE} × ${RIDGE}` }]; },
  kit: (cfg) => { const m = marks(cfg); return [
    ['Інструменти', ['олівець, лінійка, косинець, шило', 'ножівка з дрібним зубом, лобзик', 'струбцини, лещата', 'дриль, свердла 2, 4 і 5 мм', 'викрутка, молоток', 'брусок для шліфування, напівкруглий надфіль', 'пензель, захисні окуляри']],
    ['Матеріали', [`фанера вологостійка (ФСФ) ${cfg.P} мм: ${layout(cfg).size.join(' × ')}`, `брусок ${RIDGE} × ${RIDGE} мм, ${m.inner} мм`, `16 шурупів 3 × ${SCREW} мм, оцинкованих`, '8 цвяшків 1,2 × 25 мм', 'клей ПВА, клас D3', `смуга руберойду 60 × ${m.roof} мм`, 'фасадна фарба на водній основі', 'шліфувальний папір, зерно 120', '2 гачки-кільця, 1,5 м мотузки', 'корм для птахів']],
  ]; },
  validate({ L, D, H, P }) {
    if (!(L >= 180 && L <= 300)) return 'Фронтон має бути від 180 до 300 мм завширшки.';
    if (!(D >= 150 && D <= 300)) return 'Глибина має бути від 150 до 300 мм.';
    if (!(H >= 130 && H <= 220)) return 'Висота до схилу має бути від 130 до 220 мм: у нижчу птахам не залетіти.';
    if (!(P >= 8 && P <= 15)) return 'Фанера має бути від 8 до 15 мм: у торець тоншої шуруп не вкрутиш.';
    return '';
  },
  advice(cfg, students, spare) {
    const sets = students + spare, [a, b] = layout(cfg).size, m = marks(cfg);
    return { summary: `Фанери ${cfg.P} мм треба ${sets} заготовок ${a} × ${b} мм, це ${dot((a * b * sets / 1e6).toFixed(1))} м². Бруска ${RIDGE} × ${RIDGE} мм ${metres((m.inner + 5) * sets)} м, шурупів ${sets * 18}, гачків ${sets * 2}.`,
      prepare: ['Беріть вологостійку фанеру ФСФ. Звичайна за зиму розшарується. Годяться й дошки такої самої товщини.', 'Це велика робота, її зручно робити вдвох: один тримає, другий закручує.', 'Довгі різи заготовок можна зробити заздалегідь, тоді учні пиляють лише схили фронтонів і бортики.', 'Клей, фарба й мотузка мають витримувати мороз і вологу, дивіться на упаковку.', 'Домовтеся, хто підсипає корм на канікулах: птахи звикають до годівнички.', 'Восени й навесні годівнички мийте гарячою водою: крізь брудні передаються хвороби птахів.'] };
  },
  criteria: [
    ['Деталі', 'парні деталі однакові, кути прямі', 'одна деталь трохи більша', 'деталі різні, краї криві'],
    ['Складання', 'усе міцне, дах без щілин', 'є тонка щілина', 'хитається або дах протікає'],
    ['Віконце', 'лінії плавні, край гладенький', 'є нерівне місце', 'форма збита, є скалки'],
    ['Захист', 'торці й дах зафарбовано повністю', 'є пропуски', 'не пофарбовано'],
  ],
};
