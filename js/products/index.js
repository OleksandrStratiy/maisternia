// Каталог виробів: вбудовані лежать у цій папці, додані вчителем приходять із бази.
//
// Щоб додати ще один вбудований виріб із кресленими малюнками, зробіть файл
// за зразком robot.js, shkatulka.js або lampa.js і допишіть його в список builtIn.
// Одна річ у кількох дизайнах — за зразком servetnytsia/index.js.

import { cloud } from '../cloud.js';
import { customProduct } from './custom.js';
import lystivka from './lystivka.js';
import korobochka from './korobochka.js';
import svitlo from './svitlo.js';
import torbynka from './torbynka.js';
import chokhol from './chokhol.js';
import makrame from './makrame.js';
import nichnyk from './nichnyk.js';
import hodynnyk from './hodynnyk.js';
import kliuchnytsia from './kliuchnytsia.js';
import doshka from './doshka.js';
import stilchyk from './stilchyk.js';
import drit from './drit.js';
import tanhram from './tanhram.js';
import peryskop from './peryskop.js';
import zmii from './zmii.js';
import viktoryna from './viktoryna.js';
import tverdaruka from './tverdaruka.js';
import pidiimach from './pidiimach.js';
import tarilochka from './tarilochka.js';
import tkatstvo from './tkatstvo.js';
import likhtaryk from './likhtaryk.js';
import organizer from './organizer.js';
import pidhariache from './pidhariache.js';
import labirynt from './labirynt.js';
import mashynka from './mashynka.js';
import hodivnytsia from './hodivnytsia.js';
import strinhart from './strinhart.js';
import figurka from './figurka.js';
import igrashka from './igrashka.js';
import lampa from './lampa.js';
import brelok from './brelok.js';
import prykrasy from './prykrasy.js';
import pidstavka from './pidstavka.js';
import robot from './robot.js';
import servetnytsia from './servetnytsia/index.js';
import shkatulka from './shkatulka.js';

const builtIn = [robot, pidstavka, servetnytsia, shkatulka, lampa, brelok, prykrasy, pidhariache, organizer, igrashka, likhtaryk, figurka, strinhart, hodivnytsia, mashynka, labirynt,
  lystivka, korobochka, svitlo, torbynka, chokhol, makrame,
  nichnyk, hodynnyk, kliuchnytsia, doshka, stilchyk, drit,
  tanhram, peryskop, zmii, viktoryna, tverdaruka, pidiimach, tarilochka, tkatstvo];
const CACHE = 'maisternia:products';

let own = [];
try { own = JSON.parse(localStorage.getItem(CACHE) || '[]').map(customProduct); } catch { /* порожньо */ }

export const products = () => [...builtIn, ...own];
export const product = (id) => products().find((p) => p.id === id);

/** Перечитати вироби з бази. Без інтернету лишаються ті, що були. */
export async function loadProducts() {
  if (!cloud.connected) return;
  const rows = await cloud.products();
  own = rows.map(customProduct);
  try { localStorage.setItem(CACHE, JSON.stringify(rows.filter((r) => r.published))); } catch { /* пам’ять зайнята */ }
}

/** Забути вироби того, хто вийшов: на спільному комп’ютері наступний їх не побачить. */
export function forgetProducts() {
  own = [];
  try { localStorage.removeItem(CACHE); } catch { /* нічого */ }
}
