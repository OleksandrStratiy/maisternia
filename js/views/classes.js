// Класи вчителя: список і нові класи.

import { cloud } from '../cloud.js';
import { product } from '../products/index.js';
import { $, esc, icon, toast, busy, explain, openDialog, plural } from '../ui.js';

export function classList(root, { go }) {
  root.innerHTML = `
    <section class="hero slim"><div class="hero-text"><h1>Класи</h1></div>
      <button type="button" class="go light" data-new>${icon('plus')}Новий клас</button></section>
    <section class="band" id="list"><p class="wait">Завантажую класи…</p></section>`;
  const list = $('#list', root);

  function row(c) {
    const making = c.products.map((p) => product(p.id)?.title).filter(Boolean).join(', ');
    return `<li><a class="class-row" href="#/klas/${c.id}">
      <b>${esc(c.name)}</b>
      <span>${plural(c.students, 'учень', 'учні', 'учнів')}<br><small>${esc(making || 'виріб ще не вибрано')}</small></span>
      ${c.waiting ? `<em>${plural(c.waiting, 'чекає', 'чекають', 'чекають')}</em>` : ''}</a></li>`;
  }

  async function load() {
    try {
      const all = await cloud.classes(), now = all.filter((c) => !c.archived), old = all.filter((c) => c.archived);
      if (!list.isConnected) return;
      const archiveOpen = $('details', list)?.open;
      list.innerHTML = `${now.length ? `<ul class="class-rows">${now.map(row).join('')}</ul>`
        : `<div class="empty"><h2>Почніть із класу</h2><p>Створіть клас, покажіть учням QR-код, і ви побачите, хто на якому кроці.</p><button type="button" class="go" data-new>Створити клас</button></div>`}
        ${old.length ? `<details${archiveOpen ? ' open' : ''}><summary>Архів</summary><ul class="class-rows">${old.map(row).join('')}</ul></details>` : ''}`;
    } catch (error) {
      if (list.isConnected && !$('.class-rows', list)) list.innerHTML = `<p class="wait">${esc(explain(error))}</p>`;
    }
  }

  function create() {
    const dialog = openDialog(`
      <h2>Новий клас</h2>
      <p>Можна кілька одразу, через кому: 7-А, 7-Б, 8-А.</p>
      <form id="new-class" class="inline"><label for="class-name">Назва<input id="class-name" name="names" maxlength="300" autocomplete="off" required></label><button class="go">Створити</button></form>`);
    $('#new-class', dialog).onsubmit = (e) => {
      e.preventDefault();
      const names = e.target.names.value.split(/[,;\n]/).map((s) => s.trim().slice(0, 40)).filter(Boolean);
      if (!names.length) return;
      busy($('button.go', e.target), async () => {
        let id;
        for (const name of names) id = await cloud.newClass(name);
        dialog.close();
        if (names.length === 1) { go(`#/klas/${id}/uchni`); return; }
        toast(`Створено ${plural(names.length, 'клас', 'класи', 'класів')}`);
        load();
      });
    };
  }

  const onClick = (e) => { if (e.target.closest('[data-new]')) create(); };
  root.addEventListener('click', onClick);
  load();
  const wake = () => { if (!document.hidden) load(); };
  document.addEventListener('visibilitychange', wake);
  const timer = setInterval(wake, 15000);
  return () => { clearInterval(timer); document.removeEventListener('visibilitychange', wake); root.removeEventListener('click', onClick); };
}
