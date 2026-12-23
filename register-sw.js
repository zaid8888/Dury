// Cache only built public files. Never intercept authentication or database traffic.
const base=new URL(self.registration.scope).pathname
const cacheName='dury-pos-v2:'+base
const posRoute=base+'pos'
// Pages redirects /pos to /pos/. Cache the final document so offline navigation
// never gets a redirected response from the service worker.
const posDocument=base==='/'?posRoute:posRoute+'/'
const logo=base+'images/dury-logo.png'
const isAsset=path=>path.startsWith(base)&&/^assets\/[\w.-]+\.(js|css)$/.test(path.slice(base.length))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('message',event=>{
  if(event.data?.action!=='prepare-register')return
  const assets=event.data.paths.filter(isAsset)
  if(!assets.length)return
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll([posDocument,logo,...assets])).then(()=>event.source.postMessage({action:'register-ready'})).catch(()=>{}))
})
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(url.origin!==self.location.origin||event.request.method!=='GET')return
  const pos=event.request.mode==='navigate'&&(url.pathname===posRoute||url.pathname===posRoute+'/')
  if(!pos&&url.pathname!==logo&&!isAsset(url.pathname))return
  event.respondWith(fetch(event.request).catch(async()=>{
    const cache=await caches.open(cacheName)
    return await cache.match(pos?posDocument:url.pathname)||Response.error()
  }))
})

