begin;
alter table dury_private.orders add column expires_at timestamptz,
  add column expired boolean not null default false, add column courier text,add column waybill text,
  add column payment_ref text,add column paid_amount integer,add column credit_at_payment integer not null default 0,add column settled_refunds integer not null default 0;
create index orders_expiry on dury_private.orders(expires_at) where state='Pending' and not paid;
create unique index order_waybill on dury_private.orders(lower(courier),lower(waybill)) where waybill is not null;
create unique index bank_receipt on dury_private.orders(lower(payment_ref)) where payment='bank_transfer';
create table dury_private.tracking(
  ticket uuid primary key references dury_private.orders, secret uuid unique not null default gen_random_uuid()
);
create table dury_private.shipping_rates(
  country text not null,city text not null,standard integer not null check(standard between 0 and 1000000),
  express integer not null check(express between 0 and 1000000),primary key(country,city),
  check(country=lower(btrim(country)) and length(country) between 1 and 80 and city=lower(btrim(city)) and length(city)<=80)
);
insert into dury_private.shipping_rates values('pakistan','',250,450);
revoke all on dury_private.tracking,dury_private.shipping_rates from public,anon,authenticated;

create function public.dury_rates() returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_agg(s order by country,city) from dury_private.shipping_rates s
$$;
create function public.dury_track(ref text,pass text default '') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  select jsonb_build_object('reference',o.reference,'state',o.state,'expired',o.expired,'paid',o.paid,
    'courier',o.courier,'waybill',o.waybill,'placed',o.placed,'method',o.details->>'shipping',
    'expires',case when o.state='Pending' and not o.paid then o.expires_at end,
    'credit',o.refunded,'settled',o.settled_refunds,
    'timeline',coalesce((select jsonb_agg(jsonb_build_object('state',split_part(e.description,' · ',1),'time',e.happened) order by e.happened)
      from dury_private.order_events e where e.order_id=o.id and split_part(e.description,' · ',1) in ('Confirmed','Packed','Shipped','Delivered','Cancelled','Paid')),'[]'))
    into result from dury_private.orders o left join dury_private.tracking t on t.ticket=o.id
    where o.reference=upper(btrim(ref)) and o.channel='web' and (o.actor=auth.uid() or t.secret::text=lower(btrim(pass)));
  if result is null then raise exception 'Check the order reference and private tracking code.';end if;
  return result;
end $$;
revoke all on function public.dury_track(text,text),public.dury_rates() from public,anon,authenticated;
grant execute on function public.dury_track(text,text),public.dury_rates() to anon,authenticated;

create function dury_private.expire_web_orders() returns int language plpgsql security definer set search_path='' as $$
declare o record; entry record; n int:=0;
begin
  for o in select id,reference from dury_private.orders where channel='web' and state='Pending' and not paid and expires_at<=now()
    order by expires_at limit 100 for update skip locked loop
    perform p.id from public.products p where p.id in (select v.product_id from dury_private.sold_units s
      join public.product_variants v on v.id=s.variant_id where s.order_id=o.id) order by p.id for update;
    for entry in select variant_id,count(*)::int qty from dury_private.sold_units where order_id=o.id group by variant_id loop
      perform dury_private.move(entry.variant_id,0,-entry.qty,o.reference||' reservation expired');
      update public.products set revision=revision+1 where id=(select product_id from public.product_variants where id=entry.variant_id);
    end loop;
    update dury_private.orders set state='Cancelled',expired=true,revision=revision+1 where id=o.id;
    insert into dury_private.order_events(order_id,description) values(o.id,'Cancelled · Unconfirmed reservation expired');
    n:=n+1;
  end loop;
  return n;
end $$;
revoke all on function dury_private.expire_web_orders() from public,anon,authenticated;

-- Keep state transitions and stock posting in the original order processor.
create or replace function public.dury_process(ticket uuid,expected_revision integer,action text,unit uuid default null,replacement uuid default null,note text default '')
returns void language plpgsql security definer set search_path='' as $$
declare o dury_private.orders;
begin
  perform dury_private.require_action(case when action in ('Return','Exchange','Damaged','Partial') then 'returns' end);
  if action in ('Shipped','Paid') then raise exception 'Use shipment or payment details.';end if;
  select * into o from dury_private.orders where id=ticket for update;
  if o.state='Pending' and not o.paid and o.expires_at<=now() and action<>'Cancelled' then raise exception 'Reservation expired. Refresh after release.';end if;
  perform dury_private.dury_process($1,$2,$3,$4,$5,$6);
  perform dury_private.record_staff('Order · '||action,ticket::text);
end $$;

create function public.dury_delivery(op text,args jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  o dury_private.orders;
  staff text:=public.dury_role();
  provider text:=btrim(args->>'courier');
  reference_code text:=btrim(args->>'reference');
  amount int:=(args->>'amount')::int;
  nation text:=lower(btrim(args->>'country'));
  town text:=lower(btrim(coalesce(args->>'city','')));
  label text;
begin
  if not coalesce(staff in ('owner','manager'),false) then raise insufficient_privilege;end if;
  if op in ('rate','remove_rate') then
    if staff<>'owner' then raise insufficient_privilege;end if;
    if op='rate' then
      insert into dury_private.shipping_rates values(nation,town,(args->>'standard')::int,(args->>'express')::int)
        on conflict(country,city) do update set standard=excluded.standard,express=excluded.express;
    else
      if nation='pakistan' and town='' then raise exception 'Keep a domestic default.';end if;
      delete from dury_private.shipping_rates where country=nation and city=town;
    end if;
    perform dury_private.record_staff('Shipping · '||op,nation||' '||town);
    return;
  end if;
  select * into o from dury_private.orders where id=(args->>'id')::uuid and channel='web' for update;
  if not found or o.revision is distinct from (args->>'revision')::int then raise exception 'Order changed. Refresh and retry.';end if;
  if coalesce(length(reference_code),0) not between 1 and 100 then raise exception 'Enter a reference.';end if;
  if o.state='Pending' and not o.paid and o.expires_at<=now() then raise exception 'Reservation expired.';end if;
  if op='ship' then
    if o.state<>'Packed' or coalesce(length(provider),0) not between 1 and 80 then raise exception 'Pack the order and enter a courier.';end if;
    if o.payment='bank_transfer' and not o.paid then raise exception 'Verify the transfer before shipping.';end if;
    perform dury_private.dury_process(o.id,o.revision,'Shipped',null,null,provider||' · '||reference_code);
    update dury_private.orders set courier=provider,waybill=reference_code where id=o.id;
  elsif op='payment' then
    if o.paid or o.state in ('Cancelled','Returned') or amount is distinct from o.total-o.refunded or amount<=0 then
      raise exception 'Check payment status and the exact outstanding amount.';end if;
    if o.payment='cod' and o.state<>'Delivered' then raise exception 'Reconcile COD after delivery.';end if;
    perform dury_private.dury_process(o.id,o.revision,'Paid',null,null,o.payment||' · PKR '||amount||' · '||reference_code);
    update dury_private.orders set payment_ref=reference_code,paid_amount=amount,credit_at_payment=o.refunded where id=o.id;
  elsif op='refund' then
    perform dury_private.require_action('returns');
    if not o.paid or amount is null or amount<=0 or amount>least(o.refunded-o.credit_at_payment,coalesce(o.paid_amount,o.total))-o.settled_refunds then
      raise exception 'Check the outstanding refund.';end if;
    update dury_private.orders set settled_refunds=settled_refunds+amount,revision=revision+1 where id=o.id;
    insert into dury_private.order_events(order_id,actor,description) values(o.id,auth.uid(),'Refund recorded · PKR '||amount||' · '||reference_code);
  else raise exception 'Invalid delivery operation.';end if;
  perform dury_private.record_staff('Delivery · '||op,o.reference||' · '||reference_code);
end $$;
revoke all on function public.dury_delivery(text,jsonb) from public,anon,authenticated;
grant execute on function public.dury_delivery(text,jsonb) to authenticated;
create or replace function public.dury_checkout(ticket uuid, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  cfg dury_private.register_config;
  redeem dury_private.redemption;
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
  shipping_rate dury_private.shipping_rates;
  nation text:=lower(btrim(coalesce(client->>'country','Pakistan')));
  town text:=lower(btrim(coalesce(client->>'city','')));
  tracking_key uuid;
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
    if discount_rate is null or discount_rate not in (0,5,10,15) or tax_rate is null or tax_rate not between 0 and 100
      or method not in ('Cash','Card','Raast / Bank','Split','Store credit') then raise exception 'Invalid POS totals.'; end if;
  elsif method not in ('cod','bank_transfer','card_demo') or coalesce(phone,'')=''
     or coalesce(btrim(client->>'fullName'),'')='' or coalesce(btrim(client->>'address'),'')=''
     or coalesce(payload->>'shipping','') not in ('standard','express') then raise exception 'Check delivery details.'; end if;

  perform pg_advisory_xact_lock(hashtextextended(ticket::text,0));
  select * into prev from dury_private.orders where id=ticket;
  if found then
    if prev.request_hash<>request_digest then raise exception 'Order already submitted.'; end if;
    return jsonb_build_object('tracking',(select secret from dury_private.tracking t where t.ticket=prev.id),'reference',prev.reference,'total',prev.total,'createdAt',prev.placed,'receipt',case when pos then prev.details end);
  end if;
  if pos then
    select * into strict cfg from dury_private.register_config;
    if public.dury_role()='cashier' and discount_rate>cfg.cashier_limit then raise exception 'Cashier discount exceeds the configured limit.';end if;
    if (cfg.tax is not null and tax_rate<>cfg.tax) or (cfg.tax is null and tax_rate not in (0,5,16)) then raise exception 'Tax settings changed. Refresh before selling.';end if;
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
    select * into shipping_rate from dury_private.shipping_rates where country=nation and city in ('',town)
      order by length(city) desc limit 1;
    if not found then raise exception 'Delivery unavailable for this destination.';end if;
    delivery:=case when payload->>'shipping'='express' then shipping_rate.express when nation='pakistan' and gross>=20000 then 0 else shipping_rate.standard end;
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
  if method='Store credit' then
    delete from dury_private.redemption where code=upper(btrim(payload->>'creditCode')) and expires>now() returning * into redeem;
    if not found or redeem.amount<>amount then raise exception 'Use a valid customer code for this exact total.';end if;
    update dury_private.accounts set credit=credit-redeem.amount where id=redeem.account and credit>=redeem.amount;
    if not found then raise exception 'Insufficient credit.';end if;
    insert into dury_private.wallet_events(account,actor,points,credit,reason) values(redeem.account,auth.uid(),0,-redeem.amount,'Redemption · '||ref);
  end if;
  receipt := jsonb_build_object('heading',cfg.heading,'footer',cfg.footer,'paper',cfg.paper,'cashPortion',split_cash,'cardPortion',amount-split_cash,'id',ticket,'receiptNumber',ref,'timestamp',now(),'cashier',clerk,
    'customerName',client->>'fullName','customerPhone',client->>'phone','items',lines,'subtotal',gross,
    'discountPercent',discount_rate,'discountAmount',discount,'taxPercent',tax_rate,'taxAmount',tax,
    'grandTotal',amount,'paymentMethod',method,'tenderedAmount',tender,'changeAmount',tender-amount,'shipping',payload->>'shipping');
  insert into dury_private.orders(shift_id,id,request_hash,reference,channel,customer_id,customer,actor,state,paid,payment,subtotal,shipping,total,details)
    values(session_id,ticket,request_digest,ref,payload->>'channel',customer_key,client,auth.uid(),
      case when pos then 'Delivered' else 'Pending' end,pos,method,gross,delivery,amount,receipt);
  if not pos then
    insert into dury_private.tracking(ticket) values(ticket) returning secret into tracking_key;
    update dury_private.orders set expires_at=placed+interval '24 hours' where id=ticket;
  end if;
  if method='Store credit' then insert into dury_private.credit_sales(ticket,account,used) values(ticket,redeem.account,amount);end if;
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
  return jsonb_build_object('tracking',tracking_key,'reference',ref,'total',amount,'createdAt',now(),'receipt',case when pos then receipt end);
end $$;




-- Only the hosted database provides pg_cron. Local tests call the job function directly.
do $schedule$
begin
  if exists(select from pg_available_extensions where name='pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('dury-expire-web-orders','*/5 * * * *','select dury_private.expire_web_orders()');
  end if;
end $schedule$;
commit;
