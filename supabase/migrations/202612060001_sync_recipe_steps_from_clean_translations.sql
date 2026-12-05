drop function if exists public.sync_recipe_steps_from_translations();

create or replace function public.sync_recipe_steps_from_translations(p_limit integer default 100)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer;
begin
  delete from public.recipe_steps as step
  where not exists (
      select 1
      from public.recipe_translations as translation
      where translation.recipe_id = step.recipe_id
        and translation.locale = 'zh-CN'
        and cardinality(translation.step_lines) > 0
    )
    and (
      btrim(step.instruction) in ('成品图', '成品')
      or step.instruction ~ '^成品图[，,。.!！?\s]'
      or step.instruction ~ '^只剩下成品图'
    );

  with raw_steps as (
    select
      recipe_id,
      array_agg(instruction order by step_order, id) as instructions
    from public.recipe_steps
    group by recipe_id
  ),
  candidates as materialized (
    select
      translation.recipe_id,
      translation.step_lines
    from public.recipe_translations as translation
    join raw_steps on raw_steps.recipe_id = translation.recipe_id
    where translation.locale = 'zh-CN'
      and cardinality(translation.step_lines) > 0
      and raw_steps.instructions is distinct from translation.step_lines
    order by translation.recipe_id
    limit greatest(1, least(coalesce(p_limit, 100), 500))
  ),
  deleted as (
    delete from public.recipe_steps as step
    using candidates
    where step.recipe_id = candidates.recipe_id
    returning step.recipe_id
  ),
  inserted as (
    insert into public.recipe_steps (recipe_id, step_order, instruction)
    select
      candidates.recipe_id,
      line.ordinality::integer,
      line.instruction
    from candidates
    cross join lateral unnest(candidates.step_lines) with ordinality
      as line(instruction, ordinality)
    returning recipe_id
  )
  select count(distinct recipe_id)
  into updated_count
  from deleted;

  return updated_count;
end;
$$;

revoke all on function public.sync_recipe_steps_from_translations(integer) from public;
revoke all on function public.sync_recipe_steps_from_translations(integer) from anon;
revoke all on function public.sync_recipe_steps_from_translations(integer) from authenticated;
grant execute on function public.sync_recipe_steps_from_translations(integer) to service_role;
