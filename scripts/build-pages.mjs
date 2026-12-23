import {build,loadEnv} from 'vite'
import {copyFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

// Build for the Pages project path separately from the root deployment.
const outDir='dist-pages'
const env=loadEnv('production',process.cwd(),'VITE_')
const key=env.VITE_SUPABASE_PUBLISHABLE_KEY
if(!key?.startsWith('sb_publishable_'))throw new Error('Expected a public Supabase publishable key')
const result=await fetch(new URL('/rest/v1/rpc/dury_store',env.VITE_SUPABASE_URL),{
  method:'POST',headers:{apikey:key,'content-type':'application/json'},body:'{}'
})
if(!result.ok)throw Error('Could not read the public catalog, HTTP '+result.status)
const products=await result.json()
await build({base:'/Dury/',build:{outDir}})
const index=join(outDir,'index.html')
writeFileSync(join(outDir,'.nojekyll'),'')
copyFileSync(index,join(outDir,'404.html'))

// GitHub Pages serves directories. Give known routes an entry file for direct visits,
// and use the SPA as the fallback for products created between deployments.
const sections=['products','studio','inventory','locations','history','orders','customers','content',
  'analytics','settings','marketing','finance','reports','returns','archived','alerts','team','suppliers','purchases']
const routes=new Set(['shop','track','admin','pos',...sections.map(name=>'admin/'+name)])
for(const p of products){
  for(const [area,name] of [['product',p.id],['category',p.category],['collection',p.collection]]){
    if(typeof name==='string'&&/^[\p{L}\p{N}][\p{L}\p{N} _&'-]{0,98}$/u.test(name)&&
      !/^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(name)&&name===name.trim())routes.add(area+'/'+name)
  }
}
for(const route of routes){
  const target=join(outDir,route)
  mkdirSync(target,{recursive:true})
  copyFileSync(index,join(target,'index.html'))
}
console.log('Built',routes.size,'direct routes for /Dury/')
