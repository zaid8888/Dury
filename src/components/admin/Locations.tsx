import {useEffect,useState} from 'react'
import {supabase} from '../../lib/account'
import {newTicket} from '../../lib/commerce'
import {formatPrice} from '../../lib/storage'
import {dateTime,type StockRow} from './inventory'

type Batch={id:string;code:number;source:string;date:string;qty:number;cost:number|null}
type Bucket={id:string;site:string;product:string;variant:string|null;qty:number;reserved:number;version:number;minimum:number|null;target:number|null;batches:Batch[]}
type Data={
  sites:{id:string;name:string}[]
  stock:Bucket[]
  lastSales:Record<string,string>
  reviews:{id:string;bucket:string;before:number;after:number;note:string;time:string;state:string;mine:boolean;by:string;reviewer?:string}[]
  history:{bucket:string;qty:number;time:string;reason:string;email:string;batches:string}[]
}
type Props={rows:StockRow[];manager:boolean;count:boolean;refresh:()=>Promise<void>}
const sum=<T,>(items:T[],value:(item:T)=>number)=>items.reduce((n,item)=>n+value(item),0)
const suggested=(b:Bucket)=>b.minimum!==null&&b.qty-b.reserved<=b.minimum?Math.max(0,(b.target??0)-b.qty+b.reserved):0

export function Locations({rows,manager,count,refresh}:Props){
  const [data,setData]=useState<Data>()
  const [site,choose]=useState('main')
  const [selected,select]=useState('')
  const [view,show]=useState('Stock')
  const [filter,setFilter]=useState('')
  const [query,search]=useState('')
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const [today]=useState(()=>Date.now())
  const [days,setDays]=useState(90)
  useEffect(()=>{
    let active=true
    void supabase.rpc('dury_locations',{op:'list'}).then(({data,error})=>{
      if(!active)return
      if(error)setError('Could not load locations. Check access and refresh.')
      else setData(data)
      setBusy(false)
    })
    return ()=>{active=false}
  },[])
  async function post(op:string,args:object){
    if(busy)return
    setBusy(true);setError('');setMessage('')
    try{
      const result=await supabase.rpc('dury_locations',{op,args})
      if(result.error){
        setError(result.error.code==='P0001'?result.error.message:result.error.code==='23505'?'Duplicate name or entry. Refresh and check existing records.':'Check your permissions and values. Refresh before retrying.')
        return
      }
      setData(result.data)
      setMessage(op==='count'?'Count recorded. Differences require approval.':'Saved successfully.')
      if(op==='transfer'||op==='approve')await refresh()
    }finally{setBusy(false)}
  }
  if(!data)return <p role="status">{error||'Loading locations…'}</p>
  const labels=new Map<string,string>()
  const products=new Map(rows.map(p=>[p.id,p]))
  for(const p of rows)for(const v of p.variants)labels.set(v.id,[v.sku||p.sku,p.name,v.color,v.size].join(' · '))
  const byBucket=new Map(data.stock.map(b=>[b.id,b]))
  const name=(b:Bucket)=>b.variant?labels.get(b.variant):products.get(b.product)?.name+' · Unallocated'
  const location=(key:string)=>data.sites.find(s=>s.id===key)?.name
  const describe=(id:string)=>{
    const b=byBucket.get(id)
    return b?location(b.site)+' · '+name(b):'Unknown'
  }
  const here=data.stock.filter(b=>b.site===site)
  const batches=here.flatMap(b=>b.batches)
  const known=sum(batches,b=>b.qty*(b.cost??0))
  const unknown=sum(batches,b=>b.cost===null?b.qty:0)
  const options=rows.flatMap(p=>[
    ...p.variants.map(v=>({key:v.id,variant:v.id as string|null,product:p.id,label:labels.get(v.id)!})),
    ...(site==='main'?[{key:p.id+'-unallocated',variant:null,product:p.id,label:p.name+' · Unallocated'}]:[])
  ])
  const byKey=new Map(here.map(b=>[b.variant??b.product+'-unallocated',b]))
  const available=options.map(o=>{
    const b:Bucket=byKey.get(o.key)??{...o,id:'',site,qty:0,reserved:0,version:0,minimum:null,target:null,batches:[]}
    const last=b.variant&&data.lastSales[b.variant]
    const cutoff=today-days*86400000
    const stale=(!last||Date.parse(last)<cutoff)?sum(b.batches,t=>Date.parse(t.date)<cutoff?t.qty:0):0
    return {...o,b,stale}
  })
  const visible=available.filter(o=>(!filter||(filter==='held'&&o.b.qty>0)||(filter==='low'&&suggested(o.b)>0)||(filter==='old'&&o.stale>0))
    && [o.label,...o.b.batches.map(t=>'#'+t.code+' '+t.source)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b)=>b.b.qty-a.b.qty)
  const reviews=data.reviews.filter(r=>r.state==='Pending')
  const activity=data.history.filter(e=>byBucket.get(e.bucket)?.site===site)
  const current=available.find(o=>o.key===selected)
  function switchSite(key:string){choose(key);select('');setFilter('');search('');show('Stock');setError('');setMessage('')}
  function pick(key:string){select(key);show('Details');setError('');setMessage('')}
  function submit(e:React.FormEvent<HTMLFormElement>,op:string,b:Bucket,batch?:string){
    e.preventDefault()
    const args=Object.fromEntries(new FormData(e.currentTarget))
    const description=op==='transfer'?'Move '+args.qty+' units to '+location(String(args.dest)):op==='count'?'Submit count of '+args.qty:op==='cost'?'Set cost for the entire batch at all locations':'Save reorder levels'
    if(!confirm(description+'?'))return
    void post(op,{site,product:b.product,variant:b.variant,version:b.version,id:newTicket(),batch,...args})
  }
  return <div className="buy locations">
    <section className="desk-panel">
      <div className="desk-tools">
        <label>Location<select aria-label="Stock location" value={site} onChange={e=>switchSite(e.target.value)}>
          {data.sites.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select></label>
        {manager&&<button className="desk-secondary" disabled={busy} onClick={()=>{
          const note=prompt('New warehouse or boutique name')?.trim()
          if(note)void post('location',{note})
        }}>Add location</button>}
      </div>
      <div className="desk-metrics">
        <div><small>On hand</small><strong>{sum(here,b=>b.qty)}</strong>{sum(here,b=>b.reserved)} reserved</div>
        <div><small>Below reorder level</small><strong>{here.filter(b=>suggested(b)>0).length}</strong>Variants to replenish</div>
        {manager&&<div><small>Known stock cost</small><strong>{formatPrice(known)}</strong>{unknown} units missing cost</div>}
        <div><small>Pending counts</small><strong>{reviews.length}</strong>Across all locations</div>
      </div>
      <div className="desk-tabs">
        {['Stock','Reviews','Movements'].map(key=><button key={key} aria-pressed={view===key} onClick={()=>show(key)}>{key}</button>)}
      </div>
      {busy&&<p role="status">Updating…</p>}
      {error&&<p role="alert">{error}</p>}
      {message&&<p role="status">{message}</p>}
      {view==='Stock'&&<>
        <p>{site==='damage'?'Quarantine holds unsellable stock. A manager can release repaired units or approve a write-off.':'Only main boutique stock can sell. Select a variant to transfer, count or review batches.'}</p>
        <div className="desk-tools">
          <input type="search" aria-label="Search stock" placeholder="SKU, size, color, batch or PO" value={query} onChange={e=>search(e.target.value)}/>
          <select aria-label="Stock filter" value={filter} onChange={e=>setFilter(e.target.value)}>
            <option value="">All variants</option><option value="held">On hand</option><option value="low">Reorder</option><option value="old">Dead stock candidates</option>
          </select>
          {filter==='old'&&<select aria-label="Days without sales" value={days} onChange={e=>setDays(Number(e.target.value))}>{[30,60,90,180].map(d=><option key={d} value={d}>{d} days</option>)}</select>}
        </div>
        {filter==='old'&&<small>Old batches with no recent shipped or delivered sales for this variant. Opening dates are estimated from recorded movements.</small>}
        {!visible.length&&<p>No matching stock.</p>}
        {visible.map(({key,b,label,stale})=><button key={key} className="stock-choice" onClick={()=>pick(key)}>
          <span>{label}<small>{b.batches.length} batches · {b.reserved} reserved {stale>0?'· '+stale+' aging units':''}</small></span>
          <span>{b.qty} on hand {suggested(b)>0&&<small>Reorder {suggested(b)}</small>}</span>
        </button>)}
      </>}
      {view==='Details'&&current&&[current.b].map(b=><div key={selected+'-'+b.version}>
        <h2>{current.label}</h2>
        <p>{b.qty} on hand · {b.reserved} reserved · {b.qty-b.reserved} free</p>
        <fieldset disabled={busy}>
          {count&&b.variant&&b.qty>b.reserved&&(site!=='damage'||manager)&&<>
            <h2>Transfer stock</h2>
            <form className="buy-action" onSubmit={e=>submit(e,'transfer',b)}>
              <label>Destination<select name="dest" required defaultValue=""><option value="">Choose location</option>
                {data.sites.filter(s=>s.id!==site).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              <label>Batch<select name="batch"><option value="">Oldest first</option>
                {b.batches.map(t=><option key={t.id} value={t.id}>#{t.code} · {t.qty} units</option>)}</select></label>
              <label>Units<input type="number" name="qty" required min={1} max={b.qty-b.reserved}/></label>
              <label>Reason<input name="note" required maxLength={240}/></label>
              <button className="desk-primary">Transfer</button>
            </form>
          </>}
          {count&&<>
            <h2>Physical count</h2>
            <form className="buy-action" onSubmit={e=>submit(e,'count',b)}>
              <label>Actual units<input name="qty" required type="number" min={b.reserved}/></label>
              <label>Count reference or reason<input name="note" required maxLength={240}/></label>
              <button className="desk-secondary">Submit count</button>
            </form>
            <small>Differences need approval by another manager or owner. Matching counts are logged immediately.</small>
          </>}
          {site!=='damage'&&b.variant&&<>
            <h2>Reorder levels</h2>
            <p>When free units reach the minimum, replenish to the target. {suggested(b)>0?'Suggested order · '+suggested(b)+' units':''}</p>
            {manager&&count?<form className="buy-action" onSubmit={e=>submit(e,'policy',b)}>
              <label>Minimum<input type="number" name="minimum" min={0} required defaultValue={b.minimum??''}/></label>
              <label>Target<input type="number" name="target" min={1} required defaultValue={b.target??''}/></label>
              <button className="desk-secondary">Save levels</button>
              {b.minimum!==null&&<button type="button" onClick={()=>void post('policy',{site,product:b.product,variant:b.variant,minimum:null,target:null})}>Clear</button>}
            </form>:<p>{b.minimum===null?'No rule':b.minimum+' → '+b.target}</p>}
          </>}
          <h2>Batch balances</h2>
          <small>Oldest units leave first unless a transfer specifies a batch. Cost is per unit in PKR.</small>
          {b.batches.map(t=><div className="desk-item" key={t.id}>
            <b>#{t.code} · {t.source} · {t.qty} units</b>
            <small>{dateTime(t.date)} {manager&&(t.cost===null?'· Cost unknown':'· '+formatPrice(t.cost)+' each')}</small>
            {manager&&t.cost===null&&<form className="buy-action" onSubmit={e=>submit(e,'cost',b,t.id)}>
              <label>Unit cost<input name="qty" required type="number" min={1}/></label>
              <label>Source or reference<input name="note" required/></label>
              <button className="desk-secondary">Set cost</button>
            </form>}
          </div>)}
        </fieldset>
      </div>)}
      {view==='Reviews'&&<>
        <h2>Stock counts · all locations</h2>
        {!data.reviews.length&&<p>No counts submitted.</p>}
        {[...reviews,...data.reviews.filter(r=>r.state!=='Pending')].map(r=><div className="desk-item" key={r.id}>
          <b>{describe(r.bucket)}</b>
          <p>{r.before} → {r.after} units · {r.state} · {r.note}</p>
          <small>{dateTime(r.time)} · {r.by} {r.reviewer&&'· Reviewed by '+r.reviewer}</small>
          {manager&&count&&r.state==='Pending'&&<div className="desk-actions">
            {!r.mine&&<button className="desk-primary" disabled={busy} onClick={()=>{if(confirm('Adjust stock to '+r.after+' units?'))void post('approve',{id:r.id})}}>Approve</button>}
            <button disabled={busy} onClick={()=>{if(confirm('Reject this correction?'))void post('reject',{id:r.id})}}>Reject</button>
          </div>}
        </div>)}
      </>}
      {view==='Movements'&&<>
        <h2>Physical stock movements</h2>
        <small>Selected location · latest 300 entries across locations</small>
        {!activity.length&&<p>No recent movements.</p>}
        {activity.map((e,i)=><div className="desk-item" key={i}><b>{describe(e.bucket)} · {e.qty>0?'+':''}{e.qty}</b>
          <p>{e.reason} {e.batches}</p><small>{dateTime(e.time)} · {e.email||'System'}</small></div>)}
      </>}
    </section>
  </div>
}
