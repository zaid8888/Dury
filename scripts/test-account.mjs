import {previewOptions} from './preview-config.mjs'
import {PGlite} from '@electric-sql/pglite'
import {setup} from './test-schema.mjs'
// Run after npm run build. The browser never contacts a hosted service.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { INITIAL_PRODUCTS } from '../src/data/initialProducts.ts'

const server = await preview(previewOptions(4190))
let browser
const database=new PGlite()
try {
  await setup(database)
  await database.exec("set dury.actor='00000000-0000-4000-8000-000000000001';insert into auth.users values(auth.uid(),'owner@example.org',now());insert into dury_private.staff(user_id,role) values(auth.uid(),'owner')")
  let buying=false
  browser = await chromium.launch({channel:'chrome',headless:true})
  const url = server.resolvedUrls.local[0]
  for (const role of [null,'cashier','inventory','manager','owner']) {
    const page = await browser.newPage()
    page.setDefaultTimeout(4500)
    const writes = []
    const counts = []
    const tickets = []
    const sample=INITIAL_PRODUCTS[0]
    const product={...sample,stock:2,options:[{id:'variant',sku:'TEST-SCAN-123',size:sample.sizes[0],color:sample.colors[0].name,available:2}]}
    const errors = []
    page.on('dialog',async d=>{if(buying&&d.type()==='prompt')await d.accept('Test warehouse');else if(buying||d.message().startsWith('Offline.'))await d.accept();else await d.dismiss()})
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
    const user = {id:'test',email:'account@example.org',app_metadata:{},user_metadata:{}}
    await page.route('**/*',route=>{
      const request = route.request()
      if (request.url().startsWith(url)) return route.continue()
      if(request.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST,GET','access-control-allow-headers':request.headers()['access-control-request-headers'] || '*'}})
      const path = new URL(request.url()).pathname
      const reply = json=>route.fulfill({headers:{'access-control-allow-origin':'*'},body:JSON.stringify(json),contentType:'application/json'})
      if (path==='/auth/v1/token') return reply({user,access_token:'test',refresh_token:'mock',expires_in:3600,token_type:'bearer'})
      if (path==='/auth/v1/user') return reply(user)
      if (path==='/auth/v1/logout') return route.fulfill({status:204})
      if (path.endsWith('/product-image')) return reply({url:'/images/products/modest-kaftan.jpg'})
      if(path.endsWith('/dury_locations')){
        const {op,args}=request.postDataJSON()
        if(!buying)return reply({pending:0,low:0,damaged:0})
        return database.query('select public.dury_locations($1,$2) as data',[op,JSON.stringify(args??{})]).then(r=>reply(r.rows[0].data))
      }
      if(buying&&path.endsWith('/dury_inventory'))return database.query('select public.dury_inventory() as data').then(r=>reply(r.rows[0].data))
      if(buying&&path.endsWith('/dury_purchasing')){
        const {op,args}=request.postDataJSON()
        return database.query('select public.dury_purchasing($1,$2) as data',[op,JSON.stringify(args)]).then(r=>reply(r.rows[0].data))
      }
      if(buying&&path.endsWith('/dury_sales'))return database.query('select public.dury_sales() as data').then(r=>reply(r.rows[0].data))
      if(buying&&path.endsWith('/dury_process')){
        const {ticket,expected_revision,action}=request.postDataJSON()
        return database.query('select public.dury_process($1,$2,$3)',[ticket,expected_revision,action]).then(()=>reply(null))
      }
      if(buying&&path.endsWith('/dury_delivery')){
        const {op,args}=request.postDataJSON()
        return database.query('select public.dury_delivery($1,$2)',[op,JSON.stringify(args)]).then(()=>reply(null))
      }
      if(path.endsWith('/dury_rates'))return reply([{country:'pakistan',city:'',standard:250,express:450}])
      if(path.endsWith('/dury_track'))return reply({reference:'DRY-TEST',state:'Shipped',waybill:'WB-123',courier:'Test Express',timeline:[],placed:'2026-12-22'})
      if(path.endsWith('/dury_site')){
        const {op,args}=request.postDataJSON()
        return database.query('select public.dury_site($1,$2) as data',[op,JSON.stringify(args??{})]).then(r=>reply(r.rows[0].data))
      }
      if(path.endsWith('/dury_insights')){
        const {first_day,last_day}=request.postDataJSON()
        return database.query('select public.dury_insights($1,$2) as data',[first_day,last_day]).then(r=>reply(r.rows[0].data))
      }
      if(path.endsWith('/dury_marketing')){
        const {op,args}=request.postDataJSON()
        if(!buying)return reply(op==='quote'?100:op==='reviews'?[]:{tier:'Member',history:[],opted:op==='opt'})
        return database.query('select public.dury_marketing($1,$2) as data',[op,JSON.stringify(args??{})]).then(r=>reply(r.rows[0].data))
      }
      if(path.endsWith('/dury_finance')){
        const {op,args}=request.postDataJSON()
        return database.query('select public.dury_finance($1,$2) as data',[op,JSON.stringify(args??{})]).then(r=>reply(r.rows[0].data))
      }
      if(path.endsWith('/dury_team')){
        const {op}=request.postDataJSON()
        if(op==='overview')return reply({today:2000,pending:2,requests:1,packing:0})
        if(op==='me')return reply({blocked:[]})
        assert.equal(role,'owner')
        return reply({members:[{email:user.email,role:'owner',active:true,user_id:user.id}],pending:[],templates:[],sessions:[],events:[]})
      }
      if(path.endsWith('/dury_tools'))return reply(request.postDataJSON().op==='library'
        ?{categories:{pret:'Luxury Pret'},collections:[],media:[]}
        :{basket:{},profile:{},orders:[],credit:0,points:0})
      if(path.endsWith('/dury_register_orders'))return reply([])
      if (path.endsWith('/dury_store')) return reply([product])
      if (path.endsWith('/dury_checkout')) {
        tickets.push(request.postDataJSON())
        return reply({reference:'DRY-TEST',tracking:'PRIVATE-CODE',createdAt:new Date().toISOString()})
      }
      if (path.endsWith('/dury_receipts')) return reply([])
      if (path.endsWith('/dury_lookup')) return reply({name:'Test client',phone:'01234'})
      if (path.endsWith('/dury_sales')) {
        if(role==='manager')return reply({orders:[],customers:[]})
        return reply({
          customers:[{id:'client',name:'Test client',phone:'01234',email:'',notes:''}],
          orders:[{id:'sale',customer_id:'client',customer:{fullName:'Test client',phone:'01234'},
            state:'Delivered',reference:'DEMO-1',total:1000,refunded:0,placed:'2026-12-01',channel:'pos',
            paid:true,payment:'Split',shipping:0,details:{cashPortion:400,cardPortion:600},
            units:[{id:'unit',name:sample.name,sku:sample.sku,net:1000}],events:[]}]
        })
      }
      if (path.endsWith('/dury_role')) return reply(role)
      if (path.endsWith('/dury_inventory')) return reply({
        products:INITIAL_PRODUCTS.map(p=>({...p,revision:1,status:'draft'})),
        variants:INITIAL_PRODUCTS.flatMap(p=>p.colors.flatMap(c=>p.sizes.map(size=>({
          id:p.id+c.name+size,productId:p.id,size,color:c.name,onHand:0,reserved:0
        })))),
        movements:INITIAL_PRODUCTS.map(p=>({id:p.id,productId:p.id,time:p.createdAt,reason:'Opening catalog',delta:p.stock}))
      })
      if (path.endsWith('/dury_count')) {
        counts.push(request.postDataJSON())
        return reply(null)
      }
      if (path.endsWith('/dury_change')) {
        writes.push(request.postDataJSON())
        return reply(null)
      }
      return route.abort()
    })
    const waitForElement=selector=>page.waitForFunction(s=>!!document.querySelector(s),selector)
    const clickElement=selector=>page.evaluate(s=>document.querySelector(s).click(),selector)
    if(!role){
      await page.goto(new URL('admin/inventory',url).href)
      await waitForElement('dialog input[name=email]')
      assert.equal(await page.locator('.desk').count(),0)
    }
    await page.goto(url)
    await page.waitForFunction(()=>document.querySelector('button[title^="Sign In"]'))
    async function checkMobileHeader(label){
      for(const width of [320,360,375,380,390,430,600,768,1024]){
        await page.setViewportSize({width,height:820})
        const layout=await page.evaluate(()=>{
          const buttons=[...document.querySelectorAll('.store-header button')].filter(el=>el.offsetWidth)
          return buttons.map(el=>{
            const {left,right,top,height,width}=el.getBoundingClientRect()
            return {left,right,width,height,label:el.textContent,hit:el.contains(document.elementFromPoint(left+width/2,top+height/2))}
          })
        })
        assert.equal(layout.length,6)
        assert.equal(layout.at(-1).label,label)
        assert.ok(layout.every((b,i)=>b.left>=(layout[i-1]?.right??0)&&b.right<=width-5&&b.hit),JSON.stringify({width,layout}))
        if(width<=600)assert.ok(layout.every(b=>b.width>=44&&b.height>=44),JSON.stringify(layout))
        if(width===380 && process.env.DESK_SHOT)await page.screenshot({path:'node_modules/.tmp/'+label+'.png',clip:{x:0,y:0,width,height:202}})
      }
      await page.setViewportSize({width:1280,height:800})
    }
    if(!role)await checkMobileHeader('Login')
    await page.evaluate(email=>{
      document.querySelector('button[title^="Sign In"]').click()
      return new Promise(resolve=>setTimeout(()=>{
        const form=document.querySelector('dialog form')
        form.elements.email.value=email
        form.elements.password.value='dummy-password'
        form.requestSubmit()
        resolve()
      },50))
    },user.email)
    await page.waitForFunction(()=>document.querySelector('dialog')?.innerText.includes('Sign out'))
    const checkStorefront=async()=>{
      const content=await page.evaluate(()=>Array.from(document.querySelectorAll('header,footer,main,.drawer-backdrop'),n=>n.textContent).join(' '))
      assert.doesNotMatch(content,/\bStaff\b|Boutique POS|POS Sync|Admin Clothing Manager|Manager Portal|POS Register/i)
    }
    await checkStorefront()
    if(role==='owner'){
      await clickElement('dialog [aria-label=Close]')
      await checkMobileHeader('Account')
      await page.setViewportSize({width:390,height:820})
      await clickElement('.mobile-menu-btn')
      await waitForElement('.drawer-backdrop')
      await checkStorefront()
      await clickElement('.drawer-backdrop .btn-primary')
      await waitForElement('dialog[open]')
      await page.setViewportSize({width:1280,height:800})
    }
    const buttons = await page.evaluate(()=>Array.from(document.querySelectorAll('dialog button'),b=>b.textContent))
    assert.equal(buttons.includes('Manage inventory'),!!role && role!=='cashier')
    assert.equal(buttons.includes('Open POS'),!!role && role!=='inventory')
    const clickText=async text=>{
      await page.waitForFunction(t=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent.includes(t) && !b.disabled),text)
      await page.evaluate(t=>Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes(t) && !b.disabled).click(),text)
    }
    if(role==='cashier'){
      await clickText('Open POS')
      await page.waitForURL('**/pos')
      await page.waitForFunction(()=>document.querySelector('.register-panel')?.textContent.includes('Open shift'))
      await page.evaluate(()=>document.querySelector('input[placeholder*="exact SKU"]').focus())
      await page.keyboard.type('TEST-SCAN-123')
      await page.keyboard.press('Enter')
      await clickText('Hold ticket')
      await page.waitForFunction(()=>document.querySelector('[aria-label="Resume ticket"]:enabled'))
      await page.evaluate(()=>{
        const el=document.querySelector('[aria-label="Resume ticket"]')
        el.value='0'
        el.dispatchEvent(new Event('change',{bubbles:true}))
      })
      await clickText('Split')
      const enter=async (selector,value)=>page.evaluate(([selector,value])=>{
        const input=document.querySelector(selector)
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),'value').set.call(input,value)
        input.dispatchEvent(new Event('input',{bubbles:true}))
      },[selector,value])
      await enter('input[type=tel]','01234')
      await clickText('Find by phone')
      await page.waitForFunction(()=>document.body.textContent.includes('Customer found'))
      await enter('.register-tools input','500')
      await clickText('Complete Sale')
      await page.waitForFunction(()=>document.body.textContent.includes('DRY-TEST'))
      await page.emulateMedia({media:'print'})
      for(const paper of [58,80]){
        const dimensions=await page.evaluate(mm=>{
          const el=document.querySelector('.printable-receipt-area')
          el.dataset.paper=mm
          return [el.offsetWidth,el.clientWidth,el.scrollWidth]
        },paper)
        assert.ok(Math.abs(dimensions[0]-paper*96/25.4)<2,JSON.stringify(dimensions))
        assert.ok(dimensions[2]<=dimensions[1]+1,JSON.stringify(dimensions))
      }
      await page.emulateMedia({media:'screen'})
      assert.equal(tickets[0].payload.channel,'pos')
      assert.equal(tickets[0].payload.cash,500)
      assert.equal(tickets[0].payload.customer.fullName,'Test client')
      assert.equal(tickets[0].payload.items[0].id,'variant')
      await clickText('New Sale')
      await clickText('+ Add to Bill')
      await clickText('Card')
      await page.waitForFunction(()=>document.body.textContent.includes('Offline reload ready'))
      await page.context().setOffline(true)
      await clickText('Complete Sale')
      await page.waitForFunction(()=>document.body.textContent.includes('Pending offline bill'))
      assert.equal(tickets.length,1)
      await page.reload({waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>document.body.textContent.includes('Sync pending (1)')&&document.body.textContent.includes('+ Add to Bill'))
      await page.context().setOffline(false)
      await page.waitForFunction(()=>document.body.textContent.includes('All queued sales synced'))
      assert.equal(tickets.length,2)
    }
    if(!role){
      await waitForElement('.rewards summary')
      await clickElement('.rewards summary')
      await clickText('Join the newsletter')
      await page.waitForFunction(()=>document.querySelector('.rewards')?.textContent.includes('Unsubscribe'))
      await page.evaluate(()=>document.querySelector('dialog [aria-label=Close]').click())
      await page.waitForFunction(name=>Array.from(document.querySelectorAll('h4')).some(h=>h.textContent===name),sample.name)
      await page.evaluate(name=>Array.from(document.querySelectorAll('h4')).find(h=>h.textContent===name).click(),sample.name)
      await page.waitForURL('**/product/**')
      await page.goBack()
      await page.waitForFunction(()=>!document.querySelector('[aria-label="Close product view"]'))
      await page.goForward()
      await waitForElement('[aria-label="Close product view"]')
      await clickText('Add to Shopping Bag')
      await page.evaluate(()=>document.querySelector('[aria-label="Close product view"]').click())
      await page.evaluate(()=>document.querySelector('[aria-label="Open Shopping Bag"]').click())
      await clickText('Proceed to Checkout')
      await page.waitForFunction(()=>document.querySelector('.modal-backdrop form'))
      await page.evaluate(()=>{
        const values=['Client','client@example.org','03001234567','Sample address']
        document.querySelectorAll('.modal-backdrop input[required]').forEach((input,i)=>{
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,values[i])
          input.dispatchEvent(new Event('input',{bubbles:true}))
        })
      })
      await page.evaluate(()=>document.querySelector('input[aria-label="Coupon code"]').focus())
      await page.keyboard.type('WINTER')
      await clickText('Apply coupon')
      await page.waitForFunction(()=>document.body.textContent.includes('You save'))
      await clickText('Place demo order')
      await page.waitForFunction(()=>document.body.textContent.includes('DRY-TEST'))
      assert.equal(tickets[0].payload.channel,'web')
      assert.equal(tickets[0].payload.coupon,'WINTER')
      await page.waitForFunction(()=>document.body.textContent.includes('PRIVATE-CODE'))
      await page.goto(new URL('track',url).href)
      await waitForElement('.tracking-page form')
      await page.evaluate(()=>{
        const form=document.querySelector('.tracking-page form')
        form.elements.ref.value='DRY-TEST'
        form.elements.pass.value='PRIVATE-CODE'
        form.requestSubmit()
      })
      await page.waitForFunction(()=>document.body.textContent.includes('WB-123'))
      assert.equal(tickets[0].payload.items[0].id,'variant')
    }
    if (buttons.includes('Manage inventory')) {
      await page.evaluate(()=>document.querySelector('dialog .btn-primary').click())
      await page.waitForFunction(()=>document.querySelector('.desk-metrics')?.textContent.includes('350'))
      if(role==='owner' && process.env.DESK_SHOT) await page.screenshot({path:'node_modules/.tmp/overview.png'})
      if(role==='inventory') await page.setViewportSize({width:375,height:800})
      if (process.env.DESK_SHOT && role==='inventory') await page.screenshot({path:'node_modules/.tmp/mobile.png'})
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      const go = name=>page.evaluate(name=>Array.from(document.querySelectorAll('.desk nav button')).find(b=>b.textContent===name).click(),name)
      assert.equal(new URL(page.url()).pathname,new URL('admin',url).pathname)
      if(role==='inventory'){
        await page.goto(new URL('admin/reports',url).href)
        await waitForElement('.desk-metrics')
        assert.equal(new URL(page.url()).pathname,new URL('admin',url).pathname)
      }
      await go('Inventory')
      await page.waitForURL('**/admin/inventory')
      if(role==='owner'){
        await page.reload()
        await waitForElement('.desk-scroll tbody')
        await go('Products')
        await page.waitForURL('**/admin/products')
        await page.goBack()
        await page.waitForURL('**/admin/inventory')
        await page.goForward()
        await page.waitForURL('**/admin/products')
        await page.goBack()
        await page.waitForURL('**/admin/inventory')
        await waitForElement('.desk nav [aria-current=page]')
        assert.equal(await page.evaluate(()=>document.querySelector('.desk nav [aria-current=page]').textContent),'Inventory')
      }
      await page.waitForFunction(()=>document.querySelector('.desk-scroll tbody'))
      await page.evaluate(()=>document.querySelector('.desk-scroll tbody button.desk-secondary').click())
      await page.waitForFunction(()=>document.querySelector('dialog.stock-dialog[open]'))
      if (process.env.DESK_SHOT && role==='inventory') await page.screenshot({path:'node_modules/.tmp/count.png'})
      const fill = (selector,value)=>page.evaluate(([selector,value])=>{
        const input=document.querySelector(selector)
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),'value').set.call(input,value)
        input.dispatchEvent(new Event('input',{bubbles:true}))
      },[selector,value])
      await fill('.stock-dialog input[type=text]','Shelf count')
      await fill('.stock-dialog input[type=number]','999')
      await page.waitForFunction(()=>document.querySelector('.stock-dialog [role=alert]'))
      await fill('.stock-dialog input[type=number]','2')
      await page.waitForFunction(()=>document.querySelector('.stock-dialog .desk-primary:enabled'))
      await page.evaluate(()=>document.querySelector('.stock-dialog .desk-primary').click())
      await page.waitForFunction(()=>document.body.textContent.includes('Stock updated') && !document.querySelector('dialog'))
      assert.equal(counts[0].operation,'allocate')
      assert.deepEqual(Object.values(counts[0].counts),[2])
      await go('History')
      await page.waitForFunction(()=>document.querySelector('tbody')?.textContent.includes('Opening catalog'))
      const sections=await page.evaluate(()=>Array.from(document.querySelectorAll('.desk nav button'),b=>b.textContent))
      assert.equal(sections.includes('Purchases'),role!=='inventory')
      assert.equal(sections.includes('Suppliers'),role!=='inventory')
      if(role==='owner'){
        buying=true
        await page.setViewportSize({width:375,height:800})
        await page.goto(new URL('admin/suppliers',url).href)
        await clickText('Add supplier')
        await fill('.buy input[name=name]','Test Weavers')
        await clickText('Save supplier')
        await waitForElement('.buy summary')
        await go('Purchases')
        await clickText('New purchase order')
        await page.evaluate(()=>{
          for(const select of document.querySelectorAll('.buy-editor select'))select.selectedIndex=1
        })
        await fill('.buy input[name=q0]','4')
        await fill('.buy input[name=c0]','500')
        await clickText('Create purchase order')
        await waitForElement('.buy-action input[name=qty]')
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
        await fill('.buy-action input[name=qty]','3')
        await clickText('Receive stock')
        await page.waitForFunction(()=>document.querySelector('.buy')?.textContent.includes('3 received'))
        await fill('.buy input[name=invoice]','INV-42')
        await fill('.buy input[name=issued]','2026-12-21')
        await fill('.buy input[name=due]','2027-01-10')
        await clickText('Attach invoice')
        await waitForElement('.buy input[name=amount]')
        await fill('.buy input[name=amount]','1500')
        await page.evaluate(()=>{document.querySelector('.buy input[name=amount]').form.elements.note.value='Bank entry'})
        await clickText('Record payment')
        await page.waitForFunction(()=>document.querySelector('.buy')?.textContent.includes('Entry recorded'))
        await page.waitForFunction(()=>document.querySelector('.buy button')&&!document.querySelector('.buy input[name=amount]'))
        await page.evaluate(()=>{
          const f=[...document.querySelectorAll('.buy-action')].find(el=>el.textContent.includes('Return to supplier'))
          f.elements.qty.value='1'
          f.elements.note.value='Damaged'
          f.requestSubmit()
        })
        await page.waitForFunction(()=>document.querySelector('.buy')?.textContent.includes('Record supplier refund'))
        assert.equal(await page.evaluate(()=>document.querySelector('.buy input[name=amount]').max),'500')
        assert.equal((await database.query('select sum(on_hand)::int as total from dury_private.inventory')).rows[0].total,352)
        await go('Locations')
        await waitForElement('.stock-choice')
        await clickText('Add location')
        await page.waitForFunction(()=>document.querySelector('.locations select')?.textContent.includes('Test warehouse'))
        await page.evaluate(()=>{
          const row=[...document.querySelectorAll('.stock-choice')].find(b=>b.textContent.includes('2 on hand')&&!b.textContent.includes('Unallocated'))
          row.click()
        })
        await waitForElement('.locations select[name=dest]')
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
        await page.evaluate(()=>{
          const select=document.querySelector('.locations select[name=dest]')
          select.value=[...select.options].find(o=>o.text==='Test warehouse').value
          const form=select.form
          form.elements.qty.value='1'
          form.elements.note.value='Mobile transfer'
          form.requestSubmit()
        })
        await page.waitForFunction(()=>document.querySelector('.locations')?.textContent.includes('1 on hand'))
        await page.evaluate(()=>{
          const s=document.querySelector('.locations select')
          s.value=[...s.options].find(o=>o.text==='Test warehouse').value
          s.dispatchEvent(new Event('change',{bubbles:true}))
        })
        await waitForElement('.stock-choice')
        await clickElement('.stock-choice')
        await page.waitForFunction(()=>document.querySelector('.locations')?.textContent.includes('PO-1'))
        assert.equal((await database.query("select sum(on_hand)::int as total from dury_private.inventory where location_id='main'")).rows[0].total,351)
        await page.setViewportSize({width:1280,height:800})
        await go('Content')
        assert.ok(await page.evaluate(()=>document.querySelector('.desk-links').getBoundingClientRect().bottom<=innerHeight+1))
        await waitForElement('input[name=heading]')
        await fill('input[name=heading]','A winter collection')
        await clickText('Save site draft')
        await page.waitForFunction(()=>document.body.textContent.includes('Draft saved'))
        await clickText('Publish site')
        await page.waitForFunction(()=>document.body.textContent.includes('Storefront updated'))
        await go('Analytics')
        await page.waitForFunction(()=>document.body.textContent.includes('Orders with known cost'))
        await go('Settings')
        await waitForElement('input[name=limit]')
        await go('Marketing')
        await waitForElement('.marketing textarea')
        await fill('.marketing textarea','Winter preview')
        await clickText('Save draft')
        await page.waitForFunction(()=>document.querySelector('.marketing')?.textContent.includes('Winter preview'))
        await fill('.marketing input[name=code]','WINTER')
        await clickText('Create coupon')
        await page.waitForFunction(()=>document.querySelector('.marketing')?.textContent.includes('WINTER'))
        await page.setViewportSize({width:375,height:780})
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await page.setViewportSize({width:1280,height:800})
        await go('Finance')
        await page.waitForFunction(()=>document.body.textContent.includes('Opening and closing report'))
        await fill('.buy input[name=category]','Utilities')
        await fill('.buy input[name=amount]','890')
        await fill('.buy input[name=note]','Test expense')
        await clickText('Record expense today')
        await page.waitForFunction(()=>document.body.textContent.includes('Test expense'))
        const stock=(await database.query('select public.dury_inventory() data')).rows[0].data
        const piece=stock.variants.find(v=>v.onHand>0)
        const item=stock.products.find(p=>p.id===piece.productId)
        await database.query('select public.dury_publish($1,$2,true)',[item.id,item.revision])
        const total=item.price+450
        const web=(await database.query('select public.dury_checkout($1,$2) data',[crypto.randomUUID(),JSON.stringify({
          channel:'web',customer:{fullName:'Sample',address:'Test street',phone:'01234',city:'Lahore'},shipping:'express',method:'cod',
          items:[{id:piece.id,quantity:1,price:item.price}],total
        })])).rows[0].data
        await go('Orders')
        await clickText(web.reference)
        await clickText('Mark Confirmed')
        await clickText('Mark Packed')
        await waitForElement('.delivery input[name=courier]')
        await fill('.delivery input[name=courier]','Test Express')
        await fill('.delivery input[name=reference]','WB-42')
        await clickText('Mark shipped')
        await clickText('Mark Delivered')
        await waitForElement('.delivery input[name=amount]')
        await fill('.delivery input[name=reference]','COD-42')
        await fill('.delivery input[name=amount]',String(total))
        await clickText('Reconcile COD')
        await page.waitForFunction(()=>document.querySelector('.delivery')?.textContent.includes('Payment reference'))
        const info=(await database.query('select public.dury_track($1,$2) data',[web.reference,web.tracking])).rows[0].data
        assert.equal(info.state,'Delivered')
        assert.equal(info.paid,true)
        assert.equal(info.waybill,'WB-42')
        buying=false
        await page.goto(new URL('admin',url).href)
        await waitForElement('.desk-metrics')
      }
      assert.equal(sections.includes('Marketing'),role!=='inventory')
      assert.equal(sections.includes('Finance'),role!=='inventory')
      assert.equal(sections.includes('Settings'),role==='owner')
      assert.equal(sections.includes('Analytics'),role!=='inventory')
      assert.equal(sections.includes('Team'),role==='owner')
      await go('Alerts')
      await waitForElement('.team-alerts')
      if(role==='owner'){
        await page.setViewportSize({width:375,height:800})
        await go('Team')
        await waitForElement('.team .desk-item')
        await clickText('Invite employee')
        await waitForElement('.team form input[name=email]')
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
        await page.setViewportSize({width:1280,height:800})
      }
      assert.equal(sections.includes('Orders'),role!=='inventory')
      if(role!=='inventory'){
        await go('Studio')
        await page.waitForFunction(()=>document.querySelector('.merchandise [aria-label="Select garment"]'))
        await page.evaluate(()=>{
          const el=document.querySelector('.merchandise [aria-label="Select garment"]')
          el.selectedIndex=1
          el.dispatchEvent(new Event('change',{bubbles:true}))
        })
        await clickText('Generate missing SKUs')
        await page.waitForFunction(()=>document.querySelector('.print-labels svg rect'))
        for(const tab of ['Orders','Customers','Reports','Returns']){
          await go(tab)
          const expected=role==='manager'?'No matching records':tab==='Customers'?'Test client':tab==='Reports'?'Daily delivered net':'DEMO-1'
          await page.waitForFunction(t=>document.querySelector('.sales')?.textContent.includes(t),expected)
          if(tab==='Returns' && role==='owner'){
            await clickText('DEMO-1')
            await page.waitForFunction(()=>document.body.textContent.includes('Partial refund'))
          }
        }
      }
      await go('Products')
      await page.waitForFunction(name=>document.body.textContent.includes(name),INITIAL_PRODUCTS[0].name)
      const hasEdit = await page.evaluate(()=>!!document.querySelector('[title="Edit clothing item"]'))
      if (role==='inventory') assert.equal(hasEdit,false)
      else {
        await clickText('Next')
        await clickText('Previous')
        await clickText('Duplicate')
        await page.waitForFunction(()=>document.querySelector('.modal-backdrop form input')?.value.includes('(copy)'))
        await clickText('Cancel')
        await page.evaluate(()=>document.querySelector('[title="Edit clothing item"]').click())
        await page.waitForFunction(()=>document.body.textContent.includes('Save Changes'))
        await page.evaluate(()=>{
          const input = document.querySelector('.garment-image input')
          const transfer = new DataTransfer()
          transfer.items.add(new File(['mock'], 'photo.jpg',{type:'image/jpeg'}))
          input.files=transfer.files
          input.dispatchEvent(new Event('change',{bubbles:true}))
        })
        await page.waitForFunction(()=>document.body.textContent.includes('Uploaded.'))
        await page.evaluate(()=>document.querySelector('.modal-backdrop form').requestSubmit())
        await page.waitForFunction(()=>document.body.textContent.includes('Catalog updated'))
        assert.equal(writes[0].item.images[0],'/images/products/modest-kaftan.jpg')
        assert.equal(writes[0].item.revision,1)
        assert.equal(writes[0].action,'edit')
        assert.equal(writes[0].item.name,INITIAL_PRODUCTS[0].name)
      }
    }
    if(!role||role==='cashier'){
      await page.goto(new URL('admin/orders',url).href)
      await waitForElement('dialog [role=alert]')
      assert.equal(await page.locator('.desk').count(),0)
    }
    assert.deepEqual(errors,[])
    console.log(role || 'customer','passed')
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
  await database.close()
}
