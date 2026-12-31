// Шматочки, спільні для кількох сторінок: обкладинка виробу, плитка, смужка поступу, заставка.

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { products } from '../products/index.js';
import { picture } from '../iso.js';
import { taskOf, taskState } from '../tasks.js';
import { esc, icon, plural } from '../ui.js';

/** Смужка поступу: стільки поділок, скільки кроків. */
export function stepBar({ steps, states, index }, { mark = true } = {}) {
  return `<div class="steps" aria-hidden="true">${steps.map((step, i) =>
    `<i class="${mark && i === index ? 'now' : states[i].ready ? 'done' : ''}${i && steps[i - 1].stage !== step.stage ? ' gap' : ''}"></i>`).join('')}</div>`;
}

export function cover(item, { w = 480, h = 340 } = {}) {
  if (item.scene) return picture(item.scene(item.cover, store.sizesFor(item)), w, h, { notes: 0, alt: '' });
  if (item.photo) return `<img src="${esc(item.photo)}" alt="" loading="lazy">`;
  return `<div class="sign" aria-hidden="true">${esc(item.title.trim()[0].toUpperCase())}</div>`;
}

/** Синя сторінка з однією справою: вхід, роль, код класу. Поруч сидить робот, на вузькому екрані його немає. */
export const bluePage = (html) => `<section class="hero single"><div class="hero-text">${html}</div>
  <div class="mascot" aria-hidden="true">${cover(products()[0], { w: 420, h: 460 })}</div></section>`;

/** Поступ учня на цьому пристрої: кроки, скільки зроблено, де зупинився. */
export const state = (item) => store.progress(item, store.sizesFor(item), store.work(item.id), store.review(item.id));

/** Позначка завдання: термін, «Закрито», «Завершено». Для гостя й учителя порожня. */
export function badge(item, p = state(item)) {
  const task = taskOf(item.id), { kind, text } = task ? taskState(task, p, store.review(item.id)) : {};
  return text ? `<p class="badge ${kind}">${['graded', 'done'].includes(kind) ? icon('check') : kind === 'closed' ? icon('lock') : ''}${esc(text)}</p>` : '';
}

export function tile(item) {
  const p = state(item), busyWith = store.started(item.id) && p.done > 0, review = store.review(item.id);
  const facts = [item.grade, plural(p.total, 'крок', 'кроки', 'кроків')].filter(Boolean).join(', ');
  return `<li class="tile">
    <a href="#/vyrib/${esc(item.id)}">
      <div class="tile-pic">${cover(item)}</div>
      <div>
        <h3>${esc(item.title)}</h3>
        <p class="mute">${esc(facts)}</p>
        ${taskOf(item.id) ? `${badge(item, p)}${busyWith && p.done < p.total ? `${stepBar(p, { mark: false })}<p class="mute">Зроблено ${p.done} з ${p.total}</p>` : ''}`
        : busyWith ? `${stepBar(p, { mark: false })}<p class="mute">${review.grade ? `Оцінка ${review.grade}` : p.done === p.total ? 'Усі кроки зроблено' : `Зроблено ${p.done} з ${p.total}`}</p>` : ''}
      </div>
    </a>
    ${cloud.teacher && item.mine ? `<p class="tile-own">${!item.published ? '<b>Чернетка</b>' : item.shared ? 'Бачать усі' : 'Бачать ваші учні'} <a href="#/redaktor/${esc(item.id)}">Редагувати</a></p>` : ''}
  </li>`;
}

/** Заставка: деталі на очах складаються у виріб. Повертає функцію, що її зупиняє. */
export function playIntro(stage, item) {
  const undecided = item.designs && !store.sizesFor(item).design;      // дизайн не вибрано: показуємо всі разом
  const frames = undecided ? [item.cover] : item.intro || item.looks.map(([look]) => look), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = (name, i) => {
    const scene = item.scene(name, store.sizesFor(item));
    if (i) scene.dims = [];                       // розміри потрібні лише на першому малюнку
    stage.scene(scene, { time: 900 });
  };
  if (calm) { show(frames.at(-1), 1); return () => {}; }
  const timers = frames.map((name, i) => setTimeout(show, i * 1500, name, i));
  return () => timers.forEach(clearTimeout);
}
