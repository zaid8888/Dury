import {useEffect,useState} from 'react'
import {supabase} from '../../lib/account'
type Row=(string|number)[]
type Data={revenue:number;previous:number;orders:number;matched:number;units:number;cost:number;average:number;covered:number;
  staff:{clerk:string;orders:number;units:number;revenue:number}[]
  vendors:{name:string;ordered:number;received:number;returned:number;spend:number}[]
  demand:{sku:string;units:number}[]}
const day=(offset:number)=>new Date(Date.now()+18000000-offset*86400000).toISOString().slice(0,10)
export function Insights({download}:{download:(name:string,rows:Row[])=>void}){
  const [dates,setDates]=useState(()=>({first_day:day(29),last_day:day(0)}))
  const [data,setData]=useState<Data>()
  const [error,setError]=useState('')
  useEffect(()=>{
    let active=true
    void supabase.rpc('dury_insights',dates).then(r=>{
      if(active){setError(r.error?.message??'');setData(r.data)}
    })
    return ()=>{active=false}
  },[dates])
  const days=(Date.parse(dates.last_day)-Date.parse(dates.first_day))/86400000+1
  const groups:Record<string,Row[]>=data?{
    'Sales by channel and cashier':[['Source','Orders','Units','Revenue'],...data.staff.map(p=>[p.clerk,p.orders,p.units,p.revenue])],
    'Supplier performance':[['Supplier','Ordered','Received','Returned','Net cost'],...data.vendors.map(p=>[p.name,p.ordered,p.received,p.returned,p.spend])],
    'Demand forecast':[['SKU','Units sold','Next 30 days'],...data.demand.map(p=>[p.sku,p.units,Math.round(p.units*30/days)])]
  }:{}
  const metrics:Row[]=data?[
    ['Net merchandise',data.revenue],['Previous '+days+' days',data.previous],['Delivered orders',data.orders],
    ['Stock turns',data.average>0?(data.units/data.average).toFixed(2):'—'],
    ['Matched costs',data.cost],['Matched gross profit',data.matched?data.covered-data.cost:'—'],
    ['Matched margin',data.covered?((data.covered-data.cost)*100/data.covered).toFixed(1)+'%':'—'],
    ['Orders with known cost',data.matched+' of '+data.orders]
  ]:[]
  return <div className="buy">
    <section className="desk-panel">
      <form className="buy-action" onSubmit={e=>{
        e.preventDefault()
        const form=new FormData(e.currentTarget)
        setData(undefined);setError('')
        setDates({first_day:String(form.get('start')),last_day:String(form.get('end'))})
      }}>
        <label>From<input name="start" required type="date" defaultValue={dates.first_day}/></label>
        <label>Through<input name="end" required type="date" max={day(0)} defaultValue={dates.last_day}/></label>
        <button className="desk-primary">Run report</button>
        <button type="button" className="desk-secondary" disabled={!data} onClick={()=>download('analytics-'+dates.first_day+'-'+dates.last_day,[...metrics,...Object.entries(groups).flatMap(([title,rows])=>[[],[title],...rows])])}>Download CSV</button>
      </form>
      {error||(!data&&'Loading…')}
      <div className="desk-metrics">{metrics.map(([label,value])=><div key={label}>{label}<strong>{value.toLocaleString()}</strong></div>)}</div>
      <p>Delivered sales by order date, net of current refunds, shipping and tax. Profit uses orders with fully matched batch costs only. Turns use average opening and closing stock. Forecasts extend the selected period’s daily unit sales.</p>
      {Object.entries(groups).map(([title,rows])=><article key={title}><h3>{title}</h3>
        {rows.length===1?<p>No activity in this period.</p>:<div style={{overflowX:'auto'}}><table style={{width:'100%'}}><thead><tr>{rows[0].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.slice(1).map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v.toLocaleString()}</td>)}</tr>)}</tbody></table></div>}
      </article>)}
    </section>
  </div>
}
