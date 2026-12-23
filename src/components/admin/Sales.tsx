import {refundDue} from '../../lib/shipping'
import {Delivery,ShippingRates} from './Delivery'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/account'
import { formatPrice } from '../../lib/storage'
import { dateTime, type StockRow } from './inventory'
import type { WebOrderCustomer } from '../../types'

type Client={id:string;name:string;email:string;phone:string;notes:string}
type Unit={price:number;damaged:boolean;id:string;variant_id:string;productId:string;name:string;sku:string;size:string;color:string;net:number;returned:boolean}
export type Order={
  expires_at?:string;expired?:boolean;courier?:string;waybill?:string;payment_ref?:string;paid_amount?:number;settled_refunds?:number;credit_at_payment?:number
  id:string;revision:number;reference:string;placed:string;channel:string;customer_id:string|null
  customer:WebOrderCustomer;state:string;paid:boolean;payment:string;total:number;shipping:number;refunded:number
  requests?:{id:string;unit_id:string;reason:string;state:string}[];units:Unit[];events:{time:string;actor:string;description:string}[];details:{cashPortion?:number;cardPortion?:number;shipping?:string;cashier?:string}
}
const next:Record<string,string>={Pending:'Confirmed',Confirmed:'Packed',Packed:'Shipped',Shipped:'Delivered'}
const money=(n:number)=>formatPrice(n)
const day=(o:Order)=>new Date(Date.parse(o.placed)+5*3600000).toISOString().slice(0,10)
const net=(o:Order)=>o.state==='Cancelled'?0:o.total-o.refunded
const statuses=['Pending','Confirmed','Packed','Shipped','Delivered','Cancelled','Returned']

interface Props {
  owner:boolean
  blocked:string[]
  page:string
  movements:import('./inventory').Movement[]
  rows:StockRow[]
  refresh:()=>Promise<void>
  exportCsv:(filename:string,lines:(string|number)[][])=>void
}
export function Sales({owner,blocked,movements,page,rows,refresh,exportCsv}:Props) {
  const [accounts,setAccounts]=useState<{id:string;email:string;profile:Record<string,string|string[]>;credit:number;points:number}[]>([])
  const [orders,setOrders]=useState<Order[]>([])
  const [clients,setClients]=useState<Client[]>([])
  const [search,setSearch]=useState('')
  const [task,setTask]=useState('')
  const [activity,setActivity]=useState('')
  const [channel,setChannel]=useState('')
  const [status,setStatus]=useState('')
  const [from,setFrom]=useState('')
  const [to,setTo]=useState('')
  const [selected,select]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(true)
  const [message,setMessage]=useState('')
  const reports=page==='Reports'
  const customers=page==='Customers'
  const returns=page==='Returns'
  async function load(){
    setBusy(true)
    setError('')
    const {data,error}=await supabase.rpc('dury_sales')
    if(error) setError('Could not load orders. Check access and retry.')
    setOrders(data?.orders ?? [])
    setAccounts(data?.accounts??[])
    setClients(data?.customers ?? [])
    setBusy(false)
  }
  useEffect(()=>{const t=setTimeout(load,0);return ()=>clearTimeout(t)},[])
  async function save(method:string,args:object){
    if(busy) return
    setBusy(true);setError('');setMessage('')
    const result=await supabase.rpc(method,args)
    if(result.error){
      setBusy(false)
      setError(result.error.code==='23505'?'This payment or tracking reference is already in use.':result.error.code==='P0001'?result.error.message:'Change failed. Refresh and review permissions.')
      return
    }
    setMessage('Changes saved')
    await Promise.all([load(),refresh()])
  }
  function process(o:Order,action:string,unit?:Unit,replacement?:string){
    let note=unit ? window.prompt('Reason for '+action.toLowerCase()+' of '+unit.name)?.trim() : ''
    if(unit && !note) return
    if(unit && action==='Partial'){
      const amount=Number(prompt('Partial refund in PKR, less than '+unit.net))
      if(!Number.isInteger(amount)||amount<=0||amount>=unit.net)return
      note=amount+'|'+note
      if(!confirm('Record '+money(amount)+' credit without restocking? No funds will move.'))return
    }else if(!window.confirm(action+' · '+o.reference+'? '+(unit && action!=='Exchange' ? 'Credit '+money(unit.net)+(action==='Damaged'?' without restocking.':' and restock one unit.')+' No funds will move.' : action==='Cancelled'?'Record only. No funds will move.':'')))return
    void save('dury_process',{ticket:o.id,expected_revision:o.revision,action,unit:unit?.id ?? null,replacement:replacement || null,note})
  }
  const matches=(...values:string[])=>values.join(' ').toLowerCase().includes(search.trim().toLowerCase())
  const eventCount=(o:Order,kind:string)=>o.events.filter(e=>e.description.startsWith(kind+' ·')).length
  const filtered=orders.filter(o=>(!channel || o.channel===channel) && (!status || status===o.state)
    && (!task || (o.channel==='web' && (task==='refund'?refundDue(o)>0:task==='expired'?o.expired:!o.paid&&o.payment===task&&!['Cancelled','Returned'].includes(o.state))))
    && (!from || day(o)>=from) && (!to || day(o)<=to)
    && (!returns || ['Delivered','Returned'].includes(o.state))
    && (!returns || !activity || (activity==='eligible' ? o.units.some(u=>!u.returned) : eventCount(o,activity)>0))
    && matches(o.reference,o.courier??'',o.waybill??'',o.payment_ref??'',o.customer.fullName,o.customer.phone,o.customer.email, ...o.events.map(e=>e.description),...o.units.map(u=>u.sku)))
  const active=filtered.filter(o=>o.state!=='Cancelled')
  const sum=(list:Order[],value:(o:Order)=>number)=>list.reduce((a,b)=>a+value(b),0)
  const delivered=active.filter(o=>['Delivered','Returned'].includes(o.state))
  const popular=new Map<string,number>()
  for(const o of delivered)for(const u of o.units)if(!u.returned)popular.set(u.name,(popular.get(u.name)??0)+1)
  const visible=clients.filter(c=>matches(c.name,c.email,c.phone))
  const daily=new Map<string,number>()
  const payments=new Map<string,number>()
  for(const o of delivered) {
    daily.set(day(o),(daily.get(day(o))??0)+net(o))
    payments.set(o.payment,(payments.get(o.payment)??0)+net(o))
  }
  const peak=Math.max(1,...daily.values())
  const retained=(list:Order[])=>sum(list.filter(o=>['Delivered','Returned'].includes(o.state)),net)
  const [today]=useState(()=>Date.now())
  const first=new Map<string,number>()
  for(const m of movements)if(m.delta>0)first.set(m.productId,Math.min(first.get(m.productId)??Infinity,Date.parse(m.time)))
  const categories=new Map<string,number>()
  const cashiers=new Map<string,number>()
  const visits=new Map<string,number>()
  for(const o of delivered){
    if(o.customer_id && net(o)>0)visits.set(o.customer_id,(visits.get(o.customer_id)??0)+1)
    const staff=o.details.cashier||'Unassigned'
    if(o.channel==='pos')cashiers.set(staff,(cashiers.get(staff)??0)+net(o))
    for(const u of o.units)if(!u.returned){
      const category=rows.find(p=>p.id===u.productId)?.category??'Unknown'
      categories.set(category,(categories.get(category)??0)+u.net)
    }
  }
  const repeats=[...visits.values()].filter(n=>n>1).length
  function print(e:React.MouseEvent<HTMLButtonElement>){
    const area=e.currentTarget.closest('article, .sales')!
    area.classList.add('print-selection')
    try{window.print()}finally{area.classList.remove('print-selection')}
  }
  function download(){
    if(customers)exportCsv('customers',[['Name','Phone','Email','Order count','Delivered net PKR'],...visible.map(c=>[c.name,c.phone,c.email,orders.filter(o=>o.customer_id===c.id).length,retained(orders.filter(o=>o.customer_id===c.id))])])
    else exportCsv(page.toLowerCase(),[['Reference','Date PKT','Channel','Status','Payment','Paid','Total PKR','Credits PKR','Net PKR'],
      ...filtered.map(o=>[o.reference,day(o),o.channel,o.state,o.payment,o.paid?'Yes':'No',o.total,o.refunded,net(o)])])
  }
  return <section className="desk-panel sales">
    {page==='Orders'&&owner&&<ShippingRates/>}
    <div className="desk-tools">{reports && <button onClick={print}>Print / Save PDF</button>}
      <label><input type="search" aria-label="Search sales" placeholder={customers?'Name, phone or email':'Order, SKU, customer or phone'} value={search} onChange={e=>setSearch(e.target.value)}/></label>
      {!customers && <>
        <select aria-label="Sales channel" value={channel} onChange={e=>setChannel(e.target.value)}>
          <option value="">Both channels</option><option value="web">Online</option><option value="pos">POS</option>
        </select>
        {returns && <select value={activity} aria-label="Return activity" onChange={e=>setActivity(e.target.value)}>
          <option value="">All delivered orders</option><option value="eligible">Units remaining</option>
          <option value="Return">Restocked</option><option value="Damaged">Damaged</option><option value="Exchange">Exchanged</option>
        </select>}
        {page==='Orders'&&<select aria-label="Settlement filter" value={task} onChange={e=>setTask(e.target.value)}>
          <option value="">All payments</option><option value="cod">Unpaid COD</option><option value="bank_transfer">Unverified transfers</option>
          <option value="refund">Refunds due</option><option value="expired">Expired reservations</option></select>}
        {!returns && !reports && <select aria-label="Status" value={status} onChange={e=>setStatus(e.target.value)}>
          <option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>}
        <label>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
        <label>To<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
      </>}
      <button disabled={busy} className="desk-secondary" onClick={download}>Export CSV</button>
    </div>
    {busy && <p>Loading orders…</p>}
    {error && <p role="alert">{error} <button onClick={load}>Retry</button></p>}
    {message && <p role="status">{message}</p>}
    {reports && <>
      <div className="desk-options">
        <div><small>Orders placed</small><h2>{filtered.length}</h2></div>
        <div><small>Delivered net incl. shipping</small><h2>{money(sum(delivered,net))}</h2></div>
        <div><small>Recorded paid net</small><h2>{money(sum(active.filter(o=>o.paid),net))}</h2></div>
        <div><small>Returns excl. cancellations</small><h2>{money(sum(delivered,o=>o.refunded))}</h2></div>
      </div>
      <div className="desk-options">
        <div><small>Returned units</small><h2>{sum(delivered,o=>o.units.filter(u=>u.returned).length)}</h2></div>
        <div><small>Damaged units</small><h2>{sum(delivered,o=>eventCount(o,'Damaged'))}</h2></div>
        <div><small>Exchanges</small><h2>{sum(delivered,o=>eventCount(o,'Exchange'))}</h2></div>
        <div><small>Average delivered order</small><h2>{money(Math.round(sum(delivered,net)/(delivered.length||1)))}</h2></div>
      </div>
      {daily.size>0 && <div className="sales-charts">
        <section><h2>Daily delivered net</h2>
          {Array.from(daily).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>
            <div key={key}><p>{key} · {money(value)}</p><meter min={0} max={peak} value={value} aria-label={key}/></div>)}</section>
        <section><h2>Delivered net by method</h2>
          {Array.from(payments).map(([key,value])=><p key={key}>{key} · {money(value)}</p>)}</section>
      </div>}
      <h2>Delivered orders</h2>
      {['web','pos'].map(k=>{
        const list=delivered.filter(o=>o.channel===k)
        return <div className="desk-line desk-item" key={k}><b>{k==='web'?'Online':'POS'} · {list.length} orders</b><span>{money(sum(list,net))}</span></div>
      })}
            <div className="sales-charts">
        <section><h2>Repeat customers</h2>
          <p>{repeats} of {visits.size} identified customers placed multiple net-positive delivered orders in this period.</p>
          <meter max={visits.size||1} value={repeats}/>
        </section>
        {([['Category sales excluding shipping',categories],['Cashier net sales',cashiers]] as const).map(([title,values])=>
          <section key={title}><h2>{title}</h2>{!values.size && <p>No qualifying sales</p>}
          {[...values].sort((a,b)=>b[1]-a[1]).map(([label,n])=><div key={label}><p>{label} · {money(n)}</p><meter max={Math.max(1,...values.values())} value={n}/></div>)}</section>)}
        <section><h2>Stock age today</h2><small>Days since first recorded stock increase, across all channels and dates</small>
          {rows.filter(p=>p.total>0).sort((a,b)=>(first.get(a.id)??Infinity)-(first.get(b.id)??Infinity)).map(p=>
            <p key={p.id}>{p.name} · {p.total} units · {first.has(p.id)?Math.floor((today-first.get(p.id)!)/86400000)+' days':'Unknown'}</p>)}
        </section>
      </div>
<h2>Garments retained</h2>
      {Array.from(popular).sort((a,b)=>b[1]-a[1]).map(([name,n])=><p key={name}>{name} · {n} units</p>)}
    </>}
    {customers && accounts.filter(a=>matches(a.email??'')).map(a=><details key={a.id}>
      <summary>{a.email} · {a.points} points · {money(a.credit)} credit</summary>
      {Object.entries(a.profile).map(([k,v])=><p key={k}>{k} · {Array.isArray(v)?v.join(' / '):String(v)}</p>)}
      {!blocked.includes("wallet")&&<form className="desk-tools" onSubmit={e=>{
        e.preventDefault()
        const form=e.currentTarget
        const args={id:a.id,...Object.fromEntries(new FormData(form))}
        if(confirm('Record these balance changes for '+a.email+'?')){void save('dury_tools',{op:'wallet',args});form.reset()}
      }}>
        <label>Points change<input required type="number" name="points" defaultValue="0"/></label>
        <label>Credit change (PKR)<input required type="number" name="credit" defaultValue="0"/></label>
        <label>Reason<input required name="reason"/></label>
        <button className="desk-primary" disabled={busy}>Adjust balances</button>
      </form>}
    </details>)}
    {returns && <details><summary>Damaged items excluded from stock</summary>
      {filtered.flatMap(o=>o.units.filter(u=>u.damaged).map(u=><p key={u.id}>{o.reference} · {u.name} · {u.color} / {u.size} · {money(u.net)}</p>))}
    </details>}
    {customers && visible.map(c=>{
      const history=orders.filter(o=>o.customer_id===c.id)
      return <details key={c.id}>
        <summary>{c.name} · {c.phone} · {history.length} orders · {money(retained(history))} delivered net</summary>
        {!!history.length && <p>Last order {dateTime(history[0].placed)} · {history.filter(o=>o.state==='Cancelled').length} cancelled · {sum(history,o=>o.units.filter(u=>u.returned).length)} units returned</p>}
        <form className="desk-tools" onSubmit={e=>{
          e.preventDefault()
          const fields=Object.fromEntries(new FormData(e.currentTarget))
          void save('dury_customer',{client:c.id,...fields})
        }}>
          <label>Name<input required name="name" defaultValue={c.name}/></label>
          <label>Email<input type="email" name="email" defaultValue={c.email}/></label>
          <label>Notes<input name="notes" defaultValue={c.notes}/></label>
          <button className="desk-primary" disabled={busy}>Save customer</button>
        </form>
        {history.map(o=><p key={o.id}>{o.reference} · {dateTime(o.placed)} · {o.state} · {money(net(o))}</p>)}
      </details>
    })}
    {!busy && !(customers?[...visible,...accounts.filter(a=>matches(a.email??""))]:filtered).length && <p>No matching records.</p>}
    {!customers && !reports && filtered.map(o=><article key={o.id}>
      <button className="desk-line" aria-expanded={selected===o.id} onClick={()=>select(selected===o.id?'':o.id)}>
        <span>{o.reference} · {o.customer.fullName} {o.requests?.some(r=>r.state==='Pending')?'· Return requested':''}</span><span>{dateTime(o.placed)} · {o.state} · {money(net(o))} {selected===o.id?'−':'+'}</span>
      </button>
      {selected===o.id && <div>
        <button onClick={print}>Print receipt</button>
        {o.requests?.map(r=><p key={r.id}>Return request · {o.units.find(u=>u.id===r.unit_id)?.sku} · {r.reason} · {r.state}
          {r.state==='Pending' && !blocked.includes('returns') && <button disabled={busy} onClick={()=>void save('dury_tools',{op:'decline',args:{id:r.id}})}>Decline</button>}</p>)}
        <p>{o.channel.toUpperCase()} · {o.payment} · {o.paid?'Payment recorded':'Unpaid'} · Original {money(o.total)} · Credits {money(o.refunded)} · Shipping {money(o.shipping)}</p>
        {!!o.details.cashPortion && <p>Cash {money(o.details.cashPortion)} · Card {money(o.details.cardPortion ?? 0)}</p>}
        <p>{[o.customer.phone,o.customer.email,o.customer.address,o.customer.city,o.customer.postalCode,o.customer.country,o.details.shipping,o.details.cashier].filter(Boolean).join(' · ')}</p>
        <p>{o.customer.orderNotes}</p>
        {o.channel==='web'&&<Delivery key={o.revision} o={o} busy={busy} save={save} canRefund={!blocked.includes('returns')}/>}
        <div className="desk-actions">
          {next[o.state] && o.state!=='Packed' && <button className="desk-primary" disabled={busy} onClick={()=>process(o,next[o.state])}>Mark {next[o.state]}</button>}
          {['Pending','Confirmed','Packed'].includes(o.state) && <button disabled={busy} onClick={()=>process(o,'Cancelled')}>Cancel order</button>}
        </div>
        {returns && <p>{o.units.filter(u=>!u.returned).length} eligible units · Each unit shows its credit after discount and tax. Shipping is excluded.</p>}
        {o.units.map(u=>{
          const choices=rows.filter(p=>p.status==='active').flatMap(p=>p.variants.filter(v=>v.id!==u.variant_id && v.onHand>v.reserved).map(v=>({
            ...v,name:p.name,diff:p.id===u.productId&&(v.price??p.price)===u.price?0:(v.price??p.price)-u.net
          })))
          return <div key={u.id} className="desk-line desk-item">
            <div>{u.name}<small>{u.sku} · {u.color} / {u.size} · {money(u.net)} {u.returned?'· Returned':''}</small></div>
            {o.state==='Delivered' && !blocked.includes('returns') && !u.returned && <div className="desk-actions">
              <button disabled={busy} className="desk-secondary" onClick={()=>process(o,'Return',u)}>Return &amp; restock</button>
              <button disabled={busy} onClick={()=>process(o,'Damaged',u)}>Damaged return</button>
              {u.net>1 && <button disabled={busy} onClick={()=>process(o,'Partial',u)}>Partial refund</button>}
              {!!choices.length && <select aria-label="Exchange variant" disabled={busy} value="" onChange={e=>process(o,'Exchange',u,e.target.value)}>
                <option value="" disabled>Exchange for…</option>{choices.map(v=><option key={v.id} value={v.id}>{v.name} · {v.color} / {v.size} · {v.diff<0?'Credit':v.diff>0?'Collect':'Even'} {money(Math.abs(v.diff))}</option>)}
              </select>}
            </div>}
          </div>
        })}
        {o.events.map((e,i)=><p key={i}>{dateTime(e.time)} · {e.actor} · {e.description}</p>)}
      </div>}
    </article>)}
  </section>
}
