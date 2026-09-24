insert into public.ingredients (
  id, name_zh, name_en, aliases, category, default_unit, default_storage, source
)
values
  (
    '10000000-0000-4000-8000-000000000001',
    '牛奶', 'Milk', array['纯牛奶', '鲜奶'], '乳制品', '盒', 'refrigerated', 'cookcook-default'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    '鸡蛋', 'Egg', array['蛋', '鸡蛋'], '蛋类', '枚', 'refrigerated', 'cookcook-default'
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    '菠菜', 'Spinach', array['菠菜叶'], '蔬菜', '克', 'refrigerated', 'cookcook-default'
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    '牛肉', 'Beef', array['生牛肉', '牛里脊'], '肉类', '克', 'refrigerated', 'cookcook-default'
  ),
  (
    '10000000-0000-4000-8000-000000000005',
    '北豆腐', 'Firm tofu', array['豆腐', '老豆腐'], '豆制品', '克', 'refrigerated', 'cookcook-default'
  )
on conflict (id) do update
set
  name_zh = excluded.name_zh,
  name_en = excluded.name_en,
  aliases = excluded.aliases,
  category = excluded.category,
  default_unit = excluded.default_unit,
  default_storage = excluded.default_storage,
  source = excluded.source;

insert into public.expiry_rules (
  id, ingredient_id, storage_method, container_state, shelf_life_days, source, version, is_active
)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'refrigerated', 'sealed', 7, 'cookcook-default', '1.0.0', true),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'refrigerated', 'opened', 3, 'cookcook-default', '1.0.0', true),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'refrigerated', 'sealed', 30, 'cookcook-default', '1.0.0', true),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000003', 'refrigerated', 'sealed', 5, 'cookcook-default', '1.0.0', true),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000003', 'refrigerated', 'opened', 2, 'cookcook-default', '1.0.0', true),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000004', 'refrigerated', 'sealed', 3, 'cookcook-default', '1.0.0', true),
  ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000004', 'refrigerated', 'opened', 1, 'cookcook-default', '1.0.0', true),
  ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000004', 'frozen', 'sealed', 90, 'cookcook-default', '1.0.0', true),
  ('20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000005', 'refrigerated', 'sealed', 7, 'cookcook-default', '1.0.0', true),
  ('20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000005', 'refrigerated', 'opened', 2, 'cookcook-default', '1.0.0', true)
on conflict (id) do update
set
  ingredient_id = excluded.ingredient_id,
  storage_method = excluded.storage_method,
  container_state = excluded.container_state,
  shelf_life_days = excluded.shelf_life_days,
  source = excluded.source,
  version = excluded.version,
  is_active = excluded.is_active;


insert into public.recipes (
  id, owner_id, number, source_locale, tags, time_minutes, servings, collection, status, visibility
)
values
  ('30000000-0000-4000-8000-000000000001', null, 'No. 07', 'zh-CN', array['法式主菜', '高蛋白', '30分钟'], 30, 2, 'CookCook · Private recipe collection', 'published', 'public'),
  ('30000000-0000-4000-8000-000000000002', null, 'No. 12', 'zh-CN', array['高蛋白', '平底锅', '25分钟'], 25, 2, 'CookCook · Weeknight recipes', 'published', 'public'),
  ('30000000-0000-4000-8000-000000000003', null, 'No. 18', 'zh-CN', array['日式主菜', '烤箱', '35分钟'], 35, 2, 'CookCook · East Asian kitchen', 'published', 'public'),
  ('30000000-0000-4000-8000-000000000004', null, 'No. 23', 'zh-CN', array['素食', '一锅完成', '20分钟'], 20, 2, 'CookCook · Vegetarian table', 'published', 'public'),
  ('30000000-0000-4000-8000-000000000005', null, 'No. 31', 'zh-CN', array['家常菜', '高蛋白', '一锅完成'], 25, 2, 'CookCook · Everyday bowls', 'published', 'public')
on conflict (id) do update
set
  owner_id = excluded.owner_id,
  number = excluded.number,
  source_locale = excluded.source_locale,
  tags = excluded.tags,
  time_minutes = excluded.time_minutes,
  servings = excluded.servings,
  collection = excluded.collection,
  status = excluded.status,
  visibility = excluded.visibility,
  updated_at = now();

insert into public.recipe_translations (
  recipe_id, locale, title, subtitle, description, ingredient_lines, step_lines, status
)
values
  (
    '30000000-0000-4000-8000-000000000001', 'zh-CN', '香煎牛肝', '配无花果与黑莓',
    '牛肝外层焦香、内部柔嫩，用无花果和黑莓平衡油脂与酸度。',
    array['牛肝', '黄油', '无花果', '迷迭香', '黑莓', '海盐与黑胡椒'],
    array[
      '牛肝室温回温后吸干水分，以海盐和黑胡椒轻轻调味。',
      '无花果切半，黑莓轻压出汁，备用。',
      '平底锅烧热，放入黄油与迷迭香，牛肝两面各煎约一分钟。',
      '静置两分钟，与无花果、黑莓一同装盘，淋上锅中黄油汁。'
    ], 'source'
  ),
  (
    '30000000-0000-4000-8000-000000000001', 'en', 'Pan-Seared Liver', 'With Figs and Blackberries',
    'Crisp outside and tender inside, balanced with fruit and bright acidity.',
    array['Liver', 'Butter', 'Figs', 'Rosemary', 'Blackberries', 'Sea salt and black pepper'],
    array[
      'Temper the liver, pat it dry, and season lightly with sea salt and black pepper.',
      'Halve the figs and lightly crush the blackberries.',
      'Heat a skillet, add butter and rosemary, then sear the liver for about one minute per side.',
      'Rest for two minutes, plate with the fruit, and spoon over the pan butter.'
    ], 'reviewed'
  ),
  (
    '30000000-0000-4000-8000-000000000002', 'zh-CN', '香草柠檬鸡胸', '配嫩菠菜与烤柠檬',
    '鸡胸以柠檬、蒜和香草快速煎制，适合工作日晚餐。',
    array['鸡胸', '柠檬', '蒜', '嫩菠菜', '橄榄油', '百里香'],
    array[
      '鸡胸拍至厚薄均匀，以盐、黑胡椒和百里香调味。',
      '平底锅加入橄榄油，将鸡胸两面煎至金黄并完全熟透。',
      '加入蒜片和柠檬汁，小火收汁并反复淋在鸡胸表面。',
      '用锅中余温炒软菠菜，与切片鸡胸和烤柠檬一同装盘。'
    ], 'source'
  ),
  (
    '30000000-0000-4000-8000-000000000002', 'en', 'Lemon Herb Chicken', 'With Wilted Spinach and Roasted Lemon',
    'Chicken breast seared quickly with lemon, garlic, and herbs for an easy weeknight dinner.',
    array['Chicken breast', 'Lemon', 'Garlic', 'Baby spinach', 'Olive oil', 'Thyme'],
    array[
      'Pound the chicken to an even thickness and season with salt, pepper, and thyme.',
      'Heat olive oil in a skillet and sear the chicken on both sides until golden and cooked through.',
      'Add sliced garlic and lemon juice, then reduce and baste the chicken.',
      'Wilt the spinach in the pan and serve with sliced chicken and roasted lemon.'
    ], 'reviewed'
  ),
  (
    '30000000-0000-4000-8000-000000000003', 'zh-CN', '味噌烤三文鱼', '配芦笋与芝麻',
    '白味噌带来温和发酵香气，烤制后表面焦亮、鱼肉保持湿润。',
    array['三文鱼', '白味噌', '味醂', '芦笋', '熟芝麻', '生姜'],
    array[
      '白味噌、味醂和姜泥混合，均匀涂抹在三文鱼表面。',
      '三文鱼静置十分钟，同时将烤箱预热至 210°C。',
      '三文鱼与芦笋放入烤盘，烤约十二分钟至表面焦亮。',
      '装盘后撒上熟芝麻，并淋少量烤盘中的汁水。'
    ], 'source'
  ),
  (
    '30000000-0000-4000-8000-000000000003', 'en', 'Miso Glazed Salmon', 'With Asparagus and Sesame',
    'White miso brings a gentle fermented aroma and a glossy finish while the salmon stays moist.',
    array['Salmon', 'White miso', 'Mirin', 'Asparagus', 'Toasted sesame seeds', 'Ginger'],
    array[
      'Mix white miso, mirin, and grated ginger, then coat the salmon evenly.',
      'Rest the salmon for ten minutes while preheating the oven to 210°C.',
      'Roast the salmon and asparagus for about twelve minutes until glazed and glossy.',
      'Plate and finish with toasted sesame seeds and a little pan juice.'
    ], 'reviewed'
  ),
  (
    '30000000-0000-4000-8000-000000000004', 'zh-CN', '番茄罗勒意面', '配帕玛森与黑胡椒',
    '用成熟番茄、罗勒和蒜建立清爽酸香的酱汁，适合快速晚餐。',
    array['意面', '番茄', '罗勒', '蒜', '帕玛森', '橄榄油'],
    array[
      '意面按包装时间少煮一分钟，保留一杯煮面水。',
      '橄榄油中炒香蒜片，加入切块番茄并煮至软烂。',
      '放入意面和少量煮面水，翻炒至酱汁均匀附着。',
      '关火加入罗勒和帕玛森，以黑胡椒调味后立即装盘。'
    ], 'source'
  ),
  (
    '30000000-0000-4000-8000-000000000004', 'en', 'Tomato Basil Pasta', 'With Parmesan and Black Pepper',
    'Ripe tomatoes, basil, and garlic build a bright sauce for a fast dinner.',
    array['Spaghetti', 'Tomatoes', 'Basil', 'Garlic', 'Parmesan', 'Olive oil'],
    array[
      'Cook the pasta one minute less than the package directions and reserve a cup of pasta water.',
      'Saute the garlic in olive oil, add chopped tomatoes, and cook until softened.',
      'Add the pasta and a little pasta water, tossing until the sauce coats evenly.',
      'Off heat, fold in basil and Parmesan, season with black pepper, and serve immediately.'
    ], 'reviewed'
  ),
  (
    '30000000-0000-4000-8000-000000000005', 'zh-CN', '香菇豆腐盖饭', '配青葱与温泉蛋',
    '香菇和豆腐吸收咸鲜酱汁，一碗完成蔬菜、蛋白质和主食。',
    array['北豆腐', '香菇', '米饭', '生抽', '味醂', '青葱', '鸡蛋'],
    array[
      '豆腐压去多余水分后切块，香菇切片，青葱切末。',
      '平底锅将豆腐煎至四面金黄，再加入香菇炒软。',
      '加入生抽、味醂和少量清水，收汁至酱汁浓亮。',
      '盛在热米饭上，放入温泉蛋并撒青葱。'
    ], 'source'
  ),
  (
    '30000000-0000-4000-8000-000000000005', 'en', 'Shiitake Tofu Rice Bowl', 'With Scallions and a Soft-Boiled Egg',
    'Mushrooms and tofu soak up a savory sauce for a complete one-bowl meal.',
    array['Firm tofu', 'Shiitake mushrooms', 'Cooked rice', 'Light soy sauce', 'Mirin', 'Scallions', 'Eggs'],
    array[
      'Press excess water from the tofu and cut it into cubes; slice the mushrooms and scallions.',
      'Pan-fry the tofu until golden on all sides, then add the mushrooms and cook until softened.',
      'Add soy sauce, mirin, and a splash of water; reduce until glossy.',
      'Spoon over hot rice, add the soft-boiled egg, and finish with scallions.'
    ], 'reviewed'
  )
on conflict (recipe_id, locale) do update
set
  title = excluded.title,
  subtitle = excluded.subtitle,
  description = excluded.description,
  ingredient_lines = excluded.ingredient_lines,
  step_lines = excluded.step_lines,
  status = excluded.status,
  updated_at = now();

delete from public.recipe_ingredients
where recipe_id in (
  '30000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000002',
  '30000000-0000-4000-8000-000000000003',
  '30000000-0000-4000-8000-000000000004',
  '30000000-0000-4000-8000-000000000005'
);

insert into public.recipe_ingredients (recipe_id, name, amount, unit, is_optional, position)
values
  ('30000000-0000-4000-8000-000000000001', '牛肝', 200, 'g', false, 0),
  ('30000000-0000-4000-8000-000000000001', '黄油', 20, 'g', false, 1),
  ('30000000-0000-4000-8000-000000000001', '无花果', 2, null, false, 2),
  ('30000000-0000-4000-8000-000000000001', '迷迭香', 1, null, false, 3),
  ('30000000-0000-4000-8000-000000000001', '黑莓', 80, 'g', false, 4),
  ('30000000-0000-4000-8000-000000000001', '海盐与黑胡椒', null, null, false, 5),
  ('30000000-0000-4000-8000-000000000002', '鸡胸', 2, null, false, 0),
  ('30000000-0000-4000-8000-000000000002', '柠檬', 1, null, false, 1),
  ('30000000-0000-4000-8000-000000000002', '蒜', 2, null, false, 2),
  ('30000000-0000-4000-8000-000000000002', '嫩菠菜', 120, 'g', false, 3),
  ('30000000-0000-4000-8000-000000000002', '橄榄油', 15, 'mL', false, 4),
  ('30000000-0000-4000-8000-000000000002', '百里香', 2, null, false, 5),
  ('30000000-0000-4000-8000-000000000003', '三文鱼', 2, null, false, 0),
  ('30000000-0000-4000-8000-000000000003', '白味噌', 25, 'g', false, 1),
  ('30000000-0000-4000-8000-000000000003', '味醂', 15, 'mL', false, 2),
  ('30000000-0000-4000-8000-000000000003', '芦笋', 180, 'g', false, 3),
  ('30000000-0000-4000-8000-000000000003', '熟芝麻', 5, 'g', false, 4),
  ('30000000-0000-4000-8000-000000000003', '生姜', 8, 'g', false, 5),
  ('30000000-0000-4000-8000-000000000004', '意面', 180, 'g', false, 0),
  ('30000000-0000-4000-8000-000000000004', '番茄', 400, 'g', false, 1),
  ('30000000-0000-4000-8000-000000000004', '罗勒', 1, null, false, 2),
  ('30000000-0000-4000-8000-000000000004', '蒜', 3, null, false, 3),
  ('30000000-0000-4000-8000-000000000004', '帕玛森', 25, 'g', false, 4),
  ('30000000-0000-4000-8000-000000000004', '橄榄油', 20, 'mL', false, 5),
  ('30000000-0000-4000-8000-000000000005', '北豆腐', 250, 'g', false, 0),
  ('30000000-0000-4000-8000-000000000005', '香菇', 180, 'g', false, 1),
  ('30000000-0000-4000-8000-000000000005', '米饭', 2, null, false, 2),
  ('30000000-0000-4000-8000-000000000005', '生抽', 20, 'mL', false, 3),
  ('30000000-0000-4000-8000-000000000005', '味醂', 15, 'mL', false, 4),
  ('30000000-0000-4000-8000-000000000005', '青葱', 2, null, false, 5),
  ('30000000-0000-4000-8000-000000000005', '鸡蛋', 2, null, false, 6);

delete from public.recipe_steps
where recipe_id in (
  '30000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000002',
  '30000000-0000-4000-8000-000000000003',
  '30000000-0000-4000-8000-000000000004',
  '30000000-0000-4000-8000-000000000005'
);

insert into public.recipe_steps (recipe_id, step_order, instruction)
values
  ('30000000-0000-4000-8000-000000000001', 1, '牛肝室温回温后吸干水分，以海盐和黑胡椒轻轻调味。'),
  ('30000000-0000-4000-8000-000000000001', 2, '无花果切半，黑莓轻压出汁，备用。'),
  ('30000000-0000-4000-8000-000000000001', 3, '平底锅烧热，放入黄油与迷迭香，牛肝两面各煎约一分钟。'),
  ('30000000-0000-4000-8000-000000000001', 4, '静置两分钟，与无花果、黑莓一同装盘，淋上锅中黄油汁。'),
  ('30000000-0000-4000-8000-000000000002', 1, '鸡胸拍至厚薄均匀，以盐、黑胡椒和百里香调味。'),
  ('30000000-0000-4000-8000-000000000002', 2, '平底锅加入橄榄油，将鸡胸两面煎至金黄并完全熟透。'),
  ('30000000-0000-4000-8000-000000000002', 3, '加入蒜片和柠檬汁，小火收汁并反复淋在鸡胸表面。'),
  ('30000000-0000-4000-8000-000000000002', 4, '用锅中余温炒软菠菜，与切片鸡胸和烤柠檬一同装盘。'),
  ('30000000-0000-4000-8000-000000000003', 1, '白味噌、味醂和姜泥混合，均匀涂抹在三文鱼表面。'),
  ('30000000-0000-4000-8000-000000000003', 2, '三文鱼静置十分钟，同时将烤箱预热至 210°C。'),
  ('30000000-0000-4000-8000-000000000003', 3, '三文鱼与芦笋放入烤盘，烤约十二分钟至表面焦亮。'),
  ('30000000-0000-4000-8000-000000000003', 4, '装盘后撒上熟芝麻，并淋少量烤盘中的汁水。'),
  ('30000000-0000-4000-8000-000000000004', 1, '意面按包装时间少煮一分钟，保留一杯煮面水。'),
  ('30000000-0000-4000-8000-000000000004', 2, '橄榄油中炒香蒜片，加入切块番茄并煮至软烂。'),
  ('30000000-0000-4000-8000-000000000004', 3, '放入意面和少量煮面水，翻炒至酱汁均匀附着。'),
  ('30000000-0000-4000-8000-000000000004', 4, '关火加入罗勒和帕玛森，以黑胡椒调味后立即装盘。'),
  ('30000000-0000-4000-8000-000000000005', 1, '豆腐压去多余水分后切块，香菇切片，青葱切末。'),
  ('30000000-0000-4000-8000-000000000005', 2, '平底锅将豆腐煎至四面金黄，再加入香菇炒软。'),
  ('30000000-0000-4000-8000-000000000005', 3, '加入生抽、味醂和少量清水，收汁至酱汁浓亮。'),
  ('30000000-0000-4000-8000-000000000005', 4, '盛在热米饭上，放入温泉蛋并撒青葱。');
update public.recipes
set cuisine = '西餐', dish_type = '主菜', difficulty = 'medium', updated_at = now()
where id = '30000000-0000-4000-8000-000000000001';

update public.recipes
set cuisine = '西餐', dish_type = '主菜', difficulty = 'easy', updated_at = now()
where id = '30000000-0000-4000-8000-000000000002';

update public.recipes
set cuisine = '日式', dish_type = '主菜', difficulty = 'easy', updated_at = now()
where id = '30000000-0000-4000-8000-000000000003';

update public.recipes
set cuisine = '西餐', dish_type = '面食', difficulty = 'easy', updated_at = now()
where id = '30000000-0000-4000-8000-000000000004';

update public.recipes
set cuisine = '日式', dish_type = '主菜', difficulty = 'easy', updated_at = now()
where id = '30000000-0000-4000-8000-000000000005';