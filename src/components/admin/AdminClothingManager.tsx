import {appPath} from '../../lib/paths'
import {ContentEditor} from './ContentEditor'
import {Insights} from './Insights'
import {Settings,NotebookPen,ChartLine} from 'lucide-react'
import {Marketing} from './Marketing'
import {Megaphone} from 'lucide-react'
import {Finance} from './Finance'
import {Wallet} from 'lucide-react'
import {Locations} from './Locations'
import {Warehouse} from 'lucide-react'
import {Purchasing} from './Purchasing'
import {Truck,ReceiptText} from 'lucide-react'
import {Team} from './Team'
import {Bell,UserCog} from 'lucide-react'
import {useCallback} from 'react'
import {tools} from '../../lib/tools'
import { Merchandising, type Library } from './Merchandise'
import { Sales } from './Sales'
import { Users, ClipboardList, Repeat2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Archive, ArrowLeft, ArrowRight, ChartNoAxesCombined, Check, ChevronRight, Download, History, LayoutDashboard, Lock, Package, Pencil, Plus, RefreshCw, RotateCcw, Search, Shirt, Store, X } from 'lucide-react'
import type { Product } from '../../types'
import { formatPrice, type CurrencyMode } from '../../lib/storage'
import { supabase } from '../../lib/account'
import { ProductFormModal } from './ProductFormModal'
import { CountDialog } from './CountDialog'
import { dateTime, stockRows, type Inventory, type StockRow, type Movement } from './inventory'
import './admin.css'

const navigation = {Overview:LayoutDashboard, Products:Shirt, Studio:Shirt, Inventory:Package, Locations:Warehouse, History:History, Orders:ClipboardList, Customers:Users, Content:NotebookPen, Analytics:ChartLine, Settings:Settings, Marketing:Megaphone, Finance:Wallet, Reports:ChartNoAxesCombined, Returns:Repeat2, Archived:Archive, Alerts:Bell, Team:UserCog,Suppliers:Truck,Purchases:ReceiptText}
const salesPages:Record<string,string>={
  Orders:'Online and POS orders. Payment entries are records only.',
  Customers:'Contacts grouped by phone number. Edits leave original orders intact.',
  Reports:'Demo sales by order date in Pakistan time. Credits reflect current returns.',
  Returns:'Delivered orders only. Restock sellable units, write off damaged returns or exchange for another stocked item. Refunds must be handled separately.'
}
type Page = keyof typeof navigation
interface Props {
  blocked:string[]
  section?:string
  navigatePath:(path:string,replace?:boolean)=>void
  canManage:boolean
  currency:CurrencyMode
  onBackToStore:()=>void
  onLockSession:()=>void
  onOpenPos?:()=>void
  role:string
}

function exportCsv(filename:string,lines:(string|number)[][]) {
  const csv=lines.map(line=>line.map(value=>{
    const s=String(value)
    const text=typeof value==='string' && /^[\s]*[=+@-]/.test(s) ? "'"+s : s
    return '"'+text.replaceAll('"','""')+'"'
  }).join(',')).join('\r\n')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
  link.download='dury-'+filename+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

function Identity({p}:{p:StockRow}) {
  return <span className="desk-identity"><img alt="" src={appPath(p.images[0])}/><span><b>{p.name}</b><small>{p.sku}</small></span></span>
}

function activity(m:Movement,rows:StockRow[]) {
  const p=rows.find(row=>row.id===m.productId)
  const v=p?.variants.find(x=>x.id===m.variantId)
  return { ...m, name:p?.name || m.productId, sku:p?.sku || '', variant:v ? v.color+' / '+v.size : 'Unallocated' }
}

export function AdminClothingManager({blocked,section,navigatePath,canManage,currency,role,onBackToStore,onLockSession,onOpenPos}:Props) {
  const [reload,setReload]=useState(0)
  const [library,setLibrary]=useState<Library>({categories:{},collections:[],media:[]})
  const requested=(Object.keys(navigation) as Page[]).find(p=>p.toLowerCase()===section)
  const allowed=(name:string)=>name==='Team'||name==='Settings'?role==='owner':canManage||(!salesPages[name]&&!['Content','Analytics','Marketing','Finance','Studio','Suppliers','Purchases'].includes(name))
  const [alerts,setAlerts]=useState<{low:number;pending:number;damaged:number}>()
  const [summary,setSummary]=useState<{today:number;pending:number;requests:number;packing:number}>()
  const page=requested && allowed(requested)?requested:'Overview'
  useEffect(()=>{
    if(section && page==='Overview')navigatePath('/admin',true)
  },[page,section,navigatePath])
  const [snapshot,setSnapshot]=useState<Inventory>({products:[],variants:[],movements:[]})
  const [search,setSearch]=useState('')
  const [category,setCategory]=useState('')
  const [filter,setFilter]=useState('')
  const [editing,setEditing]=useState<StockRow|null>()
  const [counting,setCounting]=useState<StockRow>()
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [loaded,setLoaded]=useState(false)
  const [expanded,setExpanded]=useState('')
  const [sort,setSort]=useState('newest')
  const [offset,setOffset]=useState(0)
  const pageSize=12
  const [limit,setLimit]=useState(40)
  const rows=stockRows(snapshot)
  const current=rows.filter(p=>p.status!=='archived')
  const categories=[...new Set(rows.map(p=>p.categoryLabel))]
  const query=search.trim().toLowerCase()
  const matches=(...fields:string[])=>fields.join(' ').toLowerCase().includes(query)
  const filtered=rows.filter(p=>(page==='Archived')===(p.status==='archived') &&
    (!category || p.categoryLabel===category) && matches(p.name,p.sku,p.collection,p.categoryLabel,...p.sizes,...p.colors.map(c=>c.name)) &&
    (!filter || (filter==='unassigned' && p.stock>0) || (filter==='low' && p.total>0 && p.total<=5) ||
      (filter==='empty' && !p.total) || (filter==='assigned' && !p.stock && p.total>0)))
  filtered.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):sort==='price'?a.price-b.price:
    sort==='stock'?a.available-b.available:sort==='value'?b.retailValue-a.retailValue:0)
  const start=offset<filtered.length?offset:0
  const movements=snapshot.movements.map(m=>activity(m,rows)).filter(m=>matches(m.name,m.sku,m.reason,m.variant,m.actor || 'System'))
  const totals=rows.reduce((s,p)=>({
    total:s.total+p.total, assigned:s.assigned+p.assigned, pending:s.pending+p.stock, value:s.value+p.retailValue,
  }),{total:0,assigned:0,pending:0,value:0})
  const percent=totals.total ? Math.round(100*totals.assigned/totals.total) : 0
  const queue=current.filter(p=>p.stock>0).sort((a,b)=>b.stock-a.stock)
  const low=current.filter(p=>p.total>0 && p.total<=5).length
  const empty=current.filter(p=>p.total===0).length
  function go(next:Page,status='',label='') {
    setOffset(0);navigatePath(next==='Overview'?'/admin':'/admin/'+next.toLowerCase());setFilter(status);setCategory(label);setSearch('');setExpanded('');setLimit(40);setNotice('')
    window.scrollTo(0,0)
  }
  function close() {
    if (busy) return
    setEditing(undefined);setCounting(undefined);setError('')
  }
  const refresh=useCallback(async()=>{
    setBusy(true);setError('')
    const result=await supabase.rpc('dury_inventory')
    if (result.error) {
      setLoaded(false)
      setError('Could not load inventory. Check your connection and staff permissions, then refresh.')
    } else {
      const status=await supabase.rpc('dury_locations',{op:'alerts'})
      setAlerts(status.data??undefined)
      if(canManage){
        const stats=await supabase.rpc('dury_team',{op:'overview'})
        setSummary(stats.data??undefined)
      }
      if(canManage)await tools('library').then(x=>{if(x)setLibrary(x)}).catch(()=>setError('Cannot load media library.'))
      setSnapshot(result.data)
      setLoaded(true)
    }
    setBusy(false)
  },[canManage,setSummary,setAlerts])
  useEffect(()=>{
    const timer=setTimeout(refresh,0)
    return ()=>clearTimeout(timer)
  },[refresh])
  async function write(method:'dury_change'|'dury_count'|'dury_publish',params:object,message:string) {
    if (busy) return
    setBusy(true);setError('');setNotice('')
    const {error:failure}=await supabase.rpc(method,params)
    if (failure) {
      setBusy(false)
      setError(failure.code==='23505'?'That SKU already exists.':failure.code==='23503'?
        'Keep sizes and colors with stock history. They cannot be removed.':failure.code==='P0001'?failure.message:
        'Could not save. Check your input and staff access, then refresh.')
      return
    }
    setEditing(undefined);setCounting(undefined);setNotice(message)
    await refresh()
  }
  function saveProduct(p:Product) {
    void write('dury_change',{action:editing?.id?'edit':'create',item:{...p,revision:editing?.revision}},'Catalog updated')
  }
  function archive(p:StockRow) {
    const restoring=p.status==='archived'
    if (window.confirm((restoring?'Restore ':'Archive ')+p.name+'? Its stock and history will be kept.')) {
      void write('dury_change',{action:restoring?'restore':'archive',item:{id:p.id,revision:p.revision}},restoring?'Draft restored':'Product archived')
    }
  }
  function exportView() {
    if (page==='History') return exportCsv('history',[
      ['Time (UTC)','SKU','Product','Variant','Change','Reserved change','Reason','Staff'],
      ...movements.map(m=>[m.time,m.sku,m.name,m.variant,m.delta,m.reservedDelta,m.reason,m.actor || 'System'])])
    exportCsv('inventory',[
      ['SKU','Product','Category','Status','Price PKR','Color','Size','On hand','Reserved'],
      ...filtered.flatMap(p=>{
        const info=[p.sku,p.name,p.categoryLabel,p.status,p.price]
        return [[...info,'Unallocated','',p.stock,0],...p.variants.map(v=>[...info,v.color,v.size,v.onHand,v.reserved])]
      })])
  }
  const sales=canManage && !!salesPages[page]
  const purchasing=page==='Suppliers'||page==='Purchases'
  const overview=page==='Overview'
  const history=page==='History'
  const inventory=page==='Inventory'
  const modal=editing!==undefined || !!counting
  return <div className="desk">
    <aside>
      <div className="desk-brand">DURY<small>Boutique admin</small></div>
      <nav aria-label="Admin">{Object.entries(navigation).filter(([name])=>allowed(name)).map(([name,Icon])=>
        <button key={name} aria-current={page===name?'page':undefined} onClick={()=>go(name as Page)}>
          <Icon size={18}/>{name}
        </button>)}</nav>
      <div className="desk-links">
        {onOpenPos && <button onClick={onOpenPos}><Store size={17}/>POS register</button>}
        <button onClick={onBackToStore}><ArrowLeft size={17}/>Storefront</button>
        <button onClick={onLockSession}><Lock size={16}/>Sign out</button>
      </div>
    </aside>
    <section className="desk-body">
      <div className="desk-line desk-top"><span>Main boutique <ChevronRight size={13}/> {page}</span>
        <span><i/>{role}<button disabled={busy} onClick={()=>{setReload(x=>x+1);void refresh()}} title="Refresh inventory"><RefreshCw size={16}/></button></span>
      </div>
      <header className="desk-line">
        <div><h1>{overview?'Boutique overview':history?'Stock history':page==='Archived'?'Archived products':page}</h1>
        <p>{page==='Analytics'?'Sales, stock and supplier performance · Pakistan time · PKR':page==='Content'?'Manage storefront copy and publishing':page==='Settings'?'Online ordering and account security':page==='Marketing'?'Member activity, campaigns and verified reviews':page==='Finance'?'Sales, operating costs and register reconciliation · PKR':page==='Locations'?'Stock by location · Transfers, counts, reorder levels and batch costs':purchasing?'Supplier accounts and purchase orders · All amounts in PKR':page==='Team'?'Manage staff access, sessions and activity. Times shown in Pakistan time.':page==='Alerts'?'Review outstanding orders and stock issues.':sales?salesPages[page]:history?'All movements at the main boutique · Pakistan time':overview?'Physical stock includes archived garments. Only assigned, unreserved units can sell.':
          inventory?'Assign stock by size and color or correct physical counts.':'Publish assigned stock to the shop and POS. Unpublish to edit details.'}</p></div>
        <div className="desk-actions">
          {!overview && !['Content','Settings','Analytics'].includes(page) && page!=='Marketing' && page!=='Finance' && page!=='Locations' && !purchasing && page!=='Team' && page!=='Alerts' && page!=='Studio' && !sales && <button className="desk-secondary" onClick={exportView} disabled={!loaded}><Download size={16}/>Export CSV</button>}
          {canManage && (overview || page==='Products') && <button className="desk-primary" disabled={!loaded || busy} onClick={()=>setEditing(null)}><Plus size={18}/>Add product</button>}
        </div>
      </header>
      {notice && <div className="desk-line desk-notice" role="status"><span><Check size={16}/> {notice}</span><button aria-label="Dismiss" onClick={()=>setNotice('')}><X size={16}/></button></div>}
      {error && !modal && <p role="alert">{error}</p>}
      {busy && !modal && <p role="status">Loading inventory…</p>}
      {loaded && (page==='Analytics'?<Insights key={reload} download={exportCsv}/>:page==='Content'||page==='Settings'?<ContentEditor key={page+reload} settings={page==='Settings'} collections={library.collections} publish={!blocked.includes('publish')}/>:page==='Marketing'?<Marketing key={reload} owner={role==='owner'} publish={!blocked.includes('publish')}/>:page==='Finance'?<Finance key={reload} owner={role==='owner'}/>:page==='Locations'?<Locations key={reload} rows={rows} manager={canManage} count={!blocked.includes('count')} refresh={refresh}/>:purchasing?<Purchasing key={page+reload} directory={page==='Suppliers'} rows={rows} blocked={blocked} refresh={refresh} go={go}/>:page==='Team'?<Team key={reload}/>:page==='Alerts'?(
        <section className="desk-panel team-alerts">
          <h2>Needs attention</h2>
          {!!alerts?.low&&<button onClick={()=>go('Locations')}>{alerts.low} location reorder alerts</button>}
          {!!alerts?.pending&&<button onClick={()=>go('Locations')}>{alerts.pending} stock counts awaiting review</button>}
          {!!alerts?.damaged&&<button onClick={()=>go('Locations')}>{alerts.damaged} units in quarantine</button>}
          {canManage&&!summary&&<p>Sales summary unavailable. Refresh to retry.</p>}
          {!!summary?.pending&&<button onClick={()=>go('Orders')}>{summary.pending} orders awaiting confirmation</button>}
          {!!summary?.packing&&<button onClick={()=>go('Orders')}>{summary.packing} orders to pack or ship</button>}
          {!!summary?.requests&&<button onClick={()=>go('Returns')}>{summary.requests} open return requests</button>}
          {!!queue.length&&<button onClick={()=>go('Inventory','unassigned')}>{queue.length} garments with unallocated stock</button>}
          {!!low&&<button onClick={()=>go('Inventory','low')}>{low} garments running low</button>}
          {!!empty&&<button onClick={()=>go('Inventory','empty')}>{empty} garments out of stock</button>}
          {!alerts?.low&&!alerts?.pending&&!alerts?.damaged&&!queue.length&&!low&&!empty&&!summary?.pending&&!summary?.requests&&!summary?.packing&&<p>No outstanding alerts.</p>}
        </section>
      ):page==='Studio' && canManage ? <Merchandising library={library} rows={rows} refresh={refresh}/> : sales ? <Sales owner={role==='owner'} blocked={blocked} movements={snapshot.movements} key={page+reload} page={page} rows={rows} refresh={refresh} exportCsv={exportCsv}/> : overview ? <>
        <div className="desk-metrics">
          <button onClick={()=>go('Products')}><small>Catalog</small><strong>{current.length}</strong>Products · {rows.length-current.length} archived</button>
          <button onClick={()=>go('Inventory')}><small>On hand</small><strong>{totals.total}</strong>{snapshot.variants.length} size &amp; color options</button>
          <button onClick={()=>go('Inventory','low')}><small>Low stock</small><strong>{low}</strong>Products with 1–5 units</button>
          <button onClick={()=>go('Inventory','empty')}><small>Out of stock</small><strong>{empty}</strong>Products with zero units</button>
        </div>
        {canManage&&summary&&<div className="desk-metrics">
          <button onClick={()=>go('Reports')}><small>Delivered net · today’s orders</small><strong>{formatPrice(summary.today,currency)}</strong>Pakistan time</button>
          <button onClick={()=>go('Orders')}><small>New orders</small><strong>{summary.pending}</strong>Awaiting confirmation</button>
          <button onClick={()=>go('Orders')}><small>Fulfillment</small><strong>{summary.packing}</strong>Confirmations and packed orders</button>
          <button onClick={()=>go('Returns')}><small>Returns</small><strong>{summary.requests}</strong>Open requests</button>
        </div>}
        <div className="desk-grid">
          <section className="desk-panel">
            <div className="desk-line"><h2>Stock by category</h2><ChartNoAxesCombined size={20}/></div>
            {categories.map(label=>{
              const units=rows.filter(p=>p.categoryLabel===label).reduce((n,p)=>n+p.total,0)
              return <div key={label} className="desk-bar"><span>{label}</span><div><i style={{width:100*units/(totals.total||1)+'%'}}/></div><b>{units}</b></div>
            })}
            <div className="desk-line desk-value">Retail value <b>{formatPrice(totals.value,currency)}</b></div>
          </section>
          <section className="desk-panel">
            <h2>Stock allocation</h2>
            <div className="desk-donut-wrap"><div className="desk-donut" style={{background:'conic-gradient(#315846 '+percent+'%, #ede4d4 0)'}}>
              <div><strong>{percent}%</strong><small>Assigned</small></div></div>
              <div><p><i/>{totals.assigned} assigned</p><p><i/>{totals.pending} unallocated</p></div>
            </div>
            <button className="desk-line desk-value" onClick={()=>go('Inventory','unassigned')}>Review unallocated stock <ArrowRight size={16}/></button>
          </section>
          <section className="desk-panel">
            <div className="desk-line"><h2>Awaiting allocation</h2><button onClick={()=>go('Inventory','unassigned')}>View all <ArrowRight size={14}/></button></div>
            {!queue.length && <p>No open allocations.</p>}
            {queue.slice(0,5).map(p=><button key={p.id} className="desk-line desk-item" disabled={busy || blocked.includes('count') || p.status==='archived'} onClick={()=>setCounting(p)}>
              <Identity p={p}/><span>{p.stock} units <ChevronRight size={15}/></span></button>)}
          </section>
          <section className="desk-panel">
            <div className="desk-line"><h2>Recent movements</h2><button onClick={()=>go('History')}>View all <ArrowRight size={14}/></button></div>
            {!movements.length && <p>No movements recorded.</p>}
            {movements.slice(0,5).map(m=><div className="desk-line desk-item" key={m.id}><div><b>{m.reason}</b><small>{m.sku} · {dateTime(m.time)}</small></div>
              <span className="desk-tag">{m.delta===0 ? (m.reservedDelta>0?'+':'')+m.reservedDelta+' reserved' : (m.delta>0?'+':'')+m.delta}</span></div>)}
          </section>
        </div>
      </> : <section className="desk-panel">
        <div className="desk-tools" onChange={()=>setOffset(0)}>
          <label><Search size={17}/><input aria-label="Search" type="search" placeholder={history?'Search product, reason or staff':'Search name, SKU, size or color'} value={search} onChange={e=>setSearch(e.target.value)}/></label>
          {!history && <>
            <select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}>
              <option value="newest">Newest first</option><option value="name">Name A?Z</option>
              <option value="price">Lowest price</option><option value="stock">Least available</option>
              <option value="value">Highest stock value</option>
            </select>
            <select aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>
              {categories.map(label=><option key={label}>{label}</option>)}</select>
            <select aria-label="Stock filter" value={filter} onChange={e=>setFilter(e.target.value)}>
              <option value="">All stock</option><option value="unassigned">Unallocated units</option><option value="assigned">Fully assigned</option>
              <option value="low">Low stock (1–5)</option><option value="empty">Out of stock</option>
            </select>
          </>}
          <small>{history?movements.length:filtered.length} results</small>
        </div>
        <div className="desk-scroll">
          {history ? <table><thead><tr><th>Date · PKT</th><th>Garment</th><th>Variant</th><th>On hand +/-</th><th>Reserved +/-</th><th>Reason</th><th>Staff</th></tr></thead>
            <tbody>{movements.slice(0,limit).map(m=><tr key={m.id}>
              <td>{dateTime(m.time)}</td><td>{m.name}<small>{m.sku}</small></td><td>{m.variant}</td>
              <td><b>{m.delta>0?'+':''}{m.delta}</b></td><td>{m.reservedDelta || 0}</td><td>{m.reason}</td><td>{m.actor || 'System'}</td>
            </tr>)}</tbody></table> :
            <table><thead><tr><th>Garment</th><th>{inventory?'Options':'Category'}</th><th>{inventory?'Assigned':'Retail price'}</th>
              <th>On hand</th><th>Unallocated</th><th>Actions</th></tr></thead>
              {filtered.slice(start,start+pageSize).map(p=><tbody key={p.id}>
                <tr><td><Identity p={p}/></td>
                  <td>{inventory ? <button aria-expanded={expanded===p.id} onClick={()=>setExpanded(expanded===p.id?'':p.id)}>
                    {p.variants.length} variants <ChevronRight size={14}/></button> : <>{p.categoryLabel}<small>{p.status}</small></>}</td>
                  <td>{inventory ? p.assigned : formatPrice(p.price,currency)}</td>
                  <td><span className="desk-tag" data-low={p.total<=5}>{p.total}</span></td>
                  <td>{p.stock}<small>{p.available} free · {p.reserved} held</small></td>
                  <td><div className="desk-actions">
                    {!blocked.includes('count') && p.status!=='archived' && <button disabled={busy} className="desk-secondary" onClick={()=>setCounting(p)}>Assign / count</button>}
                    {canManage && !inventory && <button disabled={busy} onClick={()=>setEditing({...p,id:'',name:p.name+' (copy)',sku:'',stock:0,featured:false})}>Duplicate</button>}
                    {canManage && !blocked.includes('publish') && p.status!=='archived' && !inventory && <button disabled={busy || (p.status==='draft' && !p.available)}
                      title={p.status==='draft' && !p.available?'Assign stock first':'Shop and POS visibility'}
                      onClick={()=>{
                        const publish=p.status==='draft'
                        if (window.confirm((publish?'Publish ':'Unpublish ')+p.name+' on both the storefront and POS?'))
                          void write('dury_publish',{product:p.id,expected_revision:p.revision,publish},publish?'Product published':'Moved to drafts')
                      }}>{p.status==='draft'?'Publish':'Unpublish'}</button>}
                    {canManage && p.status==='draft' && !inventory && <button title="Edit clothing item" disabled={busy} onClick={()=>setEditing(p)}><Pencil size={16}/>Edit</button>}
                    {canManage && p.status!=='active' && !inventory && <button disabled={busy} onClick={()=>archive(p)}
                      title={p.status==='archived'?'Restore product':'Archive product'}>
                      {p.status==='archived'?<><RotateCcw size={16}/> Restore</>:<Archive size={16}/>}</button>}
                  </div></td>
                </tr>
                {inventory && expanded===p.id && <tr><td colSpan={6}>
                  <div className="desk-options">{p.variants.map(v=><div key={v.id}>
                    <b>{v.color} / {v.size}</b><small>{v.onHand} on hand · {v.reserved} reserved · {v.onHand-v.reserved} free</small>
                  </div>)}</div>
                </td></tr>}
              </tbody>)}
            </table>}
        </div>
        {(history?movements:filtered).length===0 && <p>No matching records.</p>}
        {!history && filtered.length>pageSize && <div className="desk-line" style={{marginTop:16}}>
          <button className="desk-secondary" disabled={!start} onClick={()=>setOffset(start-pageSize)}>Previous</button>
          <span>{start+1}–{Math.min(start+pageSize,filtered.length)} of {filtered.length}</span>
          <button className="desk-secondary" disabled={start+pageSize>=filtered.length} onClick={()=>setOffset(start+pageSize)}>Next</button>
        </div>}
        {history && movements.length>limit && <button className="desk-secondary" onClick={()=>setLimit(limit+40)}>Show more</button>}
      </section>)}
    </section>
    {counting && <CountDialog owner={role==='owner'} row={counting} busy={busy} error={error} close={close}
      save={params=>void write('dury_count',params,'Stock updated')}/>}
    {editing!==undefined && canManage && <ProductFormModal library={library} busy={busy} isOpen error={error}
      productToEdit={editing} onClose={close} onSave={saveProduct}/>}
  </div>
}
