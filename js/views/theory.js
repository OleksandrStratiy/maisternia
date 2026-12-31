// Теорія: усі уроки (#/teoriia) і один урок (#/teoriia/pyliannia). Урок відкривають і з виробу: #/teoriia/pyliannia/z/shkatulka

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { picture } from '../iso.js';
import { product, products } from '../products/index.js';
import { lessons, lesson, coverScene, frameScene, advised, alone, choose, chosen, passed, pass } from '../theory/index.js';
import { taskOf } from '../tasks.js';
import { runTask } from '../theory/task.js';
import { Stage } from '../stage.js';
import { $, $$, esc, flow, icon, busy, explain, toast } from '../ui.js';

export const lessonCover = (l, w = 480, h = 340) => picture(coverScene(l), w, h, { notes: 0, alt: '' });

/** Плитка уроку. from — виріб, з якого відкрили: туди урок поверне. */
export const lessonTile = (l, from = '') => `<li class="tile lesson"><a href="#/teoriia/${l.id}${from && `/z/${esc(from)}`}">
  <div class="tile-pic">${lessonCover(l)}</div><div><h3>${esc(l.title)}</h3><p>${esc(l.hook)}</p>${passed(l.id) ? `<p class="passed">${icon('check')}Завдання виконано</p>` : ''}</div></a></li>`;

export function theoryPage(root, tools, id, from) {
  const one = lesson(id);
  return one ? lessonPage(root, tools, one, product(from)) : shelf(root, tools);
}

// ---------------------------------------------------------------- усі уроки ---

function shelf(root, { render }) {
  const given = cloud.teacher ? [] : alone(cloud.me?.products), rest = lessons.filter((l) => !given.includes(l));
  const wooden = (l) => l.tech?.some((id) => ['stolyarna', 'lobzyk', 'vypaliuvannia'].includes(id));
  const group = (title, list) => (list.length ? `<section class="craft"><h2>${title}</h2><ul class="tiles small">${list.map((l) => lessonTile(l)).join('')}</ul></section>` : '');
  root.innerHTML = `
    <section class="hero slim"><div class="hero-text"><h1>Теорія</h1>
      <p>Одне запитання, три малюнки й завдання. Урок займає кілька хвилин.</p></div></section>
    <section class="band">
      ${given.length ? `${group('Для твого класу', given)}` : ''}
      ${group('Деревина й фанера', rest.filter(wooden))}
      ${group('Папір, тканина, дріт, електрика', rest.filter((l) => !wooden(l)))}
    </section>`;
  return store.onSync(render);
}

// ---------------------------------------------------------------- один урок ---

function lessonPage(root, { bar }, l, item) {
  const back = item ? { href: `#/vyrib/${item.id}${item.id === lessonPage.steps ? '/kroky' : ''}`, title: item.title } : { href: '#/teoriia', title: 'Теорія' };
  const count = l.frames.length, needed = products().filter((p) => (cloud.pupil ? taskOf(p.id) : !p.own || p.published) && advised(p).includes(l));
  let at = 0, on = false, stage = null;
  bar({ back });
  root.className = 'work theory';
  root.innerHTML = `
    <section class="stage">
      <header><h1>${esc(l.title)}</h1></header>
      <div class="pic"></div>
      <div class="seg swap" hidden></div>
    </section>
    <section class="desk">
      <nav class="frames" aria-label="Частини уроку">${l.frames.map((f, i) => `<button type="button" data-at="${i}" aria-label="${esc(f.title)}">${i + 1}</button>`).join('')}<button type="button" data-at="${count}">Спробуй</button></nav>
      <div class="leaf"></div>
      <div class="nav"><button type="button" class="alt" data-step="-1">Назад</button><button type="button" class="go" data-step="1">Далі</button></div>
      <div class="lesson-more">
        <h3>Пам’ятка</h3><ul class="lines rules">${l.rules.map((r) => `<li>${flow(r)}</li>`).join('')}</ul>
        <div class="row"><button type="button" class="alt" data-poster>Надрукувати плакат</button>${root.requestFullscreen ? '<button type="button" class="alt" data-board>На весь екран</button>' : ''}</div>
        ${cloud.teacher ? '<div id="for-class"></div>' : ''}
        ${needed.length ? `<h3>Де це потрібно</h3><p class="techs">${needed.map((p) => `<a href="#/vyrib/${esc(p.id)}">${esc(p.title)}</a>`).join('')}</p>` : ''}
      </div>
    </section>`;
  const pic = $('.pic', root), leaf = $('.leaf', root), swap = $('.swap', root);

  function draw() {
    const frame = l.frames[at];
    swap.hidden = !frame?.swap;
    if (frame?.swap) swap.innerHTML = frame.swap.map((title, i) => `<button type="button" data-swap="${i}" aria-pressed="${Boolean(i) === on}">${esc(title)}</button>`).join('');
    if (!frame) return;
    if (!stage) { pic.innerHTML = ''; stage = new Stage(pic); }
    stage.scene(frameScene(frame, on));
  }

  function open(n, { focus = true } = {}) {
    at = n; on = false;
    const frame = l.frames[at];
    for (const b of $$('.frames button', root)) b.toggleAttribute('aria-current', Number(b.dataset.at) === at);
    $('[data-step="-1"]', root).hidden = !at;
    $('[data-step="1"]', root).hidden = !frame;
    $('[data-step="1"]', root).textContent = at === count - 1 ? 'Спробувати' : 'Далі';
    leaf.oninput = leaf.onclick = null;
    leaf.innerHTML = frame
      ? `${at ? '' : `<p class="hook">${esc(l.hook)}</p>`}<h2 id="title" tabindex="-1">${esc(frame.title)}</h2>${frame.text.map((t) => `<p>${flow(t)}</p>`).join('')}`
      : `<h2 id="title" tabindex="-1">Спробуй</h2><div class="task"></div><p class="passed"${passed(l.id) ? '' : ' hidden'}>${icon('check')}Завдання виконано</p>${item ? `<p><a class="go" href="${back.href}">Назад до виробу</a></p>` : ''}`;
    if (!frame) {
      stage?.destroy();
      stage = null;
      runTask(l.task, pic, $('.task', leaf), () => { pass(l.id); $('.passed', leaf).hidden = false; });
    }
    draw();
    if (focus) {
      scrollTo({ top: 0 });
      $('#title', leaf).focus({ preventScroll: true });
    }
  }

  // Учитель: чи дати цей урок класові окремо від виробів
  async function classes() {
    const box = $('#for-class', root);
    if (!box) return;
    let groups;
    try { groups = (await cloud.classes()).filter((c) => !c.archived); } catch (error) { box.innerHTML = `<h3>Дати класу</h3><p>${esc(explain(error))}</p>`; return; }
    if (!groups.length) return;
    box.innerHTML = `<h3>Дати класу</h3><p class="mute">Учні побачать урок на головній. До виробів уроки додають на сторінці виробу, вкладка «Для класу».</p>
      ${groups.map((c, i) => `<label class="switch"><input type="checkbox" data-group="${i}"${alone(c.products).includes(l) ? ' checked' : ''}><span>${esc(c.name)}</span></label>`).join('')}`;
    box.onchange = (e) => giveAlone(e.target, groups[e.target.dataset.group], l);
  }

  const onClick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.at) open(Number(d.at));
    else if (d.step) open(at + Number(d.step));
    else if (d.swap) { on = d.swap === '1'; for (const b of swap.children) b.setAttribute('aria-pressed', b === button); stage.scene(frameScene(l.frames[at], on)); }
    else if ('poster' in d) window.print();
    else if ('board' in d) { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(() => {}); }
  };
  // На дошці гортають стрілками або пультом для слайдів, пробіл перемикає малюнок
  const onKey = (e) => {
    if (e.target.closest('input, textarea, dialog') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(ArrowRight|PageDown)$/.test(e.key) && at < count) { e.preventDefault(); open(at + 1); }
    if (/^(ArrowLeft|PageUp)$/.test(e.key) && at) { e.preventDefault(); open(at - 1); }
    if (e.key === ' ' && !e.target.closest('button, a') && l.frames[at]?.swap) { e.preventDefault(); on = !on; draw(); }
  };
  const onFull = () => { const b = $('[data-board]', root); if (b) b.textContent = document.fullscreenElement ? 'Вийти з повного екрана' : 'На весь екран'; };
  const onPrint = () => poster(l);
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', onFull);
  window.addEventListener('beforeprint', onPrint);
  open(0, { focus: false });
  classes();
  return () => {
    stage?.destroy();
    root.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('fullscreenchange', onFull);
    window.removeEventListener('beforeprint', onPrint);
    if (document.fullscreenElement) document.exitFullscreen();
  };
}
/** Сторінка виробу каже, куди вертатися: на кроки чи на креслення. */
export const comeBackToSteps = (id) => { lessonPage.steps = id; };

/** Увімкнути або вимкнути урок для класу окремо від виробів. */
export function giveAlone(input, group, l) {
  return busy(input, async () => {
    const add = input.checked;
    try { await choose(group, (t) => { t.alone = t.alone.filter((id) => id !== l.id).concat(add ? l.id : []); }); } catch (error) { input.checked = !add; throw error; }
    toast(add ? `${group.name} отримав урок «${l.title}»` : `Урок «${l.title}» прибрано`);
  });
}

/** Плакат на стіну майстерні: одна сторінка A4. */
function poster(l) {
  const shot = (frame, on, caption) => `<figure>${picture(frameScene(frame, on), 250, 176, { size: 11, print: true })}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
  $('#paper').innerHTML = `<div class="wall"><h1>${esc(l.title)}</h1><p class="hook">${esc(l.hook)}</p>
    ${l.frames.map((f) => `<section><h2>${esc(f.title)}</h2><div class="shots">${f.swap ? shot(f, false, f.swap[0]) + shot(f, true, f.swap[1]) : shot(f, true, '')}</div><p>${flow(f.text.join(' '))}</p></section>`).join('')}
    <h2>Пам’ятка</h2><ul>${l.rules.map((r) => `<li>${flow(r)}</li>`).join('')}</ul></div>`;
}

// ------------------------------------------------- шматочки для інших сторінок ---

/** Уроки до виробу на вкладці «Креслення». */
export const lessonsBlock = (list, from) => (list.length ? `<h3>Що треба знати</h3><ul class="know">${list.map((l) => `<li><a href="#/teoriia/${l.id}/z/${esc(from)}">${lessonCover(l, 200, 140)}<b>${esc(l.title)}</b>${passed(l.id) ? icon('check') : ''}</a></li>`).join('')}</ul>` : '');

/** Підказка на кроці. */
export const lessonHint = (l, from) => (l ? `<p class="hint"><a href="#/teoriia/${l.id}/z/${esc(from)}">Теорія: ${esc(l.title.toLowerCase())}</a></p>` : '');

/** Учитель вибирає уроки до виробу. */
export function lessonPicker(item, group) {
  const own = chosen(group.products).products[item.id], advice = advised(item), ids = own || advice.map((l) => l.id);
  const row = (l) => `<label class="switch"><input type="checkbox" data-lesson="${l.id}"${ids.includes(l.id) ? ' checked' : ''}><span>${esc(l.title)}<small>${esc(l.hook)}</small></span></label>`;
  const others = lessons.filter((l) => !advice.includes(l));
  return `<h2>Теорія до виробу</h2><p>Увімкнені уроки учні бачать у виробі й на потрібних кроках. Урок можна дати й окремо від виробу: <a href="#/klas/${group.id}/teoriia">теорія класу</a>.</p>
    ${advice.map(row).join('') || '<p class="mute">До цього виробу сайт нічого не радить. Виберіть самі.</p>'}
    ${others.length ? `<details${others.some((l) => ids.includes(l.id)) ? ' open' : ''}><summary>Інші уроки</summary>${others.map(row).join('')}</details>` : ''}`;
}
export function pickLesson(input, item, group) {
  return busy(input, async () => {
    const id = input.dataset.lesson, add = input.checked;
    try {
      await choose(group, (t) => { t.products = { ...t.products, [item.id]: (t.products[item.id] || advised(item).map((l) => l.id)).filter((x) => x !== id).concat(add ? id : []) }; });
    } catch (error) { input.checked = !add; throw error; }
    toast(add ? 'Урок додано до виробу' : 'Урок прибрано з виробу');
  });
}
