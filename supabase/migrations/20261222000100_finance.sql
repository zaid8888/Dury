begin;
create table dury_private.register_config(
  singleton boolean primary key default true check(singleton),
  cashier_limit int not null default 15 check(cashier_limit in (0,5,10,15)),
  tax int check(tax between 0 and 100),
  heading text not null default 'DURY' check(length(btrim(heading)) between 1 and 60),
  footer text not null default 'Thank you for shopping with us' check(length(footer)<=150),
  paper int not null default 80 check(paper in (58,80))
);
insert into dury_private.register_config default values;
create table dury_private.money_entries(
  id uuid primary key, created timestamptz not null default now(),actor uuid not null references auth.users,
  shift_id uuid references dury_private.shifts, kind text not null check(kind in ('Expense','Cash in','Cash out','Drawer expense')),
  category text not null, amount integer not null check(amount>0), note text not null check(length(btrim(note)) between 1 and 250)
);
create index money_shift on dury_private.money_entries(shift_id);
create table dury_private.redemption(
  account uuid primary key references dury_private.accounts, code text not null unique, amount integer not null check(amount>0),
  expires timestamptz not null
);
create table dury_private.credit_sales(
  ticket uuid primary key references dury_private.orders, account uuid not null references dury_private.accounts,
  used int not null check(used>0), restored int not null default 0 check(restored between 0 and used)
);
revoke all on dury_private.register_config,dury_private.money_entries,dury_private.redemption,dury_private.credit_sales from public,anon,authenticated;

create function dury_private.drawer_delta(sid uuid) returns bigint language sql stable set search_path='' as $$
  select coalesce(sum(case when kind='Cash in' then amount else -amount end),0) from dury_private.money_entries where shift_id=sid
$$;
create function dury_private.drawer_close() returns trigger language plpgsql set search_path='' as $$
begin
  new.expected:=new.expected+dury_private.drawer_delta(new.id);
  return new;
end $$;
create trigger reconcile_cash before update on dury_private.shifts for each row when(old.closed is null and new.closed is not null) execute function dury_private.drawer_close();

create function dury_private.restore_credit() returns trigger language plpgsql set search_path='' as $$
declare entry dury_private.credit_sales; amount int;
begin
  select * into entry from dury_private.credit_sales where ticket=new.id for update;
  if found then
    amount:=least(entry.used-entry.restored,greatest(0,entry.used-entry.restored-(new.total-new.refunded)));
    if amount>0 then
      update dury_private.credit_sales set restored=restored+amount where ticket=new.id;
      update dury_private.accounts set credit=credit+amount where id=entry.account;
      insert into dury_private.wallet_events(account,actor,points,credit,reason)
        values(entry.account,auth.uid(),0,amount,'Restored · '||new.reference);
    end if;
  end if;
  return new;
end $$;
create trigger return_credit after update of total,refunded on dury_private.orders for each row execute function dury_private.restore_credit();
revoke all on function dury_private.drawer_delta(uuid),dury_private.drawer_close(),dury_private.restore_credit() from public,anon,authenticated;

create function public.dury_finance(op text default 'report', args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  who uuid:=auth.uid();
  staff text:=public.dury_role();
  amount int:=(args->>'amount')::int;
  kind text:=args->>'kind';
  sid uuid;
  token text;
  first_day date:=coalesce((args->>'from')::date,(now() at time zone 'Asia/Karachi')::date);
  last_day date:=coalesce((args->>'to')::date,first_day);
  start_at timestamptz:=first_day::timestamp at time zone 'Asia/Karachi';
  end_at timestamptz:=(last_day+1)::timestamp at time zone 'Asia/Karachi';
begin
  if who is null then raise insufficient_privilege;end if;
  if op='code' then
    if amount is null or amount<=0 or not exists(select from dury_private.accounts where id=who and credit>=amount) then
      raise exception 'Enter an amount within your credit balance.'; end if;
    token:=upper(left(replace(gen_random_uuid()::text,'-',''),12));
    insert into dury_private.redemption values(who,token,amount,now()+interval '5 minutes')
      on conflict(account) do update set code=excluded.code,amount=excluded.amount,expires=excluded.expires;
    return jsonb_build_object('code',token);
  end if;
  if not coalesce(staff in ('owner','manager','cashier'),false) then raise insufficient_privilege;end if;
  if op='settings' then
    if staff<>'owner' then raise insufficient_privilege;end if;
    update dury_private.register_config set cashier_limit=(args->>'cashier_limit')::int,tax=nullif(args->>'tax','')::int,
      heading=btrim(args->>'heading'),footer=args->>'footer',paper=(args->>'paper')::int;
    perform dury_private.record_staff('Register settings',args->>'heading');
  end if;
  if op in ('config','settings') then
    return (select to_jsonb(c)||jsonb_build_object('limit',case when staff='cashier' then cashier_limit else 15 end) from dury_private.register_config c);
  end if;
  if op='entry' then
    if kind='Expense' then
      if staff='cashier' then raise insufficient_privilege;end if;
    else
      select id into sid from dury_private.shifts where actor=who and closed is null for update;
      if not found then raise exception 'Open a shift first.';end if;
    end if;
    if amount is null or amount<=0 or coalesce(btrim(args->>'note'),'')='' then raise exception 'Enter a positive amount and reason.';end if;
    insert into dury_private.money_entries(id,actor,shift_id,kind,category,amount,note)
      values((args->>'id')::uuid,who,sid,kind,coalesce(nullif(left(btrim(args->>'category'),80),''),'General'),amount,btrim(args->>'note'));
    perform dury_private.record_staff(kind,'PKR '||amount||' · '||(args->>'note'));
    return '{}';
  end if;
  if op is distinct from 'report' or staff='cashier' then raise insufficient_privilege;end if;
  if first_day>last_day or last_day-first_day>366 then raise exception 'Choose a period of up to one year.';end if;
  return jsonb_build_object(
    'entries',coalesce((select jsonb_agg(to_jsonb(e)||jsonb_build_object('email',u.email) order by e.created desc)
      from dury_private.money_entries e join auth.users u on u.id=e.actor where created>=start_at and created<end_at),'[]'),
    'shifts',coalesce((select jsonb_agg(to_jsonb(s)||jsonb_build_object('email',u.email,'movement',dury_private.drawer_delta(s.id),
      'cashSales',(select coalesce(sum(case when o.payment='Cash' then (o.details->>'grandTotal')::int else coalesce((o.details->>'cashPortion')::int,0) end),0)
        from dury_private.orders o where o.shift_id=s.id)) order by s.opened desc)
      from dury_private.shifts s join auth.users u on u.id=s.actor where opened>=start_at and opened<end_at),'[]'),
    'supplierPayments',(select coalesce(sum(case when action='payment' then 1 else -1 end * split_part(details,' ',2)::bigint),0)
      from dury_private.purchase_events where action in ('payment','refund') and happened>=start_at and happened<end_at),
    'sales',coalesce((select jsonb_agg(jsonb_build_object(
      'reference',o.reference,'paid',o.paid,'method',o.payment,'net',o.total-o.refunded,'credit',coalesce(c.used-c.restored,0),
      'tax',round((o.total-o.refunded-o.shipping)::numeric*coalesce((o.details->>'taxPercent')::int,0)/(100+coalesce((o.details->>'taxPercent')::int,0))),
      'cost',costs.known,'unknown',costs.missing) order by o.placed desc)
      from dury_private.orders o left join dury_private.credit_sales c on c.ticket=o.id
      cross join lateral (
        select coalesce(round(sum(cost.unit_cost)),0) known,count(*) filter(where cost.unit_cost is null) missing
        from dury_private.sold_units su
        left join lateral (
          select case when count(*)=count(b.cost) then sum(b.cost::numeric*(-l.delta))/nullif(sum(-l.delta),0) end unit_cost
          from dury_private.inventory_movements m join dury_private.batch_log l on l.movement=m.id
          join dury_private.batches b on b.id=l.batch join dury_private.inventory i on i.id=m.inventory_id
          where i.variant_id=su.variant_id and l.delta<0 and m.reason in (o.reference||' sale',o.reference||' Shipped',o.reference||' exchange issued')
        ) cost on true where su.order_id=o.id and (not su.returned or su.damaged)
      ) costs
      where o.state in ('Delivered','Returned') and o.placed>=start_at and o.placed<end_at),'[]'));
end $$;
revoke all on function public.dury_finance(text,jsonb) from public,anon;
grant execute on function public.dury_finance(text,jsonb) to authenticated;
create or replace function public.dury_tools(op text, args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if op not in ('profile','account','basket','request','library','shift') then perform dury_private.require_action(case when op='wallet' then 'wallet' when op='decline' then 'returns' end);end if;
  result:=dury_private.dury_tools($1,$2);
  if op not in ('profile','account','basket','request','library','shift') then perform dury_private.record_staff(op,args->>'id');end if;
  if op in ('shift','open') and result->'current'->>'id' is not null then
    result:=jsonb_set(result,'{current,expected}',to_jsonb((result->'current'->>'expected')::bigint+dury_private.drawer_delta((result->'current'->>'id')::uuid)));
  end if;
  return result;
end $$;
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
    return jsonb_build_object('reference',prev.reference,'total',prev.total,'createdAt',prev.placed,'receipt',case when pos then prev.details end);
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
  return jsonb_build_object('reference',ref,'total',amount,'createdAt',now(),'receipt',case when pos then receipt end);
end $$;



commit;
