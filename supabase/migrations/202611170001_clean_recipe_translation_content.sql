create or replace function public.apply_recipe_translation_cleanup(p_updates jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer;
begin
  update public.recipe_translations as translation
  set
    title = updates.title,
    step_lines = updates.step_lines
  from (
    select
      item.recipe_id::uuid as recipe_id,
      item.locale,
      item.title,
      array(
        select jsonb_array_elements_text(item.step_lines)
      ) as step_lines
    from jsonb_to_recordset(p_updates) as item(
      recipe_id text,
      locale text,
      title text,
      step_lines jsonb
    )
  ) as updates
  where translation.recipe_id = updates.recipe_id
    and translation.locale = updates.locale;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

revoke all on function public.apply_recipe_translation_cleanup(jsonb) from public;
revoke all on function public.apply_recipe_translation_cleanup(jsonb) from anon;
revoke all on function public.apply_recipe_translation_cleanup(jsonb) from authenticated;
grant execute on function public.apply_recipe_translation_cleanup(jsonb) to service_role;
