// Свій виріб: назва, матеріали, кроки з фото, перевірки, критерії.
// Чернетка зберігається на пристрої сама, тож випадково закрита сторінка нічого не зіпсує.

import { technologies } from '../products/technologies.js';
import { cloud } from '../cloud.js';
import { product, loadProducts } from '../products/index.js';
import { emptyBody } from '../products/custom.js';
import { $, $$, esc, icon, toast, ask, busy } from '../ui.js';

const PHOTO_SIDE = 1400;     // більший бік фото після стиснення, пікселів
const PHOTO_LIMIT = 1.4e6;   // база не бере фото, важчі за 1,5 МБ
const lines = (text) => text.split('\n').map((s) => s.trim()).filter(Boolean);
const newStep = () => ({ id: `s${Math.random().toString(36).slice(2, 8)}`, title: '', text: '', photo: '', checks: [], teacher: false, warn: '' });
const photosOf = (body) => [body.cover, body.drawing, ...body.steps.map((s) => s.photo)].filter(Boolean);

/** Фото з телефона важить кілька мегабайтів: зменшуємо до 100–300 КБ. */
async function shrink(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const pack = (type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  let blob;
  for (const quality of [.82, .6, .4]) {
    blob = await pack('image/webp', quality);
    if (blob?.type !== 'image/webp') blob = await pack('image/jpeg', quality);     // Safari не вміє записувати webp
    if (blob.size < PHOTO_LIMIT) break;
  }
  return blob;
}

export function editor(root, { go, bar }, id) {
  const item = id && product(id);
  if (id && !item) { root.innerHTML = '<p class="wait">Шукаю цей виріб…</p>'; return undefined; }
  if (id && !item.mine) { go(`#/vyrib/${id}`); return undefined; }          // чужий виріб можна лише дивитися
  bar({ back: { href: '#/vyroby', title: id ? 'Редагування' : 'Новий виріб' } });

  const DRAFT = `maisternia:draft:${cloud.user.id}:${id || 'new'}`;
  // uploaded — фото, завантажені, поки виріб редагували: зайві приберемо, щоб не займали сховище
  const saved = id ? { title: item.row.title, grade: item.row.grade, shared: item.row.shared, body: { ...emptyBody(), ...item.row.body }, uploaded: [] }
    : { title: '', grade: '', shared: false, body: { ...emptyBody(), steps: [newStep()] }, uploaded: [] };
  let draft = structuredClone(saved), restored = false;      // saved лишається таким, як у базі
  try {
    const kept = JSON.parse(localStorage.getItem(DRAFT));
    if (kept?.body) { draft = { ...draft, ...kept }; restored = true; }
  } catch { /* чернетки немає */ }
  const keep = () => { try { localStorage.setItem(DRAFT, JSON.stringify(draft)); } catch { /* пам’ять зайнята */ } };
  const drop = () => { try { localStorage.removeItem(DRAFT); } catch { /* нічого */ } };
  /** Прибрати зі сховища фото, яких немає в keepBody. */
  const sweep = async (keepBody) => {
    const kept = photosOf(keepBody), extra = [...new Set([...photosOf(saved.body), ...draft.uploaded])].filter((path) => !kept.includes(path));
    if (extra.length) await cloud.deletePhotos(extra).catch(() => {});
  };

  const photoBox = (where, path, title) => `<div class="shot">
      <label>${path ? `<img src="${esc(cloud.photoUrl(path))}" alt="${esc(title)}">` : `${icon('camera')}<span>${esc(title)}</span>`}<input type="file" accept="image/*" data-photo="${where}"></label>
      ${path ? `<button type="button" class="text red" data-unphoto="${where}">Прибрати фото</button>` : ''}</div>`;
  const area = (name, title, value, hint, rows = 4) =>
    `<label class="wide-label" for="${name}">${title}<textarea id="${name}" data-field="${name}" rows="${rows}" placeholder="${hint}">${esc(value)}</textarea></label>`;

  const step = (s, i, all) => `<li class="edit-step" data-step="${i}">
      <div class="edit-top"><b>Крок ${i + 1}</b><span class="row">
        <button type="button" class="mini" data-move="-1" aria-label="Вище"${i ? '' : ' disabled'}>${icon('up')}</button>
        <button type="button" class="mini" data-move="1" aria-label="Нижче"${i < all.length - 1 ? '' : ' disabled'}>${icon('down')}</button>
        <button type="button" class="mini" data-cut aria-label="Видалити крок">${icon('close')}</button></span></div>
      ${photoBox(`step${i}`, s.photo, 'Фото кроку')}
      <div class="edit-text">
        <label class="wide-label" for="t${i}">Назва<input id="t${i}" data-of="title" maxlength="80" value="${esc(s.title)}" placeholder="Склей стінки"></label>
        <label class="wide-label" for="x${i}">Що робити<textarea id="x${i}" data-of="text" rows="4">${esc(s.text)}</textarea></label>
        <label class="wide-label" for="c${i}">Що учень перевіряє сам, по одному в рядку<textarea id="c${i}" data-of="checks" rows="2" placeholder="Кути прямі">${esc(s.checks.join('\n'))}</textarea></label>
        <label class="wide-label" for="w${i}">Застереження, якщо крок небезпечний<input id="w${i}" data-of="warn" maxlength="300" value="${esc(s.warn)}"></label>
        <label class="switch"><input type="checkbox" id="k${i}" data-of="teacher"${s.teacher ? ' checked' : ''}><span>Далі тільки після моєї перевірки</span></label>
      </div></li>`;

  function paint() {
    const { body } = draft;
    root.innerHTML = `<section class="band editor">
      <h1>${id ? esc(saved.title) : 'Новий виріб'}</h1>
      ${restored ? '<p class="note">Відкрито незбережену чернетку з цього пристрою. <button type="button" class="text" data-forget>Відкинути її</button></p>' : ''}
      <div class="edit-main">
        ${photoBox('cover', body.cover, 'Фото готового виробу')}
        <div>
          <label class="wide-label" for="title">Назва<input id="title" data-field="title" maxlength="80" value="${esc(draft.title)}" placeholder="Підставка для телефона"></label>
          <div class="pair"><label class="wide-label" for="grade">Клас<input id="grade" data-field="grade" maxlength="40" value="${esc(draft.grade)}" placeholder="5–6 клас"></label>
          <label class="wide-label" for="material">Матеріал<input id="material" data-field="material" maxlength="40" value="${esc(body.material)}" placeholder="фанера"></label></div>
          <label class="wide-label" for="tech">Технологія, розділ у каталозі<select id="tech" data-field="tech"><option value="">Не вказано</option>${technologies.map((t) => `<option value="${t.id}"${body.tech === t.id ? ' selected' : ''}>${t.title}</option>`).join('')}</select></label>
          ${area('about', 'Про виріб', body.about, 'Що вийде і чому робимо саме так', 3)}
        </div>
      </div>
      <h2>Що потрібно</h2>
      <p>По одному в рядку.</p>
      <div class="cols">${area('tools', 'Інструменти', body.tools.join('\n'), 'лобзик&#10;косинець')}${area('materials', 'Матеріали', body.materials.join('\n'), 'фанера 4 мм&#10;клей ПВА')}${area('parts', 'Деталі й розміри', body.parts.join('\n'), 'Основа, 1 шт, 120 × 80 мм')}</div>
      ${photoBox('drawing', body.drawing, 'Фото або скан креслення')}
      <h2>Кроки</h2>
      <ol class="edit-steps">${body.steps.map(step).join('')}</ol>
      <button type="button" class="alt" data-add>${icon('plus')}Додати крок</button>
      <h2>За що ставите бали</h2>
      <p>Чотири критерії по 3 бали, разом 12. Напишіть, що означає найвищий бал.</p>
      <div class="criteria">${body.criteria.map(([name, best], i) => `<div class="pair"><label class="wide-label" for="n${i}">Критерій ${i + 1}<input id="n${i}" data-crit="${i}-0" maxlength="40" value="${esc(name)}"></label>
        <label class="wide-label" for="b${i}">На 3 бали<input id="b${i}" data-crit="${i}-1" maxlength="120" value="${esc(best)}"></label></div>`).join('')}</div>
      ${cloud.admin ? `<label class="switch"><input type="checkbox" id="shared" data-shared${draft.shared ? ' checked' : ''}><span>Показати всім на сайті<small>Виріб побачать усі вчителі, учні й ті, хто без акаунта</small></span></label>` : ''}
      <p class="err" id="err" role="alert"></p>
      <div class="row end"><button type="button" class="go" data-save="1">${item?.published ? 'Зберегти' : 'Показати учням'}</button>
        <button type="button" class="alt" data-save="0">${item?.published ? 'Сховати від учнів' : 'Зберегти чернетку'}</button>
        ${id ? '<button type="button" class="text red" data-delete>Видалити виріб</button>' : ''}</div></section>`;
  }

  function setPhoto(where, path) {
    if (where.startsWith('step')) draft.body.steps[where.slice(4)].photo = path; else draft.body[where] = path;
    keep();
    const y = scrollY;
    paint();
    scrollTo(0, y);
  }

  const onInput = (e) => {
    const t = e.target, d = t.dataset, index = t.closest('[data-step]')?.dataset.step;
    if (d.field) {
      if (d.field === 'title' || d.field === 'grade') draft[d.field] = t.value;
      else draft.body[d.field] = ['tools', 'materials', 'parts'].includes(d.field) ? lines(t.value) : t.value;
    } else if (d.of) draft.body.steps[index][d.of] = d.of === 'checks' ? lines(t.value) : d.of === 'teacher' ? t.checked : t.value;
    else if ('shared' in d) draft.shared = t.checked;
    else if (d.crit) { const [i, k] = d.crit.split('-'); draft.body.criteria[i][k] = t.value; }
    else return;
    keep();
  };

  const onChange = (e) => {
    const { photo } = e.target.dataset, file = e.target.files?.[0];
    if (!photo || !file) return;
    const box = e.target.closest('.shot');
    box.classList.add('sending');
    busy(null, async () => {
      try {
        const path = await cloud.uploadPhoto(await shrink(file));
        draft.uploaded.push(path);
        setPhoto(photo, path);
      } finally { box.classList.remove('sending'); }
    });
  };

  const onClick = async (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const d = button.dataset, { steps } = draft.body, index = Number(button.closest('[data-step]')?.dataset.step);
    if ('add' in d) {
      steps.push(newStep());
      keep();
      paint();
      $(`#t${steps.length - 1}`, root).focus();
    } else if (d.move) {
      steps.splice(index + Number(d.move), 0, ...steps.splice(index, 1));
      keep();
      paint();
      $(`[data-step="${index + Number(d.move)}"]`, root).scrollIntoView({ block: 'center' });
    } else if ('cut' in d) {
      const s = steps[index];
      if ((s.title || s.text || s.photo) && !await ask('Видалити крок?', `Крок ${index + 1}${s.title ? ` «${s.title}»` : ''} зникне разом із фото.`, 'Видалити')) return;
      steps.splice(index, 1);
      keep();
      const y = scrollY;
      paint();
      scrollTo(0, y);
    } else if (d.unphoto) setPhoto(d.unphoto, '');
    else if ('forget' in d) { sweep(saved.body); drop(); go(id ? `#/redaktor/${id}` : '#/redaktor'); }
    else if (d.save) save(button, d.save === '1');
    else if ('delete' in d) {
      if (!await ask('Видалити виріб?', `«${saved.title}» зникне з каталогу в усіх, хто його бачив. Повернути його не можна.`, 'Видалити')) return;
      busy(button, async () => {
        await cloud.deleteProduct(id);
        await sweep(emptyBody());
        drop();
        await loadProducts();
        go('#/vyroby');
      });
    }
  };

  function save(button, published) {
    const error = $('#err', root), title = draft.title.trim();
    const steps = draft.body.steps.filter((s) => s.title.trim() || s.text.trim() || s.photo);
    const nameless = steps.findIndex((s) => !s.title.trim());
    error.textContent = title.length < 2 ? 'Дайте виробу назву.'
      : published && !steps.length ? 'Додайте хоча б один крок.'
      : published && nameless >= 0 ? `Назвіть крок ${nameless + 1}.` : '';
    if (error.textContent) { error.scrollIntoView({ block: 'center' }); return; }

    busy(button, async () => {
      const body = { ...draft.body, steps };
      const shared = cloud.admin && draft.shared;
      const { id: savedId } = await cloud.saveProduct({ id, title, grade: draft.grade.trim(), body, published, shared });
      await sweep(body);
      drop();
      await loadProducts();
      toast(!published ? 'Чернетку збережено, учні її не бачать' : shared ? 'Виріб бачать усі' : 'Ваші учні вже бачать цей виріб');
      go(`#/vyrib/${savedId}`);
    });
  }

  root.addEventListener('input', onInput);
  root.addEventListener('change', onChange);
  root.addEventListener('click', onClick);
  paint();
  return () => {
    root.removeEventListener('input', onInput);
    root.removeEventListener('change', onChange);
    root.removeEventListener('click', onClick);
  };
}
