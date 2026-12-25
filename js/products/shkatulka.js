// Дерев’яна шкатулка: коробку склеюють закритою, а потім розпилюють на низ і кришку.
//
// Розміри зовнішні, у міліметрах:
//   L довжина, W ширина, H висота, T товщина дощечок, K висота кришки
//   lid: 'hinge' — кришка на завісах, 'rim' — знімна, з бортиком із планок

import { createScene } from '../iso.js';

const RIM = 4;   // товщина планок бортика
const LIP = 7;   // на скільки бортик виступає над низом

const inner = ({ W, H, T }) => ({ wall: H - 2 * T, short: W - 2 * T });
const diagonal = ({ L, W }) => Math.round(Math.hypot(L, W));

// ---------------------------------------------------------------- малюнки ---

function scene(name, cfg) {
  const { L, W, H, T, K, lid } = cfg, { wall: h, short } = inner(cfg);
  const cut = H - K;                              // висота розрізу від столу
  const gap = Math.round((L + W) * .085);         // відстань між розсунутими деталями
  const tapeWidth = Math.min(11, K - T, cut - T);
  const s = createScene();
  const { items, lines, arrows, dims } = s;

  // Чотири стінки: задня, ліва, права, передня
  const walls = (z0, z1, { dx = 0, dy = 0, tag = '', ...extra } = {}) => [
    s.add('back' + tag,  [0, -dy, z0],             [L, T - dy, z1],         0, extra),
    s.add('left' + tag,  [-dx, T, z0],             [T - dx, W - T, z1],     1, extra),
    s.add('right' + tag, [L - T + dx, T, z0],      [L + dx, W - T, z1],     1, extra),
    s.add('front' + tag, [0, W - T + dy, z0],      [L, W + dy, z1],         0, extra),
  ];
  const move = (from, dy, dz) => {
    const moved = items.slice(from);
    for (const i of moved) { i.a[1] += dy; i.b[1] += dy; i.a[2] += dz; i.b[2] += dz; }
    return moved;
  };
  const base = (mat = 'wood', dy = 0, dz = 0) => {
    const from = items.length;
    s.add('bottom', [0, 0, 0], [L, W, T], 0, { mat });
    walls(T, cut, { tag: '0', mat });
    return move(from, dy, dz);
  };
  const cover = (mat = 'wood', dy = 0, dz = 0, extra = { lid: true }) => {
    const from = items.length;
    walls(cut, H - T, { tag: '1', mat, ...extra });
    s.add('top', [0, 0, H - T], [L, W, H], 0, { mat, ...extra });
    return move(from, dy, dz);
  };
  const closed = () => { s.add('bottom', [0, 0, 0], [L, W, T]); walls(T, H - T); s.add('top', [0, 0, H - T], [L, W, H]); };
  const slats = () => {
    const z = cut + LIP, o = { mat: 'slat' };
    s.add('slat1', [T, T, T],                 [L - T, T + RIM, z],         0, o);
    s.add('slat2', [T, T + RIM, T],           [T + RIM, W - T - RIM, z],   1, o);
    s.add('slat3', [L - T - RIM, T + RIM, T], [L - T, W - T - RIM, z],     1, o);
    s.add('slat4', [T, W - T - RIM, T],       [L - T, W - T, z],           0, o);
  };
  const sander = (x, y, z, w = 66, d = 44) => {
    s.add('paper', [x, y, z], [x + w, y + d, z + 2.5], 0, { mat: 'sand' });
    s.add('cork', [x, y, z + 2.5], [x + w, y + d, z + 26], 0, { mat: 'block' });
  };
  // Стрілка «води по колу» навколо переднього кута
  const swirl = (z, out) => {
    const x1 = L + out, y1 = W + out, r = out + 12, path = [[L * .12, y1, z]];
    for (let n = 0; n <= 8; n++) {
      const t = n / 8 * Math.PI / 2;
      path.push([x1 - r + r * Math.sin(t), y1 - r + r * Math.cos(t), z]);
    }
    path.push([x1, W * .06, z]);
    s.add('swirl', [0, 0, z], [x1, y1, z], 0, {
      draw: ({ at, stroke, print }) => stroke(path.map((p) => at(p)), print ? '#000' : '#fff', print ? 1.8 : 3.2, { end: true }),
    });
  };
  const cutLine = { path: [[0, W, cut], [L, W, cut], [L, 0, cut]], kind: 'cut', width: 3 };
  const glue = (face, a, b) => ({ face, a, b, fill: '#fff', stroke: '#8fa3cf' });

  const draw = {
    parts() {
      const low = -2.4 * gap, high = H + 1.45 * gap;
      const bottom = s.add('bottom', [0, 0, low], [L, W, low + T]);
      const [, , right, front] = walls(T, H - T, { dx: gap * .9, dy: gap });
      const top = s.add('top', [0, 0, high], [L, W, high + T]);
      top.notes.push({ face: 2, at: [L / 2, W / 2, high + T], lines: ['верх', `${L} × ${W}`], width: L * .62, size: 27 });
      front.notes.push({ face: 1, at: [L / 2, W + gap, H / 2], lines: ['довга стінка', `${L} × ${h}`], width: L * .8, size: 25 });
      right.notes.push({ face: 0, at: [L + gap * .9, W / 2, H / 2], lines: ['коротка', `${short} × ${h}`], width: short * .86, size: 24 });
      bottom.notes.push({ face: 2, at: [L / 2, W - gap * .66, low + T], lines: [`дно ${L} × ${W}`], width: L * .62, size: 23 });
      for (const i of items) if (i !== bottom) i.fly = true;
      s.ground = low;
      s.pad = [.6, 1.4, 1, 1.4];
      s.alt = 'Шість дощечок шкатулки окремо: дно, верх, дві довгі й дві короткі стінки';
    },

    box() {
      base(); cover();
      lines.push(cutLine);
      dims.push(
        { from: [0, W, 0], to: [L, W, 0], out: [0, 1, 0], text: L },
        { from: [L, W, 0], to: [L, 0, 0], out: [1, 0, 0], text: W },
        { from: [L, 0, 0], to: [L, 0, H], out: [1, -1, 0], text: H },
        { from: [0, W, cut], to: [0, W, H], out: [-1, 1, 0], text: K });
      s.label([L * .07, W, cut], 'top', 'лінія розрізу');
      s.pad = [2.2, 3.2, 2.6, 3.2];
      s.alt = 'Закрита склеєна коробка з розмірами й червоною лінією розрізу';
    },

    open() {
      if (lid === 'rim') {
        draw.rim('lac');
        s.labels.length = arrows.length = 0;
      } else {
        base('lac'); cover('lac');
        s.hinge = { angle: 1.86, y: 0, z: cut };
      }
      s.pad = [1, 1.4, 1.6, 1.4];
      s.alt = 'Готова шкатулка з відкритою кришкою';
    },

    kit() {
      const y = W + gap, x = L + gap, up = 16;
      s.add('pair1', [0, 0, 0], [L, W, T]);
      const plates = s.add('pair2', [0, 0, T + up], [L, W, 2 * T + up]);
      s.add('pair3', [0, y, 0], [L, y + h, T]);
      const long = s.add('pair4', [0, y, T + up], [L, y + h, 2 * T + up]);
      s.add('pair5', [x, 0, 0], [x + short, h, T]);
      const small = s.add('pair6', [x, 0, T + up], [x + short, h, 2 * T + up]);
      plates.notes.push({ face: 2, at: [L / 2, W / 2, 2 * T + up], lines: ['дно й верх'], width: L * .7, size: 24 });
      long.notes.push({ face: 2, at: [L / 2, y + h / 2, 2 * T + up], lines: ['пласть'], width: L * .6, size: 26 });
      small.notes.push({ face: 2, at: [x + short / 2, h / 2, 2 * T + up], lines: ['короткі'], width: short * .8, size: 22 });
      s.label([L * .3, y + h, T * 1.5 + up], [-1.2, 2.6], 'кромка');
      s.label([L, y + h * .6, T * 1.5 + up], [2.2, 2.2], 'торець');
      s.pad = [1, 1.2, 2.4, 1.2];
      s.alt = 'Дощечки розкладено парами. Підписано пласть, кромку й торець';
    },

    dry() {
      s.add('bottom', [0, 0, 0], [L, W, T]);
      walls(T, H - T);
      s.add('top', [0, 0, H - T + gap * 1.7], [L, W, H + gap * 1.7], 0, { fly: true });
      const z = T + h * .3, wide = Math.min(15, h * .3);
      s.add('square1', [L, W - Math.min(72, W * .62), z], [L + 13, W, z + wide], 1, { mat: 'dark' });
      s.add('square2', [L - Math.min(120, L * .62), W, z], [L + 13, W + 2.5, z + wide], 0, { mat: 'steel' });
      arrows.push({ path: [[L * .5, W * .5, H - T + gap * 1.7], [L * .5, W * .5, H - T + gap * .35]] });
      s.label([L - Math.min(60, L * .3), W + 2.5, z + wide * .4], [-3.2, 3.4], 'косинець');
      s.label([L, W - T, H - T - 6], [2.6, -3.6], 'торець|до пласті');
      s.pad = [.8, 1.6, 1.8, 1.4];
      s.alt = 'Стінки складено без клею, кут перевіряють косинцем';
    },

    sandin() {
      const mid = h / 2, d = Math.min(44, h * .6), w = Math.min(66, L * .32);
      s.add('long', [0, 0, 0], [L, h, T]);
      s.add('small', [0, h + gap, 0], [short, 2 * h + gap, T]);
      sander(L * .34, mid - d / 2, T, w, d);
      arrows.push({ path: [[L * .34 + w + 10, mid, T], [L - 14, mid, T]], dark: true }, { path: [[L * .34 - 8, mid, T], [12, mid, T]], dark: true });
      s.label([L, mid, T / 2], [1.8, 3], 'торець|не шліфуй');
      s.pad = [1.2, 2.4, 1.4, 1.4];
      s.alt = 'Брусок зі шліфувальним папером водять по дощечці вздовж волокон';
    },

    prime() {
      const x = L * .46;
      const pair = [s.add('left', [0, T, T], [T, W - T, H - T], 1), s.add('right', [x, T, T], [x + T, W - T, H - T], 1)];
      for (const i of pair) i.decals.push(glue(1, [i.a[0] + .7, 0, T + 1], [i.b[0] - .7, 0, H - T - 1]));
      s.label([x + T / 2, W - T, T + h * .3], [2.4, 2.6], 'клей на весь|торець');
      s.label([T / 2, T, H - T], [1.4, -1.6], 'другий торець теж');
      s.ground = T;
      s.pad = [2.6, 2.6, 2.6, 1.6];
      s.alt = 'Дві короткі стінки, торці вкрито клеєм';
    },

    walls() {
      walls(T, H - T);
      const z = H - T, dark = { mat: 'dark' }, pad = { mat: 'block' };
      [T / 2, L - T / 2].forEach((x, n) => {
        s.add('pad' + n,  [x - 14, -5, T + h * .3],  [x + 14, 0, T + h * .85],     0, pad);
        s.add('pad+' + n, [x - 14, W, T + h * .3],   [x + 14, W + 5, T + h * .85], 0, pad);
        s.add('bar' + n,  [x - 4, -20, z + 12],      [x + 4, W + 26, z + 20],      1, { mat: 'steel' });
        s.add('jaw' + n,  [x - 6, -17, T + h * .45], [x + 6, -5, z + 12],          2, dark);
        s.add('jaw+' + n, [x - 6, W + 5, T + h * .45], [x + 6, W + 17, z + 12],    2, dark);
      });
      const guide = { kind: 'guide', width: 2.4, dash: '8 7' };
      lines.push({ path: [[0, 0, z], [L, W, z]], ...guide }, { path: [[0, W, z], [L, 0, z]], ...guide });
      s.label([L * .5, W * .5, z], 'top', `обидві діагоналі по ${diagonal(cfg)} мм`);
      s.ground = T;
      s.pad = [2.4, 1.4, 1.2, 1.4];
      s.alt = 'Рамка зі стінок стягнута двома струбцинами, пунктиром показано діагоналі';
    },

    level() {
      const e = Math.round(gap * 1.25);
      s.add('sheet', [-e, -e, T - 3], [L + e, W + e, T], 0, { mat: 'sand' });
      swirl(T + .01, e * .5);
      for (const i of walls(T, H - T)) i.a[2] += .02;
      s.label([L * .2, W + e * .82, T], [-.8, 3], 'папір на рівному столі');
      s.ground = T - 3;
      s.pad = [1, 1.2, 2.2, 1.2];
      s.alt = 'Рамку водять по колу по аркушу шліфувального паперу';
    },

    close() {
      s.add('bottom', [0, 0, 0], [L, W, T]);
      const [back, left, right, front] = walls(T, H - T), q = T * .3, z = gap * 2.1, up = H - T;
      back.decals.push(glue(2, [q, q, 0], [L - q, T - q, 0]));
      front.decals.push(glue(2, [q, W - T + q, 0], [L - q, W - q, 0]));
      left.decals.push(glue(2, [q, T, 0], [T - q, W - T, 0]));
      right.decals.push(glue(2, [L - T + q, T, 0], [L - q, W - T, 0]));
      const top = s.add('top', [0, 0, up + z], [L, W, H + z], 0, { fly: true });
      top.notes.push({ face: 2, at: [L / 2, W / 2, H + z], lines: ['верх'], width: L * .4, size: 28 });
      for (const [x, y] of [[0, W], [L, W], [L, 0]]) arrows.push({ path: [[x, y, up + z - 4], [x, y, up + 8]] });
      s.label([L * .42, W - T / 2, up], [-2.4, 4.6], 'тонка смужка клею');
      s.pad = [1, 1.4, 1.8, 1.4];
      s.alt = 'На кромки стінок нанесено клей, верх опускають на рамку';
    },

    sandout() {
      const w = Math.min(66, L * .32), d = Math.min(44, W * .4), y = W * .3 + d / 2;
      closed();
      sander(L * .32, W * .3, H, w, d);
      arrows.push({ path: [[L * .32 + w + 10, y, H], [L - 14, y, H]], dark: true }, { path: [[L * .32 - 8, y, H], [14, y, H]], dark: true });
      s.label([L * .4, W, H - T], [-2.2, 5.4], 'стик має бути рівний');
      s.pad = [1.2, 1.4, 1.6, 1.4];
      s.alt = 'Закриту коробку шліфують бруском уздовж волокон';
    },

    mark() {
      for (const i of [...base(), ...cover()]) {
        const tape = (face) => i.decals.push({
          face, fill: '#fff4d2',
          a: [-1e3, -1e3, i.lid ? cut : cut - tapeWidth], b: [1e3, 1e3, i.lid ? cut + tapeWidth : cut],
        });
        if (i.id.startsWith('front')) tape(1);
        if (/^(front|right|back)/.test(i.id)) tape(0);
      }
      lines.push({ path: [[L, W * .3, H - T * .3], [L, W * .3, Math.max(T, cut - tapeWidth - 16)]], kind: 'pencil', width: 3 }, cutLine);
      dims.push({ from: [0, W, cut], to: [0, W, H], out: [-1, 1, 0], text: `${K} мм` });
      s.label([L, W * .3, H - T * .6], [2.6, -3], 'риска');
      s.label([L * .45, W, cut], [-1.6, 4.6], 'лінія на стрічці');
      s.pad = [1.8, 3, 1.8, 4];
      s.alt = 'Коробку обклеєно стрічкою, на ній червона лінія розрізу';
    },

    saw() {
      // Коробка лежить на боці: z стає x, x стає y, y стає z
      const tip = (id, a, b, grain, extra) => s.add(id, [a[2], a[0], a[1]], [b[2], b[0], b[1]], [1, 2, 0][grain], extra);
      const part = (tag, z0, z1) => {
        tip('back' + tag, [0, 0, z0], [L, T, z1], 0);
        tip('left' + tag, [0, T, z0], [T, W - T, z1], 1);
        tip('right' + tag, [L - T, T, z0], [L, W - T, z1], 1);
        tip('front' + tag, [0, W - T, z0], [L, W, z1], 0);
      };
      const kerf = .7, mid = L * .5, foot = Math.min(24, cut - 6);
      tip('floor', [0, 0, 0], [L, W, T], 0);
      part('-0', T, cut - kerf);
      part('-1', cut + kerf, H - T);
      tip('roof', [0, 0, H - T], [L, W, H], 0);
      for (const i of items) if (/-[01]$/.test(i.id)) for (const face of [1, 2]) {
        i.decals.push({ face, a: [cut - tapeWidth, -1e3, -1e3], b: [cut + tapeWidth, 1e3, 1e3], fill: '#fff4d2' });
      }
      s.add('bench', [-44, -40, -28], [cut - 9, L + 30, 0], 1, { mat: 'bench' });
      s.add('pad', [3, mid - 18, W], [foot, mid + 18, W + 7], 1, { mat: 'block' });
      s.add('screw', [10, mid - 3, W + 7], [16, mid + 3, W + 32], 2, { mat: 'steel' });
      s.add('arm', [-62, mid - 6, W + 32], [20, mid + 6, W + 44], 0, { mat: 'dark' });
      s.add('spine', [-62, mid - 6, -40], [-50, mid + 6, W + 32], 2, { mat: 'dark' });

      const z = W - T * .8, y0 = -46, y1 = L + 56;
      s.add('saw', [cut - .6, y0, z], [cut + .6, L + 116, W + 64], 0, {
        framed: true,
        draw: ({ at, polygon, print }) => {
          const p = (y, q) => at([cut, y, q]);
          const blade = [p(y1, z + 48), p(y0, z + 20)];
          for (let y = y0; y < y1; y += 7) blade.push(p(y, z), p(y + 3.5, z + 4));
          blade.push(p(y1, z));
          const handle = [[50, 0], [48, 54], [62, 62], [92, 62], [110, 52], [114, 20], [106, -4], [88, -10], [68, -4]].map(([y, q]) => p(L + y, z + q));
          const hole = [[68, 42], [92, 44], [97, 18], [88, 8], [72, 12]].map(([y, q]) => p(L + y, z + q));
          const grip = polygon(handle) + polygon(hole), color = print ? '#8a93a5' : '#22304f';
          return `<path d="${polygon(blade)}" fill="${print ? '#e8ecf2' : '#dfe6ee'}" stroke="#56647b" stroke-width="1.2" stroke-linejoin="round"/>`
            + `<path d="${grip}" fill="${color}" fill-rule="evenodd" stroke="#0e182d" stroke-width="5" stroke-linejoin="round"/>`
            + `<path d="${grip}" fill="${color}" fill-rule="evenodd"/>`;
        },
      });
      lines.push({ path: [[cut, L, W], [cut, L, 0]], kind: 'cut', width: 3 });
      arrows.push({ path: [[cut, -10, W + 76], [cut, L * .62, W + 76]], both: true });
      s.label([H, L * .42, W * .45], [1.8, 2.8], 'кришка звисає|за край верстака');
      s.label([-50, mid, W + 38], [-1.4, 2.6], 'струбцина|біля дна');
      s.ground = -28;
      s.pad = [1.6, 1.4, 2, 1.4];
      s.alt = 'Коробка лежить на боці на краю верстака, закріплена біля дна. Ножівка йде по лінії розрізу';
    },

    flat() {
      const e = Math.round(gap * 1.1);
      cover('wood', 0, -cut + .02, {});
      base('wood', W + e * 2 + gap * .5, -3);
      s.add('sheet', [-e, -e, -3], [L + e, W + e, 0], 0, { mat: 'sand' });
      swirl(.01, e * .5);
      s.label([L, W * .4, 1], [2.2, 2.8], 'розрізом|донизу');
      s.ground = -3;
      s.pad = [1, 1.6, 1.2, 1.2];
      s.alt = 'Кришку розрізом донизу водять по шліфувальному папері, низ стоїть поруч';
    },

    finish() {
      const y = W + gap * 1.1, x = L * .26, mid = y + W / 2;
      base('lac');
      cover('lac', y, -cut, {});
      s.add('brush1', [x, mid - 15, K], [x + 22, mid + 15, K + 7], 0, { mat: 'hair' });
      s.add('brush2', [x + 22, mid - 16, K + 1], [x + 36, mid + 16, K + 9], 0, { mat: 'steel' });
      s.add('brush3', [x + 36, mid - 6, K + 3], [x + 116, mid + 6, K + 9], 0, { mat: 'dark' });
      arrows.push({ path: [[x - 6, mid, K], [12, mid, K]], dark: true });
      s.label([L * .12, y + W, K * .6], [-1, 3.2], 'суши окремо');
      s.pad = [1, 1.4, 2.2, 1.4];
      s.alt = 'Низ і кришку лакують окремо';
    },

    hinge() {
      base('lac'); cover('lac');
      const up = Math.min(16, K - 3), down = Math.min(16, cut - T), steel = 'steel';
      [L * .2, L * .8].forEach((x, n) => {
        const a = x - 15, b = x + 15, y = W + 1.8;
        const screws = (z) => [[1, x - 9, y, z], [1, x + 9, y, z]];
        s.add('leaf' + n,  [a, W, cut + 2],    [b, y, cut + up],      0, { mat: steel, screws: screws(cut + up * .6) });
        s.add('leaf+' + n, [a, W, cut - down], [b, y, cut - 2],       0, { mat: steel, screws: screws(cut - down * .6) });
        s.add('pin' + n,   [a, W, cut - 2],    [b, W + 5.5, cut + 2], 0, { mat: steel });
      });
      s.label([L * .2, W + 5, cut], [2.2, -3.4], 'вісь завіси|на розрізі');
      s.label([L * .72, W, T * .5], [-2, 1.8], 'це задній бік');
      s.pad = [1.2, 1.4, 2, 1.4];
      s.alt = 'Дві завіси на задньому боці коробки, вісь збігається з розрізом';
    },

    rim(mat = 'wood') {
      const lift = K + gap * .9;
      base(mat);
      slats();
      cover(mat, 0, lift, { fly: true });
      for (const x of [0, L]) arrows.push({ path: [[x, W, cut + lift - 6], [x, W, cut + LIP + 4]] });
      s.label([L - T - RIM / 2, W * .4, cut + LIP], [3, -1.2], `виступ|${LIP} мм`);
      s.pad = [1, 4.4, 1.4, 1.4];
      s.alt = 'Усередині низу стоять тонкі планки, на них сідає кришка';
    },

    final() { draw.open(); },
  };

  (draw[name] || draw.open)();
  return s;
}

// ------------------------------------------------------------------- кроки ---

function steps(cfg) {
  const { T, K, lid } = cfg;
  const all = {
    kit: {
      stage: 'Підготовка', title: 'Перевір комплект',
      text: [
        'Розклади дощечки парами: дно й верх, дві довгі стінки, дві короткі. Поклади деталі пари одна на одну, вони мають збігтися. Розміри звір на вкладці «Креслення».',
        'Пласть — це широкий бік дощечки, кромка — вузький довгий бік, а торець — там, де волокна перерізано впоперек.',
      ],
      checks: ['Є всі шість дощечок', 'Деталі в парах однакові'],
    },
    dry: {
      stage: 'Підготовка', title: 'Склади насухо',
      text: [
        'Склади коробку без клею. Короткі стінки стоять між довгими: торець короткої впирається в пласть довгої. Перевір косинцем усі чотири кути.',
        'Пронумеруй кути олівцем на кромках: 1–1, 2–2, 3–3, 4–4. Під час склеювання не переплутаєш.',
        'Бачиш щілину? Покажи вчителю, доки не взяв клей.',
      ],
      checks: ['У кутах немає щілин', 'Косинець прилягає в усіх кутах', 'Кути пронумеровано'],
    },
    sandin: {
      stage: 'Підготовка', title: 'Відшліфуй зсередини',
      text: [
        'Прошліфуй боки, які будуть усередині: спершу зерном 120, потім 180. Води бруском уздовж волокон. У склеєній коробці до кутів уже не дістанеш.',
        'Торці й кромки не шліфуй: вони заокругляться, і в кутах будуть щілини.',
      ],
      checks: ['Внутрішні боки гладенькі', 'Пил зметено щіткою'],
    },
    prime: {
      stage: 'Стінки', title: 'Проґрунтуй торці клеєм',
      text: ['Намасти торці коротких стінок тонким шаром ПВА й зачекай 2 хвилини. Торець вбирає клей, як губка. Без цього шару клею у шві не вистачить.'],
      timer: { seconds: 120, start: 'Запустити 2 хвилини', done: 'Час вийшов, нанось другий шар' },
      checks: ['Клей є на всіх чотирьох торцях', 'Перший шар вбрався'],
    },
    walls: {
      stage: 'Стінки', title: 'Склей стінки',
      text: [
        'Нанеси на торці другий шар. Постав стінки за номерами на рівний стіл, застелений плівкою, і стягни струбцинами через дощечки-підкладки.',
        `Виміряй обидві діагоналі. Однакові, близько ${diagonal(cfg)} мм? Кути прямі. Одна довша? Стисни рамку вздовж неї.`,
        'Зайвий клей одразу зніми вологою ганчіркою, особливо всередині.',
      ],
      checks: ['Діагоналі однакові', 'Патьоків клею немає'],
      pause: 'Тримай у струбцинах щонайменше 20 хвилин. Наступний крок буде на іншому уроці: повну міцність клей набирає за добу.',
    },
    level: {
      stage: 'Закрита коробка', title: 'Вирівняй кромки',
      text: [
        'Поклади аркуш шліфувального паперу на рівний стіл і води по ньому рамкою по колу. Потім переверни рамку й так само вирівняй другий бік.',
        'Кромки всіх чотирьох стінок мають стати на один рівень, інакше під дном лишиться щілина.',
      ],
      checks: ['Рамка стоїть рівно й не хитається', 'Дно й верх прилягають без щілин'],
    },
    close: {
      stage: 'Закрита коробка', title: 'Закрий коробку',
      text: [
        'Нанеси клей тонкою смужкою посередині кромок. Зайвий потече всередину, а там його вже не витреш.',
        'Спершу приклей дно, потім верх. Вирівняй краї та притисни струбцинами або вантажем.',
      ],
      warn: 'Жодного цвяха чи шурупа: тут пройде ножівка.',
      checks: ['Дно й верх не з’їхали', 'Металу в коробці немає'],
      pause: 'Клей сохне до наступного уроку.',
    },
    sandout: {
      stage: 'Закрита коробка', title: 'Відшліфуй зовні',
      text: [
        'Зніми засохлий клей і виступи зерном 120, тоді пройди зерном 180 уздовж волокон.',
        'Папір обгорни навколо бруска: від самої руки грані заокругляться.',
      ],
      checks: ['Дно й верх урівень зі стінками', 'Слідів клею немає'],
    },
    mark: {
      stage: 'Розріз', title: 'Познач лінію розрізу',
      text: [
        `Обклей коробку по колу малярною стрічкою: на ній добре видно лінію, і деревина менше сколюється. Від верху відміряй ${K} мм на кожному боці та проведи лінію за косинцем.`,
        'На короткому боці проведи одну риску згори донизу. Стрічку потім знімеш, а кінці риски лишаться й підкажуть, яким боком ставити кришку.',
      ],
      checks: ['Лінія зійшлася там, де почалася', 'Риска є на короткому боці'],
      teacher: { text: 'Лінію перевірено' },
    },
    saw: {
      stage: 'Розріз', title: 'Розпиляй коробку',
      text: [
        'Поклади коробку набік, щоб кришка звисала за край верстака, і закріпи біля дна: там коробка найміцніша.',
        `Починай від кута: там видно лінію одразу на двох боках. Зроби по ній неглибокий пропил з усіх чотирьох боків. Потім допилюй бік за боком, повертаючи коробку. Щоразу пиляй тільки на товщину стінки, ${T} мм.`,
        'Перед останнім боком встав у пропили смужки картону й обмотай коробку стрічкою. Тоді полотно не затисне, а кришка не відламається.',
      ],
      warn: 'Вільну руку тримай далі від полотна. На ножівку не тисни. Тирсу змітай щіткою, не здувай.',
      teacher: { text: 'Коробку закріплено надійно', first: true },
      checks: ['Пропил іде по лінії з усіх боків', 'Кришка відділилася'],
    },
    flat: {
      stage: 'Розріз', title: 'Притри половинки',
      text: [
        'Зніми стрічку. Потри кожну половинку об шліфувальний папір на рівному столі, розрізом донизу, по колу. Спершу зерно 120, потім 180.',
        'Склади половинки за рискою й подивися на світло: щілини не має бути.',
      ],
      checks: ['Кришка лежить щільно', 'Кришка не хитається'],
    },
    finish: {
      stage: 'Оздоблення', title: 'Оздоб і полакуй',
      text: [
        'Малюнок, випалювання чи розпис роби зараз. Потім зітри риску, змети пил і нанеси тонкий шар лаку або воску вздовж волокон.',
        'Коли висохне, злегка пройди зерном 240 і нанеси другий шар. Низ і кришку суши окремо, інакше склеяться.',
      ],
      warn: 'Провітрюй майстерню, поки лакуєш і поки лак сохне.',
      checks: ['Патьоків немає', 'Низ і кришка сохнуть окремо'],
      pause: 'Скільки сохне лак, дивись на банці. Далі працюй, коли поверхня не липне.',
    },
    hinge: {
      stage: 'Оздоблення', title: 'Постав завіси',
      text: [
        'Склади коробку й приклади дві завіси ззаду, на однаковій відстані від країв. Вісь завіси має йти точно по розрізу.',
        'Познач отвори, наколи їх шилом і вкрути шурупи.',
      ],
      warn: `Шурупи бери коротші за ${T} мм, інакше вилізуть усередину.`,
      checks: ['Кришка відкривається легко', 'Краї кришки й низу збігаються'],
    },
    rim: {
      stage: 'Оздоблення', title: 'Постав бортик',
      text: [
        `Встав усередину низу чотири тонкі планки так, щоб вони виступали над краєм на ${LIP} мм. Приміряй кришку: вона має сідати без зусилля.`,
        'Приклей планки до стінок низу. Кришку не клей.',
      ],
      checks: ['Кришка сідає й знімається легко', 'Кришка не совається'],
    },
    final: {
      stage: 'Оздоблення', title: 'Оціни свою роботу', rating: true, checks: [],
      text: ['Постав собі бали за кожним критерієм і покажи шкатулку. Оцінку ставить учитель.'],
    },
  };
  const order = ['kit', 'dry', 'sandin', 'prime', 'walls', 'level', 'close', 'sandout', 'mark', 'saw', 'flat',
    ...(lid === 'rim' ? ['rim', 'finish'] : ['finish', 'hinge']), 'final'];
  return order.map((id) => ({ id, ...all[id] }));
}

// -------------------------------------------------------- деталі й креслення ---

function parts(cfg) {
  const { L, W, H, T, K, lid } = cfg, { wall, short } = inner(cfg);
  const list = [
    { name: 'Довга стінка', count: 2, size: `${L} × ${wall} × ${T}` },
    { name: 'Коротка стінка', count: 2, size: `${short} × ${wall} × ${T}` },
    { name: 'Дно й верх', count: 2, size: `${L} × ${W} × ${T}` },
  ];
  if (lid === 'rim') {
    const high = H - K - T + LIP - 1;
    list.push({ name: 'Планка бортика довга', count: 2, size: `${L - 2 * T} × ${high} × ${RIM}` },
      { name: 'Планка бортика коротка', count: 2, size: `${short - 2 * RIM} × ${high} × ${RIM}` });
  }
  return list;
}

function kit({ T, lid }) {
  const hinged = lid !== 'rim';
  return [
    ['Інструменти', ['олівець, лінійка, косинець', 'ножівка з дрібним зубом', 'дві струбцини або малярна стрічка', 'брусок для шліфування',
      'пензель для клею та лаку', 'щітка для тирси', ...(hinged ? ['шило, викрутка'] : [])]],
    ['Матеріали', ['дощечки за таблицею', 'клей ПВА столярний', 'шліфувальний папір: зерно 120, 180, 240', 'малярна стрічка, смужки картону',
      'плівка на стіл, волога ганчірка', 'лак або віск', ...(hinged ? [`2 завіси, шурупи коротші за ${T} мм`] : [])]],
  ];
}

/** Креслення: вигляди спереду, збоку, зверху. */
function drawing(cfg, width) {
  const { L, W, H, T, K } = cfg, size = 15;
  const left = 46, middle = 74, right = 8, top = 26, between = 58;
  const k = Math.min((width - left - middle - right) / (L + W), 2.2);
  const x0 = (width - (left + middle + right + (L + W) * k)) / 2 + left, x1 = x0 + L * k + middle;
  const y0 = top, y1 = y0 + H * k + between, height = y1 + W * k + 36;
  const t = T * k, l = L * k, w = W * k, h = H * k, c = K * k;

  const box = (x, y, a, b) => `<rect x="${x}" y="${y}" width="${a}" height="${b}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
  const line = (xa, ya, xb, yb, kind = 'edge') => {
    const [color, thick] = { edge: ['ink', 2], hidden: ['ink', 1], dim: ['mute', 1], cut: ['cut', 2.6] }[kind];
    return `<path d="M${xa} ${ya}L${xb} ${yb}" stroke="var(--${color})" stroke-width="${thick}"${kind === 'hidden' ? ' stroke-dasharray="6 4"' : ''}/>`;
  };
  const number = (x, y, value, extra = '', color = 'ink') =>
    `<text x="${x}" y="${y}" fill="var(--${color})" font-size="${size}" font-weight="700" text-anchor="middle" ${extra}>${value}</text>`;
  const tip = (x, y, deg) => `<path d="M0 0L-8 3L-8 -3Z" fill="var(--mute)" transform="translate(${x} ${y}) rotate(${deg})"/>`;
  const across = (a, b, y, from, value) => line(a, from, a, y + 5, 'dim') + line(b, from, b, y + 5, 'dim') + line(a, y, b, y, 'dim')
    + tip(a, y, 180) + tip(b, y, 0) + number((a + b) / 2, y - 5, value);
  const along = (a, b, x, from, value, color) => {
    const over = x > from ? 5 : -5;
    return line(from, a, x + over, a, 'dim') + line(from, b, x + over, b, 'dim') + line(x, a, x, b, 'dim') + tip(x, a, -90) + tip(x, b, 90)
      + number(0, 0, value, `transform="translate(${x - 5} ${(a + b) / 2}) rotate(-90)"`, color);
  };
  const name = (x, y, value) => `<text x="${x}" y="${y}" fill="var(--mute)" font-size="${size}">${value}</text>`;

  const front = name(x0, y0 - 9, 'Спереду') + box(x0, y0, l, h) + line(x0, y0 + t, x0 + l, y0 + t) + line(x0, y0 + h - t, x0 + l, y0 + h - t)
    + line(x0 + t, y0 + t, x0 + t, y0 + h - t, 'hidden') + line(x0 + l - t, y0 + t, x0 + l - t, y0 + h - t, 'hidden')
    + line(x0 - 7, y0 + c, x0 + l + 7, y0 + c, 'cut');
  const side = name(x1, y0 - 9, 'Збоку') + box(x1, y0, w, h) + line(x1, y0 + t, x1 + w, y0 + t) + line(x1, y0 + h - t, x1 + w, y0 + h - t)
    + line(x1 + t, y0 + t, x1 + t, y0 + h - t) + line(x1 + w - t, y0 + t, x1 + w - t, y0 + h - t)
    + line(x1 - 7, y0 + c, x1 + w + 7, y0 + c, 'cut');
  const plan = name(x0, y1 - 9, 'Зверху') + box(x0, y1, l, w) + line(x0, y1 + t, x0 + l, y1 + t, 'hidden') + line(x0, y1 + w - t, x0 + l, y1 + w - t, 'hidden')
    + line(x0 + t, y1 + t, x0 + t, y1 + w - t, 'hidden') + line(x0 + l - t, y1 + t, x0 + l - t, y1 + w - t, 'hidden');
  const sizes = along(y0, y0 + h, x0 - 22, x0 - 3, H) + along(y0, y0 + c, x0 + l + 34, x0 + l + 4, K, 'cut')
    + across(x1, x1 + w, y0 + h + 28, y0 + h + 3, W) + across(x0, x0 + l, y1 + w + 28, y1 + w + 3, L);
  const note = x1 + 30 < width
    ? `<text fill="var(--ink)" font-size="${size}"><tspan x="${x1}" y="${y1 + 18}">дощечки</tspan><tspan x="${x1}" y="${y1 + 37}">${T} мм</tspan></text>` : '';

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="FiraC,'Arial Narrow',sans-serif" role="img"`
    + ` aria-label="Креслення: вигляд спереду ${L} на ${H}, збоку ${W} на ${H}, зверху ${L} на ${W} мм. Лінія розрізу за ${K} мм від верху">`
    + front + side + plan + sizes + note + '</svg>';
}

// ------------------------------------------------------------------ учителю ---

function validate({ L, W, H, T, K }) {
  if ([L, W, H, T, K].some((v) => !(v > 0))) return 'Уведіть усі розміри.';
  if (T < 4 || T > 25) return 'Товщина дощечок має бути від 4 до 25 мм.';
  if (L > 500 || W > 400 || H > 350) return 'Для такої коробки ця картка завелика: межа 500 × 400 × 350 мм.';
  if (L < W) return 'Довжина має бути не менша за ширину.';
  if (W - 2 * T < 30 || H - 2 * T < 30) return 'Усередині має лишитися хоча б 30 мм: збільште ширину чи висоту або візьміть тонші дощечки.';
  if (K < T + 8) return `Кришка занизька: розріз зачепить верх. Щонайменше ${T + 8} мм.`;
  if (K > H - T - 15) return `Кришка зависока: розріз зачепить дно. Щонайбільше ${H - T - 15} мм.`;
  return '';
}

/** Скільки смуг дощечок піде на клас і що підготувати до уроку. */
function advice(cfg, students, spare) {
  const { L, W, T, lid } = cfg, { wall, short } = inner(cfg), sets = students + spare, saw = 3;
  const metres = (mm) => (Math.ceil(mm / 100) / 10).toFixed(1).replace('.', ',');
  const walls = 2 * sets * (L + short + 2 * saw), plates = 2 * sets * (L + saw);
  const strips = wall === W
    ? `Смуги ${wall} мм завширшки піде ${metres(walls + plates)} м.`
    : `Смуги ${wall} мм завширшки піде ${metres(walls)} м, смуги ${W} мм завширшки піде ${metres(plates)} м.`;
  return {
    summary: `${strips} Пропил ${saw} мм на кожну деталь враховано.`,
    prepare: [
      'Торці коротких стінок спиляйте рівно під 90°. На них тримається вся коробка, і перекіс одразу дає щілину в куті.',
      'Парні дощечки мають бути однакової довжини, а всі разом однієї товщини.',
      `На рамку треба дві струбцини, на весь клас ${2 * students}. Якщо стільки немає, рамку стягне малярна стрічка або джгут, а дно й верх притисне вантаж.`,
      ...(lid === 'hinge' ? [`Завіс треба ${2 * students}. ${T < 8 ? 'Для шурупів така дощечка затонка, краще візьміть знімну кришку.' : `Шурупи мають бути коротші за ${T} мм.`}`] : []),
      'Перший розріз покажіть самі на пробній коробці. Пропил разом зі шліфуванням забере близько 2 мм висоти.',
    ],
  };
}

export default {
  id: 'shkatulka',
  title: 'Дерев’яна шкатулка',
  grade: '6–7 клас',
  material: 'дерево',
  lead: 'Шість дощечок, один розріз',
  about: 'Склеюєш закриту коробку, а тоді розпилюєш її на низ і кришку. Тому кришка точно збігається з низом. Шипів немає: торець короткої стінки приклеюєш до пласті довгої.',

  defaults: { L: 200, W: 120, H: 100, T: 10, K: 30, lid: 'hinge' },
  summary: ({ L, W, H, T, K }) => `${L} × ${W} × ${H} мм, дощечки ${T} мм, кришка ${K} мм`,
  sizes: [['L', 'Довжина'], ['W', 'Ширина'], ['H', 'Висота'], ['T', 'Товщина дощечок'], ['K', 'Висота кришки']],
  choices: [{ key: 'lid', title: 'Кришка', options: [['hinge', 'на завісах'], ['rim', `знімна, з бортиком із планок ${RIM} мм`]] }],

  looks: [['parts', 'Деталі'], ['box', 'Коробка'], ['open', 'Готова']],
  cover: 'open',
  scene, steps, parts, kit, drawing, validate, advice,

  // Критерій, далі що означає 3, 2 і 1 бал
  criteria: [
    ['Складання', 'кути прямі, щілин немає', 'одна невелика щілина', 'щілини в кількох кутах'],
    ['Розріз', 'рівний, кришка прилягає всюди', 'кришка трохи хитається', 'щілину видно по всьому боку'],
    ['Шліфування', 'гладенько, слідів клею немає', 'є подряпини або плями клею', 'багато нерівностей'],
    ['Оздоблення', 'лак рівний, кришка ходить легко', 'є патьоки або кришка чіпляє', 'кришка не закривається'],
  ],
};
