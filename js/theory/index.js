// Теорія: короткі уроки, спільні для всіх виробів. Кожен урок в окремому файлі цієї теки.
//
//   id, title, hook   назва й запитання, з якого починається урок
//   tech              технології з products/technologies.js, у розділах яких показати урок
//   frames            екрани: { title, text, scene(s, on), swap }. swap — дві назви, між якими перемикають малюнок
//   cover             малюнок для плитки: [номер екрана, положення перемикача]
//   rules             коротка пам’ятка, вона ж друкується на плакаті
//   task              завдання «Спробуй», види описано в task.js
//
// Що вибрав учитель, лежить у ws_class_products рядком із product_id = 'teoriia':
//   { alone: [уроки окремо від виробів], products: { виріб: [уроки до нього] } }.
// Немає запису про виріб — показуємо всі уроки з links.js.
// Пройдені уроки учня — у ws_works з тим самим product_id, як кроки виробу.

import { createScene } from '../iso.js';
import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { LINKS } from './links.js';
import derevyna from './derevyna.js';
import rozmichannia from './rozmichannia.js';
import pyliannia from './pyliannia.js';
import lobzyk from './lobzyk.js';
import sverdlinnia from './sverdlinnia.js';
import ziednannia from './ziednannia.js';
import skleiuvannia from './skleiuvannia.js';
import shlifuvannia from './shlifuvannia.js';
import ozdoblennia from './ozdoblennia.js';
import shvy from './shvy.js';
import vuzly from './vuzly.js';
import papir from './papir.js';
import drit from './drit.js';
import elektryka from './elektryka.js';

export const lessons = [derevyna, rozmichannia, pyliannia, lobzyk, sverdlinnia, ziednannia, skleiuvannia, shlifuvannia, ozdoblennia, papir, shvy, vuzly, drit, elektryka];
export const coverScene = (l) => frameScene(l.frames[l.cover?.[0] || 0], l.cover?.[1]);
export const lesson = (id) => lessons.find((l) => l.id === id);
export const THEORY = store.THEORY;

/** Малюнок екрана. on — друге положення перемикача. */
export function frameScene(frame, on = true) {
  const s = createScene();
  frame.scene(s, on);
  return s;
}

const known = (list) => lessons.filter((l) => list.includes(l.id));

// ------------------------------------------------------- що вибрав учитель ---

/** Вибір теорії з рядків класу: cloud.me.products учня або group.products учителя. */
export function chosen(rows) {
  const saved = rows?.find((p) => p.id === THEORY)?.params;
  return { alone: saved?.alone || [], products: saved?.products || {} };
}

const links = (item) => item.theory || LINKS[item.id] || {};
/** Крок без префікса дизайну: «kit-mark» → «mark». */
const plain = (item, step) => (item.designs?.some((d) => step.startsWith(`${d.id}-`)) ? step.slice(step.indexOf('-') + 1) : step);

/** Уроки, які сайт радить до виробу. */
export const advised = (item) => known(Object.values(links(item)));
/** Уроки виробу для класу, чиї рядки передали. Без них — усі, що радить сайт. */
export const lessonsFor = (item, rows) => { const own = chosen(rows).products[item.id]; return own ? known(own) : advised(item); };
/** Урок до кроку, якщо вчитель його не прибрав. */
export const lessonAt = (item, step, rows) => lessonsFor(item, rows).find((l) => l.id === links(item)[plain(item, step)]);
/** Уроки, які вчитель дав класу окремо від виробів. */
export const alone = (rows) => known(chosen(rows).alone);

/** Записати вибір для класу. group — клас із cloud.classes(), він теж оновлюється. */
export async function choose(group, change) {
  const next = chosen(group.products);
  change(next);
  await cloud.openProduct(group.id, THEORY, next);
  const row = group.products.find((p) => p.id === THEORY);
  if (row) row.params = next; else group.products.push({ id: THEORY, params: next });
}

// ------------------------------------------------------------- що пройдено ---

export const passed = (id) => Boolean(store.work(THEORY).ok[id]?.[0]);
export const pass = (id) => { if (!passed(id)) store.change(THEORY, (w) => { w.at = id; w.ok[id] = [true]; }); };
