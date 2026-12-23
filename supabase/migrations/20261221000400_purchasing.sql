-- Private purchasing records. Money is recorded in whole PKR.
create table dury_private.suppliers(
  id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 1 and 120),
  contact text, phone text, email text, address text, terms text, revision int not null default 1
);
create unique index supplier_names on dury_private.suppliers(lower(name));
create table dury_private.purchase_orders(
  id uuid primary key, number bigint generated always as identity unique,
  supplier uuid not null references dury_private.suppliers,
  placed timestamptz not null default now(), expected date, note text, revision int not null default 1,
  cancelled boolean not null default false, invoice text, issued date, due date,
  paid bigint not null default 0 check(paid>=0), check(due>=issued)
);
create unique index supplier_invoices on dury_private.purchase_orders(supplier,lower(invoice));
create table dury_private.purchase_lines(
  po uuid references dury_private.purchase_orders, variant uuid references public.product_variants,
  primary key(po,variant), label text not null,
  qty int not null check(qty between 1 and 100000), cost int not null check(cost between 1 and 100000000),
  received int not null default 0 check(received between 0 and qty),
  returned int not null default 0 check(returned between 0 and received)
);
create table dury_private.purchase_events(
  id bigint generated always as identity primary key, po uuid not null references dury_private.purchase_orders,
  happened timestamptz not null default now(), actor uuid not null references auth.users,
  action text not null, details text not null
);
create index purchase_history on dury_private.purchase_events(po,id);
revoke all on dury_private.suppliers,dury_private.purchase_orders,dury_private.purchase_lines,dury_private.purchase_events from public,anon,authenticated;

create function public.dury_purchasing(op text default 'list',args jsonb default '{}') returns jsonb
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
      perform dury_private.move(l.variant,case when op='receive' then quantity else -quantity end,0,'PO-'||p.number||' supplier '||op||' '||memo);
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
