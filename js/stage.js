// stage.js: велике синє поле з малюнком. Між малюнками деталі плавно перелітають на нові місця.

import { fit, paint, clamp } from './iso.js';
import { esc } from './ui.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const mix = (a, b, t) => a + (b - a) * t;

export class Stage {
  constructor(host) {
    this.host = host;
    this.now = null;                 // що намальовано: { scene, view, size }
    this.frame = 0;
    this.observer = new ResizeObserver(() => this.now && !this.frame && this.scene(this.now.scene, { still: true }));
    this.observer.observe(host);
  }

  box() {
    const r = this.host.getBoundingClientRect();
    return { w: Math.max(200, r.width), h: Math.max(120, r.height) };
  }

  svg() {
    let svg = this.host.firstElementChild;
    if (svg?.tagName !== 'svg') {
      this.host.innerHTML = '<svg role="img"></svg>';
      svg = this.host.firstElementChild;
    }
    return svg;
  }

  draw(state, notes) {
    const { w, h } = this.box(), svg = this.svg();
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('aria-label', state.scene.alt);
    svg.innerHTML = paint(state.scene, state.view, { size: state.size, w, h, notes });
  }

  /** Показати намальовану сцену. still — без руху, time — скільки летять деталі, мс. */
  scene(scene, { still = false, time = 620 } = {}) {
    const { w, h } = this.box(), size = w < 520 ? 15 : 17;
    const from = this.now, to = { scene, size, view: fit(scene, w, h, size) };
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    if (!from || still || calm.matches) {
      this.now = to;
      this.draw(to, 1);
      return;
    }

    const known = new Map(from.scene.items.map((i) => [i.id, i]));
    const before = (item) => origin(known, item);
    const hinge0 = from.scene.hinge, angle0 = hinge0?.angle || 0, hinge = scene.hinge || hinge0;
    const start = performance.now();

    const tick = (moment) => {
      const t = clamp((moment - start) / time, 0, 1), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      if (t >= 1) {
        this.frame = 0;
        this.now = to;
        this.draw(to, 1);
        return;
      }
      const items = scene.items.map((item) => {
        if (item.draw) return item;
        const old = before(item);
        if (!old || old.draw || old.axis !== item.axis || old.shape?.length !== item.shape?.length) {      // нова деталь опускається згори
          const lift = (1 - e) * 36, up = ([x, y, z]) => [x, y, z + lift];
          return { ...item, a: up(item.a), b: up(item.b), ...carry(item, item.shape, [0, 0, lift]), fade: e };
        }
        const a = item.a.map((v, i) => mix(old.a[i], v, e)), b = item.b.map((v, i) => mix(old.b[i], v, e));
        const shape = item.shape?.map((p, i) => p.map((v, n) => mix(old.shape[i][n], v, e)));
        return {
          ...item, lid: item.lid || (angle0 && old.lid), a, b,
          ...(shape && { ...carry(item, null, a.map((v, i) => (v + b[i] - item.a[i] - item.b[i]) / 2)), shape }),
          ...(shape && old.holes.length === item.holes.length && { holes: item.holes.map((h, i) => ({ ...h, at: h.at.map((v, n) => mix(old.holes[i].at[n], v, e)) })) }),
        };
      });
      this.now = {
        size,
        view: { k: mix(from.view.k, to.view.k, e), x: mix(from.view.x, to.view.x, e), y: mix(from.view.y, to.view.y, e) },
        scene: { ...scene, items, hinge: (scene.hinge || angle0) && hinge ? { ...hinge, angle: mix(angle0, scene.hinge?.angle || 0, e) } : null },
      };
      this.draw(this.now, t > .7 ? (t - .7) / .3 : 0);
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** Показати фото кроку. */
  photo(url, alt) {
    cancelAnimationFrame(this.frame);
    this.now = null;
    this.host.innerHTML = `<img src="${esc(url)}" alt="${esc(alt)}">`;
  }

  /** Немає ні малюнка, ні фото: велике число або слово. */
  sign(text) {
    cancelAnimationFrame(this.frame);
    this.now = null;
    this.host.innerHTML = `<div class="sign" aria-hidden="true">${esc(text)}</div>`;
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
  }
}

/** Деталь довільного обрису зсунулася на d: отвори й лінії на ній рухаються разом із нею. */
function carry({ axis, holes, over, cuts }, shape, d) {
  if (!axis) return {};
  const flat = [d[0], d[axis === 1 ? 2 : 1]], shift = (p) => p.map((v, i) => v + (p.length === 2 ? flat : d)[i]);
  return { ...(shape && { shape: shape.map(shift) }), holes: holes.map((h) => ({ ...h, at: shift(h.at) })), cuts: cuts?.map((line) => line.map(shift)), over: over?.map((m) => ({ ...m, path: m.path.map(shift) })) };
}

/** Звідки летить деталь. Стінка, розрізана на дві частини, починає з цілої, і навпаки. */
function origin(known, item) {
  const same = known.get(item.id);
  if (same) return same;
  const whole = /[01]$/.test(item.id) && known.get(item.id.slice(0, -1));
  if (whole) {
    const high = item.b[2] - item.a[2];
    return item.id.endsWith('0')
      ? { ...whole, b: [whole.b[0], whole.b[1], whole.a[2] + high] }
      : { ...whole, a: [whole.a[0], whole.a[1], whole.b[2] - high] };
  }
  const low = known.get(`${item.id}0`), high = known.get(`${item.id}1`);
  return low && high && { ...low, b: high.b };
}
