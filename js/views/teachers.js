// Учителі майстерні: усі вони бачать усі класи. Зручно, коли колеги міняються класами.

import { cloud } from '../cloud.js';
import { $, esc, toast, ask, busy, explain } from '../ui.js';

export function teachers(root, { bar }) {
  bar({ back: { href: '#/klasy', title: 'Учителі' } });
  root.innerHTML = `<section class="band narrow"><h1>Учителі</h1>
    <p>Кожен учитель зі списку бачить усі класи, перевіряє кроки й додає вироби. Колега входить через Google із цією поштою.</p>
    <ul class="lines" id="teachers"></ul>
    <form id="add-teacher" class="inline"><label for="teacher-email">Пошта Google колеги<input id="teacher-email" type="email" autocomplete="off" required></label><button class="go">Додати</button></form></section>`;
  const list = $('#teachers', root);

  const load = async () => {
    try {
      const rows = await cloud.teachers();
      list.innerHTML = rows.map(({ email }) => `<li class="spread"><span>${esc(email)}</span>${email === cloud.user.email.toLowerCase() ? '<small>це ви</small>'
        : `<button type="button" class="text red" data-remove="${esc(email)}">Прибрати</button>`}</li>`).join('');
    } catch (error) { list.innerHTML = `<li>${esc(explain(error))}</li>`; }
  };
  $('#add-teacher', root).onsubmit = (e) => {
    e.preventDefault();
    const input = $('#teacher-email', root);
    busy($('.go', e.target), async () => { await cloud.addTeacher(input.value); toast('Додано'); input.value = ''; load(); });
  };
  list.onclick = async (e) => {
    const email = e.target.closest('[data-remove]')?.dataset.remove;
    if (email && await ask('Прибрати вчителя?', `${email} більше не бачитиме класів і робіт учнів.`, 'Прибрати')) busy(null, async () => { await cloud.removeTeacher(email); load(); });
  };
  load();
}
