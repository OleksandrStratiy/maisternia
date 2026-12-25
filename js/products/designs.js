// designs.js: один виріб, кілька дизайнів зі спільними розмірами.
//
// Дизайн влаштовано так само, як і виріб, лише без розмірів і критеріїв, вони спільні:
//   { id, title, facts, about, scene, steps, parts, kit, drawing, pattern, advice }
//     facts   — кілька слів під назвою, коли вибирають
//     pattern — шаблони в натуральну величину, їх друкуємо останньою сторінкою картки
//     advice(cfg, sets) — заготовки на стільки комплектів
// Який дизайн показувати, каже cfg.design. Порожньо — його ще не вибрано.

import { createScene } from '../iso.js';

/** Розміри разом із дизайном: для всього класу його вибрав учитель, а якщо ні, діє вибір учня. */
export const dressed = (item, sizes, picked) => (item.designs
  ? { ...sizes, design: [sizes.design, picked].find((id) => item.designs.some((d) => d.id === id)) || '' } : sizes);

/** Вибраний дизайн. Нічого, коли ще не вибрано або коли дизайнів виріб не має. */
export const designOf = (item, sizes) => item.designs?.find((d) => d.id === sizes.design);

/** cover(cfg) — малюнок, доки дизайн не вибрано. */
export function withDesigns(designs, { cover, ...common }) {
  const of = (cfg) => designs.find((d) => d.id === cfg.design) || designs[0];
  const pass = (name) => [name, (cfg) => of(cfg)[name]?.(cfg)];
  return {
    ...common, designs,
    cover: 'cover',
    scene: (name, cfg) => (name === 'cover' && !cfg.design ? cover(cfg) : of(cfg).scene(name.split('-').at(-1), cfg)),
    // Кроки в кожного дизайну названо по-своєму (stinky-mark, yabluko-mark): хто змінив дизайн, чужих позначок не бачить
    steps: (cfg) => of(cfg).steps(cfg).map((step) => ({ ...step, id: `${of(cfg).id}-${step.id}` })),
    drawing: (cfg, width) => of(cfg).drawing(cfg, width),
    advice: (cfg, students, spare) => of(cfg).advice(cfg, students + spare),
    ...Object.fromEntries(['parts', 'kit', 'pattern'].map(pass)),
  };
}

/** Кілька сцен на одному столі: [[сцена, x, y], …]. */
export function together(list) {
  const all = createScene();
  list.forEach(([scene, dx, dy], n) => {
    const move = (p) => p.map((v, i) => v + ([dx, dy][i] || 0)), along = (p, axis) => [p[0] + dx, p[1] + (axis === 2 ? dy : 0)];
    for (const { draw, shape, holes, over, cuts, cast, ...item } of scene.items) {
      all.items.push({
        ...item, id: `${item.id}-${n}`, a: move(item.a), b: move(item.b),
        holes: shape ? holes.map((h) => ({ ...h, at: along(h.at, item.axis) })) : holes,
        ...(shape && { shape: shape.map((p) => along(p, item.axis)), over: over?.map((m) => ({ ...m, path: m.path.map(move) })), cuts: cuts?.map((cut) => cut.map((p) => along(p, item.axis))) }),
        ...(cast && { cast: cast.map(move) }),
        ...(draw && { draw: (tools) => draw({ ...tools, at: (p) => tools.at(move(p)) }) }),
      });
    }
  });
  return all;
}
