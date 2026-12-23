import {appPath} from '../../lib/paths'
import {useState,type FormEvent} from 'react'
import {supabase} from '../../lib/account'
import {useRates,refundDue} from '../../lib/shipping'
import {formatPrice} from '../../lib/storage'
import {dateTime} from './inventory'
import type {Order} from './Sales'

export function ShippingRates(){
  const {rates,refresh}=useRates(true)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  async function save(op:string,args:object){
    if(busy||!confirm('Apply this shipping rate change to future orders?'))return
    setBusy(true)
    const {error}=await supabase.rpc('dury_delivery',{op,args})
    setMessage(error?.message??'Shipping rates updated.')
    if(!error)refresh()
    setBusy(false)
  }
  return <details className="buy"><summary>Shipping rates · PKR</summary>
    <p>City rates override country defaults. Standard shipping in Pakistan is free from Rs. 20,000.</p>
    {rates?.map(r=><div className="desk-line desk-item" key={r.country+'-'+r.city}>
      <b>{r.country} · {r.city||'All cities'}</b> Standard {r.standard} · Express {r.express}
      {(r.country!=='pakistan'||r.city)&&<button disabled={busy} onClick={()=>void save('remove_rate',r)}>Remove</button>}
    </div>)}
    <form className="buy-action" onSubmit={e=>{
      e.preventDefault()
      void save('rate',Object.fromEntries(new FormData(e.currentTarget)))
    }}>
      <label>Country<input name="country" required defaultValue="Pakistan"/></label>
      <label>City (optional)<input name="city" placeholder="All cities"/></label>
      <label>Standard<input name="standard" type="number" min={0} max={1000000} required/></label>
      <label>Express<input name="express" type="number" min={0} max={1000000} required/></label>
      <button className="desk-secondary" disabled={busy}>Set rates</button>
    </form>
    <small role="status">{message}</small>
  </details>
}

export function Delivery({o,busy,save,canRefund}:{o:Order;busy:boolean;save:(method:string,args:object)=>Promise<void>;canRefund:boolean}){
  const [copied,setCopied]=useState('')
  const cod=o.payment==='cod'
  const bank=o.payment==='bank_transfer'
  const outstanding=o.total-o.refunded
  const refund=refundDue(o)
  const closed=['Cancelled','Returned'].includes(o.state)
  const draft=['Hello '+o.customer.fullName+',','Your DURY order '+o.reference+' is '+(o.expired?'cancelled because the reservation expired':o.state.toLowerCase())+'.',
    o.waybill?'Courier: '+o.courier+' · Tracking number: '+o.waybill:'',
    cod&&!closed&&!o.paid&&o.state!=='Delivered'?'Amount due on delivery: '+formatPrice(outstanding):'',
    o.paid?'Payment recorded.':'',o.settled_refunds?'Refund recorded: '+formatPrice(o.settled_refunds):'',
    'Track your order with the code on your confirmation at '+location.origin+appPath('/track')].filter(Boolean).join('\n')
  function post(e:FormEvent<HTMLFormElement>,op:string){
    e.preventDefault()
    const args=Object.fromEntries(new FormData(e.currentTarget))
    if(confirm(op==='ship'?'Dispatch '+o.reference+' and deduct reserved stock?':'Record '+op+' of PKR '+args.amount+'? No money will be moved.'))
      void save('dury_delivery',{op,args:{id:o.id,revision:o.revision,...args}})
  }
  function label(){
    const copy=document.createElement('div')
    copy.className='parcel-label'
    copy.textContent=['DURY · '+o.reference,o.details.shipping?.toUpperCase(),o.customer.fullName,o.customer.phone,
      o.customer.address,[o.customer.city,o.customer.postalCode,o.customer.country].filter(Boolean).join(' · '),
      [o.courier,o.waybill].filter(Boolean).join(' · '),cod&&!o.paid?'COD · '+formatPrice(outstanding):o.paid?'PAID':'Demo · No collection'].filter(Boolean).join('\n')
    document.body.append(copy)
    document.body.classList.add('printing-receipt')
    try{window.print()}finally{copy.remove();document.body.classList.remove('printing-receipt')}
  }
  return <section className="buy delivery">
    {o.state==='Pending'&&!o.paid&&o.expires_at&&<p>Reserved until {dateTime(o.expires_at)} PKT unless confirmed or paid</p>}
    {o.expired&&<p>Reservation expired. Units released.</p>}
    {o.waybill&&<p>Shipped with {o.courier} · {o.waybill}</p>}
    {o.payment_ref&&<p>Payment reference · {o.payment_ref} · {formatPrice(o.paid_amount??0)}</p>}
    {!closed&&<button className="desk-secondary" onClick={label}>Print shipping label</button>}
    {!o.paid&&!closed&&(!cod||o.state==='Delivered')&&outstanding>0&&<form className="buy-action" onSubmit={e=>post(e,'payment')}>
      <label>{cod?'COD settlement':bank?'Bank transfer':'Demo payment'} reference<input name="reference" required maxLength={100}/></label>
      <label>Received PKR<input name="amount" type="number" min={1} required placeholder={String(outstanding)}/></label>
      <button className="desk-secondary" disabled={busy}>{cod?'Reconcile COD':bank?'Verify transfer':'Record demo payment'}</button>
    </form>}
    {o.state==='Packed'&&(!bank||o.paid)&&<form className="buy-action" onSubmit={e=>post(e,'ship')}>
      <label>Courier<input name="courier" required maxLength={80}/></label>
      <label>Tracking number<input name="reference" required maxLength={100}/></label>
      <button className="desk-primary" disabled={busy}>Mark shipped</button>
    </form>}
    {!!o.settled_refunds&&<p>Refunds recorded · {formatPrice(o.settled_refunds)}</p>}
    {refund>0&&canRefund&&<form className="buy-action" onSubmit={e=>post(e,'refund')}>
      <label>Refund reference<input name="reference" maxLength={100} required/></label>
      <label>Refund PKR · {refund} due<input name="amount" required type="number" min={1} max={refund}/></label>
      <button disabled={busy} className="desk-secondary">Record refund</button>
    </form>}
    <details><summary>Email and WhatsApp drafts</summary>
      <p style={{whiteSpace:'pre-line'}}>{draft}</p>
      {['Email','WhatsApp'].map(name=><button key={name} className="desk-secondary" onClick={async()=>{
        const msg=name==='Email'?'Subject: DURY order '+o.reference+' · '+o.state+'\n\n'+draft:draft
        try{await navigator.clipboard.writeText(msg);setCopied(name+' draft copied')}catch{prompt('Copy draft',msg)}
      }}>Copy {name} draft</button>)} <small>{copied} Review the link before sharing. Localhost links work on this device only. No message has been sent.</small>
    </details>
  </section>
}
