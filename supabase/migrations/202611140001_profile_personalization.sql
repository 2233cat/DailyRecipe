alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists taste_preferences text[] not null default '{}',
  add column if not exists dietary_restrictions text[] not null default '{}',
  add column if not exists fat_loss_mode boolean not null default false;

drop policy if exists "profiles_insert_own" on public.profiles;

create policy "profiles_insert_own"
on public.profiles for insert
to authenticated
with check (id = auth.uid());

update public.profiles as profile
set display_name = account.email
from auth.users as account
where profile.id = account.id
  and (
    profile.display_name is null
    or profile.display_name = split_part(account.email, '@', 1)
  );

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
    coalesce(new.raw_user_meta_data ->> 'display_name', new.email),
    case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'zh-CN' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
