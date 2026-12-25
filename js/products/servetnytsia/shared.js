// shared.js: спільне для дизайнів серветниці: стос серветок, дві стінки на основі, кроки, які повторюються.

import { rag, screw, vise } from '../tools.js';
import { put, rect } from '../shapes.js';

export const KERF = 3;           // скільки деревини забирає пропил
export const OILED = { mat: 'lac', bevel: 2 };
export const pencil = { kind: 'pencil', width: 2.2 };
const SINK = { r: 4.4, depth: 1.6, wall: '#c28b4d', floor: '#96602a' };       // заглибина під головку шурупа

export const metres = (mm) => (Math.ceil(mm / 100) / 10).toFixed(1).replace('.', ',');

/** Рядок у матеріалах: під яку серветку все пораховано. */
export const trial = ({ N }) => `серветки, складені ${N} × ${N} мм`;

/** Стос серветок. Кут, ближчий до нуля, у точці [x, y, z], N — сторона серветки. */
export function napkins(s, [x, y, z], N, thick) {
  [3, 1, 2, .5, 0].forEach((low, i) => s.add(`nap${i}`, [x + low, y + i * thick / 5, z], [x + N - low, y + (i + 1) * thick / 5, z + N - low], 0, {
    mat: 'white', decals: i < 4 ? [] : [[20, 15], [12, 10]].map(([a, b]) => ({ face: 1, rel: true, a: [0, 0, N - a], b: [N, 0, N - b], fill: '#a9c1f0' })),
  }));
}

/** Напис олівцем посередині видимого боку. */
export function write(item, lines, size = 26, share = .84) {
  const face = item.axis || 2, at = item.a.map((v, i) => (v + item.b[i]) / 2);
  at[face] = item.b[face];
  item.notes.push({ face, at, lines: [].concat(lines), size, width: (item.b[0] - item.a[0]) * share });
}

/**
 * «Дві стінки» і «Яблуко» влаштовано однаково: дві стінки стоять на основі, шурупи йдуть знизу.
 * m: { L, D, t } — основа; { w, h, shape } — стінка, shape потрібен, коли вона не прямокутна;
 *    my — від краю основи до стінки; holes — отвори в основі; screw — довжина шурупа
 */
export function standing(s, m) {
  const { L, D, t, w, h, shape, my, holes, screw: long } = m;

  /** z — висота нижнього краю, y — дальній бік. flip — догори низом. */
  const wall = (id, y, z, look, { flip, ...extra } = {}) => (shape
    ? s.slab(id, put(flip ? shape.map(([u, v]) => [u, h - v]) : shape, [L / 2, z]), y, y + t, 1, { ...look, grain: 0, ...extra })
    : s.add(id, [(L - w) / 2, y, z], [(L + w) / 2, y + t, z + h], 0, { ...look, ...extra }));

  /** drilled — номери готових отворів. */
  const base = (y, z, look, { drilled = [], ...extra } = {}) => {
    const made = drilled.flatMap((n) => { const at = [holes[n][0], holes[n][1] + (shape ? y : 0)]; return [{ face: 2, at, ...SINK }, { face: 2, at, r: m.hole / 2, depth: t }]; });
    return shape ? s.slab('base', put(rect(L, D), [0, y]), z, z + t, 2, { ...look, grain: 0, holes: made, ...extra })
      : s.add('base', [0, y, z], [L, y + D, z + t], 0, { ...look, holes: made, ...extra });
  };

  /** Серветниця на висоті z, стінки підняті над основою на up. */
  const whole = (look, { z = 0, up = 0 } = {}) => {
    base(0, z, look);
    wall('back', my, z + t + up, look);
    wall('front', D - my - t, z + t + up, look);
  };

  return {
    wall, base, whole,
    /** Шурупи під основою, вістрям угору. */
    below: (z) => holes.forEach((at, i) => screw(s, `screw${i}`, at, z, long, true)),

    /** Стінка в лещатах нижнім краєм догори, над нею основа, у неї йдуть два шурупи. */
    join(raw, glue) {
      const lift = D / 2 + 14, z = h + lift, mid = L / 2, near = holes.map((_, i) => i).filter((i) => holes[i][1] < D / 2);
      wall('front', 0, 0, raw, { flip: true, ...glue(h) });
      vise(s, mid - 58, mid + 58, 0, t, h * .42);
      base(-my, z, raw, { drilled: [0, 1, 2, 3], fly: true });
      near.forEach((n, i) => {
        const [x, y] = [holes[n][0], holes[n][1] - my], from = z + t + 12;
        screw(s, `screw${n}`, [x, y], from, long);
        s.arrows.push({ path: [[x + 13, y - 13, from + long], [x + 13, y - 13, from + 6]], width: 2.4 });
        if (i) s.label([x, y, from + long], [1.6, -1.6], `шуруп ${m.thread} × ${long}`);
      });
      s.label([holes[1][0] + 8, t / 2, h], [3.6, 2.4], 'клей');
      s.label([mid + 58, t + 10, h * .3], [1.6, 2.6], 'лещата|через дощечки');
      s.ground = -14;
      s.pad = [2.2, 3.4, 2.2, 1.2];
    },

    /** Готову серветницю протирають олією, side — де на передній стінці лежить ганчірка, від середини. */
    oil(look, side) {
      const x = L / 2 + side;
      whole(look);
      rag(s, x, t + h, D - my, D - my - t - 9);
      s.label([x + 10, D - my - 6, t + h + 14], [1.4, -1.8], 'ганчірка|з олією');
      s.label([L / 2 + w * .32, my + t, t + h * .8], [3.6, -1.4], 'усередині|теж');
      s.pad = [2.6, 2.6, 1.4, 1.4];
      s.alt = 'Складену серветницю протирають ганчіркою з олією';
    },
  };
}

// ------------------------------------------------------------------- кроки ---

export const SAW = 'Вільну руку тримай далі від полотна. Тирсу змітай щіткою, не здувай.';
export const DRILL = 'Надягни окуляри, застебни рукави, сховай волосся. Рукавиць не надягай: свердло може їх намотати. Деталь у руці не тримай.';
export const DRY = 'Наступний крок буде на іншому уроці, коли клей висохне.';
export const CLAMP = 'Притисни заготовку струбциною так, щоб лінія була біля самого краю верстака. Пиляй поруч із лінією, з боку обрізка: лінія має лишитися на деталі.';

/** Останні кроки в усіх дизайнів однакові. first — що зробити до олії. */
export const oilStep = (first) => ({
  id: 'oil', stage: 'Складання', title: 'Покрий олією',
  text: [
    first,
    'Змети пил. Ганчіркою нанеси тонкий шар уздовж волокон, а за 10 хвилин зітри зайве сухою. Усередину проштовхни ганчірку паличкою.',
  ],
  warn: 'Ганчірку з олією не бгай і не кидай у смітник, вона може загорітися сама. Віддай її вчителю.',
  checks: ['Покрито всі боки, і внутрішні теж', 'Зайве зітерто, блискучих плям немає'],
  pause: 'Серветки постав, коли олія висохне, інакше на них будуть плями.',
});
export const finalStep = {
  id: 'final', stage: 'Складання', title: 'Оціни свою роботу', rating: true, checks: [],
  text: ['Постав стос серветок і спробуй узяти одну однією рукою. Тоді постав собі бали й покажи серветницю. Оцінку ставить учитель.'],
};

export const RAGS = 'Ганчірки з лляною олією розкладіть сушитися поодинці надворі або залийте водою: зібгані вони можуть зайнятися.';
