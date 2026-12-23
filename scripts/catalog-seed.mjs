import { INITIAL_PRODUCTS } from '../src/data/initialProducts.ts'
import { writeFileSync } from 'node:fs'

// Freeze the initial dataset once. Later catalog changes need a new migration.
const json = JSON.stringify(INITIAL_PRODUCTS).replaceAll("'", "''")
writeFileSync('supabase/migrations/20261214000200_opening_catalog.sql', `-- Import bundled products as drafts for review. Never overwrite a live catalog.
do $seed$
begin
  if exists (select from public.products) then
    raise exception 'Catalog already populated. Reconcile before importing defaults.';
  end if;
  create temporary table opening_products on commit drop as
    select value as p from jsonb_array_elements('${json}'::jsonb);
  insert into dury_private.locations values ('main','Main boutique');
  insert into public.categories
    select distinct p->>'category', p->>'categoryLabel' from opening_products;
  insert into public.products
    (id, sku, name, category_id, collection, price_pkr, original_price_pkr, subtitle,
     description, fabric, craftsmanship, care, badge, featured, created_at)
    select p->>'id', p->>'sku', p->>'name', p->>'category', p->>'collection',
      (p->>'price')::int, (p->>'originalPrice')::int, p->>'subtitle', p->>'description',
      p->>'fabric', p->>'craftsmanship', p->>'care', p->>'badge',
      coalesce((p->>'featured')::boolean,false), (p->>'createdAt')::timestamptz
    from opening_products;
  insert into public.product_images (product_id,position,url)
    select p->>'id', n-1, url from opening_products,
      jsonb_array_elements_text(p->'images') with ordinality as images(url,n);
  insert into public.product_variants (product_id,size,color,color_hex)
    select p->>'id', sz, c->>'name', c->>'hex' from opening_products,
      jsonb_array_elements_text(p->'sizes') as sz, jsonb_array_elements(p->'colors') as c;
  insert into dury_private.inventory (location_id,product_id,on_hand)
    select 'main',p->>'id',(p->>'stock')::int from opening_products;
  insert into dury_private.inventory_movements (inventory_id,on_hand_delta,reserved_delta,reason)
    select id,on_hand,0,'Opening catalog' from dury_private.inventory where on_hand > 0;
end
$seed$;
`, {flag:'wx'})
