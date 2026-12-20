-- ============================================================================
--  PetNexa - Supabase schema, Row Level Security and starter data
--  Run this once in Supabase Dashboard -> SQL Editor -> New query -> Run.
--  It is safe to run again: tables, policies and functions are replaced.
-- ============================================================================

-- ----------------------------------------------------------------------------
--  Tables
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  name         text not null default '',
  email        text not null default '',
  phone        text not null default '',
  city         text not null default '',
  avatar       text,
  saved_alerts text[] not null default '{}',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.pets (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users (id) on delete cascade,
  public_id  text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  name       text not null,
  type       text not null default 'Dog' check (type in ('Dog', 'Cat', 'Bird', 'Rabbit', 'Other')),
  breed      text not null default '',
  gender     text not null default 'Male' check (gender in ('Male', 'Female')),
  birth_date text not null default '',
  emergency  jsonb not null default '{}'::jsonb,
  is_lost    boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pets_owner_id_idx on public.pets (owner_id);

create table if not exists public.vaccines (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users (id) on delete cascade,
  pet_id     uuid not null references public.pets (id) on delete cascade,
  name       text not null,
  due_date   text not null,
  given_date text,
  created_at timestamptz not null default now()
);
create index if not exists vaccines_owner_id_idx on public.vaccines (owner_id);
create index if not exists vaccines_pet_id_idx on public.vaccines (pet_id);

create table if not exists public.posts (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid references auth.users (id) on delete set null,
  author     text not null default '',
  text       text not null,
  tag        text not null default 'Question',
  liked_by   text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists posts_created_at_idx on public.posts (created_at desc);

create table if not exists public.post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  author_id  uuid references auth.users (id) on delete set null,
  author     text not null default '',
  text       text not null,
  created_at timestamptz not null default now()
);
create index if not exists post_comments_post_id_idx on public.post_comments (post_id);

create table if not exists public.litter_alerts (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid references auth.users (id) on delete set null,
  author     text not null default '',
  pet_type   text not null default 'Dog',
  breed      text not null default '',
  count      integer not null default 1 check (count between 1 and 20),
  city       text not null,
  created_at timestamptz not null default now()
);
create index if not exists litter_alerts_created_at_idx on public.litter_alerts (created_at desc);

-- ----------------------------------------------------------------------------
--  Keep updated_at fresh
-- ----------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists pets_touch_updated_at on public.pets;
create trigger pets_touch_updated_at
  before update on public.pets
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
--  Create a profile row automatically when someone signs up
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, phone, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'city', '')
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
--  Row Level Security
-- ----------------------------------------------------------------------------

alter table public.profiles       enable row level security;
alter table public.pets           enable row level security;
alter table public.vaccines       enable row level security;
alter table public.posts          enable row level security;
alter table public.post_comments  enable row level security;
alter table public.litter_alerts  enable row level security;

-- profiles: a person can only see and edit their own row.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- pets: owners only. The public QR page reads through get_public_pet() instead.
drop policy if exists pets_select_own on public.pets;
create policy pets_select_own on public.pets
  for select to authenticated using (owner_id = auth.uid());

drop policy if exists pets_insert_own on public.pets;
create policy pets_insert_own on public.pets
  for insert to authenticated with check (owner_id = auth.uid());

drop policy if exists pets_update_own on public.pets;
create policy pets_update_own on public.pets
  for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists pets_delete_own on public.pets;
create policy pets_delete_own on public.pets
  for delete to authenticated using (owner_id = auth.uid());

-- vaccines: owners only, and the pet must be theirs too.
drop policy if exists vaccines_select_own on public.vaccines;
create policy vaccines_select_own on public.vaccines
  for select to authenticated using (owner_id = auth.uid());

drop policy if exists vaccines_insert_own on public.vaccines;
create policy vaccines_insert_own on public.vaccines
  for insert to authenticated
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.pets p
      where p.id = pet_id and p.owner_id = auth.uid()
    )
  );

drop policy if exists vaccines_update_own on public.vaccines;
create policy vaccines_update_own on public.vaccines
  for update to authenticated
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.pets p
      where p.id = pet_id and p.owner_id = auth.uid()
    )
  );

drop policy if exists vaccines_delete_own on public.vaccines;
create policy vaccines_delete_own on public.vaccines
  for delete to authenticated using (owner_id = auth.uid());

-- community: every logged-in member can read; authors own their rows.
drop policy if exists posts_select_authenticated on public.posts;
create policy posts_select_authenticated on public.posts
  for select to authenticated using (true);

drop policy if exists posts_insert_own on public.posts;
create policy posts_insert_own on public.posts
  for insert to authenticated with check (author_id = auth.uid() and liked_by = '{}'::text[]);

drop policy if exists posts_delete_own on public.posts;
create policy posts_delete_own on public.posts
  for delete to authenticated using (author_id = auth.uid());

drop policy if exists post_comments_select_authenticated on public.post_comments;
create policy post_comments_select_authenticated on public.post_comments
  for select to authenticated using (true);

drop policy if exists post_comments_insert_own on public.post_comments;
create policy post_comments_insert_own on public.post_comments
  for insert to authenticated with check (author_id = auth.uid());

drop policy if exists post_comments_delete_own on public.post_comments;
create policy post_comments_delete_own on public.post_comments
  for delete to authenticated using (author_id = auth.uid());

drop policy if exists litter_alerts_select_authenticated on public.litter_alerts;
create policy litter_alerts_select_authenticated on public.litter_alerts
  for select to authenticated using (true);

drop policy if exists litter_alerts_insert_own on public.litter_alerts;
create policy litter_alerts_insert_own on public.litter_alerts
  for insert to authenticated with check (author_id = auth.uid());

drop policy if exists litter_alerts_delete_own on public.litter_alerts;
create policy litter_alerts_delete_own on public.litter_alerts
  for delete to authenticated using (author_id = auth.uid());

-- ----------------------------------------------------------------------------
--  Likes (a member must be able to update a post they do not own)
-- ----------------------------------------------------------------------------

create or replace function public.toggle_post_like(p_post_id uuid)
returns public.posts
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.posts;
begin
  if auth.uid() is null then
    raise exception 'Not logged in';
  end if;

  update public.posts
  set liked_by = case
    when auth.uid()::text = any (liked_by) then array_remove(liked_by, auth.uid()::text)
    else array_append(liked_by, auth.uid()::text)
  end
  where id = p_post_id
  returning * into result;

  if result.id is null then
    raise exception 'Post not found';
  end if;

  return result;
end;
$$;

revoke all on function public.toggle_post_like(uuid) from public;
grant execute on function public.toggle_post_like(uuid) to authenticated;

-- ----------------------------------------------------------------------------
--  Public collar-QR page (no login). Only safe fields are returned.
-- ----------------------------------------------------------------------------

create or replace function public.get_public_pet(p_public_id text)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'name', p.name,
    'type', p.type,
    'breed', p.breed,
    'isLost', p.is_lost,
    'emergency', coalesce(p.emergency, '{}'::jsonb),
    'ownerName', coalesce(pr.name, ''),
    'ownerPhone', coalesce(pr.phone, ''),
    'updatedAt', (extract(epoch from p.updated_at) * 1000)::bigint
  )
  from public.pets p
  left join public.profiles pr on pr.id = p.owner_id
  where p.public_id = p_public_id
  limit 1;
$$;

revoke all on function public.get_public_pet(text) from public;
grant execute on function public.get_public_pet(text) to anon, authenticated;

-- ----------------------------------------------------------------------------
--  Table privileges used by the browser (RLS still decides every row)
-- ----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles      to authenticated;
grant select, insert, update, delete on public.pets          to authenticated;
grant select, insert, update, delete on public.vaccines      to authenticated;
grant select, insert, update, delete on public.posts         to authenticated;
grant select, insert, update, delete on public.post_comments to authenticated;
grant select, insert, update, delete on public.litter_alerts to authenticated;

-- ----------------------------------------------------------------------------
--  Starter content (only when the community is still empty)
-- ----------------------------------------------------------------------------

insert into public.posts (author, text, tag, liked_by, created_at)
select *
from (values
  ('Meera R.', 'Bruno finished his DHPP booster today and was brave the whole time. Treats were involved.', 'Health', array['seed-1', 'seed-2', 'seed-3']::text[], now() - interval '3 hours'),
  ('Arun K.', 'Looking for a good groomer near Fairlands for a long-haired cat. Any recommendations?', 'Question', array['seed-1']::text[], now() - interval '9 hours'),
  ('Divya S.', 'Reminder: monsoon is the season for ticks. Check paws and ears after every walk.', 'Tips', array['seed-1', 'seed-2', 'seed-3', 'seed-4', 'seed-5']::text[], now() - interval '26 hours')
) as seed(author, text, tag, liked_by, created_at)
where not exists (select 1 from public.posts);

insert into public.post_comments (post_id, author, text, created_at)
select p.id, 'Karthik', 'Great job Bruno!', p.created_at + interval '20 minutes'
from public.posts p
where p.text like 'Bruno finished%'
  and not exists (select 1 from public.post_comments);

insert into public.litter_alerts (pet_type, breed, count, city, author, created_at)
select *
from (values
  ('Dog', 'Indie', 5, 'Salem', 'Arun K.', now() - interval '30 hours'),
  ('Cat', 'Persian', 3, 'Coimbatore', 'Divya S.', now() - interval '52 hours')
) as seed(pet_type, breed, count, city, author, created_at)
where not exists (select 1 from public.litter_alerts);
