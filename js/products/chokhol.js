// Виріб «Чохол або пенал»: одна смуга тканини, складена втричі, з клапаном на ґудзику. Фетр або старі джинси.
//
//   W, H, T — річ, яку носитимуть у чохлі: ширина, висота, товщина
// Смуга: задня й передня стінки по h, далі клапан F із заокругленими кутами.

import { createScene } from '../iso.js';
import { withDesigns, together } from './designs.js';
import { cylinder, needle, scissors } from '../draw.js';
import { bar, finish, loop } from './dribnytsi.js';
import { across, along, contour, line, name, plan } from './plan.js';
import { arc, disc, dot, rect } from './shapes.js';
import { ruler, sheet, trace } from './shablon.js';

const F = 55, SEAM = 5, R = 16;          // клапан, шов від краю, заокруглення
const star = (r, u, v) => Array.from({ length: 10 }, (_, i) => { const t = (90 + i * 36) * Math.PI / 180, q = i % 2 ? r * .45 : r; return [u + q * Math.cos(t), v + q * Math.sin(t)]; });
const heart = (r, u, v) => [...arc(-.5, .3, .5, 200, 20, 8), ...arc(.5, .3, .5, 160, -20, 8), [0, -.9]].map(([x, y]) => [u + x * r, v + y * r]);

const designs = [
  { id: 'fetr', title: 'Фетровий', facts: 'М’який, краї не сиплються', mat: 'grey', patch: 'red', thread: '#fffaf0', shape: heart, about: 'Фетр не сиплеться, тому шов іде просто по краю, а вивертати нічого не треба. Найпростіше для першого разу.', cloth: 'фетр 2–3 мм', sew: 'петельним швом', edge: 'Краї фетру не обробляй: він не сиплеться.' },
  { id: 'dzhyns', title: 'Джинсовий', facts: 'Друге життя старих джинсів', mat: 'denim', patch: 'yellow', thread: '#f2a93b', shape: star, about: 'Чохол зі штанини старих джинсів і помаранчева строчка, як на справжніх. Краї спершу обметують, щоб не розсипалися.', cloth: 'джинсова тканина, штанина старих джинсів', sew: 'швом «назад голкою» помаранчевою ниткою', edge: 'Джинс сиплеться: обметай усі краї або підігни на 5 мм і проший.' },
];
const model = ({ W, H, T }) => { const w = W + T + 2 * SEAM + 4, h = H + Math.round(T / 2) + 4; return { w, h, l: 2 * h + F }; };
/** Смуга: v = 0 — вільний край передньої стінки, v = l — кінець клапана. */
const strip = ({ w, l }) => [[0, 0], [w, 0], ...arc(w - R, l - R, R, 0, 90, 7), ...arc(R, l - R, R, 90, 180, 7)];
const spots = ({ w, h, l }) => ({ slit: [w / 2, l - 15], button: [w / 2, h - (F - 15)], patch: [w / 2, h * .38] });

function scene(design, name, cfg) {
  const m = model(cfg), { w, h, l } = m, p = spots(m), s = createScene(), Z = 2.4, fat = cfg.T + 4, at = ([u, v]) => [u, l - v];
  // Передню стінку загнуть угору, тому на плоскій смузі вона лежить догори дриґом
  const face = ([u, v]) => at([w - u, h - v]);
  const sewn = (path, z, width = 1.1) => ({ path: path.map((q) => [...q, z]), stroke: design.thread, width, dash: [4.5, 3] });
  const mark = (path, z = Z) => ({ path: path.map((q) => [...q, z]), stroke: design.mat === 'denim' ? '#fff' : '#22304a', width: 1, dash: [6, 4] });
  const slit = (z) => ({ path: [[p.slit[0] - 9, p.slit[1]], [p.slit[0] + 9, p.slit[1]]].map((q) => [...at(q), z]), stroke: '#0e182d', width: 1.6 });
  const button = ([x, y], z, axis = 2) => (axis === 2 ? s.add('button', [x - 8, y - 8, z], [x + 8, y + 8, z + 3], 0, { framed: true, draw: cylinder([x, y], z, z + 3, 8, ['#fff3d6', '#c9a878', '#ffe9c0', '#6b4a1e']) }) : s.slab('button', disc(x, y, 8, 20), z, z + 3, 1, { mat: 'cream', over: [[-2.4, 0], [2.4, 0]].map(([a]) => ({ path: disc(x + a, y, 1.2, 8).map(([u, v]) => [u, z + 3, v]), fill: '#4f321d' })) }));
  const cloth = (over = [], extra = {}) => s.slab('cloth', strip(m).map(at), 0, Z, 2, { mat: design.mat, over, ...extra });
  const patch = (z, put = face) => s.slab('patch', design.shape(w * .17, ...p.patch).map(put), z, z + 1.4, 2, { mat: design.patch });
  /** Зшитий чохол стоїть. open — клапан піднято, inside — телефон виглядає. */
  const standing = ({ open = false, inside = 0 } = {}) => {
    if (inside) { s.slab('thing', bar(cfg.W, cfg.H, w / 2, inside), fat * .32, fat * .32 + Math.max(4, cfg.T * .7), 1, { mat: 'coal' }); }
    s.slab('back', open ? [[0, 0], [w, 0], [w, h], ...arc(w - R, h + F - R, R, 0, 90, 7), ...arc(R, h + F - R, R, 90, 180, 7), [0, h]] : rect(w, h), 0, Z, 1, { mat: design.mat });
    s.slab('front', rect(w, h), fat, fat + Z, 1, { mat: design.mat, over: [SEAM, w - SEAM].map((x) => ({ path: [[x, fat + Z, 2], [x, fat + Z, h - 2]], stroke: design.thread, width: 1.2, dash: [4.5, 3] })) });
    s.slab('sides', [[0, 0], [1.5, 0], [1.5, h], [0, h]], Z, fat, 1, { mat: design.mat }); s.slab('side2', [[w - 1.5, 0], [w, 0], [w, h], [w - 1.5, h]], Z, fat, 1, { mat: design.mat });
    s.slab('patch', design.shape(w * .17, ...p.patch), fat + Z, fat + Z + 1.4, 1, { mat: design.patch });
    if (!open) { s.add('top', [0, 0, h], [w, fat + Z, h + Z], 0, { mat: design.mat }); s.slab('flap', [[0, h + Z], [0, h - F + R], ...arc(R, h - F + R, R, 180, 270, 7), ...arc(w - R, h - F + R, R, 270, 360, 7), [w, h + Z]], fat + Z + .1, fat + 2 * Z, 1, { mat: design.mat, over: [{ path: [[4, h - 2], [4, h - F + R], ...arc(R, h - F + R, R - 4, 180, 270, 6), ...arc(w - R, h - F + R, R - 4, 270, 360, 6), [w - 4, h - 2]].map(([u, v]) => [u, fat + 2 * Z, v]), stroke: design.thread, width: 1.1, dash: [4.5, 3] }] }); }
    button(p.button, open ? fat + Z : fat + 2 * Z, 1);
  };
  const folds = [mark([at([0, h]), at([w, h])]), mark([at([0, 2 * h]), at([w, 2 * h])])];
  const draw = {
    parts() {
      cloth([...folds, slit(Z)]); s.slab('patch', design.shape(w * .17, w + 40, l * .5).map(at), 0, 1.4, 2, { mat: design.patch }); button([w + 40, l * .72], 0);
      s.dims.push({ from: [0, l, 0], to: [w, l, 0], out: [0, 1, 0], text: w }, { from: [0, l, 0], to: [0, 0, 0], out: [-1, 0, 0], text: l });
      s.label([...at([w * .8, 2 * h]), Z], [2.4, -2], 'звідси|клапан'); s.pad = [1.6, 1.4, 2.6, 2.6]; s.alt = 'Викроєна смуга з двома згинами, аплікація й ґудзик';
    },
    ready() { standing(); s.alt = `Готовий чохол: ${design.title.toLowerCase()}, клапан застебнуто на ґудзик`; },
    cut() { cloth([...folds]); const q = [...at([w, l * .4]), Z]; s.add('scissors', q, [q[0] + 90, q[1] + 90, 20], 0, { framed: true, draw: scissors(q, [.35, 1, .1]) }); s.pad = [1.4, 1.8, 1.4, 1.4]; s.alt = 'Смугу з заокругленим клапаном викроюють ножицями'; },
    patch() { cloth(folds); const shape = design.shape(w * .17 - 2, ...p.patch); patch(Z); s.items.at(-1).over = [sewn(loop(shape).map(face), Z + 1.5, .9)]; const q = [...face(shape[4]), Z + 2]; s.add('needle', q, [q[0] + 40, q[1] + 14, 44], 0, { framed: true, draw: needle(q, [.5, .1, .7], [[q[0] + 34, q[1] + 22, 14], [q[0] + 10, q[1] + 12, 5], q], design.thread) }); s.label([...at([w * .2, h]), Z], [-2.4, -2], 'згин: дно'); s.pad = [1.6, 1.6, 1.4, 2]; s.alt = 'На передню стінку, ближче до дна, нашивають аплікацію'; },
    slit() { cloth([...folds, slit(Z)]); patch(Z); button(face(p.button), Z); s.label([...at(p.slit), Z], [2.6, -2.6], 'проріз на 2 мм|довший за ґудзик'); s.label([...face(p.button), Z + 3], [3, 2], 'ґудзик'); s.pad = [2.4, 3, 1.4, 1.4]; s.alt = 'У клапані зроблено проріз, на передній стінці пришито ґудзик'; },
    sides() {
      const body = [[0, 0], [w, 0], ...arc(w - R, h + F - R, R, 0, 90, 7), ...arc(R, h + F - R, R, 90, 180, 7)].map(([u, v]) => [u, h + F - v]);
      s.slab('back', body, 0, Z, 2, { mat: design.mat }); const y = h + F;
      s.slab('front', rect(w, h).map(([u, v]) => [u, y - v]), Z + .2, 2 * Z, 2, { mat: design.mat, over: [sewn([[SEAM, y - 2], [SEAM, y - h + 2]], 2 * Z), sewn([[w - SEAM, y - 2], [w - SEAM, y - h * .55]], 2 * Z)] });
      s.slab('patch', design.shape(w * .17, ...p.patch).map(([u, v]) => [u, y - v]), 2 * Z, 2 * Z + 1.4, 2, { mat: design.patch }); button([p.button[0], y - p.button[1]], 2 * Z);
      const q = [w - SEAM, y - h * .55, 2 * Z + 1]; s.add('needle', q, [q[0] + 40, q[1] + 14, 44], 0, { framed: true, draw: needle(q, [.5, .1, .7], [[q[0] + 34, q[1] + 26, 14], [q[0] + 8, q[1] + 16, 6], [q[0], q[1] + 6, 5]], design.thread) });
      s.label([SEAM, y - h * .5, 5], [-2.4, 1], 'шов|5 мм'); s.label([w * .5, y, 3], [-1, 3], 'згин'); s.pad = [1.4, 2, 2.4, 2.6]; s.alt = 'Передню стінку загнуто вгору, боки зшивають знизу догори';
    },
    trial() { standing({ open: true, inside: h * .45 }); s.arrows.push({ path: [[w + 16, fat, h * 1.5], [w + 16, fat, h * 1.1]] }); s.pad = [1.4, 1.6, 1.4, 1.4]; s.alt = 'Телефон вставляють у зшитий чохол, клапан відкрито'; },
  };
  (draw[name] || draw.ready)();
  return s;
}

const steps = (design) => (cfg) => {
  const { w, h, l } = model(cfg);
  return [
    { id: 'cut', stage: 'Крій', title: 'Викрой смугу', text: [`Виміряй свою річ і звір із карткою: тут чохол для ${cfg.W} × ${cfg.H} × ${cfg.T} мм. Накресли смугу ${w} × ${l} мм. Від одного краю відклади ${h} мм і ще ${h} мм: це згини.`, `Решта ${F} мм — клапан, його кути заокругли за шаблоном. ${design.edge}`], warn: 'Ножиці передавай кільцями вперед.', checks: ['Смуга однакової ширини по всій довжині', 'Згини позначено'], teacher: { text: 'Крій перевірено' } },
    { id: 'patch', stage: 'Оздоблення', title: 'Приший аплікацію', text: ['Поки чохол плаский, нашити щось найлегше. Виріж фігуру за шаблоном або придумай свою й поклади на передню стінку, верхом від згину дна.', 'Приший швом «уперед голкою» за 2 мм від краю. Вузлик ховай зі споду.'], checks: ['Аплікація рівно посередині', 'Стібки однакові'] },
    { id: 'slit', stage: 'Оздоблення', title: 'Проріж петлю, приший ґудзик', text: ['Проріз роби за 15 мм від краю клапана, на 2 мм довший за ґудзик. Склади клапан навпіл і надріж ножицями від згину.', design.id === 'dzhyns' ? 'Обметай проріз петельним швом, інакше він розлізеться. Склади чохол, крізь петлю познач місце ґудзика й приший його на ніжці.' : 'Склади чохол, крізь петлю познач місце ґудзика й приший його: чотири-п’ять стібків, наприкінці обмотай нитку під ґудзиком.'], checks: ['Ґудзик проходить у петлю', 'Ґудзик тримається міцно'] },
    { id: 'sides', stage: 'Складання', title: 'Зший боки', text: [`Загни передню стінку вгору по першому згину, аплікацією назовні. Сколи й зший боки ${design.sew} за ${SEAM} мм від краю, від дна догори.`, 'На початку й біля верху зроби по три стібки на місці: там чохол тягнуть найдужче. Потім тим самим швом обшив край клапана.'], warn: 'Голку, коли не шиєш, встромляй у подушечку.', checks: ['Верхні кути збіглися', 'Шов без пропусків', 'Голки й шпильки пораховано'], teacher: { text: 'Шви перевірено' } },
    { id: 'trial', stage: 'Складання', title: 'Приміряй', text: ['Встав річ у чохол. Вона має заходити з легким зусиллям і не випадати, якщо перевернути закритий чохол над столом.', 'Затісно? Розпори один бік і проший ближче до краю. Завільно — проший ще раз на 2–3 мм далі.'], checks: ['Річ заходить і виходить', 'Клапан застібається без натягу'] },
    finish('Складання', 'Обережно потягни за боки й клапан: шви не мають розходитися.'),
  ];
};

function drawing(cfg, width) {
  const m = model(cfg), { w, h, l } = m, p = spots(m), left = 50, k = Math.min((width - left - 60) / w, 1), top = 26, x = (u) => left + u * k, y = (v) => top + (l - v) * k;
  return plan(width, y(0) + 36, `Крій чохла: смуга ${w} на ${l} мм`, contour(strip(m).map(([u, v]) => [x(u), y(v)])) + [h, 2 * h].map((v) => line(x(0), y(v), x(w), y(v), 'hidden')).join('') + [SEAM, w - SEAM].map((u) => line(x(u), y(0), x(u), y(2 * h), 'dim')).join('') + line(x(p.slit[0] - 9), y(p.slit[1]), x(p.slit[0] + 9), y(p.slit[1]), 'cut') + `<circle cx="${x(p.button[0])}" cy="${y(h - p.button[1])}" r="${8 * k}" fill="none" stroke="var(--ink)" stroke-width="1.6"/>`
    + name(x(w * .5) - 22, y(l - F * .75), 'клапан') + name(x(w * .5) - 16, y(1.5 * h), 'зад') + name(x(w * .5) - 22, y(h * .55), 'перед') + along(y(l), y(2 * h), x(w) + 22, x(w) + 3, F) + along(y(2 * h), y(h), x(w) + 22, x(w) + 3, h) + along(y(h), y(0), x(w) + 22, x(w) + 3, h) + along(y(l), y(0), left - 22, left - 3, l) + across(x(0), x(w), y(0) + 22, y(0) + 3, w));
}

function pattern(design, cfg) {
  const m = model(cfg), { w, l, h } = m, p = spots(m), show = F + 14, at = ([u, v]) => [u + 1, l - v + 1], cut = strip(m).slice(2), low = l - show;
  const mark = trace([[p.slit[0] - 9, p.slit[1]], [p.slit[0] + 9, p.slit[1]]].map(at), { close: false }), fold = trace([[0, 2 * h], [w, 2 * h]].map(at), { close: false, width: .3, dash: '2 1.5' }), shape = design.shape(w * .17, w * .2, w * .2);
  return [sheet(w + 2, show + 3, trace([[w, low], ...cut, [0, low]].map(at)) + mark + fold + `<text x="${w / 2}" y="${F - 16}" font-size="4.6" text-anchor="middle">клапан, далі смуга ${w} мм</text>`), sheet(Math.ceil(w * .4), Math.ceil(w * .4), trace(shape.map(([u, v]) => [u, w * .4 - v]))), ruler()];
}

const build = (d) => ({
  id: d.id, title: d.title, facts: () => d.facts, about: d.about, steps: steps(d), scene: (name, cfg) => scene(d, name, cfg),
  parts: (cfg) => { const m = model(cfg); return [{ name: 'Смуга', count: 1, size: `${m.w} × ${m.l}` }]; },
  kit: (cfg) => { const m = model(cfg); return [['Інструменти', ['ножиці для тканини, лінійка, крейда', 'голка, шпильки, подушечка']], ['Матеріали', ['надрукований шаблон клапана', `${d.cloth}: ${m.w + 10} × ${m.l + 10} мм`, 'клаптик іншого кольору на аплікацію', 'ґудзик 15–16 мм', d.id === 'dzhyns' ? 'міцна помаранчева нитка' : 'нитки муліне']]]; },
  drawing, pattern: (cfg) => pattern(d, cfg),
  advice: (cfg, sets) => { const m = model(cfg); return { summary: `Смуг ${m.w + 10} × ${m.l + 10} мм треба ${sets}, це ${dot(Math.ceil((m.w + 10) * (m.l + 10) * sets / 1e5) / 10)} м² тканини. Ґудзиків 15–16 мм ${sets}.`, prepare: ['Попросіть учнів наперед виміряти свою річ: телефон, окуляри чи олівці. Розміри на картці спільні для класу, свої можна підставити в ту саму формулу.', 'Для пенала на олівці впишіть висоту 190 мм, ширину 70 мм, товщину 20 мм.', d.id === 'dzhyns' ? 'З однієї штанини виходить 3–4 чохли. Грубі шви джинсів обходьте.' : 'Тонкий фетр 1 мм зам’який: беріть 2–3 мм або складайте вдвоє.', 'Порахуйте голки й шпильки на початку та наприкінці уроку.'] }; },
});
const ready = designs.map(build);

export default withDesigns(ready, {
  id: 'chokhol', tech: ['shyttia'], title: 'Чохол або пенал', grade: '5–7 клас', material: 'фетр або старі джинси',
  theory: { cut: 'rozmichannia', patch: 'shvy', sides: 'shvy' },
  about: 'Чохол точно під твою річ: телефон, окуляри чи олівці. Одна смуга, два шви й клапан на ґудзику.',
  defaults: { design: '', W: 75, H: 160, T: 9 },
  summary: ({ design, W, H, T }) => `${design ? `усі шиють: ${ready.find((d) => d.id === design)?.title.toLowerCase()}` : 'тканину учні вибирають самі'}, для речі ${W} × ${H} × ${T} мм`,
  sizesNote: 'Впишіть розміри речі, а не чохла: запас на товщину й шви додасться сам.', sizes: [['W', 'Ширина речі'], ['H', 'Висота речі'], ['T', 'Товщина речі']], choices: [],
  looks: [['parts', 'Крій'], ['sides', 'Шви'], ['ready', 'Готовий']], intro: ['parts', 'sides', 'ready'],
  cover: (cfg) => { const g = cfg.W * 1.5, s = together([[ready[0].scene('ready', cfg), 0, 0], [ready[1].scene('trial', cfg), g, -g * .5]]); s.arrows = []; s.alt = 'Два чохли: фетровий із серцем і джинсовий із зіркою, з нього виглядає телефон'; return s; },
  validate: ({ W, H, T }) => (!(W >= 50 && W <= 110) ? 'Ширина речі має бути від 50 до 110 мм.' : !(H >= 100 && H <= 210) ? 'Висота речі має бути від 100 до 210 мм.' : !(T >= 5 && T <= 25) ? 'Товщина має бути від 5 до 25 мм.' : ''),
  criteria: [
    ['Крій', 'краї рівні, клапан симетричний', 'одна сторона трохи крива', 'смуга перекошена'],
    ['Шви', 'стібки однакові, є закріпки', 'стібки різні', 'шов розходиться'],
    ['Застібка', 'застібається легко й тримає', 'петля трохи тісна', 'не застібається'],
    ['Оздоблення', 'охайне, на своєму місці', 'трохи зсунуте', 'відстає'],
  ],
});
