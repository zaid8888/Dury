import {previewOptions} from './preview-config.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'

const server=process.env.DURY_SITE_URL?null:await preview(previewOptions(4192))
const origin=process.env.DURY_SITE_URL||server.resolvedUrls.local[0]
let browser
try{
  browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage({viewport:{width:375,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const siteURL=path=>new URL('.'+path,origin.endsWith('/')?origin:origin+'/').href
  const load=async path=>{
    const response=await page.goto(siteURL(path),{waitUntil:'domcontentloaded'})
    assert.equal(response.status(),200,path)
  }
  if(process.env.DURY_SITE_URL){
    for(const path of ['/shop/','/admin','/admin/','/pos']){
      const response=await page.request.get(siteURL(path))
      assert.equal(response.status(),200,path)
      assert.match(await response.text(),/id="root"/,path)
    }
  }
  const rpc=name=>page.waitForResponse(r=>r.url().endsWith('/rpc/'+name)&&r.request().method()==='POST',{timeout:15000})
  const catalog=rpc('dury_store')
  const live=rpc('dury_site')
  await load('/')
  const [products,content]=await Promise.all([catalog,live])
  assert.equal(products.status(),200)
  assert.equal(content.status(),200)
  const copy=await content.json()
  assert.equal(typeof copy.paused,'boolean')
  assert.ok(!('draft' in copy))
  const [item]=await products.json()
  assert.ok(item,'No demo product available')
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Mobile overflow on '+page.url())
  await page.waitForFunction(()=>['header','h1'].every(selector=>{
    const element=document.querySelector(selector)
    return element?.getBoundingClientRect().height>0 && getComputedStyle(element).visibility==='visible'
  }))
  await fits()
  for(const path of ['/shop','/category/'+encodeURIComponent(item.category),...(item.collection?['/collection/'+encodeURIComponent(item.collection)]:[])]){
    await load(path)
    await page.waitForFunction(name=>[...document.querySelectorAll('h4')].some(n=>n.textContent===name),item.name,{timeout:12000})
    await fits()
  }
  await load('/product/'+encodeURIComponent(item.id))
  await page.waitForFunction(()=>document.querySelector('[aria-label="Close product view"]'),null,{timeout:12000})
  await fits()
  assert.ok((await page.title()).includes(item.name))
  await load('/admin/content')
  await page.waitForFunction(()=>document.querySelector('dialog input[type=password]'))
  assert.equal(await page.locator('.desk').count(),0)
  await fits()
  await load('/pos/')
  await page.waitForFunction(()=>document.querySelector('dialog input[type=password]'))
  const ready=await page.evaluate(async()=>{
    const worker=new URL('../register-sw.js',location.href)
    await navigator.serviceWorker.register(worker.href)
    const registration=await navigator.serviceWorker.ready
    const paths=[...document.querySelectorAll('script[src],link[rel=stylesheet],link[rel=modulepreload]')].map(el=>new URL(el.src||el.href).pathname)
    return new Promise(resolve=>{
      const timer=setTimeout(()=>resolve('timeout'),10000)
      navigator.serviceWorker.onmessage=e=>{clearTimeout(timer);resolve(e.data.action)}
      registration.active.postMessage({action:'prepare-register',paths})
    })
  })
  assert.equal(ready,'register-ready')
  await page.context().setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.querySelector('dialog input[type=password]'))
  await page.context().setOffline(false)
  console.log('Offline POS navigation passed')
  assert.deepEqual(errors,[])
  console.log('Store, published content, mobile routes, product title and staff sign-in passed')
}finally{
  await browser?.close()
  await server?.close()
}
