// ui.js: дрібні помічники для сторінок.

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Текст від людей (імена, назви) вставляємо в HTML тільки через esc(). */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Те саме для речень: число не відривається від «мм» на кінці рядка, а «150 × 60» не ламається посередині. */
export const flow = (value) => esc(value).replace(/(\d) (?=(?:мм|см|хвилин)(?!\p{L}))/gu, '$1&nbsp;').replace(/(\d) × (?=\d)/g, '$1&nbsp;×&nbsp;');

/** plural(3, 'учень', 'учні', 'учнів') → «3 учні» */
export function plural(n, one, few, many) {
  const last = n % 10, teen = n % 100 > 10 && n % 100 < 15;
  return `${n} ${teen || last > 4 || !last ? many : last === 1 ? one : few}`;
}

/** Скільки минуло: «щойно», «5 хв», «2 год», «3 дні» */
export function ago(seconds) {
  if (seconds == null) return '';
  if (seconds < 60) return 'щойно';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} хв`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} год`;
  return plural(Math.floor(seconds / 86400), 'день', 'дні', 'днів');
}

/** Код класу: самі цифри з того, що ввели, і навпаки, з пробілом для читання: «483 920». */
export const codeOf = (text) => text.replace(/\D/g, '');
export const spaced = (code) => `${code.slice(0, 3)} ${code.slice(3)}`;

const ICONS = {
  back: 'M15 5l-7 7 7 7',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.6 4.6L19 7.4',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16.5a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4z',
  home: 'M4 11l8-7 8 7v9h-5.5v-5.5h-5V20H4z',
  things: 'M12 3.5l7.5 4.2v8.6L12 20.5l-7.5-4.2V7.7zM4.5 7.7l7.5 4.3 7.5-4.3M12 12v8.5',
  book: 'M12 6.5C10 5 7 4.5 3.5 4.5v13.5c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2V4.5C17 4.5 14 5 12 6.5zM12 6.5V20',
  people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 010 6M18.5 14.5c2 .8 3 2.7 3 5.5',
  search: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L21 21',
  warn: 'M12 4l9.5 16h-19zM12 10v4.6M12 17.4v.1',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
  hand: 'M7 13V6.5a1.5 1.5 0 013 0V11 4.5a1.5 1.5 0 013 0V11 6.5a1.5 1.5 0 013 0v6-3a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1.2c-1.9 0-3.2-.8-4.2-2.2l-3.3-4.1a1.5 1.5 0 012.5-1.7z',
};
export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

let toastTimer;
/** Коротке повідомлення внизу. action: { label, run } — кнопка, наприклад «Скасувати». */
export function toast(text, action) {
  const box = $('#toast');
  box.innerHTML = `<span>${esc(text)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  box.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('on'), action ? 7000 : 3500);
  if (action) $('button', box).onclick = () => { box.classList.remove('on'); action.run(); };
}

/** Вікно поверх сторінки. Повертає елемент <dialog>; закривається хрестиком, Esc і натиском повз. */
export function openDialog(html, { wide = false, onClose } = {}) {
  const dialog = document.createElement('dialog');
  dialog.className = wide ? 'wide' : '';
  dialog.innerHTML = `<div class="sheet"><button type="button" class="x" data-close aria-label="Закрити">${icon('close')}</button>${html}</div>`;
  document.body.append(dialog);
  dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });
  dialog.addEventListener('close', () => { dialog.remove(); onClose?.(); });
  dialog.showModal();
  return dialog;
}

/** Перепитати перед тим, що не повернути. */
export function ask(title, text, yes) {
  return new Promise((resolve) => {
    let answer = false;
    const dialog = openDialog(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button type="button" class="go red" data-yes>${esc(yes)}</button><button type="button" class="alt" data-close>Скасувати</button></div>`,
      { onClose: () => resolve(answer) });
    $('[data-yes]', dialog).onclick = () => { answer = true; dialog.close(); };
  });
}

/** Виконує дію, вимикаючи кнопку на цей час, і показує помилку людською мовою. */
export async function busy(button, run) {
  if (button) button.disabled = true;
  try {
    return await run();
  } catch (error) {
    toast(explain(error));
    return undefined;
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

export function explain(error) {
  if (error?.offline) return navigator.onLine ? 'База не відповідає. Спробуйте ще раз за хвилину.' : 'Немає інтернету. Спробуйте ще раз, коли з’явиться зв’язок.';
  if (error?.old) return 'База ще не знає цієї функції. Адміністратор має запустити новий setup.sql у Supabase.';
  console.error(error);
  return `Не вийшло: ${error?.message || error}`;
}
