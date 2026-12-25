// Сторінка виробу: ліворуч малюнок, праворуч креслення, кроки або (для вчителя) розміри для класу.

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { product } from '../products/index.js';
import { Stage } from '../stage.js';
import { $, esc, flow, icon, toast, ask, busy, explain, plural } from '../ui.js';
import { stepBar } from './cards.js';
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
  bar({ back: { href: home, title: item.title } });

  let classes = null;        // класи вчителя
  const group = () => classes?.find((c) => c.id === chosenClass);
  const opened = () => group()?.products.find((p) => p.id === item.id);
  const sizes = () => {
    if (!cloud.teacher) return store.sizesFor(item);
    const s = { ...item.defaults, ...opened()?.params };
    return item.validate?.(s) ? { ...item.defaults } : s;
  };
  if (classId) chosenClass = classId;
  if (!item.looks?.some(([name]) => name === look)) look = item.looks?.[0][0] || '';

  const tabs = [['', 'Креслення'], ['kroky', 'Кроки'], ...(cloud.teacher ? [['klas', 'Для класу']] : [])];
  root.className = 'work';
  root.dataset.tab = tab || 'draw';
  root.innerHTML = `
    <section class="stage">
      <header><h1>${esc(item.title)}</h1><p>${esc([item.grade, item.material].filter(Boolean).join(', '))}</p></header>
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
    const p = current();
    if (item.scene) stage.scene(item.scene(tab === 'kroky' ? p.step.id : tab === 'klas' ? 'parts' : look, sizes()), options);
    else {
      const url = tab === 'kroky' ? p.step.photo : item.photo;
      if (url) stage.photo(url, tab === 'kroky' ? p.step.title : item.title);
      else stage.sign(tab === 'kroky' && !p.step.rating ? p.index + 1 : item.title.trim()[0].toUpperCase());
    }
  }

  function current() {
    const p = store.progress(item, sizes(), store.work(item.id), store.review(item.id));
    return { ...p, step: p.steps[p.index], state: p.states[p.index] };
  }

  // ----------------------------------------------------------- креслення ---

  function drawTab() {
    const p = current(), fresh = !p.done, parts = item.parts(sizes());
    leaf.innerHTML = `
      ${group() ? `<p class="mute">Так бачить картку клас ${esc(group().name)}</p>` : ''}
      <h2>${esc(item.lead)}</h2>
      ${item.about ? `<p>${esc(item.about)}</p>` : ''}
      <div class="row"><a class="go" href="#/vyrib/${esc(item.id)}/kroky">${fresh ? 'Почати роботу' : p.done === p.total ? 'Переглянути кроки' : `Продовжити: ${esc(p.step.title.toLowerCase())}`}</a>
        ${cloud.teacher && item.mine ? `<a class="alt" href="#/redaktor/${esc(item.id)}">Редагувати</a>` : ''}</div>
      ${parts.length || item.drawing || item.drawingPhoto ? '<h3>Розміри</h3>' : ''}
      ${item.drawing ? '<div id="drawing"></div>' : item.drawingPhoto ? `<img class="photo" src="${esc(item.drawingPhoto)}" alt="Креслення">` : ''}
      ${parts.length ? partsTable(parts) : ''}
      <div class="cols">${item.kit(sizes()).map(([name, list]) => `<div><h3>${name}</h3><ul class="lines">${list.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>
      <h3>За що даємо бали</h3>
      <table><tbody>${item.criteria.map((c) => `<tr><td><b>${esc(c[0])}</b><br>${esc(c[1])}</td><td class="num">до 3 балів</td></tr>`).join('')}</tbody></table>
      <p><button type="button" class="alt" data-print>Надрукувати картку</button></p>`;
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
    const p = current(), { step, state } = p, w = store.work(item.id), ticks = w.ok[step.id] || [];
    const locked = step.teacher?.first && !state.approved;
    const previous = p.steps[p.index - 1], next = p.steps[p.index + 1];
    const checks = step.checks.map((text, i) =>
      `<label class="ck"><input type="checkbox" id="ck${i}" data-ck="${i}"${ticks[i] ? ' checked' : ''}${locked ? ' disabled' : ''}><span>${flow(text)}</span></label>`).join('');

    leaf.innerHTML = `
      ${stepBar(p)}
      <p class="where">Крок ${p.index + 1} з ${p.total}${step.stage ? `, етап «${esc(step.stage)}»` : ''}</p>
      <h2 id="title" tabindex="-1">${esc(step.title)}</h2>
      ${step.text.map((t) => `<p>${flow(t)}</p>`).join('')}
      ${step.timer ? '<p><button type="button" class="alt time" data-timer></button></p>' : ''}
      ${step.warn ? `<p class="warn">${icon('warn')}<span>${flow(step.warn)}</span></p>` : ''}
      ${step.rating ? rating(w) : `<div class="checks">
        ${step.teacher?.first ? teacherCheck(step, state) : ''}${checks}${step.teacher && !step.teacher.first ? teacherCheck(step, state) : ''}</div>`}
      ${step.pause ? `<p class="pause"><b>Пауза.</b> ${flow(step.pause)}</p>` : ''}
      <div class="nav">
        ${previous ? `<button type="button" class="alt" data-go="${esc(previous.id)}">Назад</button>` : ''}
        ${next ? `<button type="button" class="go" id="next" data-go="${esc(next.id)}"></button>` : `<a class="go" href="${home}">До виробів</a>`}
      </div>
      <details${stepsTab.open ? ' open' : ''}><summary>Усі кроки</summary><div class="jump">
        ${p.steps.map((s, i) => `${s.stage && s.stage !== p.steps[i - 1]?.stage ? `<p>${esc(s.stage)}</p>` : ''}<button type="button" class="${p.states[i].ready ? 'done' : ''}" data-go="${esc(s.id)}"${i === p.index ? ' aria-current="step"' : ''}>${esc(s.title)}</button>`).join('')}
        ${store.started(item.id) ? '<button type="button" class="wipe" data-wipe>Почати виріб спочатку</button>' : ''}
      </div></details>`;
    $('details', leaf).ontoggle = (e) => { stepsTab.open = e.target.open; };
    gate();
    clock();
  }

  function rating(w) {
    const r = store.review(item.id);
    return `
      ${r.grade ? `<div class="grade"><b>${r.grade}</b><p>Оцінка вчителя${r.note ? `<br>${esc(r.note)}` : ''}</p></div>` : ''}
      ${item.criteria.map((c, n) => `<fieldset><legend>${esc(c[0])}${r.points?.[n] ? ` <small>учитель поставив ${r.points[n]}</small>` : ''}</legend>${[3, 2, 1].map((b) =>
        `<label class="pick"><input type="radio" name="r${n}" id="r${n}${b}" value="${b}" data-self="${n}"${w.self[n] === b ? ' checked' : ''}><b>${plural(b, 'бал', 'бали', 'балів')}</b><span>${esc(c[4 - b])}</span></label>`).join('')}</fieldset>`).join('')}
      <p class="sum" id="sum"></p>`;
  }

  /** Кнопка «далі», сума балів і смужка без перемальовування всієї сторінки. */
  function gate() {
    const p = current(), next = $('#next', leaf), sum = $('#sum', leaf);
    if (next) {
      next.disabled = !p.state.ready;
      next.textContent = p.state.ready ? 'Готово, далі' : p.state.own ? 'Далі після вчителя' : 'Познач перевірку, щоб іти далі';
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

  async function classTab() {
    if (!classes) {
      leaf.innerHTML = '<p class="wait">Завантажую класи…</p>';
      try { classes = (await cloud.classes()).filter((c) => !c.archived); } catch (error) { leaf.innerHTML = `<p class="wait">${esc(explain(error))}</p>`; return; }
      if (!group()) chosenClass = classes[0]?.id || null;
      show();
    }
    const s = sizes(), field = (key, title, unit) => `<label for="f-${key}">${title}<span><input id="f-${key}" type="number" inputmode="numeric" min="0" data-size="${key}" value="${key === 'spare' ? spare : s[key]}">${unit}</span></label>`;
    leaf.innerHTML = `
      <h2>Для класу</h2>
      ${classes.length ? `<div class="chips">${classes.map((c) => `<button type="button" data-class="${c.id}" aria-pressed="${c.id === chosenClass}">${esc(c.name)}</button>`).join('')}</div>
        <label class="switch"><input type="checkbox" id="does" data-does${opened() ? ' checked' : ''}><span>${esc(group().name)} робить цей виріб<small>Учні побачать його першим на головній</small></span></label>`
        : '<p>Класів ще немає, тому розміри поки що лише для прикладу. <a href="#/klasy">Створити клас</a></p>'}
      ${item.sizes.length ? `<h3>Розміри</h3><p>${item.sizesNote} Змініть числа, і в усього класу перерахуються малюнки, креслення й кроки.</p>
        <div class="form">${item.sizes.map(([key, title]) => field(key, title, 'мм')).join('')}</div><p class="err" id="err" role="alert"></p>
        ${item.choices.map((c) => `<fieldset><legend>${c.title}</legend>${c.options.map(([value, title]) => `<label class="pick"><input type="radio" name="${c.key}" id="${c.key}-${value}" value="${value}" data-choice="${c.key}"${s[c.key] === value ? ' checked' : ''}><span>${title}</span></label>`).join('')}</fieldset>`).join('')}` : ''}
      ${item.advice ? `<h2>Заготовки на клас</h2><div class="form">${field('spare', 'Запасних комплектів', '')}</div><div id="blanks"></div>` : ''}
      <p><button type="button" class="alt" data-print>Надрукувати картку</button></p>`;
    blanks();
  }

  function blanks() {
    const box = $('#blanks', leaf);
    if (!box) return;
    const students = group()?.students || 12, tips = item.advice(sizes(), students, spare);
    box.innerHTML = `<p>${group()?.students ? `У класі ${esc(group().name)} ${plural(students, 'учень', 'учні', 'учнів')}, рахую на всіх.` : 'Учнів у класі ще немає, рахую на 12.'}</p>
      ${partsTable(item.parts(sizes()), students + spare)}
      <p>${flow(tips.summary)}</p>
      <h3>Підготуйте до уроку</h3><ul class="lines">${tips.prepare.map((t) => `<li>${flow(t)}</li>`).join('')}</ul>`;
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
    store.change(item.id, (w) => { w.at = stepId; });
    stepsTab();
    show();
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('#title', leaf).focus({ preventScroll: true });
  }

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
    } else if ('print' in d) printCard(item, sizes());
    else if ('wipe' in d) {
      if (await ask('Почати спочатку?', 'Усі позначки й самооцінка за цей виріб зникнуть.', 'Почати спочатку')) {
        store.restart(item.id);
        open(current().steps[0].id);
      }
    } else if (d.class) { chosenClass = d.class; classTab(); show(); }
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
    } else if ('choice' in d) saveSizes({ ...sizes(), [d.choice]: value });
    else if ('does' in d) {
      const c = group();
      busy(null, async () => {
        if (checked) { await cloud.openProduct(c.id, item.id, sizes()); c.products.push({ id: item.id, params: sizes() }); toast(`${c.name} тепер робить цей виріб`); }
        else { await cloud.closeProduct(c.id, item.id); c.products = c.products.filter((p) => p.id !== item.id); toast(`${c.name} більше не робить цей виріб`); }
      });
    }
  };

  const onInput = (e) => {
    const key = e.target.dataset.size;
    if (!key) return;
    if (key === 'spare') { spare = Math.min(50, Math.max(0, Math.round(e.target.value) || 0)); blanks(); return; }
    const next = { ...sizes() };
    for (const input of leaf.querySelectorAll('[data-size]')) if (input.dataset.size !== 'spare') next[input.dataset.size] = Math.round(Number(input.value));
    const problem = item.validate(next);
    $('#err', leaf).textContent = problem;
    e.target.setAttribute('aria-invalid', Boolean(problem));
    if (problem) return;
    for (const input of leaf.querySelectorAll('[data-size]')) input.removeAttribute('aria-invalid');
    saveSizes(next);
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
  const offSync = store.onSync(() => { if (tab === 'kroky') { repaint(); show(); } });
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

  const onPrint = () => fillSheet(item, sizes());
  window.addEventListener('beforeprint', onPrint);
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
