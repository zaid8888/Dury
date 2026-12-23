-- Only active variants with allocated stock can be purchased.
create function public.dury_publish(product text, expected_revision int, publish boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.dury_role() in ('owner','manager'),false) then raise insufficient_privilege; end if;
  perform 1 from public.products where id=product and revision=expected_revision and status in ('draft','active') for update;
  if not found or publish is null then raise exception 'Refresh the catalog before changing visibility.'; end if;
  if publish and not exists(select from dury_private.inventory where product_id=product and location_id='main'
    and variant_id is not null and on_hand>reserved) then raise exception 'Assign at least one available unit first.'; end if;
  update public.product_variants set active=publish where product_id=product;
  update public.products set status=case when publish then 'active' else 'draft' end,revision=revision+1 where id=product;
end $$;

create function public.dury_store() returns jsonb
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
    'options',(select jsonb_agg(jsonb_build_object('id',id,'size',size,'color',color,'available',available)
      order by available desc,size_position,color_position) from variants where product_id=p.id)
    ) order by p.featured desc,p.created_at desc,p.id),'[]'::jsonb)
  from public.products p join public.categories c on c.id=p.category_id
  where p.status='active' and exists(select from variants v where v.product_id=p.id)
$$;

create table dury_private.customers(
  id uuid primary key default gen_random_uuid(),
  contact_key text unique not null,
  name text not null, phone text not null, email text not null,
  notes text not null default ''
);
create table dury_private.orders(
  id uuid primary key,
  request_hash text not null,
  reference text unique not null,
  placed timestamptz not null default now(),
  channel text not null check(channel in ('web','pos')),
  customer_id uuid references dury_private.customers,
  customer jsonb not null,
  actor uuid references auth.users,
  state text not null check(state in ('Pending','Confirmed','Packed','Shipped','Delivered','Cancelled','Returned')),
  paid boolean not null,
  payment text not null,
  subtotal integer not null, shipping integer not null,
  total integer not null check(total>=0),
  refunded integer not null default 0 check(refunded between 0 and total),
  details jsonb not null,
  revision int not null default 1
);
-- One row per sold unit allows partial returns and repeated equal-value exchanges.
create table dury_private.sold_units(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references dury_private.orders,
  variant_id uuid not null references public.product_variants,
  name text not null, sku text not null, size text not null, color text not null,
  price int not null, net int not null, returned boolean not null default false
);
create index sold_by_order on dury_private.sold_units(order_id);
create table dury_private.order_events(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references dury_private.orders,
  happened timestamptz not null default now(),
  actor uuid references auth.users, description text not null
);
create index events_by_order on dury_private.order_events(order_id);
revoke all on dury_private.customers,dury_private.orders,dury_private.sold_units,dury_private.order_events from public,anon,authenticated;

create function dury_private.move(variant uuid, physical int, hold int, label text)
returns void language plpgsql set search_path='' as $$
declare bucket uuid;
begin
  update dury_private.inventory set on_hand=on_hand+physical,reserved=reserved+hold
    where variant_id=variant and location_id='main' and reserved+hold between 0 and on_hand+physical returning id into bucket;
  if not found then raise exception 'Insufficient available stock. Refresh and check the selected variants.'; end if;
  insert into dury_private.inventory_movements(inventory_id,on_hand_delta,reserved_delta,reason,actor)
    values(bucket,physical,hold,label,auth.uid());
end $$;
revoke all on function dury_private.move(uuid,int,int,text) from public,anon,authenticated;

create function public.dury_checkout(ticket uuid, payload jsonb)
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
  ref := case when pos then 'DRY-POS-' else 'DRY-ORD-' end || upper(left(replace(ticket::text,'-',''),12));
  -- Lock product rows in the same order as counts and fulfillment before reading availability.
  perform p.id from public.products p where p.id in
    (select product_id from public.product_variants where id in
      (select (value->>'id')::uuid from jsonb_array_elements(payload->'items'))) order by p.id for update;
  for line in select value from jsonb_array_elements(payload->'items') loop
    n := (line->>'quantity')::int;
    units := units+n;
    if n is null or n<1 or units>100 then raise exception 'Select between 1 and 100 units per order.'; end if;
    select pv.*,p.name,p.sku as product_sku,p.price_pkr into v from public.product_variants pv
      join public.products p on p.id=pv.product_id
      where pv.id=(line->>'id')::uuid and pv.active and p.status='active';
    if not found or v.price_pkr is distinct from (line->>'price')::int then
      raise exception 'Product or price changed. Refresh your bag.'; end if;
    perform dury_private.move(v.id,case when pos then -n else 0 end,case when pos then 0 else n end,
      ref || case when pos then ' sale' else ' reserved' end);
    update public.products set revision=revision+1 where id=v.product_id;
    gross := gross + n*v.price_pkr;
    lines := lines || jsonb_build_object('variant',v.id,'productId',v.product_id,'productName',v.name,'sku',v.product_sku,
      'size',v.size,'color',v.color,'quantity',n,'unitPrice',v.price_pkr,'lineTotal',v.price_pkr*n);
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
  receipt := jsonb_build_object('id',ticket,'receiptNumber',ref,'timestamp',now(),'cashier',clerk,
    'customerName',client->>'fullName','customerPhone',client->>'phone','items',lines,'subtotal',gross,
    'discountPercent',discount_rate,'discountAmount',discount,'taxPercent',tax_rate,'taxAmount',tax,
    'grandTotal',amount,'paymentMethod',method,'tenderedAmount',tender,'changeAmount',tender-amount,'shipping',payload->>'shipping');
  insert into dury_private.orders(id,request_hash,reference,channel,customer_id,customer,actor,state,paid,payment,subtotal,shipping,total,details)
    values(ticket,request_digest,ref,payload->>'channel',customer_key,client,auth.uid(),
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

create function public.dury_process(ticket uuid, expected_revision integer, action text, unit uuid default null,
  replacement uuid default null, note text default '')
returns void language plpgsql security definer set search_path='' as $$
declare
  o dury_private.orders;
  item dury_private.sold_units;
  target public.product_variants;
  entry record;
  label text := action;
begin
  if not coalesce(public.dury_role() in ('owner','manager'),false) then raise insufficient_privilege; end if;
  select * into strict o from dury_private.orders where id=ticket for update;
  if expected_revision is distinct from o.revision then raise exception 'Order changed. Refresh and retry.'; end if;
  if o.state in ('Cancelled','Returned') then raise exception 'Order already closed.'; end if;
  perform p.id from public.products p where p.id in (
    select pv.product_id from dury_private.sold_units s join public.product_variants pv on pv.id=s.variant_id where s.order_id=ticket
  ) order by p.id for update;
  if action='Paid' and not o.paid then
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
  elsif action in ('Return','Exchange') and o.state='Delivered' then
    if length(coalesce(btrim(note),'')) not between 1 and 300 then raise exception 'Enter a return reason.'; end if;
    select * into item from dury_private.sold_units where order_id=ticket and id=unit and not returned;
    if not found then raise exception 'Unit already returned or missing.'; end if;
    label:=action || ' · ' || item.sku || ' ' || item.color || ' / ' || item.size;
    perform dury_private.move(item.variant_id,1,0,o.reference || ' ' || action || ' received');
    update public.products set revision=revision+1 where id=(select product_id from public.product_variants where id=item.variant_id);
    if action='Return' then
      update dury_private.sold_units set returned=true where id=unit;
      o.refunded:=o.refunded+item.net;
      if not exists(select from dury_private.sold_units where order_id=ticket and not returned) then o.state:='Returned'; end if;
    else
      select * into target from public.product_variants where id=replacement and active and id<>item.variant_id
        and product_id=(select product_id from public.product_variants where id=item.variant_id);
      if not found then raise exception 'Choose another published variant of the same garment.'; end if;
      perform dury_private.move(target.id,-1,0,o.reference || ' exchange issued');
      update dury_private.sold_units set variant_id=target.id,size=target.size,color=target.color where id=unit;
      label:=label || ' → ' || target.color || ' / ' || target.size;
    end if;
  else raise exception 'Invalid order transition.'; end if;
  update dury_private.orders set revision=revision+1,state=o.state,paid=o.paid,refunded=o.refunded where id=ticket;
  insert into dury_private.order_events(order_id,actor,description) values(ticket,auth.uid(),label ||
    case when coalesce(btrim(note),'')='' then '' else ' · ' || left(note,300) end);
end $$;

create function public.dury_customer(client uuid, name text, email text, notes text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.dury_role() in ('owner','manager'),false) then raise insufficient_privilege; end if;
  if coalesce(btrim(name),'')='' then raise exception 'Enter a name.'; end if;
  update dury_private.customers set name=btrim(dury_customer.name),email=btrim(dury_customer.email),notes=dury_customer.notes
    where id=client;
end $$;

create function public.dury_sales() returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.dury_role() in ('owner','manager'),false) then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'customers',coalesce((select jsonb_agg(to_jsonb(c)-'contact_key' order by c.name) from dury_private.customers c),'[]'::jsonb),
    'orders',coalesce((select jsonb_agg((to_jsonb(o)-'request_hash'-'actor') || jsonb_build_object(
      'units',(select jsonb_agg(to_jsonb(s) || jsonb_build_object('productId',v.product_id) order by s.id)
        from dury_private.sold_units s join public.product_variants v on v.id=s.variant_id where s.order_id=o.id),
      'events',coalesce((select jsonb_agg(jsonb_build_object('time',e.happened,'description',e.description,'actor',u.email)
        order by e.happened desc) from dury_private.order_events e left join auth.users u on u.id=e.actor where e.order_id=o.id),'[]'::jsonb)
      ) order by o.placed desc) from dury_private.orders o),'[]'::jsonb));
end $$;

create function public.dury_receipts() returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.dury_role() in ('owner','manager','cashier'),false) then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(details order by placed desc) from dury_private.orders
    where channel='pos' and (actor=auth.uid() or public.dury_role() in ('owner','manager'))),'[]'::jsonb);
end $$;

revoke all on function public.dury_store(),public.dury_publish(text,int,boolean),public.dury_checkout(uuid,jsonb),
  public.dury_process(uuid,int,text,uuid,uuid,text),public.dury_customer(uuid,text,text,text),
  public.dury_sales(),public.dury_receipts() from public,anon,authenticated;
grant execute on function public.dury_store(),public.dury_checkout(uuid,jsonb) to anon,authenticated;
grant execute on function public.dury_publish(text,int,boolean),public.dury_process(uuid,int,text,uuid,uuid,text),
  public.dury_customer(uuid,text,text,text),public.dury_sales(),public.dury_receipts() to authenticated;


-- unallocated balance. A physical recount explicitly changes the total.
create or replace function public.dury_count(
  product text, expected_revision integer, operation text,
  counts jsonb, note text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.products;
  b dury_private.inventory;
  entry record;
  difference integer;
  moved integer := 0;
  label text;
begin
  if not coalesce(public.dury_role() in ('owner','manager','inventory'),false) then
    raise insufficient_privilege;
  end if;
  if operation is null or operation not in ('allocate','recount')
      or length(coalesce(btrim(note),'')) not between 1 and 240
      or jsonb_typeof(counts) is distinct from 'object' or counts='{}'::jsonb then
    raise exception 'Choose a stock operation, counts and reason.';
  end if;
  select * into strict p from public.products where id=product for update;
  if p.status = 'archived' then raise exception 'Restore archived products before counting.'; end if;
  if p.revision is distinct from expected_revision then
    raise exception 'Product changed. Refresh before counting again.';
  end if;
  label := case operation when 'allocate' then 'Allocation' else 'Count' end || ' - ' || btrim(note);
  for entry in select * from jsonb_each(counts) loop
    if jsonb_typeof(entry.value) <> 'number' or entry.value::text !~ '^[0-9]+$' then
      raise exception 'Use whole, nonnegative quantities.';
    end if;
    if entry.key = 'unallocated' and operation='recount' then
      select * into strict b from dury_private.inventory
        where product_id=product and location_id='main' and variant_id is null for update;
    else
      if not exists(select from public.product_variants where product_id=product and id::text=entry.key) then
        raise exception 'Unknown variant for this product.';
      end if;
      insert into dury_private.inventory(location_id,product_id,variant_id)
        values ('main',product,entry.key::uuid) on conflict do nothing;
      select * into strict b from dury_private.inventory
        where product_id=product and location_id='main' and variant_id=entry.key::uuid for update;
    end if;
    difference := entry.value::integer - b.on_hand;
    if entry.value::integer < b.reserved then raise exception 'Count is below reserved stock.'; end if;
    if difference <> 0 then
      update dury_private.inventory set on_hand=entry.value::integer where id=b.id;
      insert into dury_private.inventory_movements(inventory_id,on_hand_delta,reserved_delta,reason,actor)
        values(b.id,difference,0,label,auth.uid());
      moved := moved + difference;
    end if;
  end loop;
  if operation='allocate' and moved<>0 then
    select * into strict b from dury_private.inventory
      where product_id=product and location_id='main' and variant_id is null for update;
    if b.on_hand < moved then raise exception 'Allocation exceeds unallocated stock.'; end if;
    update dury_private.inventory set on_hand=on_hand-moved where id=b.id;
    insert into dury_private.inventory_movements(inventory_id,on_hand_delta,reserved_delta,reason,actor)
      values(b.id,-moved,0,label,auth.uid());
  end if;
  update public.products set revision=revision+1 where id=product;
end
$$;

revoke all on function public.dury_inventory(),public.dury_count(text,integer,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.dury_inventory(),public.dury_count(text,integer,text,jsonb,text) to authenticated;

-- One consistent read of the main boutique, including archived physical stock.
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
        'onHand',coalesce(i.on_hand,0),'reserved',coalesce(i.reserved,0),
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
