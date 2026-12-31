// Приєднатися до класу: за кодом з дошки або за QR-кодом (адреса #/k/483920).

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { $, esc, toast, busy, codeOf, spaced } from '../ui.js';
import { forgetShots } from './shots.js';
import { bluePage } from './cards.js';
import { enterNote } from './enter.js';

const PENDING = 'maisternia:code';      // код, з яким людина пішла входити через Google

export const pendingCode = () => { try { return localStorage.getItem(PENDING); } catch { return null; } };
const remember = (code) => { try { code ? localStorage.setItem(PENDING, code) : localStorage.removeItem(PENDING); } catch { /* нічого */ } };

export const joinForm = (code = '') => `
  <form class="join" id="join">
    <label for="join-code">Код класу<input id="join-code" name="code" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" value="${code ? spaced(code) : ''}" required></label>
    <label for="join-name">Прізвище та ім’я<input id="join-name" name="name" autocomplete="name" maxlength="60" minlength="2" value="${esc(cloud.me?.name || cloud.user?.name || '')}" required></label>
    <button class="go light">Приєднатися</button>
    <p class="err" role="alert"></p>
  </form>`;

export function bindJoin(root, done) {
  const form = $('#join', root);
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const error = $('.err', form), code = codeOf(form.code.value);
    error.textContent = '';
    if (code.length !== 6) { error.textContent = 'У коді шість цифр. Він на дошці або у вчителя.'; return; }
    busy($('button', form), async () => {
      const old = cloud.me?.class?.id;
      const name = await cloud.join(code, form.name.value.trim());
      if (!name) { error.textContent = 'Такого коду немає. Перевір цифри.'; return; }
      remember(null);
      await cloud.refresh();
      if (old && old !== cloud.me?.class?.id) await forgetShots(old, cloud.user.id);
      await store.pull();
      toast(`Вітаємо в класі ${name}`);
      done();
    });
  });
}

export function join(root, { go, bar }, code) {
  bar({ back: { href: '#/', title: 'Майстерня' } });
  const page = (title, text, rest) => {
    root.innerHTML = bluePage(`<h1>${title}</h1><p>${text}</p>${rest}`);
  };

  if (cloud.teacher) {
    remember(null);
    page('Це посилання для учнів', 'Ви увійшли як учитель. Учень відкриває його на своєму телефоні й потрапляє в клас.', '<a class="go light" href="#/klasy">До моїх класів</a>');
  } else if (cloud.user) {
    remember(null);
    page('Приєднайся до класу', cloud.me?.class ? `Зараз ти в класі ${esc(cloud.me.class.name)}. Після цього перейдеш у новий.` : 'Перевір, чи правильно написане ім’я: його бачитиме вчитель.',
      joinForm(code) + (cloud.newcomer ? '<p class="small"><a href="#/rol">Я не учень, а вчитель</a></p>' : ''));
    bindJoin(root, () => go('#/'));
  } else {
    if (cloud.connected) remember(code);
    page(`Клас ${spaced(code)}`, 'Увійди через Google, і вчитель бачитиме, на якому ти кроці. Паролів придумувати не треба.',
      `<button type="button" class="go light" data-enter="student"${cloud.connected ? '' : ' disabled'}>Увійти через Google</button>${enterNote()}
       <p class="small">Не виходить? <a href="#/vyroby">Працюй без акаунта</a>: картки ті самі, але вчитель не бачитиме позначок.</p>`);
  }
}
