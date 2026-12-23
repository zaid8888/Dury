begin;
create table dury_private.site (
 singleton boolean primary key default true check(singleton),
 revision int not null default 0, draft jsonb not null default '{}', live jsonb not null default '{}',
 previous jsonb, published timestamptz, pending_limit int not null default 5 check(pending_limit between 1 and 50),
 paused boolean not null default false
);
insert into dury_private.site default values;
revoke all on dury_private.site from public,anon,authenticated;

create function public.dury_site(op text default 'live',args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 s dury_private.site;
 doc jsonb:=args->'doc';
 staff text;
begin
 if op='live' then return (select live||jsonb_build_object('paused',paused) from dury_private.site);end if;
 staff:=public.dury_role();
 if not coalesce(staff in ('manager','owner'),false) then raise insufficient_privilege;end if;
 if op='read' then return (select to_jsonb(t) from dury_private.site t);end if;
 select * into s from dury_private.site for update;
 if s.revision is distinct from (args->>'revision')::int then raise exception 'Content changed. Refresh and review the latest version.';end if;
 if op='settings' and staff='owner' then
   update dury_private.site set paused=(args->>'paused')::boolean,pending_limit=(args->>'limit')::int;
 elsif op='restore' and s.previous is not null then
   perform dury_private.require_action('publish');
   update dury_private.site set live=previous,previous=live,draft=previous,published=now();
 elsif op in ('save','publish') then
   if jsonb_typeof(doc) is distinct from 'object' or length(doc::text)>90000
     or exists(select from jsonb_each(doc) where key not in ('banner','heading','intro','image','about','privacy','terms','shipping','returns','faq','contact','title','description','collection','home','shop','story','journal','stories','cta','collections')
        or (key<>'stories' and jsonb_typeof(value)<>'string'))
     or (coalesce(doc->>'image','')<>'' and doc->>'image' !~ '^(/images/|https://res[.]cloudinary[.]com/)')
     or jsonb_typeof(coalesce(doc->'stories','[]'))<>'array'
     or exists(select from jsonb_array_elements(doc->'stories') x where jsonb_typeof(x->'title') is distinct from 'string'
       or jsonb_typeof(x->'body') is distinct from 'string' or trim(x->>'title')='' or trim(x->>'body')='')
   then raise exception 'Check story titles, body text, image URL and content length.';end if;
   update dury_private.site set draft=doc;
   if op='publish' then
     perform dury_private.require_action('publish');
     update dury_private.site set previous=live,live=doc,published=now();
   end if;
 else raise insufficient_privilege;end if;
 perform dury_private.record_staff('Site · '||op,s.revision::text);
 update dury_private.site set revision=revision+1 returning * into s;
 return to_jsonb(s);
end $$;

create index pending_customer on dury_private.orders(customer_id) where state='Pending' and channel='web';
create function dury_private.order_limit() returns trigger language plpgsql set search_path='' as $$
declare s dury_private.site;
begin
 if new.channel='web' then
   select * into s from dury_private.site;
   if s.paused then raise exception 'Online ordering is temporarily paused.';end if;
   perform 1 from dury_private.customers where id=new.customer_id for update;
   if (select count(*) from dury_private.orders where customer_id=new.customer_id and channel='web' and state='Pending')>=s.pending_limit
   then raise exception 'Please contact the boutique about your pending orders.';end if;
 end if;
 return new;
end $$;
create trigger order_limit before insert on dury_private.orders for each row execute function dury_private.order_limit();

-- Report delivered merchandise by order date, with current refunds. Only include
-- fully matched, known-cost issues in margin calculations. Exchanges and full
-- unit returns are excluded from margin where cost attribution is ambiguous.
create function public.dury_insights(first_day date,last_day date) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a timestamptz:=first_day::timestamp at time zone 'Asia/Karachi';
 b timestamptz:=(last_day+1)::timestamp at time zone 'Asia/Karachi';
begin
 if not coalesce(public.dury_role() in ('owner','manager'),false) then raise insufficient_privilege;end if;
 if a is null or b is null or b<=a or last_day-first_day>365 then raise exception 'Choose 1 to 366 days.';end if;
 return (
 with sales as (
   select o.id,o.reference,o.placed,o.channel,case when o.channel='web' then 'Online' else coalesce(o.details->>'cashier','Register') end as clerk,
     coalesce(round((o.total-o.shipping-o.refunded)::numeric *
       (o.total-o.shipping-coalesce((o.details->>'taxAmount')::int,0))/nullif(o.total-o.shipping,0)),0) as revenue
   from dury_private.orders o where o.state='Delivered' and o.placed>=a-(last_day-first_day+1)*interval '1 day' and o.placed<b
 ), items as (
   select o.id,count(*) filter(where not u.returned) as units,count(*) as issued from sales o join dury_private.sold_units u on u.order_id=o.id group by o.id
 ), costs as (
   select o.id,sum(-l.delta::bigint*t.cost) as cost,sum(-l.delta) as qty
   from sales o join dury_private.inventory_movements m on m.reason in (o.reference||' sale',o.reference||' Shipped',o.reference||' exchange issued')
   join dury_private.batch_log l on l.movement=m.id join dury_private.batches t on t.id=l.batch
   group by o.id having bool_and(t.cost is not null)
 ), current_sales as (
   select o.*,i.units,case when i.units=i.issued and c.qty=i.units then c.cost end as cost
   from sales o join items i using(id) left join costs c using(id) where o.placed>=a
 ), people as (
   select clerk,count(*) orders,sum(units) units,sum(revenue) revenue from current_sales group by clerk
 ), vendors as (
   select s.name,sum(l.qty) ordered,sum(l.received) received,sum(l.returned) returned,sum((l.received-l.returned)::bigint*l.cost) spend
   from dury_private.purchase_orders p join dury_private.suppliers s on s.id=p.supplier join dury_private.purchase_lines l on l.po=p.id
   where p.placed>=a and p.placed<b and not p.cancelled group by s.name
 ), demand as (
   select u.sku,sum(case when not u.returned then 1 else 0 end) units from current_sales o join dury_private.sold_units u on u.order_id=o.id group by u.sku
 ), stock as (
   select coalesce((select sum(on_hand) from dury_private.inventory),0) as now_qty,
     coalesce(sum(on_hand_delta) filter(where created_at>=a),0) as since_start,
     coalesce(sum(on_hand_delta) filter(where created_at>=b),0) as since_end from dury_private.inventory_movements
 )
 select jsonb_build_object('revenue',coalesce(sum(revenue),0),'previous',coalesce((select sum(revenue) from sales where placed<a),0),
 'units',coalesce(sum(units),0),'orders',count(*),'matched',count(cost),'cost',coalesce(sum(cost),0),
 'covered',coalesce(sum(revenue) filter(where cost is not null),0),
 'average',(select now_qty-(since_start+since_end)/2.0 from stock),
 'staff',coalesce((select jsonb_agg(p order by revenue desc) from people p),'[]'),
 'vendors',coalesce((select jsonb_agg(v order by spend desc) from vendors v),'[]'),
 'demand',coalesce((select jsonb_agg(d order by units desc) from demand d),'[]'))
 from current_sales);
end $$;

revoke all on function dury_private.order_limit(),public.dury_site(text,jsonb),public.dury_insights(date,date) from public,anon,authenticated;
grant execute on function public.dury_site(text,jsonb) to anon,authenticated;
grant execute on function public.dury_insights(date,date) to authenticated;
create or replace function public.dury_role() returns text
language plpgsql security definer set search_path='' as $$
declare
  who uuid:=auth.uid();
  sid uuid:=(auth.jwt()->>'session_id')::uuid;
  result text;
begin
  if who is null then return null; end if;
  if coalesce(auth.jwt()->>'aal','aal1')<>'aal2' and exists(
    select from auth.mfa_factors where user_id=who and status='verified' and factor_type='totp'
  ) then return null;end if;
  with claimed as (
    delete from dury_private.pending_staff p using auth.users u
    where u.id=who and u.email_confirmed_at is not null and lower(u.email)=p.email
      and (p.expires is null or p.expires>now())
      and not exists(select from dury_private.staff where user_id=who)
    returning p.*
  )
  insert into dury_private.staff(user_id,role,name,title,blocked)
    select who,role,name,title,blocked from claimed on conflict do nothing;
  if found then perform dury_private.record_staff('Joined team',who::text); end if;
  select role into result from dury_private.staff where user_id=who and active;
  if result is null then return null; end if;
  if sid is null then return null; end if;
  insert into dury_private.staff_sessions(id,member) values(sid,who) on conflict do nothing;
  if found then perform dury_private.record_staff('Staff session started',null);end if;
  if not exists(select from dury_private.staff_sessions where id=sid and member=who and revoked is null) then return null;end if;
  update dury_private.staff_sessions set seen=now() where id=sid and seen<now()-interval '1 minute';
  return result;
end $$;
commit;
