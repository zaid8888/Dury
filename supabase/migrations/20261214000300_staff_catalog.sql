-- Private grants are consumed once, only by a verified Supabase identity.
create table dury_private.pending_staff (
  email text primary key check (email=lower(btrim(email))),
  role text not null check (role in ('owner','manager','inventory','cashier'))
);
revoke all on dury_private.pending_staff from public, anon, authenticated;

create function public.dury_role() returns text
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  result text;
begin
  if actor is null then return null; end if;
  with claimed as (
    delete from dury_private.pending_staff p using auth.users u
    where u.id=actor and u.email_confirmed_at is not null and lower(u.email)=p.email
      and not exists(select from dury_private.staff where user_id=actor)
    returning p.role
  )
  insert into dury_private.staff(user_id,role) select actor,role from claimed
  on conflict do nothing;
  select role into result from dury_private.staff where user_id=actor and active;
  return result;
end
$$;

alter table public.products add column revision integer not null default 1;
alter table public.product_variants add column size_position int not null default 0,
  add column color_position int not null default 0;

create function public.dury_catalog() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.dury_role() in ('owner','manager','inventory'),false) then
    raise insufficient_privilege;
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'sku',p.sku,'name',p.name,'category',p.category_id,'categoryLabel',c.name,
    'collection',p.collection,'price',p.price_pkr,'originalPrice',p.original_price_pkr,
    'description',p.description,'subtitle',p.subtitle,'craftsmanship',p.craftsmanship,
    'care',p.care,'fabric',p.fabric,'badge',p.badge,'featured',p.featured,
    'status',p.status,'revision',p.revision,'createdAt',p.created_at,'stock',coalesce(i.on_hand,0),
    'images',(select jsonb_agg(url order by position) from public.product_images where product_id=p.id),
    'sizes',(select jsonb_agg(size order by pos, size) from
      (select size,min(size_position) pos from public.product_variants where product_id=p.id group by size) s),
    'colors',(select jsonb_agg(jsonb_build_object('name',color,'hex',color_hex) order by pos,color) from
      (select color,color_hex,min(color_position) pos from public.product_variants where product_id=p.id group by color,color_hex) v)
  ) order by p.created_at desc,p.id),'[]'::jsonb)
  from public.products p join public.categories c on c.id=p.category_id
  left join dury_private.inventory i on i.product_id=p.id and i.location_id='main' and i.variant_id is null);
end
$$;

-- Only staged products and unallocated opening counts are editable here.
create function public.dury_change(action text, item jsonb, reason text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  staff_role text := public.dury_role();
  pid text := item->>'id';
  current_product public.products;
  bucket dury_private.inventory;
  qty integer;
begin
  if not coalesce(staff_role in ('owner','manager','inventory'),false)
     or (staff_role='inventory' and action is distinct from 'adjust') then
    raise insufficient_privilege;
  end if;
  if action is null or action not in ('create','edit','adjust','archive','restore') then
    raise exception 'Unknown operation';
  end if;
  if action='create' then
    pid := gen_random_uuid()::text;
    insert into public.products(id,sku,name,category_id,collection,price_pkr,subtitle,description,fabric,craftsmanship,care)
      values(pid,btrim(item->>'sku'),btrim(item->>'name'),item->>'category',item->>'collection',
        (item->>'price')::integer,item->>'subtitle',item->>'description',item->>'fabric',item->>'craftsmanship',item->>'care');
    insert into dury_private.inventory(location_id,product_id) values('main',pid);
  else
    select * into strict current_product from public.products where id=pid for update;
    if current_product.revision is distinct from (item->>'revision')::integer then
      raise exception 'Product changed. Refresh before editing again.';
    end if;
    if (action='restore' and current_product.status<>'archived')
       or (action<>'restore' and current_product.status<>'draft') then
      raise exception 'Only drafts can be changed';
    end if;
    update public.products set revision=revision+1 where id=pid;
  end if;
  if action in ('archive','restore') then
    update public.products set status=case when action='restore' then 'draft' else 'archived' end where id=pid;
    return;
  end if;
  if action in ('create','edit') then
    if coalesce(jsonb_array_length(item->'images'),0) not between 1 and 2
       or coalesce(jsonb_array_length(item->'sizes'),0) not between 1 and 100
       or coalesce(jsonb_array_length(item->'colors'),0) not between 1 and 100
       or exists(select from jsonb_array_elements_text(item->'sizes') s where coalesce(btrim(s),'')='')
       or exists(select from jsonb_array_elements(item->'colors') c where coalesce(btrim(c->>'name'),'')=''
         or coalesce(c->>'hex','') !~ '^#[a-fA-F0-9]{6}$') then
      raise exception 'Check images, sizes and color swatches';
    end if;
    update public.products set sku=btrim(item->>'sku'), name=btrim(item->>'name'),
      category_id=item->>'category',collection=item->>'collection',price_pkr=(item->>'price')::int,
      original_price_pkr=(item->>'originalPrice')::int, subtitle=item->>'subtitle',
      description=item->>'description',fabric=item->>'fabric',craftsmanship=item->>'craftsmanship',
      care=item->>'care',badge=item->>'badge',featured=(item->>'featured')::boolean where id=pid;
    delete from public.product_images where product_id=pid;
    insert into public.product_images(product_id,position,url)
      select pid,n-1,url from jsonb_array_elements_text(item->'images') with ordinality as images(url,n);
    delete from public.product_variants v where product_id=pid and
      (not (item->'sizes' ? v.size) or not exists
       (select from jsonb_array_elements(item->'colors') c where c->>'name'=v.color));
    insert into public.product_variants(product_id,size,color,color_hex,size_position,color_position)
      select pid,sz,c->>'name',c->>'hex',sn,cn
      from jsonb_array_elements_text(item->'sizes') with ordinality as sizes(sz,sn),
           jsonb_array_elements(item->'colors') with ordinality as colors(c,cn)
      on conflict(product_id,size,color) do update set color_hex=excluded.color_hex,
        size_position=excluded.size_position,color_position=excluded.color_position;
  end if;
  if action in ('adjust','create') then
    select * into strict bucket from dury_private.inventory
      where product_id=pid and location_id='main' and variant_id is null for update;
    qty := (item->>'stock')::int;
    update dury_private.inventory set on_hand=qty where id=bucket.id;
    if qty<>bucket.on_hand then
      insert into dury_private.inventory_movements(inventory_id,on_hand_delta,reserved_delta,reason,actor)
        values(bucket.id,qty-bucket.on_hand,0,case when action='create' then 'Opening count' else btrim(reason) end,auth.uid());
    end if;
  end if;
end
$$;

revoke all on function public.dury_role(), public.dury_catalog(), public.dury_change(text,jsonb,text) from public, anon, authenticated;
grant execute on function public.dury_role(), public.dury_catalog(), public.dury_change(text,jsonb,text) to authenticated;
