// cloud.js: усе спілкування з Supabase в одному місці.
//
//   cloud.user   хто увійшов: { id, email, name } або null
//   cloud.me     ким він є в майстерні: { role, admin, name, class: { id, name }, products: [{ id, params, due, closed, photos }] }
//                role: 'student', 'teacher' або null, якщо людина ще не вибрала
//   cloud.setup  true, якщо таблиць у базі ще немає

import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

/** Беремо лише https://….supabase.co, навіть якщо вставили довшу адресу або зайвий пробіл. */
function origin(address) {
  try { return new URL(address.trim()).origin; } catch { return ''; }
}

const URL_ = origin(SUPABASE_URL), KEY = SUPABASE_KEY.trim();
const client = URL_ && KEY && window.supabase ? window.supabase.createClient(URL_, KEY) : null;

const BUCKET = 'ws-photos', SHOTS = 'ws-shots';                      // фото кроків від учителя і фото робіт від учнів
const WHO = 'maisternia:me';                                         // хто був тут востаннє: щоб працювати без інтернету
const SESSION = `sb-${URL_ && new URL(URL_).hostname.split('.')[0]}-auth-token`;     // тут Supabase тримає вхід

const MISSING = new Set(['PGRST202', 'PGRST205', '42P01', '42883']);  // немає функції або таблиці

/** Чекає відповідь бази. Помилку перетворює на Error з полями offline і missing. */
async function run(request) {
  const { data, error, status } = await request;
  if (!error) return data;
  const problem = new Error(error.message);
  problem.code = error.code;
  problem.missing = MISSING.has(error.code);
  problem.old = error.code === 'PGRST204';                          // таблиця є, а нового стовпця в ній ще немає
  problem.offline = !navigator.onLine || status === 0 || status >= 500 || /fetch|network/i.test(error.message || '');
  throw problem;
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

const links = new Map();      // тимчасові адреси фото робіт

export const cloud = {
  user: null,
  me: null,
  setup: false,

  // ------------------------------------------------------------------ вхід ---

  /** Показати сайт одразу, з того, що пам’ятає пристрій. Далі refresh() звірить із базою. */
  restore() {
    const saved = read(WHO);
    if (!saved || !localStorage.getItem(SESSION)) return;
    this.user = saved.user;
    this.me = saved.me;
  },

  /** Хто увійшов насправді. Повертає true, якщо щось змінилося. */
  async refresh() {
    if (!client) return false;
    const before = JSON.stringify([this.user, this.me, this.setup]);
    const { data: { session }, error } = await client.auth.getSession();

    if (!session) {
      if (error && localStorage.getItem(SESSION)) return false;      // просто немає зв’язку, вхід лишається
      this.forget();
      return before !== JSON.stringify([null, null, this.setup]);
    }

    const { user } = session;
    if (this.user?.id !== user.id) this.me = null;
    this.user = { id: user.id, email: user.email, name: user.user_metadata?.full_name || user.user_metadata?.name || '' };

    try {
      this.me = await run(client.rpc('ws_me'));
      this.setup = false;
    } catch (error) {
      if (error.missing) this.setup = true;
      else if (!error.offline) throw error;
    }
    this.remember();
    return before !== JSON.stringify([this.user, this.me, this.setup]);
  },

  remember() {
    try { localStorage.setItem(WHO, JSON.stringify({ user: this.user, me: this.me })); } catch { /* пам’ять зайнята */ }
  },
  forget() {
    this.user = this.me = null;
    links.clear();
    try { localStorage.removeItem(WHO); } catch { /* нічого */ }
  },

  get teacher() { return this.me?.role === 'teacher'; },
  /** Учень у класі: бачить лише те, що задав учитель. */
  get pupil() { return Boolean(this.me?.role === 'student' && this.me.class); },
  get admin() { return Boolean(this.me?.admin); },
  /** Увійшов, але ще не сказав, учень він чи вчитель. */
  get newcomer() { return Boolean(this.me && !this.me.role); },
  /** Чи можна входити: адресу бази вписано в config.js, і таблиці на місці. */
  get connected() { return Boolean(client) && !this.setup; },

  async signIn() {
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } },
    });
    if (error) throw error;
  },
  async signOut() {
    await client.auth.signOut({ scope: 'local' });
    this.forget();
  },

  /** Учень чи вчитель. Так само потім можна змінити роль. */
  register: (role, name) => run(client.rpc('ws_register', { p_role: role, p_name: name })),

  // ----------------------------------------------------------------- учень ---

  /** Назва класу або null, якщо код не підійшов. */
  join: (code, name) => run(client.rpc('ws_join', { p_code: code, p_name: name })),
  leave() { return run(client.from('ws_members').delete().eq('user_id', this.user.id)); },

  myWorks() { return run(client.from('ws_works').select('product_id, step, state, call_step, call_at').eq('user_id', this.user.id)); },
  async myReviews() {
    if (!this.me?.class) return [];
    return run(client.from('ws_reviews').select('product_id, checks, points, grade, note').eq('user_id', this.user.id).eq('class_id', this.me.class.id));
  },
  saveWork(row) { return run(client.from('ws_works').upsert({ ...row, user_id: this.user.id }).select('call_at').single()); },

  // ---------------------------------------------------------------- вироби ---

  products: () => run(client.from('ws_products').select('id, author_id, title, grade, body, published, shared').order('created_at')),
  saveProduct: ({ id, ...row }) => run(client.from('ws_products').upsert(id ? { id, ...row } : row).select('id').single()),
  deleteProduct: (id) => run(client.from('ws_products').delete().eq('id', id)),

  photoUrl: (path) => (client ? client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : ''),
  async uploadPhoto(blob) {
    const type = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${this.user.id}/${crypto.randomUUID()}.${type}`;      // у кожного вчителя своя папка
    try {
      await run(client.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }));
    } catch (error) {
      if (/row-level security/i.test(error.message)) throw new Error('у вас уже 200 фото, це межа. Видаліть вироби, які більше не потрібні.');
      throw error;
    }
    return path;
  },
  deletePhotos: (paths) => run(client.storage.from(BUCKET).remove(paths)),

  // ------------------------------------------------------------ фото робіт ---

  /** Фото робіт, які дозволено бачити: [{ path, at }], нові спершу. У старій базі їх немає. */
  async shots(classId, productId = null, userId = null) {
    try { return await run(client.rpc('ws_shots', { p_class: classId, p_product: productId, p_user: userId })); } catch (error) { if (error.missing) return []; throw error; }
  },
  async sendShot(classId, productId, step, blob) {
    const path = `${classId}/${this.user.id}/${productId}/${step}_${crypto.randomUUID()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
    try {
      await run(client.storage.from(SHOTS).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }));
    } catch (error) {
      if (!/row-level security/i.test(error.message)) throw error;
      throw Object.assign(new Error('учитель вимкнув фото, закрив проєкт або місце для фото скінчилося.'), { refused: true });
    }
    return path;
  },
  async deleteShots(paths) { for (let i = 0; i < paths.length; i += 500) await run(client.storage.from(SHOTS).remove(paths.slice(i, i + 500))); },
  /** Адреси на годину: Map(шлях → адреса). Пам’ятаємо їх, щоб браузер не завантажував те саме фото двічі. */
  async shotUrls(paths) {
    const fresh = paths.filter((p) => !(links.get(p)?.until > Date.now()));
    if (fresh.length) for (const { path, signedUrl } of await run(client.storage.from(SHOTS).createSignedUrls(fresh, 3600))) if (signedUrl) links.set(path, { url: signedUrl, until: Date.now() + 3300000 });
    return new Map(paths.map((p) => [p, links.get(p)?.url]));
  },

  // --------------------------------------------------------------- учитель ---

  classes: () => run(client.rpc('ws_class_list')),
  newClass: (name) => run(client.rpc('ws_new_class', { p_name: name })),
  changeClass: (id, patch) => run(client.from('ws_classes').update(patch).eq('id', id)),
  deleteClass: (id) => run(client.from('ws_classes').delete().eq('id', id)),

  members: (classId) => run(client.from('ws_members').select('user_id, name, joined_at').eq('class_id', classId).order('name')),
  renameMember: (userId, name) => run(client.from('ws_members').update({ name }).eq('user_id', userId)),
  removeMember: (userId) => run(client.from('ws_members').delete().eq('user_id', userId)),

  openProduct: (classId, productId, params) =>
    run(client.from('ws_class_products').upsert({ class_id: classId, product_id: productId, ...(params ? { params } : {}) })),
  closeProduct: (classId, productId) =>
    run(client.from('ws_class_products').delete().eq('class_id', classId).eq('product_id', productId)),

  /** Термін, фото, закрито: { due, photos, closed }, можна не все. */
  setTask: (classId, productId, { due, ...rest }) =>
    run(client.from('ws_class_products').update({ ...rest, ...(due !== undefined && { due_on: due }) }).eq('class_id', classId).eq('product_id', productId)),

  /** Хто на якому кроці: { stamp, rows }. З минулим stamp повертає null, коли нічого не змінилося. */
  board: (classId, productId, stamp = '') => run(client.rpc('ws_board', { p_class: classId, p_product: productId, p_stamp: stamp })),
  check: (classId, userId, productId, step, ok, note = '') =>
    run(client.rpc('ws_check', { p_class: classId, p_user: userId, p_product: productId, p_step: step, p_ok: ok, p_note: note })),
  grade: (classId, userId, productId, { points, grade, note }) =>
    run(client.from('ws_reviews').upsert({ class_id: classId, user_id: userId, product_id: productId, points, grade, note })),
};
