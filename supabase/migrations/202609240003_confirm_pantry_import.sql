create or replace function public.confirm_pantry_import(
  p_session_id uuid,
  p_items jsonb
)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  item jsonb;
  inserted_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required';
  end if;

  if not exists (
    select 1
    from public.pantry_import_sessions
    where id = p_session_id and user_id = auth.uid()
  ) then
    raise exception 'Import session not found';
  end if;

  for item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.pantry_lots (
      user_id,
      ingredient_id,
      quantity,
      unit,
      storage_method,
      purchased_on,
      opened_on,
      printed_expiry_date,
      actual_expiry_date,
      expiry_source,
      expiry_date_type,
      notes
    )
    values (
      auth.uid(),
      (item ->> 'ingredientId')::uuid,
      (item ->> 'quantity')::numeric,
      item ->> 'unit',
      item ->> 'storageMethod',
      (item ->> 'purchasedOn')::date,
      nullif(item ->> 'openedOn', '')::date,
      nullif(item ->> 'printedExpiryDate', '')::date,
      (item ->> 'actualExpiryDate')::date,
      coalesce(item ->> 'expirySource', 'rule_estimated'),
      coalesce(item ->> 'expiryDateType', 'use_by'),
      nullif(item ->> 'notes', '')
    );

    if item ? 'importItemId' then
      update public.pantry_import_items
      set status = 'confirmed', updated_at = now()
      where id = (item ->> 'importItemId')::uuid
        and session_id = p_session_id;
    end if;

    inserted_count := inserted_count + 1;
  end loop;

  update public.pantry_import_sessions
  set status = 'confirmed', updated_at = now()
  where id = p_session_id and user_id = auth.uid();

  return inserted_count;
end;
$$;

revoke all on function public.confirm_pantry_import(uuid, jsonb) from public;
grant execute on function public.confirm_pantry_import(uuid, jsonb) to authenticated;