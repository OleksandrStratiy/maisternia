// Вироби: з чого почати або продовжити, і весь каталог. Для учня це головна сторінка.

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { designOf } from '../products/designs.js';
import { products } from '../products/index.js';
import { technologies, technology, madeWith, sections, suits, techIcon } from '../products/technologies.js';
import { Stage } from '../stage.js';
import { $, $$, esc, icon, plural } from '../ui.js';
import { alone, lessons } from '../theory/index.js';
import { lessonTile } from './theory.js';
import { joinForm, bindJoin } from './join.js';
import { taskOf, taskState, byDue } from '../tasks.js';
import { state, stepBar, tile, badge, playIntro } from './cards.js';

const picBox = '<div class="hero-pic"></div>';
let typed = { at: '', text: '' };      // що шукали й на якій сторінці
let year = 0;                // для якого класу показуємо вироби, 0 — для всіх

/** Чи є в назві, матеріалі або технологіях виробу всі слова з пошуку. */
const finds = (item, words) => {
  const text = [item.title, item.material, ...(item.tech || []).map((id) => technology(id)?.title)].join(' ').toLowerCase();
  return words.every((word) => text.includes(word));
};

/** Перемикачі: пошук, технології, клас. На широкому екрані стоять збоку, на телефоні над виробами. */
function filters(list, tech) {
  const link = (to, title, sign, count, here) => `<a href="#/vyroby${to}"${here ? ' aria-current="page"' : ''}>${sign}<span>${title}</span><small>${count}</small></a>`;
  const counted = technologies.map((t) => [t, madeWith(list, t.id).length]).filter(([, count]) => count);
  return `<label class="search">${icon('search')}<input type="search" id="search" placeholder="Знайти виріб" aria-label="Знайти виріб" autocomplete="off" enterkeyhint="search"></label>
      <nav class="crafts-nav" aria-label="Технології">
        ${link('', 'Усі вироби', '', list.length, !tech)}
        ${counted.map(([t, count]) => link(`/${t.id}`, t.title, techIcon(t), count, t === tech)).join('')}
      </nav>
      <div class="chips years" role="group" aria-label="Клас"><span>Клас</span>${[0, 5, 6, 7, 8, 9].map((y) => `<button type="button" data-year="${y}" aria-pressed="${y === year}">${y || 'усі'}</button>`).join('')}</div>`;
}

/** Вироби під вибрані перемикачі: розділами, однієї технології або знайдені за словом. */
function shelf(list, tech, query) {
  const fits = list.filter((item) => suits(item, year)), words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const tiles = (items) => `<ul class="tiles small">${items.map(tile).join('')}</ul>`;
  const everyYear = year ? ' <button type="button" class="text" data-year="0">Показати для всіх класів</button>' : '';
  if (words.length) {
    const found = fits.filter((item) => finds(item, words));
    return found.length ? `<p class="mute found" role="status">Знайдено ${plural(found.length, 'виріб', 'вироби', 'виробів')}</p>${tiles(found)}`
      : `<p class="wait" role="status">За словом «${esc(query.trim())}» нічого немає${year ? ` для ${year} класу` : ''}.${everyYear}</p>`;
  }
  const items = tech ? madeWith(fits, tech.id) : fits;
  if (!items.length) return `<p class="wait">Для ${year} класу тут виробів немає.${everyYear}</p>`;
  if (tech) return tiles(items);
  return sections(items).map(([t, group]) => `<section class="craft"><h2>${t.id ? `<a href="#/vyroby/${t.id}">${t.title}</a>` : t.title}</h2>${tiles(group)}</section>`).join('');
}

export function home(root, { go, render }, techId) {
  const tech = cloud.pupil ? undefined : technology(techId);        // учень у класі бачить лише задане, каталогу в нього немає
  const assigned = (cloud.me?.products || []).map((p) => p.id);
  const rank = (item) => (assigned.includes(item.id) ? assigned.indexOf(item.id) : 99);
  const list = products().filter((p) => (cloud.pupil ? taskOf(p.id) : !p.own || p.published || p.mine))
    .sort((a, b) => (cloud.pupil && byDue(taskOf(a.id), taskOf(b.id))) || rank(a) - rank(b));
  const kind = (item) => taskState(taskOf(item.id), state(item), store.review(item.id)).kind;
  const active = cloud.pupil ? list.filter((i) => ['open', 'soon'].includes(kind(i))) : [], past = list.filter((i) => !active.includes(i));
  const guest = !cloud.user, needClass = cloud.me?.role === 'student' && !cloud.me.class;

  // Що показати великим: виріб класу, який ще не закінчено, потім той, що вже почали, потім готовий
  const open = list.filter((item) => { const p = state(item); return p.done < p.total; });
  const current = cloud.pupil ? active[0] || list.find((i) => kind(i) === 'done') : !cloud.teacher && !needClass && (open.find((i) => assigned.includes(i.id)) || open.find((i) => store.started(i.id))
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
        ${badge(current, p)}
        <p>${esc(about)}</p>
        ${fresh ? '' : stepBar(p, { mark: !ready })}
        <div class="row"><a class="go light" href="#/vyrib/${esc(current.id)}${fresh ? '' : '/kroky'}">${fresh ? 'Почати' : ready ? 'Переглянути' : 'Продовжити'}</a></div>
        ${guest ? '<p class="small">Позначки лишаються в цьому браузері. <a href="#/vhid">Увійди</a>, і їх бачитиме вчитель.</p>' : ''}
      </div>${picBox}</section>`;
  } else if (cloud.pupil) {
    hero = `<section class="hero slim"><div class="hero-text"><p class="kicker">${esc(cloud.me.name || '')}, ${esc(cloud.me.class.name)}</p>
      <h1>${list.length ? 'Усі завдання закрито' : 'Завдань поки немає'}</h1>
      <p>${list.length ? 'Нове завдання з’явиться тут, щойно вчитель його задасть.' : 'Учитель ще не задав виріб. Щойно задасть, він з’явиться тут.'}</p></div></section>`;
  } else if (guest) {
    hero = `<section class="hero slim"><div class="hero-text"><h1>Вироби</h1>
      <p>Без акаунта позначки лишаються в цьому браузері. <a href="#/vhid">Увійди</a>, і їх бачитиме вчитель.</p></div></section>`;
  } else {
    hero = `<section class="hero"><div class="hero-text"><h1>Вибери виріб</h1><p>Кожен крок має малюнок і перевірку.</p></div>${picBox}</section>`;
  }

  const given = cloud.teacher || tech ? [] : alone(cloud.me?.products), skills = tech ? lessons.filter((l) => l.tech?.includes(tech.id)) : [];

  const group = (title, items) => (items.length ? `<h2>${title}</h2><ul class="tiles small tasks">${items.map(tile).join('')}</ul>` : '');
  const tasks = group('Завдання', active) + group('Завершені й закриті', past);
  root.innerHTML = `${hero}
    <section class="band">
      ${given.length ? `<h2>Теорія від учителя</h2><ul class="tiles small given">${given.map((l) => lessonTile(l)).join('')}</ul>` : ''}
      ${cloud.pupil ? tasks : `${tech || cloud.teacher || (guest && !current) ? '' : '<h2>Усі вироби</h2>'}
      <div id="catalogue"><div class="filters">${filters(list, tech)}</div><div class="shelf"><div id="found">${shelf(list, tech, '')}</div>
      ${cloud.teacher ? `<ul class="tiles own"><li class="tile add"><a href="#/redaktor">${icon('plus')}<span>Додати свій виріб: фото кроків, перевірки, критерії</span></a></li></ul>` : ''}
      ${skills.length ? `<h2 class="next">Теорія</h2><ul class="tiles small">${skills.map((l) => lessonTile(l)).join('')}</ul>` : ''}</div></div>`}
    </section>`;

  if (!cloud.pupil) catalogue();
  function catalogue() {
    const panel = $('#catalogue', root), search = $('#search', root);
    search.value = typed.at === location.hash ? typed.text : '';       // звірка з базою перемальовує сторінку, слово лишається
    const refresh = () => {
      typed = { at: location.hash, text: search.value };
      $('#found', root).innerHTML = shelf(list, tech, search.value);
      for (const b of $$('.years button', root)) b.setAttribute('aria-pressed', Number(b.dataset.year) === year);
    };
    if (search.value) refresh();
    search.addEventListener('input', refresh);
    panel.addEventListener('click', (e) => {
      const button = e.target.closest('[data-year]');
      if (!button) return;
      year = Number(button.dataset.year);
      refresh();
      $(`.years [data-year="${year}"]`, panel).focus();
    });
    const strip = $('.crafts-nav', panel), here = $('[aria-current]', strip);
    strip.scrollLeft = here.offsetLeft - (strip.clientWidth - here.offsetWidth) / 2;
  }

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
