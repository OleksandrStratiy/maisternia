// shapes.js: обриси деталей і дрібна арифметика, спільні для різних виробів.
// Обрис — це список точок [u, v]. Його малюють scene.slab() у js/iso.js і contour() у plan.js.

export const five = (v) => Math.max(5, Math.round(v / 5) * 5);
export const rad = (deg) => deg * Math.PI / 180;
export const dot = (v) => String(v).replace('.', ',');
/** Найменший розмір із тих, що продають, не менший за least. */
export const nearest = (list, least) => list.find((v) => v >= least) || list.at(-1);

export const arc = (x, y, r, from, to, n = 9) => Array.from({ length: n + 1 }, (_, i) => {
  const t = rad(from + (to - from) * i / n);
  return [x + r * Math.cos(t), y + r * Math.sin(t)];
});
export const disc = (x, y, r, n = 22) => arc(x, y, r, 0, 360 * (1 - 1 / n), n - 1);
export const rect = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
/** Точка на відрізку від a до b, t від 0 до 1. */
export const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Поворот на turn градусів і зсув у точку pin. */
export const put = (shape, [x, y], turn = 0) => {
  const c = Math.cos(rad(turn)), s = Math.sin(rad(turn));
  return shape.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
};
/** Плавна лінія через точки, n відрізків між сусідніми. */
export const curve = (points, n = 4) => [points[0], ...points.slice(1).flatMap((p2, i) => {
  const p1 = points[i], p0 = points[i - 1] || p1, p3 = points[i + 2] || p2;
  return Array.from({ length: n }, (_, k) => {
    const t = (k + 1) / n;
    return p1.map((_, j) => ((2 * p1[j]) + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t ** 2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3) / 2);
  });
})];
