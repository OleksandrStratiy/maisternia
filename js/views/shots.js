// Фото роботи: учень знімає етап або виріб у кінці уроку, учитель дивиться, коли має час.
// Файли лежать у закритому сховищі, тому адреса кожного тимчасова: див. cloud.shotUrls().

import { cloud } from '../cloud.js';
import { shrink } from '../photo.js';
import { $, $$, esc, icon, ask, busy, explain, toast } from '../ui.js';

const MAX = 6;               // стільки фото на виріб приймає база (setup.sql)
const SIZE = { side: 1280, limit: 220000, start: .72 };      // близько 100–200 КБ: сховище безкоштовне, але мале

/** Крок записано в назві файла: клас/учень/виріб/крок_випадкове.webp */
const stepOf = (path) => path.split('/').pop().replace(/_[^_]*$/, '');
export const stepTitle = (steps, path) => steps.find((s) => s.id === stepOf(path))?.title || '';

export const when = (at) => new Date(at).toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** Порожня рамка. Саме фото вставляє hang(), коли база дасть адресу. */
export const shotFrame = (path, alt) => `<img data-shot="${esc(path)}" alt="${esc(alt)}">`;
export async function hang(root) {
  const images = $$('[data-shot]', root);
  if (!images.length) return;
  let urls;
  try { urls = await cloud.shotUrls(images.map((i) => i.dataset.shot)); } catch (error) { if (!error.offline) console.error(error); return; }
  for (const image of images) {
    const url = urls.get(image.dataset.shot);
    if (!url) continue;
    image.loading = 'lazy';
    image.src = url;
    const link = image.closest('a');
    if (link) link.href = url;
  }
}

/** Блок «Фото в кінці уроку» на кроці учня. Живе, доки відкрито сторінку виробу, і переживає її перемальовування. */
export function shotBox(item, { steps, step, shut }) {
  let list = null, box = null, waiting = null, state = '';      // waiting — стиснене фото, яке ще не дійшло
  const where = () => [cloud.me.class.id, item.id, cloud.user.id];

  async function load() {
    try { list = await cloud.shots(...where()); } catch (error) { state = explain(error); }
    paint();
  }
  function paint() {
    if (!box?.isConnected) return;
    const full = list?.length >= MAX, closed = shut();
    if (closed && !list?.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<h3>Фото в кінці уроку</h3>
      ${closed ? '' : '<p>Не встиг показати роботу? Сфотографуй виріб, і вчитель перевірить пізніше. Знімай лише виріб, без облич.</p>'}
      ${list?.length ? `<ul class="shots">${list.map((s, i) => `<li><a target="_blank" rel="noopener">${shotFrame(s.path, `Фото ${i + 1}`)}</a>
        <small>${esc(stepTitle(steps(), s.path))}<br>${when(s.at)}</small>
        ${closed ? '' : `<button type="button" class="text red" data-unshoot="${i}">Видалити</button>`}</li>`).join('')}</ul>` : ''}
      ${state ? `<p role="status">${esc(state)}</p>` : ''}
      ${closed || !list ? '' : waiting ? `<button type="button" class="alt" data-resend${state === 'Надсилаю…' ? ' disabled' : ''}>Надіслати ще раз</button>`
        : full ? `<p class="mute">Уже ${MAX} фото, це межа. Щоб додати нове, видали старе.</p>`
        : `<label class="alt shoot">${icon('camera')}Сфотографувати<input type="file" accept="image/*" capture="environment"></label>`}`;
    const input = $('input', box);
    if (input) input.onchange = () => take(input.files[0]);
    hang(box);
  }
  async function take(file) {
    if (!file) return;
    state = 'Готую фото…';
    paint();
    try { waiting = { blob: await shrink(file, SIZE), step: step() }; } catch { state = 'Цей файл не відкривається як фото.'; paint(); return; }
    send();
  }
  async function send() {
    state = 'Надсилаю…';
    paint();
    try {
      const path = await cloud.sendShot(cloud.me.class.id, item.id, waiting.step, waiting.blob);
      list = [{ path, at: new Date().toISOString() }, ...list];
      waiting = null;
      state = 'Фото надіслано, учитель його побачить.';
    } catch (error) {
      state = error.offline ? 'Немає зв’язку. Не закривай сторінку й надішли ще раз, коли він з’явиться.' : explain(error);
      if (error.refused) waiting = null;
    }
    paint();
  }
  const onClick = async (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if ('resend' in button.dataset) send();
    else if (button.dataset.unshoot) {
      const shot = list[button.dataset.unshoot];
      if (await ask('Видалити фото?', 'Учитель його більше не побачить.', 'Видалити')) busy(button, async () => { await cloud.deleteShots([shot.path]); list = list.filter((s) => s !== shot); state = ''; paint(); });
    }
  };
  return {
    /** Крок намалювали наново: показати блок у новому місці. */
    attach(element) {
      box = element;
      box.onclick = onClick;
      if (list) paint(); else { paint(); load(); }
    },
  };
}

/** Усі фото класу для одного виробу. rows — рядки екрана «Урок». open(учень) відкриває його картку. */
export function gallery(rows, stepsOf) {
  return rows.flatMap((r) => (r.photos || []).map((s) => ({ ...s, r }))).sort((a, b) => b.at.localeCompare(a.at))
    .map(({ path, at, r }) => `<li><button type="button" data-user="${r.user_id}">${shotFrame(path, `Робота: ${r.name}`)}<b>${esc(r.name)}</b></button><small>${esc(stepTitle(stepsOf(r), path))}<br>${when(at)}</small></li>`).join('');
}

/** Прибрати фото учня з класу, коли він звідти йде. Не вийшло — не заважаємо йому піти. */
export async function forgetShots(classId, userId) {
  try {
    const shots = await cloud.shots(classId, null, userId);
    if (shots.length) await cloud.deleteShots(shots.map((s) => s.path));
  } catch (error) { console.error(error); toast('Старі фото не видалилися'); }
}
