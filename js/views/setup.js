// Підключення бази: сторінка #/baza веде власника сайту від порожнього config.js до першого входу.
// Кожен крок перевіряється сам, щойно людина повертається на цю вкладку.

import { cloud } from '../cloud.js';
import { $, $$, esc, icon, toast, busy } from '../ui.js';

const FLAG = 'maisternia:setup';                // «я пішов входити з цієї сторінки»
export const comingBack = () => {
  try { const yes = sessionStorage.getItem(FLAG); sessionStorage.removeItem(FLAG); return Boolean(yes); } catch { return false; }
};

const site = location.origin + location.pathname.replace(/index\.html$/, '');
const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
const panel = (path) => `https://supabase.com/dashboard/project/${cloud.project}/${path}`;
const copyable = (text) => `<span class="copy"><code>${esc(text)}</code><button type="button" class="alt" data-copy="${esc(text)}">Скопіювати</button></span>`;

/** Ключ, який обходить правила доступу: новий sb_secret_ або старий service_role. */
function isSecret(key = '') {
  if (key.startsWith('sb_secret_')) return true;
  try { return JSON.parse(atob(key.split('.')[1])).role === 'service_role'; } catch { return false; }
}

/** На GitHub config.js змінюють прямо в браузері: впізнаємо власника й назву репозиторію з адреси сайту. */
function configLink() {
  const owner = location.hostname.match(/^([\w-]+)\.github\.io$/)?.[1], repo = location.pathname.split('/')[1];
  return owner && repo ? link(`https://github.com/${owner}/${repo}/edit/main/js/config.js`, 'js/config.js') : '<b>js/config.js</b>';
}

export function setup(root, { bar }) {
  bar({ back: { href: '#/', title: 'Підключення' } });
  let email = cloud.user?.email || '', state = null, opened = null, gone = false, config = '';

  const steps = () => {
    const s = state, me = cloud.user, secret = isSecret(s.key);
    return [
      {
        title: 'Створіть проєкт у Supabase', done: s.filled,
        body: `<ol><li>${link('https://supabase.com/dashboard/new', 'Нова організація')}: назва будь-яка, план Free, решта запитань необов’язкова.</li>
          <li>У ній новий проєкт: назва maisternia, регіон Frankfurt, він найближчий. Enable Data API має бути ввімкнено, через нього сайт говорить із базою.</li>
          <li>Пароль бази збережіть собі. Сайту він не потрібен, але вдруге його не покажуть.</li></ol>
          <p>Безкоштовно можна мати два активні проєкти на людину, а ліміти трафіку й файлів рахуються на всю організацію разом.</p>`,
      },
      {
        title: 'Впишіть адресу й ключ', done: s.answers && !secret,
        problem: secret ? 'Це секретний ключ. Він обходить усі правила доступу, а код на GitHub відкритий. Замініть його в Supabase (Settings → API Keys) і впишіть Publishable key.'
          : s.refused ? 'База не прийняла ключ. Перевірте, чи скопійовано його повністю.'
          : s.silent ? 'Адреса не відповідає. Перевірте її, і чи не призупинено проєкт.'
          : s.filled && !cloud.available ? 'Потрібні обидва рядки: адреса на зразок https://….supabase.co і ключ.' : '',
        body: `<p>У проєкті натисніть Connect угорі й скопіюйте Project URL і Publishable key. Потім відкрийте файл ${configLink()} на GitHub, вставте їх між лапками й натисніть Commit changes. Приблизно за хвилину GitHub оновить сайт.</p>
          <p>Ключ Publishable відкритий: він лише каже, до якого проєкту звертатися. Дані захищають правила в базі.</p>`,
      },
      {
        title: 'Створіть таблиці', done: s.tables,
        body: `<label class="wide-label" for="owner">Ваша пошта Google. За нею сайт упізнає вчителя<input id="owner" type="email" autocomplete="email" value="${esc(email)}"></label>
          <p>Скопіюйте SQL, вставте в ${link(panel('sql/new'), 'SQL Editor')} і натисніть Run. Внизу має з’явитися «Готово».</p>
          <p><button type="button" class="go" data-sql>Скопіювати SQL</button></p>
          <p>Цей файл створює сім таблиць і правила до них: учень бачить лише себе й свій клас, учитель бачить усіх. Він лежить у репозиторії, supabase/setup.sql.</p>`,
      },
      {
        title: 'Увімкніть вхід через Google', done: s.google,
        body: `<ol><li>У ${link('https://console.cloud.google.com/projectcreate', 'Google Cloud')} створіть проєкт, відкрийте ${link('https://console.cloud.google.com/auth/overview', 'Google Auth Platform')} і натисніть Get started. Назва «Майстерня», пошта ваша, Audience: External.</li>
          <li>Clients → Create client → Web application. У полі Authorized redirect URIs вкажіть:${copyable(`https://${cloud.project || '…'}.supabase.co/auth/v1/callback`)}</li>
          <li>Скопіюйте Client ID і Client secret. Секрет видно один раз.</li>
          <li>У Supabase відкрийте ${link(panel('auth/providers?provider=Google'), 'Sign In / Providers → Google')}, увімкніть, вставте обидва рядки й збережіть.</li>
          <li>У Google Auth Platform на сторінці ${link('https://console.cloud.google.com/auth/audience', 'Audience')} натисніть Publish app.</li></ol>
          <p>Там само в Supabase вимкніть Email: учні входитимуть лише через Google.</p>
          <p>Учні мають шкільні акаунти Google? Увійдіть одним із них до уроку. Якщо Google пише Access blocked, відкрийте ${link('https://admin.google.com', 'Admin console')} → Security → Access and data control → API controls → App access control, додайте Client ID і виберіть Trusted.</p>`,
      },
      {
        title: 'Вкажіть адресу сайту й увійдіть', done: cloud.teacher,
        problem: me && s.tables && !cloud.teacher ? `Ви увійшли як ${me.email}, але вчителем у базі записано іншу пошту. Виконайте в SQL Editor:` : '',
        fix: `insert into public.ws_teachers (email) values ('${email.toLowerCase().replace(/'/g, "''")}') on conflict do nothing;`,
        body: `<p>У ${link(panel('auth/url-configuration'), 'URL Configuration')} впишіть цю адресу в поле Site URL і збережіть. Інакше після входу Google поверне людину на localhost.</p>
          ${copyable(site)}${local ? '<p class="warn">Ви відкрили сайт на своєму комп’ютері. Для учнів тут має бути адреса з GitHub Pages.</p>' : ''}
          ${me ? '' : `<p><button type="button" class="go" data-login${s.google ? '' : ' disabled'}>Увійти через Google</button></p>`}`,
      },
    ];
  };

  function paint() {
    const list = steps(), now = list.findIndex((s) => !s.done), focus = document.activeElement?.id;
    opened ??= now;
    root.innerHTML = `<section class="band narrow">
      <h1>${now < 0 ? 'Усе підключено' : 'Підключення бази'}</h1>
      ${now < 0 ? '<p><a class="go" href="#/klasy">До класів</a></p>' : '<p>Зробіть крок, поверніться на цю вкладку, і сайт сам перевірить, чи все вийшло.</p>'}
      <ol class="todo">${list.map((s, i) => `<li class="${s.done ? 'done' : i === now ? 'now' : ''}">
        <details${i === opened ? ' open' : ''} data-n="${i}"><summary>${s.done ? icon('check') : ''}${s.title}</summary>
        ${s.problem ? `<div class="note"><p>${esc(s.problem)}</p>${s.fix ? copyable(s.fix) : ''}</div>` : ''}${s.body}</details></li>`).join('')}</ol>
      ${now < 0 ? '' : '<p><button type="button" class="alt" data-check>Перевірити</button></p>'}</section>`;
    if (focus && $(`#${focus}`, root)) $(`#${focus}`, root).focus();
    $$('details', root).forEach((d) => { d.ontoggle = () => { if (d.open) opened = Number(d.dataset.n); }; });
  }

  const readConfig = () => fetch('js/config.js', { cache: 'reload' }).then((r) => r.text()).catch(() => config);

  async function check() {
    const fresh = await readConfig();
    if (config && fresh !== config) { location.reload(); return; }      // config.js на GitHub уже оновився
    config = fresh;
    const next = await cloud.status();
    if (next.tables && cloud.user) await cloud.refresh().catch(() => {});
    if (gone) return;
    const key = JSON.stringify([next, cloud.user?.id, cloud.teacher]);
    if (state && key === check.last) return;
    const before = state && steps().findIndex((s) => !s.done);
    state = next;
    check.last = key;
    if (steps().findIndex((s) => !s.done) !== before) opened = null;     // крок зроблено, розгортаємо наступний
    if (next.answers) cloud.setup = !next.tables;
    paint();
    bar({ back: { href: '#/', title: 'Підключення' } });
  }

  async function copy(button, text, done) {
    try { await navigator.clipboard.writeText(text); toast(done); }
    catch { getSelection().selectAllChildren(button.previousElementSibling || button); toast('Натисніть Ctrl+C'); }
  }

  const onClick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.copy) copy(button, d.copy, 'Скопійовано');
    else if ('sql' in d) {
      const owner = $('#owner', root);
      email = owner.value.trim();
      if (!email || !owner.checkValidity()) { owner.focus(); toast('Спершу впишіть пошту'); return; }
      busy(button, async () => {
        const sql = await fetch('supabase/setup.sql', { cache: 'no-cache' }).then((r) => r.text());
        await copy(button, sql.replace('ВПИШІТЬ_СВОЮ_ПОШТУ', email.toLowerCase().replace(/'/g, "''")), 'Скопійовано. Тепер вставте в SQL Editor');
      });
    } else if ('login' in d) {
      try { sessionStorage.setItem(FLAG, '1'); } catch { /* повернемося на головну */ }
      busy(button, () => cloud.signIn());
    } else if ('check' in d) {
      check.last = '';
      busy(button, async () => { await check(); toast(steps().every((s) => s.done) ? 'Усе підключено' : 'Перевірено'); });
    }
  };
  const onInput = (e) => { if (e.target.id === 'owner') email = e.target.value.trim(); };
  const wake = () => { if (!document.hidden) check(); };

  root.innerHTML = '<p class="wait">Перевіряю, що вже підключено…</p>';
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('focus', wake);
  check();
  return () => {
    gone = true;
    root.removeEventListener('click', onClick);
    root.removeEventListener('input', onInput);
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('focus', wake);
  };
}
