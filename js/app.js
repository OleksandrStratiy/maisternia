// app.js: шапка, адреси сторінок і запуск.

import { cloud } from './cloud.js';
import * as store from './store.js';
import { loadProducts, forgetProducts, products } from './products/index.js';
import { forgetShots } from './views/shots.js';
import { $, esc, icon, toast, openDialog, busy, explain } from './ui.js';
import { start } from './views/start.js';
import { enter, role, signIn } from './views/enter.js';
import { home } from './views/home.js';
import { join, pendingCode } from './views/join.js';
import { productPage } from './views/product.js';
import { classList } from './views/classes.js';
import { classPage } from './views/klas.js';
import { editor } from './views/editor.js';
import { theoryPage } from './views/theory.js';

/** Головна в кожного своя: гостеві початкова сторінка, учневі його виріб, учителеві класи. */
const front = () => (!cloud.user ? start : cloud.newcomer ? role : cloud.teacher ? classList : home);

// Адреса після «#/» → сторінка. teacher: true — лише для вчителя.
const ROUTES = [
  { path: /^$/, page: (...args) => front()(...args) },
  { path: /^vhid$/, page: enter },
  { path: /^rol$/, page: role },
  { path: /^vyroby(?:\/([\w-]+))?$/, page: home },
  { path: /^vyrib\/([\w-]+)(?:\/(kroky|klas))?(?:\/([\w-]+))?$/, page: productPage },
  { path: /^teoriia(?:\/([\w-]+))?(?:\/z\/([\w-]+))?$/, page: theoryPage },
  { path: /^k\/(\d{6})$/, page: join },
  { path: /^klasy$/, page: classList, teacher: true },
  { path: /^klas\/([\w-]+)(?:\/(uchni|vyroby|teoriia))?$/, page: classPage, teacher: true },
  { path: /^redaktor(?:\/([\w-]+))?$/, page: editor, teacher: true },
];

const LOGO = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l12 7-12 7L4 10z" fill="#fde3b4"/><path d="M4 10l12 7v12L4 22z" fill="#e3b776"/><path d="M28 10l-12 7v12l12-7z" fill="#c48f4c"/><path d="M4 14.2l12 7 12-7" fill="none" stroke="#e2322a" stroke-width="2.2"/></svg>';

const view = $('#view');
let leave = null;       // що прибрати, коли йдемо зі сторінки

/** Шапка, а на телефоні ще й меню внизу екрана. back — { href, title } для сторінок, з яких вертаються. */
function bar({ back } = {}) {
  const path = location.hash.slice(2);
  const link = (to, sign, text, here, only = '') => `<a href="#/${to}"${only && ` class="${only}"`}${here ? ' aria-current="page"' : ''}>${icon(sign)}${text}</a>`;
  const letter = (cloud.me?.name || cloud.user?.name || cloud.user?.email || '?').trim()[0].toUpperCase();
  const pupil = cloud.user && !cloud.teacher;             // в учня вироби на головній
  $('#bar').innerHTML = `
    <a class="logo" href="#/">${LOGO}<b>Майстерня</b></a>
    ${back ? `<a class="back" href="${back.href}">${icon('back')}<span>${esc(back.title)}</span></a>` : ''}
    <nav aria-label="Розділи">${cloud.teacher ? link('klasy', 'people', 'Класи', /^(klas|$)/.test(path)) : ''}${cloud.user ? '' : link('', 'home', 'Головна', !path, 'phone-only')}${
      cloud.newcomer ? '' : pupil ? link('', 'things', cloud.pupil ? 'Завдання' : 'Вироби', /^(vyr|$)/.test(path)) : link('vyroby', 'things', 'Вироби', /^(vyr|redaktor)/.test(path))}${link('teoriia', 'book', 'Теорія', /^teoriia/.test(path))}</nav>
    ${cloud.user ? `<button type="button" class="who" data-who aria-label="Мій профіль">${esc(letter)}</button>`
      : /^(vhid|k\/)/.test(path) ? '' : '<a class="enter" href="#/vhid">Увійти</a>'}`;
  document.body.classList.toggle('with-back', Boolean(back));
}

/** Перехід на іншу адресу. */
export const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

export function render() {
  leave?.();
  leave = null;
  const path = decodeURI(location.hash.replace(/^#\/?/, ''));
  const route = ROUTES.find((r) => r.path.test(path));

  if (!route || (route.teacher && !cloud.teacher)) {
    if (location.hash.length > 2) { history.replaceState(null, '', '#/'); render(); return; }
  }
  bar();
  view.className = '';
  view.innerHTML = '';
  leave = (route || ROUTES[0]).page(view, { bar, go, render }, ...(path.match((route || ROUTES[0]).path)?.slice(1) || [])) || null;
  if (!path) offerGuestWork();
}

window.addEventListener('hashchange', () => {
  if (/access_token=|error=/.test(location.hash)) return;     // це повернення з Google, ним займається Supabase
  render();
  scrollTo(0, 0);
});

document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  if ('enter' in button.dataset) busy(button, () => signIn(button.dataset.enter));
  if ('who' in button.dataset) profile();
});

function profile() {
  const { user, me } = cloud;
  const who = cloud.teacher ? `Учитель${cloud.admin ? ', адміністратор' : ''}` : me?.class ? `Учень, клас ${me.class.name}` : cloud.newcomer ? 'Роль ще не вибрано' : 'Учень, поки без класу';
  const dialog = openDialog(`
    <h2>${esc(me?.name || user.name || 'Мій профіль')}</h2>
    <p>${esc(who)}<br><span class="mute">${esc(user.email)}</span></p>
    <div class="stack">
      ${me ? `<a class="alt" href="#/rol" data-close>${cloud.newcomer ? 'Вибрати роль' : 'Змінити роль або ім’я'}</a>` : ''}
      ${me?.class ? '<button type="button" class="alt" data-leave>Вийти з класу</button>' : ''}
      <button type="button" class="alt" data-out>Вийти з профілю</button>
    </div>`);
  dialog.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button && 'out' in button.dataset) {
      busy(button, async () => {
        await cloud.signOut();
        dialog.close();
        store.useOwner('guest');
        forgetProducts();
        go('#/');
        loadProducts().then(render, () => {});
      });
    }
    if (button && 'leave' in button.dataset) {
      busy(button, async () => { await forgetShots(me.class.id, user.id); await cloud.leave(); await cloud.refresh(); dialog.close(); render(); toast('Ти більше не в класі'); });
    }
  });
}

/** Робота без входу, що лишилася на пристрої: чия вона? Питаємо один раз, на головній. */
let offered = false;
function offerGuestWork() {
  if (offered || cloud.me?.role !== 'student') return;
  const items = store.guestWork();
  if (!items.length) return;
  offered = true;
  const dialog = openDialog(`
    <h2>Це твоя робота?</h2>
    <p>На цьому пристрої є позначки, зроблені без входу: ${esc(items.map((i) => i.title).join(', '))}.</p>
    <div class="row"><button type="button" class="go" data-yes>Так, моя</button><button type="button" class="alt" data-close>Ні</button></div>`,
    { onClose: () => { store.takeGuestWork(accepted); if (accepted) render(); } });
  let accepted = false;
  $('[data-yes]', dialog).onclick = () => { accepted = true; dialog.close(); };
}

async function boot() {
  const back = new URLSearchParams(location.hash.slice(1) || location.search);
  const returning = back.has('access_token');
  if (back.has('error')) {
    history.replaceState(null, '', location.pathname);
    toast(`Google не пустив: ${back.get('error_description') || back.get('error')}`);
  }

  cloud.restore();
  store.useOwner(cloud.user?.id || 'guest');
  if (returning) view.innerHTML = '<p class="wait">Входимо…</p>'; else render();

  let changed = returning;
  try { changed = await cloud.refresh() || returning; } catch (error) { toast(explain(error)); }
  if (location.hash === '' || location.hash === '#') history.replaceState(null, '', '#/');
  store.useOwner(cloud.user?.id || 'guest');

  const list = () => JSON.stringify(products().map((p) => p.row)), known = list();
  const [loaded] = await Promise.allSettled([cloud.setup ? null : loadProducts(), store.pull()]);
  if (loaded.status === 'rejected') {
    if (loaded.reason.missing) cloud.setup = changed = true;             // база є, а таблиць ще немає
    else if (!loaded.reason.offline) console.error(loaded.reason);
  }

  const code = pendingCode();
  if (cloud.user && code) { go(`#/k/${code}`); return; }
  if (changed || known !== list()) render();
}

/** Звірити з базою клас, розміри й перевірки. Перемальовуємо, лише коли щось змінилося. */
let synced = Date.now();
async function sync() {
  if (document.hidden || cloud.me?.role !== 'student' || Date.now() - synced < 20000) return;
  synced = Date.now();
  try {
    const changed = await cloud.refresh();
    await store.pull();
    if (changed) render();
  } catch (error) {
    if (!error.offline) console.error(error);
  }
}
// Сайт лишається відкритим на телефоні днями: повернулися до нього — звіряємось
document.addEventListener('visibilitychange', sync);
// На головній учень чекає, поки вчитель вибере виріб для класу
setInterval(() => { if (/^#?\/?$/.test(location.hash)) sync(); }, 30000);
// На сторінці виробу лише питаємо, чи не змінив учитель термін або фото: решту питає сама сторінка
setInterval(async () => {
  if (document.hidden || !cloud.pupil || !/^#\/vyrib\//.test(location.hash) || document.querySelector('dialog')) return;
  try { if (await cloud.refresh()) render(); } catch (error) { if (!error.offline) console.error(error); }
}, 60000);

boot();

// Робота без інтернету й «Додати на головний екран»
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch((error) => console.info('Без офлайн-режиму:', error.message));
  navigator.serviceWorker.ready.then(({ active }) => {
    const own = performance.getEntriesByType('resource').map((r) => r.name).filter((url) => url.startsWith(location.origin));
    active.postMessage({ keep: [location.origin + location.pathname, ...new Set(own)] });
  });
}
