// technologies.js: технології, за якими впорядковано каталог.
//
// Виріб називає свої технології списком: tech: ['lobzyk', 'vypaliuvannia'].
// Перша головна, за нею виріб стоїть у каталозі. Решта — те, що учень теж робитиме:
// за кожною з них виріб знайдеться у фільтрі, а на його сторінці є посилання на всі.
// id стоїть в адресі сторінки (#/vyroby/lobzyk), тому не змінюйте його.

export const technologies = [
  { id: 'stolyarna', title: 'Столярна справа', about: 'Розмітити, відпиляти, просвердлити, з’єднати',
    icon: 'M2 8.5h13v6L2 11.5zM15 7h4.5A2.5 2.5 0 0122 9.5v5a2.5 2.5 0 01-2.5 2.5H16l-1-2.5z' },
  { id: 'lobzyk', title: 'Випилювання лобзиком', about: 'Фанера за шаблоном: плавні лінії й ажур',
    icon: 'M7 4h13v13H7M7 2.5v16M7 18.5v3' },
  { id: 'vypaliuvannia', title: 'Випалювання', about: 'Малюнок на дереві розжареним пером',
    cover: 'pidhariache',       // малюнок на початковій сторінці, якщо перший виріб мало схожий на цю технологію
    icon: 'M12.5 3c.5 4 5 6 5 10.5a5.5 5.5 0 01-11 0C6.5 11 8.5 10 8.5 7c1.7.6 3.2-1 4-4z' },
  { id: 'papir', title: 'Папір і картон', about: 'Розгортка, згини, прорізи, склеювання',
    icon: 'M4 5l8 3 8-3v13l-8 3-8-3zM12 8v13' },
  { id: 'shyttia', title: 'Шиття', about: 'Викрійка, ручні шви, розпис тканини',
    icon: 'M20.5 3.5L9 15M20.5 3.5l-3.5 1 2.5 2.5zM9 15c-3 3-6 1-4-1s5 3 2 7' },
  { id: 'pletinnia', title: 'Плетіння й нитки', about: 'Вузли, шнур, нитка на цвяшках',
    icon: 'M8 3c0 5 8 4 8 9s-8 4-8 9M16 3c0 5-8 4-8 9s8 4 8 9' },
  { id: 'metal', title: 'Метал і дріт', about: 'Згинання за шаблоном, пробивання отворів',
    icon: 'M8 4h7l4 4h-4v2H8zM10 10v11h3V10' },
  { id: 'elektryka', title: 'Електрика', about: 'Коло зі світлодіодом, живлення, вимикач',
    icon: 'M13.5 3L6 13.5h5L10 21l8-11h-5.5z' },
  { id: 'lipka', title: 'Ліплення', about: 'Форма, деталі й запікання глини',
    icon: 'M9 4h6M10 4c0 4.5-4.5 5-4.5 10 0 4 3 6 3 6h7s3-2 3-6c0-5-4.5-5.5-4.5-10' },
];

export const technology = (id) => technologies.find((t) => t.id === id);

/** Вироби, у яких є ця технологія: спершу ті, де вона головна. */
export const madeWith = (list, id) => list.filter((item) => item.tech?.includes(id)).sort((a, b) => a.tech.indexOf(id) - b.tech.indexOf(id));

/** Каталог розділами за головною технологією: [[технологія, вироби], …]. Без технології — в кінці, під назвою rest. */
export function sections(list, rest = 'Інші вироби') {
  const all = [...technologies.map((t) => [t, list.filter((item) => item.tech?.[0] === t.id)]), [{ id: '', title: rest, about: '' }, list.filter((item) => !technology(item.tech?.[0]))]];
  return all.filter(([, items]) => items.length);
}

/** Чи підходить виріб класові: «5–7 клас» → 5, 6, 7. Без чисел підходить усім. */
export function suits(item, year) {
  const [from, to = from] = (String(item.grade || '').match(/\d+/g) || []).map(Number);
  return !year || !from || (year >= from && year <= to);
}

export const techIcon = (t) => (t.icon ? `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${t.icon}"/></svg>` : '');
/** Посилання на технології виробу. */
export const techLinks = (item) => (item.tech?.length ? `<p class="techs">${item.tech.map(technology).filter(Boolean).map((t) => `<a href="#/vyroby/${t.id}">${techIcon(t)}${t.title}</a>`).join('')}</p>` : '');
