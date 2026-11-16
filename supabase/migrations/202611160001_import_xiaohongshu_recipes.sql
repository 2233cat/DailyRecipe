create or replace function public.create_imported_recipe(p_payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_recipe_id uuid;
  v_recipe_number text;
  v_title text := nullif(btrim(p_payload ->> 'title'), '');
  v_ingredients jsonb := coalesce(p_payload -> 'ingredients', '[]'::jsonb);
  v_steps jsonb := coalesce(p_payload -> 'steps', '[]'::jsonb);
  v_tags text[];
  v_ingredient_lines text[];
  v_step_lines text[];
  v_index integer;
  v_ingredient jsonb;
  v_instruction text;
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;
  if v_title is null then
    raise exception 'Recipe title is required';
  end if;
  if jsonb_typeof(v_ingredients) <> 'array' or jsonb_array_length(v_ingredients) = 0 then
    raise exception 'Recipe ingredients are required';
  end if;
  if jsonb_typeof(v_steps) <> 'array' or jsonb_array_length(v_steps) = 0 then
    raise exception 'Recipe steps are required';
  end if;

  select coalesce(array_agg(nullif(btrim(value), '')), '{}')
  into v_tags
  from jsonb_array_elements_text(coalesce(p_payload -> 'tags', '[]'::jsonb)) as value;

  select coalesce(array_agg(nullif(btrim(item ->> 'name'), '')), '{}')
  into v_ingredient_lines
  from jsonb_array_elements(v_ingredients) as item;

  select coalesce(array_agg(nullif(btrim(value), '')), '{}')
  into v_step_lines
  from jsonb_array_elements_text(v_steps) as value;

  v_recipe_number :=
    'A-XHS-' || to_char(now(), 'YYMMDDHH24MISS') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.recipes (
    owner_id,
    number,
    source_locale,
    tags,
    time_minutes,
    servings,
    collection,
    status,
    visibility,
    cuisine,
    dish_type,
    difficulty,
    image_url,
    source_url,
    license,
    attribution
  )
  values (
    v_user_id,
    v_recipe_number,
    'zh-CN',
    v_tags,
    greatest(1, least(coalesce((p_payload ->> 'timeMinutes')::integer, 30), 600)),
    greatest(1, least(coalesce((p_payload ->> 'servings')::integer, 2), 20)),
    '小红书 · 私人食谱',
    'published',
    'private',
    nullif(btrim(p_payload ->> 'cuisine'), ''),
    nullif(btrim(p_payload ->> 'dishType'), ''),
    case
      when p_payload ->> 'difficulty' in ('easy', 'medium', 'hard')
        then p_payload ->> 'difficulty'
      else 'easy'
    end,
    nullif(btrim(p_payload ->> 'imageUrl'), ''),
    nullif(btrim(p_payload ->> 'sourceUrl'), ''),
    'user-provided-private-import',
    nullif(btrim(p_payload ->> 'attribution'), '')
  )
  returning id into v_recipe_id;

  insert into public.recipe_translations (
    recipe_id,
    locale,
    title,
    subtitle,
    description,
    ingredient_lines,
    step_lines,
    status,
    provider
  )
  values (
    v_recipe_id,
    'zh-CN',
    v_title,
    nullif(btrim(p_payload ->> 'subtitle'), ''),
    nullif(btrim(p_payload ->> 'description'), ''),
    v_ingredient_lines,
    v_step_lines,
    'source',
    'xiaohongshu-deepseek'
  );

  for v_index in 0..jsonb_array_length(v_ingredients) - 1 loop
    v_ingredient := v_ingredients -> v_index;
    insert into public.recipe_ingredients (
      recipe_id,
      name,
      amount,
      unit,
      raw_text,
      is_optional,
      position
    )
    values (
      v_recipe_id,
      btrim(v_ingredient ->> 'name'),
      null,
      nullif(btrim(v_ingredient ->> 'amount'), ''),
      concat_ws(' ', nullif(btrim(v_ingredient ->> 'name'), ''), nullif(btrim(v_ingredient ->> 'amount'), '')),
      false,
      v_index
    );
  end loop;

  for v_index in 0..jsonb_array_length(v_steps) - 1 loop
    v_instruction := nullif(btrim(v_steps ->> v_index), '');
    if v_instruction is not null then
      insert into public.recipe_steps (recipe_id, step_order, instruction)
      values (v_recipe_id, v_index + 1, v_instruction);
    end if;
  end loop;

  return v_recipe_id;
end;
$$;

revoke all on function public.create_imported_recipe(jsonb) from public;
grant execute on function public.create_imported_recipe(jsonb) to authenticated;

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
    where (
        (r.owner_id is null and r.status = 'published' and r.visibility = 'public')
        or (r.owner_id = auth.uid() and r.status <> 'archived')
      )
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
