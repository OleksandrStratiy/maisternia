// Сторінка виробу: ліворуч малюнок, праворуч креслення, кроки або (для вчителя) розміри для класу.

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { picture } from '../iso.js';
import { dressed, designOf } from '../products/designs.js';
import { product } from '../products/index.js';
import { techLinks } from '../products/technologies.js';
import { Stage } from '../stage.js';
import { $, esc, flow, icon, toast, ask, busy, explain, plural } from '../ui.js';
import { taskOf, isClosed } from '../tasks.js';
import { stepBar, badge } from './cards.js';
import { taskDialog, taskNote, assign, unassign } from './assign.js';
import { shotBox } from './shots.js';
import { lessonsFor, lessonAt } from '../theory/index.js';
import { lessonsBlock, lessonHint, lessonPicker, pickLesson, comeBackToSteps } from './theory.js';
import { fillSheet, printCard, partsTable } from './sheet.js';

let look = '';               // який малюнок обрано на вкладці «Креслення»
let chosenClass = null;      // клас, для якого вчитель дивиться картку
let alarm = null;            // таймер кроку: { key, end }

export function productPage(root, { bar }, id, tab = '', classId) {
  const item = product(id);
  if (!item) {
    bar({ back: { href: '#/vyroby', title: 'Виріб' } });
    root.innerHTML = '<p class="wait">Шукаю цей виріб…</p>';
    return undefined;
  }
  const home = cloud.user && !cloud.teacher ? '#/' : '#/vyroby';      // в учня каталог на головній сторінці
  const toHome = cloud.pupil ? 'До завдань' : 'До виробів';
  bar({ back: { href: home, title: item.title } });
  if (cloud.pupil && !taskOf(id)) {
    root.innerHTML = `<section class="band"><div class="empty"><h1>${esc(item.title)}</h1><p>Цього виробу немає серед завдань твого класу.</p><a class="go" href="#/">До завдань</a></div></section>`;
    return undefined;
  }
  const shut = () => isClosed(taskOf(id));       // закрите завдання можна гортати, але не змінювати
  let viewing = '';                              // крок, який дивляться в закритому завданні

  let classes = null;        // класи вчителя
  const group = () => classes?.find((c) => c.id === chosenClass);
  const opened = () => group()?.products.find((p) => p.id === item.id);
  /** Розміри класу, як їх записав учитель. */
  const given = () => {
    if (!cloud.teacher) return store.classSizes(item);
    const s = { ...item.defaults, ...opened()?.params };
    return item.validate?.(s) ? { ...item.defaults } : s;
  };
  /** Те саме з дизайном, який вибрано на цьому пристрої. */
  const sizes = () => dressed(item, given(), store.work(item.id).design);
  /** Вибір теорії: для учня з його класу, для вчителя з класу, який він дивиться. */
  const theory = () => (cloud.teacher ? group()?.products : cloud.me?.products);
  comeBackToSteps(tab === 'kroky' ? id : '');
  const undecided = () => Boolean(item.designs) && !designOf(item, sizes());
  if (classId) chosenClass = classId;
  if (!item.looks?.some(([name]) => name === look)) look = item.looks?.[0][0] || '';

  const tabs = [['', 'Креслення'], ['kroky', 'Кроки'], ...(cloud.teacher ? [['klas', 'Для класу']] : [])];
  root.className = 'work';
  root.dataset.tab = tab || 'draw';
  root.innerHTML = `
    <section class="stage">
      <header><a class="crumb" href="${home}">${icon('back')}${cloud.pupil ? toHome : 'Усі вироби'}</a><h1>${esc(item.title)}</h1><p></p></header>
      <div class="pic"></div>
      ${!tab && item.looks ? `<div class="seg">${item.looks.map(([name, title]) => `<button type="button" data-look="${name}" aria-pressed="${name === look}">${title}</button>`).join('')}</div>` : ''}
    </section>
    <section class="desk">
      <div class="tabs">${tabs.map(([path, title]) => `<a href="#/vyrib/${esc(item.id)}${path ? `/${path}` : ''}"${path === tab ? ' aria-current="page"' : ''}>${title}</a>`).join('')}</div>
      <div class="leaf"></div>
    </section>`;
  const leaf = $('.leaf', root), stage = new Stage($('.pic', root));

  // ------------------------------------------------------------- малюнок ---

  function show(options) {
    const p = current(), s = tab === 'klas' ? given() : sizes(), design = designOf(item, s), all = item.designs && !design;
    $('.stage header p', root).textContent = [item.grade, design ? `дизайн «${design.title}»` : item.material].filter(Boolean).join(', ');
    if ($('.seg', root)) $('.seg', root).hidden = Boolean(all);
    if (item.scene) stage.scene(item.scene(all ? item.cover : tab === 'kroky' ? p.step.id : tab === 'klas' ? 'parts' : look, s), options);
    else {
      const url = tab === 'kroky' ? p.step.photo : item.photo;
      if (url) stage.photo(url, tab === 'kroky' ? p.step.title : item.title);
      else stage.sign(tab === 'kroky' && !p.step.rating ? p.index + 1 : item.title.trim()[0].toUpperCase());
    }
  }

  function current() {
    const w = store.work(item.id);
    const p = store.progress(item, sizes(), shut() && viewing ? { ...w, at: viewing } : w, store.review(item.id));
    return { ...p, step: p.steps[p.index], state: p.states[p.index] };
  }

  // ----------------------------------------------------------- креслення ---

  /** Вибір дизайну: картка з малюнком на кожен. */
  const designs = (title) => `<fieldset class="designs"><legend>${title}</legend><div>${item.designs.map((d) => `
    <label><input type="radio" name="design" id="design-${d.id}" value="${d.id}" data-design${sizes().design === d.id ? ' checked' : ''}${shut() ? ' disabled' : ''}>
      ${picture(d.scene('ready', given()), 260, 240, { notes: 0, alt: '' })}<b>${esc(d.title)}</b><small>${esc(d.facts(given()))}</small></label>`).join('')}</div></fieldset>`;

  const marks = () => `<h3>За що даємо бали</h3>
      <table><tbody>${item.criteria.map((c) => `<tr><td><b>${esc(c[0])}</b><br>${esc(c[1])}</td><td class="num">до 3 балів</td></tr>`).join('')}</tbody></table>`;

  /** Угорі сторінки: термін, «Завершено» або «Закрито». */
  const taskLine = () => (taskOf(id) ? badge(item) + (shut() ? '<p class="mute">Завдання закрито, тому позначки й фото вже не змінюються.</p>' : '') : '');

  function drawTab() {
    const whose = group() ? `<p class="mute">Так бачить картку клас ${esc(group().name)}</p>` : '';
    if (undecided()) { leaf.innerHTML = `${whose}${taskLine()}${designs('Вибери дизайн')}<p>${esc(item.about)}</p>${cloud.pupil ? '' : techLinks(item)}${marks()}`; return; }

    const p = current(), fresh = !p.done, parts = item.parts(sizes()), design = designOf(item, sizes()), about = (design || item).about;
    leaf.innerHTML = `
      ${whose}
      ${taskLine()}
      ${design && !given().design ? designs('Вибери дизайн') : ''}
      <h2>${esc(design?.title || item.lead)}</h2>
      <p class="facts">${esc([item.grade, item.material, plural(p.total, 'крок', 'кроки', 'кроків')].filter(Boolean).join(', '))}</p>
      ${about ? `<p>${esc(about)}</p>` : ''}
      ${given().design ? '<p class="mute">Цей дизайн робить увесь клас.</p>' : ''}
      <div class="row"><a class="go" href="#/vyrib/${esc(item.id)}/kroky">${shut() ? 'Переглянути кроки' : fresh ? 'Почати роботу' : p.done === p.total ? 'Переглянути кроки' : `Продовжити: ${esc(p.step.title.toLowerCase())}`}</a>
        ${cloud.teacher && item.mine ? `<a class="alt" href="#/redaktor/${esc(item.id)}">Редагувати</a>` : ''}</div>
      ${lessonsBlock(lessonsFor(item, theory()), item.id)}
      ${parts.length || item.drawing || item.drawingPhoto ? '<h3>Розміри</h3>' : ''}
      ${item.drawing ? '<div id="drawing"></div>' : item.drawingPhoto ? `<img class="photo" src="${esc(item.drawingPhoto)}" alt="Креслення">` : ''}
      ${parts.length ? partsTable(parts) : ''}
      <div class="cols">${item.kit(sizes()).map(([name, list]) => `<div><h3>${name}</h3><ul class="lines">${list.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>
      ${marks()}
      ${item.tech?.length && !cloud.pupil ? `<h3>Схожі вироби</h3>${techLinks(item)}` : ''}
      <p class="end"><button type="button" class="alt" data-print>Надрукувати картку</button></p>
      ${item.pattern?.(sizes()) ? '<p class="mute">Шаблони в натуральну величину надрукуються на останній сторінці.</p>' : ''}`;
    fitDrawing();
  }
  function fitDrawing() {
    const box = $('#drawing', leaf);
    if (box) box.innerHTML = item.drawing(sizes(), Math.max(280, Math.floor(box.clientWidth)));
  }

  // --------------------------------------------------------------- кроки ---

  function teacherCheck(step, state) {
    const w = store.work(item.id), name = esc(step.teacher.text);
    const approved = store.review(item.id).checks?.[step.id]?.ok;
    if (approved) return `<div class="check ok">${icon('check')}<p><b>Учитель перевірив</b>${name}</p></div>`;
    if (shut()) return `<div class="check">${icon('lock')}<p><b>Учитель не перевірив</b>${name}</p></div>`;
    if (!store.remoteChecks()) {
      return `<label class="ck"><input type="checkbox" id="hand" data-hand${w.hand?.[step.id] ? ' checked' : ''}><span>Учитель: ${name.toLowerCase()}<small>${cloud.me?.class ? 'Немає зв’язку, тому вчитель ставить позначку тут' : 'Цю позначку ставить учитель'}</small></span></label>`;
    }
    if (w.call === step.id) {
      return `<div class="check calling">${icon('hand')}<p><b>${w.callAt ? 'Учитель бачить твій виклик' : 'Надсилаю виклик…'}</b>${name}</p><button type="button" class="alt" data-cancel>Скасувати</button></div>`;
    }
    const note = store.review(item.id).checks?.[step.id]?.note;
    return `<div class="check${state.redo ? ' redo' : ''}">${icon(state.redo ? 'warn' : 'hand')}
      <p><b>${state.redo ? 'Учитель просить виправити' : 'Перевіряє вчитель'}</b>${state.redo && note ? esc(note) : name}</p>
      <button type="button" class="go" data-call>${state.redo ? 'Покликати ще раз' : 'Покликати вчителя'}</button></div>`;
  }

  function stepsTab() {
    if (undecided()) { leaf.innerHTML = `${taskLine()}${designs('Спершу вибери дизайн')}<p>У кожного дизайну свої кроки.</p>`; return; }
    const p = current(), { step, state } = p, w = store.work(item.id), ticks = w.ok[step.id] || [];
    const locked = shut() || (step.teacher?.first && !state.approved);
    const previous = p.steps[p.index - 1], next = p.steps[p.index + 1];
    const checks = step.checks.map((text, i) =>
      `<label class="ck"><input type="checkbox" id="ck${i}" data-ck="${i}"${ticks[i] ? ' checked' : ''}${locked ? ' disabled' : ''}><span>${flow(text)}</span></label>`).join('');

    leaf.innerHTML = `
      ${taskLine()}
      ${stepBar(p)}
      <p class="where">Крок ${p.index + 1} з ${p.total}${step.stage ? `, етап «${esc(step.stage)}»` : ''}</p>
      <h2 id="title" tabindex="-1">${esc(step.title)}</h2>
      ${step.text.map((t) => `<p>${flow(t)}</p>`).join('')}
      ${lessonHint(lessonAt(item, step.id, theory()), item.id)}
      ${step.timer ? '<p><button type="button" class="alt time" data-timer></button></p>' : ''}
      ${step.warn ? `<p class="warn">${icon('warn')}<span>${flow(step.warn)}</span></p>` : ''}
      ${step.rating ? rating(w) : `<div class="checks">
        ${step.teacher?.first ? teacherCheck(step, state) : ''}${checks}${step.teacher && !step.teacher.first ? teacherCheck(step, state) : ''}</div>`}
      ${step.pause ? `<p class="pause"><b>Пауза.</b> ${flow(step.pause)}</p>` : ''}
      ${taskOf(id)?.photos ? '<div id="shots"></div>' : ''}
      <div class="nav">
        ${previous ? `<button type="button" class="alt" data-go="${esc(previous.id)}">Назад</button>` : ''}
        ${next ? `<button type="button" class="go" id="next" data-go="${esc(next.id)}"></button>` : `<a class="go" href="${home}">${toHome}</a>`}
      </div>
      <details${stepsTab.open ? ' open' : ''}><summary>Усі кроки</summary><div class="jump">
        ${p.steps.map((s, i) => `${s.stage && s.stage !== p.steps[i - 1]?.stage ? `<p>${esc(s.stage)}</p>` : ''}<button type="button" class="${p.states[i].ready ? 'done' : ''}" data-go="${esc(s.id)}"${i === p.index ? ' aria-current="step"' : ''}>${esc(s.title)}</button>`).join('')}
        ${store.started(item.id) && !shut() ? '<button type="button" class="wipe" data-wipe>Почати виріб спочатку</button>' : ''}
      </div></details>`;
    $('details', leaf).ontoggle = (e) => { stepsTab.open = e.target.open; };
    if ($('#shots', leaf)) shots.attach($('#shots', leaf));
    gate();
    clock();
  }
  const shots = shotBox(item, { steps: () => current().steps, step: () => current().step.id, shut });

  function rating(w) {
    const r = store.review(item.id);
    return `
      ${r.grade ? `<div class="grade"><b>${r.grade}</b><p>Оцінка вчителя${r.note ? `<br>${esc(r.note)}` : ''}</p></div>` : ''}
      ${item.criteria.map((c, n) => `<fieldset><legend>${esc(c[0])}${r.points?.[n] ? ` <small>учитель поставив ${r.points[n]}</small>` : ''}</legend>${[3, 2, 1].map((b) =>
        `<label class="pick"><input type="radio" name="r${n}" id="r${n}${b}" value="${b}" data-self="${n}"${w.self[n] === b ? ' checked' : ''}${shut() ? ' disabled' : ''}><b>${plural(b, 'бал', 'бали', 'балів')}</b><span>${esc(c[4 - b])}</span></label>`).join('')}</fieldset>`).join('')}
      <p class="sum" id="sum"></p>`;
  }

  /** Кнопка «далі», сума балів і смужка без перемальовування всієї сторінки. */
  function gate() {
    const p = current(), next = $('#next', leaf), sum = $('#sum', leaf);
    if (next) {
      next.disabled = !p.state.ready && !shut();
      next.textContent = shut() ? 'Далі' : p.state.ready ? 'Готово, далі' : p.state.own ? 'Далі після вчителя' : 'Познач перевірку, щоб іти далі';
    }
    if (sum) {
      const self = item.criteria.map((_, i) => store.work(item.id).self[i] || 0);
      sum.textContent = self.every(Boolean) ? `Твоя самооцінка: ${self.reduce((a, b) => a + b)} з 12` : 'Постав бали в усіх рядках';
    }
  }

  function repaint() {
    const focus = document.activeElement?.id;
    stepsTab();
    if (focus && leaf.contains(document.getElementById(focus))) document.getElementById(focus).focus({ preventScroll: true });
  }

  // Таймер кроку: лічить і тоді, коли учень гортає інші кроки
  const alarmKey = () => `${item.id}/${current().step.id}`;
  function clock() {
    const button = $('[data-timer]', leaf);
    if (!button) return;
    const { start, done } = current().step.timer, left = alarm?.key === alarmKey() ? Math.ceil((alarm.end - Date.now()) / 1000) : null;
    button.textContent = left == null ? start : left > 0 ? `Чекай ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : done;
  }

  // ----------------------------------------------------------- для класу ---

  let spare = 1, saving = 0;
  let draft = null;          // розміри з форми, доки в них є помилка
  let shares = null;         // скільки учнів робить кожен дизайн, коли вибирають самі: { дизайн: 5, … }

  /** Хто вже вибрав дизайн, того рахуємо, решту ділимо порівну. */
  async function countDesigns() {
    const c = group(), n = item.designs.length;
    const rows = c?.students ? await cloud.board(c.id, item.id).then((board) => board.rows, () => []) : [];
    const made = item.designs.map((d) => rows.filter((r) => r.state.design === d.id).length);
    const rest = (c?.students || 12) - made.reduce((a, b) => a + b);
    shares = Object.fromEntries(item.designs.map((d, i) => [d.id, made[i] + Math.floor((rest + n - 1 - i) / n)]));
  }

  async function classTab() {
    if (!classes) {
      leaf.innerHTML = '<p class="wait">Завантажую класи…</p>';
      try { classes = (await cloud.classes()).filter((c) => !c.archived); } catch (error) { leaf.innerHTML = `<p class="wait">${esc(explain(error))}</p>`; return; }
      if (!group()) chosenClass = classes[0]?.id || null;
      show({ still: true });
    }
    if (item.designs && !(draft || given()).design && !shares) await countDesigns();
    const s = draft || given(), each = item.designs && !s.design, titles = (ids) => item.designs.filter((d) => ids.includes(d.id)).map((d) => d.title).join(', ');
    const field = (kind, key, title, value, unit = '', hint = '') => `<label for="f-${key}">${title}${hint && `<small>${hint}</small>`}<span><input id="f-${key}" type="number" inputmode="numeric" min="0" data-${kind}="${key}" value="${value}">${unit}</span></label>`;
    const choice = ({ key, title, options }) => `<fieldset><legend>${title}</legend>${options.map(([value, text]) => `<label class="pick"><input type="radio" name="${key}" id="${key}-${value}" value="${value}" data-choice="${key}"${s[key] === value ? ' checked' : ''}><span>${text}</span></label>`).join('')}</fieldset>`;
    leaf.innerHTML = `
      <h2>Для класу</h2>
      ${classes.length ? `<div class="chips">${classes.map((c) => `<button type="button" data-class="${c.id}" aria-pressed="${c.id === chosenClass}">${esc(c.name)}</button>`).join('')}</div>
        <label class="switch"><input type="checkbox" id="does" data-does${opened() ? ' checked' : ''}><span>${esc(group().name)} робить цей виріб<small>Учні бачать лише задані вироби</small></span></label>
        ${opened() ? `<p class="row"><span>${esc(taskNote(opened()))}</span><button type="button" class="alt" data-task>Термін і фото</button></p>` : ''}`
        : '<p>Класів ще немає, тому розміри поки що лише для прикладу. <a href="#/klasy">Створити клас</a></p>'}
      ${item.designs ? choice({ key: 'design', title: 'Дизайн', options: [['', 'Кожен учень вибирає сам'], ...item.designs.map((d) => [d.id, `Усі роблять «${d.title}»`])] }) : ''}
      ${item.sizes.length ? `<h3>Розміри</h3><p>${item.sizesNote} Змініть числа, і в усього класу перерахуються малюнки, креслення й кроки.</p>
        <div class="form">${item.sizes.filter(([, , only]) => !only || each || only.includes(s.design)).map(([key, title, only]) => field('size', key, title, s[key], 'мм', each ? (only ? titles(only) : 'усі дизайни') : '')).join('')}</div>
        <p class="err" id="err" role="alert">${draft ? item.validate(draft) : ''}</p>
        ${item.choices.map(choice).join('')}` : ''}
      ${item.advice ? `<h2>Заготовки на клас</h2><p>${whom(each)}</p>
        <div class="form">${each ? item.designs.map((d) => field('share', d.id, d.title, shares[d.id])).join('') : ''}${field('share', 'spare', each ? 'Запас на кожен' : 'Запасних комплектів', spare)}</div><div id="blanks"></div>` : ''}
      ${group() ? lessonPicker(item, group()) : ''}
      <h3>На папері</h3>
      <div class="row">${each ? item.designs.map((d) => `<button type="button" class="alt" data-print="${d.id}">Картка «${d.title}»</button>`).join('') : '<button type="button" class="alt" data-print>Надрукувати картку</button>'}</div>`;
    blanks();
  }

  /** На скількох учнів рахуємо заготовки. */
  function whom(each) {
    const n = group()?.students, all = n ? `У класі ${esc(group().name)} ${plural(n, 'учень', 'учні', 'учнів')}` : 'Учнів у класі ще немає';
    if (!each) return n ? `${all}, рахую на всіх.` : `${all}, рахую на 12.`;
    return `${all}. ${n ? 'Хто вже вибрав дизайн, тих пораховано, решту поділено порівну.' : 'Для прикладу 12 комплектів поділено порівну.'} Змініть числа, якщо треба інакше.`;
  }

  function blanks() {
    const box = $('#blanks', leaf), s = given(), each = item.designs && !s.design, said = new Set();
    if (!box || (each && !shares)) return;
    const sets = each ? item.designs.map((d) => [{ ...s, design: d.id }, shares[d.id], d.title]).filter(([, n]) => n) : [[s, group()?.students || 12]];
    box.innerHTML = sets.map(([cfg, n, title]) => {
      const tips = item.advice(cfg, n, spare), fresh = tips.prepare.filter((t) => !said.has(t) && said.add(t));       // спільні поради кажемо раз
      return `${title ? `<h3>${title}, ${plural(n + spare, 'комплект', 'комплекти', 'комплектів')}</h3>` : ''}
        ${partsTable(item.parts(cfg), n + spare)}
        <p>${flow(tips.summary)}</p>
        ${title ? '<p><b>Підготуйте до уроку</b></p>' : '<h3>Підготуйте до уроку</h3>'}<ul class="lines">${fresh.map((t) => `<li>${flow(t)}</li>`).join('')}</ul>`;
    }).join('');
  }

  /** Перевірити зміни з форми й записати. Є помилка — показуємо її, а в класу лишається те, що було. */
  function tryOut(next) {
    const problem = item.validate(next);
    draft = problem ? next : null;
    $('#err', leaf).textContent = problem;
    if (!problem) saveSizes(next);
    return problem;
  }

  /** Записати розміри класу. Перший запис одразу відкриває виріб класові. */
  function saveSizes(next) {
    const c = group();
    if (!c) { item.defaults = next; blanks(); show({ still: true }); return; }
    const first = !opened();
    if (first) c.products.push({ id: item.id, params: next }); else opened().params = next;
    $('#does', leaf).checked = true;
    blanks();
    show({ still: true });
    clearTimeout(saving);
    saving = setTimeout(() => busy(null, async () => {
      await cloud.openProduct(c.id, item.id, next);
      toast(first ? `Збережено. ${c.name} тепер робить цей виріб` : `Збережено для ${c.name}`);
    }), 700);
  }

  // --------------------------------------------------------------- події ---

  function open(stepId) {
    if (shut()) viewing = stepId; else store.change(item.id, (w) => { w.at = stepId; });
    stepsTab();
    show();
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('#title', leaf).focus({ preventScroll: true });
  }

  let paper = null;          // розміри картки, яку друкуємо кнопкою
  const print = (design) => {
    paper = dressed(item, given(), design || store.work(item.id).design);
    printCard(item, paper);
  };

  const onClick = async (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.look) {
      look = d.look;
      for (const b of button.parentElement.children) b.setAttribute('aria-pressed', b === button);
      show();
    } else if (d.go) open(d.go);
    else if ('call' in d) { store.callTeacher(item.id, current().step.id); repaint(); watch(); }
    else if ('cancel' in d) { store.cancelCall(item.id); repaint(); }
    else if ('timer' in d) {
      if (alarm?.key === alarmKey() && alarm.end > Date.now()) return;
      alarm = { key: alarmKey(), end: Date.now() + current().step.timer.seconds * 1000, sound: beeper() };
      clock();
    } else if ('task' in d) taskDialog(group(), item, classTab);
    else if ('print' in d) print(d.print);
    else if ('wipe' in d) {
      if (await ask('Почати спочатку?', 'Усі позначки й самооцінка за цей виріб зникнуть.', 'Почати спочатку')) {
        store.restart(item.id);
        open(current().steps[0].id);
      }
    } else if (d.class) { chosenClass = d.class; draft = shares = null; classTab(); show(); }
  };

  /** Позначка на поточному кроці. Запам’ятовуємо й сам крок, щоб після позначки не перескочити на наступний. */
  const mark = (write) => {
    const at = current().step.id;
    store.change(item.id, (w) => { w.at = at; write(w, at); });
  };

  const onChange = (e) => {
    const { dataset: d, checked, value } = e.target;
    if ('ck' in d) {
      mark((w, at) => { (w.ok[at] ??= [])[d.ck] = checked; });
      gate();
    } else if ('hand' in d) {
      mark((w, at) => { w.hand[at] = checked; });
      repaint();
    } else if ('self' in d) {
      mark((w) => { w.self[d.self] = Number(value); });
      gate();
    } else if ('design' in d) {
      store.choose(item.id, value);
      if (tab === 'kroky') stepsTab(); else drawTab();
      show();
      document.getElementById(tab === 'kroky' ? 'title' : e.target.id).focus({ preventScroll: true });
    } else if ('lesson' in d) {
      pickLesson(e.target, item, group());
    } else if ('choice' in d) {
      tryOut({ ...(draft || given()), [d.choice]: value });
      if (d.choice === 'design') classTab().then(() => document.getElementById(e.target.id)?.focus({ preventScroll: true }));
    } else if ('does' in d) {
      const c = group();
      busy(null, async () => {
        if (checked) { await assign(c, item, given()); toast(`${c.name} тепер робить цей виріб`, { label: 'Термін і фото', run: () => taskDialog(c, item, classTab) }); }
        else if (await unassign(c, item)) toast(`${c.name} більше не робить цей виріб`);
      }).finally(classTab);
    }
  };

  const onInput = (e) => {
    const { size, share } = e.target.dataset;
    if (share) {
      const n = Math.min(60, Math.max(0, Math.round(e.target.value) || 0));
      if (share === 'spare') spare = n; else shares[share] = n;
      blanks();
    }
    if (!size) return;
    const next = { ...(draft || given()) }, inputs = leaf.querySelectorAll('[data-size]');
    for (const input of inputs) next[input.dataset.size] = Math.round(Number(input.value));
    if (tryOut(next)) e.target.setAttribute('aria-invalid', true);
    else for (const input of inputs) input.removeAttribute('aria-invalid');
  };

  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('input', onInput);

  // ---------------------------------------------------- зв’язок із учителем ---

  // Поки учень чекає, питаємо базу кожні 4 секунди, інакше раз на пів хвилини
  let poll = 0;
  function watch() {
    clearTimeout(poll);
    if (tab !== 'kroky' || !store.remoteChecks()) return;
    poll = setTimeout(async () => {
      if (!document.hidden) await store.pullReviews().catch(() => {});
      watch();
    }, store.work(item.id).call ? 4000 : 30000);
  }
  const offSync = store.onSync(() => {
    if (tab === 'kroky') repaint(); else if (!tab && item.designs) drawTab(); else return;
    show();
  });
  const onNetwork = () => { if (tab === 'kroky') { repaint(); watch(); } };
  window.addEventListener('online', onNetwork);
  window.addEventListener('offline', onNetwork);

  const ticking = setInterval(() => {
    clock();
    if (alarm?.sound && Date.now() >= alarm.end) { alarm.sound(); alarm.sound = null; }
    // «Надсилаю виклик…» змінюється, щойно база його прийняла
    const waiting = $('.calling b', leaf);
    if (waiting && store.work(item.id).callAt && waiting.textContent.startsWith('Надсилаю')) repaint();
  }, 250);

  const onPrint = () => fillSheet(item, paper || sizes());
  const afterPrint = () => { paper = null; };
  window.addEventListener('beforeprint', onPrint);
  window.addEventListener('afterprint', afterPrint);
  const drawingSize = new ResizeObserver(fitDrawing);
  drawingSize.observe(leaf);

  if (tab === 'kroky') stepsTab(); else if (tab === 'klas') classTab(); else drawTab();
  show({ still: true });
  watch();

  // Учитель відкрив картку певного класу: підтягуємо його розміри
  if (cloud.teacher && chosenClass && tab !== 'klas') {
    cloud.classes().then((list) => { classes = list; if (leaf.isConnected) { tab === 'kroky' ? repaint() : drawTab(); show({ still: true }); } }).catch(() => {});
  }

  return () => {
    clearTimeout(poll);
    clearInterval(ticking);
    offSync();
    root.removeEventListener('click', onClick);
    root.removeEventListener('change', onChange);
    root.removeEventListener('input', onInput);
    window.removeEventListener('online', onNetwork);
    window.removeEventListener('offline', onNetwork);
    window.removeEventListener('beforeprint', onPrint);
    window.removeEventListener('afterprint', afterPrint);
    drawingSize.disconnect();
    stage.destroy();
  };
}

/** Три сигнали, коли час вийшов. Звук треба «розбудити» натиском, тому готуємо заздалегідь. */
function beeper() {
  let audio;
  try { audio = new AudioContext(); } catch { /* без звуку */ }
  return () => {
    try { navigator.vibrate?.([250, 120, 250]); } catch { /* без вібрації */ }
    if (!audio) return;
    for (const delay of [0, .3, .6]) {
      const tone = audio.createOscillator(), volume = audio.createGain(), at = audio.currentTime + delay;
      tone.frequency.value = 880;
      volume.gain.setValueAtTime(.25, at);
      volume.gain.exponentialRampToValueAtTime(.001, at + .25);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + .26);
    }
  };
}
