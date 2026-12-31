-- =====================================================================
--  МАЙСТЕРНЯ: база для сайту з картками виробів
--
--  Запустити один раз: Supabase → SQL Editor → вставити весь файл → Run.
--  Міняти в ньому нічого не треба. Повторний запуск безпечний, дані не зникають.
--
--  Назви всіх таблиць і функцій починаються з ws_ (workshop, майстерня).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 0. ПЕРША ВЕРСІЯ САЙТУ
--    Мала інші таблиці. Порожні прибираємо, а якщо в них є дані, зупиняємося й нічого не чіпаємо.
-- ---------------------------------------------------------------------

do $$
declare
  has_data boolean;
  f regprocedure;
begin
  if to_regclass('public.ws_teachers') is null then
    return;
  end if;
  execute 'select exists (select 1 from public.ws_classes) or exists (select 1 from public.ws_products) or exists (select 1 from public.ws_works)'
    into has_data;
  if has_data then
    raise exception 'У таблицях першої версії вже є класи, вироби або роботи. Збережіть їх, видаліть таблицю ws_teachers і решту ws_, тоді запустіть файл знову.';
  end if;
  drop table if exists public.ws_teachers, public.ws_reviews, public.ws_works, public.ws_class_products,
                       public.ws_products, public.ws_members, public.ws_classes cascade;
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'ws\_%' loop
    execute format('drop function %s cascade', f);
  end loop;
end $$;


-- ---------------------------------------------------------------------
-- 1. ТАБЛИЦІ
-- ---------------------------------------------------------------------

-- Хто увійшов: учень чи вчитель. Роль людина вибирає сама після першого входу.
-- admin вмикає лише власник бази, у Table Editor: такий учитель може показати свій виріб усім.
create table if not exists public.ws_profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null check (role in ('student', 'teacher')),
  name       text not null check (char_length(btrim(name)) between 2 and 60),
  admin      boolean not null default false,
  created_at timestamptz not null default now()
);

-- Клас належить учителеві, який його створив. Код з шести цифр учень вводить один раз.
create table if not exists public.ws_classes (
  id         uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  code       text not null unique check (code ~ '^\d{6}$'),
  archived   boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists ws_classes_teacher on public.ws_classes (teacher_id);

-- Учень у класі. Один учень = один клас.
create table if not exists public.ws_members (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  class_id  uuid not null references public.ws_classes (id) on delete cascade,
  name      text not null check (char_length(btrim(name)) between 2 and 60),
  joined_at timestamptz not null default now()
);
create index if not exists ws_members_class on public.ws_members (class_id);

-- Вироби, які вчителі додали на сайті. Шкатулка й робот живуть у коді (js/products).
--   published  бачать учні цього вчителя
--   shared     бачать усі, навіть без входу. Таке може лише admin
create table if not exists public.ws_products (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null check (char_length(btrim(title)) between 2 and 80),
  grade      text not null default '' check (char_length(grade) <= 40),
  body       jsonb not null default '{}'::jsonb check (octet_length(body::text) < 200000),
  published  boolean not null default false,
  shared     boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ws_products_author on public.ws_products (author_id);

-- Що робить клас і з якими розмірами.
create table if not exists public.ws_class_products (
  class_id   uuid not null references public.ws_classes (id) on delete cascade,
  product_id text not null check (char_length(product_id) between 1 and 60),
  params     jsonb not null default '{}'::jsonb check (octet_length(params::text) < 4000),
  opened_at  timestamptz not null default now(),
  primary key (class_id, product_id)
);
-- Завдання: до якого дня здати (той день ще робочий), чи закрито вручну, чи може учень надсилати фото.
alter table public.ws_class_products add column if not exists due_on date;
alter table public.ws_class_products add column if not exists closed boolean not null default false;
alter table public.ws_class_products add column if not exists photos boolean not null default false;

-- Робота учня: на якому кроці, що позначив, чи кличе вчителя.
create table if not exists public.ws_works (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id  text not null check (char_length(product_id) between 1 and 60),
  step        text not null default '' check (char_length(step) <= 40),
  done        integer not null default 0 check (done between 0 and 200),
  total       integer not null default 0 check (total between 0 and 200),
  state       jsonb not null default '{}'::jsonb check (octet_length(state::text) < 20000),
  call_step   text check (char_length(call_step) <= 40),
  call_at     timestamptz,
  finished_at timestamptz,
  updated_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- Перевірки й оцінка. Пише лише вчитель, учень тільки читає.
-- Належать класові, тому новий учитель не бачить оцінок попереднього.
create table if not exists public.ws_reviews (
  class_id   uuid not null references public.ws_classes (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id text not null check (char_length(product_id) between 1 and 60),
  checks     jsonb not null default '{}'::jsonb check (octet_length(checks::text) < 40000),
  points     jsonb check (octet_length(points::text) < 200),
  grade      integer check (grade between 1 and 12),
  note       text not null default '' check (char_length(note) <= 500),
  updated_at timestamptz not null default now(),
  primary key (class_id, user_id, product_id)
);
create index if not exists ws_reviews_user on public.ws_reviews (user_id);


-- ---------------------------------------------------------------------
-- 2. ПОМІЧНИКИ
--    Лежать в окремій схемі, тож через API їх викликати не можна.
-- ---------------------------------------------------------------------

create schema if not exists ws_private;
revoke all on schema ws_private from public;
grant usage on schema ws_private to authenticated;

create or replace function ws_private.is_teacher() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.ws_profiles where user_id = auth.uid() and role = 'teacher'); $$;

create or replace function ws_private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.ws_profiles where user_id = auth.uid() and role = 'teacher' and admin); $$;

-- Для вчителя: його класи й учні в них.
create or replace function ws_private.my_classes() returns setof uuid
language sql stable security definer set search_path = ''
as $$ select id from public.ws_classes where teacher_id = auth.uid(); $$;

create or replace function ws_private.my_students() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select m.user_id from public.ws_members m
  join public.ws_classes c on c.id = m.class_id
  where c.teacher_id = auth.uid();
$$;

-- Для учня: його клас і вчитель цього класу.
create or replace function ws_private.my_class() returns uuid
language sql stable security definer set search_path = ''
as $$ select class_id from public.ws_members where user_id = auth.uid(); $$;

create or replace function ws_private.my_teacher() returns uuid
language sql stable security definer set search_path = ''
as $$
  select c.teacher_id from public.ws_members m
  join public.ws_classes c on c.id = m.class_id
  where m.user_id = auth.uid();
$$;

-- Безкоштовне сховище має 1 ГБ на всіх, тому в кожного вчителя межа 200 фото.
create or replace function ws_private.may_add_photo() returns boolean
language sql stable security definer set search_path = ''
as $$
  select ws_private.is_teacher() and 200 > (
    select count(*) from storage.objects
    where bucket_id = 'ws-photos' and name like auth.uid()::text || '/%'
  );
$$;

-- Чи можна учневі додати ще одне фото роботи. Шлях: клас/учень/виріб/крок_випадкове.webp
-- Лише у своєму класі, лише поки вчитель дозволив фото і проєкт відкритий,
-- до 6 фото на виріб і до 1500 на всіх учнів одного вчителя.
create or replace function ws_private.may_add_shot(p_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select array_length(storage.foldername(p_name), 1) = 3
    and (storage.foldername(p_name))[1] = ws_private.my_class()::text
    and (storage.foldername(p_name))[2] = auth.uid()::text
    and exists (
      select 1 from public.ws_class_products cp
      where cp.class_id = ws_private.my_class() and cp.product_id = (storage.foldername(p_name))[3]
        and cp.photos and not cp.closed
        and (cp.due_on is null or cp.due_on >= (now() at time zone 'Europe/Kyiv')::date))
    and 6 > (
      select count(*) from storage.objects o
      where o.bucket_id = 'ws-shots' and o.name like array_to_string(storage.foldername(p_name), '/') || '/%')
    and 1500 > (
      select count(*) from storage.objects o
      where o.bucket_id = 'ws-shots' and split_part(o.name, '/', 1) in (
        select c.id::text from public.ws_classes c where c.teacher_id = ws_private.my_teacher()));
$$;
revoke all on function ws_private.may_add_shot(text) from public;
grant execute on function ws_private.may_add_shot(text) to authenticated;

do $$
declare
  f text;
begin
  foreach f in array array['is_teacher', 'is_admin', 'my_classes', 'my_students', 'my_class', 'my_teacher', 'may_add_photo'] loop
    execute format('revoke all on function ws_private.%I() from public', f);
    execute format('grant execute on function ws_private.%I() to authenticated', f);
  end loop;
end $$;

-- Скільки рядків може створити одна людина або клас: щоб ніхто не заповнив базу сам.
-- Параметри: чий рядок (стовпець), межа, що сказати.
create or replace function ws_private.limit_rows() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  already integer;
begin
  execute format('select count(*) from public.%I where %I = $1', tg_table_name, tg_argv[0])
    into already using (to_jsonb(new) ->> tg_argv[0])::uuid;
  if already >= tg_argv[1]::integer then
    raise exception '%', tg_argv[2];
  end if;
  return new;
end $$;

create or replace trigger ws_classes_limit before insert on public.ws_classes
  for each row execute function ws_private.limit_rows('teacher_id', '60', 'Класів може бути не більше 60. Видаліть ті, що вже не потрібні.');
create or replace trigger ws_members_limit before insert on public.ws_members
  for each row execute function ws_private.limit_rows('class_id', '60', 'У цьому класі вже 60 учнів.');
create or replace trigger ws_products_limit before insert on public.ws_products
  for each row execute function ws_private.limit_rows('author_id', '60', 'Своїх виробів може бути не більше 60. Видаліть ті, що вже не потрібні.');
create or replace trigger ws_works_limit before insert on public.ws_works
  for each row execute function ws_private.limit_rows('user_id', '200', 'Забагато початих виробів.');

create or replace function ws_private.touch() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;

-- Час виклику й завершення ставить база, а не телефон учня.
create or replace function ws_private.touch_work() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();

  if new.call_step is null then
    new.call_at := null;
  elsif tg_op = 'UPDATE' and new.call_step = old.call_step and old.call_at is not null then
    new.call_at := old.call_at;
  else
    new.call_at := now();
  end if;

  if new.total > 0 and new.done >= new.total then
    new.finished_at := case when tg_op = 'UPDATE' then coalesce(old.finished_at, now()) else now() end;
  else
    new.finished_at := null;
  end if;

  return new;
end $$;

create or replace trigger ws_products_touch before update on public.ws_products
  for each row execute function ws_private.touch();

create or replace trigger ws_reviews_touch before update on public.ws_reviews
  for each row execute function ws_private.touch();

create or replace trigger ws_works_touch before insert or update on public.ws_works
  for each row execute function ws_private.touch_work();


-- ---------------------------------------------------------------------
-- 3. ПРАВА ДОСТУПУ
--    Учень бачить себе, свій клас і вироби свого вчителя.
--    Учитель бачить лише власні класи, їхніх учнів і свої вироби.
--    Без входу видно тільки спільні вироби.
-- ---------------------------------------------------------------------

alter table public.ws_profiles       enable row level security;
alter table public.ws_classes        enable row level security;
alter table public.ws_members        enable row level security;
alter table public.ws_products       enable row level security;
alter table public.ws_class_products enable row level security;
alter table public.ws_works          enable row level security;
alter table public.ws_reviews        enable row level security;

revoke all on public.ws_profiles, public.ws_classes, public.ws_members, public.ws_products,
              public.ws_class_products, public.ws_works, public.ws_reviews from anon, authenticated;

grant select on public.ws_products to anon;
grant select on public.ws_profiles to authenticated;                    -- записує лише ws_register()
grant select, delete, update (name) on public.ws_members to authenticated;   -- додає лише ws_join()
grant select, insert, delete, update (name, archived) on public.ws_classes to authenticated;
grant select, insert, update, delete on public.ws_products, public.ws_class_products,
                                        public.ws_works, public.ws_reviews to authenticated;
grant all on public.ws_profiles, public.ws_classes, public.ws_members, public.ws_products,
             public.ws_class_products, public.ws_works, public.ws_reviews to service_role;

-- Правила створюємо щоразу наново: так повторний запуск їх оновлює.
do $$
declare
  p record;
begin
  for p in
    select schemaname, tablename, policyname from pg_policies
    where (schemaname = 'public' and tablename in ('ws_profiles', 'ws_classes', 'ws_members', 'ws_products',
                                                   'ws_class_products', 'ws_works', 'ws_reviews'))
       or (schemaname = 'storage' and tablename = 'objects' and policyname like 'майстерня:%')
  loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- профілі
create policy "профіль: свій" on public.ws_profiles for select to authenticated
  using (user_id = (select auth.uid()));

-- класи
create policy "класи: учителя" on public.ws_classes for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and (select ws_private.is_teacher()));
create policy "класи: учень бачить свій" on public.ws_classes for select to authenticated
  using (id = (select ws_private.my_class()));

-- учні
create policy "учні: бачить учитель і сам" on public.ws_members for select to authenticated
  using (user_id = (select auth.uid()) or class_id in (select ws_private.my_classes()));
create policy "учні: перейменовує вчитель" on public.ws_members for update to authenticated
  using (class_id in (select ws_private.my_classes())) with check (class_id in (select ws_private.my_classes()));
create policy "учні: прибрати або вийти" on public.ws_members for delete to authenticated
  using (user_id = (select auth.uid()) or class_id in (select ws_private.my_classes()));

-- вироби
create policy "вироби: спільні всім" on public.ws_products for select to anon, authenticated
  using (published and shared);
create policy "вироби: свого вчителя" on public.ws_products for select to authenticated
  using (published and author_id = (select ws_private.my_teacher()));
create policy "вироби: автора" on public.ws_products for all to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()) and (select ws_private.is_teacher())
              and (not shared or (select ws_private.is_admin())));

-- вироби класу
create policy "вироби класу: учитель" on public.ws_class_products for all to authenticated
  using (class_id in (select ws_private.my_classes())) with check (class_id in (select ws_private.my_classes()));
create policy "вироби класу: учень" on public.ws_class_products for select to authenticated
  using (class_id = (select ws_private.my_class()));

-- робота учня
create policy "робота: своя" on public.ws_works for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "робота: бачить учитель" on public.ws_works for select to authenticated
  using (user_id in (select ws_private.my_students()));

-- перевірки
create policy "перевірки: учитель" on public.ws_reviews for all to authenticated
  using (class_id in (select ws_private.my_classes())) with check (class_id in (select ws_private.my_classes()));
create policy "перевірки: свої, у своєму класі" on public.ws_reviews for select to authenticated
  using (user_id = (select auth.uid()) and class_id = (select ws_private.my_class()));


-- ---------------------------------------------------------------------
-- 4. ДІЇ, ЯКІ ВИКЛИКАЄ САЙТ
-- ---------------------------------------------------------------------

-- Хто я: роль, ім’я, мій клас і що він робить. Один запит на старті.
-- role порожня, доки людина не вибрала, учень вона чи вчитель.
create or replace function public.ws_me() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'role',  p.role,
    'admin', coalesce(p.admin, false),
    'name',  coalesce(m.name, p.name),
    'class', case when c.id is null then null else jsonb_build_object('id', c.id, 'name', c.name) end,
    'products', coalesce((
      select jsonb_agg(jsonb_build_object('id', cp.product_id, 'params', cp.params,
                                          'due', cp.due_on, 'closed', cp.closed, 'photos', cp.photos) order by cp.opened_at desc)
      from public.ws_class_products cp where cp.class_id = c.id
    ), '[]'::jsonb)
  )
  from (select auth.uid() as id) one
  left join public.ws_profiles p on p.user_id = one.id
  left join public.ws_members  m on m.user_id = one.id and p.role = 'student'
  left join public.ws_classes  c on c.id = m.class_id;
$$;

-- Реєстрація: учень чи вчитель. Роль можна змінити тим самим викликом.
create or replace function public.ws_register(p_role text, p_name text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Спершу треба увійти';
  end if;
  insert into public.ws_profiles (user_id, role, name)
  values (auth.uid(), p_role, btrim(p_name))
  on conflict (user_id) do update set role = excluded.role, name = excluded.name;
end $$;

-- Приєднатися до класу за кодом. Повертає назву класу або null, якщо код не той.
create or replace function public.ws_join(p_code text, p_name text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  found_id   uuid;
  found_name text;
begin
  if auth.uid() is null then
    raise exception 'Спершу треба увійти';
  end if;
  if ws_private.is_teacher() then
    raise exception 'Ви увійшли як учитель, а до класу приєднується учень';
  end if;

  select c.id, c.name into found_id, found_name
  from public.ws_classes c
  where c.code = regexp_replace(coalesce(p_code, ''), '\D', '', 'g') and not c.archived;

  if found_id is null then
    return null;
  end if;

  perform public.ws_register('student', p_name);
  insert into public.ws_members as m (user_id, class_id, name)
  values (auth.uid(), found_id, btrim(p_name))
  on conflict (user_id) do update
    set class_id = excluded.class_id, name = excluded.name, joined_at = now();

  return found_name;
end $$;

-- Клас на одному екрані: хто на якому кроці й хто чекає.
-- Сайт питає це кожні кілька секунд, тому повторює p_stamp з минулої відповіді:
-- якщо нічого не змінилося, база відповідає порожнім null, і трафік не витрачається.
create or replace function public.ws_board(p_class uuid, p_product text, p_stamp text default '') returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with shots as (       -- фото учнів; які з них видно, вирішують правила сховища
    select split_part(o.name, '/', 2) as user_id,
           jsonb_agg(jsonb_build_object('path', o.name, 'at', o.created_at) order by o.created_at desc) as list
    from storage.objects o
    where o.bucket_id = 'ws-shots' and o.name like p_class::text || '/%' and split_part(o.name, '/', 3) = p_product
    group by 1
  ),
  pupils as (
    select m.user_id, m.name,
           coalesce(w.step, '') as step, coalesce(w.done, 0) as done, coalesce(w.total, 0) as total,
           coalesce(w.state, '{}'::jsonb) as state,
           case when w.call_step is not null
                 and coalesce((r.checks -> w.call_step ->> 'at')::timestamptz, '-infinity') < w.call_at
                then w.call_step end as call_step,
           extract(epoch from now() - w.call_at)::integer as call_ago,
           extract(epoch from now() - w.updated_at)::integer as seen_ago,
           w.finished_at is not null as finished,
           coalesce(r.checks, '{}'::jsonb) as checks, r.points, r.grade, coalesce(r.note, '') as note,
           coalesce(s.list, '[]'::jsonb) as photos,
           concat_ws('|', m.user_id, m.name, w.updated_at, r.updated_at, s.list) as version
    from public.ws_members m
    left join public.ws_works   w on w.user_id = m.user_id and w.product_id = p_product
    left join public.ws_reviews r on r.user_id = m.user_id and r.product_id = p_product and r.class_id = m.class_id
    left join shots s on s.user_id = m.user_id::text
    where m.class_id = p_class
  ),
  stamp as (
    select md5(coalesce(string_agg(version, ',' order by user_id), '')) as now from pupils
  )
  select case when stamp.now <> coalesce(p_stamp, '') then jsonb_build_object(
      'stamp', stamp.now,
      'rows',  (select coalesce(jsonb_agg(to_jsonb(p) - 'version' order by p.name), '[]'::jsonb) from pupils p)
    ) end
  from stamp;
$$;

-- Фото робіт: учень отримає лише свої, учитель — фото своїх класів. Без p_product і p_user — усі, що видно.
create or replace function public.ws_shots(p_class uuid, p_product text default null, p_user uuid default null) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('path', o.name, 'at', o.created_at) order by o.created_at desc), '[]'::jsonb)
  from storage.objects o
  where o.bucket_id = 'ws-shots' and o.name like p_class::text || '/%'
    and (p_user is null or split_part(o.name, '/', 2) = p_user::text)
    and (p_product is null or split_part(o.name, '/', 3) = p_product);
$$;

-- Скільки учнів у кожному класі й скільки з них зараз чекають.
create or replace function public.ws_class_list()
returns table (id uuid, name text, code text, archived boolean, students integer, waiting integer, products jsonb)
language sql stable security invoker set search_path = ''
as $$
  select c.id, c.name, c.code, c.archived,
    (select count(*)::integer from public.ws_members m where m.class_id = c.id),
    (select count(*)::integer
       from public.ws_members m
       join public.ws_works w on w.user_id = m.user_id and w.call_step is not null
       left join public.ws_reviews r on r.user_id = w.user_id and r.product_id = w.product_id and r.class_id = c.id
      where m.class_id = c.id
        and coalesce((r.checks -> w.call_step ->> 'at')::timestamptz, '-infinity') < w.call_at),
    coalesce((select jsonb_agg(jsonb_build_object('id', p.product_id, 'params', p.params,
                                               'due', p.due_on, 'closed', p.closed, 'photos', p.photos) order by p.opened_at desc)
       from public.ws_class_products p where p.class_id = c.id), '[]'::jsonb)
  from public.ws_classes c
  where c.teacher_id = (select auth.uid())
  order by c.archived, c.name;
$$;

-- Учитель перевірив крок: true — добре, false — переробити (можна з поясненням), null — зняти позначку.
create or replace function public.ws_check(p_class uuid, p_user uuid, p_product text, p_step text, p_ok boolean, p_note text default '')
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if p_ok is null then
    update public.ws_reviews r set checks = r.checks - p_step
    where r.class_id = p_class and r.user_id = p_user and r.product_id = p_product;
    return;
  end if;

  insert into public.ws_reviews as r (class_id, user_id, product_id, checks)
  values (p_class, p_user, p_product, jsonb_build_object(p_step,
          jsonb_build_object('ok', p_ok, 'at', clock_timestamp(), 'note', left(btrim(coalesce(p_note, '')), 300))))
  on conflict (class_id, user_id, product_id) do update set checks = r.checks || excluded.checks;
end $$;

-- Новий клас із випадковим кодом.
create or replace function public.ws_new_class(p_name text) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  new_id uuid;
begin
  for attempt in 1..20 loop
    begin
      insert into public.ws_classes (name, code)
      values (btrim(p_name), lpad((floor(random() * 900000) + 100000)::integer::text, 6, '0'))
      returning id into new_id;
      return new_id;
    exception when unique_violation then
      null;   -- такий код уже є, пробуємо інший
    end;
  end loop;
  raise exception 'Не вдалося створити код класу';
end $$;

-- Викликати дії можуть лише ті, хто увійшов.
do $$
declare
  f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p
           where p.pronamespace = 'public'::regnamespace
             and p.proname in ('ws_me', 'ws_register', 'ws_join', 'ws_board', 'ws_shots', 'ws_class_list', 'ws_check', 'ws_new_class') loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;


-- ---------------------------------------------------------------------
-- 5. ФОТО КРОКІВ
--    Дивитися можуть усі, завантажує вчитель, і лише у свою папку.
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ws-photos', 'ws-photos', true, 1572864, array['image/jpeg', 'image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "майстерня: фото додає вчитель" on storage.objects for insert to authenticated
  with check (bucket_id = 'ws-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
              and (select ws_private.may_add_photo()));
create policy "майстерня: свої фото" on storage.objects for select to authenticated
  using (bucket_id = 'ws-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "майстерня: фото видаляє автор" on storage.objects for delete to authenticated
  using (bucket_id = 'ws-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);


-- ---------------------------------------------------------------------
-- 6. ФОТО РОБІТ УЧНІВ
--    Сховище закрите: відкрити фото може лише сам учень і вчитель його класу,
--    і лише за тимчасовим посиланням. Папки: клас/учень/виріб.
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ws-shots', 'ws-shots', false, 409600, array['image/jpeg', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "майстерня: фото роботи, додавання" on storage.objects for insert to authenticated
  with check (bucket_id = 'ws-shots' and ws_private.may_add_shot(name));
create policy "майстерня: фото роботи, перегляд" on storage.objects for select to authenticated
  using (bucket_id = 'ws-shots' and ((storage.foldername(name))[2] = (select auth.uid())::text
         or (storage.foldername(name))[1] in (select c::text from ws_private.my_classes() c)));
create policy "майстерня: фото роботи, видалення" on storage.objects for delete to authenticated
  using (bucket_id = 'ws-shots' and ((storage.foldername(name))[2] = (select auth.uid())::text
         or (storage.foldername(name))[1] in (select c::text from ws_private.my_classes() c)));


-- Готово: перевіряємо, що функції працюють, і просимо API перечитати таблиці.
do $$ begin perform ws_private.may_add_photo(), ws_private.may_add_shot('a/b/c/d'), public.ws_me(); end $$;
notify pgrst, 'reload schema';

select 'Готово. Таблиць майстерні: ' || count(*) as "Майстерня"
from information_schema.tables where table_schema = 'public' and table_name like 'ws\_%';
