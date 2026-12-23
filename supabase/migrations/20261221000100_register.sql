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

create or replace function public.dury_process(ticket uuid, expected_revision integer, action text, unit uuid default null,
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
  elsif action in ('Return','Damaged','Exchange') and o.state='Delivered' then
    if length(coalesce(btrim(note),'')) not between 1 and 300 then raise exception 'Enter a return reason.'; end if;
    select * into item from dury_private.sold_units where order_id=ticket and id=unit and not returned;
    if not found then raise exception 'Unit already returned or missing.'; end if;
    label:=action || ' · ' || item.sku || ' ' || item.color || ' / ' || item.size;
    if action<>'Damaged' then
      perform dury_private.move(item.variant_id,1,0,o.reference || ' ' || action || ' received');
    end if;
    update public.products set revision=revision+1 where id=(select product_id from public.product_variants where id=item.variant_id);
    if action in ('Return','Damaged') then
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


-- Restrict register lookup to an exact phone match and the two fields needed for billing.
create function public.dury_lookup(number_input text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.dury_role() in ('owner','manager','cashier'),false) then
    raise insufficient_privilege;
  end if;
  return (select jsonb_build_object('name',name,'phone',phone) from dury_private.customers
    where contact_key=regexp_replace(number_input,'[^0-9]','','g'));
end $$;
revoke all on function public.dury_lookup(text) from public,anon;
grant execute on function public.dury_lookup(text) to authenticated;
