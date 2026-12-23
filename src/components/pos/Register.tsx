import {appPath} from '../../lib/paths'
import {finance} from '../../lib/finance'
import {newTicket} from '../../lib/commerce'
import { useEffect, useState, useEffectEvent, useRef } from 'react'
import type { Product } from '../../types'
import { supabase } from '../../lib/account'
import { tools } from '../../lib/tools'

interface Shift {opening:number;expected:number;counted:number}
interface Ticket {
  reference:string;id:string;revision:number;state:string;events:string[]|null
  units:{id:string;variant_id:string;name:string;color:string;size:string;net:number;returned:boolean;productId:string;price:number}[]
}

export function Register({allowReturns,products,queue,synced}:{allowReturns:boolean;products:Product[];queue:string;synced:()=>void}){
  const [shift,setShift]=useState<{current?:Shift;last?:Shift}>({})
  const [orders,setOrders]=useState<Ticket[]>([])
  const [search,setSearch]=useState('')
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const [online,setOnline]=useState(navigator.onLine)
  const [ready,setReady]=useState(false)
  const running=useRef(false)
  const [entry,setEntry]=useState(newTicket)
  useEffect(()=>{
    if(!import.meta.env.PROD||!('serviceWorker' in navigator))return
    function receive(event:MessageEvent){if(event.data?.action==='register-ready')setReady(true)}
    navigator.serviceWorker.addEventListener('message',receive)
    async function prepare(){
      await navigator.serviceWorker.register(appPath('/register-sw.js'))
      const registration=await navigator.serviceWorker.ready
      const paths=Array.from(document.querySelectorAll<HTMLScriptElement|HTMLLinkElement>('script[src],link[rel=stylesheet],link[rel=modulepreload]'),el=>new URL('src' in el?el.src:el.href).pathname)
      registration.active?.postMessage({action:'prepare-register',paths})
    }
    if(navigator.onLine)void prepare().catch(()=>setReady(false))
    return ()=>navigator.serviceWorker.removeEventListener('message',receive)
  },[])
  const pending=()=>Object.keys(localStorage).filter(k=>k.startsWith(queue))
  async function load(){
    if(!navigator.onLine)return
    const state=await tools('shift')
    if(state)setShift(state)
    const response=await supabase.rpc('dury_register_orders')
    if(!response.error)setOrders(response.data||[])
  }
  useEffect(()=>{
    const timer=setTimeout(()=>load().catch(()=>setMessage('Register unavailable. Retry online.')),0)
    return ()=>clearTimeout(timer)
  },[products])

  async function perform(action:()=>Promise<string>){
    if(running.current)return
    running.current=true
    setBusy(true)
    try{setMessage(await action());await load();synced()}
    catch(e){setMessage((e as Error).message)}
    finally{running.current=false;setBusy(false)}
  }
  function reconcile(){
    if(rejected.length)return setMessage('Review rejected bills before changing shifts.')
    if(pending().length)return setMessage('Sync pending sales before changing shifts.')
    const text=prompt(shift.current?'Counted closing cash (PKR)':'Opening drawer cash (PKR)')
    if(text===null)return
    if(!/^\d+$/.test(text))return setMessage('Enter a whole, nonnegative amount.')
    void perform(async()=>{
      await tools(shift.current?'close':'open',{cash:Number(text)})
      return shift.current?'Shift closed':'Shift opened'
    })
  }
  const rejectedPrefix='rejected_'+queue
  const rejected=Object.keys(localStorage).filter(k=>k.startsWith(rejectedPrefix))
  async function sync(){
    let failed=0
    for(const key of pending()){
      const raw=localStorage.getItem(key)
      if(!raw)continue
      const {data}=await supabase.auth.getSession()
      if(!data.session||queue!=='dury_pending_'+data.session.user.id+'_')throw Error('Sign in with the original cashier account to sync.')
      const args=JSON.parse(raw)
      const {error}=await supabase.rpc('dury_checkout',args)
      if(error?.code==='P0001'){
        localStorage.setItem(rejectedPrefix+args.ticket,JSON.stringify({...args,reason:error.message}))
        localStorage.removeItem(key)
        failed++
        continue
      }
      if(error)throw Error('Pending '+args.ticket.slice(0,8)+': '+error.message)
      localStorage.removeItem(key)
    }
    return failed?failed+' bills rejected. Review before closing the shift.':'All queued sales synced'
  }
  const retry=useEffectEvent(()=>{
    setOnline(navigator.onLine)
    if(navigator.onLine&&pending().length)void perform(sync)
  })
  useEffect(()=>{
    const check=()=>retry()
    window.addEventListener('online',check)
    window.addEventListener('offline',check)
    const timer=setInterval(check,30000)
    const initial=setTimeout(check,0)
    return ()=>{
      window.removeEventListener('online',check)
      window.removeEventListener('offline',check)
      clearInterval(timer);clearTimeout(initial)
    }
  },[])
  function process(o:Ticket,unit:string,action:string,replacement?:string){
    const note=prompt('Reason for '+action.toLowerCase()+' on '+o.reference)
    if(!note?.trim())return
    void perform(async()=>{
      const {error}=await supabase.rpc('dury_process',{ticket:o.id,expected_revision:o.revision,unit,action,note,replacement:replacement||null})
      if(error)throw Error(error.message)
      return 'Recorded. Settle any difference separately.'
    })
  }
  return <div className="register-panel">
    <div className="register-tools">
      <span>{online?(ready?'Online · Offline reload ready':'Online'):'Offline · Provisional bills only'}</span>
      <button disabled={busy||!online} onClick={reconcile}>{shift.current?'Close shift':'Open shift'}</button>
      {shift.current && <span>Opening Rs. {shift.current.opening} · Expected cash Rs. {shift.current.expected}</span>}
      {shift.last && <span>Last shift variance Rs. {shift.last.counted-shift.last.expected}</span>}
      <button disabled={busy} onClick={()=>perform(sync)}>Sync pending ({pending().length})</button>
      <span role="status">{message}</span>
    </div>
    {shift.current&&online&&<details><summary>Cash drawer entry</summary>
      <form className="register-tools" onSubmit={e=>{
        e.preventDefault()
        const form=e.currentTarget
        const fields=Object.fromEntries(new FormData(form))
        if(!confirm('Record '+fields.kind+' of PKR '+fields.amount+'?'))return
        void perform(async()=>{
          await finance('entry',{...fields,id:entry})
          form.reset();setEntry(newTicket())
          return 'Drawer entry recorded'
        })
      }}>
        <select name="kind"><option>Cash in</option><option>Cash out</option><option>Drawer expense</option></select>
        <input type="number" name="amount" required min={1} placeholder="Amount in PKR"/>
        <input name="category" placeholder="Category"/>
        <input name="note" maxLength={250} required placeholder="Reason or reference"/>
        <button disabled={busy}>Record entry</button>
      </form>
    </details>}
    {!!rejected.length && <details open><summary>Rejected bills ({rejected.length})</summary>
      <p>These bills were refused by the server. Check the receipt history and reconcile payment before re-entering a corrected bill.</p>
      {rejected.map(key=>{
        const {ticket,payload,reason}=JSON.parse(localStorage.getItem(key)!)
        return <div className="register-tools" key={key}>
          <span>PENDING-{ticket.slice(0,8)} · {payload.method} · Rs. {payload.total} · {reason}</span>
          <button onClick={()=>{
            if(!confirm('Mark this rejected bill as reviewed? This does not submit a sale.'))return
            localStorage.setItem('reviewed_'+key,localStorage.getItem(key)!)
            localStorage.removeItem(key)
            setMessage('Reviewed '+ticket.slice(0,8))
          }}>Mark reviewed</button>
        </div>
      })}
    </details>}
    <details><summary>My returns &amp; exchanges</summary>
      <p>Only receipts from this account. Settle credits and differences outside the drawer.</p>
      <input placeholder="Find receipt" value={search} onChange={e=>setSearch(e.target.value)}/>
      {orders.filter(o=>o.reference.toLowerCase().includes(search.toLowerCase())).map(o=><details key={o.id}>
        <summary>{o.reference} · {o.state}</summary>
        <div className="register-slip">
          <b>DURY · {o.reference}</b>
          {o.units.map(u=><div className="register-tools" key={u.id}>
            <span>{u.name} · {u.color} / {u.size} · Rs. {u.net} {u.returned?'Returned':''}</span>
            {allowReturns && !u.returned && <>
              <button disabled={busy} onClick={()=>process(o,u.id,'Return')}>Restock</button>
              <button disabled={busy} onClick={()=>process(o,u.id,'Damaged')}>Damaged</button>
              <select disabled={busy} value="" onChange={e=>process(o,u.id,'Exchange',e.target.value)}>
                <option value="" disabled>Exchange · PKR difference</option>
                {products.flatMap(p=>p.options?.filter(v=>v.available>0&&v.id!==u.variant_id).map(v=>{
                  const price=v.price??p.price
                  return <option value={v.id} key={v.id}>{p.name} · {v.color} / {v.size} · {p.id===u.productId&&price===u.price?0:price-u.net}</option>
                }))}
              </select>
            </>}
          </div>)}
          {o.events?.map((e,i)=><p key={i}>{e}</p>)}
          <button onClick={e=>{const el=e.currentTarget.parentElement!;el.classList.add('printable-receipt-area');window.print();el.classList.remove('printable-receipt-area')}}>Print exchange receipt</button>
        </div>
      </details>)}
    </details>
  </div>
}
