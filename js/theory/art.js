// Дрібні деталі плоских малюнків для завдань «Спробуй». Аркуш 400 × 300, фон синій.

export const FONT = `FiraC,'Arial Narrow',sans-serif`;

export const words = (x, y, text, size = 18, anchor = 'middle', fill = '#fff') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" font-family="${FONT}" font-weight="700" font-size="${size}">${text}</text>`;
export const wood = (d, fill = '#f8d59c') => `<path d="${d}" fill="${fill}" stroke="#7a4c1c" stroke-width="1.6" stroke-linejoin="round" fill-rule="evenodd"/>`;
export const steel = (d) => `<path d="${d}" fill="#e2e8f0" stroke="#4b5a72" stroke-width="1.6" stroke-linejoin="round"/>`;
/** Стрілка від точки до точки. */
export function arrow([x0, y0], [x1, y1], { both = false, color = '#fff', width = 2.4 } = {}) {
  const t = Math.atan2(y1 - y0, x1 - x0), head = (x, y, a) => `M${x - 11 * Math.cos(a - .42)} ${y - 11 * Math.sin(a - .42)}L${x} ${y}L${x - 11 * Math.cos(a + .42)} ${y - 11 * Math.sin(a + .42)}`;
  return `<path d="M${x0} ${y0}L${x1} ${y1}${head(x1, y1, t)}${both ? head(x0, y0, t + Math.PI) : ''}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export const comma = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

/** Лінії й написи на грані дошки в об’ємній сцені. */
export const scratch = (path, stroke = '#22304a', width = 1.2, dash) => ({ path, stroke, width, dash });
