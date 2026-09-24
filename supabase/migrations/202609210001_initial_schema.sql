begin;

create extension if not exists pgcrypto;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  locale text not null default 'zh-CN' check (locale in ('zh-CN', 'en')),
  theme text not null default 'black-gold' check (theme in ('black-gold', 'blue')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
on public.profiles for select
to authenticated
using (id = auth.uid());

create policy "profiles_update_own"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)),
    case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'zh-CN' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  name_zh text not null,
  name_en text not null,
  aliases text[] not null default '{}',
  category text not null,
  default_unit text not null,
  default_storage text not null check (default_storage in ('ambient', 'refrigerated', 'frozen')),
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index ingredients_name_zh_unique on public.ingredients (lower(name_zh));
create unique index ingredients_name_en_unique on public.ingredients (lower(name_en));
create index ingredients_aliases_gin on public.ingredients using gin (aliases);

alter table public.ingredients enable row level security;

create policy "ingredients_read_authenticated"
on public.ingredients for select
to authenticated
using (true);

create trigger ingredients_touch_updated_at
before update on public.ingredients
for each row execute function public.touch_updated_at();

create table public.expiry_rules (
  id uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references public.ingredients(id) on delete cascade,
  storage_method text not null check (storage_method in ('ambient', 'refrigerated', 'frozen')),
  container_state text not null check (container_state in ('sealed', 'opened')),
  shelf_life_days integer not null check (shelf_life_days between 1 and 3650),
  source text not null,
  version text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ingredient_id, storage_method, container_state, version)
);

create index expiry_rules_lookup_idx
on public.expiry_rules (ingredient_id, storage_method, container_state)
where is_active;

alter table public.expiry_rules enable row level security;

create policy "expiry_rules_read_authenticated"
on public.expiry_rules for select
to authenticated
using (true);

create trigger expiry_rules_touch_updated_at
before update on public.expiry_rules
for each row execute function public.touch_updated_at();

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade,
  number text not null,
  source_locale text not null default 'zh-CN' check (source_locale in ('zh-CN', 'en')),
  tags text[] not null default '{}',
  time_minutes integer not null check (time_minutes > 0),
  servings integer not null check (servings > 0),
  collection text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  cuisine text,
  dish_type text,
  difficulty text check (difficulty in ('easy', 'medium', 'hard')),
  image_url text,
  source_url text,
  license text,
  attribution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (number),
  check (owner_id is not null or (status = 'published' and visibility = 'public'))
);

create index recipes_owner_idx on public.recipes (owner_id);
create index recipes_published_idx on public.recipes (status, visibility) where status = 'published';
create index recipes_tags_gin on public.recipes using gin (tags);

alter table public.recipes enable row level security;

create policy "recipes_select_visible"
on public.recipes for select
to authenticated
using (
  owner_id = auth.uid()
  or (owner_id is null and status = 'published' and visibility = 'public')
);

create policy "recipes_insert_own"
on public.recipes for insert
to authenticated
with check (owner_id = auth.uid());

create policy "recipes_update_own"
on public.recipes for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create policy "recipes_delete_own"
on public.recipes for delete
to authenticated
using (owner_id = auth.uid());

create trigger recipes_touch_updated_at
before update on public.recipes
for each row execute function public.touch_updated_at();

create or replace function public.can_read_recipe(recipe_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.recipes r
    where r.id = recipe_uuid
      and (
        r.owner_id = auth.uid()
        or (r.owner_id is null and r.status = 'published' and r.visibility = 'public')
      )
  );
$$;

create or replace function public.can_manage_recipe(recipe_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.recipes r
    where r.id = recipe_uuid and r.owner_id = auth.uid()
  );
$$;

revoke all on function public.can_read_recipe(uuid) from public;
revoke all on function public.can_manage_recipe(uuid) from public;
grant execute on function public.can_read_recipe(uuid) to authenticated;
grant execute on function public.can_manage_recipe(uuid) to authenticated;

create table public.recipe_translations (
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  locale text not null check (locale in ('zh-CN', 'en')),
  title text not null,
  subtitle text,
  description text,
  ingredient_lines text[] not null default '{}',
  step_lines text[] not null default '{}',
  status text not null default 'source' check (status in ('source', 'machine', 'reviewed')),
  provider text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  translated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (recipe_id, locale)
);

alter table public.recipe_translations enable row level security;

create policy "recipe_translations_select_visible"
on public.recipe_translations for select
to authenticated
using (public.can_read_recipe(recipe_id));

create policy "recipe_translations_insert_manageable"
on public.recipe_translations for insert
to authenticated
with check (public.can_manage_recipe(recipe_id));

create policy "recipe_translations_update_manageable"
on public.recipe_translations for update
to authenticated
using (public.can_manage_recipe(recipe_id))
with check (public.can_manage_recipe(recipe_id));

create policy "recipe_translations_delete_manageable"
on public.recipe_translations for delete
to authenticated
using (public.can_manage_recipe(recipe_id));

create trigger recipe_translations_touch_updated_at
before update on public.recipe_translations
for each row execute function public.touch_updated_at();

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  ingredient_id uuid references public.ingredients(id) on delete set null,
  name text not null,
  amount numeric,
  unit text,
  raw_text text,
  is_optional boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index recipe_ingredients_recipe_idx on public.recipe_ingredients (recipe_id, position);

alter table public.recipe_ingredients enable row level security;

create policy "recipe_ingredients_select_visible"
on public.recipe_ingredients for select
to authenticated
using (public.can_read_recipe(recipe_id));

create policy "recipe_ingredients_write_manageable"
on public.recipe_ingredients for all
to authenticated
using (public.can_manage_recipe(recipe_id))
with check (public.can_manage_recipe(recipe_id));

create trigger recipe_ingredients_touch_updated_at
before update on public.recipe_ingredients
for each row execute function public.touch_updated_at();

create table public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  step_order integer not null check (step_order > 0),
  instruction text not null,
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  image_object_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (recipe_id, step_order)
);

create index recipe_steps_recipe_idx on public.recipe_steps (recipe_id, step_order);

alter table public.recipe_steps enable row level security;

create policy "recipe_steps_select_visible"
on public.recipe_steps for select
to authenticated
using (public.can_read_recipe(recipe_id));

create policy "recipe_steps_write_manageable"
on public.recipe_steps for all
to authenticated
using (public.can_manage_recipe(recipe_id))
with check (public.can_manage_recipe(recipe_id));

create trigger recipe_steps_touch_updated_at
before update on public.recipe_steps
for each row execute function public.touch_updated_at();

create table public.user_recipe_states (
  user_id uuid not null references public.profiles(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  is_favorite boolean not null default false,
  cook_count integer not null default 0 check (cook_count >= 0),
  rating integer check (rating is null or rating between 1 and 5),
  last_cooked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

alter table public.user_recipe_states enable row level security;

create policy "user_recipe_states_own"
on public.user_recipe_states for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid() and public.can_read_recipe(recipe_id));

create trigger user_recipe_states_touch_updated_at
before update on public.user_recipe_states
for each row execute function public.touch_updated_at();

create table public.pantry_lots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  ingredient_id uuid not null references public.ingredients(id),
  quantity numeric not null check (quantity > 0),
  unit text not null,
  storage_method text not null check (storage_method in ('ambient', 'refrigerated', 'frozen')),
  purchased_on date not null,
  opened_on date,
  printed_expiry_date date,
  actual_expiry_date date not null,
  expiry_source text not null check (expiry_source in ('printed', 'rule_estimated', 'user', 'unknown')),
  expiry_date_type text not null check (expiry_date_type in ('production', 'best_before', 'use_by', 'unknown')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (opened_on is null or opened_on >= purchased_on),
  check (actual_expiry_date >= purchased_on)
);

create index pantry_lots_user_expiry_idx on public.pantry_lots (user_id, actual_expiry_date);
create index pantry_lots_ingredient_idx on public.pantry_lots (ingredient_id);

alter table public.pantry_lots enable row level security;

create policy "pantry_lots_own"
on public.pantry_lots for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create trigger pantry_lots_touch_updated_at
before update on public.pantry_lots
for each row execute function public.touch_updated_at();

create table public.pantry_import_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'draft' check (
    status in ('draft', 'uploading', 'analyzing', 'ready', 'confirmed', 'failed')
  ),
  image_object_keys text[] not null default '{}',
  model_provider text,
  model_name text,
  model_version text,
  error_message text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pantry_import_sessions_user_idx
on public.pantry_import_sessions (user_id, created_at desc);

alter table public.pantry_import_sessions enable row level security;

create policy "pantry_import_sessions_own"
on public.pantry_import_sessions for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create trigger pantry_import_sessions_touch_updated_at
before update on public.pantry_import_sessions
for each row execute function public.touch_updated_at();

create table public.pantry_import_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.pantry_import_sessions(id) on delete cascade,
  raw_name text not null,
  ingredient_hint text,
  ingredient_id uuid references public.ingredients(id) on delete set null,
  quantity numeric check (quantity is null or quantity > 0),
  unit text,
  net_content text,
  storage_hint text check (storage_hint is null or storage_hint in ('ambient', 'refrigerated', 'frozen')),
  production_date date,
  extracted_expiry_date date,
  shelf_life_text text,
  date_type text not null default 'unknown' check (date_type in ('production', 'best_before', 'use_by', 'unknown')),
  confidence numeric(4, 3) not null check (confidence between 0 and 1),
  needs_review boolean not null default true,
  review_reasons text[] not null default '{}',
  bounding_box jsonb check (bounding_box is null or jsonb_typeof(bounding_box) = 'object'),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pantry_import_items_session_idx
on public.pantry_import_items (session_id, created_at);

alter table public.pantry_import_items enable row level security;

create policy "pantry_import_items_select_own"
on public.pantry_import_items for select
to authenticated
using (
  exists (
    select 1
    from public.pantry_import_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
);

create policy "pantry_import_items_insert_own"
on public.pantry_import_items for insert
to authenticated
with check (
  exists (
    select 1
    from public.pantry_import_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
);

create policy "pantry_import_items_update_own"
on public.pantry_import_items for update
to authenticated
using (
  exists (
    select 1
    from public.pantry_import_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.pantry_import_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
);

create policy "pantry_import_items_delete_own"
on public.pantry_import_items for delete
to authenticated
using (
  exists (
    select 1
    from public.pantry_import_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
);

create trigger pantry_import_items_touch_updated_at
before update on public.pantry_import_items
for each row execute function public.touch_updated_at();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pantry-imports',
  'pantry-imports',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "pantry_import_images_select_own" on storage.objects;
create policy "pantry_import_images_select_own"
on storage.objects for select
to authenticated
using (
  bucket_id = 'pantry-imports'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "pantry_import_images_insert_own" on storage.objects;
create policy "pantry_import_images_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'pantry-imports'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "pantry_import_images_update_own" on storage.objects;
create policy "pantry_import_images_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'pantry-imports'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'pantry-imports'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "pantry_import_images_delete_own" on storage.objects;
create policy "pantry_import_images_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'pantry-imports'
  and (storage.foldername(name))[1] = auth.uid()::text
);

commit;

