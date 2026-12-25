// plan.js: лінії, розміри й підписи для креслень на вкладці «Креслення». Координати вже в пікселях.

export const SIZE = 15;          // кегль цифр
const FONT = `font-family="FiraC,'Arial Narrow',sans-serif"`;

export const box = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;

/** Деталь довільного обрису. */
export const contour = (points) => `<path d="M${points.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>`;

/** kind: edge — контур, hidden — невидимий контур, dim — розмірна, cut — розріз. */
export function line(xa, ya, xb, yb, kind = 'edge') {
  const [color, thick] = { edge: ['ink', 2], hidden: ['ink', 1], dim: ['mute', 1], cut: ['cut', 2.6] }[kind];
  return `<path d="M${xa} ${ya}L${xb} ${yb}" stroke="var(--${color})" stroke-width="${thick}"${kind === 'hidden' ? ' stroke-dasharray="6 4"' : ''}/>`;
}

export const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--ink)" stroke-width="2"/>`
  + `<path d="M${x - r - 5} ${y}H${x + r + 5}M${x} ${y - r - 5}V${y + r + 5}" stroke="var(--mute)" stroke-width="1"/>`;

const number = (x, y, value, extra = '', color = 'ink') =>
  `<text x="${x}" y="${y}" fill="var(--${color})" font-size="${SIZE}" font-weight="700" text-anchor="middle" ${extra}>${value}</text>`;
const tip = (x, y, deg) => `<path d="M0 0L-8 3L-8 -3Z" fill="var(--mute)" transform="translate(${x} ${y}) rotate(${deg})"/>`;
const NARROW = 34;               // у вужчий проміжок стрілки з цифрою не влазять, ставимо їх зовні

/** Розмір між a і b уздовж x на висоті y. from — звідки йдуть виносні лінії. */
export function across(a, b, y, from, value) {
  const rays = line(a, from, a, y + 5, 'dim') + line(b, from, b, y + 5, 'dim');
  if (b - a >= NARROW) return rays + line(a, y, b, y, 'dim') + tip(a, y, 180) + tip(b, y, 0) + number((a + b) / 2, y - 5, value);
  return rays + line(a - 14, y, b + 14, y, 'dim') + tip(a, y, 0) + tip(b, y, 180) + number(b + 24, y + 5, value);
}

/** Розмір між a і b уздовж y на відстані x. */
export function along(a, b, x, from, value, color) {
  const over = x > from ? 5 : -5, rays = line(from, a, x + over, a, 'dim') + line(from, b, x + over, b, 'dim');
  if (b - a >= NARROW) {
    return rays + line(x, a, x, b, 'dim') + tip(x, a, -90) + tip(x, b, 90)
      + number(0, 0, value, `transform="translate(${x - 5} ${(a + b) / 2}) rotate(-90)"`, color);
  }
  const outside = rays + line(x, a - 14, x, b + 14, 'dim') + tip(x, a, 90) + tip(x, b, -90);
  return outside + (x > from ? number(x + 14, (a + b) / 2 + 5, value, '', color)
    : number(0, 0, value, `transform="translate(${x - 5} ${(a + b) / 2}) rotate(-90)"`, color));
}

export const name = (x, y, value) => `<text x="${x}" y="${y}" fill="var(--mute)" font-size="${SIZE}">${value}</text>`;

/** Пояснення в кілька рядків поруч із виглядами. */
export const note = (x, y, rows) => `<text fill="var(--ink)" font-size="${SIZE}">${rows.map((row, i) => `<tspan x="${x}" y="${y + i * 19}">${row}</tspan>`).join('')}</text>`;

/** Готовий <svg>. alt — креслення словами, для тих, хто його не бачить. */
export const plan = (width, height, alt, content) =>
  `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" ${FONT} role="img" aria-label="${alt}">${content}</svg>`;
