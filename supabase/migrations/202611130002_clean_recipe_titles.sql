create or replace function public.clean_recipe_title(input text)
returns text
language plpgsql
immutable
as $$
declare
  result text;
  prefix text;
  changed boolean;
  prefixes constant text[] := array[
    '手把手教你做',
    '手把手教你',
    '一看就会',
    '新手也能做',
    '新手友好',
    '好吃到没朋友',
    '下饭神器',
    '超级下饭',
    '超下饭',
    '太下饭',
    '巨下饭',
    '超简单省事',
    '超简单',
    '十分钟搞定',
    '简单易做',
    '零失败',
    '妈妈牌',
    '奶奶牌',
    '外婆牌',
    '老爸牌',
    '懒人版',
    '懒人',
    '快手',
    '快速',
    '秘制',
    '私房',
    '招牌',
    '经典',
    '正宗',
    '地道',
    '网红',
    '爆款',
    '家常版',
    '家常',
    '自制',
    '健康',
    '低脂',
    '减脂',
    '营养',
    '美味',
    '香喷喷',
    '香气四溢',
    '酸甜可口',
    '百吃不厌',
    '酸辣过瘾',
    '超解馋',
    '超浓郁',
    '超好吃',
    '初春必备',
    '夏日必备',
    '冬日必备',
    '秋冬滋补',
    '不上火的',
    '无敌',
    '省事'
  ];
begin
  if input is null or btrim(input) = '' then
    return input;
  end if;

  result := btrim(regexp_replace(input, '\s+', ' ', 'g'));
  result := regexp_replace(result, '#[^#]{1,40}#', ' ', 'g');
  result := regexp_replace(result, '[（(][^）)]{0,24}[）)]', '', 'g');
  result := regexp_replace(result, '^【[^】]{1,24}】\s*', '');
  result := regexp_replace(result, '^\[[^\]]{1,24}\]\s*', '');
  result := regexp_replace(result, '\s*[|｜]\s*.*$', '');
  result := regexp_replace(result, '^[^：:]{1,18}[：:]\s*', '');
  result := regexp_replace(result, '^.*?(这碗|这道|这份|这盘|这款)\s*', '');
  result := regexp_replace(
    result,
    '\s+(好吃到.*|太香了.*|香到.*|做法(大全)?|教程|一学就会.*|赶紧收藏.*)$',
    ''
  );
  result := btrim(result);
  result := btrim(result, ' ，,。！!？?~～—');

  changed := true;
  while changed loop
    changed := false;
    foreach prefix in array prefixes loop
      if starts_with(result, prefix) and char_length(result) > char_length(prefix) + 1 then
        result := btrim(regexp_replace(substr(result, char_length(prefix) + 1), '^[\s·:：-]+', ''));
        changed := true;
        exit;
      end if;
    end loop;
  end loop;

  return coalesce(nullif(btrim(result, ' ，,。！!？?~～—'), ''), input);
end;
$$;

update public.recipe_translations
set title = public.clean_recipe_title(title)
where locale = 'zh-CN'
  and title <> public.clean_recipe_title(title);
