// store.js: робота учня на цьому пристрої та її синхронізація з базою.
//
// Кожна позначка спершу лягає в пам’ять пристрою, а в базу йде слідом.
// Тому в майстерні без інтернету все працює, а щойно зв’язок з’явиться, учитель побачить поступ.
//
//   works[id]   { at, ok: { крок: [true, …] }, hand: { крок: true }, self: [3, 2, …], design, call, callAt, dirty }
//                 design — вибраний дизайн, якщо виріб має кілька
//                 call — крок, на якому учень кличе вчителя; callAt — коли база прийняла виклик
//   reviews[id] { checks: { крок: { ok, at, note } }, points, grade, note }

import { cloud } from './cloud.js';
import { dressed } from './products/designs.js';
import { product } from './products/index.js';

/** Під цією назвою лежать пройдені уроки теорії: див. js/theory/index.js */
export const THEORY = 'teoriia';
const key = (owner) => `maisternia:${owner}`;
const emptyWork = () => ({ at: '', ok: {}, hand: {}, self: [], design: '', call: null, callAt: null, dirty: false });
const emptyReview = () => ({ checks: {}, points: null, grade: null, note: '' });

let owner = 'guest';
let data = load('guest');
const listeners = new Set();

function load(who) {
  try {
    const saved = JSON.parse(localStorage.getItem(key(who)));
    if (saved?.works) return { works: saved.works, reviews: saved.reviews || {} };
  } catch { /* зіпсований запис, починаємо з чистого */ }
  return { works: {}, reviews: {} };
}
function persist() {
  try { localStorage.setItem(key(owner), JSON.stringify(data)); } catch { /* пам’ять зайнята */ }
}

export const work = (id) => data.works[id] ?? emptyWork();
export const review = (id) => data.reviews[id] ?? emptyReview();
export const started = (id) => Boolean(data.works[id]);

/** Сторінка просить повідомляти, коли з бази прийшли зміни. Повертає функцію «більше не треба». */
export function onSync(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
// Копія списку, бо сторінка у відповідь перемальовується і підписується наново
const tell = () => [...listeners].forEach((listener) => listener());

// ---------------------------------------------------------------- розміри ---

/** Розміри виробу, як їх записав учитель для класу цього учня. Немає класу — типові. */
export function classSizes(item) {
  const given = cloud.me?.products?.find((p) => p.id === item.id)?.params;
  const sizes = { ...item.defaults, ...given };
  return item.validate?.(sizes) ? { ...item.defaults } : sizes;
}
/** Те саме разом із дизайном, який учень вибрав собі. */
export const sizesFor = (item) => dressed(item, classSizes(item), work(item.id).design);

// ------------------------------------------------------------------ поступ ---

/** Чи може вчитель підтвердити крок зі свого екрана. Інакше позначку ставлять просто тут. */
export const remoteChecks = () => Boolean(cloud.user && cloud.me?.class && navigator.onLine);

export function stepState(item, step, w, r) {
  const ticks = w.ok?.[step.id] || [];
  const own = step.rating ? item.criteria.every((_, i) => w.self?.[i]) : step.checks.every((_, i) => ticks[i]);
  const check = r.checks?.[step.id];
  const approved = !step.teacher || Boolean(check?.ok) || Boolean(w.hand?.[step.id]);
  return { own, approved, ready: own && approved, redo: Boolean(check && !check.ok) && !w.hand?.[step.id] };
}

export function progress(item, sizes, w, r) {
  const steps = item.steps(sizes);
  const states = steps.map((step) => stepState(item, step, w, r));
  let index = steps.findIndex((step) => step.id === w.at);
  if (index < 0) index = Math.max(0, states.findIndex((s) => !s.ready));
  return { steps, states, index, done: states.filter((s) => s.ready).length, total: steps.length };
}

// ------------------------------------------------------------------- зміни ---

/** Змінити роботу: change('shkatulka', (w) => { w.at = 'dry'; }) */
export function change(id, edit, { now = false } = {}) {
  const w = data.works[id] ??= emptyWork();
  edit(w);
  w.dirty = Boolean(cloud.user);
  w.rev = (w.rev || 0) + 1;
  persist();
  if (w.dirty) schedule(now ? 0 : 700);
}

/** Покликати вчителя на крок. */
export const callTeacher = (id, step) => change(id, (w) => { w.call = step; w.callAt = null; }, { now: true });
export const cancelCall = (id) => change(id, (w) => { w.call = null; w.callAt = null; }, { now: true });

/** Вибрати дизайн. Позначки попереднього лишаються: раптом учень до нього повернеться. */
export const choose = (id, design) => change(id, (w) => Object.assign(w, { design, call: null, callAt: null }), { now: true });

export function restart(id) {
  change(id, (w) => Object.assign(w, emptyWork(), { design: w.design }), { now: true });
}

let timer = 0, sending = false;
function schedule(delay) {
  clearTimeout(timer);
  timer = setTimeout(push, delay);
}

async function push() {
  if (!cloud.user || sending) return;
  sending = true;
  try {
    for (const [id, w] of Object.entries(data.works)) {
      if (id === THEORY && w.dirty) {
        const { rev } = w;
        await cloud.saveWork({ product_id: id, step: w.at, done: Object.keys(w.ok).length, total: 0, state: { ok: w.ok }, call_step: null });
        if (w.rev === rev) w.dirty = false;
        continue;
      }
      const item = w.dirty && product(id);
      if (!item) continue;
      const rev = w.rev, p = progress(item, sizesFor(item), w, review(id));
      const { call_at: callAt } = await cloud.saveWork({
        product_id: id, step: p.steps[p.index].id, done: p.done, total: p.total,
        state: { ok: w.ok, hand: w.hand, self: w.self, ...(w.design && { design: w.design }) }, call_step: w.call,
      });
      if (w.rev === rev) Object.assign(w, { dirty: false, callAt });
    }
    persist();
  } catch (error) {
    if (!error.offline) console.error('Не збереглося в базі:', error);
    schedule(15000);
    return;
  } finally {
    sending = false;
  }
  if (Object.values(data.works).some((w) => w.dirty)) schedule(300);
}
window.addEventListener('online', () => schedule(0));

/** Чи є позначки, які ще не дійшли до бази. */
export const unsaved = (id) => Boolean(data.works[id]?.dirty);

// ------------------------------------------------------------- з бази сюди ---

const union = (a = {}, b = {}) => {
  const out = { ...a };
  for (const [step, ticks] of Object.entries(b)) {
    out[step] = Array.isArray(ticks) ? Array.from({ length: Math.max(ticks.length, out[step]?.length || 0) }, (_, i) => Boolean(ticks[i] || out[step]?.[i])) : (out[step] || ticks);
  }
  return out;
};

function takeReviews(rows) {
  data.reviews = Object.fromEntries(rows.map(({ product_id: id, ...r }) => [id, r]));
  for (const [id, w] of Object.entries(data.works)) {
    // Учитель відповів на виклик: більше не кличемо
    const answer = w.call && w.callAt && data.reviews[id]?.checks?.[w.call];
    if (answer && Date.parse(answer.at) > Date.parse(w.callAt)) cancelCall(id);
  }
}

/** Забрати свою роботу й перевірки вчителя. */
export async function pull() {
  if (!cloud.user || cloud.setup) return;
  const [works, reviews] = await Promise.all([cloud.myWorks(), cloud.myReviews()]);
  const before = JSON.stringify([data.works, data.reviews]);
  for (const row of works) {
    const local = data.works[row.product_id];
    const remote = { ...emptyWork(), at: row.step, ...row.state, call: row.call_step, callAt: row.call_at };
    if (!local?.dirty) {
      data.works[row.product_id] = { ...remote, rev: local?.rev };
    } else {
      local.ok = union(remote.ok, local.ok);          // тут і там позначали різне: лишаємо все
      local.hand = union(remote.hand, local.hand);
      local.self = local.self?.length ? local.self : remote.self;
      local.design ||= remote.design;
    }
  }
  takeReviews(reviews);
  persist();
  schedule(0);
  if (before !== JSON.stringify([data.works, data.reviews])) tell();
}

/** Лише перевірки вчителя: питаємо часто, поки учень чекає. */
export async function pullReviews() {
  if (!cloud.user || cloud.setup) return;
  const before = JSON.stringify(data.reviews);
  takeReviews(await cloud.myReviews());
  persist();
  if (before !== JSON.stringify(data.reviews)) tell();
}

// ------------------------------------------------------------------- хто я ---

/** Перейти на пам’ять того, хто увійшов. На спільному комп’ютері учні не бачать робіт одне одного. */
export function useOwner(id) {
  if (owner === id) return;
  owner = id;
  data = load(id);
}

/** Що зроблено на цьому пристрої без входу. */
export function guestWork() {
  if (owner === 'guest') return [];
  return Object.entries(load('guest').works)
    .filter(([id, w]) => product(id) && Object.keys(w.ok || {}).length && !Object.keys(data.works[id]?.ok || {}).length)
    .map(([id]) => product(id));
}
export function takeGuestWork(accept) {
  const guest = load('guest');
  if (accept) for (const item of guestWork()) change(item.id, (w) => Object.assign(w, guest.works[item.id], { call: null, callAt: null }));
  try { localStorage.removeItem(key('guest')); } catch { /* нічого */ }
}
