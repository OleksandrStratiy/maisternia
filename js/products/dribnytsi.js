// dribnytsi.js: дрібне спільне для виробів із паперу, тканини, шнура й дроту.

/** Останній крок: учень сам ставить собі бали. */
export const finish = (stage, text) => ({ id: 'final', stage, title: 'Оціни свою роботу', rating: true, checks: [], text: [`${text} Тоді постав собі бали й покажи роботу. Оцінку ставить учитель.`] });

/** Лінія, що повертається в початок. */
export const loop = (points) => [...points, points[0]];

/** Прямокутник із серединою нижнього краю в точці [u, v]. */
export const bar = (w, h, u = 0, v = 0) => [[u - w / 2, v], [u + w / 2, v], [u + w / 2, v + h], [u - w / 2, v + h]];

/** Ручний інструмент, що торкається точки p і йде в напрямку dir. parts: [[від, до, товщина, колір], …] у міліметрах. */
export const rod = (p, dir, parts) => ({ at, k, print }) => {
  const L = Math.hypot(...dir), on = (t) => at(p.map((v, i) => v + dir[i] / L * t)).map((v) => v.toFixed(1)).join(' ');
  const line = ([a, b, wide], color, more) => `<path d="M${on(a)}L${on(b)}" stroke="${color}" stroke-width="${(Math.max(wide * k, 1.4) + more).toFixed(1)}" stroke-linecap="round"/>`;
  return parts.map((part) => line(part, print ? '#000' : '#0e182d', 2)).join('') + parts.map((part) => line(part, print ? '#ddd' : part[3], 0)).join('');
};
export const KNIFE = [[0, 16, 2.4, '#dfe6ee'], [18, 92, 9, '#f2a93b']];
export const BONE = [[0, 78, 7, '#fff3d6']];             // кісточка для згинів
export const GLUE = [[0, 7, 6, '#fff'], [10, 62, 15, '#e2453a']];
export const TIP = [[0, 10, 3, '#dfe6ee'], [13, 78, 9, '#b4452f']];     // шило, ніж для тканини, маркер

/** Поставити інструмент у сцену. */
export function hold(s, p, dir, parts, id = 'tool') {
  const L = Math.hypot(...dir), far = Math.max(...parts.map((x) => x[1])) + 6, q = p.map((v, i) => v + dir[i] / L * far);
  return s.add(id, p.map((v, i) => Math.min(v, q[i]) + (i === 2 ? .05 : 0)), p.map((v, i) => Math.max(v, q[i])), 0, { framed: true, draw: rod(p, dir, parts) });
}

/** Металева лінійка на столі або на аркуші. */
export function steelRule(s, [x, y, z], long, along = 0) {
  const wide = 18, [w, d] = along ? [wide, long] : [long, wide], ticks = Array.from({ length: Math.floor(long / 10) + 1 }, (_, i) => (along ? [[x, y + i * 10], [x + (i % 5 ? 4 : 7), y + i * 10]] : [[x + i * 10, y + d], [x + i * 10, y + d - (i % 5 ? 4 : 7)]]));
  return s.slab('rule', [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], z, z + 1, 2, { mat: 'steel', over: ticks.map((path) => ({ path: path.map((p) => [...p, z + 1]), stroke: '#56647b', width: .6 })) });
}

/** Довжина ламаної. */
export const lengthOf = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, n) => v - points[i][n])), 0);
