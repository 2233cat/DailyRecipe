create table public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  reminder_enabled boolean not null default true,
  days_before integer not null default 2 check (days_before between 0 and 30),
  reminder_time time not null default '09:00',
  timezone_offset_minutes integer not null default 480 check (timezone_offset_minutes between -720 and 840),
  channel text not null default 'in_app' check (channel in ('in_app', 'android_fcm')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;

create policy "notification_preferences_own"
on public.notification_preferences for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create trigger notification_preferences_touch_updated_at
before update on public.notification_preferences
for each row execute function public.touch_updated_at();

create table public.reminder_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  pantry_lot_id uuid not null references public.pantry_lots(id) on delete cascade,
  idempotency_key text not null,
  scheduled_for timestamptz not null,
  status text not null default 'pending' check (
    status in ('pending', 'processing', 'sent', 'failed', 'cancelled')
  ),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 3 check (max_attempts > 0),
  last_error text,
  claimed_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index reminder_jobs_due_idx
on public.reminder_jobs (scheduled_for)
where status = 'pending';

create index reminder_jobs_user_idx
on public.reminder_jobs (user_id, scheduled_for);

alter table public.reminder_jobs enable row level security;

create policy "reminder_jobs_own"
on public.reminder_jobs for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create trigger reminder_jobs_touch_updated_at
before update on public.reminder_jobs
for each row execute function public.touch_updated_at();

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  scheduled_for timestamptz not null,
  delivered_at timestamptz,
  read_at timestamptz,
  idempotency_key text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index notifications_user_created_idx
on public.notifications (user_id, created_at desc);

create index notifications_unread_idx
on public.notifications (user_id)
where read_at is null;

alter table public.notifications enable row level security;

create policy "notifications_own"
on public.notifications for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create or replace function public.process_due_reminders()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required';
  end if;

  with due_jobs as (
    update public.reminder_jobs
    set
      status = 'processing',
      attempts = attempts + 1,
      claimed_at = now(),
      updated_at = now()
    where user_id = auth.uid()
      and status = 'pending'
      and scheduled_for <= now()
      and attempts < max_attempts
    returning *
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
      due_jobs.user_id,
      'pantry_expiry',
      coalesce(ingredients.name_zh, '食材') || ' 临期提醒',
      coalesce(ingredients.name_zh, '食材') || ' 将于 ' || pantry_lots.actual_expiry_date || ' 到期',
      due_jobs.scheduled_for,
      now(),
      'notification:' || due_jobs.idempotency_key,
      jsonb_build_object(
        'pantryLotId', due_jobs.pantry_lot_id,
        'expiryDate', pantry_lots.actual_expiry_date,
        'ingredientId', pantry_lots.ingredient_id
      )
    from due_jobs
    join public.pantry_lots on pantry_lots.id = due_jobs.pantry_lot_id
    left join public.ingredients on ingredients.id = pantry_lots.ingredient_id
    on conflict (user_id, idempotency_key) do nothing
    returning id
  )
  select count(*) into inserted_count from inserted;

  update public.reminder_jobs
  set status = 'sent', sent_at = now(), updated_at = now()
  where user_id = auth.uid()
    and status = 'processing'
    and scheduled_for <= now();

  return inserted_count;
end;
$$;

revoke all on function public.process_due_reminders() from public;
grant execute on function public.process_due_reminders() to authenticated;