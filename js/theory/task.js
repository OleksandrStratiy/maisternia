// Завдання «Спробуй» наприкінці уроку. Малюнок на аркуші 400 × 300, керування під ним.
//
//   slide   повзунок: { label, unit, min, max, step, rounds: [{ ask, start, … }], drag, draw, judge, note }
//             draw(значення, раунд, чи вже спробували) → вміст svg; judge(значення, раунд) → [чи добре, пояснення]
//             drag(x) — яке значення відповідає точці x на малюнку: його можна тягнути пальцем
//   order   порядок: { ask, items: [[id, назва]], shuffle, draw(вибрані), judge(вибрані) }
//   trace   обвести контур: { ask, outline }

import { $, esc, icon } from '../ui.js';
import { comma, words, wood } from './art.js';

const paper = (host) => {
  host.innerHTML = '<svg class="try" viewBox="0 0 400 300" role="img" aria-label="Малюнок до завдання"></svg>';
  return host.firstElementChild;
};
const spot = (svg, e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
const verdict = ([ok, text]) => `<div class="verdict${ok ? ' ok' : ''}">${icon(ok ? 'check' : 'warn')}<p>${esc(text)}</p></div>`;

/** Показати завдання. host — синє поле, box — місце під керування, done — виконано. Повертає функцію прибирання. */
export function runTask(task, host, box, done) {
  return { slide, order, trace }[task.kind](task, paper(host), box, done);
}

function slide(task, svg, box, done) {
  let round = 0, value, tried, answer;
  const now = () => task.rounds[round], text = () => (task.hideValue ? '' : `${comma(value)}${task.unit}`);
  const fix = (v) => Math.min(task.max, Math.max(task.min, Math.round(v / task.step) * task.step));

  function draw() {
    svg.innerHTML = task.draw(value, now(), tried);
    $('output', box).textContent = text();
    $('.answer', box).innerHTML = answer ? verdict(answer) : '';
    const last = round === task.rounds.length - 1, next = $('[data-check]', box);
    next.textContent = !answer?.[0] ? 'Перевірити' : last ? 'Ще раз' : 'Далі';
  }
  function set(v) {
    if (fix(v) === value) return;
    value = fix(v); tried = false; answer = null;
    $('input', box).value = value;
    draw();
  }
  function open(n) {
    round = n; value = now().start; tried = false; answer = null;
    box.innerHTML = `${task.rounds.length > 1 ? `<p class="where">Завдання ${n + 1} з ${task.rounds.length}</p>` : ''}<p class="ask">${esc(now().ask)}</p>
      <label class="slide" for="task-value"><span>${esc(task.label)} <output></output></span></label>
      <div class="slide-row"><button type="button" class="mini" data-by="-1" aria-label="Менше">−</button>
        <input id="task-value" type="range" min="${task.min}" max="${task.max}" step="${task.step}" value="${value}">
        <button type="button" class="mini" data-by="1" aria-label="Більше">+</button></div>
      <button type="button" class="go" data-check></button><div class="answer" role="status"></div>${task.note ? `<p class="mute"><small>${esc(task.note)}</small></p>` : ''}`;
    draw();
  }
  box.oninput = (e) => { if (e.target.id === 'task-value') set(Number(e.target.value)); };
  box.onclick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.by) set(value + button.dataset.by * task.step);
    else if ('check' in button.dataset) {
      if (answer?.[0]) { open(round === task.rounds.length - 1 ? 0 : round + 1); return; }
      tried = true;
      answer = task.judge(value, now());
      if (answer[0] && round === task.rounds.length - 1) done();
      draw();
    }
  };
  const pull = (e) => { if (e.buttons) set(task.drag(spot(svg, e)[0])); };
  svg.onpointerdown = (e) => { svg.setPointerCapture(e.pointerId); pull(e); };
  svg.onpointermove = pull;
  open(0);
}

function order(task, svg, box, done) {
  let list = [], answer = null;
  const title = (id) => task.items.find((i) => String(i[0]) === id)[1];
  function draw() {
    svg.innerHTML = task.draw(list);
    box.innerHTML = `<p class="ask">${esc(task.ask)}</p>
      <div class="picks">${task.shuffle.map((n) => String(task.items[n][0])).map((id) => { const at = list.indexOf(id); return `<button type="button" data-pick="${id}" aria-pressed="${at >= 0}"><b>${at < 0 ? '' : at + 1}</b>${esc(title(id))}</button>`; }).join('')}</div>
      <div class="row"><button type="button" class="go" data-check${list.length ? '' : ' disabled'}>Перевірити</button>${list.length ? '<button type="button" class="alt" data-again>Спочатку</button>' : ''}</div>
      <div class="answer" role="status">${answer ? verdict(answer) : ''}</div>`;
  }
  box.oninput = null;
  box.onclick = (e) => {
    const button = e.target.closest('button'), id = button?.dataset.pick;
    if (!button) return;
    if (id) { list = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]; answer = null; }
    else if ('again' in button.dataset) { list = []; answer = null; }
    else { answer = task.judge(list); if (answer[0]) done(); }
    draw();
    $(id ? `[data-pick="${id}"]` : '[data-check]', box)?.focus();
  };
  draw();
}

const SCALE = 4;                 // одиниць малюнка в міліметрі

function trace(task, svg, box, done) {
  const ring = task.outline, d = `M${ring.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
  let path = [], answer = null;

  /** Відстань до лінії в міліметрах: назовні додатна, усередину від’ємна. */
  function off([x, y]) {
    let best = Infinity, inside = false;
    ring.forEach(([x0, y0], i) => {
      const [x1, y1] = ring[(i + 1) % ring.length], len = (x1 - x0) ** 2 + (y1 - y0) ** 2 || 1;
      const t = Math.min(1, Math.max(0, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / len));
      best = Math.min(best, Math.hypot(x - x0 - t * (x1 - x0), y - y0 - t * (y1 - y0)));
      if ((y0 > y) !== (y1 > y) && x < x0 + (y - y0) / (y1 - y0) * (x1 - x0)) inside = !inside;
    });
    return (inside ? -best : best) / SCALE;
  }
  /** Яку частину контуру обведено. */
  const covered = () => ring.filter((p) => path.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 26)).length / ring.length;

  function draw() {
    const parts = path.slice(1).map((p, i) => `<path d="M${path[i].map((v) => v.toFixed(1)).join(' ')}L${p.map((v) => v.toFixed(1)).join(' ')}" stroke="${off(p) < -.8 ? '#d3281f' : '#14223c'}"/>`).join('');
    svg.innerHTML = `${wood('M40 30H360V270H40z')}<path d="${d}" fill="#f6b8a4" fill-opacity=".5" stroke="#2055c4" stroke-width="2" stroke-dasharray="6 4"/>
      <g fill="none" stroke-width="4" stroke-linecap="round">${parts}</g>${path.length ? '' : words(200, 156, 'почни з лінії', 17, 'middle', '#3b250b')}`;
    $('.answer', box).innerHTML = answer ? verdict(answer) : '';
    $('[data-again]', box).hidden = !path.length;
  }
  function judge() {
    const share = covered(), offs = path.map(off), cut = offs.filter((v) => v < -.8).length / offs.length, far = offs.filter((v) => v > 4).length / offs.length;
    if (share < .92) return [false, `Обведено ${Math.round(share * 100)} % контуру. Пройди навколо одним рухом, не відриваючи пальця.`];
    if (cut > .12) return [false, `Пилка зайшла всередину деталі на ${Math.round(cut * 100)} % шляху, там червоне. Дерева назад не додаси, тому тримайся трохи назовні.`];
    if (far > .15) return [false, 'Деталь ціла, але зайвого лишилося багато, його довго сточувати. Спробуй ближче до лінії.'];
    return [true, 'Чисто випиляно. Те, що лишилося зовні лінії, зніме шліфування.'];
  }
  box.innerHTML = `<p class="ask">${esc(task.ask)}</p><button type="button" class="alt" data-again hidden>Спочатку</button><div class="answer" role="status"></div>`;
  box.oninput = null;
  box.onclick = (e) => { if (e.target.closest('[data-again]')) { path = []; answer = null; draw(); } };
  svg.classList.add('drawing');
  svg.onpointerdown = (e) => { svg.setPointerCapture(e.pointerId); path = [spot(svg, e)]; answer = null; draw(); };
  svg.onpointermove = (e) => {
    if (!e.buttons || !path.length || answer) return;
    const p = spot(svg, e), last = path.at(-1);
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 3) return;
    path.push(p);
    draw();
  };
  svg.onpointerup = () => { if (path.length < 2 || answer) return; answer = judge(); if (answer[0]) done(); draw(); };
  draw();
}
