// tasks.js: завдання класу. Що задано, до якого дня здати, чи вже закрито.
//
// Завдання — рядок із cloud.me.products (учень) або group.products (учитель):
//   { id, params, due: '2027-01-15' або null, closed: true — закрив учитель, photos: true — можна надсилати фото }

import { cloud } from './cloud.js';
import { plural } from './ui.js';

const DAY = 86400000;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
/** «15 січня» */
export const dateText = (day) => new Date(`${day}T12:00`).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
const daysLeft = (day) => Math.round((new Date(`${day}T12:00`) - new Date(`${today()}T12:00`)) / DAY);

/** Завдання учня. Немає — цього виробу йому не задавали. */
export const taskOf = (id) => (cloud.pupil ? cloud.me.products.find((p) => p.id === id) : undefined);

const late = (task) => Boolean(task?.due && task.due < today());
/** Останній день минув або вчитель закрив раніше. */
export const isClosed = (task) => Boolean(task && (task.closed || late(task)));

/** Термін словами: «Здати до 15 січня, лишилося 3 дні». Без терміну — порожньо. */
export function dueText(task) {
  if (isClosed(task)) return late(task) ? `Закрито, термін був ${dateText(task.due)}` : 'Закрито';
  if (!task?.due) return '';
  const left = daysLeft(task.due);
  return left === 0 ? 'Здати сьогодні' : left === 1 ? 'Здати завтра' : `Здати до ${dateText(task.due)}${left <= 14 ? `, лишилося ${plural(left, 'день', 'дні', 'днів')}` : ''}`;
}

/** Що показати учневі: { kind, text }. kind: graded, done, closed, soon, open. p — поступ, review — перевірки вчителя. */
export function taskState(task, p, review) {
  if (review.grade) return { kind: 'graded', text: `Завершено, оцінка ${review.grade}` };
  if (p.done === p.total) return { kind: 'done', text: 'Завершено' };
  if (isClosed(task)) return { kind: 'closed', text: dueText(task) };
  return { kind: task?.due && daysLeft(task.due) <= 2 ? 'soon' : 'open', text: dueText(task) };
}

/** Спершу те, що здавати раніше. Без терміну — після них. */
export const byDue = (a, b) => (a?.due || '9999').localeCompare(b?.due || '9999');
