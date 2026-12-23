import {useEffect,useState,type FormEvent} from 'react'
import {marketing,type Member,type Review} from '../../lib/marketing'

type Dashboard={
  members:Member[]
  coupons:{code:string;minimum:number;pct:number;expires:string;enabled:boolean;cap:number;used:number}[]
  campaigns:{id:string;segment:string;body:string}[]
  reviews:(Review & {id:string;name:string;approved:boolean|null})[]
}

const segments=['All','New','Repeat','Gold','Abandoned']
function matches(m:Member,segment:string){
  switch(segment){
    case 'New':return !m.purchases
    case 'Repeat':return m.purchases>=2
    case 'Gold':return m.tier==='Gold'
    case 'Abandoned':return m.abandoned
    default:return true
  }
}

export function Marketing({owner,publish}:{owner:boolean;publish:boolean}){
  const [data,setData]=useState<Dashboard>()
  const [segment,setSegment]=useState('All')
  const [query,setQuery]=useState('')
  const [message,setMessage]=useState('')
  const [gift,setGift]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    let active=true
    marketing<Dashboard>('dashboard').then(d=>{if(active)setData(d)}).catch(e=>setMessage(e.message))
    return ()=>{active=false}
  },[])
  async function run(op:string,args:object,form?:HTMLFormElement){
    setBusy(true);setMessage('')
    try{
      const result=await marketing<{code?:string}>(op,args)
      if(result.code)setGift(result.code)
      form?.reset()
      setMessage('Saved')
      setData(await marketing<Dashboard>('dashboard'))
    }catch(e){setMessage((e as Error).message)}
    finally{setBusy(false)}
  }
  function submit(e:FormEvent<HTMLFormElement>,op:string){
    e.preventDefault()
    const args=Object.fromEntries(new FormData(e.currentTarget))
    void run(op,op==='draft'?{...args,segment}:args,e.currentTarget)
  }
  if(!data)return <p role="status">{message||'Loading marketing…'}</p>
  const audience=(s:string)=>data.members.filter(m=>m.opted&&matches(m,s))
  return <div className="buy marketing">
    <div className="desk-metrics">
      <div>Members<strong>{data.members.length}</strong></div>
      <div>Newsletter opt-ins<strong>{audience('All').length}</strong></div>
      <div>Eligible cart reminders<strong>{audience('Abandoned').length}</strong></div>
      <div>Reviews awaiting approval<strong>{data.reviews.filter(r=>r.approved===null).length}</strong></div>
    </div>
    <p role="status">{message}</p>
    <section className="desk-panel">
      <h3>Campaign drafts</h3>
      <p>Only verified subscribers count toward each audience. Abandoned carts have been idle for 24 hours without checkout. No messages are sent.</p>
      <div className="desk-tools">
        <select aria-label="Audience" value={segment} onChange={e=>setSegment(e.target.value)}>
          {segments.map(s=><option key={s} value={s}>{s} · {audience(s).length} subscribers</option>)}
        </select>
      </div>
      <form onSubmit={e=>submit(e,'draft')} key={segment}>
        <textarea required aria-label="Draft message" rows={3} maxLength={1200} name="body" placeholder="Write a message…" defaultValue={segment==='Abandoned'?'Still deciding? Revisit your bag at DURY to see what’s available.':''}/>
        <button disabled={busy} className="desk-primary">Save draft</button>
      </form>
      {data.campaigns.map(c=><details key={c.id}><summary>{c.segment} · {audience(c.segment).length} opted in · {c.body.slice(0,50)}</summary>
        <p style={{whiteSpace:'pre-wrap'}}>{c.body}</p>
        <button className="desk-secondary" disabled={busy} onClick={()=>void run('remove',{id:c.id})}>Delete draft</button>
      </details>)}
      <details><summary>Member directory · {segment}</summary>
        <input placeholder="Search by email" aria-label="Search members" value={query} onChange={e=>setQuery(e.target.value)}/>
        {data.members.filter(m=>matches(m,segment)&&m.email?.includes(query.toLowerCase())).map(m=><article key={m.email}>
          <b>{m.email}</b> · {m.tier} · {m.opted?'Subscribed':'No consent'}<br/>
          {m.purchases} purchases · Rs. {m.spend} net spend · {m.points} points · Rs. {m.credit} credit
        </article>)}
      </details>
    </section>
    <section className="desk-panel">
      <h3>Online coupons</h3>
      {owner&&<form className="buy-action" onSubmit={e=>submit(e,'coupon')}>
        <label>Code<input name="code" required pattern="[a-zA-Z0-9\-]{4,24}" placeholder="SPRING"/></label>
        {([['pct','Discount %',10,75],['minimum','Minimum PKR',0,10000000],['cap','Uses',100,100000],['days','Valid days',30,365]] as const).map(([key,label,value,max])=>
          <label key={key}>{label}<input type="number" required name={key} min={key==='minimum'?0:1} max={max} defaultValue={value}/></label>)}
        <button disabled={busy} className="desk-primary">Create coupon</button>
      </form>}
      {data.coupons.map(c=><article key={c.code} className="desk-line">
        <b>{c.code} · {c.pct}% off</b> Minimum Rs. {c.minimum} · {c.used}/{c.cap} used · Ends {new Date(c.expires).toLocaleString()}
        {!c.enabled?'Disabled':owner&&<button disabled={busy} className="desk-secondary" onClick={()=>void run('disable',{code:c.code})}>Disable</button>}
      </article>)}
    </section>
    {owner&&<section className="desk-panel">
      <h3>Gift cards</h3><p>Issue a single-use code for in-store credit. Copy it now. Only the holder can claim it and the code cannot be retrieved later.</p>
      {gift?<article><strong>{gift}</strong> <button className="desk-secondary" onClick={()=>setGift('')}>Hide code</button></article>:
      <form className="buy-action" onSubmit={e=>submit(e,'issue')}>
        <label>Value in PKR<input required type="number" min={1} max={100000} name="amount"/></label>
        <button disabled={busy} className="desk-primary">Issue gift card</button>
      </form>}
    </section>}
    <section className="desk-panel"><h3>Product reviews</h3>
      {!data.reviews.length&&<p>No reviews yet.</p>}
      {data.reviews.map(r=><article key={r.id}>
        <b>{r.name} · {r.stars}/5</b> · {r.approved===null?'Pending':r.approved?'Published':'Hidden'}
        <p>{r.body}</p>
        {publish&&<div className="desk-actions">{[true,false].map(approve=><button key={String(approve)} className="desk-secondary" disabled={busy||r.approved===approve} onClick={()=>void run('moderate',{id:r.id,approve})}>{approve?'Publish':'Hide'}</button>)}</div>}
      </article>)}
    </section>
  </div>
}
