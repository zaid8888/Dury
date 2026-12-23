-- Batch balances follow the physical movement ledger, including sales and purchasing.
begin;
set local lock_timeout = '5s';
lock table dury_private.inventory,dury_private.inventory_movements in share row exclusive mode;
insert into dury_private.locations(id,name) values('damage','Damaged · quarantine');
create unique index distinct_location_names on dury_private.locations(lower(name));
alter table dury_private.inventory add column minimum int check(minimum>=0),
  add column target int check(target>=minimum), add column version bigint not null default 0;
create table dury_private.batches(
  id uuid primary key default gen_random_uuid(), code bigint generated always as identity unique,
  source text not null, received timestamptz not null default now(), cost integer check(cost>0)
);
create table dury_private.batch_balances(
  bucket uuid references dury_private.inventory, batch uuid references dury_private.batches,
  qty integer not null check(qty>=0),primary key(bucket,batch)
);
create table dury_private.batch_log(
  movement uuid references dury_private.inventory_movements,batch uuid references dury_private.batches,
  delta int not null, primary key(movement,batch)
);
create table dury_private.adjustments(
  id uuid primary key, bucket uuid not null references dury_private.inventory,
  expected bigint not null, previous int not null, counted int not null check(counted>=0),
  note text not null, submitted uuid not null references auth.users, created timestamptz not null default now(),
  status text not null default 'Pending', reviewed uuid references auth.users, decided timestamptz
);
create index stock_reviews on dury_private.adjustments(bucket,status);
revoke all on dury_private.batches,dury_private.batch_balances,dury_private.batch_log,dury_private.adjustments from public,anon,authenticated;
alter table dury_private.inventory_movements add column link uuid;
create index movement_links on dury_private.inventory_movements(link) where link is not null;
create index movement_times on dury_private.inventory_movements(inventory_id,created_at desc);

do $$
declare r record; bid uuid;
begin
  for r in select * from dury_private.inventory where on_hand>0 loop
    insert into dury_private.batches(source,received)
      values('Opening',coalesce((select min(created_at) from dury_private.inventory_movements where inventory_id=r.id and on_hand_delta>0),now()))
      returning id into bid;
    insert into dury_private.batch_balances values(r.id,bid,r.on_hand);
  end loop;
end $$;

create function dury_private.track_batch() returns trigger language plpgsql set search_path='' as $$
declare
  part record;
  left_qty int:=abs(new.on_hand_delta);
  n int;
  bid uuid;
  preferred uuid:=nullif(current_setting('dury.batch',true),'')::uuid;
  po text:=nullif(current_setting('dury.receipt',true),'');
begin
  update dury_private.inventory set version=version+1 where id=new.inventory_id;
  if left_qty=0 then return new;end if;
  if new.on_hand_delta<0 then
    for part in select b.batch,b.qty from dury_private.batch_balances b join dury_private.batches t on t.id=b.batch
      where b.bucket=new.inventory_id and b.qty>0 and (preferred is null or b.batch=preferred)
      order by (po is not null and t.source=po) desc,t.received,t.code for update of b loop
      n:=least(part.qty,left_qty);
      update dury_private.batch_balances set qty=qty-n where bucket=new.inventory_id and batch=part.batch;
      insert into dury_private.batch_log values(new.id,part.batch,-n);
      left_qty:=left_qty-n;
      exit when left_qty=0;
    end loop;
    if left_qty>0 then raise exception 'Insufficient units in batch. Refresh and retry.';end if;
  elsif new.link is null then
    insert into dury_private.batches(source,cost) values(coalesce(po,'Stock entry'),nullif(current_setting('dury.unit_cost',true),'')::int)
      returning id into bid;
    insert into dury_private.batch_balances values(new.inventory_id,bid,left_qty);
    insert into dury_private.batch_log values(new.id,bid,left_qty);
  end if;
  return new;
end $$;
create trigger track_stock after insert on dury_private.inventory_movements for each row execute function dury_private.track_batch();

-- Match both sides after all movements have posted, even when a positive allocation comes first.
create function dury_private.finish_transfer(pair uuid) returns void language plpgsql set search_path='' as $$
declare incoming record; part record; n int; remaining int;
begin
  for incoming in select * from dury_private.inventory_movements where link=pair and on_hand_delta>0 order by id loop
    remaining:=incoming.on_hand_delta;
    for part in select l.batch,-sum(l.delta) qty from dury_private.inventory_movements m
      join dury_private.batch_log l on m.id=l.movement join dury_private.batches b on b.id=l.batch
      where m.link=pair group by l.batch,b.received,b.code having sum(l.delta)<0 order by b.received,b.code loop
      n:=least(remaining,part.qty);
      insert into dury_private.batch_balances as bal values(incoming.inventory_id,part.batch,n)
        on conflict(bucket,batch) do update set qty=bal.qty+excluded.qty;
      insert into dury_private.batch_log values(incoming.id,part.batch,n);
      remaining:=remaining-n;
      exit when remaining=0;
    end loop;
    if remaining<>0 then raise exception 'Batch movement mismatch.';end if;
  end loop;
  if (select sum(on_hand_delta) from dury_private.inventory_movements where link=pair)<>0 then raise exception 'Transfer mismatch.';end if;
end $$;

alter table dury_private.inventory_movements alter column link set default nullif(current_setting('dury.pair',true),'')::uuid;

create or replace function public.dury_count(product text, expected_revision integer, operation text, counts jsonb, note text)
returns void language plpgsql security definer set search_path='' as $$
declare pair uuid:=gen_random_uuid();
begin
  perform dury_private.require_action('count');
  if operation='recount' and public.dury_role()<>'owner' then raise exception 'Submit stock corrections in Locations for review.';end if;
  if operation='allocate' then perform set_config('dury.pair',pair::text,true);end if;
  perform dury_private.dury_count($1,$2,$3,$4,$5);
  if operation='allocate' then
    perform set_config('dury.pair','',true);
    perform dury_private.finish_transfer(pair);
  end if;
  perform dury_private.record_staff(operation,product);
end $$;

create or replace function public.dury_change(action text,item jsonb,reason text default '') returns void
language plpgsql security definer set search_path='' as $$
begin
  perform dury_private.require_action(case when action='adjust' then 'count' end);
  if action='adjust' and public.dury_role()<>'owner' then raise exception 'Submit stock corrections in Locations for review.';end if;
  perform dury_private.dury_change($1,$2,$3);
  perform dury_private.record_staff('Product · '||action,coalesce(item->>'sku',item->>'id'));
end $$;

create function public.dury_locations(op text default 'list',args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  staff text:=public.dury_role();
  manager boolean:=staff in ('owner','manager');
  site text:=args->>'site';
  dest text:=args->>'dest';
  garment text:=args->>'product';
  option_id uuid:=(args->>'variant')::uuid;
  pair uuid:=(args->>'id')::uuid;
  amount int:=(args->>'qty')::int;
  memo text:=left(btrim(coalesce(args->>'note','')),240);
  b dury_private.inventory;
  other uuid;
  req dury_private.adjustments;
  label text;
  delta int;
begin
  if not coalesce(staff in ('owner','manager','inventory'),false) then raise insufficient_privilege;end if;
  if op='alerts' then
    return jsonb_build_object(
      'low',(select count(*) from dury_private.inventory where minimum is not null and on_hand-reserved<=minimum and target>on_hand-reserved),
      'pending',(select count(*) from dury_private.adjustments where status='Pending'),
      'damaged',(select coalesce(sum(on_hand),0) from dury_private.inventory where location_id='damage'));
  end if;
  if op='location' then
    if not manager then raise insufficient_privilege;end if;
    if length(memo) not between 2 and 80 then raise exception 'Enter a location name.';end if;
    insert into dury_private.locations(id,name) values(gen_random_uuid()::text,memo);
    label:=memo;
  elsif op='cost' then
    if not manager then raise insufficient_privilege;end if;
    if amount is null or amount<1 or memo='' then raise exception 'Enter cost and reference.';end if;
    update dury_private.batches set cost=amount where id=(args->>'batch')::uuid and cost is null
      returning 'Batch '||code||' · PKR '||cost||' · '||memo into label;
    if not found then raise exception 'Refresh the batch cost.';end if;
  elsif op in ('transfer','count','policy','approve','reject') then
    perform dury_private.require_action('count');
    if op in ('approve','reject') then
      if not manager then raise insufficient_privilege;end if;
      select * into req from dury_private.adjustments where id=pair and status='Pending' for update;
      if not found then raise exception 'Already reviewed. Refresh.';end if;
      if req.submitted=auth.uid() and op='approve' then raise exception 'Another manager must approve this count.';end if;
      select product_id,variant_id,location_id into garment,option_id,site from dury_private.inventory where id=req.bucket;
      memo:=req.note;
    end if;
    perform 1 from public.products where id=garment for update;
    if not found or (option_id is not null and not exists(select from public.product_variants where id=option_id and product_id=garment))
      or not exists(select from dury_private.locations where id=site)
      or (option_id is null and (site<>'main' or op in ('transfer','policy'))) then raise exception 'Choose a valid location and variant.';end if;
    insert into dury_private.inventory(location_id,product_id,variant_id) values(site,garment,option_id) on conflict do nothing;
    select * into strict b from dury_private.inventory where product_id=garment and location_id=site and variant_id is not distinct from option_id for update;
    if op='policy' then
      if not manager or site='damage' then raise insufficient_privilege;end if;
      if not (args?'minimum' and args?'target') or ((args->>'minimum' is null)<>(args->>'target' is null)) then raise exception 'Enter both stock levels.';end if;
      update dury_private.inventory set minimum=(args->>'minimum')::int,target=(args->>'target')::int where id=b.id;
      label:='Reorder rule · '||b.id;
    elsif op in ('count','transfer') then
      if pair is null or amount is null or amount<0 or memo='' then raise exception 'Enter units and a reason.';end if;
      if b.version is distinct from (args->>'version')::bigint then raise exception 'Stock changed. Refresh before continuing.';end if;
      if op='count' then
        if amount<b.reserved then raise exception 'Count below reserved units.';end if;
        insert into dury_private.adjustments(id,bucket,expected,previous,counted,note,submitted,status)
          values(pair,b.id,b.version,b.on_hand,amount,memo,auth.uid(),case when amount=b.on_hand then 'Matched' else 'Pending' end);
        label:=b.on_hand||' → '||amount||' · '||memo;
      else
        if amount=0 or dest=site or not exists(select from dury_private.locations where id=dest)
          or b.on_hand-b.reserved<amount or exists(select from dury_private.inventory_movements where link=pair)
          then raise exception 'Check destination, available stock and previous transfers.';end if;
        if site='damage' and not manager then raise insufficient_privilege;end if;
        insert into dury_private.inventory(location_id,product_id,variant_id) values(dest,garment,option_id) on conflict do nothing;
        update dury_private.inventory set on_hand=on_hand+amount where location_id=dest and variant_id=option_id returning id into other;
        update dury_private.inventory set on_hand=on_hand-amount where id=b.id;
        label:=(select name from dury_private.locations where id=site)||' → '||(select name from dury_private.locations where id=dest)||' · '||memo;
        perform set_config('dury.batch',coalesce(args->>'batch',''),true);
        insert into dury_private.inventory_movements(inventory_id,on_hand_delta,reserved_delta,reason,actor,link)
          values(b.id,-amount,0,label,auth.uid(),pair),(other,amount,0,label,auth.uid(),pair);
        perform set_config('dury.batch','',true);
        perform dury_private.finish_transfer(pair);
        update public.products set revision=revision+1 where id=garment;
      end if;
    else
      if op='approve' then
        if req.expected<>b.version or req.counted<b.reserved then raise exception 'Stock changed. Reject and recount.';end if;
        delta:=req.counted-b.on_hand;
        update dury_private.inventory set on_hand=req.counted where id=b.id;
        insert into dury_private.inventory_movements(inventory_id,on_hand_delta,reserved_delta,reason,actor)
          values(b.id,delta,0,'Approved count · '||memo,auth.uid());
        update public.products set revision=revision+1 where id=garment;
      end if;
      update dury_private.adjustments set status=case op when 'approve' then 'Approved' else 'Rejected' end,
        reviewed=auth.uid(),decided=now() where id=req.id;
      label:=req.id||' · '||memo;
    end if;
  elsif op is distinct from 'list' then raise exception 'Unknown operation.';end if;
  if op<>'list' then perform dury_private.record_staff('Stock · '||op,label);end if;
  return jsonb_build_object(
    'lastSales',coalesce((select jsonb_object_agg(z.variant_id,z.last_sale) from (
      select u.variant_id,max(o.placed) last_sale from dury_private.sold_units u join dury_private.orders o on u.order_id=o.id
      where o.state in ('Shipped','Delivered') and not u.returned group by u.variant_id
    ) z),'{}'),
    'sites',(select jsonb_agg(s order by name) from dury_private.locations s),
    'stock',coalesce((select jsonb_agg(jsonb_build_object(
      'id',i.id,'site',i.location_id,'product',i.product_id,'variant',i.variant_id,'qty',i.on_hand,'reserved',i.reserved,
      'version',i.version,'minimum',i.minimum,'target',i.target,'batches',coalesce((
        select jsonb_agg(jsonb_build_object('id',t.id,'code',t.code,'source',t.source,'date',t.received,
          'qty',bal.qty,'cost',case when manager then t.cost end) order by t.received,t.code)
        from dury_private.batch_balances bal join dury_private.batches t on t.id=bal.batch where bal.bucket=i.id and bal.qty>0),'[]')))
      from dury_private.inventory i),'[]'),
    'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'bucket',a.bucket,'before',a.previous,'after',a.counted,
      'note',a.note,'time',a.created,'state',a.status,'mine',a.submitted=auth.uid(),'by',u.email,'reviewer',r.email) order by a.created desc)
      from dury_private.adjustments a join auth.users u on u.id=a.submitted left join auth.users r on r.id=a.reviewed),'[]'),
    'history',coalesce((select jsonb_agg(x) from (select m.inventory_id as bucket,m.reason,m.on_hand_delta as qty,m.created_at as time,u.email,
      (select string_agg('#'||t.code||' × '||abs(l.delta),', ') from dury_private.batch_log l join dury_private.batches t on t.id=l.batch where l.movement=m.id) as batches
      from dury_private.inventory_movements m left join auth.users u on u.id=m.actor where m.on_hand_delta<>0 order by m.created_at desc limit 300)x),'[]'));
end $$;
revoke all on function dury_private.track_batch(),dury_private.finish_transfer(uuid),public.dury_locations(text,jsonb) from public,anon,authenticated;
grant execute on function public.dury_locations(text,jsonb) to authenticated;
create or replace function public.dury_purchasing(op text default 'list',args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  p dury_private.purchase_orders;
  l dury_private.purchase_lines;
  x jsonb;
  product_key text;
  quantity int;
  amount bigint;
  balance bigint;
  description text;
  supplier_name text:=btrim(args->>'name');
  memo text:=left(btrim(coalesce(args->>'note','')),500);
  key_id uuid:=(args->>'id')::uuid;
begin
  if not coalesce(public.dury_role() in ('owner','manager'),false) then raise insufficient_privilege;end if;
  if op='supplier' then
    if coalesce(length(supplier_name),0) not between 1 and 120 then raise exception 'Enter a supplier name.';end if;
    if key_id is null then
      insert into dury_private.suppliers(name) values(supplier_name) returning id into key_id;
    else
      update dury_private.suppliers set revision=revision+1,name=supplier_name
        where id=key_id and revision=(args->>'revision')::int;
      if not found then raise exception 'Supplier changed. Refresh and retry.';end if;
    end if;
    update dury_private.suppliers set contact=args->>'contact',phone=args->>'phone',email=args->>'email',
      address=args->>'address',terms=args->>'terms' where id=key_id;
    perform dury_private.record_staff('Supplier saved',supplier_name);
  elsif op='order' then
    if jsonb_typeof(args->'lines') is distinct from 'array' or jsonb_array_length(args->'lines') not between 1 and 100 then
      raise exception 'Choose 1 to 100 variants.';end if;
    insert into dury_private.purchase_orders(id,supplier,expected,note)
      values(key_id,(args->>'supplier')::uuid,nullif(args->>'expected','')::date,memo) returning * into p;
    for x in select * from jsonb_array_elements(args->'lines') loop
      insert into dury_private.purchase_lines(po,variant,label,qty,cost)
        select p.id,v.id,concat_ws(' · ',coalesce(v.sku,g.sku),g.name,v.color,v.size),(x->>'qty')::int,(x->>'cost')::int
        from public.product_variants v join public.products g on g.id=v.product_id
        where v.id=(x->>'variant')::uuid and g.status<>'archived';
      if not found then raise exception 'Select an existing, non-archived variant.';end if;
    end loop;
    description:='Purchase order created. '||memo;
  elsif op in ('cancel','receive','return','invoice','payment','refund') then
    select * into p from dury_private.purchase_orders where id=key_id for update;
    if not found or p.cancelled or p.revision is distinct from (args->>'revision')::int then
      raise exception 'Order changed or closed. Refresh and retry.';end if;
    select sum((received-returned)::bigint*cost)-p.paid into balance from dury_private.purchase_lines where po=p.id;
    if op='cancel' then
      if p.invoice is not null or exists(select from dury_private.purchase_lines where po=p.id and received>0) then
        raise exception 'Only unreceived, uninvoiced orders can be cancelled.';end if;
      update dury_private.purchase_orders set cancelled=true where id=p.id;
      description:='Cancelled. '||memo;
    elsif op in ('receive','return') then
      perform dury_private.require_action('count');
      select * into l from dury_private.purchase_lines where po=p.id and variant=(args->>'variant')::uuid;
      quantity:=(args->>'qty')::int;
      if not found or quantity is null or quantity<1 or quantity>(case when op='receive' then l.qty-l.received else l.received-l.returned end) then
        raise exception 'Check the quantity against the order.';end if;
      if op='return' and memo='' then raise exception 'Enter a return reason.';end if;
      select g.id into product_key from public.product_variants v join public.products g on g.id=v.product_id
        where v.id=l.variant and (op='return' or g.status<>'archived') for update of g;
      if not found then raise exception 'Restore the archived garment before receiving stock.';end if;
      insert into dury_private.inventory(location_id,product_id,variant_id) values('main',product_key,l.variant) on conflict do nothing;
      perform set_config('dury.receipt','PO-'||p.number,true);
      if op='receive' then perform set_config('dury.unit_cost',l.cost::text,true);end if;
      perform dury_private.move(l.variant,case when op='receive' then quantity else -quantity end,0,'PO-'||p.number||' supplier '||op||' '||memo);
      perform set_config('dury.receipt','',true);
      perform set_config('dury.unit_cost','',true);
      update public.products set revision=revision+1 where id=product_key;
      update dury_private.purchase_lines set received=received+case when op='receive' then quantity else 0 end,
        returned=returned+case when op='return' then quantity else 0 end where po=p.id and variant=l.variant;
      description:=quantity||' × '||l.label||' · PKR '||(quantity::bigint*l.cost)||' '||memo;
    elsif op='invoice' then
      if p.invoice is not null or coalesce(length(btrim(args->>'invoice')),0) not between 1 and 100
        or args->>'issued' is null or args->>'due' is null then raise exception 'Enter invoice number, issue date and due date.';end if;
      update dury_private.purchase_orders set invoice=btrim(args->>'invoice'),issued=(args->>'issued')::date,due=(args->>'due')::date where id=p.id;
      description:='Invoice '||(args->>'invoice')||' due '||(args->>'due');
    else
      perform dury_private.require_action('wallet');
      amount:=(args->>'amount')::bigint;
      if p.invoice is null or memo='' or amount is null or amount<=0 or amount>(case when op='payment' then balance else -balance end) then
        raise exception 'Check invoiced balance, amount and reference.';end if;
      update dury_private.purchase_orders set paid=paid+case when op='payment' then amount else -amount end where id=p.id;
      description:='PKR '||amount||' · '||memo;
    end if;
    update dury_private.purchase_orders set revision=revision+1 where id=p.id;
  elsif op is distinct from 'list' then raise exception 'Unknown purchase operation.';end if;
  if p.id is not null then
    insert into dury_private.purchase_events(po,actor,action,details) values(p.id,auth.uid(),op,description);
    perform dury_private.record_staff('Purchasing · '||op,'PO-'||p.number);
  end if;
  return jsonb_build_object(
    'suppliers',coalesce((select jsonb_agg(s order by s.name) from dury_private.suppliers s),'[]'),
    'orders',coalesce((select jsonb_agg(to_jsonb(o)||jsonb_build_object(
      'lines',(select jsonb_agg(d order by d.label) from dury_private.purchase_lines d where d.po=o.id),
      'events',(select jsonb_agg(jsonb_build_object('time',e.happened,'email',u.email,'action',e.action,'details',e.details) order by e.id desc)
        from dury_private.purchase_events e join auth.users u on u.id=e.actor where e.po=o.id)
    ) order by o.number desc) from dury_private.purchase_orders o),'[]'));
end $$;
revoke all on function public.dury_purchasing(text,jsonb) from public,anon;
grant execute on function public.dury_purchasing(text,jsonb) to authenticated;
commit;
