import assert from 'node:assert/strict'

export async function testLocations(db,scalar){
  const rpc=async(op='list',args={})=>(await db.query('select public.dury_locations($1,$2) as data',[op,JSON.stringify(args)])).rows[0].data
  const owner='00000000-0000-4000-8000-000000000001'
  const counter='00000000-0000-4000-8000-000000000005'
  const user=id=>db.exec("reset role;set dury.actor='"+id+"';set dury.sid='"+id+"';set role authenticated")
  await assert.rejects(rpc(),{code:'42501'})
  await db.exec("reset role;update dury_private.staff set role='owner',blocked='{}';insert into auth.users values('"+counter+"','count@example.org',now());insert into dury_private.staff(user_id,role) values('"+counter+"','inventory')")
  await user(owner)
  const initial=await rpc('location',{note:'Warehouse A'})
  const dest=initial.sites.find(s=>s.name==='Warehouse A').id
  const row=initial.stock.find(s=>s.batches.some(b=>b.cost===400))
  const unit=initial.stock.find(s=>s.batches.some(b=>b.cost===100))
  assert.equal(row.reserved,4)
  const base={site:'main',variant:unit.variant,product:unit.product,version:unit.version}
  const move={...base,id:crypto.randomUUID(),dest,qty:1,note:'Restock'}
  await assert.rejects(rpc('transfer',{...move,variant:row.variant,product:row.product,version:row.version}),/available/)
  await rpc('policy',{...base,minimum:2,target:8})
  const sent=await rpc('transfer',move)
  const out=sent.stock.find(s=>s.site===dest)
  assert.equal(out.batches[0].cost,100)
  assert.equal(out.batches[0].id,unit.batches[0].id)
  assert.equal(sent.stock.find(s=>s.id===unit.id).qty,0)
  await assert.rejects(rpc('transfer',move),/changed/)
  const current={...base,site:dest,version:out.version,qty:3,note:'Shelf count',id:crypto.randomUUID()}
  await user(counter)
  assert.equal((await rpc()).stock.find(s=>s.site===dest).batches[0].cost,null)
  await assert.rejects(rpc('location',{note:'No'}),{code:'42501'})
  await rpc('count',current)
  await assert.rejects(rpc('approve',{id:current.id}),{code:'42501'})
  await user(owner)
  const approved=await rpc('approve',{id:current.id})
  const adjusted=approved.stock.find(s=>s.site===dest)
  assert.equal(adjusted.qty,3)
  await assert.rejects(rpc('approve',{id:current.id}),/reviewed/)
  const request={...current,id:crypto.randomUUID(),version:adjusted.version,qty:0}
  await rpc('count',request)
  await assert.rejects(rpc('approve',{id:request.id}),/Another/)
  const damaged=await rpc('transfer',{...request,qty:1,id:crypto.randomUUID(),dest:'damage',batch:unit.batches[0].id})
  assert.equal(damaged.stock.find(s=>s.site==='damage').batches[0].cost,100)
  const unknown=damaged.stock.find(s=>s.site===dest).batches[0]
  await rpc('cost',{batch:unknown.id,qty:200,note:'Invoice'})
  await user(counter)
  await db.exec("reset role;update dury_private.staff set role='manager' where user_id=auth.uid();set role authenticated")
  await assert.rejects(rpc('approve',{id:request.id}),/changed/)
  await rpc('reject',{id:request.id})
  await db.exec('reset role')
  assert.equal(await scalar('select count(*) from dury_private.inventory i where i.on_hand<>coalesce((select sum(qty) from dury_private.batch_balances where bucket=i.id),0)'),0)
  console.log('Transfers, quarantine, reservations, batch costs, count approvals and stale requests passed')
}
