-- Additional metadata uses existing product, variant and order identities.
alter table public.product_variants add column price_pkr integer check(price_pkr>0),add column photo text check(photo like 'https://%' or photo like '/images/%');
create table dury_private.collections(name text primary key check(btrim(name)<>''));
insert into dury_private.collections select distinct collection from public.products where btrim(collection)<>'';
create table dury_private.assets(url text primary key check(url like 'https://%' or url like '/images/%'));
insert into dury_private.assets select distinct url from public.product_images;
create table dury_private.accounts(
  id uuid primary key references auth.users, profile jsonb not null default '{}', basket jsonb not null default '{}',
  points integer not null default 0 check(points>=0),credit integer not null default 0 check(credit>=0)
);
create table dury_private.wallet_events(
  id uuid primary key default gen_random_uuid(), account uuid references dury_private.accounts,
  actor uuid references auth.users, points integer,credit integer,reason text,created_at timestamptz default now()
);
create table dury_private.shifts(
  id uuid primary key default gen_random_uuid(), actor uuid not null references auth.users,
  opened timestamptz not null default now(),closed timestamptz,
  opening int not null check(opening>=0), counted int check(counted>=0), expected int
);
create unique index one_shift on dury_private.shifts(actor) where closed is null;
alter table dury_private.orders add column shift_id uuid references dury_private.shifts;
alter table dury_private.sold_units add column damaged boolean not null default false;
create table dury_private.requests(
  id uuid primary key default gen_random_uuid(),unit_id uuid references dury_private.sold_units,
  reason text not null,created_at timestamptz default now(),state text not null default 'Pending'
);
create unique index pending_return on dury_private.requests(unit_id) where state='Pending';
revoke all on all tables in schema dury_private from public,anon,authenticated;

create function public.dury_tools(op text, args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  staff text := public.dury_role();
  who uuid := auth.uid();
  x jsonb;
  s dury_private.shifts;
  target uuid;
  value int;
  amount int;
begin
  if who is null then raise insufficient_privilege; end if;
  if op in ('account','profile','basket','request') then
    insert into dury_private.accounts(id) values(who) on conflict do nothing;
    if op='profile' then
      if length(args::text)>20000 or jsonb_typeof(args->'addresses') is distinct from 'array'
        or exists(select from jsonb_array_elements(args->'addresses') a where jsonb_typeof(a)<>'string')
        or exists(select from jsonb_each(args) f where key<>'addresses' and jsonb_typeof(f.value)<>'string')
      then raise exception 'Invalid profile.'; end if;
      update dury_private.accounts set profile=args where id=who;
    elsif op='basket' then
      if length(args::text)>50000 or jsonb_typeof(args->'items') is distinct from 'array'
        or jsonb_typeof(args->'wishlist') is distinct from 'array' then raise exception 'Invalid basket.';end if;
      update dury_private.accounts set basket=args where id=who;
      return '{}';
    elsif op='request' then
      perform 1 from dury_private.sold_units u join dury_private.orders o on o.id=u.order_id
        where u.id=(args->>'unit')::uuid and o.actor=who and o.channel='web' and o.state='Delivered' and not u.returned for update;
      if not found or coalesce(btrim(args->>'reason'),'')='' then raise exception 'Cannot request this return.';end if;
      insert into dury_private.requests(unit_id,reason) values((args->>'unit')::uuid,left(args->>'reason',300));
    end if;
    return (select to_jsonb(a)||jsonb_build_object('orders',coalesce((
      select jsonb_agg(jsonb_build_object('reference',o.reference,'state',o.state,'total',o.total-o.refunded,'placed',o.placed,
        'items',(select jsonb_agg(jsonb_build_object('id',u.id,'name',u.name,'color',u.color,'size',u.size,'returned',u.returned,
          'request',(select r.state from dury_private.requests r where r.unit_id=u.id order by created_at desc limit 1)))
          from dury_private.sold_units u where u.order_id=o.id)) order by o.placed desc)
        from dury_private.orders o where o.actor=who and o.channel='web'),'[]'::jsonb))
        from dury_private.accounts a where a.id=who);
  end if;
  if op in ('shift','open','close') then
    if not coalesce(staff in ('cashier','manager','owner'),false) then raise insufficient_privilege;end if;
    amount:=(args->>'cash')::int;
    if op='open' then insert into dury_private.shifts(actor,opening) values(who,amount);end if;
    select * into s from dury_private.shifts where actor=who and closed is null for update;
    if found then
      select s.opening+coalesce(sum(case when payment='Cash' then (details->>'grandTotal')::int else coalesce((details->>'cashPortion')::int,0) end),0)
        into value from dury_private.orders where shift_id=s.id;
      if op='close' then
        if amount is null then raise exception 'Enter closing cash.';end if;
        update dury_private.shifts set counted=amount,expected=value,closed=now() where id=s.id;
      end if;
    end if;
    return jsonb_build_object('current',(select to_jsonb(t)||jsonb_build_object('expected',value) from dury_private.shifts t where actor=who and closed is null),
      'last',(select to_jsonb(t) from dury_private.shifts t where actor=who and closed is not null order by closed desc limit 1));
  end if;
  if not coalesce(staff in ('owner','manager'),false) then raise insufficient_privilege;end if;
  if op='category' then
    if btrim(args->>'name')='' then raise exception 'Enter a category.';end if;
    insert into public.categories(id,name) values(coalesce(args->>'id',gen_random_uuid()::text),btrim(args->>'name'))
      on conflict(id) do update set name=excluded.name;
  elsif op='collection' then
    insert into dury_private.collections values (btrim(args->>'name'));
    if args->>'old' is not null then
      update public.products set collection=btrim(args->>'name'),revision=revision+1 where collection=args->>'old';
      delete from dury_private.collections where name=args->>'old';
    end if;
  elsif op='media' then
    insert into dury_private.assets values(args->>'url') on conflict do nothing;
  elsif op='batch' then
    if jsonb_array_length(args->'rows') not between 1 and 500 then raise exception 'Select 1 to 500 products.'; end if;
    for x in select * from jsonb_array_elements(args->'rows') order by 1 loop
      if x->>'id' is null then perform public.dury_change('create',x);
      else
        update public.products set price_pkr=coalesce((x->>'price')::int,price_pkr),category_id=coalesce(x->>'category',category_id),
          collection=coalesce(x->>'collection',collection),revision=revision+1 where id=x->>'id' and status='draft' and revision=(x->>'revision')::int;
        if not found then raise exception 'Draft changed. Refresh and retry.';end if;
      end if;
    end loop;
    return '{}';
  elsif op='variants' then
    update public.products set revision=revision+1 where id=args->>'id' and status='draft' and revision=(args->>'revision')::int;
    if not found then raise exception 'Unpublish and refresh before editing.';end if;
    for x in select * from jsonb_array_elements(args->'rows') loop
      if btrim(x->>'sku') ~ '[^ -~]' or exists(select from public.products where lower(btrim(sku))=lower(btrim(x->>'sku'))) then
        raise exception 'Use printable English characters and a SKU distinct from product SKUs.';
      end if;
      update public.product_variants set sku=nullif(upper(btrim(x->>'sku')),''),price_pkr=(x->>'price')::int,photo=nullif(x->>'photo','')
        where id=(x->>'id')::uuid and product_id=args->>'id';
      if not found then raise exception 'Unknown variant.';end if;
    end loop;
    return '{}';
  elsif op='wallet' then
    target:=(args->>'id')::uuid;
    if coalesce(btrim(args->>'reason'),'')='' then raise exception 'Enter a reason.';end if;
    update dury_private.accounts set points=points+(args->>'points')::int,credit=credit+(args->>'credit')::int where id=target;
    if not found then raise exception 'No matching account.'; end if;
    insert into dury_private.wallet_events(account,actor,points,credit,reason)
      values(target,who,(args->>'points')::int,(args->>'credit')::int,args->>'reason');
    return '{}';
  elsif op='decline' then
    update dury_private.requests set state='Declined' where id=(args->>'id')::uuid and state='Pending';
    return '{}';
  elsif op<>'library' then raise exception 'Invalid command.';end if;
  return jsonb_build_object(
    'categories',(select jsonb_object_agg(id,name) from public.categories),
    'collections',(select jsonb_agg(name order by name) from (select name from dury_private.collections union select collection from public.products) t),
    'media',(select jsonb_agg(url order by url) from (select url from dury_private.assets union select url from public.product_images
      union select photo from public.product_variants where photo is not null) t)
  );
end $$;
revoke all on function public.dury_tools(text,jsonb) from public,anon;
grant execute on function public.dury_tools(text,jsonb) to authenticated;

create or replace function public.dury_change(action text, item jsonb, reason text default '') returns void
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
  if action in ('create','edit') and exists(select from public.product_variants where lower(btrim(sku))=lower(btrim(item->>'sku'))) then
    raise exception 'Choose a product SKU distinct from variant SKUs.';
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
    if coalesce(jsonb_array_length(item->'images'),0) not between 1 and 40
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


create or replace function public.dury_inventory() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.dury_role() in ('owner','manager','inventory'),false) then
    raise insufficient_privilege;
  end if;
  return jsonb_build_object(
    'products', public.dury_catalog(),
    'variants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',v.id,'productId',v.product_id,'size',v.size,'color',v.color,
        'price',v.price_pkr,'sku',v.sku,'photo',v.photo,'onHand',coalesce(i.on_hand,0),'reserved',coalesce(i.reserved,0),
        'counted', i.id is not null
      ) order by v.color_position,v.color,v.size_position,v.size)
      from public.product_variants v left join dury_private.inventory i
        on i.variant_id=v.id and i.location_id='main'
    ),'[]'::jsonb),
    'movements',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',m.id,'time',m.created_at,'productId',i.product_id,'variantId',i.variant_id,
        'reservedDelta',m.reserved_delta,'delta',m.on_hand_delta,'reason',m.reason,'actor',u.email
      ) order by m.created_at desc,m.id)
      from dury_private.inventory_movements m
      join dury_private.inventory i on i.id=m.inventory_id
      left join auth.users u on u.id=m.actor
      where i.location_id='main'
    ),'[]'::jsonb)
  );
end
$$;


create or replace function public.dury_store() returns jsonb
language sql stable security definer set search_path='' as $$
  with variants as (
    select v.*,coalesce(i.on_hand-i.reserved,0) available from public.product_variants v
      left join dury_private.inventory i on i.variant_id=v.id and i.location_id='main'
      where v.active
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'sku',p.sku,'name',p.name,'category',p.category_id,'categoryLabel',c.name,
    'collection',p.collection,'price',p.price_pkr,'originalPrice',p.original_price_pkr,
    'description',p.description,'subtitle',p.subtitle,'craftsmanship',p.craftsmanship,
    'care',p.care,'fabric',p.fabric,'badge',p.badge,'featured',p.featured,'createdAt',p.created_at,
    'images',(select jsonb_agg(url order by position) from public.product_images where product_id=p.id),
    'sizes',(select jsonb_agg(size order by pos,size) from
      (select size,min(size_position) pos from variants where product_id=p.id group by size) s),
    'colors',(select jsonb_agg(jsonb_build_object('name',color,'hex',color_hex) order by pos,color) from
      (select color,color_hex,min(color_position) pos from variants where product_id=p.id group by color,color_hex) v),
    'stock',(select sum(available) from variants where product_id=p.id),
    'options',(select jsonb_agg(jsonb_build_object('id',id,'size',size,'color',color,'available',available,'price',price_pkr,'sku',sku,'photo',photo)
      order by available desc,size_position,color_position) from variants where product_id=p.id)
    ) order by p.featured desc,p.created_at desc,p.id),'[]'::jsonb)
  from public.products p join public.categories c on c.id=p.category_id
  where p.status='active' and exists(select from variants v where v.product_id=p.id)
$$;


create or replace function public.dury_checkout(ticket uuid, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  pos boolean := payload->>'channel'='pos';
  client jsonb := payload->'customer';
  method text := payload->>'method';
  phone text := regexp_replace(client->>'phone','[^0-9]','','g');
  customer_key uuid;
  request_digest text := md5(payload::text || coalesce(auth.uid()::text,'guest'));
  ref text;
  prev dury_private.orders;
  line jsonb;
  v record;
  n int;
  units int := 0;
  gross int := 0;
  delivery int := 0;
  discount_rate int := 0;
  tax_rate int := 0;
  discount int;
  tax int;
  amount int;
  tender int;
  split_cash integer;
  session_id uuid;
  clerk text;
  running int := 0;
  allocated int := 0;
  next_amount int;
  receipt jsonb;
  lines jsonb := '[]';
begin
  if ticket is null or pos is null or payload->>'channel' not in ('pos','web') or method is null
      or jsonb_typeof(client) is distinct from 'object' or length(payload::text)>60000
      or jsonb_typeof(payload->'items') is distinct from 'array'
      or jsonb_array_length(payload->'items') not between 1 and 100 then raise exception 'Invalid checkout.'; end if;
  if exists(select from jsonb_each(client) where jsonb_typeof(value)<>'string') then raise exception 'Invalid customer fields.'; end if;
  if pos then
    if not coalesce(public.dury_role() in ('owner','manager','cashier'),false) then raise insufficient_privilege; end if;
    select email into clerk from auth.users where id=auth.uid();
    discount_rate := (payload->>'discount')::int;
    tax_rate := (payload->>'tax')::int;
    if discount_rate is null or discount_rate not in (0,5,10,15) or tax_rate is null or tax_rate not in (0,5,16)
      or method not in ('Cash','Card','Raast / Bank','Split') then raise exception 'Invalid POS totals.'; end if;
  elsif method not in ('cod','bank_transfer','card_demo') or coalesce(phone,'')=''
     or coalesce(btrim(client->>'fullName'),'')='' or coalesce(btrim(client->>'address'),'')=''
     or coalesce(payload->>'shipping','') not in ('standard','express') then raise exception 'Check delivery details.'; end if;

  perform pg_advisory_xact_lock(hashtextextended(ticket::text,0));
  select * into prev from dury_private.orders where id=ticket;
  if found then
    if prev.request_hash<>request_digest then raise exception 'Order already submitted.'; end if;
    return jsonb_build_object('reference',prev.reference,'total',prev.total,'createdAt',prev.placed);
  end if;
  if pos then select id into session_id from dury_private.shifts where actor=auth.uid() and closed is null for update;end if;
  ref := case when pos then 'DRY-POS-' else 'DRY-ORD-' end || upper(left(replace(ticket::text,'-',''),12));
  -- Lock product rows in the same order as counts and fulfillment before reading availability.
  perform p.id from public.products p where p.id in
    (select product_id from public.product_variants where id in
      (select (value->>'id')::uuid from jsonb_array_elements(payload->'items'))) order by p.id for update;
  for line in select value from jsonb_array_elements(payload->'items') loop
    n := (line->>'quantity')::int;
    units := units+n;
    if n is null or n<1 or units>100 then raise exception 'Select between 1 and 100 units per order.'; end if;
    select pv.*,p.name,coalesce(pv.sku,p.sku) as product_sku,coalesce(pv.price_pkr,p.price_pkr) as selling into v from public.product_variants pv
      join public.products p on p.id=pv.product_id
      where pv.id=(line->>'id')::uuid and pv.active and p.status='active';
    if not found or v.selling is distinct from (line->>'price')::int then
      raise exception 'Product or price changed. Refresh your bag.'; end if;
    perform dury_private.move(v.id,case when pos then -n else 0 end,case when pos then 0 else n end,
      ref || case when pos then ' sale' else ' reserved' end);
    update public.products set revision=revision+1 where id=v.product_id;
    gross := gross + n*v.selling;
    lines := lines || jsonb_build_object('variant',v.id,'productId',v.product_id,'productName',v.name,'sku',v.product_sku,
      'size',v.size,'color',v.color,'quantity',n,'unitPrice',v.selling,'lineTotal',v.selling*n);
  end loop;
  if not pos then
    delivery := case when payload->>'shipping'='express' then 450 when gross>=20000 then 0 else 250 end;
  end if;
  discount := round(gross::numeric*discount_rate/100);
  tax := round((gross-discount)::numeric*tax_rate/100);
  amount := gross-discount+tax+delivery;
  tender := case when method='Cash' then (payload->>'tender')::int else amount end;
  if tender is null or tender<amount or amount is distinct from (payload->>'total')::int then
    raise exception 'Check the amount and refresh prices.'; end if;

  if coalesce(phone,'')<>'' then
    insert into dury_private.customers(contact_key,name,phone,email)
      values(phone,coalesce(client->>'fullName',''),client->>'phone',coalesce(client->>'email',''))
      on conflict(contact_key) do update set contact_key=excluded.contact_key returning id into customer_key;
  end if;
  if method='Split' then
    split_cash:=(payload->>'cash')::int;
    if split_cash is null or split_cash<=0 or split_cash>=amount then
      raise exception 'Both cash and card amounts must be positive.';
    end if;
  end if;
  receipt := jsonb_build_object('cashPortion',split_cash,'cardPortion',amount-split_cash,'id',ticket,'receiptNumber',ref,'timestamp',now(),'cashier',clerk,
    'customerName',client->>'fullName','customerPhone',client->>'phone','items',lines,'subtotal',gross,
    'discountPercent',discount_rate,'discountAmount',discount,'taxPercent',tax_rate,'taxAmount',tax,
    'grandTotal',amount,'paymentMethod',method,'tenderedAmount',tender,'changeAmount',tender-amount,'shipping',payload->>'shipping');
  insert into dury_private.orders(shift_id,id,request_hash,reference,channel,customer_id,customer,actor,state,paid,payment,subtotal,shipping,total,details)
    values(session_id,ticket,request_digest,ref,payload->>'channel',customer_key,client,auth.uid(),
      case when pos then 'Delivered' else 'Pending' end,pos,method,gross,delivery,amount,receipt);
  for line in select value from jsonb_array_elements(lines) loop
    for j in 1..(line->>'quantity')::int loop
      running := running + (line->>'unitPrice')::int;
      next_amount := round(running::numeric*(amount-delivery)/gross);
      insert into dury_private.sold_units(order_id,variant_id,name,sku,size,color,price,net)
        values(ticket,(line->>'variant')::uuid,line->>'productName',line->>'sku',line->>'size',line->>'color',
          (line->>'unitPrice')::int,next_amount-allocated);
      allocated := next_amount;
    end loop;
  end loop;
  return jsonb_build_object('reference',ref,'total',amount,'createdAt',now());
end $$;


create or replace function public.dury_sales() returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.dury_role() in ('owner','manager'),false) then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'accounts',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'email',u.email,'points',a.points,'credit',a.credit,'profile',a.profile)) from dury_private.accounts a join auth.users u on u.id=a.id),'[]'::jsonb),
    'customers',coalesce((select jsonb_agg(to_jsonb(c)-'contact_key' order by c.name) from dury_private.customers c),'[]'::jsonb),
    'orders',coalesce((select jsonb_agg((to_jsonb(o)-'request_hash'-'actor') || jsonb_build_object(
      'requests',coalesce((select jsonb_agg(to_jsonb(r)) from dury_private.requests r join dury_private.sold_units q on q.id=r.unit_id where q.order_id=o.id),'[]'::jsonb),
      'units',(select jsonb_agg(to_jsonb(s) || jsonb_build_object('productId',v.product_id) order by s.id)
        from dury_private.sold_units s join public.product_variants v on v.id=s.variant_id where s.order_id=o.id),
      'events',coalesce((select jsonb_agg(jsonb_build_object('time',e.happened,'description',e.description,'actor',u.email)
        order by e.happened desc) from dury_private.order_events e left join auth.users u on u.id=e.actor where e.order_id=o.id),'[]'::jsonb)
      ) order by o.placed desc) from dury_private.orders o),'[]'::jsonb));
end $$;


create or replace function public.dury_process(ticket uuid, expected_revision integer, action text, unit uuid default null,
  replacement uuid default null, note text default '')
returns void language plpgsql security definer set search_path='' as $$
declare
  o dury_private.orders;
  item dury_private.sold_units;
  target public.product_variants;
  entry record;
  label text := action;
  new_price int;
  access_role text:=public.dury_role();
begin
  if not coalesce(access_role in ('owner','manager','cashier'),false) then raise insufficient_privilege; end if;
  select * into strict o from dury_private.orders where id=ticket for update;
  if access_role='cashier' and (o.channel<>'pos' or o.actor is distinct from auth.uid() or action not in ('Return','Damaged','Exchange')) then raise insufficient_privilege; end if;
  if expected_revision is distinct from o.revision then raise exception 'Order changed. Refresh and retry.'; end if;
  if o.state in ('Cancelled','Returned') then raise exception 'Order already closed.'; end if;
  perform p.id from public.products p where p.id in (
    select pv.product_id from dury_private.sold_units s join public.product_variants pv on pv.id=s.variant_id where s.order_id=ticket union select product_id from public.product_variants where id=replacement
  ) order by p.id for update;
  if action='Partial' and o.state='Delivered' then
    select * into strict item from dury_private.sold_units where order_id=ticket and id=unit and not returned;
    new_price:=split_part(note,'|',1)::int;
    if new_price is null or new_price<=0 or new_price>=item.net or btrim(split_part(note,'|',2))='' then raise exception 'Invalid partial credit.'; end if;
    update dury_private.sold_units set net=net-new_price where id=unit;
    o.refunded:=o.refunded+new_price;
    label:='Partial credit '||item.sku;
  elsif action='Paid' and not o.paid then
    o.paid := true;
  elsif (action='Confirmed' and o.state='Pending') or (action='Packed' and o.state='Confirmed')
     or (action='Delivered' and o.state='Shipped') then
    o.state := action;
  elsif (action='Shipped' and o.state='Packed') or
        (action='Cancelled' and o.state in ('Pending','Confirmed','Packed')) then
    for entry in select variant_id,count(*)::int n from dury_private.sold_units where order_id=ticket group by variant_id loop
      perform dury_private.move(entry.variant_id,case when action='Shipped' then -entry.n else 0 end,
        -entry.n,o.reference || ' ' || action);
      update public.products set revision=revision+1 where id=(select product_id from public.product_variants where id=entry.variant_id);
    end loop;
    if action='Cancelled' and o.paid then o.refunded:=o.total; end if;
    o.state:=action;
  elsif action in ('Return','Damaged','Exchange') and o.state='Delivered' then
    if length(coalesce(btrim(note),'')) not between 1 and 300 then raise exception 'Enter a return reason.'; end if;
    select * into item from dury_private.sold_units where order_id=ticket and id=unit and not returned;
    if not found then raise exception 'Unit already returned or missing.'; end if;
    label:=action || ' · ' || item.sku || ' ' || item.color || ' / ' || item.size;
    update dury_private.requests set state='Resolved' where state='Pending' and unit_id=item.id;
    if action<>'Damaged' then
      perform dury_private.move(item.variant_id,1,0,o.reference || ' ' || action || ' received');
    end if;
    update public.products set revision=revision+1 where id=(select product_id from public.product_variants where id=item.variant_id);
    if action in ('Return','Damaged') then
      update dury_private.sold_units set returned=true,damaged=(action='Damaged') where id=unit;
      o.refunded:=o.refunded+item.net;
      if not exists(select from dury_private.sold_units where order_id=ticket and not returned) then o.state:='Returned'; end if;
    else
      select * into target from public.product_variants where id=replacement and active and id<>item.variant_id
        and exists(select from public.products p where p.id=product_id and p.status='active');
      if not found then raise exception 'Choose a different published variant.'; end if;
      perform dury_private.move(target.id,-1,0,o.reference || ' exchange issued');
      update public.products set revision=revision+1 where id=target.product_id returning coalesce(target.price_pkr,price_pkr) into new_price;
      if target.product_id=(select product_id from public.product_variants where id=item.variant_id) and new_price=item.price then new_price:=item.net;end if;
      label:=label||' to '||(select name from public.products where id=target.product_id)||' (PKR difference '||(new_price-item.net)||')';
      if new_price>item.net then o.total:=o.total+new_price-item.net; else o.refunded:=o.refunded+item.net-new_price;end if;
      update dury_private.sold_units s set variant_id=target.id,size=target.size,color=target.color,name=p.name,sku=coalesce(target.sku,p.sku),
        net=new_price,price=coalesce(target.price_pkr,p.price_pkr) from public.products p where p.id=target.product_id and s.id=unit;
      label:=label || ' → ' || target.color || ' / ' || target.size;
    end if;
  else raise exception 'Invalid order transition.'; end if;
  update dury_private.orders set total=o.total,revision=revision+1,state=o.state,paid=o.paid,refunded=o.refunded where id=ticket;
  insert into dury_private.order_events(order_id,actor,description) values(ticket,auth.uid(),label ||
    case when coalesce(btrim(note),'')='' then '' else ' · ' || left(note,300) end);
end $$;




create function public.dury_register_orders() returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.dury_role() in ('owner','manager','cashier'),false) then raise insufficient_privilege;end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'reference',o.reference,'revision',o.revision,'state',o.state,
    'events',(select jsonb_agg(description order by happened desc) from dury_private.order_events where order_id=o.id),
    'units',(select jsonb_agg(to_jsonb(s)||jsonb_build_object('productId',v.product_id)) from dury_private.sold_units s
      join public.product_variants v on v.id=s.variant_id where s.order_id=o.id)) order by o.placed desc)
    from dury_private.orders o where channel='pos' and actor=auth.uid()),'[]'::jsonb);
end $$;
revoke all on function public.dury_register_orders() from public,anon;
grant execute on function public.dury_register_orders() to authenticated;
