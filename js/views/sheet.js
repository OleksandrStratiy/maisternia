// Картка на папері: A4, з квадратиками для позначок.

import { picture } from '../iso.js';
import { designOf } from '../products/designs.js';
import { $, esc, flow } from '../ui.js';

export const partsTable = (parts, sets = 1) => {
  if (typeof parts[0] === 'string') return `<ul class="lines">${parts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`;
  return `<table><thead><tr><th>Деталь</th><th class="num">Штук</th><th class="num">Розмір, мм</th></tr></thead><tbody>${
    parts.map((p) => `<tr><td>${esc(p.name)}</td><td class="num">${p.count * sets}</td><td class="num">${esc(p.size)}</td></tr>`).join('')}</tbody></table>`;
};

export function fillSheet(item, sizes) {
  const steps = item.steps(sizes).filter((s) => !s.rating), parts = item.parts(sizes);
  const design = designOf(item, sizes), about = design?.about || item.about, pattern = item.pattern?.(sizes);
  const image = (step, w, h) => (item.scene ? picture(item.scene(step.id, sizes), w, h, { size: 11, print: true })
    : step.photo ? `<img src="${esc(step.photo)}" alt="">` : '');
  const box = (text) => `<span class="bx">${esc(text)}</span>`;

  $('#paper').innerHTML = `
    <h1>${esc(item.title)}${design ? ` «${esc(design.title)}»` : ''}</h1>
    <div class="id"><span>Учень</span><span>Клас</span></div>
    ${about ? `<p>${esc(about)}</p>` : ''}
    ${item.scene ? `<div class="top"><div>${picture(item.scene('parts', sizes), 290, 290, { size: 13, print: true })}${partsTable(parts)}</div>${item.drawing(sizes, 380)}</div>`
      : `${item.drawingPhoto || item.photo ? `<div class="top photo"><img src="${esc(item.drawingPhoto || item.photo)}" alt=""></div>` : ''}${parts.length ? partsTable(parts) : ''}`}
    <div class="two">${item.kit(sizes).map(([name, list]) => `<div><h2>${name}</h2><ul>${list.map((i) => `<li>${box(i)}</li>`).join('')}</ul></div>`).join('')}</div>
    <div class="howto">${steps.map((step, i) => `<div class="step">
      <div>${image(step, 182, 118)}</div>
      <div><h3>${i + 1}. ${esc(step.title)}</h3>
        ${step.text.map((t) => `<p>${flow(t.replace(' на вкладці «Креслення»', ' на кресленні'))}</p>`).join('')}
        ${step.warn ? `<p><b>${esc(step.warn)}</b></p>` : ''}
        <p>${step.teacher?.first ? box(`Учитель: ${step.teacher.text}`) : ''}${step.checks.map(box).join('')}${step.teacher && !step.teacher.first ? box(`Учитель: ${step.teacher.text}`) : ''}</p>
        ${step.pause ? `<p><b>Пауза.</b> ${esc(step.pause)}</p>` : ''}
      </div></div>`).join('')}</div>
    <div class="score"><h2>За що даємо бали</h2>
    <table><tbody>${item.criteria.map((c) => `<tr><td><b>${esc(c[0])}</b></td><td>${esc(c[1])}</td><td class="num">___ з 3</td></tr>`).join('')}</tbody></table></div>
    ${pattern ? `<div class="pattern"><h2>Шаблони в натуральну величину</h2><p>Друкуйте в масштабі 100 % і лише з одного боку аркуша. Перевірте лінійкою позначку 100 мм.</p>${pattern.join('')}</div>` : ''}`;
}

export async function printCard(item, sizes) {
  fillSheet(item, sizes);
  await Promise.allSettled([...$('#paper').querySelectorAll('img')].map((img) => img.decode()));
  window.print();
}
