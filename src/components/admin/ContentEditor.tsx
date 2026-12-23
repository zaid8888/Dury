import {useEffect,useState} from 'react'
import {fields,site,type Site,type Copy} from '../../lib/site'
import {Factor} from '../auth/Factor'

export function ContentEditor({settings,publish,collections}:{settings:boolean;publish:boolean;collections:string[]}){
  const [page,setPage]=useState<Site>()
  const [doc,setDoc]=useState<Copy>({})
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    let active=true
    site('read').then(s=>{if(active){setPage(s);setDoc(s.draft)}}).catch(e=>setMessage(e.message))
    return ()=>{active=false}
  },[])
  async function run(op:string,args:object={}){
    setBusy(true);setMessage('')
    try{
      const next=await site(op,{revision:page?.revision,doc,...args})
      setPage(next);setDoc(next.draft)
      setMessage(op==='save'?'Draft saved':op==='settings'?'Settings saved':'Storefront updated')
    }catch(e){setMessage((e as Error).message)}
    finally{setBusy(false)}
  }
  if(!page)return <p>{message||'Loading…'}</p>
  const stories=doc.stories??[]
  function group(name:string,keys:(keyof typeof fields)[]){
    return <details open={name==='Homepage'}><summary>{name}</summary>
      {keys.map(k=><label key={k}>{fields[k]}
        {k==='collection'?<select value={doc.collection??''} onChange={e=>setDoc({...doc,collection:e.target.value})}>
          <option value="">Featured products</option>{collections.map(c=><option key={c}>{c}</option>)}
        </select>:['about','privacy','terms','shipping','returns','contact','faq','intro','description'].includes(k)?
          <textarea rows={4} value={doc[k]??''} onChange={e=>setDoc({...doc,[k]:e.target.value})}/>:
          <input name={k} maxLength={['home','shop','collections','story','journal'].includes(k)?16:k==='image'?500:120}
            value={doc[k]??''} onChange={e=>setDoc({...doc,[k]:e.target.value})}/>}
      </label>)}
    </details>
  }
  return <div className="buy marketing">
    {settings?<><section className="desk-panel"><h3>Web orders</h3>
      <form onSubmit={e=>{
        e.preventDefault()
        const f=new FormData(e.currentTarget)
        void run('settings',{paused:f.get('mode')==='paused',limit:Number(f.get('limit'))})
      }}>
        <label>Checkout<select name="mode" defaultValue={page.paused?'paused':'open'}><option value="open">Accept orders</option><option value="paused">Pause online orders</option></select></label>
        <label>Pending orders allowed per phone number<input name="limit" required type="number" min={1} max={50} defaultValue={page.pending_limit}/></label>
        <button disabled={busy} className="desk-primary">Save settings</button>
      </form></section><section className="desk-panel"><Factor enroll/></section></>:
      <section className="desk-panel">
        <h3>Storefront editor</h3>
        <p>Blank fields use the original storefront. Publishing replaces the current version. Last published {page.published?new Date(page.published).toLocaleString():'· Original version'}.</p>
        {group('Homepage',['banner','heading','intro','image','cta','collection'])}
        {group('Navigation labels',['home','shop','collections','story','journal'])}
        {group('About and policies',['about','privacy','terms','shipping','returns','faq','contact'])}
        {group('Search appearance',['title','description'])}
        <details><summary>Journal · {stories.length} custom articles</summary>
          <p>Custom articles replace the sample journal.</p>
          {stories.map((article,i)=><article key={i}>
            {(['title','body'] as const).map(k=><label key={k}>{k==='title'?'Headline':'Article text'}
              <textarea rows={k==='title'?1:6} value={article[k]} onChange={e=>setDoc({...doc,stories:stories.map((a,j)=>i===j?{...a,[k]:e.target.value}:a)})}/>
            </label>)}
            <button className="desk-secondary" onClick={()=>setDoc({...doc,stories:stories.filter((_,j)=>j!==i)})}>Remove article</button>
          </article>)}
          <button className="desk-secondary" onClick={()=>setDoc({...doc,stories:[...stories,{title:'',body:''}]})}>Add article</button>
        </details>
        <div className="desk-actions">
          <button className="desk-secondary" disabled={busy} onClick={()=>void run('save')}>Save site draft</button>
          {publish&&<button className="desk-primary" disabled={busy} onClick={()=>void run('publish')}>Publish site</button>}
          {publish&&page.previous&&<button className="desk-secondary" disabled={busy} onClick={()=>{if(confirm('Replace the live site and draft with the previous version?'))void run('restore')}}>Restore previous version</button>}
        </div>
      </section>}
    <p role="status">{message}</p>
  </div>
}
