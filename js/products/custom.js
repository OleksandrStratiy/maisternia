// Виріб, який учитель додав на сайті. З рядка таблиці ws_products робимо
// такий самий об’єкт, як у робота чи шкатулки, тільки замість креслених малюнків фото.

import { cloud } from '../cloud.js';

export const emptyBody = () => ({
  about: '', tech: '', material: '', cover: '', drawing: '',
  tools: [], materials: [], parts: [],
  steps: [],
  criteria: [
    ['Розмічання', 'усі розміри точні'],
    ['Обробка деталей', 'краї рівні, поверхня гладенька'],
    ['Складання', 'деталі прилягають без щілин'],
    ['Оздоблення', 'покриття рівне, без патьоків'],
  ],
});

export function customProduct(row) {
  const body = { ...emptyBody(), ...row.body };
  const photo = (path) => (path ? cloud.photoUrl(path) : '');

  const steps = [
    ...body.steps.map((step) => ({
      id: step.id,
      stage: '',
      title: step.title || 'Крок без назви',
      text: String(step.text || '').split(/\n+/).filter(Boolean),
      warn: step.warn || '',
      checks: step.checks?.length ? step.checks : ['Зроблено'],
      teacher: step.teacher ? { text: 'Роботу перевірено' } : null,
      photo: photo(step.photo),
    })),
    {
      id: 'final', stage: '', title: 'Оціни свою роботу', rating: true, checks: [],
      text: ['Постав собі бали за кожним критерієм і покажи виріб. Оцінку ставить учитель.'],
      photo: photo(body.cover),
    },
  ];

  return {
    id: row.id,
    title: row.title,
    grade: row.grade,
    material: body.material,
    tech: body.tech ? [body.tech] : [],
    lead: 'Що вийде',
    about: body.about,
    own: true,                                       // доданий на сайті, а не в коді
    get mine() { return row.author_id === cloud.user?.id; },     // додав той, хто зараз увійшов: лише він і редагує
    published: row.published,
    shared: row.shared,                              // бачать усі, не лише учні цього вчителя
    row,
    defaults: {},
    sizes: [],
    choices: [],
    photo: photo(body.cover),
    drawingPhoto: photo(body.drawing),
    steps: () => steps,
    parts: () => body.parts,
    kit: () => [['Інструменти', body.tools], ['Матеріали', body.materials]].filter(([, list]) => list.length),
    criteria: body.criteria.map(([name, best]) => [name, best, 'є невеликі огріхи', 'треба переробити']),
  };
}
