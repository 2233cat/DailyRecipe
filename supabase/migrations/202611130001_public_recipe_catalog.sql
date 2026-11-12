drop policy if exists "recipes_select_public_anon" on public.recipes;

create policy "recipes_select_public_anon"
on public.recipes for select
to anon
using (owner_id is null and status = 'published' and visibility = 'public');

create extension if not exists pg_trgm with schema extensions;

create index if not exists recipe_translations_title_trgm_idx
on public.recipe_translations using gin (title gin_trgm_ops);

create index if not exists recipe_translations_description_trgm_idx
on public.recipe_translations using gin (description gin_trgm_ops);

create index if not exists recipe_ingredients_name_trgm_idx
on public.recipe_ingredients using gin (name gin_trgm_ops);

grant execute on function public.can_read_recipe(uuid) to anon;

drop policy if exists "recipe_translations_select_public_anon" on public.recipe_translations;

create policy "recipe_translations_select_public_anon"
on public.recipe_translations for select
to anon
using (public.can_read_recipe(recipe_id));

drop policy if exists "recipe_ingredients_select_public_anon" on public.recipe_ingredients;

create policy "recipe_ingredients_select_public_anon"
on public.recipe_ingredients for select
to anon
using (public.can_read_recipe(recipe_id));

drop policy if exists "recipe_steps_select_public_anon" on public.recipe_steps;

create policy "recipe_steps_select_public_anon"
on public.recipe_steps for select
to anon
using (public.can_read_recipe(recipe_id));

create or replace function public.search_recipe_catalog(
  p_locale text default 'zh-CN',
  p_search text default '',
  p_cuisine text default '',
  p_dish_type text default '',
  p_difficulty text default '',
  p_max_time integer default null,
  p_cursor text default null,
  p_limit integer default 20
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with request as materialized (
    select
      coalesce(nullif(btrim(p_search), ''), '') as search_text,
      coalesce(nullif(btrim(p_cuisine), ''), '') as cuisine_filter,
      coalesce(nullif(btrim(p_dish_type), ''), '') as dish_type_filter,
      coalesce(nullif(btrim(p_difficulty), ''), '') as difficulty_filter,
      least(greatest(coalesce(p_limit, 20), 1), 50) as page_limit
  ),
  ingredient_matches as materialized (
    select distinct ri.recipe_id
    from public.recipe_ingredients ri
    cross join request q
    where q.search_text <> ''
      and ri.name ilike '%' || q.search_text || '%'
  ),
  candidates as materialized (
    select r.id, r.number
    from public.recipes r
    left join public.recipe_translations t
      on t.recipe_id = r.id and t.locale = p_locale
    cross join request q
    where r.owner_id is null
      and r.status = 'published'
      and r.visibility = 'public'
      and (p_cursor is null or r.number > p_cursor)
      and (
        q.search_text = ''
        or coalesce(t.title, '') ilike '%' || q.search_text || '%'
        or coalesce(t.description, '') ilike '%' || q.search_text || '%'
        or r.id in (select recipe_id from ingredient_matches)
        or exists (
          select 1
          from unnest(r.tags) as tag
          where tag ilike '%' || q.search_text || '%'
        )
      )
      and (q.cuisine_filter = '' or r.cuisine = q.cuisine_filter)
      and (q.dish_type_filter = '' or r.dish_type = q.dish_type_filter)
      and (q.difficulty_filter = '' or r.difficulty = q.difficulty_filter)
      and (p_max_time is null or r.time_minutes <= p_max_time)
    order by r.number asc, r.id asc
    limit (
      select page_limit + 1
      from request
    )
  ),
  page as materialized (
    select id, number
    from candidates
    order by number asc, id asc
    limit (
      select page_limit
      from request
    )
  ),
  item_rows as materialized (
    select
      jsonb_build_object(
        'id', r.id,
        'number', r.number,
        'tags', r.tags,
        'time_minutes', r.time_minutes,
        'servings', r.servings,
        'collection', r.collection,
        'image_url', r.image_url,
        'cuisine', r.cuisine,
        'dish_type', r.dish_type,
        'difficulty', r.difficulty,
        'recipe_translations', case
          when t.recipe_id is null then '[]'::jsonb
          else jsonb_build_array(
            jsonb_build_object(
              'locale', t.locale,
              'title', t.title,
              'subtitle', t.subtitle,
              'description', t.description,
              'ingredient_lines', t.ingredient_lines,
              'step_lines', t.step_lines,
              'status', t.status
            )
          )
        end,
        'recipe_ingredients', coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', ri.id,
                'name', ri.name,
                'amount', ri.amount,
                'unit', ri.unit,
                'raw_text', ri.raw_text,
                'is_optional', ri.is_optional,
                'position', ri.position
              )
              order by ri.position asc, ri.id asc
            )
            from public.recipe_ingredients ri
            where ri.recipe_id = r.id
          ),
          '[]'::jsonb
        ),
        'recipe_steps', coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', rs.id,
                'step_order', rs.step_order,
                'instruction', rs.instruction
              )
              order by rs.step_order asc, rs.id asc
            )
            from public.recipe_steps rs
            where rs.recipe_id = r.id
          ),
          '[]'::jsonb
        )
      ) as item,
      r.number,
      r.id
    from page p
    join public.recipes r on r.id = p.id
    left join public.recipe_translations t
      on t.recipe_id = r.id and t.locale = p_locale
  )
  select jsonb_build_object(
    'items', coalesce(
      (
        select jsonb_agg(item order by number asc, id asc)
        from item_rows
      ),
      '[]'::jsonb
    ),
    'nextCursor', (
      select number
      from page
      order by number desc, id desc
      limit 1
    ),
    'hasMore', (
      select count(*) > (select page_limit from request)
      from candidates
    )
  );
$$;

revoke all on function public.search_recipe_catalog(
  text,
  text,
  text,
  text,
  text,
  integer,
  text,
  integer
) from public;

grant execute on function public.search_recipe_catalog(
  text,
  text,
  text,
  text,
  text,
  integer,
  text,
  integer
) to anon, authenticated;
