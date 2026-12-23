import {useCallback,useEffect,useRef,useState} from 'react'
import {supabase} from '../../lib/account'
import {newTicket} from '../../lib/commerce'
import {formatPrice} from '../../lib/storage'
import {dateTime,type StockRow} from './inventory'

type Supplier={id:string;revision:number;name:string;contact:string;phone:string;email:string;address:string;terms:string}
type Line={variant:string;qty:number;cost:number;label:string;received:number;returned:number}
type PO={id:string;number:number;supplier:string;revision:number;placed:string;expected:string;note:string;cancelled:boolean;
  invoice:string;issued:string;due:string;paid:number;lines:Line[];events:{time:string;email:string;action:string;details:string}[]}
type Book={suppliers:Supplier[];orders:PO[]}
const money=(n:number)=>formatPrice(n)
const sum=<T,>(items:T[],value:(item:T)=>number)=>items.reduce((n,item)=>n+value(item),0)
const goods=(o:PO)=>sum(o.lines,l=>(l.received-l.returned)*l.cost)
const balance=(o:PO)=>o.invoice?goods(o)-o.paid:0
const status=(o:PO)=>o.cancelled?'Cancelled':o.lines.every(l=>l.qty===l.received)?'Received':o.lines.some(l=>l.received>0)?'Part received':'Ordered'
const fields={name:'Supplier name',contact:'Contact person',phone:'Phone',email:'Email',address:'Address',terms:'Payment terms'}
type Props={directory:boolean;rows:StockRow[];blocked:string[];refresh:()=>Promise<void>;go:(tab:'Suppliers'|'Purchases')=>void}

export function Purchasing({directory,rows,blocked,refresh,go}:Props){
  const [book,setBook]=useState<Book>({suppliers:[],orders:[]})
  const [editing,edit]=useState<Supplier|null>()
  const [draft,setDraft]=useState<string>()
  const [lines,setLines]=useState<number[]>([0])
  const serial=useRef(0)
  const [query,search]=useState('')
  const [vendor,filter]=useState('')
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const [selected,select]=useState('')
  const {suppliers,orders}=book
  const options=rows.filter(p=>p.status!=='archived').flatMap(p=>p.variants.map(v=>({id:v.id,label:[v.sku||p.sku,p.name,v.color,v.size].join(' · ')})))
  const matches=(...s:string[])=>s.join(' ').toLowerCase().includes(query.trim().toLowerCase())
  const byId=(id:string)=>suppliers.find(s=>s.id===id)
  const scoped=orders.filter(o=>!vendor||vendor===o.supplier)
  const visible=scoped.filter(o=>matches('PO-'+o.number,byId(o.supplier)?.name??'',o.invoice,status(o),...o.lines.map(l=>l.label)))
  const run=useCallback(async(op='list',args:{id?:string}&Record<string,unknown>={})=>{
    setBusy(true);setError('');setMessage('')
    try{
      const result=await supabase.rpc('dury_purchasing',{op,args})
      if(result.error){
        setError(result.error.code==='P0001'?result.error.message:result.error.code==='23505'?'Duplicate supplier, order, variant or invoice. Refresh and check existing records.':'Unable to save or load purchases. Check access and connection, then refresh before retrying.')
        return
      }
      setBook(result.data)
      if(op!=='list'){
        edit(undefined);setDraft(undefined);setLines([0])
        setMessage(op==='payment'||op==='refund'?'Entry recorded. No money was transferred.':'Saved successfully.')
        if(op==='order'){select(args.id??'');filter('');search('')}
        if(op==='receive'||op==='return')await refresh()
      }
    }finally{setBusy(false)}
  },[refresh])
  useEffect(()=>{const timer=setTimeout(()=>void run(),0);return ()=>clearTimeout(timer)},[run])
  function submit(e:React.FormEvent<HTMLFormElement>,o:PO,op:string,variant?:string){
    e.preventDefault()
    if(busy)return
    const data=Object.fromEntries(new FormData(e.currentTarget))
    const effect=op==='receive'?'Add '+data.qty+' units to stock':op==='return'?'Remove '+data.qty+' units from available stock':op==='invoice'?'Attach invoice '+data.invoice:'Record '+op+' of PKR '+data.amount+' without moving money'
    if(confirm(effect+' for PO-'+o.number+'?'))void run(op,{id:o.id,revision:o.revision,variant,...data})
  }
  return <div className="buy">
    <div className="desk-metrics">
      <button onClick={()=>go('Suppliers')}><small>Suppliers · all</small><strong>{suppliers.length}</strong>Contact directory</button>
      <button onClick={()=>go('Purchases')}><small>Open orders</small><strong>{scoped.filter(o=>!o.cancelled&&o.lines.some(l=>l.qty>l.received)).length}</strong>Awaiting stock</button>
      <div><small>Payable · invoiced</small><strong>{money(sum(scoped,o=>Math.max(0,balance(o))))}</strong>Received goods only</div>
      <div><small>Supplier credit</small><strong>{money(sum(scoped,o=>Math.max(0,-balance(o))))}</strong>Refunds outstanding</div>
    </div>
    <section className="desk-panel">
      <div className="desk-tools">
        <input type="search" aria-label="Search purchasing" placeholder={directory?'Supplier, contact or phone':'PO, supplier, invoice or SKU'} value={query} onChange={e=>search(e.target.value)}/>
        {!directory&&<select aria-label="Filter supplier" value={vendor} onChange={e=>filter(e.target.value)}><option value="">All suppliers</option>
          {suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>}
        <button className="desk-primary" disabled={busy} onClick={()=>{
          if(directory)edit(null)
          else if(!suppliers.length)go('Suppliers')
          else {setDraft(newTicket());select('')}
        }}>{directory?'Add supplier':suppliers.length?'New purchase order':'Register a supplier first'}</button>
      </div>
      {busy&&<p role="status">Loading purchases…</p>}
      {error&&<p role="alert">{error} <button onClick={()=>void run()}>Refresh</button></p>}
      {message&&<p role="status">{message}</p>}
      {directory&&editing!==undefined&&<form className="buy-editor" key={editing?.id??'new'} onSubmit={e=>{
        e.preventDefault()
        void run('supplier',{id:editing?.id,revision:editing?.revision,...Object.fromEntries(new FormData(e.currentTarget))})
      }}>
        <h2>{editing?'Edit supplier':'New supplier'}</h2>
        <div className="team-fields">{Object.entries(fields).map(([key,label])=><label key={key}>{label}
          <input type={key==='email'?'email':'text'} name={key} required={key==='name'} maxLength={key==='name'?120:300} defaultValue={editing?.[key as keyof Supplier]??''}/>
        </label>)}</div>
        <button className="desk-primary" disabled={busy}>Save supplier</button> <button type="button" onClick={()=>edit(undefined)}>Cancel</button>
      </form>}
      {directory&&suppliers.filter(s=>matches(s.name,s.phone,s.email,s.contact)).map(s=>{
        const history=orders.filter(o=>o.supplier===s.id)
        const due=sum(history,balance)
        return <details key={s.id}><summary>{s.name} · {history.length} orders · {due<0?'Net credit ':'Net due '}{money(Math.abs(due))}</summary>
          <p>{[s.contact,s.phone,s.email,s.address].filter(Boolean).join(' · ')}</p>
          <p>Payment terms · {s.terms||'Unspecified'}</p>
          <button className="desk-secondary" onClick={()=>{edit(s);window.scrollTo(0,0)}}>Edit supplier</button>
          {history.map(o=><div key={o.id} className="desk-item">PO-{o.number} · {status(o)} · {o.invoice||'No invoice'} · Goods {money(goods(o))} · Net paid {money(o.paid)}
            {o.events.map((e,i)=><small key={i}>{dateTime(e.time)} · {e.action} · {e.details}</small>)}</div>)}
        </details>
      })}
      {directory&&!suppliers.length&&!busy&&<p>Add a supplier to start purchasing.</p>}
      {!directory&&draft&&<form key={draft} className="buy-editor" onSubmit={e=>{
        e.preventDefault()
        const form=new FormData(e.currentTarget)
        const items=lines.map(n=>({variant:form.get('v'+n),cost:Number(form.get('c'+n)),qty:Number(form.get('q'+n))}))
        if(new Set(items.map(i=>i.variant)).size!==items.length){setError('Combine duplicate variants into one line.');return}
        if(confirm('Create purchase order for '+money(sum(items,i=>i.cost*i.qty))+'? Stock changes only upon receipt.'))
          void run('order',{id:draft,supplier:form.get('supplier'),note:form.get('note'),expected:form.get('expected'),lines:items})
      }}>
        <h2>New purchase order</h2>
        <div className="team-fields">
          <label>Supplier<select name="supplier" required defaultValue={vendor}><option value="">Choose supplier</option>
            {suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label>Expected delivery<input type="date" name="expected"/></label>
          <label>Notes<input name="note" maxLength={500}/></label>
        </div>
        {lines.map(n=><div key={n} className="buy-line">
          <label>Garment and variant<select name={'v'+n} required defaultValue=""><option value="">Choose a variant</option>{options.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select></label>
          <label>Units<input required type="number" name={'q'+n} defaultValue={1} min={1} max={100000}/></label>
          <label>Unit cost (PKR)<input required type="number" name={'c'+n} min={1} max={100000000}/></label>
          <button type="button" disabled={lines.length===1} onClick={()=>setLines(lines.filter(i=>i!==n))}>Remove</button>
        </div>)}
        <div className="desk-actions">
          <button type="button" disabled={lines.length>=100} className="desk-secondary" onClick={()=>setLines([...lines,++serial.current])}>Add line</button>
          <button className="desk-primary" disabled={busy}>Create purchase order</button>
          <button type="button" onClick={()=>{setLines([0]);setDraft(undefined)}}>Cancel</button>
        </div>
      </form>}
      {!directory&&!visible.length&&!busy&&<p>No matching purchase orders.</p>}
      {!directory&&visible.map(o=>{
        const due=balance(o)
        const vendorInfo=byId(o.supplier)
        const amount=sum(o.lines,l=>l.cost*l.qty)
        return <article key={o.id}>
          <button className="desk-line" aria-expanded={selected===o.id} onClick={()=>{select(selected===o.id?'':o.id);setDraft(undefined)}}>
            <b>PO-{o.number} · {vendorInfo?.name}</b><span>{status(o)} · {money(amount)} · {o.cancelled?'Closed':!o.invoice?'Uninvoiced':due<0?'Credit '+money(-due):'Due '+money(due)}</span>
          </button>
          {selected===o.id&&<div key={o.revision}>
            <p>{dateTime(o.placed)} · Expected {o.expected||'unspecified'} · {vendorInfo?.terms}</p>
            <p>{o.note}</p>
            {o.lines.map(l=><section className="desk-item" key={l.variant}>
              <b>{l.label}</b>
              <p>{l.qty} ordered × {money(l.cost)} · {l.received} received · {l.returned} returned</p>
              {!o.cancelled&&!blocked.includes('count')&&(['receive','return'] as const).map(op=>{
                const max=op==='receive'?l.qty-l.received:l.received-l.returned
                return max>0&&<form className="buy-action" key={op} onSubmit={e=>submit(e,o,op,l.variant)}>
                  <label>{op==='receive'?'Receive units':'Return units'}<input type="number" name="qty" min={1} max={max} required placeholder={'Up to '+max}/></label>
                  <label>{op==='receive'?'Delivery note':'Reason'}<input name="note" maxLength={500} required={op==='return'}/></label>
                  <button disabled={busy} className="desk-secondary">{op==='receive'?'Receive stock':'Return to supplier'}</button>
                </form>
              })}
            </section>)}
            {!o.cancelled&&<>
              <h2>Supplier invoice</h2>
              <p>Received less returns {money(goods(o))} · Net paid {money(o.paid)}</p>
              {o.invoice?<p>{o.invoice} · Issued {o.issued} · Due {o.due} · {due<0?'Credit ':'Balance '}{money(Math.abs(due))}</p>:
                <form className="buy-action" onSubmit={e=>submit(e,o,'invoice')}>
                  <label>Invoice number<input name="invoice" required maxLength={100}/></label>
                  <label>Issue date<input name="issued" required type="date"/></label>
                  <label>Due date<input name="due" required type="date"/></label>
                  <button disabled={busy} className="desk-secondary">Attach invoice</button>
                </form>}
              <small>One invoice per order. Payable amounts follow received units minus returns. Entries do not transfer money.</small>
              {due!==0&&!blocked.includes('wallet')&&<form className="buy-action" onSubmit={e=>submit(e,o,due>0?'payment':'refund')}>
                <label>PKR<input name="amount" required type="number" min={1} max={Math.abs(due)}/></label>
                <label>Reference or method<input name="note" required maxLength={500}/></label>
                <button disabled={busy} className="desk-primary">{due>0?'Record payment':'Record supplier refund'}</button>
              </form>}
              {!o.invoice&&o.lines.every(l=>!l.received)&&<button disabled={busy} onClick={()=>{
                if(confirm('Cancel PO-'+o.number+'?'))void run('cancel',{id:o.id,revision:o.revision})
              }}>Cancel order</button>}
            </>}
            <h2>Transaction history</h2>
            {o.events.map((e,i)=><p key={i}>{dateTime(e.time)} · {e.email} · {e.action} · {e.details}</p>)}
          </div>}
        </article>
      })}
    </section>
  </div>
}
