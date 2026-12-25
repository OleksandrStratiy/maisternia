// Вхід. #/vhid: учень, учитель або без акаунта. #/rol: перший вхід, хто ви такі (і потім змінити роль).

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { $, esc, toast, busy, codeOf } from '../ui.js';
import { bluePage } from './cards.js';

const WISH = 'maisternia:role';      // ким людина назвалася, перш ніж піти до Google

/** Вбудовані браузери месенджерів Google не пускає. */
const inApp = () => /; wv\)|Telegram|Viber|FBAN|FBAV|Instagram/i.test(navigator.userAgent);

/** Попередження, якщо кнопка входу може не спрацювати. */
export const enterNote = () => (!cloud.connected ? '<p class="small">Вхід ще не ввімкнено. Картки вже працюють без акаунта.</p>'
  : inApp() ? '<p class="small">Ця сторінка відкрита всередині іншої програми, і Google може не пустити. Відкрийте її в Chrome або Safari.</p>' : '');

/** Піти до Google. role: 'student' або 'teacher', щоб потім не питати вдруге. */
export async function signIn(role) {
  try { role ? localStorage.setItem(WISH, role) : localStorage.removeItem(WISH); } catch { /* нічого */ }
  await cloud.signIn();
}

export function enter(root, { go, bar }) {
  if (cloud.user) { go('#/'); return; }
  bar({ back: { href: '#/', title: 'Майстерня' } });
  const google = (role) => `<button type="button" class="go light" data-enter="${role}"${cloud.connected ? '' : ' disabled'}>Увійти через Google</button>`;
  root.innerHTML = bluePage(`
      <h1>Вхід</h1>
      ${enterNote()}
      <ul class="doors">
        <li><div><h2>Я учень</h2><p>Роблю виріб у класі. Учитель бачить, на якому я кроці, і підходить, коли кличу.</p></div>${google('student')}</li>
        <li><div><h2>Я вчитель</h2><p>Створюю класи, бачу поступ кожного учня, перевіряю кроки й ставлю оцінки.</p></div>${google('teacher')}</li>
        <li><div><h2>Без акаунта</h2><p>Усі картки відкриті. Позначки лишаються тільки в цьому браузері, учитель їх не бачить.</p></div><a class="alt" href="#/vyroby">Відкрити вироби</a></li>
      </ul>
      <p class="small">Реєстрація і вхід це одна кнопка. Паролів придумувати не треба.</p>`);
}

export function role(root, { go, bar }) {
  if (!cloud.me) { go('#/vhid'); return; }
  const { me } = cloud, first = !me.role;
  let wish = me.role;
  try { wish ||= localStorage.getItem(WISH); } catch { /* нічого */ }
  if (!first) bar({ back: { href: '#/', title: 'Роль' } });

  root.innerHTML = bluePage(`
      <h1>${first ? 'Хто ви?' : 'Змінити роль'}</h1>
      ${me.role === 'teacher' ? '<p>Ваші класи нікуди не зникнуть: щоб повернутися до них, знову виберіть «Учитель».</p>' : ''}
      <form class="join" id="role">
        <div class="roles">
          <label><input type="radio" name="role" value="student" required${wish === 'student' ? ' checked' : ''}><b>Учень</b><span>Приєднуюся до класу за кодом</span></label>
          <label><input type="radio" name="role" value="teacher"${wish === 'teacher' ? ' checked' : ''}><b>Учитель</b><span>Створюю класи</span></label>
        </div>
        <label for="role-name">Прізвище та ім’я<input id="role-name" name="name" autocomplete="name" maxlength="60" minlength="2" value="${esc(me.name || cloud.user.name || '')}" required></label>
        <label for="role-code" id="for-student">Код класу, якщо вчитель уже показав<input id="role-code" name="code" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000"></label>
        <button class="go light">${first ? 'Готово' : 'Зберегти'}</button>
        <p class="err" role="alert"></p>
      </form>`);

  const form = $('#role', root), error = $('.err', form);
  const adjust = () => { $('#for-student', form).hidden = form.role.value !== 'student'; };
  form.addEventListener('change', adjust);
  adjust();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const role = form.role.value, name = form.name.value.trim(), code = role === 'student' ? codeOf(form.code.value) : '';
    error.textContent = name.length < 2 ? 'Напишіть ім’я.' : code && code.length !== 6 ? 'У коді шість цифр. Немає коду? Залиште поле порожнім.' : '';
    if (error.textContent) return;
    busy($('button', form), async () => {
      await cloud.register(role, name);
      const joined = code && await cloud.join(code, name);
      if (code && !joined) { error.textContent = 'Такого коду немає. Перевірте цифри або залиште поле порожнім.'; return; }
      try { localStorage.removeItem(WISH); } catch { /* нічого */ }
      await cloud.refresh();
      await store.pull();
      if (joined) toast(`Вітаємо в класі ${joined}`);
      go('#/');
    });
  });
}
