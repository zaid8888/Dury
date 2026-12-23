import {previewOptions} from './preview-config.mjs'
// Real browser input and transactional database. Block all external traffic, including hosted writes.
import {PGlite} from '@electric-sql/pglite'
import {setup} from './test-schema.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'

const db=new PGlite()
const server=await preview(previewOptions(4193))
const url=server.resolvedUrls.local[0]
const query=async (sql,...args)=>(await db.query(sql,args)).rows[0]?.result
const failures=[]
let browser
try{
  await setup(db)
  await db.exec("set dury.actor='00000000-0000-4000-8000-000000000001';insert into auth.users values(auth.uid(),'tester@example.org',now());insert into dury_private.staff(user_id,role) values(auth.uid(),'owner');set role authenticated")
  const inventory=()=>query('select public.dury_inventory() result')
  const initial=await inventory()
  const p=initial.products.find(x=>x.stock>=3&&x.sizes.length>1)
  const variant=initial.variants.find(v=>v.productId===p.id)
  await query("select public.dury_count($1,$2,'allocate',$3,'Test allocation') result",p.id,p.revision,{[variant.id]:3})
  await query('select public.dury_publish($1,$2,true) result',p.id,(await inventory()).products.find(x=>x.id===p.id).revision)
  await query("select public.dury_marketing('coupon',$1) result",{code:'GUEST',pct:10,minimum:1,days:2,cap:2})
  await db.exec("reset role;set dury.actor='';set role anon")
  const [product]=await query('select public.dury_store() result')
  const calls={
    dury_site:b=>query('select public.dury_site($1,$2) result',b.op,b.args),
    dury_store:()=>query('select public.dury_store() result'),
    dury_rates:()=>query('select public.dury_rates() result'),
    dury_checkout:b=>query('select public.dury_checkout($1,$2) result',b.ticket,b.payload),
    dury_marketing:b=>query('select public.dury_marketing($1,$2) result',b.op,b.args),
    dury_track:b=>query('select public.dury_track($1,$2) result',b.ref,b.pass)
  }
  browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage({viewport:{width:360,height:760},hasTouch:true,serviceWorkers:'block'})
  page.setDefaultTimeout(5500)
  page.on('pageerror',e=>failures.push(e.message))
  page.on('dialog',async d=>{failures.push(d.message());await d.dismiss()})
  await page.route('**/*',async route=>{
    const r=route.request()
    if(r.url().startsWith(url))return route.continue()
    const fn=calls[new URL(r.url()).pathname.split('/').at(-1)]
    if(!fn)return route.abort()
    const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST,GET','access-control-allow-headers':r.headers()['access-control-request-headers']||'*'}
    if(r.method()==='OPTIONS')return route.fulfill({status:204,headers})
    try{
      const value=await fn(r.postDataJSON())
      return route.fulfill({headers,json:value})
    }catch(error){
      if(error.code!=='P0001')failures.push(error.message)
      return route.fulfill({headers,status:400,json:{code:error.code,message:error.message}})
    }
  })
  const load=async path=>{
    await page.goto(new URL('.'+path,url).href)
    await page.addStyleTag({content:'*{animation:none!important;transition:none!important;scroll-behavior:auto!important}'})
    await page.waitForFunction(()=>document.querySelector('header'))
  }
  const wait=selector=>page.waitForFunction(s=>document.querySelector(s)!==null,selector)
  const contains=text=>page.waitForFunction(t=>document.body.innerText.includes(t),text)
  async function tap(selector,label='',index=0){
    await wait(selector)
    const xy=await page.evaluate(async({selector,label,index})=>{
      const el=[...document.querySelectorAll(selector)].filter(b=>!label||b.textContent.trim()===label)[index]
      if(!el||el.disabled)return null
      el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
      await new Promise(requestAnimationFrame)
      const r=el.getBoundingClientRect()
      const x=r.left+r.width/2,y=r.top+r.height/2
      if(!el.contains(document.elementFromPoint(x,y)))return null
      return {x,y}
    },{selector,label,index})
    if(!xy){
      console.log('Tap missed',selector,label)
      await page.screenshot({path:'node_modules/.tmp/shop-error.png'})
    }
    assert.ok(xy,'Unreachable control '+selector+' '+label)
    await page.touchscreen.tap(xy.x,xy.y)
    await page.evaluate(()=>new Promise(requestAnimationFrame))
  }
  const click=t=>tap('button',t)
  const enter=async(s,value)=>{
    await tap(s)
    await page.waitForFunction(sel=>document.activeElement===document.querySelector(sel),s)
    await page.evaluate(()=>document.activeElement.select())
    await page.keyboard.insertText(value)
    assert.equal(await page.evaluate(sel=>document.querySelector(sel).value,s),s.includes('Coupon')?value.toUpperCase():value)
  }
  const check=async name=>{
    for(const width of [320,375,430,768,1280]){
      await page.setViewportSize({width,height:740})
      const overflow=await page.evaluate(()=>{
        const root=[...document.querySelectorAll('.drawer-backdrop,.modal-backdrop')].pop()||document.documentElement
        if(root.getBoundingClientRect().right>innerWidth+1)return [['clipped dialog']]
        const visible=[root,...root.querySelectorAll('div,form,article,section')]
        return visible.filter(el=>el.clientWidth&&!el.querySelector('table')&&el.scrollWidth>el.clientWidth+2&&getComputedStyle(el).overflowY==='auto')
          .map(el=>[el.className,el.scrollWidth-el.clientWidth,el.textContent.slice(0,18)])
      })
      if(overflow.length)failures.push([name,width,overflow])
    }
    await page.setViewportSize({width:360,height:760})
    if(process.env.DESK_SHOT)await page.screenshot({path:'node_modules/.tmp/shop-'+name+'.png'})
  }
  await load('/')
  await contains(product.name)
  await tap('[aria-label="Search garments"]')
  const search='input[placeholder^="Search by name"]'
  await enter(search,'not-in-catalog')
  await contains('No garments found')
  await enter(search,product.sku)
  await wait('.modal-backdrop img')
  await check('search')
  await tap('.modal-backdrop img')
  await wait('[aria-label="Close product view"]')
  await check('product')
  await click('Size Guide (Inches & CM)')
  await check('guide')
  await tap('[aria-label="Close size guide"]')
  await tap('[aria-label="Wishlist toggle"]')
  await click('Add to Shopping Bag')
  await contains('to your bag')
  await tap('[aria-label="Close product view"]')
  await load('/')
  await contains(product.name)
  await tap('[aria-label="View Wishlist"]')
  await wait('.drawer-backdrop h4')
  await check('wishlist')
  await tap('.drawer-backdrop [aria-label="Close"]')
  await tap('[aria-label="Open Shopping Bag"]')
  await wait('[aria-label="Remove item"]')
  await check('bag')
  await tap('.drawer-backdrop button','+')
  await tap('.drawer-backdrop button','+')
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.drawer-backdrop button')].find(b=>b.textContent.trim()==='+').disabled),true)
  await tap('.drawer-backdrop button','-')
  await click('Proceed to Checkout')
  await wait('[aria-label="Coupon code"]')
  await check('checkout')
  await click('Place demo order')
  assert.ok(await page.evaluate(()=>!!document.querySelector('.modal-backdrop input:invalid')))
  await page.keyboard.press('Escape')
  await enter('input[placeholder^="e.g. Ayesha"]','Test Guest')
  await enter('input[placeholder="client@domain.com"]','visitor@example.org')
  await enter('input[placeholder="0300-1234567"]','03001234567')
  await enter('input[placeholder^="House /"]','Test street')
  await enter('input[aria-label="Coupon code"]','MISSING')
  await click('Apply coupon')
  await contains('Code unavailable')
  await enter('input[aria-label="Coupon code"]','guest')
  await click('Apply coupon')
  await contains('You save')
  await tap('input[name=shipping]','',1)
  await tap('input[name=payment]','',2)
  await click('Place demo order')
  await wait('.order-status code')
  await check('receipt')
  const pass=await page.evaluate(()=>document.querySelector('.order-status code').textContent)
  const ref=await page.evaluate(()=>document.body.innerText.match(/DRY-ORD-[A-Z0-9]+/)[0])
  await tap('[aria-label="Close checkout"]')
  await tap('[aria-label="Open Shopping Bag"]')
  await contains('Your Bag is Empty')
  await tap('[aria-label="Close bag"]')
  await load('/track')
  await enter('input[name=ref]',ref)
  await enter('input[name=pass]','wrong')
  await click('Track order')
  await wait('.tracking-page [role=alert]')
  await enter('input[name=pass]',pass)
  await click('Track order')
  await contains('Pending')
  await check('tracking')
  await page.evaluate(()=>{
    localStorage.setItem('dury_cart_items_v1','[null,{}]')
    localStorage.setItem('dury_wishlist_ids_v1','{}')
  })
  await load('/')
  await contains(product.name)
  await tap('[aria-label="Open Shopping Bag"]')
  await contains('Your Bag is Empty')
  await tap('[aria-label="Close bag"]')
  await load('/product/not-in-catalog')
  await contains('This piece is unavailable')
  await click('Browse all pieces')
  await page.waitForURL('**/shop')
  await load('/')
  await click('Privacy & Data Policy')
  await contains('Privacy in this demo')
  await load('/')
  await click('Terms of Service')
  await contains('Demo storefront')
  await db.exec('reset role')
  const o=await query('select to_jsonb(o) result from dury_private.orders o')
  assert.equal(o.total,product.price*2-Math.round(product.price*0.2)+450)
  assert.equal(o.payment,'card_demo')
  assert.equal(await query('select sum(reserved)::int result from dury_private.inventory'),2)
  assert.equal(await query('select count(*)::int result from dury_private.orders'),1)
  assert.deepEqual(failures,[])
  console.log('Touch shopping, guest persistence, stock cap, coupon rejection and redemption, express shipping, demo card, reservations and private tracking passed')
}finally{
  if(failures.length)console.error(JSON.stringify(failures))
  await browser?.close()
  await server.close()
  await db.close()
}
