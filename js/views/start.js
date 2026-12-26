// Початкова сторінка для тих, хто ще не ввійшов: що це за сайт і з чого почати.

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { products, product } from '../products/index.js';
import { picture } from '../iso.js';
import { Stage } from '../stage.js';
import { $, esc, flow, icon, codeOf, plural } from '../ui.js';
import { technologies, madeWith } from '../products/technologies.js';
import { lessons } from '../theory/index.js';
import { lessonTile } from './theory.js';
import { cover, state, stepBar, playIntro } from './cards.js';
import { callCard, pupilRow } from './klas.js';

/** Приклад уроку: справжні елементи сайту з вигаданими учнями. Усі роблять робота, Софія кличе вчителя. */
function lesson(item) {
  const steps = item.steps(item.defaults), at = 2, step = steps[at];
  const pupil = (name, done, seen, extra) => {
    const ready = steps.slice(0, done), all = (s) => s.checks.map(() => true);
    return {
      user_id: name, name, step: steps[Math.min(done, steps.length - 1)].id, done, total: steps.length, seen_ago: seen, call_step: null, grade: null, finished: false,
      state: { ok: Object.fromEntries(ready.map((s) => [s.id, all(s)])), hand: {}, self: [] },
      checks: Object.fromEntries(ready.filter((s) => s.teacher).map((s) => [s.id, { ok: true }])), ...extra,
    };
  };
  const rows = [
    pupil('Анна', 6, 40), pupil('Дмитро', 4, 130), pupil('Злата', 8, 15), pupil('Максим', 3, 70),
    pupil('Софія', at, 20, { call_step: step.id }),
  ];
  return `
    <div class="demo" inert aria-hidden="true">
      <div class="phone">
        <div class="phone-pic">${picture(item.scene(step.id, item.defaults), 340, 236, { size: 13, alt: '' })}</div>
        <div class="phone-text">
          ${stepBar({ steps, states: steps.map((_, i) => ({ ready: i < at })), index: at })}
          <p class="where">Крок ${at + 1} з ${steps.length}, етап «${esc(step.stage)}»</p>
          <h3>${esc(step.title)}</h3>
          <p>${flow(step.text[1])}</p>
          ${step.checks.map((text) => `<p class="ck"><input type="checkbox" checked tabindex="-1"><span>${esc(text)}</span></p>`).join('')}
          <div class="check calling">${icon('hand')}<p><b>Учитель бачить твій виклик</b>${esc(step.teacher.text)}</p></div>
        </div>
      </div>
      <div class="screen">
        <h3>1 учень чекає на вас</h3>
        <ul class="calls">${callCard(rows[4], `${at + 1}. ${step.title}`, step)}</ul>
        <h3>5 учнів</h3>
        <div class="grid">${rows.map((r, n) => pupilRow(r, n, item, steps)).join('')}</div>
      </div>
    </div>`;
}

export function start(root, { go, render }) {
  const list = products().filter((p) => !p.own || p.published), robot = product('robot');
  const current = list.find((i) => store.started(i.id) && state(i).done), p = current && state(current);

  root.innerHTML = `
    <section class="hero front"><div class="hero-text">
        <h1>Виріб крок за кроком</h1>
        <p>Картки для уроків технологій. До кожного кроку є малюнок, перевірка й застереження, а вчитель бачить увесь клас на одному екрані.</p>
        <div class="row">${current
          ? `<a class="go light" href="#/vyrib/${esc(current.id)}/kroky">${p.done === p.total ? 'Переглянути' : 'Продовжити'}: ${esc(current.title.toLowerCase())}</a><a class="alt" href="#/vhid">Увійти</a>`
          : '<a class="go light" href="#/vyroby">Переглянути вироби</a><a class="alt" href="#/vhid">Увійти</a>'}</div>
        ${cloud.connected ? `<form class="code" id="code"><label for="class-code">Маєш код класу?</label>
          <span><input id="class-code" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" required><button class="alt">До класу</button></span><p class="err" role="alert"></p></form>` : ''}
      </div><div class="hero-pic"></div></section>

    <section class="band"><header class="head"><h2>Що можна зробити</h2><a href="#/vyroby">Усі вироби, ${list.length}</a></header>
      <ul class="tiles rows">${technologies.map((t) => [t, madeWith(list, t.id)]).filter(([, items]) => items.length).map(([t, items]) => `<li class="tile"><a href="#/vyroby/${t.id}">
        <div class="tile-pic">${cover(items.find((i) => i.id === t.cover) || items[0])}</div><div><h3>${t.title}</h3><p class="mute">${plural(items.length, 'виріб', 'вироби', 'виробів')}</p></div></a></li>`).join('')}</ul></section>

    <section class="band"><header class="head"><h2>Теорія, яку можна помацати</h2><a href="#/teoriia">Уся теорія, ${lessons.length}</a></header>
      <p>Чому деталь вийшла коротша? Чому дошка тріснула? Кожен урок відповідає на одне запитання малюнками, а наприкінці ти пробуєш сам.</p>
      <ul class="tiles rows">${['pyliannia', 'derevyna', 'sverdlinnia'].map((id) => lessonTile(lessons.find((l) => l.id === id))).join('')}</ul></section>

    <section class="wood"><div class="band">
      <h2>Учитель бачить, де потрібна допомога</h2>
      <p>Учень ставить позначки на телефоні. На важливому кроці він кличе вчителя, і картка не пускає далі, доки роботу не перевірено. На екрані вчителя видно весь клас: хто де працює і хто чекає.</p>
      ${lesson(robot)}
      <p class="small">Це приклад, імена вигадані.</p>
    </div></section>

    <section class="band">
      <h2>Як почати</h2>
      <div class="begin">
        <div><h3>Учителю</h3><ol>
          <li>Увійдіть через Google і виберіть «Я вчитель».</li>
          <li>Створіть клас і покажіть учням його QR-код.</li>
          <li>Виберіть виріб і впишіть свої розміри. Сайт сам перерахує малюнки, креслення й заготовки на весь клас.</li></ol>
          <p class="mute">Ваші класи й оцінки бачите лише ви.</p></div>
        <div><h3>Учневі</h3><ol>
          <li>Наведи камеру на QR-код або введи код класу.</li>
          <li>Увійди через Google. Паролів придумувати не треба.</li>
          <li>Роби виріб і став позначки. Потрібна допомога? Поклич учителя кнопкою.</li></ol>
          <p class="mute">Інші учні не бачать твоїх позначок і оцінок.</p></div>
      </div>
      <div class="row"><a class="go" href="#/vhid">Увійти</a><a class="alt" href="#/vyroby">Спробувати без акаунта</a></div>
    </section>`;

  $('#code', root)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = codeOf($('#class-code', root).value);
    if (code.length === 6) go(`#/k/${code}`); else $('#code .err', root).textContent = 'У коді шість цифр. Він на дошці або у вчителя.';
  });

  const stage = new Stage($('.hero-pic', root)), stop = playIntro(stage, robot), offSync = store.onSync(render);
  return () => { offSync(); stop(); stage.destroy(); };
}
