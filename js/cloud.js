// cloud.js: усе спілкування з Supabase в одному місці.
//
//   cloud.user   хто увійшов: { id, email, name } або null
//   cloud.me     ким він є в майстерні: { teacher, name, class: { id, name }, products: [{ id, params }] }
//   cloud.setup  true, якщо таблиць у базі ще немає (показуємо сторінку підключення)

import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

/** Беремо лише https://….supabase.co, навіть якщо вставили довшу адресу або зайвий пробіл. */
function origin(address) {
  try { return new URL(address.trim()).origin; } catch { return ''; }
}

const URL_ = origin(SUPABASE_URL), KEY = SUPABASE_KEY.trim();
const project = URL_ && new URL(URL_).hostname.split('.')[0];
const client = URL_ && KEY && window.supabase ? window.supabase.createClient(URL_, KEY) : null;

const BUCKET = 'ws-photos';
const WHO = 'maisternia:me';                                         // хто був тут востаннє: щоб працювати без інтернету
const SESSION = `sb-${project}-auth-token`;

const MISSING = new Set(['PGRST202', 'PGRST205', '42P01', '42883']);  // немає функції або таблиці

/** Чекає відповідь бази. Помилку перетворює на Error з полями offline і missing. */
async function run(request) {
  const { data, error, status } = await request;
  if (!error) return data;
  const problem = new Error(error.message);
  problem.code = error.code;
  problem.missing = MISSING.has(error.code);
  problem.offline = !navigator.onLine || status === 0 || status >= 500 || /fetch|network/i.test(error.message || '');
  throw problem;
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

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
    try { localStorage.removeItem(WHO); } catch { /* нічого */ }
  },

  get teacher() { return Boolean(this.me?.teacher); },
  get available() { return Boolean(client); },
  get connected() { return Boolean(client) && !this.setup; },
  project,

  /** Що вже підключено, а що ні. Питає сторінка «Підключення» (js/views/setup.js). */
  async status() {
    if (!client) return { filled: Boolean(SUPABASE_URL || KEY), key: KEY };
    const ask = (path) => fetch(URL_ + path, { headers: { apikey: KEY }, cache: 'no-store' });
    try {
      const settings = await ask('/auth/v1/settings');
      if (!settings.ok) return { filled: true, key: KEY, refused: settings.status };
      const { external } = await settings.json();
      const tables = await ask('/rest/v1/ws_products?select=id&limit=1');
      return { filled: true, key: KEY, answers: true, tables: tables.ok, google: external.google, email: external.email };
    } catch {
      return { filled: true, key: KEY, silent: true };
    }
  },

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

  // ----------------------------------------------------------------- учень ---

  /** Назва класу або null, якщо код не підійшов. */
  join: (code, name) => run(client.rpc('ws_join', { p_code: code, p_name: name })),
  leave() { return run(client.from('ws_members').delete().eq('user_id', this.user.id)); },

  myWorks() { return run(client.from('ws_works').select('product_id, step, state, call_step, call_at').eq('user_id', this.user.id)); },
  myReviews() { return run(client.from('ws_reviews').select('product_id, checks, points, grade, note').eq('user_id', this.user.id)); },
  saveWork(row) { return run(client.from('ws_works').upsert({ ...row, user_id: this.user.id }).select('call_at').single()); },

  // ---------------------------------------------------------------- вироби ---

  products: () => run(client.from('ws_products').select('id, title, grade, body, published').order('created_at')),
  saveProduct: ({ id, ...row }) => run(client.from('ws_products').upsert(id ? { id, ...row } : row).select('id').single()),
  deleteProduct: (id) => run(client.from('ws_products').delete().eq('id', id)),

  photoUrl: (path) => client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl,
  async uploadPhoto(blob) {
    const type = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${crypto.randomUUID()}.${type}`;
    await run(client.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }));
    return path;
  },
  deletePhotos: (paths) => run(client.storage.from(BUCKET).remove(paths)),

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

  board: (classId, productId) => run(client.rpc('ws_board', { p_class: classId, p_product: productId })),
  check: (userId, productId, step, ok, note = '') =>
    run(client.rpc('ws_check', { p_user: userId, p_product: productId, p_step: step, p_ok: ok, p_note: note })),
  grade: (userId, productId, { points, grade, note }) =>
    run(client.from('ws_reviews').upsert({ user_id: userId, product_id: productId, points, grade, note })),

  teachers: () => run(client.from('ws_teachers').select('email').order('added_at')),
  addTeacher: (email) => run(client.from('ws_teachers').insert({ email: email.trim().toLowerCase() })),
  removeTeacher: (email) => run(client.from('ws_teachers').delete().eq('email', email)),
};
