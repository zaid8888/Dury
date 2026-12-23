import {testSite} from './test-site.mjs'
import {testMarketing} from './test-marketing.mjs'
import {testDelivery} from './test-delivery.mjs'
import {testFinance} from './test-finance.mjs'
import {testLocations} from './test-locations.mjs'
import {testPurchasing} from './test-purchasing.mjs'
import {testTeam} from './test-team.mjs'
import {testSales} from './test-sales.mjs'
import { PGlite } from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import {setup} from './test-schema.mjs'
import { INITIAL_PRODUCTS } from '../src/data/initialProducts.ts'

const db = new PGlite()
const scalar = async sql => Object.values((await db.query(sql)).rows[0])[0]
try {
  await setup(db)
  assert.equal(await scalar('select count(*) from public.products'), 30)
  assert.equal(await scalar('select count(*) from public.product_variants'), 252)
  assert.equal(await scalar('select sum(on_hand_delta) from dury_private.inventory_movements'), 350)
  for (const p of INITIAL_PRODUCTS) {
    const {rows} = await db.query('select on_hand from dury_private.inventory where product_id=$1 and variant_id is null',[p.id])
    assert.deepEqual(rows, [{on_hand:p.stock}])
  }
  await assert.rejects(db.exec('update dury_private.inventory set reserved=1'), {code:'23514'})
  await assert.rejects(db.exec('update dury_private.inventory set on_hand=-1'), {code:'23514'})
  await db.exec("update public.products set status='active' where id='dury-01'")
  for (const role of ['anon','authenticated']) {
    await db.exec('set role ' + role)
    assert.equal(await scalar('select count(*) from public.products'), 1)
    assert.equal(await scalar('select count(*) from public.product_images'), 2)
    assert.equal(await scalar('select count(*) from public.product_variants'), 0)
    await assert.rejects(db.exec('delete from public.products'), {code:'42501'})
    await assert.rejects(db.exec('select * from dury_private.inventory'), {code:'42501'})
    await db.exec('reset role')
  }
  await db.exec(`set dury.actor='00000000-0000-4000-8000-000000000001';
    insert into auth.users values (auth.uid(),'staff@example.org',null);
    insert into dury_private.pending_staff values ('staff@example.org','owner');
    set role anon`)
  const catalog = () => scalar('select public.dury_catalog()')
  const role = () => scalar('select public.dury_role()')
  const change = (action,p,reason='') => db.query('select public.dury_change($1,$2,$3)',[action,JSON.stringify(p),reason])
  await assert.rejects(catalog(), {code:'42501'})
  await db.exec('set role authenticated')
  assert.equal(await role(),null)
  await assert.rejects(catalog(), {code:'42501'})
  await db.exec('reset role; update auth.users set email_confirmed_at=now(); set role authenticated')
  assert.equal(await role(),'owner')
  const items = await catalog()
  assert.equal(items.length,30)
  const p = items.find(x=>x.status==='draft')
  for (const draft of items.filter(x=>x.status==='draft')) await change('edit',draft)
  await assert.rejects(change('edit',p),/Refresh/)
  await assert.rejects(change('create',p),{code:'23505'})
  await change('create',{...p,sku:'NEW',stock:7})
  const created = (await catalog()).find(x=>x.sku==='NEW')
  await change('archive',created)
  await change('restore',{...created,revision:2})
  await db.exec("reset role; update dury_private.staff set role='inventory'; set role authenticated")
  await assert.rejects(change('create',p),{code:'42501'})
  await assert.rejects(change('adjust',{...created,revision:3,stock:4},'count'),/Locations/)
  await db.exec("reset role; update dury_private.staff set role='owner';set role authenticated")
  await change('adjust',{...created,revision:3,stock:4},'count')
  await db.exec("reset role; update dury_private.staff set role='inventory';set role authenticated")
  const inventory = () => scalar('select public.dury_inventory()')
  const count = (revision, counts, op='allocate',note='Shelf check') =>
    db.query('select public.dury_count($1,$2,$3,$4,$5)',[created.id,revision,op,JSON.stringify(counts),note])
  const snapshot = await inventory()
  const [a,b] = snapshot.variants.filter(v=>v.productId===created.id)
  const other = snapshot.variants.find(v=>v.productId!==created.id)
  await assert.rejects(count(4,{[other.id]:1}), /Unknown variant/)
  await assert.rejects(count(4,{[a.id]:-1}), /nonnegative/)
  await assert.rejects(count(4,{[a.id]:1.2}), /nonnegative/)
  await assert.rejects(count(4,{[a.id]:1},'allocate',' '),/reason/)
  await assert.rejects(count(4,{[a.id]:3,[b.id]:2}),/exceeds/)
  assert.deepEqual(await inventory(),snapshot)
  await count(4,{[a.id]:3,[b.id]:1})
  await assert.rejects(count(4,{[a.id]:0}),/Refresh/)
  const after = await inventory()
  assert.equal(after.products.find(x=>x.id===created.id).stock,0)
  assert.equal(after.variants.find(v=>v.id===a.id).onHand,3)
  assert.equal(after.movements.filter(m=>m.productId===created.id).reduce((n,m)=>n+m.delta,0),4)
  await count(5,{[a.id]:1,[b.id]:2})
  await db.exec("reset role; update dury_private.inventory set reserved=1 where variant_id='"+a.id+"'; set role authenticated")
  await assert.rejects(count(6,{[a.id]:0}),/reserved/)
  await assert.rejects(count(6,{[b.id]:4,unallocated:0},'recount'),/Locations/)
  await db.exec("reset role; update dury_private.staff set role='owner';set role authenticated")
  await count(6,{[b.id]:4,unallocated:0},'recount')
  assert.equal((await inventory()).variants.find(v=>v.id===b.id).onHand,4)
  await db.exec("reset role; update dury_private.staff set role='cashier'; set role authenticated")
  await assert.rejects(inventory(),{code:'42501'})
  await assert.rejects(count(7,{[a.id]:1}),{code:'42501'})
  await assert.rejects(catalog(),{code:'42501'})
  await db.exec('reset role; update dury_private.staff set active=false; set role authenticated')
  assert.equal(await role(),null)
  await db.exec('reset role')
  assert.equal(await scalar('select sum(on_hand_delta) from dury_private.inventory_movements'),355)
  assert.equal(await scalar('select sum(on_hand) from dury_private.inventory'),355)
  await testSales(db,scalar)
  await testTeam(db,scalar)
  await testPurchasing(db,scalar)
  await testLocations(db,scalar)
  await testFinance(db,scalar)
  await testDelivery(db,scalar)
  await testMarketing(db,scalar)
  await testSite(db,scalar)
  console.log('Catalog, staff access, stock ledger and read policies passed')
} catch (error) {
  console.error(error.message, error.detail, error.where)
  process.exitCode = 1
} finally {
  await db.close()
}
