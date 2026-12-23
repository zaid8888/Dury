import assert from 'node:assert/strict'

export async function testPurchasing(db,scalar){
  const call=async(op='list',args={})=>(await db.query('select public.dury_purchasing($1,$2) result',[op,JSON.stringify(args)])).rows[0].result
  const inventory=()=>scalar('select public.dury_inventory()')
  const snapshot=await inventory()
  const [a,b]=snapshot.variants.filter(v=>!v.counted && snapshot.products.some(p=>p.id===v.productId && p.status==='draft'))
  const variant=a.id
  const stock=async()=>(await inventory()).variants.find(v=>v.id===variant).onHand
  const vendor=(await call('supplier',{name:'Test Mills',terms:'30 days'})).suppliers[0]
  await call('supplier',{...vendor,phone:'1234'})
  await assert.rejects(call('supplier',vendor),/changed/)
  const id=crypto.randomUUID()
  const order={id,supplier:vendor.id,lines:[{variant,qty:5,cost:400},{variant:b.id,qty:1,cost:100}]}
  await call('order',order)
  await assert.rejects(call('order',order),{code:'23505'})
  const post=(op,revision,args={})=>call(op,{id,revision,variant,...args})
  await assert.rejects(post('receive',1,{qty:6}),/quantity/)
  await post('receive',1,{qty:2})
  assert.equal(await stock(),2)
  await assert.rejects(post('receive',1,{qty:2}),/changed/)
  await assert.rejects(post('cancel',2),/unreceived/)
  await assert.rejects(post('payment',2,{amount:400,note:'cash'}),/balance/)
  await post('invoice',2,{invoice:'INV-1',issued:'2026-12-21',due:'2027-01-20'})
  await assert.rejects(post('payment',3,{amount:801,note:'cash'}),/balance/)
  await post('payment',3,{amount:800,note:'bank'})
  await post('return',4,{qty:1,note:'defect'})
  await post('refund',5,{amount:400,note:'cash'})
  assert.equal(await stock(),1)
  await post('receive',6,{qty:3})
  const complete=(await post('receive',7,{variant:b.id,qty:1})).orders[0]
  assert.equal(complete.paid,400)
  assert.equal(complete.events.length,8)
  assert.equal(await stock(),4)
  await db.query('reset role')
  await db.query('update dury_private.inventory set reserved=4 where variant_id=$1',[variant])
  await db.exec('set role authenticated')
  await assert.rejects(post('return',8,{qty:1,note:'test'}),/Insufficient/)
  assert.equal((await call()).orders[0].revision,8)
  const second=crypto.randomUUID()
  await call('order',{...order,id:second})
  await call('cancel',{id:second,revision:1})
  assert.equal((await call()).orders[0].cancelled,true)
  for(const role of ['inventory','cashier','manager']){
    await db.exec("reset role;update dury_private.staff set role='"+role+"',blocked='{count,wallet}';set role authenticated")
    if(role==='manager'){
      assert.equal((await call()).suppliers.length,1)
      await assert.rejects(post('payment',8,{amount:1,note:'bank'}),{code:'42501'})
      await assert.rejects(post('return',8,{qty:1,note:'test'}),{code:'42501'})
    }else await assert.rejects(call(),{code:'42501'})
  }
  await db.exec('set role anon')
  await assert.rejects(call(),{code:'42501'})
  console.log('Suppliers, purchase orders, receiving, reserved stock, supplier credits and permissions passed')
}
