// Приєднатися до класу: за кодом з дошки або за QR-кодом (адреса #/k/483920).

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { $, esc, toast, busy } from '../ui.js';

const PENDING = 'maisternia:code';      // код, з яким людина пішла входити через Google

export const pendingCode = () => { try { return localStorage.getItem(PENDING); } catch { return null; } };
const remember = (code) => { try { code ? localStorage.setItem(PENDING, code) : localStorage.removeItem(PENDING); } catch { /* нічого */ } };
const spaced = (code) => `${code.slice(0, 3)} ${code.slice(3)}`;

/** Вбудовані браузери месенджерів Google не пускає. */
export const inApp = () => /; wv\)|Telegram|Viber|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
export const signInButton = (look = 'go light') => `
  <button type="button" class="${look}" data-enter>Увійти через Google</button>
  ${inApp() ? '<p class="small">Ця сторінка відкрита всередині іншої програми, і Google може не пустити. Відкрий її в Chrome або Safari.</p>' : ''}`;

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
    const error = $('.err', form), code = form.code.value.replace(/\D/g, '');
    error.textContent = '';
    if (code.length !== 6) { error.textContent = 'У коді шість цифр. Він на дошці або у вчителя.'; return; }
    busy($('button', form), async () => {
      const name = await cloud.join(code, form.name.value.trim());
      if (!name) { error.textContent = 'Такого коду немає. Перевір цифри.'; return; }
      remember(null);
      await cloud.refresh();
      await store.pull();
      toast(`Вітаємо в класі ${name}`);
      done();
    });
  });
}

export function join(root, { go, bar }, code) {
  bar({ back: { href: '#/', title: 'Клас' } });
  if (cloud.user) {
    remember(null);
    root.innerHTML = `<section class="hero single"><div class="hero-text"><h1>Приєднайся до класу</h1>
      <p>${cloud.me?.class ? `Зараз ти в класі ${esc(cloud.me.class.name)}. Після цього перейдеш у новий.` : 'Перевір, чи правильно написане ім’я: його бачитиме вчитель.'}</p>${joinForm(code)}</div></section>`;
    bindJoin(root, () => go('#/'));
  } else {
    remember(code);
    root.innerHTML = `<section class="hero single"><div class="hero-text"><h1>Клас ${spaced(code)}</h1>
      <p>Увійди через Google, і вчитель бачитиме, на якому ти кроці. Паролів придумувати не треба.</p>${signInButton()}</div></section>`;
  }
}
