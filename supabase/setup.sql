-- =====================================================================
--  МАЙСТЕРНЯ: база для сайту з картками виробів
--
--  Запустити один раз: Supabase → SQL Editor → вставити → Run.
--  Повторний запуск безпечний, дані не зникають.
--
--  Назви всіх таблиць і функцій починаються з ws_ (workshop, майстерня).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. УЧИТЕЛІ
--    Вчителя сайт упізнає за поштою Google. Колегу потім можна додати
--    прямо на сайті, тому тут потрібна лише ваша пошта.
-- ---------------------------------------------------------------------

create table if not exists public.ws_teachers (
  email    text primary key,
  added_at timestamptz not null default now(),
  constraint ws_teachers_email_ok check (email = lower(btrim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

do $$
declare
  my_email text := 'ВПИШІТЬ_СВОЮ_ПОШТУ';   -- пошта, з якою ви входите через Google
begin
  if my_email !~ '@' then
    raise exception 'Впишіть свою пошту Google у рядок my_email і запустіть ще раз';
  end if;
  insert into public.ws_teachers (email) values (lower(btrim(my_email))) on conflict do nothing;
end $$;


-- ---------------------------------------------------------------------
-- 2. ТАБЛИЦІ
-- ---------------------------------------------------------------------

-- Клас. Код з шести цифр учень вводить один раз.
create table if not exists public.ws_classes (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  code       text not null unique check (code ~ '^\d{6}$'),
  archived   boolean not null default false,
  created_at timestamptz not null default now()
);

-- Учень у класі. Один учень = один клас.
create table if not exists public.ws_members (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  class_id  uuid not null references public.ws_classes (id) on delete cascade,
  name      text not null check (char_length(btrim(name)) between 2 and 60),
  joined_at timestamptz not null default now()
);
create index if not exists ws_members_class on public.ws_members (class_id);

-- Вироби, які вчитель додав сам. Шкатулка живе в коді сайту (js/products).
create table if not exists public.ws_products (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(btrim(title)) between 2 and 80),
  grade      text not null default '' check (char_length(grade) <= 40),
  body       jsonb not null default '{}'::jsonb check (octet_length(body::text) < 200000),
  published  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Що робить клас і з якими розмірами дощечок.
create table if not exists public.ws_class_products (
  class_id   uuid not null references public.ws_classes (id) on delete cascade,
  product_id text not null check (char_length(product_id) between 1 and 60),
  params     jsonb not null default '{}'::jsonb check (octet_length(params::text) < 4000),
  opened_at  timestamptz not null default now(),
  primary key (class_id, product_id)
);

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
create table if not exists public.ws_reviews (
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id text not null check (char_length(product_id) between 1 and 60),
  checks     jsonb not null default '{}'::jsonb,
  points     jsonb,
  grade      integer check (grade between 1 and 12),
  note       text not null default '' check (char_length(note) <= 500),
  updated_at timestamptz not null default now(),
  primary key (user_id, product_id)
);


-- ---------------------------------------------------------------------
-- 3. ПОМІЧНИКИ
--    Лежать в окремій схемі, тож через API їх викликати не можна.
-- ---------------------------------------------------------------------

create schema if not exists ws_private;
revoke all on schema ws_private from public;
grant usage on schema ws_private to authenticated;

-- Чи поточний користувач учитель. Дивимось саме на вхід через Google:
-- його пошту вже підтвердив сам Google.
create or replace function ws_private.is_teacher() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from auth.identities i
    join public.ws_teachers t on t.email = lower(i.identity_data ->> 'email')
    where i.user_id = auth.uid() and i.provider = 'google'
  );
$$;

create or replace function ws_private.my_class() returns uuid
language sql stable security definer set search_path = ''
as $$ select class_id from public.ws_members where user_id = auth.uid(); $$;

revoke all on function ws_private.is_teacher() from public;
revoke all on function ws_private.my_class()   from public;
grant execute on function ws_private.is_teacher() to authenticated;
grant execute on function ws_private.my_class()   to authenticated;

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
-- 4. ПРАВА ДОСТУПУ
--    Учень бачить лише себе, свій клас і відкриті вироби.
--    Учитель бачить усі класи майстерні.
-- ---------------------------------------------------------------------

alter table public.ws_teachers       enable row level security;
alter table public.ws_classes        enable row level security;
alter table public.ws_members        enable row level security;
alter table public.ws_products       enable row level security;
alter table public.ws_class_products enable row level security;
alter table public.ws_works          enable row level security;
alter table public.ws_reviews        enable row level security;

revoke all on public.ws_teachers, public.ws_classes, public.ws_members, public.ws_products,
              public.ws_class_products, public.ws_works, public.ws_reviews from anon, authenticated;

grant select                         on public.ws_products to anon;
grant select, insert, update, delete on public.ws_teachers, public.ws_classes, public.ws_members, public.ws_products,
                                        public.ws_class_products, public.ws_works, public.ws_reviews to authenticated;
grant all                            on public.ws_teachers, public.ws_classes, public.ws_members, public.ws_products,
                                        public.ws_class_products, public.ws_works, public.ws_reviews to service_role;

-- Правила створюємо щоразу наново: так повторний запуск їх оновлює.
do $$
declare
  p record;
begin
  for p in
    select schemaname, tablename, policyname from pg_policies
    where (schemaname = 'public' and tablename in ('ws_teachers', 'ws_classes', 'ws_members', 'ws_products',
                                                   'ws_class_products', 'ws_works', 'ws_reviews'))
       or (schemaname = 'storage' and tablename = 'objects' and policyname = 'майстерня: фото учителя')
  loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- учителі
create policy "учителі: бачать" on public.ws_teachers for select to authenticated
  using ((select ws_private.is_teacher()));
create policy "учителі: додають" on public.ws_teachers for insert to authenticated
  with check ((select ws_private.is_teacher()));
create policy "учителі: прибирають" on public.ws_teachers for delete to authenticated
  using ((select ws_private.is_teacher()) and email <> lower((select auth.jwt()) ->> 'email'));

-- класи
create policy "класи: учитель" on public.ws_classes for all to authenticated
  using ((select ws_private.is_teacher())) with check ((select ws_private.is_teacher()));
create policy "класи: учень" on public.ws_classes for select to authenticated
  using (id = (select ws_private.my_class()));

-- учні
create policy "учні: учитель" on public.ws_members for all to authenticated
  using ((select ws_private.is_teacher())) with check ((select ws_private.is_teacher()));
create policy "учні: про себе" on public.ws_members for select to authenticated
  using (user_id = (select auth.uid()));
create policy "учні: виходить" on public.ws_members for delete to authenticated
  using (user_id = (select auth.uid()));

-- вироби
create policy "вироби: відкриті всім" on public.ws_products for select to anon, authenticated
  using (published);
create policy "вироби: учитель" on public.ws_products for all to authenticated
  using ((select ws_private.is_teacher())) with check ((select ws_private.is_teacher()));

-- вироби класу
create policy "вироби класу: учитель" on public.ws_class_products for all to authenticated
  using ((select ws_private.is_teacher())) with check ((select ws_private.is_teacher()));
create policy "вироби класу: учень" on public.ws_class_products for select to authenticated
  using (class_id = (select ws_private.my_class()));

-- робота учня
create policy "робота: своя" on public.ws_works for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "робота: учитель" on public.ws_works for select to authenticated
  using ((select ws_private.is_teacher()));

-- перевірки
create policy "перевірки: учитель" on public.ws_reviews for all to authenticated
  using ((select ws_private.is_teacher())) with check ((select ws_private.is_teacher()));
create policy "перевірки: свої" on public.ws_reviews for select to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- 5. ДІЇ, ЯКІ ВИКЛИКАЄ САЙТ
-- ---------------------------------------------------------------------

-- Хто я: учитель чи учень, мій клас і що він робить. Один запит на старті.
create or replace function public.ws_me() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'teacher', ws_private.is_teacher(),
    'name',    m.name,
    'class',   case when c.id is null then null else jsonb_build_object('id', c.id, 'name', c.name) end,
    'products', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.product_id, 'params', p.params) order by p.opened_at desc)
      from public.ws_class_products p where p.class_id = c.id
    ), '[]'::jsonb)
  )
  from (select 1) one
  left join public.ws_members m on m.user_id = auth.uid()
  left join public.ws_classes c on c.id = m.class_id;
$$;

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

  select c.id, c.name into found_id, found_name
  from public.ws_classes c
  where c.code = regexp_replace(coalesce(p_code, ''), '\D', '', 'g') and not c.archived;

  if found_id is null then
    return null;
  end if;

  insert into public.ws_members as m (user_id, class_id, name)
  values (auth.uid(), found_id, btrim(p_name))
  on conflict (user_id) do update
    set class_id = excluded.class_id, name = excluded.name, joined_at = now();

  return found_name;
end $$;

-- Клас на одному екрані: хто на якому кроці й хто чекає.
create or replace function public.ws_board(p_class uuid, p_product text)
returns table (
  user_id uuid, name text, step text, done integer, total integer, state jsonb,
  call_step text, call_ago integer, seen_ago integer, finished boolean,
  checks jsonb, points jsonb, grade integer, note text
)
language sql stable security invoker set search_path = ''
as $$
  select m.user_id, m.name,
         coalesce(w.step, ''), coalesce(w.done, 0), coalesce(w.total, 0), coalesce(w.state, '{}'::jsonb),
         case when w.call_step is not null
               and coalesce((r.checks -> w.call_step ->> 'at')::timestamptz, '-infinity') < w.call_at
              then w.call_step end,
         extract(epoch from now() - w.call_at)::integer,
         extract(epoch from now() - w.updated_at)::integer,
         w.finished_at is not null,
         coalesce(r.checks, '{}'::jsonb), r.points, r.grade, coalesce(r.note, '')
  from public.ws_members m
  left join public.ws_works   w on w.user_id = m.user_id and w.product_id = p_product
  left join public.ws_reviews r on r.user_id = m.user_id and r.product_id = p_product
  where m.class_id = p_class
  order by m.name;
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
       left join public.ws_reviews r on r.user_id = w.user_id and r.product_id = w.product_id
      where m.class_id = c.id
        and coalesce((r.checks -> w.call_step ->> 'at')::timestamptz, '-infinity') < w.call_at),
    coalesce((select jsonb_agg(jsonb_build_object('id', p.product_id, 'params', p.params) order by p.opened_at desc)
       from public.ws_class_products p where p.class_id = c.id), '[]'::jsonb)
  from public.ws_classes c
  where (select ws_private.is_teacher())
  order by c.archived, c.name;
$$;

-- Учитель перевірив крок: true — добре, false — переробити (можна з поясненням), null — зняти позначку.
create or replace function public.ws_check(p_user uuid, p_product text, p_step text, p_ok boolean, p_note text default '')
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if p_ok is null then
    update public.ws_reviews r set checks = r.checks - p_step
    where r.user_id = p_user and r.product_id = p_product;
    return;
  end if;

  insert into public.ws_reviews as r (user_id, product_id, checks)
  values (p_user, p_product, jsonb_build_object(p_step,
          jsonb_build_object('ok', p_ok, 'at', clock_timestamp(), 'note', left(btrim(coalesce(p_note, '')), 300))))
  on conflict (user_id, product_id) do update set checks = r.checks || excluded.checks;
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

revoke all on function public.ws_me()                               from public, anon;
revoke all on function public.ws_join(text, text)                   from public, anon;
revoke all on function public.ws_board(uuid, text)                  from public, anon;
revoke all on function public.ws_class_list()                       from public, anon;
revoke all on function public.ws_check(uuid, text, text, boolean, text) from public, anon;
revoke all on function public.ws_new_class(text)                    from public, anon;
grant execute on function public.ws_me()                             to authenticated;
grant execute on function public.ws_join(text, text)                 to authenticated;
grant execute on function public.ws_board(uuid, text)                to authenticated;
grant execute on function public.ws_class_list()                     to authenticated;
grant execute on function public.ws_check(uuid, text, text, boolean, text) to authenticated;
grant execute on function public.ws_new_class(text)                  to authenticated;


-- ---------------------------------------------------------------------
-- 6. ФОТО КРОКІВ
--    Дивитися можуть усі, завантажувати лише вчитель.
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ws-photos', 'ws-photos', true, 3145728, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

create policy "майстерня: фото учителя" on storage.objects for all to authenticated
  using (bucket_id = 'ws-photos' and (select ws_private.is_teacher()))
  with check (bucket_id = 'ws-photos' and (select ws_private.is_teacher()));


-- Готово: перевіряємо, що функції працюють, і просимо API перечитати таблиці.
do $$ begin perform ws_private.is_teacher(), public.ws_me(); end $$;
notify pgrst, 'reload schema';

select 'Готово. Учитель: ' || string_agg(email, ', ') as "Майстерня" from public.ws_teachers;
