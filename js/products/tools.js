// tools.js: інструменти з брусків, спільні для різних виробів. Перший параметр — сцена з createScene().

/** Брусок, обгорнутий шліфувальним папером. */
export function sander(s, x, y, z, w = 66, d = 44) {
  s.add('paper', [x, y, z], [x + w, y + d, z + 2.5], 0, { mat: 'sand' });
  s.add('cork', [x, y, z + 2.5], [x + w, y + d, z + 26], 0, { mat: 'block' });
}

/** Ножівка стоїть упоперек у площині x: ріже деталь від y = 0 до y = to, зуби на висоті z. */
export function handsaw(s, { x, to, z, top }) {
  const y0 = -46, y1 = to + 56;
  s.add('saw', [x - .6, y0, z], [x + .6, to + 116, top], 0, {
    framed: true,
    draw: ({ at, polygon, print }) => {
      const p = (y, q) => at([x, y, q]);
      const blade = [p(y1, z + 48), p(y0, z + 20)];
      for (let y = y0; y < y1; y += 7) blade.push(p(y, z), p(y + 3.5, z + 4));
      blade.push(p(y1, z));
      const handle = [[50, 0], [48, 54], [62, 62], [92, 62], [110, 52], [114, 20], [106, -4], [88, -10], [68, -4]].map(([y, q]) => p(to + y, z + q));
      const hole = [[68, 42], [92, 44], [97, 18], [88, 8], [72, 12]].map(([y, q]) => p(to + y, z + q));
      const grip = polygon(handle) + polygon(hole), color = print ? '#8a93a5' : '#22304f';
      return `<path d="${polygon(blade)}" fill="${print ? '#e8ecf2' : '#dfe6ee'}" stroke="#56647b" stroke-width="1.2" stroke-linejoin="round"/>`
        + `<path d="${grip}" fill="${color}" fill-rule="evenodd" stroke="#0e182d" stroke-width="5" stroke-linejoin="round"/>`
        + `<path d="${grip}" fill="${color}" fill-rule="evenodd"/>`;
    },
  });
}

/** Верстак, край якого на x = edge, і струбцина, що тримає деталь висотою top посередині (y = mid). */
export function benchClamp(s, { edge, long, mid, top, foot }) {
  s.add('bench', [-44, -40, -28], [edge, long + 30, 0], 1, { mat: 'bench' });
  s.add('pad', [3, mid - 18, top], [foot, mid + 18, top + 7], 1, { mat: 'block' });
  s.add('screw', [10, mid - 3, top + 7], [16, mid + 3, top + 32], 2, { mat: 'steel' });
  s.add('arm', [-62, mid - 6, top + 32], [20, mid + 6, top + 44], 0, { mat: 'dark' });
  s.add('spine', [-62, mid - 6, -40], [-50, mid + 6, top + 32], 2, { mat: 'dark' });
}
