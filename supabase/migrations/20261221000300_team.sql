-- Staff membership is separate from the customer's Supabase identity.
alter table dury_private.staff add column name text not null default '',
  add column title text not null default '', add column blocked text[] not null default '{}',
  add column revision integer not null default 1;
alter table dury_private.pending_staff add column name text not null default '',
  add column title text not null default '', add column blocked text[] not null default '{}',
  add column expires timestamptz default now()+interval '7 days';
update dury_private.pending_staff set expires=null where role='owner';
create table dury_private.role_templates(
  name text primary key check(length(name) between 1 and 60),
  role text not null check(role in ('manager','inventory','cashier')),blocked text[] not null
);
revoke all on dury_private.role_templates from public,anon,authenticated;
create table dury_private.staff_sessions(
  id uuid primary key, member uuid not null, started timestamptz not null default now(),
  seen timestamptz not null default now(), revoked timestamptz
);
create table dury_private.staff_log(
  id bigint generated always as identity primary key, happened timestamptz not null default now(),
  actor uuid not null, action text not null, subject text
);
revoke all on dury_private.staff_sessions,dury_private.staff_log from public,anon,authenticated;
create function dury_private.record_staff(event text, subject text) returns void
language sql set search_path='' as $$
  insert into dury_private.staff_log(actor,action,subject) values(auth.uid(),event,left(subject,150))
$$;

create or replace function public.dury_role() returns text
language plpgsql security definer set search_path='' as $$
declare
  who uuid:=auth.uid();
  sid uuid:=(auth.jwt()->>'session_id')::uuid;
  result text;
begin
  if who is null then return null; end if;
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

create function dury_private.require_action(permission text) returns void
language plpgsql set search_path='' as $$
begin
  if public.dury_role() is null or exists(select from dury_private.staff
    where user_id=auth.uid() and permission=any(blocked)) then raise insufficient_privilege;end if;
end $$;

create function public.dury_team(op text default 'list', args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  access_role text:=public.dury_role();
  sid uuid:=(auth.jwt()->>'session_id')::uuid;
  mail text:=lower(btrim(args->>'email'));
  target uuid:=(args->>'id')::uuid;
  base text:=args->>'role';
  display_name text:=btrim(args->>'name');
  job text:=left(btrim(coalesce(args->>'title','')),60);
  denied text[]:=array(select distinct jsonb_array_elements_text(args->'blocked'));
  person dury_private.staff;
begin
  if access_role is null then raise insufficient_privilege;end if;
  if op='me' then
    return (select jsonb_build_object('name',name,'title',title,'blocked',blocked) from dury_private.staff where user_id=auth.uid());
  end if;
  if op='overview' then
    if access_role not in ('owner','manager') then raise insufficient_privilege;end if;
    return jsonb_build_object('pending',(select count(*) from dury_private.orders where state='Pending'),
      'packing',(select count(*) from dury_private.orders where state in ('Confirmed','Packed')),
      'requests',(select count(*) from dury_private.requests where state='Pending'),
      'today',(select coalesce(sum(total-refunded),0) from dury_private.orders where state in ('Delivered','Returned')
        and (placed at time zone 'Asia/Karachi')::date=(now() at time zone 'Asia/Karachi')::date));
  end if;
  if access_role<>'owner' then raise insufficient_privilege;end if;
  if op in ('invite','edit','template') and (base is null or base not in ('manager','cashier','inventory')
    or coalesce(length(display_name),0) not between 1 and 80
    or not (denied <@ array['publish','count','wallet','returns'])) then raise exception 'Check name, role and restrictions.';end if;
  if op='template' then
    mail:=display_name;
    insert into dury_private.role_templates values(display_name,base,denied);
  elsif op='forget' then
    mail:=display_name;
    delete from dury_private.role_templates where name=display_name;
  elsif op='invite' then
    if mail is null or mail !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or length(mail)>254
      or exists(select from auth.users u join dury_private.staff s on s.user_id=u.id where lower(u.email)=mail)
      then raise exception 'Check the email or edit the existing member.';end if;
    insert into dury_private.pending_staff(email,role,name,title,blocked) values(mail,base,display_name,job,denied);
  elsif op='cancel' then
    delete from dury_private.pending_staff where email=mail and role<>'owner';
    if not found then raise exception 'Invitation no longer available.';end if;
  elsif op in ('edit','disable','enable','remove') then
    select * into person from dury_private.staff where user_id=target for update;
    if not found or person.role='owner' or target=auth.uid() then raise insufficient_privilege;end if;
    if person.revision is distinct from (args->>'revision')::int then raise exception 'Staff record changed. Refresh and retry.';end if;
    select email into mail from auth.users where id=target;
    if op='edit' then
      update dury_private.staff set name=display_name,title=job,role=base,blocked=denied,revision=revision+1 where user_id=target;
    elsif op='remove' then
      if person.active then raise exception 'Deactivate before removing access.';end if;
      delete from dury_private.staff where user_id=target;
    else
      update dury_private.staff set active=(op='enable'),revision=revision+1 where user_id=target;
      if op='disable' then update dury_private.staff_sessions set revoked=now() where member=target and revoked is null;end if;
    end if;
  elsif op='revoke' then
    update dury_private.staff_sessions set revoked=now() where id=target and id<>sid and revoked is null
      and (member=auth.uid() or not exists(select from dury_private.staff where user_id=member and role='owner'));
    if not found then raise exception 'Cannot revoke this session.';end if;
    select u.email into mail from auth.users u join dury_private.staff_sessions s on s.member=u.id where s.id=target;
  elsif op is distinct from 'list' then raise exception 'Invalid team operation.';end if;
  if op<>'list' then perform dury_private.record_staff('Team · '||op,mail||coalesce(' · '||base,'')||coalesce(' · '||array_to_string(denied,','),''));end if;
  return jsonb_build_object(
    'templates',coalesce((select jsonb_agg(t order by name) from dury_private.role_templates t),'[]'),
    'members',(select jsonb_agg(to_jsonb(s)||jsonb_build_object('email',u.email) order by u.email) from dury_private.staff s join auth.users u on u.id=s.user_id),
    'pending',coalesce((select jsonb_agg(p order by email) from dury_private.pending_staff p where role<>'owner'),'[]'),
    'sessions',coalesce((select jsonb_agg(t) from (select s.*,u.email,s.id=sid as current_session from dury_private.staff_sessions s
      join auth.users u on u.id=s.member order by s.seen desc limit 100)t),'[]'),
    'events',coalesce((select jsonb_agg(t) from (select l.*,u.email from dury_private.staff_log l left join auth.users u on u.id=l.actor order by l.id desc limit 200)t),'[]'));
end $$;
revoke all on function public.dury_team(text,jsonb) from public,anon;
grant execute on function public.dury_team(text,jsonb) to authenticated;

alter function public.dury_count(text,integer,text,jsonb,text) set schema dury_private;
revoke all on function dury_private.dury_count(text,integer,text,jsonb,text) from public,anon,authenticated;
create function public.dury_count(product text, expected_revision integer, operation text, counts jsonb, note text)
returns void language plpgsql security definer set search_path='' as $$

begin
  if true then perform dury_private.require_action('count');end if;
  perform dury_private.dury_count($1,$2,$3,$4,$5);
  if true then perform dury_private.record_staff(operation,product);end if;

end $$;
revoke all on function public.dury_count(text,integer,text,jsonb,text) from public,anon;
grant execute on function public.dury_count(text,integer,text,jsonb,text) to authenticated;

alter function public.dury_publish(text,integer,boolean) set schema dury_private;
revoke all on function dury_private.dury_publish(text,integer,boolean) from public,anon,authenticated;
create function public.dury_publish(product text, expected_revision integer, publish boolean)
returns void language plpgsql security definer set search_path='' as $$

begin
  if true then perform dury_private.require_action('publish');end if;
  perform dury_private.dury_publish($1,$2,$3);
  if true then perform dury_private.record_staff(case when publish then 'Published' else 'Unpublished' end,product);end if;

end $$;
revoke all on function public.dury_publish(text,integer,boolean) from public,anon;
grant execute on function public.dury_publish(text,integer,boolean) to authenticated;

alter function public.dury_change(text,jsonb,text) set schema dury_private;
revoke all on function dury_private.dury_change(text,jsonb,text) from public,anon,authenticated;
create function public.dury_change(action text, item jsonb, reason text default '')
returns void language plpgsql security definer set search_path='' as $$

begin
  if true then perform dury_private.require_action(case when action='adjust' then 'count' end);end if;
  perform dury_private.dury_change($1,$2,$3);
  if true then perform dury_private.record_staff('Product · '||action,coalesce(item->>'sku',item->>'id'));end if;

end $$;
revoke all on function public.dury_change(text,jsonb,text) from public,anon;
grant execute on function public.dury_change(text,jsonb,text) to authenticated;

alter function public.dury_customer(uuid,text,text,text) set schema dury_private;
revoke all on function dury_private.dury_customer(uuid,text,text,text) from public,anon,authenticated;
create function public.dury_customer(client uuid, name text, email text, notes text)
returns void language plpgsql security definer set search_path='' as $$

begin
  if true then perform dury_private.require_action(null);end if;
  perform dury_private.dury_customer($1,$2,$3,$4);
  if true then perform dury_private.record_staff('Customer updated',client::text);end if;

end $$;
revoke all on function public.dury_customer(uuid,text,text,text) from public,anon;
grant execute on function public.dury_customer(uuid,text,text,text) to authenticated;

alter function public.dury_process(uuid,integer,text,uuid,uuid,text) set schema dury_private;
revoke all on function dury_private.dury_process(uuid,integer,text,uuid,uuid,text) from public,anon,authenticated;
create function public.dury_process(ticket uuid, expected_revision integer, action text, unit uuid default null, replacement uuid default null, note text default '')
returns void language plpgsql security definer set search_path='' as $$

begin
  if true then perform dury_private.require_action(case when action in ('Return','Exchange','Damaged','Partial') then 'returns' end);end if;
  perform dury_private.dury_process($1,$2,$3,$4,$5,$6);
  if true then perform dury_private.record_staff('Order · '||action,ticket::text);end if;

end $$;
revoke all on function public.dury_process(uuid,integer,text,uuid,uuid,text) from public,anon;
grant execute on function public.dury_process(uuid,integer,text,uuid,uuid,text) to authenticated;

alter function public.dury_tools(text,jsonb) set schema dury_private;
revoke all on function dury_private.dury_tools(text,jsonb) from public,anon,authenticated;
create function public.dury_tools(op text, args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if op not in ('profile','account','basket','request','library','shift') then perform dury_private.require_action(case when op='wallet' then 'wallet' when op='decline' then 'returns' end);end if;
  result:=dury_private.dury_tools($1,$2);
  if op not in ('profile','account','basket','request','library','shift') then perform dury_private.record_staff(op,args->>'id');end if;
  return result;
end $$;
revoke all on function public.dury_tools(text,jsonb) from public,anon;
grant execute on function public.dury_tools(text,jsonb) to authenticated;

create function dury_private.record_sale() returns trigger language plpgsql set search_path='' as $$
begin
  if new.channel='pos' then perform dury_private.record_staff('POS sale',new.reference);end if;
  return new;
end $$;
create trigger staff_sale after insert on dury_private.orders for each row execute function dury_private.record_sale();
revoke all on function dury_private.record_sale(),dury_private.record_staff(text,text),dury_private.require_action(text) from public,anon,authenticated;
