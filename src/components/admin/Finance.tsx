import {useEffect,useState} from 'react'
import {finance,type Config} from '../../lib/finance'
import {newTicket} from '../../lib/commerce'
import {formatPrice as money} from '../../lib/storage'
import {dateTime} from './inventory'

interface Report {
  sales:{reference:string;method:string;paid:boolean;net:number;credit:number;tax:number;cost:number;unknown:number}[]
  shifts:{id:string;email:string;opened:string;closed:string|null;opening:number;counted:number;expected:number;movement:number;cashSales:number}[]
  entries:{id:string;created:string;kind:string;category:string;note:string;amount:number;email:string}[]
  supplierPayments:number
}
const sum=<T,>(rows:T[],value:(r:T)=>number)=>rows.reduce((a,r)=>a+value(r),0)
export function Finance({owner}:{owner:boolean}){
  const [today]=useState(()=>new Date(Date.now()+18000000).toISOString().slice(0,10))
  const [from,start]=useState(today)
  const [to,end]=useState(today)
  const [revision,reload]=useState(0)
  const [report,setReport]=useState<Report>()
  const [config,setConfig]=useState<Config>()
  const [message,notify]=useState('')
  const [busy,setBusy]=useState(false)
  const [entryId,setId]=useState(newTicket)
  useEffect(()=>{
    let active=true
    Promise.all([finance<Report>('report',{from,to}),finance<Config>('config')]).then(([data,settings])=>{
      if(active){setReport(data);setConfig(settings)}
    }).catch(e=>{if(active)notify(e.message)})
    return ()=>{active=false}
  },[from,to,revision])
  async function save(e:React.FormEvent<HTMLFormElement>,op:string){
    e.preventDefault()
    if(busy)return
    const form=e.currentTarget
    const args=Object.fromEntries(new FormData(form))
    if(!confirm(op==='entry'?'Record expense of PKR '+args.amount+' outside the cash drawer?':'Apply these settings to all registers?'))return
    setBusy(true)
    try{
      await finance(op,op==='entry'?{...args,id:entryId,kind:'Expense'}:args)
      if(op==='entry'){form.reset();setId(newTicket());start(today);end(today)}
      notify('Saved. Open registers refresh settings when they reconnect or refresh the catalog.')
      reload(x=>x+1)
    }catch(err){notify((err as Error).message)}
    finally{setBusy(false)}
  }
  const sales=report?.sales??[]
  const entries=report?.entries??[]
  const expenses=sum(entries.filter(e=>e.kind.endsWith('expense')||e.kind==='Expense'),e=>e.amount)
  const revenue=sum(sales,s=>s.net-s.tax)
  const costs=sum(sales,s=>s.cost)
  const unknown=sum(sales,s=>s.unknown)
  const receipts=sum(sales.filter(s=>s.paid),s=>s.net-s.credit)
  const supplier=report?.supplierPayments??0
  return <div className="buy">
    <section className="desk-panel">
      <form className="buy-action" onSubmit={e=>{
        e.preventDefault()
        const fields=new FormData(e.currentTarget)
        setReport(undefined);notify('');start(String(fields.get('from')));end(String(fields.get('to')));reload(x=>x+1)
      }}>
        <label>From<input type="date" name="from" required defaultValue={from}/></label>
        <label>Through<input type="date" name="to" required defaultValue={to}/></label>
        <button className="desk-secondary">Run report</button>
      </form>
      <p role="status">{message}</p>
      {report&&<>
        <h2>{from} – {to} · Pakistan time</h2>
        <div className="desk-metrics">
          <div><small>Net sales excluding tax</small><strong>{money(revenue)}</strong>Includes shipping</div>
          <div><small>Operating expenses</small><strong>{money(expenses)}</strong>Includes drawer expenses</div>
          <div><small>Estimated profit / loss</small><strong>{unknown?'Incomplete':money(revenue-costs-expenses)}</strong>{unknown?unknown+' units without cost':'After known costs and expenses'}</div>
          <div><small>Estimated net cash flow</small><strong>{money(receipts-supplier-expenses)}</strong>All payment channels</div>
        </div>
        <p>Known cost of goods {money(costs)} · Estimated tax {money(sum(sales,s=>s.tax))} · Store credit used {money(sum(sales,s=>s.credit))}</p>
        <p>Paid sales less credit {money(receipts)} · Net supplier payments {money(supplier)}</p>
        <small>Estimates group delivered and returned orders by original sale date with current refunds. Costs use recorded batch averages for each order and variant. Supplier payments and expenses use entry dates. Cash transfers do not count as income or expenses.</small>
        <details><summary>Sales breakdown ({sales.length})</summary>
          {sales.map(s=><p key={s.reference}>{s.reference} · {s.method} · {s.paid?'Paid':'Unpaid'} · {money(s.net)} · {s.unknown?'Missing unit costs':'Cost '+money(s.cost)}</p>)}
        </details>
        <h2>Opening and closing report</h2>
        {!report.shifts.length&&<p>No shifts opened in this period.</p>}
        {report.shifts.map(s=><div className="desk-item" key={s.id}>
          <b>{s.email} · {dateTime(s.opened)} – {s.closed?dateTime(s.closed):'Open'}</b>
          <p>Opening {money(s.opening)} · Cash sales {money(s.cashSales)} · Drawer changes {money(s.movement)} · Expected {money(s.opening+s.cashSales+s.movement)}</p>
          {s.closed&&<p>Counted {money(s.counted)} · Variance {money(s.counted-s.expected)}</p>}
        </div>)}
        <h2>Expenses and drawer activity</h2>
        {entries.map(e=><p key={e.id}>{dateTime(e.created)} · {e.email} · {e.kind} · {e.category} · {money(e.amount)} · {e.note}</p>)}
      </>}
      <form className="buy-action" onSubmit={e=>save(e,'entry')}>
        <label>Category<input name="category" required maxLength={80} placeholder="Rent, utilities…"/></label>
        <label>Amount (PKR)<input type="number" min={1} name="amount" required/></label>
        <label>Reference<input name="note" required maxLength={250}/></label>
        <button disabled={busy} className="desk-primary">Record expense today</button>
      </form>
      <small>Use the register for expenses paid from a shift drawer. Record each expense once.</small>
      {owner&&config&&<details><summary>Receipt, tax and discount settings</summary>
        <form key={revision} onSubmit={e=>save(e,'settings')}>
          <div className="team-fields">
            <label>Receipt heading<input name="heading" defaultValue={config.heading} maxLength={60} required/></label>
            <label>Footer<input name="footer" defaultValue={config.footer} maxLength={150}/></label>
            <label>Paper width<select name="paper" defaultValue={config.paper}><option value="58">58 mm</option><option value="80">80 mm</option></select></label>
            <label>Cashier discount limit<select name="cashier_limit" defaultValue={config.cashier_limit}>{[0,5,10,15].map(n=><option value={n} key={n}>{n}%</option>)}</select></label>
            <label>Fixed POS tax (%)<input name="tax" type="number" min={0} max={100} defaultValue={config.tax??''} placeholder="Blank for manual selection"/></label>
          </div>
          <button className="desk-primary" disabled={busy}>Save register settings</button>
        </form>
      </details>}
    </section>
  </div>
}
