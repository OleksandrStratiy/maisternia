// Клас на уроці: хто на якому кроці, хто кличе вчителя, учні й вироби класу.

import { sections, techIcon } from '../products/technologies.js';
import { cloud } from '../cloud.js';
import { dressed, designOf } from '../products/designs.js';
import { product, products } from '../products/index.js';
import { stepState } from '../store.js';
import { lessons, alone, THEORY } from '../theory/index.js';
import { giveAlone } from './theory.js';
import { $, $$, esc, icon, toast, ask, busy, explain, openDialog, plural, ago, spaced } from '../ui.js';
import { taskDialog, taskNote, assign, unassign } from './assign.js';
import { shotFrame, gallery, hang, stepTitle, when, forgetShots } from './shots.js';
import qrcode from '../../lib/qrcode.js';

const site = () => location.origin + location.pathname;

/** QR-код однією лінією SVG. */
function qr(text) {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  const n = code.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg class="qr" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR-код для входу в клас"><path d="M-2 -2h${n + 4}v${n + 4}h-${n + 4}z" fill="#fff"/><path d="${d}" fill="#14223c"/></svg>`;
}

// Рядки екрана «Урок». Їх показує і початкова сторінка, як приклад (start.js).

const numbered = (steps, id) => { const i = steps.findIndex((s) => s.id === id); return i < 0 ? '' : `${i + 1}. ${steps[i].title}`; };

/** Учень кличе вчителя: хто, на якому кроці й що перевірити. */
export const callCard = (r, title, step) => `<li>
  <div><b>${esc(r.name)}</b><p>${esc(title)}</p><p class="q">${esc(step?.teacher?.text || 'Перевірте крок')}?</p></div>
  <div class="row"><button type="button" class="go" data-ok="${r.user_id}">${icon('check')}Перевірено</button><button type="button" class="alt" data-redo="${r.user_id}">Переробити</button></div></li>`;

/** Назви етапів над клітинками. */
function stageHead(steps) {
  const stages = [];
  for (const s of steps) { const last = stages.at(-1); if (last && last.name === s.stage) last.n++; else stages.push({ name: s.stage, n: 1 }); }
  return stages.length > 1 ? `<div class="grid-head" aria-hidden="true"><span></span><span class="cells">${stages.map((s) => `<small style="flex:${s.n}">${esc(s.name)}</small>`).join('')}</span><span></span></div>` : '';
}

/** Один учень: клітинка на кожен крок і те, що він робить зараз. design — який дизайн він вибрав. */
export function pupilRow(r, n, item, steps, design = '') {
  const states = steps.map((s) => stepState(item, s, r.state, r));
  return `<button type="button" class="pupil" data-user="${r.user_id}">
    <span class="name">${esc(r.name)}${design && `<small>${esc(design)}</small>`}</span>
    <span class="cells">${steps.map((s, i) => `<i class="${r.call_step === s.id ? 'ask' : r.step === s.id && !states[i].ready ? 'now' : states[i].ready ? 'done' : ''}${i && steps[i - 1].stage !== s.stage ? ' gap' : ''}"></i>`).join('')}</span>
    <span class="at">${r.grade ? `<b>Оцінка ${r.grade}</b>` : r.finished ? '<b>Готово, поставте оцінку</b>' : esc(numbered(steps, r.step)) || 'Ще не розпочато'}${r.photos?.length ? `<small class="cam">${icon('camera')}${r.photos.length} фото</small>` : ''}</span>
    <span class="seen" data-seen="${n}">${ago(r.seen_ago)}</span></button>`;
}

let lastProduct = {};       // який виріб дивилися в якому класі

export function classPage(root, { go, bar }, id, tab = '') {
  let group = null, stop = () => {};
  bar({ back: { href: '#/klasy', title: 'Клас' } });
  root.innerHTML = '<p class="wait">Завантажую клас…</p>';

  const tabs = [['', 'Урок'], ['uchni', 'Учні'], ['vyroby', 'Вироби'], ['teoriia', 'Теорія']];
  const frame = () => {
    bar({ back: { href: '#/klasy', title: group.name } });
    root.innerHTML = `
      <section class="hero slim"><div class="hero-text"><h1>${esc(group.name)}</h1></div>
        <button type="button" class="plate" data-qr><small>Код класу</small><b>${spaced(group.code)}</b></button></section>
      <section class="band">
        <div class="tabs">${tabs.map(([path, title]) => `<a href="#/klas/${id}${path ? `/${path}` : ''}"${path === tab ? ' aria-current="page"' : ''}>${title}</a>`).join('')}</div>
        <div class="leaf"></div>
      </section>`;
    $('[data-qr]', root).onclick = showQr;
    return $('.leaf', root);
  };

  function showQr() {
    const url = `${site()}#/k/${group.code}`;
    openDialog(`<div class="poster"><div>${qr(url)}</div><div><h2>${esc(group.name)}</h2>
      <p>Наведи камеру на код і увійди через Google.</p>
      <p>Або відкрий <b>${esc(site().replace(/^https?:\/\//, '').replace(/\/$/, ''))}</b> і введи код</p><p class="big">${spaced(group.code)}</p></div></div>`, { wide: true });
  }

  (async () => {
    try { group = (await cloud.classes()).find((c) => c.id === id); } catch (error) { root.innerHTML = `<p class="wait">${esc(explain(error))}</p>`; return; }
    if (!root.isConnected || !$('.wait', root)) return;
    if (!group) { go('#/klasy'); return; }
    const leaf = frame();
    stop = { '': lesson, uchni: pupils, vyroby: making, teoriia: theory }[tab](leaf) || stop;
  })();

  // =================================================================== Урок ===

  function lesson(leaf) {
    const list = group.products.map((p) => ({ item: product(p.id), params: p.params })).filter((p) => p.item);
    if (!list.length) {
      leaf.innerHTML = `<div class="empty"><h2>Що робить ${esc(group.name)}?</h2><p>Виберіть виріб, і тут з’явиться поступ кожного учня.</p><a class="go" href="#/klas/${id}/vyroby">Вибрати виріб</a></div>`;
      return undefined;
    }
    let now = list.find((p) => p.item.id === lastProduct[id]) || list[0];
    let rows = null, stamp = '', loaded = 0, shown = '', opened = null, timer = 0, gone = false;
    // Дизайн у кожного учня може бути свій, а з ним і кроки
    const sizesOf = (r) => dressed(now.item, { ...now.item.defaults, ...now.params }, r.state.design);
    const steps = (r) => now.item.steps(sizesOf(r)), design = (r) => designOf(now.item, sizesOf(r));

    leaf.innerHTML = `
      ${list.length > 1 ? `<div class="chips">${list.map((p) => `<button type="button" data-product="${esc(p.item.id)}" aria-pressed="${p === now}">${esc(p.item.title)}</button>`).join('')}</div>` : ''}
      <p class="row task" id="task-line"></p>
      <div id="board"><p class="wait">Дивлюся, хто на якому кроці…</p></div>`;
    const board = $('#board', leaf);

    const taskLine = () => {
      const task = group.products.find((p) => p.id === now.item.id);
      $('#task-line', leaf).innerHTML = `<span>${esc(taskNote(task))}</span><button type="button" class="text" data-task>Термін і фото</button>`;
    };
    taskLine();

    async function load() {
      clearTimeout(timer);
      const asked = now;
      try {
        const next = await cloud.board(id, now.item.id, stamp);       // null: відколи питали, нічого не змінилося
        if (gone || asked !== now) return;
        if (next) {
          const more = rows && next.rows.filter((r) => r.call_step).length > rows.filter((r) => r.call_step).length;
          ({ rows, stamp } = next);
          loaded = Date.now();
          if (more) navigator.vibrate?.(200);
        }
        paint();
      } catch (error) {
        if (gone) return;
        if (!rows) board.innerHTML = `<p class="wait">${esc(explain(error))}</p>`;
      }
      timer = setTimeout(load, document.hidden ? 20000 : 5000);
    }

    const since = (seconds) => (seconds == null ? null : seconds + Math.round((Date.now() - loaded) / 1000));

    function paint() {
      const key = JSON.stringify([now.item.id, rows.map(({ seen_ago, call_ago, ...r }) => r)]);
      if (key === shown) { $$('[data-seen]', board).forEach((el) => { el.textContent = ago(since(rows[el.dataset.seen].seen_ago)); }); return; }
      shown = key;

      const calls = rows.filter((r) => r.call_step).sort((x, y) => y.call_ago - x.call_ago), finished = rows.filter((r) => r.finished).length;
      const shots = rows.reduce((sum, r) => sum + (r.photos?.length || 0), 0);
      // Дизайни різні — етапи не збігаються, тому їх над клітинками не пишемо
      const made = new Set(rows.map((r) => design(r)?.id)), mixed = now.item.designs && (made.size !== 1 || made.has(undefined));
      const cells = (r) => (mixed ? steps(r).map((s) => ({ ...s, stage: '' })) : steps(r)), own = (r) => (now.params?.design ? '' : design(r)?.title);
      const call = (r) => callCard(r, `${own(r) ? `«${own(r)}», ` : ''}${numbered(steps(r), r.call_step)}`, steps(r).find((s) => s.id === r.call_step));
      board.innerHTML = !rows.length
        ? `<div class="empty"><h2>У класі ще нікого</h2><p>Покажіть учням QR-код на дошці. Кожен увійде через Google і одразу з’явиться тут.</p><button type="button" class="go" data-poster>Показати QR-код</button></div>`
        : `
        ${calls.length ? `<h2>${plural(calls.length, 'учень чекає', 'учні чекають', 'учнів чекають')} на вас</h2>
          <ul class="calls">${calls.map(call).join('')}</ul>` : ''}
        <div class="spread"><h2>${plural(rows.length, 'учень', 'учні', 'учнів')}${finished ? `, ${plural(finished, 'завершив', 'завершили', 'завершили')}` : ''}</h2>
          ${shots ? `<button type="button" class="alt" data-gallery>${icon('camera')}Фото робіт, ${shots}</button>` : ''}</div>
        <div class="grid">${stageHead(cells(rows[0]))}${rows.map((r, n) => pupilRow({ ...r, seen_ago: since(r.seen_ago) }, n, now.item, cells(r), own(r))).join('')}</div>`;
      if (opened && $('dialog')) fillPupil();
    }

    // ---------------------------------------------------------- один учень ---

    /** Записати перевірку в базу й перечитати клас. Не записалося — теж перечитуємо, щоб на екрані була правда. */
    async function check(userId, step, ok, note) {
      try { await cloud.check(id, userId, now.item.id, step, ok, note); } finally { stamp = ''; load(); }
    }

    function answer(userId, ok, note = '') {
      const r = rows.find((x) => x.user_id === userId), step = r.call_step;
      r.checks = { ...r.checks, [step]: { ok, at: new Date().toISOString(), note } };
      r.call_step = null;
      paint();
      busy(null, async () => {
        await check(userId, step, ok, note);
        toast(ok ? `${r.name}: перевірено` : `${r.name}: на доробку`, { label: 'Скасувати', run: () => busy(null, () => check(userId, step, null)) });
      });
    }

    function redo(userId) {
      const r = rows.find((x) => x.user_id === userId);
      const dialog = openDialog(`<h2>Що виправити?</h2><p>${esc(r.name)} побачить це на своєму кроці. Можна нічого не писати, якщо пояснили на місці.</p>
        <form id="redo"><label for="redo-note" class="wide-label">Пояснення<textarea id="redo-note" rows="3" maxlength="300"></textarea></label><button class="go">Надіслати</button></form>`);
      $('#redo', dialog).onsubmit = (e) => { e.preventDefault(); const note = $('#redo-note', dialog).value; dialog.close(); answer(userId, false, note); };
    }

    /** Усі фото одразу: після уроку зручно пройтися по них і відкрити картку учня. */
    function photos() {
      const dialog = openDialog(`<h2>${esc(now.item.title)}: фото робіт</h2><ul class="shots">${gallery(rows, steps)}</ul>
        <p class="end"><button type="button" class="alt red" data-wipe>Видалити всі фото</button></p>`, { wide: true });
      hang(dialog);
      dialog.addEventListener('click', async (e) => {
        const button = e.target.closest('button');
        if (button?.dataset.user) { dialog.close(); openPupil(button.dataset.user); }
        else if (button && 'wipe' in button.dataset) {
          const paths = rows.flatMap((r) => r.photos.map((s) => s.path));
          if (await ask('Видалити всі фото?', 'Зникнуть усі фото учнів за цей виріб, і в них також. Повернути їх не можна.', 'Видалити')) busy(button, async () => { await cloud.deleteShots(paths); dialog.close(); toast('Фото видалено'); stamp = ''; load(); });
        }
      });
    }

    let sheet = null, marks = null;
    function openPupil(userId) {
      opened = userId;
      const r = rows.find((x) => x.user_id === userId);
      marks = { points: r.points ? [...r.points] : [], note: r.note };
      sheet = openDialog('<div id="pupil"></div>', { wide: true, onClose: () => { opened = sheet = null; } });
      sheet.addEventListener('click', onPupil);
      sheet.addEventListener('input', (e) => { if (e.target.id === 'note') marks.note = e.target.value; });
      sheet.addEventListener('change', (e) => {
        const { step } = e.target.dataset;
        if (!step) return;
        const x = rows.find((y) => y.user_id === opened), ok = e.target.checked ? true : null;
        x.checks = { ...x.checks };
        if (ok) x.checks[step] = { ok, at: new Date().toISOString() }; else delete x.checks[step];
        busy(null, () => check(opened, step, ok));
      });
      fillPupil();
    }

    function fillPupil() {
      const box = sheet && $('#pupil', sheet), r = rows.find((x) => x.user_id === opened);
      if (!box || !r) return;
      if (box.contains(document.activeElement) && document.activeElement.id === 'note') return;    // не збиваємо, поки пишуть
      const all = steps(r), self = r.state.self || [], at = all.findIndex((s) => s.id === r.step), title = design(r)?.title;
      const sum = marks.points.reduce((a, b) => a + (b || 0), 0), full = now.item.criteria.every((_, i) => marks.points[i]);
      box.innerHTML = `
        <h2>${esc(r.name)}</h2>
        <p>${title ? `Дизайн «${esc(title)}». ` : ''}${at >= 0 ? `Крок ${at + 1} з ${all.length}: ${esc(all[at].title)}. Останні зміни: ${ago(since(r.seen_ago))}${r.seen_ago >= 60 ? ' тому' : ''}.` : 'Цей виріб ще не розпочато.'}</p>
        ${r.call_step ? `<div class="check calling">${icon('hand')}<p><b>Чекає на перевірку</b>${esc(all.find((s) => s.id === r.call_step)?.teacher?.text || '')}</p>
          <button type="button" class="go" data-ok="${r.user_id}">Перевірено</button><button type="button" class="alt" data-redo="${r.user_id}">Переробити</button></div>` : ''}
        ${r.photos?.length ? `<ul class="shots">${r.photos.map((s, n) => `<li><a target="_blank" rel="noopener">${shotFrame(s.path, `Фото ${n + 1}`)}</a><small>${esc(stepTitle(all, s.path))}<br>${when(s.at)}</small></li>`).join('')}</ul>` : ''}
        <div class="cols"><div>
          <h3>Оцінка</h3>
          ${now.item.criteria.map((c, n) => `<div class="mark"><span>${esc(c[0])}<small>${self[n] ? `учень поставив собі ${esc(self[n])}` : esc(c[1])}</small></span>
            <span class="points">${[1, 2, 3].map((p) => `<button type="button" data-point="${n}-${p}" aria-pressed="${marks.points[n] === p}">${p}</button>`).join('')}</span></div>`).join('')}
          <label for="note" class="wide-label">Коментар для учня<textarea id="note" rows="2" maxlength="500">${esc(marks.note)}</textarea></label>
          <button type="button" class="go" data-grade${full ? '' : ' disabled'}>${full ? `Поставити ${sum}` : 'Поставте всі чотири бали'}</button>
        </div><div>
          <h3>Кроки</h3>
          <ul class="lines">${all.map((s, i) => {
            const st = stepState(now.item, s, r.state, r), byHand = r.state.hand?.[s.id] && !r.checks[s.id]?.ok;
            return `<li class="step-line${st.ready ? ' done' : ''}"><span>${i + 1}. ${esc(s.title)}${st.redo ? '<small>на доробці</small>' : byHand ? '<small>позначено на пристрої учня</small>' : ''}</span>
              ${s.teacher ? `<label class="tiny"><input type="checkbox" data-step="${esc(s.id)}"${r.checks[s.id]?.ok ? ' checked' : ''}>перевірено</label>` : ''}</li>`;
          }).join('')}</ul></div></div>`;
      hang(box);
    }

    function onPupil(e) {
      const button = e.target.closest('button');
      if (!button) return;
      const d = button.dataset;
      if (d.ok) answer(d.ok, true);
      else if (d.redo) redo(d.redo);
      else if (d.point) {
        const [n, p] = d.point.split('-').map(Number);
        marks.points[n] = marks.points[n] === p ? 0 : p;
        fillPupil();
        $(`[data-point="${d.point}"]`, sheet)?.focus();
      } else if ('grade' in d) {
        const grade = marks.points.reduce((a, b) => a + b, 0), name = rows.find((x) => x.user_id === opened).name;
        busy(button, async () => {
          await cloud.grade(id, opened, now.item.id, { points: marks.points, grade, note: marks.note.trim() });
          toast(`${name}: ${grade}`);
          sheet.close();
          load();
        });
      }
    }

    const onClick = (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      const d = button.dataset;
      if (d.product) {
        now = list.find((p) => p.item.id === d.product);
        lastProduct[id] = d.product;
        for (const b of button.parentElement.children) b.setAttribute('aria-pressed', b === button);
        rows = null;
        stamp = '';
        taskLine();
        load();
      } else if (d.ok) answer(d.ok, true);
      else if (d.redo) redo(d.redo);
      else if (d.user) openPupil(d.user);
      else if ('poster' in d) showQr();
      else if ('task' in d) taskDialog(group, now.item, taskLine);
      else if ('gallery' in d) photos();
    };
    leaf.addEventListener('click', onClick);
    const wake = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', wake);
    load();
    return () => { gone = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); };
  }

  // ================================================================== Учні ===

  function pupils(leaf) {
    let members = [];
    async function load() {
      try { members = await cloud.members(id); } catch (error) { leaf.innerHTML = `<p class="wait">${esc(explain(error))}</p>`; return; }
      if (!leaf.isConnected) return;
      leaf.innerHTML = `
        <div class="invite"><div>${qr(`${site()}#/k/${group.code}`)}</div><div>
          <h2>Запросити учнів</h2>
          <p>Учень наводить камеру на код, входить через Google, і він у класі. Можна і вручну: відкрити сайт і ввести код <b>${spaced(group.code)}</b>.</p>
          <div class="row"><button type="button" class="go" data-poster>Показати на дошці</button><button type="button" class="alt" data-copy>Скопіювати посилання</button></div></div></div>
        <h2>${members.length ? plural(members.length, 'учень', 'учні', 'учнів') : 'Поки що нікого'}</h2>
        <ul class="lines">${members.map((m, i) => `<li class="spread"><span>${esc(m.name)}</span><span class="row"><button type="button" class="text" data-rename="${i}">Перейменувати</button><button type="button" class="text red" data-remove="${i}">Прибрати</button></span></li>`).join('')}</ul>
        <h2>Клас</h2>
        <div class="row"><button type="button" class="alt" data-class-name>Змінити назву</button>
          <button type="button" class="alt" data-archive>${group.archived ? 'Повернути з архіву' : 'В архів'}</button>
          <button type="button" class="alt red" data-delete>Видалити</button></div>`;
    }
    const rename = (title, value, max, save) => {
      const dialog = openDialog(`<h2>${title}</h2><form id="rename" class="inline"><label for="new-name">Назва<input id="new-name" value="${esc(value)}" maxlength="${max}" minlength="${max === 60 ? 2 : 1}" required></label><button class="go">Зберегти</button></form>`);
      $('#new-name', dialog).select();
      $('#rename', dialog).onsubmit = (e) => { e.preventDefault(); busy($('.go', dialog), async () => { await save($('#new-name', dialog).value.trim()); dialog.close(); }); };
    };
    leaf.addEventListener('click', async (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      const d = button.dataset;
      if ('poster' in d) showQr();
      else if ('copy' in d) navigator.clipboard.writeText(`${site()}#/k/${group.code}`).then(() => toast('Посилання скопійовано'), () => toast(`Код класу ${group.code}`));
      else if (d.rename) { const m = members[d.rename]; rename('Ім’я учня', m.name, 60, async (name) => { await cloud.renameMember(m.user_id, name); load(); }); }
      else if (d.remove) {
        const m = members[d.remove];
        if (await ask('Прибрати учня?', `${m.name} більше не буде в класі ${group.name}. Позначки лишаться, і учень зможе повернутися за кодом, а фото його робіт видаляться.`, 'Прибрати')) busy(button, async () => { await forgetShots(id, m.user_id); await cloud.removeMember(m.user_id); load(); });
      } else if ('className' in d) rename('Назва класу', group.name, 40, async (name) => { await cloud.changeClass(id, { name }); go(`#/klas/${id}/uchni`); });
      else if ('archive' in d) busy(button, async () => { await cloud.changeClass(id, { archived: !group.archived }); toast(group.archived ? 'Клас повернуто' : 'Клас в архіві, код більше не діє'); go('#/klasy'); });
      else if ('delete' in d) {
        if (await ask('Видалити клас?', `Клас ${group.name}, список учнів, перевірки, оцінки й фото робіт зникнуть, повернути їх не можна. Якщо клас просто випустився, краще відправити в архів.`, 'Видалити')) busy(button, async () => { const shots = await cloud.shots(id); if (shots.length) await cloud.deleteShots(shots.map((s) => s.path)); await cloud.deleteClass(id); go('#/klasy'); });
      }
    });
    load();
  }

  // ================================================================ Вироби ===

  function making(leaf) {
    leaf.innerHTML = `<div id="tasks"></div>
      <h2>Каталог</h2><p>Учні бачать лише ввімкнені вироби.</p>
      ${sections(products().filter((p) => !p.own || p.published)).map(([t, items]) => `<h3 class="tech">${techIcon(t)}${t.title}</h3><ul class="lines">${items.map((item) => {
        const on = group.products.find((p) => p.id === item.id);
        return `<li class="spread"><label class="switch"><input type="checkbox" data-does="${esc(item.id)}"${on ? ' checked' : ''}><span>${esc(item.title)}<small>${esc(item.summary ? item.summary({ ...item.defaults, ...on?.params }) : item.grade)}</small></span></label>
          <a class="text" href="#/vyrib/${esc(item.id)}/klas/${id}">${item.sizes.length ? 'Розміри й заготовки' : 'Відкрити'}</a></li>`;
      }).join('')}</ul>`).join('')}`;
    const tasks = () => {
      const given = group.products.map((task) => [task, product(task.id)]).filter(([, item]) => item);
      $('#tasks', leaf).innerHTML = `<h2>Задано класу</h2>${given.length ? `<ul class="lines">${given.map(([task, item]) => `<li class="spread"><span><b>${esc(item.title)}</b><br><small>${esc(taskNote(task))}</small></span>
        <button type="button" class="alt" data-task="${esc(item.id)}">Термін і фото</button></li>`).join('')}</ul>` : '<p>Поки нічого. Увімкніть виріб у каталозі, і він з’явиться в учнів.</p>'}`;
    };
    tasks();
    leaf.addEventListener('click', (e) => { const { task } = e.target.closest('button')?.dataset || {}; if (task) taskDialog(group, product(task), tasks); });
    leaf.addEventListener('change', (e) => {
      const pid = e.target.dataset.does;
      if (!pid) return;
      const item = product(pid), on = e.target.checked;
      busy(e.target, async () => {
        try { if (on) await assign(group, item); else if (!await unassign(group, item)) { e.target.checked = true; return; } } catch (error) { e.target.checked = !on; throw error; }
        tasks();
        if (on) toast(`${group.name} робить: ${item.title}`, { label: 'Термін і фото', run: () => taskDialog(group, item, tasks) }); else toast('Вимкнено');
      });
    });
  }

  // ================================================================ Теорія ===

  function theory(leaf) {
    const given = alone(group.products);
    leaf.innerHTML = `<h2>Теорія для класу</h2><p>Увімкнені уроки учні бачать на головній. Уроки до виробів сайт показує в самих виробах, а змінити їх можна на сторінці виробу, вкладка «Для класу».</p>
      <ul class="lines">${lessons.map((l) => `<li class="spread"><label class="switch"><input type="checkbox" data-alone="${l.id}"${given.includes(l) ? ' checked' : ''}><span>${esc(l.title)}<small data-done="${l.id}">${esc(l.hook)}</small></span></label>
        <a class="text" href="#/teoriia/${l.id}">Відкрити</a></li>`).join('')}</ul>`;
    leaf.addEventListener('change', (e) => { const l = lessons.find((x) => x.id === e.target.dataset.alone); if (l) giveAlone(e.target, group, l); });
    // Хто вже виконав завдання «Спробуй»
    cloud.board(id, THEORY).then((board) => {
      for (const el of $$('[data-done]', leaf)) {
        const names = board.rows.filter((r) => r.state.ok?.[el.dataset.done]?.[0]).map((r) => r.name);
        if (names.length) el.textContent = `Завдання виконали ${names.length} з ${board.rows.length}: ${names.join(', ')}`;
      }
    }, () => {});
  }

  return () => stop();
}
