import {useState} from 'react'
import {supabase} from '../../lib/account'
import {formatPrice} from '../../lib/storage'

type TrackingInfo={reference:string;state:string;expired:boolean;paid:boolean;courier:string;waybill:string;method:string;placed:string;expires:string;credit:number;settled:number;timeline:{time:string;state:string}[]}
const date=(text:string)=>new Date(text).toLocaleString('en-GB',{timeZone:'Asia/Karachi',dateStyle:'medium',timeStyle:'short'})
export function Tracking({reference}:{reference?:string}){
  const [order,setOrder]=useState<TrackingInfo>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function lookup(ref:string,pass=''){
    setBusy(true);setError('');setOrder(undefined)
    const response=await supabase.rpc('dury_track',{ref,pass})
    setBusy(false)
    if(response.error)setError(response.error.code==='P0001'?response.error.message:'Could not load your order. Check your connection and try again.')
    else setOrder(response.data)
  }
  return <section className={reference?'order-status':'order-status tracking-page'}>
    {reference?<button className="btn-secondary" disabled={busy} onClick={()=>void lookup(reference)}>Track delivery</button>:<>
      <h1>Track your order</h1>
      <p>Enter the reference and private code from your confirmation. If you ordered while signed in, you can also track it from Account.</p>
      <form onSubmit={e=>{
        e.preventDefault()
        const fields=new FormData(e.currentTarget)
        void lookup(String(fields.get('ref')),String(fields.get('pass')))
      }}>
        <label>Order reference<input name="ref" required placeholder="DRY-ORD-…" autoComplete="off"/></label>
        <label>Private tracking code<input name="pass" required autoComplete="off"/></label>
        <button className="btn-primary" disabled={busy}>Track order</button>
      </form>
    </>}
    {busy&&<p>Checking order…</p>}
    {error&&<p role="alert">{error}</p>}
    {order&&<article aria-live="polite">
      <h2>{order.expired?'Reservation expired':order.state}</h2>
      <p>{order.reference} · {order.method} · {order.paid?'Payment recorded':'Payment not recorded'}</p>
      {order.expires&&<p>Reserved until {date(order.expires)} PKT unless confirmed or paid.</p>}
      {order.waybill&&<p>Courier · {order.courier}<br/>Tracking number · <b>{order.waybill}</b></p>}
      {!!order.credit&&<p>Credits {formatPrice(order.credit)} · Refunds recorded {formatPrice(order.settled)}</p>}
      <p>Ordered · {date(order.placed)} PKT</p>
      {order.timeline.map((step,i)=><p key={i}>{step.state} · {date(step.time)} PKT</p>)}
    </article>}
  </section>
}
