// Каталог виробів: вбудовані лежать у цій папці, додані вчителем приходять із бази.
//
// Щоб додати ще один вбудований виріб із кресленими малюнками, зробіть файл
// за зразком shkatulka.js і допишіть його в список builtIn.

import { cloud } from '../cloud.js';
import { customProduct } from './custom.js';
import shkatulka from './shkatulka.js';

const builtIn = [shkatulka];
const CACHE = 'maisternia:products';

let own = [];
try { own = JSON.parse(localStorage.getItem(CACHE) || '[]').map(customProduct); } catch { /* порожньо */ }

export const products = () => [...builtIn, ...own];
export const product = (id) => products().find((p) => p.id === id);

/** Перечитати вироби з бази. Без інтернету лишаються ті, що були. */
export async function loadProducts() {
  if (!cloud.available) return;
  const rows = await cloud.products();
  own = rows.map(customProduct);
  try { localStorage.setItem(CACHE, JSON.stringify(rows.filter((r) => r.published))); } catch { /* пам’ять зайнята */ }
}
