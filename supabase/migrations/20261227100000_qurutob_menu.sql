-- Qurutob.uz: imported from the venue's logo and printed menu, received on 2026-12-26.
-- 5 categories, 33 dishes with ru names and ingredient lists, cautious allergens and self-hosted photos
-- (public/venues/qurutob/). uz/en names live in lib/restaurant/venues/qurutob.ts.
-- Source data: docs/restaurant-imports/qurutob.json.
--
-- 10 dishes are sold in several sizes: price_uzs is the smallest one and the required group «Порция» adds the rest.
--
-- Forward-only, no schema changes. Creates the venue only if the slug is free, so running it twice
-- (or after someone created the venue by hand) changes nothing. The venue starts as a draft with a
-- trial subscription and table 1: add staff and tables, then publish it in /restaurant-admin/platform.
-- Guest URL / QR: /restaurant/qurutob/table/<number>

do $$
declare
  venue_id uuid;
begin
  if exists (select 1 from public.restaurants where slug = 'qurutob') then
    raise notice 'qurutob already exists: leaving it untouched';
    return;
  end if;

  insert into public.restaurants(name, slug, description, logo_url, phone, address, is_published, active)
  values ('Qurutob.uz', 'qurutob', 'Оригинальный вкус от Парвины Усмановны', '/venues/qurutob/logo.webp', null, null, false, true)
  returning id into venue_id;

  -- Same starter rows as «Создать ресторан» in /restaurant-admin/platform: a trial subscription and table 1.
  insert into public.restaurant_subscriptions(restaurant_id, status, plan_name, starts_at)
  values (venue_id, 'trial', 'restaurant', now());

  insert into public.dining_tables(restaurant_id, table_number) values (venue_id, '1');

  insert into public.menu_categories(restaurant_id, name, slug, sort_order)
  select venue_id, c.name, c.slug, c.sort_order
  from (values
      ('Курутоб', 'qurutob-bowls', 0),
      ('Закуски и салаты', 'qurutob-salads', 1),
      ('Горячие блюда', 'qurutob-hot', 2),
      ('Пицца (средняя)', 'qurutob-pizza', 3),
      ('Хлеб', 'qurutob-bread', 4)
  ) c(name, slug, sort_order);

  insert into public.menu_products(restaurant_id, category_id, name, slug, description, portion, allergens, image_url, price_uzs, sort_order)
  select venue_id, mc.id, p.name, p.slug, p.description, p.portion, p.allergens, p.image_url, p.price_uzs, p.sort_order
  from (values
      ('qurutob-bowls', 'Курутоб', 'qurutob-meat', 'Традиционный курутоб с говядиной и тёплым фатиром, помидорами, огурцами, красным луком, зеленью, сливочным маслом и ароматными специями', null, array['gluten', 'milk']::text[], '/venues/qurutob/qurutob-meat.webp', 70000, 0),
      ('qurutob-bowls', 'Курутоб с самсой', 'qurutob-samsa', 'Мини-самса, помидоры, огурцы, лук, свежая зелень, мясо, сливочное масло, специи', null, array['gluten', 'milk']::text[], '/venues/qurutob/qurutob-samsa.webp', 70000, 1),
      ('qurutob-bowls', 'Курутоб МИКС', 'qurutob-mix', 'Ароматный дуэт Востока: сочная говядина и мини-самса, помидоры, огурцы, лук, зелень, сливочное масло, восточные специи', null, array['gluten', 'milk']::text[], '/venues/qurutob/qurutob-mix.webp', 70000, 2),
      ('qurutob-bowls', 'Шакароб', 'qurutob-shakarob', 'Таджикский хлеб, сочная говядина, помидоры, огурцы, румяный жареный лук, свежая зелень, ароматное льняное масло (зигир), восточные специи', null, array['gluten', 'milk']::text[], '/venues/qurutob/shakarob.webp', 70000, 3),
      ('qurutob-salads', 'Рулетики из баклажанов', 'qurutob-eggplant-rolls', 'Баклажаны, фета, помидоры, руккола, специи', null, array['milk']::text[], '/venues/qurutob/eggplant-rolls.webp', 50000, 0),
      ('qurutob-salads', 'Капрезе', 'qurutob-caprese', 'Моцарелла, помидоры, базилик, оливковое масло', null, array['milk']::text[], '/venues/qurutob/caprese.webp', 45000, 1),
      ('qurutob-salads', 'Салат из хрустящих баклажанов', 'qurutob-crispy-eggplant', 'Жареные хрустящие баклажаны, соус Fling-D, помидоры черри, руккола, специи', null, array['gluten', 'milk']::text[], '/venues/qurutob/crispy-eggplant.webp', 50000, 2),
      ('qurutob-salads', 'Руккола с мясом', 'qurutob-beef-rucola', 'Говядина, болгарский перец, помидоры черри, сыр, руккола, специи', null, array['milk']::text[], '/venues/qurutob/beef-rucola.webp', 55000, 3),
      ('qurutob-salads', 'Стейк-салат', 'qurutob-steak-salad', 'Говядина на гриле, салат-микс, помидоры черри, масло, пряные специи', null, '{}'::text[], '/venues/qurutob/steak-salad.webp', 50000, 4),
      ('qurutob-salads', 'Греческий салат', 'qurutob-greek', 'Оливки, перец «светофор», листья салата, фетакса, красный лук, корейская капуста, оливковое масло', null, array['milk']::text[], '/venues/qurutob/greek.webp', 45000, 5),
      ('qurutob-salads', 'Тайский салат', 'qurutob-thai', 'Говядина, маринованные огурцы, перец, помидоры, кукуруза, вешенки, зелень, лук, кунжут, соевый соус, оливковое масло', null, array['gluten']::text[], '/venues/qurutob/thai-salad.webp', 50000, 6),
      ('qurutob-salads', 'Салат от шефа', 'qurutob-chef', 'Говядина, копчёное мясо, сервелат, сууарлак, помидоры, майонез, специи', null, array['eggs', 'gluten']::text[], '/venues/qurutob/chef-salad.webp', 45000, 7),
      ('qurutob-salads', 'Салат «Цезарь»', 'qurutob-caesar', 'Куриное филе, помидоры, сухарики, пармезан, твёрдый сыр, майонез, специи', null, array['eggs', 'gluten', 'milk']::text[], '/venues/qurutob/caesar.webp', 45000, 8),
      ('qurutob-salads', 'Мужской каприз', 'qurutob-mens-caprice', 'Говядина, сервелат, куриное филе, кукуруза, свежий и маринованный огурцы, пармезан, майонез', null, array['eggs', 'milk']::text[], '/venues/qurutob/mens-caprice.webp', 55000, 9),
      ('qurutob-salads', 'Салат «Мажнунтол»', 'qurutob-majnuntol', 'Говядина, картофель пай, огурцы, помидоры, брынза, лук, зелень, лимонный сок, оливковое масло', null, array['milk']::text[], '/venues/qurutob/majnuntol.webp', 50000, 10),
      ('qurutob-salads', 'Салат «Манхэттен»', 'qurutob-manhattan', 'Говядина, салат-микс, руккола, чипсы, огурцы, специи', null, '{}'::text[], '/venues/qurutob/manhattan.webp', 50000, 11),
      ('qurutob-salads', 'Мулатка', 'qurutob-mulatka', 'Говядина, чёрный хлеб, чесночный соус, пармезан, специи', null, array['eggs', 'gluten', 'milk']::text[], '/venues/qurutob/mulatka.webp', 50000, 12),
      ('qurutob-hot', 'Вагури', 'qurutob-vaguri', 'Баранина, тушёные овощи, картофель фри, зелень, ароматные специи', '500 г', '{}'::text[], '/venues/qurutob/vaguri.webp', 300000, 0),
      ('qurutob-hot', 'Жиз из баранины', 'qurutob-lamb-jiz', 'Обжаренная баранина с картофелем фри и овощами', null, '{}'::text[], '/venues/qurutob/lamb-jiz.webp', 110000, 1),
      ('qurutob-hot', 'Мясо по-кутаисски', 'qurutob-kutaisi', 'Говядина в томатно-луковом соусе с пряностями', null, '{}'::text[], '/venues/qurutob/kutaisi.webp', 180000, 2),
      ('qurutob-hot', 'Котлета с сыром на гриле', 'qurutob-cheese-cutlet', 'Говяжья котлета с расплавленным сыром и сезонными овощами на гриле', null, array['eggs', 'gluten', 'milk']::text[], '/venues/qurutob/cheese-cutlet.webp', 80000, 3),
      ('qurutob-hot', 'Куриные крылышки', 'qurutob-wings', 'Куриные крылышки, картофель по-деревенски, острые специи', null, array['spicy']::text[], '/venues/qurutob/wings.webp', 50000, 4),
      ('qurutob-hot', 'Курица на шпажках', 'qurutob-chicken-skewers', 'Куриное филе с овощами и пряностями', '2 шт', '{}'::text[], '/venues/qurutob/chicken-skewers.webp', 50000, 5),
      ('qurutob-hot', 'Мясо с картошкой фри', 'qurutob-beef-fries', 'Говядина, картофель фри, зелень, кетчуп', null, '{}'::text[], '/venues/qurutob/beef-fries.webp', 70000, 6),
      ('qurutob-hot', 'Наггетсы с сыром и фри', 'qurutob-nuggets', 'Куриная грудка, сыр, картофель фри, кетчуп, специи', null, array['eggs', 'gluten', 'milk']::text[], '/venues/qurutob/nuggets.webp', 50000, 7),
      ('qurutob-hot', 'Куриный стейк с овощами', 'qurutob-chicken-steak', 'Филе курицы на гриле, сезонные овощи, специи', '300 г', '{}'::text[], '/venues/qurutob/chicken-steak.webp', 60000, 8),
      ('qurutob-hot', 'Стейк говяжий с овощами', 'qurutob-beef-steak', 'Говяжий стейк, сезонные овощи, соус, специи', null, '{}'::text[], '/venues/qurutob/beef-steak.webp', 120000, 9),
      ('qurutob-hot', 'T-Bone стейк', 'qurutob-t-bone', 'Мраморная говядина на кости, сезонные овощи, соус', '500 г', '{}'::text[], '/venues/qurutob/t-bone.webp', 300000, 10),
      ('qurutob-hot', 'Хачапури по-аджарски', 'qurutob-khachapuri', 'Открытая лепёшка с сыром, яйцом и маслом', null, array['eggs', 'gluten', 'milk']::text[], '/venues/qurutob/khachapuri.webp', 95000, 11),
      ('qurutob-pizza', 'Пицца «Пепперони»', 'qurutob-pizza-pepperoni', null, null, array['gluten', 'milk']::text[], null, 80000, 0),
      ('qurutob-pizza', 'Пицца «Маргарита»', 'qurutob-pizza-margherita', null, null, array['gluten', 'milk']::text[], null, 70000, 1),
      ('qurutob-pizza', 'Пицца MIX', 'qurutob-pizza-mix', null, null, array['gluten', 'milk']::text[], null, 90000, 2),
      ('qurutob-bread', 'Хлеб ассорти', 'qurutob-bread-assorted', 'Чёрный хлеб, лепёшка, батон', null, array['gluten']::text[], '/venues/qurutob/bread.webp', 35000, 0)
  ) p(category_slug, name, slug, description, portion, allergens, image_url, price_uzs, sort_order)
  join public.menu_categories mc on mc.restaurant_id = venue_id and mc.slug = p.category_slug;

  insert into public.product_modifier_groups(restaurant_id, product_id, name, required, min_select, max_select)
  select venue_id, mp.id, 'Порция', true, 1, 1
  from public.menu_products mp
  where mp.restaurant_id = venue_id and mp.slug in (
    'qurutob-meat',
    'qurutob-samsa',
    'qurutob-mix',
    'qurutob-shakarob',
    'qurutob-lamb-jiz',
    'qurutob-kutaisi',
    'qurutob-cheese-cutlet',
    'qurutob-wings',
    'qurutob-beef-steak',
    'qurutob-khachapuri'
  );

  insert into public.product_modifiers(restaurant_id, group_id, name, price_delta_uzs, sort_order)
  select venue_id, g.id, s.name, s.price_delta_uzs, s.sort_order
  from (values
      ('qurutob-meat', '1 порция', 0, 0),
      ('qurutob-meat', '2 порции', 50000, 1),
      ('qurutob-meat', '3 порции', 90000, 2),
      ('qurutob-meat', '4–5 порций', 130000, 3),
      ('qurutob-meat', '6–7 порций', 230000, 4),
      ('qurutob-samsa', '1 порция', 0, 0),
      ('qurutob-samsa', '2 порции', 50000, 1),
      ('qurutob-samsa', '3 порции', 90000, 2),
      ('qurutob-samsa', '4–5 порций', 130000, 3),
      ('qurutob-samsa', '6–7 порций', 230000, 4),
      ('qurutob-mix', '1 порция', 0, 0),
      ('qurutob-mix', '2 порции', 50000, 1),
      ('qurutob-mix', '3 порции', 90000, 2),
      ('qurutob-mix', '4–5 порций', 130000, 3),
      ('qurutob-mix', '6–7 порций', 230000, 4),
      ('qurutob-shakarob', '1 порция', 0, 0),
      ('qurutob-shakarob', '2 порции', 50000, 1),
      ('qurutob-shakarob', '3 порции', 90000, 2),
      ('qurutob-shakarob', '4–5 порций', 130000, 3),
      ('qurutob-shakarob', '6–7 порций', 230000, 4),
      ('qurutob-lamb-jiz', '500 г', 0, 0),
      ('qurutob-lamb-jiz', '1 кг', 110000, 1),
      ('qurutob-kutaisi', '500 г', 0, 0),
      ('qurutob-kutaisi', '1 кг', 180000, 1),
      ('qurutob-cheese-cutlet', '300 г', 0, 0),
      ('qurutob-cheese-cutlet', '600 г', 70000, 1),
      ('qurutob-wings', '500 г', 0, 0),
      ('qurutob-wings', '1 кг', 50000, 1),
      ('qurutob-beef-steak', '250 г', 0, 0),
      ('qurutob-beef-steak', '500 г', 120000, 1),
      ('qurutob-khachapuri', '250 г', 0, 0),
      ('qurutob-khachapuri', '350 г', 25000, 1)
  ) s(product_slug, name, price_delta_uzs, sort_order)
  join public.menu_products mp on mp.restaurant_id = venue_id and mp.slug = s.product_slug
  join public.product_modifier_groups g on g.restaurant_id = venue_id and g.product_id = mp.id;
end $$;
