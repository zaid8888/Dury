begin;
alter table dury_private.accounts
  add column invite text unique default upper(replace(gen_random_uuid()::text,'-','')) not null,
  add column sponsor uuid references dury_private.accounts,
  add column owed int not null default 0 check(owed>=0),
  add column basket_at timestamptz;

create function dury_private.basket_change() returns trigger language plpgsql set search_path='' as $$
begin
  if new.basket->'items' is distinct from old.basket->'items' then new.basket_at:=now(); end if;
  return new;
end $$;
create trigger basket_change before update of basket on dury_private.accounts for each row execute function dury_private.basket_change();

create table dury_private.subscriptions(
 email text primary key, opted boolean not null default false, requested timestamptz default now()
);
create table dury_private.campaigns(
 id uuid primary key default gen_random_uuid(),segment text not null check(segment in ('All','New','Repeat','Gold','Abandoned')),
 body text not null check(length(trim(body)) between 1 and 1200), created timestamptz default now()
);
create table dury_private.gifts(
 digest bytea primary key, amount int not null check(amount between 1 and 100000),
 claimed uuid references dury_private.accounts, created timestamptz default now()
);
create table dury_private.reviews(
 id uuid primary key default gen_random_uuid(),product text not null references public.products,
 customer uuid not null references dury_private.accounts, unique(product,customer),
 stars int not null check(stars between 1 and 5),body text not null check(length(trim(body)) between 1 and 600),
 approved boolean default null,created timestamptz default now()
);
create table dury_private.coupons(
 code text primary key check(code ~ '^[A-Z0-9-]{4,24}$'),pct int not null check(pct between 1 and 75),
 minimum int not null check(minimum>=0),cap int not null check(cap>0),expires timestamptz not null,enabled boolean default true
);
alter table dury_private.orders add column promo text references dury_private.coupons;
create index coupon_orders on dury_private.orders(promo) where promo is not null and state<>'Cancelled';

create function dury_private.saving(token text,gross int) returns int language plpgsql set search_path='' as $$
declare c dury_private.coupons;
begin
 select * into c from dury_private.coupons where code=token and enabled and expires>now() for update;
 if not found or gross is null or gross<greatest(1,c.minimum)
   or (select count(*) from dury_private.orders where promo=token and state<>'Cancelled')>=c.cap
 then raise exception 'Code unavailable or minimum spend not met.';end if;
 return least(gross-1,round(gross::numeric*c.pct/100)::int);
end $$;

-- Only new signed-in web checkouts get a rewards record. Keep reversals separate
-- from spendable points so a return can always proceed after redemption.
create table dury_private.earnings(
 ticket uuid primary key references dury_private.orders,member uuid not null references dury_private.accounts,
 net int not null default 0
);
create index member_earnings on dury_private.earnings(member);
create function dury_private.reward(person uuid,delta int,note text) returns void language plpgsql set search_path='' as $$
begin
 if delta=0 then return;end if;
 update dury_private.accounts set points=greatest(0,points-owed+delta),owed=greatest(0,owed-points-delta) where id=person;
 insert into dury_private.wallet_events(account,actor,points,credit,reason) values(person,auth.uid(),delta,0,note);
end $$;

create function dury_private.earn() returns trigger language plpgsql security definer set search_path='' as $$
declare
 prior int;
 value int:=case when new.state='Delivered' then greatest(0,new.total-new.shipping-new.refunded) else 0 end;
 friend uuid;
 bonus int;
begin
 select net into prior from dury_private.earnings where ticket=new.id;
 if not found or prior=value then return new;end if;
 select sponsor into friend from dury_private.accounts where id=new.actor for update;
 update dury_private.earnings set net=value where ticket=new.id;
 perform dury_private.reward(new.actor,value/100-prior/100,'Order '||new.reference);
 if friend is not null and not exists(select from dury_private.earnings where member=new.actor and ticket<>new.id and net>0) then
   bonus:=case when prior=0 then 25 when value=0 then -25 else 0 end;
   perform dury_private.reward(friend,bonus,'Referral');
   perform dury_private.reward(new.actor,bonus,'Referral');
 end if;
 return new;
end $$;
create trigger earn after update of state,refunded,total on dury_private.orders for each row execute function dury_private.earn();

create view dury_private.members as
select a.id,lower(u.email) as email,a.points,a.credit,a.owed,stats.spend,stats.purchases,
 case when stats.spend>=50000 then 'Gold' when stats.spend>=15000 then 'Silver' else 'Member' end as tier,
 coalesce(a.basket_at<now()-interval '24 hours' and jsonb_array_length(a.basket->'items')>0 and
   not exists(select from dury_private.orders where actor=a.id and channel='web' and placed>=a.basket_at),false) as abandoned,
 coalesce(s.opted,false) as opted
from dury_private.accounts a join auth.users u on u.id=a.id
left join dury_private.subscriptions s on s.email=lower(u.email)
cross join lateral (select coalesce(sum(net),0) spend,count(*) purchases from dury_private.earnings where member=a.id and net>0) stats;

create function public.dury_marketing(op text,args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 who uuid:=auth.uid();
 address text:=lower(trim(args->>'email'));
 token text:=upper(trim(args->>'code'));
 amount int;
 friend uuid;
 item text;
 staff text;
begin
 if length(args::text)>6000 then raise exception 'Input too long.';end if;
 if op='subscribe' then
   if address is null or length(address)>254 or address !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception 'Check your email.';end if;
   insert into dury_private.subscriptions(email) values(address) on conflict do nothing;
   return '{}';
 elsif op='quote' then return to_jsonb(dury_private.saving(token,(args->>'gross')::int));
 elsif op='reviews' then
   return coalesce((select jsonb_agg(jsonb_build_object('stars',stars,'body',body) order by created desc)
    from dury_private.reviews r join public.products p on p.id=r.product where approved and p.status='active' and product=(args->>'product')),'[]');
 end if;
 if who is null then raise insufficient_privilege;end if;
 if op in ('me','opt','convert','claim','refer','review') then
   select lower(email) into address from auth.users where id=who and email_confirmed_at is not null;
   if address is null then raise exception 'Verify your email first.';end if;
   insert into dury_private.accounts(id) values(who) on conflict do nothing;
   if op='opt' then
     insert into dury_private.subscriptions(email,opted) values(address,(args->>'enabled')::boolean)
     on conflict(email) do update set opted=excluded.opted,requested=now();
   elsif op='convert' then
     amount:=(args->>'amount')::int;
     update dury_private.accounts set points=points-amount,credit=credit+amount where id=who and owed=0 and points>=amount and amount>=1;
     if not found then raise exception 'Check available points.';end if;
     insert into dury_private.wallet_events(account,actor,points,credit,reason) values(who,who,-amount,amount,'Points conversion');
   elsif op='claim' then
     update dury_private.gifts set claimed=who where digest=sha256(convert_to(token,'UTF8')) and claimed is null returning gifts.amount into amount;
     if not found then raise exception 'Invalid or used gift card.';end if;
     update dury_private.accounts set credit=credit+amount where id=who;
     insert into dury_private.wallet_events(account,actor,points,credit,reason) values(who,who,0,amount,'Gift card');
   elsif op='refer' then
     select id into friend from dury_private.accounts where invite=token and id<>who;
     perform 1 from dury_private.accounts where id=who for update;
     update dury_private.accounts set sponsor=friend where id=who and sponsor is null and friend is not null
       and not exists(select from dury_private.orders where actor=who and channel='web');
     if not found then raise exception 'Use a valid referral once before your first order.';end if;
   elsif op='review' then
     select v.product_id into item from dury_private.sold_units u join dury_private.orders o on o.id=u.order_id
       join public.product_variants v on v.id=u.variant_id
       where u.id=(args->>'unit')::uuid and not u.returned and o.actor=who and o.channel='web' and o.state='Delivered';
     if not found then raise exception 'Review a delivered purchase.';end if;
     insert into dury_private.reviews(product,customer,stars,body) values(item,who,(args->>'stars')::int,args->>'body')
       on conflict(product,customer) do update set stars=excluded.stars,body=excluded.body,approved=null,created=now();
   end if;
   return (select to_jsonb(m)||jsonb_build_object('invite',a.invite,'referred',a.sponsor is not null,
     'history',coalesce((select jsonb_agg(to_jsonb(h) order by created_at desc) from
       (select case when actor=who or reason in ('Referral','Gift card','Points conversion') or reason like 'Order DRY-ORD-%' then reason else 'Wallet adjustment' end as reason,points,credit,created_at from dury_private.wallet_events where account=who order by created_at desc limit 15) h),'[]'))
     from dury_private.members m join dury_private.accounts a using(id) where m.id=who);
 end if;
 staff:=public.dury_role();
 if not coalesce(staff in ('owner','manager'),false) then raise insufficient_privilege;end if;
 if op='dashboard' then
   return jsonb_build_object(
    'members',coalesce((select jsonb_agg(m) from dury_private.members m),'[]'),
    'campaigns',coalesce((select jsonb_agg(c order by created desc) from dury_private.campaigns c),'[]'),
    'coupons',coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object('used',(select count(*) from dury_private.orders where promo=c.code and state<>'Cancelled'))) from dury_private.coupons c),'[]'),
    'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'name',p.name,'stars',stars,'body',body,'approved',approved) order by created desc)
       from dury_private.reviews r join public.products p on p.id=r.product),'[]'));
 end if;
 perform dury_private.record_staff('Marketing · '||op,coalesce(args->>'id',args->>'code',args->>'amount',args->>'segment'));
 if op='issue' and staff='owner' then
   token:=upper(replace(gen_random_uuid()::text,'-',''));
   insert into dury_private.gifts(digest,amount) values(sha256(convert_to(token,'UTF8')),(args->>'amount')::int);
   return jsonb_build_object('code',token);
 elsif op='coupon' and staff='owner' then
   insert into dury_private.coupons(code,pct,minimum,cap,expires)
    values(token,(args->>'pct')::int,(args->>'minimum')::int,(args->>'cap')::int,now()+make_interval(days=>(args->>'days')::int));
 elsif op='disable' and staff='owner' then update dury_private.coupons set enabled=false where code=token;
 elsif op='draft' then insert into dury_private.campaigns(segment,body) values(args->>'segment',args->>'body');
 elsif op='remove' then delete from dury_private.campaigns where id=(args->>'id')::uuid;
 elsif op='moderate' then
   perform dury_private.require_action('publish');
   update dury_private.reviews set approved=(args->>'approve')::boolean where id=(args->>'id')::uuid;
 else raise insufficient_privilege;end if;
 return '{}';
end $$;
revoke all on all tables in schema dury_private from public,anon,authenticated;
revoke all on function dury_private.saving(text,int),dury_private.basket_change(),dury_private.reward(uuid,int,text),dury_private.earn(),public.dury_marketing(text,jsonb) from public,anon,authenticated;
grant execute on function public.dury_marketing(text,jsonb) to anon,authenticated;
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
  coupon text:=case when not pos then nullif(upper(trim(payload->>'coupon')),'') end;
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
  if coupon is not null then discount:=dury_private.saving(coupon,gross);end if;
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
    'coupon',coupon,'discountPercent',discount_rate,'discountAmount',discount,'taxPercent',tax_rate,'taxAmount',tax,
    'grandTotal',amount,'paymentMethod',method,'tenderedAmount',tender,'changeAmount',tender-amount,'shipping',payload->>'shipping');
  insert into dury_private.orders(shift_id,id,request_hash,reference,channel,customer_id,customer,actor,state,paid,payment,subtotal,shipping,total,details)
    values(session_id,ticket,request_digest,ref,payload->>'channel',customer_key,client,auth.uid(),
      case when pos then 'Delivered' else 'Pending' end,pos,method,gross,delivery,amount,receipt);
  if not pos then
    if auth.uid() is not null then
      insert into dury_private.accounts(id) values(auth.uid()) on conflict do nothing;
      perform 1 from dury_private.accounts where id=auth.uid() for update;
      insert into dury_private.earnings(ticket,member) values(ticket,auth.uid());
    end if;
    insert into dury_private.tracking(ticket) values(ticket) returning secret into tracking_key;
    update dury_private.orders set promo=coupon,expires_at=placed+interval '24 hours' where id=ticket;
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
commit;
