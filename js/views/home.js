// Головна: з чого почати або продовжити, і всі вироби.

import { cloud } from '../cloud.js';
import * as store from '../store.js';
import { products } from '../products/index.js';
import { picture } from '../iso.js';
import { Stage } from '../stage.js';
import { $, esc, icon, plural } from '../ui.js';
import { joinForm, bindJoin, signInButton } from './join.js';

/** Смужка поступу: стільки поділок, скільки кроків. */
export function stepBar({ steps, states, index }, { mark = true } = {}) {
  return `<div class="steps" aria-hidden="true">${steps.map((step, i) =>
    `<i class="${mark && i === index ? 'now' : states[i].ready ? 'done' : ''}${i && steps[i - 1].stage !== step.stage ? ' gap' : ''}"></i>`).join('')}</div>`;
}

export function cover(item, { w = 480, h = 340 } = {}) {
  if (item.scene) return picture(item.scene(item.cover, store.sizesFor(item)), w, h, { notes: 0, alt: '' });
  if (item.photo) return `<img src="${esc(item.photo)}" alt="" loading="lazy">`;
  return `<div class="sign" aria-hidden="true">${esc(item.title.trim()[0].toUpperCase())}</div>`;
}

const state = (item) => store.progress(item, store.sizesFor(item), store.work(item.id), store.review(item.id));

function tile(item) {
  const p = state(item), busyWith = store.started(item.id) && p.done > 0, review = store.review(item.id);
  const facts = [item.grade, item.material, plural(p.total, 'крок', 'кроки', 'кроків')].filter(Boolean).join(', ');
  return `<li class="tile">
    <a href="#/vyrib/${esc(item.id)}">
      <div class="tile-pic">${cover(item)}</div>
      <div>
        <h3>${esc(item.title)}</h3>
        <p class="mute">${esc(facts)}</p>
        ${busyWith ? `${stepBar(p, { mark: false })}<p class="mute">${review.grade ? `Оцінка ${review.grade}` : p.done === p.total ? 'Готово, чекає на оцінку' : `Зроблено ${p.done} з ${p.total}`}</p>` : ''}
      </div>
    </a>
    ${cloud.teacher && item.own ? `<p class="tile-own">${item.published ? 'Учні бачать' : '<b>Чернетка</b>'} <a href="#/redaktor/${esc(item.id)}">Редагувати</a></p>` : ''}
  </li>`;
}

export function home(root, { go, render }) {
  const assigned = (cloud.me?.products || []).map((p) => p.id);
  const rank = (item) => (assigned.includes(item.id) ? assigned.indexOf(item.id) : 99);
  const list = products().filter((p) => !p.own || p.published || cloud.teacher).sort((a, b) => rank(a) - rank(b));
  const guest = !cloud.user && cloud.connected;
  const needClass = cloud.user && !cloud.teacher && cloud.me && !cloud.me.class;

  // Що показати великим: виріб класу, який ще не закінчено, потім той, що вже почали, потім готовий.
  // Якщо виріб на сайті один, то його, і каталог тоді не потрібен.
  const only = list.length === 1 && !cloud.teacher && !needClass;
  const open = list.filter((item) => { const p = state(item); return p.done < p.total; });
  const current = !cloud.teacher && (open.find((i) => assigned.includes(i.id)) || open.find((i) => store.started(i.id))
    || list.find((i) => assigned.includes(i.id)) || (only && list[0]));

  let hero;
  if (cloud.teacher) {
    hero = `<section class="hero slim"><div class="hero-text"><h1>Вироби</h1></div>
      <a class="go light" href="#/redaktor">${icon('plus')}Додати виріб</a></section>`;
  } else if (needClass) {
    hero = `<section class="hero"><div class="hero-text"><h1>Приєднайся до класу</h1>
      <p>Код із шести цифр показує вчитель. Вводиш його один раз.</p>${joinForm()}</div><div class="hero-pic"></div></section>`;
  } else if (current) {
    const p = state(current), fresh = p.done === 0, ready = p.done === p.total;
    const { grade, note } = store.review(current.id);
    const about = fresh ? current.about || 'Виріб твого класу' : !ready ? `Крок ${p.index + 1} з ${p.total}: ${p.steps[p.index].title}`
      : grade ? `Оцінка ${grade}${note ? `. ${note}` : ''}` : 'Усі кроки зроблено. Покажи виріб учителю, він поставить оцінку.';
    hero = `<section class="hero${only ? ' alone' : ''}"><div class="hero-text">
        ${cloud.me?.class ? `<p class="kicker">${esc(cloud.me.name || '')}, ${esc(cloud.me.class.name)}</p>` : ''}
        <h1>${esc(current.title)}</h1>
        <p>${esc(about)}</p>
        ${fresh ? '' : stepBar(p, { mark: !ready })}
        <div class="row"><a class="go light" href="#/vyrib/${esc(current.id)}${fresh ? '' : '/kroky'}">${fresh ? 'Почати' : ready ? 'Переглянути' : 'Продовжити'}</a>${guest ? signInButton('alt') : ''}</div>
        ${guest ? '<p class="small">Після входу вчитель бачитиме, на якому ти кроці й коли потрібна допомога.</p>' : ''}
      </div><div class="hero-pic"></div></section>`;
  } else {
    hero = `<section class="hero"><div class="hero-text"><h1>${cloud.user ? 'Вибери виріб' : 'Вироби, які робиш сам'}</h1>
      <p>Кожен крок має малюнок і перевірку.${guest ? ' Увійди, і вчитель бачитиме, де ти зараз і коли тобі потрібна допомога.' : ''}</p>
      ${guest ? signInButton() : ''}</div><div class="hero-pic"></div></section>`;
  }

  root.innerHTML = hero + (only ? '' : `
    <section class="band">
      ${cloud.teacher ? '' : '<h2>Усі вироби</h2>'}
      <ul class="tiles${list.length === 1 && !cloud.teacher ? ' one' : ''}">${list.map(tile).join('')}
        ${cloud.teacher ? `<li class="tile add"><a href="#/redaktor">${icon('plus')}<span>Додати свій виріб: фото кроків, перевірки, критерії</span></a></li>` : ''}
      </ul>
    </section>`);

  bindJoin(root, () => go('#/'));
  const offSync = store.onSync(render);

  const box = $('.hero-pic', root), stage = box && new Stage(box), timers = [];
  const p = current && !needClass && state(current);
  if (p?.done) {
    const step = p.steps[p.index];
    if (current.scene) stage.scene(current.scene(step.id, store.sizesFor(current)));
    else if (step.photo || current.photo) stage.photo(step.photo || current.photo, step.title);
    else stage.sign(p.index + 1);
  } else if (stage && current && !needClass && !current.scene) {
    if (current.photo) stage.photo(current.photo, current.title); else stage.sign(current.title.trim()[0].toUpperCase());
  } else if (stage) {
    // Дощечки складаються в коробку, і кришка відкривається
    const item = (current?.looks && current) || products()[0];
    item.looks.forEach(([look], i) => timers.push(setTimeout(() => {
      const scene = item.scene(look, store.sizesFor(item));
      if (i) scene.dims = [];
      stage.scene(scene);
    }, [0, 1300, 2900][i])));
  }
  return () => { offSync(); timers.forEach(clearTimeout); stage?.destroy(); };
}
