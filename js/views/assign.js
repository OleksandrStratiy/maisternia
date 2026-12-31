// Завдання очима вчителя: термін, фото, закрити чи відкрити. Те саме вікно на уроці, у списку виробів і на сторінці виробу.

import { cloud } from '../cloud.js';
import { today, isClosed, dueText } from '../tasks.js';
import { $, esc, toast, ask, busy, openDialog, plural } from '../ui.js';

/** Рядок про завдання: «Здати до 15 січня. Фото ввімкнено». */
export const taskNote = (task) => [dueText(task) || 'Без терміну', task.photos ? 'фото ввімкнено' : ''].filter(Boolean).join('. ').replace(/\. ф/, '. Ф');

/** Вікно налаштувань. group — клас із cloud.classes(), його рядок оновлюється, після запису кличемо done(). */
export function taskDialog(group, item, done) {
  const task = group.products.find((p) => p.id === item.id), shut = isClosed(task);
  const dialog = openDialog(`<h2>${esc(item.title)}</h2><p>${esc(group.name)}. ${esc(dueText(task))}</p>
    <form id="task">
      <label class="wide-label" for="due">Здати до<input type="date" id="due" value="${esc(task.due || '')}"${shut ? '' : ` min="${today()}"`}></label>
      <p class="mute">Цього дня ще можна працювати, а наступного проєкт закриється сам. Порожнє поле означає «без терміну».</p>
      <label class="switch"><input type="checkbox" id="photos"${task.photos ? ' checked' : ''}><span>Фото в кінці уроку<small>Учень знімає етап або виріб, а ви перевіряєте, коли маєте час. Фото бачите лише ви і сам учень.</small></span></label>
      <div class="row end"><button class="go">Зберегти</button>
        <button type="button" class="alt" data-shut>${shut ? 'Відкрити знову' : 'Закрити зараз'}</button></div>
    </form>`);
  const save = (button, patch, text) => busy(button, async () => {
    await cloud.setTask(group.id, item.id, patch);
    Object.assign(task, patch);
    dialog.close();
    toast(text);
    done?.();
  });
  $('#task', dialog).onsubmit = (e) => {
    e.preventDefault();
    const due = $('#due', dialog).value || null, photos = $('#photos', dialog).checked;
    // Новий термін відкриває закрите завдання
    save($('.go', dialog), { due, photos, closed: due === task.due ? Boolean(task.closed) : false }, due ? dueText({ due }) : 'Збережено');
  };
  $('[data-shut]', dialog).onclick = (e) => (shut
    ? save(e.target, { closed: false, due: task.due && task.due < today() ? null : task.due || null }, 'Проєкт знову відкрито')
    : save(e.target, { closed: true }, 'Проєкт закрито: учні його бачать, але змінити нічого не можуть'));
}

/** Задати виріб класові. */
export async function assign(group, item, params) {
  await cloud.openProduct(group.id, item.id, params);
  if (!group.products.some((p) => p.id === item.id)) group.products.push({ id: item.id, params: params || {} });
}

/** Прибрати виріб із завдань. Разом із ним зникають фото, тому про них перепитуємо. Повертає false, якщо вчитель передумав. */
export async function unassign(group, item) {
  const shots = await cloud.shots(group.id, item.id);
  if (shots.length && !await ask('Прибрати завдання?', `Учні вже надіслали ${plural(shots.length, 'фото', 'фото', 'фото')}. Вони зникнуть, повернути їх не можна. Щоб зберегти фото, краще закрийте проєкт.`, 'Прибрати')) return false;
  if (shots.length) await cloud.deleteShots(shots.map((s) => s.path));
  await cloud.closeProduct(group.id, item.id);
  group.products = group.products.filter((p) => p.id !== item.id);
  return true;
}
