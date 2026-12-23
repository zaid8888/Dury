-- One consistent read of the main boutique, including archived physical stock.
create function public.dury_inventory() returns jsonb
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
        'delta',m.on_hand_delta,'reason',m.reason,'actor',u.email
      ) order by m.created_at desc,m.id)
      from dury_private.inventory_movements m
      join dury_private.inventory i on i.id=m.inventory_id
      left join auth.users u on u.id=m.actor
      where i.location_id='main'
    ),'[]'::jsonb)
  );
end
$$;

-- Counts are absolute. Allocation transfers the net difference to/from the
-- unallocated balance. A physical recount explicitly changes the total.
create function public.dury_count(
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
  if p.status <> 'draft' then raise exception 'Only drafts can be counted.'; end if;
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
