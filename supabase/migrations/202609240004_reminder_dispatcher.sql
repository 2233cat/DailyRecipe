create table public.device_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null unique,
  platform text not null default 'android' check (platform in ('android')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index device_tokens_user_idx on public.device_tokens (user_id, platform);

alter table public.device_tokens enable row level security;

create policy "device_tokens_own"
on public.device_tokens for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create trigger device_tokens_touch_updated_at
before update on public.device_tokens
for each row execute function public.touch_updated_at();

create or replace function public.process_due_reminders_all(p_limit integer default 100)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  payload jsonb;
begin
  with due_jobs as (
    select id
    from public.reminder_jobs
    where status = 'pending'
      and scheduled_for <= now()
      and attempts < max_attempts
    order by scheduled_for
    limit greatest(1, least(p_limit, 500))
    for update skip locked
  ),
  claimed as (
    update public.reminder_jobs jobs
    set
      status = 'processing',
      attempts = jobs.attempts + 1,
      claimed_at = now(),
      updated_at = now()
    from due_jobs
    where jobs.id = due_jobs.id
    returning jobs.id, jobs.user_id, jobs.pantry_lot_id, jobs.idempotency_key, jobs.scheduled_for
  ),
  inserted as (
    insert into public.notifications (
      user_id,
      type,
      title,
      body,
      scheduled_for,
      delivered_at,
      idempotency_key,
      metadata
    )
    select
      claimed.user_id,
      'pantry_expiry',
      coalesce(ingredients.name_zh, '食材') || ' 临期提醒',
      coalesce(ingredients.name_zh, '食材') || ' 将于 ' || pantry_lots.actual_expiry_date || ' 到期',
      claimed.scheduled_for,
      now(),
      'notification:' || claimed.idempotency_key,
      jsonb_build_object(
        'pantryLotId', claimed.pantry_lot_id,
        'expiryDate', pantry_lots.actual_expiry_date,
        'ingredientId', pantry_lots.ingredient_id
      )
    from claimed
    join public.pantry_lots on pantry_lots.id = claimed.pantry_lot_id
    left join public.ingredients on ingredients.id = pantry_lots.ingredient_id
    on conflict (user_id, idempotency_key) do nothing
    returning id, user_id, title, body, metadata
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'notificationId', inserted.id,
        'userId', inserted.user_id,
        'title', inserted.title,
        'body', inserted.body,
        'metadata', inserted.metadata,
        'tokens', coalesce(
          (
            select jsonb_agg(device_tokens.token)
            from public.device_tokens
            where device_tokens.user_id = inserted.user_id
              and device_tokens.platform = 'android'
          ),
          '[]'::jsonb
        )
      )
    ),
    '[]'::jsonb
  )
  into payload
  from inserted;

  update public.reminder_jobs
  set status = 'sent', sent_at = now(), updated_at = now()
  where status = 'processing'
    and scheduled_for <= now();

  return coalesce(payload, '[]'::jsonb);
end;
$$;

revoke all on function public.process_due_reminders_all(integer) from public;
grant execute on function public.process_due_reminders_all(integer) to service_role;