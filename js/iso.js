// iso.js: малює вироби в ізометрії. Без бібліотек, на виході звичайний SVG.
//
// Сцена складається з брусків. Осі: x — уздовж виробу, y — до глядача, z — вгору, усе в міліметрах.
//
//   items   бруски { id, a, b, grain, mat }: a і b — протилежні кути, grain — вісь волокон (0 x, 1 y, 2 z)
//           lid     — обертається разом із кришкою (scene.hinge); так само нахиляють увесь виріб
//           fly     — висить у повітрі, тіні не дає
//           cast    — точки, що дають тінь замість кутів; лише так її дає й те, що малює draw
//           decals  — накладки на грань (клей, стрічка); з rel: true координати від кута a, а не від столу
//           holes   — отвори { face, at: [u, v], r, depth, wall, floor, dot }, at міряємо від кута a
//           plates  — тонкі деталі, приклеєні до грані { face, shape: [[u, v], …], thick, fill, side }
//           bevel   — ширина знятої фаски
//           notes   — напис олівцем на грані
//           screws  — головки шурупів
//           draw    — замість бруска довільний малюнок, помічники для нього в js/draw.js
//   Деталь довільного обрису (лапа, бік тулуба, голова) додає scene.slab(): замість бруска вона має
//           shape   — обрис, точки [u, v]; axis: 1 — деталь стоїть, u = x, v = z; 2 — лежить, u = x, v = y
//           grain   — напрям волокон, кут у радіанах від осі u
//           layers  — скільки шарів шпону видно на торці фанери
//           face, rims — інший матеріал на обрисі та на ребрах: rims: { номер ребра: 'white' }
//           split   — true, коли в деталі є пази: волокна на них уриваються
//           cuts    — наскрізні віконця [[u, v], …] у тих самих координатах, що й shape: крізь них видно, що позаду
//           over    — малюнок на самій деталі, сусідні його закривають: пляма { path, fill } або лінія
//                     { path, stroke, width, dash }, товщина й штрихи в міліметрах
//   labels  підписи з виноскою { at, by: [dx, dy] або 'top', text }, «|» переносить рядок
//   dims    розмірні лінії { from, to, out, text }
//   arrows  стрілки { path, dark, both }
//   lines   лінії { path, kind: 'cut' | 'pencil' | 'guide', dash }
//   pad     поля навколо малюнка: зверху, справа, знизу, зліва (у висотах шрифту)
//   ground  висота столу, на який падає тінь

const COS30 = Math.cos(Math.PI / 6);

const COLOR = {
  wood:  [250, 221, 170], lac:   [243, 190, 116], slat: [255, 240, 212],
  block: [190, 136, 82],  sand:  [150, 86, 68],   steel: [226, 232, 240],
  dark:  [46, 60, 92],    bench: [148, 110, 84],  hair:  [96, 66, 44],
  ply:   [246, 224, 184], white: [250, 251, 252], glow:  [255, 249, 224],
  oak:   [206, 158, 104], oiledoak: [178, 118, 62],
  // Фетр
  orange: [240, 130, 54], cream: [255, 243, 218], coal: [58, 56, 70], brown: [158, 106, 76],
  grey: [196, 202, 220], pink: [248, 172, 184], yellow: [252, 200, 66], red: [222, 66, 56],
  // Папір, тканина, мідь
  green: [64, 156, 98], sky: [150, 200, 240], kraft: [214, 172, 122], canvas: [244, 234, 212], denim: [74, 104, 156], copper: [226, 142, 88],
};
const EDGE = {
  wood: '#7a4c1c', lac: '#744312', slat: '#7a4c1c', block: '#54350f', sand: '#4a2317',
  steel: '#56647b', dark: '#0e182d', bench: '#4f321d', hair: '#2e1d10', ply: '#7a5a2c', white: '#8791a3', glow: '#c9a24a',
  oak: '#5a3412', oiledoak: '#4a270c',
  orange: '#8a3d0c', cream: '#a08a5c', coal: '#14131c', brown: '#4f2e1c', grey: '#626c88', pink: '#a85566', yellow: '#94690c', red: '#74150f',
  green: '#134a2a', sky: '#3f6c96', kraft: '#7a4f22', canvas: '#94805a', denim: '#1c2f55', copper: '#7c3c12',
};
const WOODEN = new Set(['wood', 'lac', 'slat', 'bench', 'ply', 'oak', 'oiledoak']);
const FONT = `FiraC,'Arial Narrow',sans-serif`;

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Колір матеріалу за освітленості light від 0 до 1. На папері вдвічі блідіший. */
export function tint(mat, light, print) {
  const base = COLOR[mat], warm = base[0] > base[2], shine = { glow: .8 + light / 5, white: .5 + light / 2 }[mat] ?? light;
  return base.map((c, i) => {
    const lit = c * shine ** (warm ? [.62, 1.05, 1.5][i] : 1);
    return Math.round(print ? 255 - (255 - lit) * .5 : lit);
  });
}
export const edgeOf = (mat) => EDGE[mat];

const project = (p) => [(p[0] - p[1]) * COS30, (p[0] + p[1]) / 2 - p[2]];

/** Поворот навколо завіси, вісь уздовж x. */
export function turn(p, hinge) {
  if (!hinge || !hinge.angle) return p;
  const c = Math.cos(hinge.angle), s = Math.sin(hinge.angle);
  const y = p[1] - hinge.y, z = p[2] - hinge.z;
  return [p[0], hinge.y + y * c - z * s, hinge.z + y * s + z * c];
}

const corners = (item) => (item.shape
  ? [item.a, item.b].flatMap((side) => item.shape.map(([u, v]) => (item.axis === 1 ? [u, side[1], v] : [u, v, side[2]])))
  : Array.from({ length: 8 }, (_, n) => [0, 1, 2].map((axis) => (n >> axis & 1 ? item.b[axis] : item.a[axis]))));

/** Ребра обрису з напрямком назовні. */
function rims({ shape, axis }) {
  const next = (i) => shape[(i + 1) % shape.length];
  const way = Math.sign(shape.reduce((sum, p, i) => sum + p[0] * next(i)[1] - next(i)[0] * p[1], 0));
  return shape.map((p, i) => {
    const q = next(i), len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = way * (q[1] - p[1]) / len, v = way * (p[0] - q[0]) / len;
    return { i, p, q, normal: axis === 1 ? [u, 0, v] : [u, v, 0] };
  });
}

/** Випадковість, однакова щоразу для того самого бруска: волокна не «стрибають». */
function seeded(text) {
  let a = 7;
  for (const ch of text) a = (a * 31 + ch.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const pen = document.createElement('canvas').getContext('2d');
function textWidth(lines, size) {
  pen.font = `700 ${size}px ${FONT}`;
  return Math.max(...lines.map((line) => pen.measureText(line).width));
}

/** Порядок малювання: спершу дальні бруски. view — напрям погляду за осями. */
function sortByDepth(items, view) {
  const seen = new Set(), out = [], points = new Map();
  const spread = (item, n) => {
    if (!points.has(item)) points.set(item, corners(item));
    const far = points.get(item).map((p) => p[0] * n[0] + p[1] * n[1] + p[2] * n[2]);
    return [Math.min(...far), Math.max(...far)];
  };
  // Похилі деталі: шукаємо ребро, площина якого їх розділяє
  const beyond = (p, q) => {
    for (const { normal: n } of [p, q].flatMap((item) => (item.shape ? rims(item) : []))) {
      const side = n[0] * view[0] + n[1] * view[1] + n[2] * view[2], [p0, p1] = spread(p, n), [q0, q1] = spread(q, n);
      if (Math.abs(side) > .02 && p1 <= q0 + .05) return side > 0;
      if (Math.abs(side) > .02 && q1 <= p0 + .05) return side < 0;
    }
    return false;
  };
  const behind = (p, q) => {
    let front = false, back = false;
    for (let i = 0; i < 3; i++) {
      if (p.b[i] <= q.a[i] + .005) view[i] > 0 ? back = true : front = true;
      if (q.b[i] <= p.a[i] + .005) view[i] > 0 ? front = true : back = true;
    }
    return front || back || !(p.shape || q.shape) ? back && !front : beyond(p, q);
  };
  const visit = (item) => {
    if (seen.has(item)) return;
    seen.add(item);
    for (const other of items) if (other !== item && !seen.has(other) && behind(other, item)) visit(other);
    out.push(item);
  };
  items.forEach(visit);
  return out;
}

/** Опукла оболонка точок: контур тіні, видиме дно отвору. */
export function hull(points) {
  const sorted = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const p of list) {
      while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return half(sorted).concat(half(sorted.reverse()));
}

/** Масштаб і зсув, за яких сцена вміщується у w × h. */
export function fit(scene, w, h, size) {
  const [top, right, bottom, left] = scene.pad.map((v) => v * size);
  const points = scene.items
    .filter((item) => !item.draw || item.framed)
    .flatMap((item) => corners(item).map((c) => project(turn(c, item.lid && scene.hinge))));
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = Math.min((w - left - right) / (x1 - x0), (h - top - bottom) / (y1 - y0), 3.4);
  return {
    k,
    x: left + (w - left - right - (x1 - x0) * k) / 2 - x0 * k,
    y: top + (h - top - bottom - (y1 - y0) * k) / 2 - y0 * k,
  };
}

/**
 * Малює сцену й повертає вміст <svg>.
 * view — результат fit(); options: { size — кегль, w, h, notes — видимість написів 0…1,
 *   drawn — видимість шнура, інструментів та іншого, що малює draw; якщо не вказати, як у написів, print }
 */
export function paint(scene, view, options) {
  const { size, print = false, notes: shown = 1, drawn = shown } = options;
  const k = view.k, out = [], ink = print ? '#000' : '#fff', red = print ? '#d3281f' : '#e2322a';

  const at = (p, hinge) => {
    const q = project(turn(p, hinge));
    return [view.x + q[0] * k, view.y + q[1] * k];
  };
  const xy = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const polygon = (points) => `M${points.map(xy).join('L')}Z`;

  const arrowHead = (from, to, length, color) => {
    const t = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const wing = (d) => [to[0] - length * Math.cos(t + d), to[1] - length * Math.sin(t + d)];
    return `<path d="${polygon([to, wing(.42), wing(-.42)])}" fill="${color}"/>`;
  };
  const stroke = (points, color, width, { end = false, start = false, dash } = {}) => {
    const last = points.length - 1;
    return `<path d="M${points.map(xy).join('L')}" fill="none" stroke="${color}" stroke-width="${width}"`
      + ` stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`
      + (end ? arrowHead(points[last - 1], points[last], width * 3.6, color) : '')
      + (start ? arrowHead(points[1], points[0], width * 3.6, color) : '');
  };

  // Тінь на столі
  if (!print && scene.ground != null) {
    const d = scene.items.filter((item) => item.cast || (!item.draw && !item.fly)).map((item) => polygon(hull(
      (item.cast || corners(item)).map((c) => turn(c, item.lid && scene.hinge)).map((c) => {
        const up = c[2] - scene.ground;
        return at([c[0] + up * .42, c[1] - up * .2, scene.ground]);
      })))).join('');
    out.push(`<path d="${d}" fill="var(--deep)"/>`);
  }

  /** Світло: верх найясніший, правий бік найтемніший. */
  function shade(mat, normal) {
    const light = [.72, .87, 1].reduce((sum, f, i) => sum + normal[i] ** 2 * (normal[i] >= 0 ? f : .62), 0);
    return tint(mat, light, print);
  }

  /** Напис олівцем на грані. */
  function written(item, axis) {
    return item.notes.map((note) => {
      if (note.face !== axis || !shown) return '';
      const u = axis === 0 ? [COS30, -.5] : [COS30, .5], v = axis === 2 ? [-COS30, .5] : [0, 1], p = at(note.at);
      const fs = Math.min(note.size * size / 16, note.width * k / (Math.max(...note.lines.map((s) => s.length)) * .44));
      if (fs < 7) return '';
      const rows = note.lines.map((s, i) => `<text y="${((i - (note.lines.length - 1) / 2) * fs * .95 + fs * .3).toFixed(1)}">${s}</text>`).join('');
      return `<g transform="matrix(${[...u, ...v].map((c) => c.toFixed(3))},${p[0].toFixed(1)},${p[1].toFixed(1)})" opacity="${shown}"`
        + ` font-family="Pencil,cursive" font-weight="700" font-size="${fs.toFixed(1)}" text-anchor="middle" fill="#3a2a1c">${rows}</g>`;
    }).join('');
  }

  function face(item, axis, positive, hinge) {
    const j = (axis + 1) % 3, l = (axis + 2) % 3;
    const on = (u, v) => {
      const p = [];
      p[axis] = positive ? item.b[axis] : item.a[axis];
      p[j] = u;
      p[l] = v;
      return at(p, hinge);
    };

    let normal = [0, 0, 0];
    normal[axis] = positive ? 1 : -1;
    if (hinge && hinge.angle) {
      const c = Math.cos(hinge.angle), s = Math.sin(hinge.angle);
      normal = [normal[0], normal[1] * c - normal[2] * s, normal[1] * s + normal[2] * c];
    }
    const rgb = shade(item.mat, normal);
    const woody = WOODEN.has(item.mat), end = woody && axis === item.grain;
    if (end) [.93, .86, .78].forEach((f, i) => { rgb[i] = Math.round(rgb[i] * f); });

    const outline = [on(item.a[j], item.a[l]), on(item.b[j], item.a[l]), on(item.b[j], item.b[l]), on(item.a[j], item.b[l])];
    let svg = `<path d="${polygon(outline)}" fill="rgb(${rgb})" stroke="${EDGE[item.mat]}" stroke-width="${print ? .7 : 1.1}" stroke-linejoin="round"/>`;
    if (item.bevel) {
      const f = item.bevel, rim = [on(item.a[j] + f, item.a[l] + f), on(item.b[j] - f, item.a[l] + f), on(item.b[j] - f, item.b[l] - f), on(item.a[j] + f, item.b[l] - f)];
      const bright = rgb.map((c, i) => Math.round(c + (255 - c) * [.5, .42, .3][i]));
      svg = svg.replace(`rgb(${rgb})`, `rgb(${bright})`) + `<path d="${polygon(rim)}" fill="rgb(${rgb})"/>`;
    }

    // Волокна: довгі лінії на пласті, річні кільця на торці
    if (woody) {
      const random = seeded(item.id + axis);
      const along = end ? (item.b[j] - item.a[j] > item.b[l] - item.a[l] ? l : j) : item.grain;
      const across = j === along ? l : j;
      const a0 = item.a[along], a1 = item.b[along], c0 = item.a[across], span = item.b[across] - c0;
      const count = end ? clamp(Math.round(span / 7), 2, 14) : clamp(Math.round(span / 15), 1, 7);
      const q = (u, v) => xy(along === j ? on(u, v) : on(v, u));
      let d = '';
      for (let i = 0; i < count; i++) {
        const c = c0 + span * (i + .3 + random() * .4) / count;
        const bend = end ? clamp(span * .05, 1, 3.4) : (random() - .5) * span / count * 1.1;
        const s = a0 + (a1 - a0) * (end ? 0 : random() * .18), e = a0 + (a1 - a0) * (end ? 1 : 1 - random() * .18);
        d += `M${q(s, c)}Q${q((s + e) / 2, clamp(c + bend, c0 + .5, c0 + span - .5))} ${q(e, c)}`;
      }
      svg += `<path d="${d}" fill="none" stroke="${EDGE[item.mat]}" stroke-opacity="${end ? .62 : .34}" stroke-width="${end ? 1 : .9}"/>`;
    }

    // Зерно шліфувального паперу
    if (item.mat === 'sand' && axis === 2 && !print) {
      const random = seeded(item.id);
      const dots = Array.from({ length: 90 }, () =>
        `M${xy(on(item.a[j] + random() * (item.b[j] - item.a[j]), item.a[l] + random() * (item.b[l] - item.a[l])))}h.1`).join('');
      svg += `<path d="${dots}" stroke="#d9a48f" stroke-width="1.6" stroke-linecap="round"/>`;
    }

    if (hinge && hinge.angle) return svg;

    for (const decal of item.decals) {
      if (decal.face !== axis) continue;
      const ou = decal.rel ? item.a[j] : 0, ov = decal.rel ? item.a[l] : 0;
      const u0 = Math.max(decal.a[j] + ou, item.a[j]), u1 = Math.min(decal.b[j] + ou, item.b[j]);
      const v0 = Math.max(decal.a[l] + ov, item.a[l]), v1 = Math.min(decal.b[l] + ov, item.b[l]);
      if (u1 > u0 && v1 > v0) {
        svg += `<path d="${polygon([on(u0, v0), on(u1, v0), on(u1, v1), on(u0, v1)])}" fill="${decal.fill}"`
          + `${decal.stroke ? ` stroke="${decal.stroke}" stroke-width=".9" stroke-linejoin="round"` : ''}/>`;
      }
    }
    for (const hole of item.holes) if (hole.face === axis) svg += drill(hole, axis, on, item.a[j], item.a[l]);
    for (const plate of item.plates) if (plate.face === axis) svg += glued(plate, item, axis);
    for (const [screwAxis, ...p] of item.screws) {
      if (screwAxis !== axis) continue;
      const c = at(p);
      svg += `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(1.7 * k).toFixed(1)}" fill="#46546d"/>`;
    }
    return svg + written(item, axis);
  }

  /** Круглий отвір. Дно видно лише там, куди дістає погляд: решту закриває край. */
  function drill({ at: [u, v], r, depth = r * .6, wall = '#a86f34', floor = '#4a2b0e', dot = 0 }, axis, on, u0, v0, view = [1, 1, 1]) {
    const n = 40, rim = Array.from({ length: n }, (_, i) => [u + r * Math.cos(i / n * 2 * Math.PI), v + r * Math.sin(i / n * 2 * Math.PI)]);
    // Точка на дні й точка на грані, що збігаються на екрані: зсув уздовж грані дорівнює глибині
    const [du, dv] = [1, 2].map((n) => depth * view[(axis + n) % 3] / view[axis]), inside = (p, a, b) => Math.hypot(p[0] - a, p[1] - b) <= r;
    const seen = hull([...rim.filter((p) => inside(p, u + du, v + dv)), ...rim.map((p) => [p[0] + du, p[1] + dv]).filter((p) => inside(p, u, v))]);
    const draw = (points) => polygon(points.map((p) => on(u0 + p[0], v0 + p[1])));
    const line = print ? '#000' : '#5a3510';
    let svg = `<path d="${draw(rim)}" fill="${print ? '#bbb' : wall}"/>`;
    if (seen.length > 2) svg += `<path d="${draw(seen)}" fill="${print && floor[0] === '#' && !dot ? '#444' : floor}"/>`;
    if (dot) {
      const c = [u + du, v + dv], eye = Array.from({ length: 16 }, (_, i) => [c[0] + dot * Math.cos(i / 8 * Math.PI), c[1] + dot * Math.sin(i / 8 * Math.PI)]);
      svg += `<path d="${draw(eye)}" fill="#10182b"/>`;
    }
    return `${svg}<path d="${draw(rim)}" fill="none" stroke="${line}" stroke-width="${print ? .8 : 1.1}"/>`;
  }

  /** Тонка деталь на грані: видно передній бік і ті ребра, що дивляться на нас. */
  function glued({ shape, thick, fill, side }, item, axis) {
    const j = (axis + 1) % 3, l = (axis + 2) % 3;
    const point = ([u, v], out) => { const p = []; p[axis] = item.b[axis] + out; p[j] = item.a[j] + u; p[l] = item.a[l] + v; return at(p); };
    const line = print ? '#000' : '#3d1409', edge = `stroke="${line}" stroke-width="${print ? .7 : 1}" stroke-linejoin="round"`;
    const turnOf = shape.reduce((sum, p, i) => { const q = shape[(i + 1) % shape.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
    const sides = shape.map((p, i) => {
      const q = shape[(i + 1) % shape.length], facing = turnOf * ((q[1] - p[1]) - (q[0] - p[0]));      // назовні в бік +j або +l
      return facing > 0 ? `<path d="${polygon([point(p, 0), point(q, 0), point(q, thick), point(p, thick)])}" fill="${print ? '#999' : side}" ${edge}/>` : '';
    }).join('');
    return `${sides}<path d="${polygon(shape.map((p) => point(p, thick)))}" fill="${print ? '#ccc' : fill}" ${edge}/>`;
  }

  /** Деталь довільного обрису: видно сам обрис і ті ребра, що дивляться на нас. */
  function outline(item, hinge) {
    const { axis, shape, mat, layers = 0 } = item, far = item.a[axis], near = item.b[axis];
    const point = ([u, v], d) => at(axis === 1 ? [u, d, v] : [u, v, d], hinge), edge = EDGE[mat], thin = print ? .7 : 1.1;
    const c = Math.cos(hinge?.angle || 0), s = Math.sin(hinge?.angle || 0), view = [1, c + s, c - s];      // напрям погляду за осями деталі
    const spin = (n) => [n[0], n[1] * c - n[2] * s, n[1] * s + n[2] * c], facing = ({ normal: n }) => n[0] * view[0] + n[1] * view[1] + n[2] * view[2] > .01;
    const cuts = item.cuts || [], front = [shape, ...cuts].map((ring) => polygon(ring.map((p) => point(p, near)))).join('');
    const seen = rims(item).filter(facing)
      .map((rim) => ({ ...rim, quad: polygon([point(rim.p, far), point(rim.q, far), point(rim.q, near), point(rim.p, near)]) }));
    // Стінку паза може закривати передній край: малюємо ребра від дальніх до ближчих
    const depth = ({ p, q }) => (p[0] + q[0]) * view[0] + (p[1] + q[1]) * view[axis === 1 ? 2 : 1];
    if (item.split) seen.sort((a, b) => depth(a) - depth(b));

    const sharp = (rim) => {
      const before = seen.find((other) => other.i === (rim.i + shape.length - 1) % shape.length);
      return before && before.normal.reduce((sum, n, axis3) => sum + n * rim.normal[axis3], 0) < .93 ? `M${xy(point(rim.p, far))}L${xy(point(rim.p, near))}` : '';
    };
    const corner = (path) => (path ? `<path d="${path}" stroke="${edge}" stroke-width="${thin}"/>` : '');

    // Темний контур під усім, далі ребра без ліній між ними: заокруглення виходить гладеньке
    let svg = `<path d="${seen.map((rim) => rim.quad).join('')}" fill="${edge}" stroke="${edge}" stroke-width="${thin * 1.6}" stroke-linejoin="round"/>`;
    for (const rim of seen) {
      const { i, normal, quad } = rim;
      const own = item.rims?.[i] || mat, rgb = shade(own, spin(normal));
      if (WOODEN.has(own)) [.95, .9, .84].forEach((f, n) => { rgb[n] = Math.round(rgb[n] * f); });
      svg += `<path d="${quad}" fill="rgb(${rgb})" stroke="rgb(${rgb})" stroke-width=".6"/>`;
      if (item.split) svg += corner(sharp(rim));
    }
    const wood = seen.filter(({ i }) => WOODEN.has(item.rims?.[i] || mat));
    if (layers) {
      const step = (near - far) / layers;
      const d = Array.from({ length: Math.floor(layers / 2) }, (_, n) => far + step * (n * 2 + 1.5));
      svg += `<path d="${d.map((h) => wood.map(({ p, q }) => `M${xy(point(p, h))}L${xy(point(q, h))}`).join('')).join('')}" fill="none" stroke="${edge}" stroke-opacity="${print ? .4 : .5}" stroke-width="${Math.max(step * k * .8, .5).toFixed(2)}"/>`;
    }

    if (!item.split) svg += corner(seen.map(sharp).join(''));

    // Стінки віконець: видно ті, що дивляться на нас, а зайве закриє сам обрис
    for (const cut of cuts) {
      for (const { p, q, normal: n } of rims({ shape: cut, axis })) {
        const normal = n.map((v) => -v), rgb = shade(mat, spin(normal)).map((v, i) => Math.round(v * [.86, .78, .7][i]));
        if (facing({ normal })) svg += `<path d="${polygon([point(p, far), point(q, far), point(q, near), point(p, near)])}" fill="rgb(${rgb})" stroke="rgb(${rgb})" stroke-width=".6"/>`;
      }
    }

    const main = item.face || mat, normal = axis === 1 ? [0, 1, 0] : [0, 0, 1], rgb = shade(main, spin(normal));
    svg += `<path d="${front}" fill="rgb(${rgb})" fill-rule="evenodd" stroke="${edge}" stroke-width="${thin}" stroke-linejoin="round"/>`;
    if (item.bevel) {
      const bright = rgb.map((c, i) => Math.round(c + (255 - c) * [.5, .42, .3][i]));
      svg += `<path d="${seen.map(({ p, q }) => `M${xy(point(p, near))}L${xy(point(q, near))}`).join('')}" stroke="rgb(${bright})" stroke-width="${(item.bevel * k * .7).toFixed(1)}" stroke-linecap="round"/>`
        + `<path d="${front}" fill="none" stroke="${edge}" stroke-width="${thin * .8}" stroke-linejoin="round"/>`;
    }
    if (WOODEN.has(main)) svg += `<path d="${fibres(item).map((path) => `M${xy(point(path[0], near))}Q${xy(point(path[1], near))} ${xy(point(path[2], near))}`).join('')}" fill="none" stroke="${edge}" stroke-opacity=".34" stroke-width=".9"/>`;

    const on = axis === 1 ? (u, v) => point([v, u], near) : (u, v) => point([u, v], near);
    for (const hole of item.holes) svg += drill(axis === 1 ? { ...hole, at: [hole.at[1], hole.at[0]] } : hole, axis, on, 0, 0, view);
    for (const mark of item.over || []) {
      const path = mark.path.map((p) => at(p, hinge));
      svg += mark.fill ? `<path d="${polygon(path)}" fill="${mark.fill}"/>`
        : stroke(path, mark.stroke, Math.max(mark.width * k, .6).toFixed(1), { dash: mark.dash?.map((v) => (v * k).toFixed(1)).join(' ') });
    }
    return svg + written(item, axis);
  }

  /** Волокна вздовж деталі: рівнобіжні лінії, обрізані її обрисом. */
  function fibres({ id, shape, cuts = [], grain = 0, split = cuts.length > 0 }) {
    const random = seeded(id), c = Math.cos(grain), s = Math.sin(grain);
    const rings = [shape, ...cuts].map((ring) => ring.map(([u, v]) => [u * c + v * s, v * c - u * s])), flat = rings[0], back = (p, q) => [p * c - q * s, p * s + q * c];
    const low = Math.min(...flat.map((p) => p[1])), span = Math.max(...flat.map((p) => p[1])) - low, count = clamp(Math.round(span / 13), 2, 9);
    return Array.from({ length: count }, (_, n) => {
      const q = low + span * (n + .3 + random() * .4) / count, bend = (random() - .5) * span / count * .8;
      const ends = rings.flatMap((ring) => ring.flatMap(([p0, q0], i) => {
        const [p1, q1] = ring[(i + 1) % ring.length];
        return (q0 > q) !== (q1 > q) ? [p0 + (p1 - p0) * (q - q0) / (q1 - q0)] : [];
      })).sort((p0, p1) => p0 - p1);
      const parts = split ? ends.flatMap((p, i) => (i % 2 ? [[ends[i - 1], p]] : [])) : ends.length > 1 ? [[ends[0], ends[ends.length - 1]]] : [];
      return parts.map(([from, to]) => {
        const long = to - from, a = from + long * (.03 + random() * .14), b = to - long * (.03 + random() * .14);
        return [back(a, q), back((a + b) / 2, q + bend), back(b, q)];
      });
    }).flat();
  }

  function block(item, hinge) {
    if (item.shape) return item.fade < 1 ? `<g opacity="${item.fade.toFixed(2)}">${outline(item, hinge)}</g>` : outline(item, hinge);
    if (item.draw) return drawn ? `<g opacity="${drawn}">${item.draw({ at: (p) => at(p, hinge), stroke, polygon, print, k })}</g>` : '';
    const c = hinge ? Math.cos(hinge.angle) : 1, s = hinge ? Math.sin(hinge.angle) : 0;
    const svg = face(item, 0, true, hinge) + face(item, 1, c + s > 0, hinge) + face(item, 2, c - s > 0, hinge);
    return item.fade < 1 ? `<g opacity="${item.fade.toFixed(2)}">${svg}</g>` : svg;
  }

  // Відкриту кришку малюємо окремо: до чи після низу, залежно від кута
  const angle = scene.hinge ? scene.hinge.angle : 0;
  if (!angle) {
    sortByDepth(scene.items, [1, 1, 1]).forEach((item) => out.push(block(item)));
  } else {
    const c = Math.cos(angle), s = Math.sin(angle);
    const base = () => sortByDepth(scene.items.filter((i) => !i.lid), [1, 1, 1]).forEach((i) => out.push(block(i)));
    const lid = () => sortByDepth(scene.items.filter((i) => i.lid), [1, c + s, c - s]).forEach((i) => out.push(block(i, scene.hinge)));
    if (angle > Math.PI / 4) { lid(); base(); } else { base(); lid(); }
  }

  if (!shown) return out.join('');

  let marks = '';
  for (const line of scene.lines) {
    const color = line.kind === 'cut' ? red : line.kind === 'pencil' ? '#22304a' : ink;
    marks += stroke(line.path.map((p) => at(p)), color, (line.width || 2) * (print ? .7 : 1), { dash: line.dash });
  }
  for (const arrow of scene.arrows) {
    marks += stroke(arrow.path.map((p) => at(p)), arrow.dark ? '#14223c' : ink, (arrow.width || 3) * (print ? .6 : 1), { end: true, start: arrow.both });
  }
  for (const dim of scene.dims) {
    const out2d = project(dim.out), len = Math.hypot(...out2d), dir = [out2d[0] / len, out2d[1] / len];
    const shift = (p, d) => [p[0] + dir[0] * d, p[1] + dir[1] * d];
    const a = at(dim.from), b = at(dim.to), a1 = shift(a, 1.7 * size), b1 = shift(b, 1.7 * size);
    let deg = Math.atan2(b1[1] - a1[1], b1[0] - a1[0]) * 180 / Math.PI;
    if (deg > 89) deg -= 180;
    if (deg < -91) deg += 180;
    marks += stroke([a, shift(a1, size * .35)], ink, 1) + stroke([b, shift(b1, size * .35)], ink, 1)
      + stroke([a1, b1], ink, 1.6, { end: true, start: true })
      + `<text transform="translate(${((a1[0] + b1[0]) / 2).toFixed(1)} ${((a1[1] + b1[1]) / 2).toFixed(1)}) rotate(${deg.toFixed(1)})" y="${(-size * .38).toFixed(1)}"`
      + ` text-anchor="middle" fill="${ink}" paint-order="stroke" stroke="var(--halo)" stroke-width="${print ? 3 : 5}" stroke-linejoin="round"`
      + ` font-family="${FONT}" font-weight="700" font-size="${size}">${dim.text}</text>`;
  }
  const taken = [];
  for (const label of scene.labels) {
    const rows = label.text.split('|'), a = at(label.at), wide = textWidth(rows, size), step = size * 1.14, high = step * rows.length;
    const above = label.by === 'top';
    const ex = above ? clamp(a[0], wide / 2 + 10, options.w - wide / 2 - 10) : a[0] + label.by[0] * size;
    const x = above ? ex - wide / 2 : clamp(label.by[0] < 0 ? ex - wide - 3 : ex + 3, 8, options.w - wide - 8);
    const wish = above ? 4 : clamp(a[1] + label.by[1] * size - high / 2, 3, options.h - high - 4);
    // На малому малюнку написи сходяться: наступний стає над попереднім або під ним, куди ближче.
    const free = (v) => v >= 3 && v <= options.h - high - 3
      && taken.every((t) => x > t.x + t.wide + 9 || t.x > x + wide + 9 || v > t.y + t.high + 3 || t.y > v + high + 3);
    const y = [wish, ...taken.flatMap((t) => [t.y - high - 4, t.y + t.high + 4])].filter(free).sort((p, q) => Math.abs(p - wish) - Math.abs(q - wish))[0] ?? wish;
    const ey = above ? y + high + 2 : y + high / 2;
    taken.push({ x, y, wide, high });
    marks += stroke([a, [ex, ey]], ink, print ? 1 : 1.5)
      + `<circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="${print ? 1.8 : 3.4}" fill="${ink}"/>`
      + `<rect x="${(x - 5).toFixed(1)}" y="${(y - 2).toFixed(1)}" width="${(wide + 10).toFixed(1)}" height="${(high + 4).toFixed(1)}" rx="5" fill="var(--halo)"/>`
      + `<text fill="${ink}" font-family="${FONT}" font-weight="700" font-size="${size}"${above ? ' text-anchor="middle"' : ''}>`
      + rows.map((row, i) => `<tspan x="${(above ? ex : x).toFixed(1)}" y="${(y + step * (i + .8)).toFixed(1)}">${row}</tspan>`).join('') + '</text>';
  }
  out.push(shown < 1 ? `<g opacity="${shown.toFixed(2)}">${marks}</g>` : marks);
  return out.join('');
}

/** Готовий <svg> сталого розміру: для плиток і друку. */
export function picture(scene, w, h, { size = 14, print = false, notes = 1, alt = scene.alt } = {}) {
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${alt}">`
    + paint(scene, fit(scene, w, h, size), { size, w, h, print, notes, drawn: 1 }) + '</svg>';
}

/** Порожня сцена з помічниками add() і label(). */
export function createScene(pad = [1.4, 1.2, 1.4, 1.2]) {
  const scene = { items: [], labels: [], dims: [], arrows: [], lines: [], pad, ground: 0, hinge: null, alt: '' };
  scene.add = (id, a, b, grain = 0, extra = {}) => {
    const item = { id, a, b, grain, mat: 'wood', decals: [], holes: [], plates: [], notes: [], screws: [], ...extra };
    scene.items.push(item);
    return item;
  };
  /** Деталь довільного обрису завтовшки від near до far. */
  scene.slab = (id, shape, from, to, axis, extra = {}) => {
    const [u, v] = [0, 1].map((i) => shape.map((p) => p[i])), rise = axis === 1 ? 2 : 1, a = [], b = [];
    [a[0], b[0], a[rise], b[rise], a[axis], b[axis]] = [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v), from, to];
    return scene.add(id, a, b, 0, { shape, axis, ...extra });
  };
  scene.label = (at, by, text) => scene.labels.push({ at, by, text });
  return scene;
}
