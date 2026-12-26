// Вироби: з чого почати або продовжити, і весь каталог. Для учня це головна сторінка.

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { designOf } from '../products/designs.js';
import { products } from '../products/index.js';
import { technologies, technology, madeWith, sections, suits, techIcon } from '../products/technologies.js';
import { Stage } from '../stage.js';
import { $, esc, icon, plural } from '../ui.js';
import { alone, lessons } from '../theory/index.js';
import { lessonTile } from './theory.js';
import { joinForm, bindJoin } from './join.js';
import { state, stepBar, tile, playIntro } from './cards.js';

const picBox = '<div class="hero-pic"></div>';
let year = 0;                // для якого класу показуємо вироби, 0 — для всіх

/** Каталог: перемикачі, а під ними розділи за технологіями або одна вибрана. */
function catalogue(list, tech) {
  const fits = list.filter((item) => suits(item, year)), years = [5, 6, 7, 8, 9];
  const add = cloud.teacher ? `<ul class="tiles"><li class="tile add"><a href="#/redaktor">${icon('plus')}<span>Додати свій виріб: фото кроків, перевірки, критерії</span></a></li></ul>` : '';
  const none = `<p class="wait">Для ${year} класу тут виробів немає. <button type="button" class="text" data-year="0">Показати для всіх класів</button></p>`;
  const group = ([t, items]) => `<section class="craft"><header><h2>${techIcon(t)}${t.id ? `<a href="#/vyroby/${t.id}">${t.title}</a>` : t.title}</h2><p class="mute">${t.about}</p></header>
      <ul class="tiles small">${items.map(tile).join('')}</ul></section>`;
  const found = tech && madeWith(fits, tech.id), counted = technologies.filter((t) => madeWith(list, t.id).length);
  return `<nav class="crafts-nav" aria-label="Технології">
        <a href="#/vyroby"${tech ? '' : ' aria-current="page"'}>Усі</a>
        ${counted.map((t) => `<a href="#/vyroby/${t.id}"${t === tech ? ' aria-current="page"' : ''}>${techIcon(t)}${t.title}</a>`).join('')}
      </nav>
      <div class="chips years" role="group" aria-label="Клас"><span>Клас</span>${[0, ...years].map((y) => `<button type="button" data-year="${y}" aria-pressed="${y === year}">${y || 'усі'}</button>`).join('')}</div>
      ${tech ? (found.length ? `<ul class="tiles small">${found.map(tile).join('')}</ul>` : none) : fits.length ? sections(fits).map(group).join('') : none}
      ${add}`;
}

export function home(root, { go, render }, techId) {
  const tech = technology(techId);
  const assigned = (cloud.me?.products || []).map((p) => p.id);
  const rank = (item) => (assigned.includes(item.id) ? assigned.indexOf(item.id) : 99);
  const list = products().filter((p) => !p.own || p.published || p.mine).sort((a, b) => rank(a) - rank(b));
  const guest = !cloud.user, needClass = cloud.me?.role === 'student' && !cloud.me.class;

  // Що показати великим: виріб класу, який ще не закінчено, потім той, що вже почали, потім готовий
  const open = list.filter((item) => { const p = state(item); return p.done < p.total; });
  const current = !cloud.teacher && !needClass && (open.find((i) => assigned.includes(i.id)) || open.find((i) => store.started(i.id))
    || list.find((i) => assigned.includes(i.id)));

  let hero;
  if (tech) {
    hero = `<section class="hero slim"><div class="hero-text"><h1>${tech.title}</h1><p>${tech.about}. ${plural(madeWith(list, tech.id).length, 'виріб', 'вироби', 'виробів')}.</p></div></section>`;
  } else if (cloud.teacher) {
    hero = `<section class="hero slim"><div class="hero-text"><h1>Вироби</h1></div>
      <a class="go light" href="#/redaktor">${icon('plus')}Додати виріб</a></section>`;
  } else if (cloud.user && cloud.setup) {
    hero = `<section class="hero slim"><div class="hero-text"><h1>База ще не готова</h1>
      <p>Вхід спрацював, але таблиць у базі немає. Адміністратор має запустити файл supabase/setup.sql у Supabase, розділ SQL Editor.</p></div></section>`;
  } else if (needClass) {
    hero = `<section class="hero"><div class="hero-text"><h1>Приєднайся до класу</h1>
      <p>Код із шести цифр показує вчитель. Вводиш його один раз.</p>${joinForm()}</div>${picBox}</section>`;
  } else if (current) {
    const p = state(current), fresh = p.done === 0, ready = p.done === p.total;
    const { grade, note } = store.review(current.id);
    const about = fresh ? (designOf(current, store.sizesFor(current)) || current).about || 'Виріб твого класу' : !ready ? `Крок ${p.index + 1} з ${p.total}: ${p.steps[p.index].title}`
      : grade ? `Оцінка ${grade}${note ? `. ${note}` : ''}` : guest ? 'Усі кроки зроблено.' : 'Усі кроки зроблено. Покажи виріб учителю, він поставить оцінку.';
    hero = `<section class="hero"><div class="hero-text">
        ${cloud.me?.class ? `<p class="kicker">${esc(cloud.me.name || '')}, ${esc(cloud.me.class.name)}</p>` : ''}
        <h1>${esc(current.title)}</h1>
        <p>${esc(about)}</p>
        ${fresh ? '' : stepBar(p, { mark: !ready })}
        <div class="row"><a class="go light" href="#/vyrib/${esc(current.id)}${fresh ? '' : '/kroky'}">${fresh ? 'Почати' : ready ? 'Переглянути' : 'Продовжити'}</a></div>
        ${guest ? '<p class="small">Позначки лишаються в цьому браузері. <a href="#/vhid">Увійди</a>, і їх бачитиме вчитель.</p>' : ''}
      </div>${picBox}</section>`;
  } else if (guest) {
    hero = `<section class="hero slim"><div class="hero-text"><h1>Вироби</h1>
      <p>Без акаунта позначки лишаються в цьому браузері. <a href="#/vhid">Увійди</a>, і їх бачитиме вчитель.</p></div></section>`;
  } else {
    hero = `<section class="hero"><div class="hero-text"><h1>Вибери виріб</h1><p>Кожен крок має малюнок і перевірку.</p></div>${picBox}</section>`;
  }

  const given = cloud.teacher || tech ? [] : alone(cloud.me?.products), skills = tech ? lessons.filter((l) => l.tech?.includes(tech.id)) : [];

  root.innerHTML = `${hero}
    <section class="band">
      ${given.length ? `<h2>Теорія від учителя</h2><ul class="tiles small given">${given.map((l) => lessonTile(l)).join('')}</ul>` : ''}
      ${tech || cloud.teacher || (guest && !current) ? '' : '<h2>Усі вироби</h2>'}
      <div id="catalogue">${catalogue(list, tech)}</div>
      ${skills.length ? `<h2 class="next">Теорія</h2><ul class="tiles small">${skills.map((l) => lessonTile(l)).join('')}</ul>` : ''}
    </section>`;

  const shelf = $('#catalogue', root);
  shelf.addEventListener('click', (e) => {
    const button = e.target.closest('[data-year]');
    if (!button) return;
    year = Number(button.dataset.year);
    shelf.innerHTML = catalogue(list, tech);
    $(`[data-year="${year}"]`, shelf).focus();
  });
  $('[aria-current]', shelf).scrollIntoView({ block: 'nearest', inline: 'center' });

  bindJoin(root, () => go('#/'));
  const offSync = store.onSync(render);

  const box = $('.hero-pic', root), stage = box && new Stage(box);
  let stop = () => {};
  if (stage) {
    const p = current && state(current), step = p?.done && p.steps[p.index];
    if (step && current.scene) stage.scene(current.scene(step.id, store.sizesFor(current)));
    else if (current && !current.scene) {
      const photo = (step && step.photo) || current.photo;
      if (photo) stage.photo(photo, step ? step.title : current.title); else stage.sign(step ? p.index + 1 : current.title.trim()[0].toUpperCase());
    } else stop = playIntro(stage, current || products()[0]);
  }
  return () => { offSync(); stop(); stage?.destroy(); };
}
