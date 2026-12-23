import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { CountRequest, StockRow } from './inventory'

interface Props {
  owner:boolean
  row: StockRow
  busy: boolean
  error: string
  close: () => void
  save: (request:CountRequest) => void
}

export function CountDialog({owner,row,busy,error,close,save}:Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [mode,setMode] = useState<CountRequest['operation']>('allocate')
  const [values,setValues] = useState<Record<string,string>>({})
  const [note,setNote] = useState('')
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  const allocating = mode==='allocate'
  const counts = Object.fromEntries(Object.entries(values).map(([k,v])=>[k,Number(v)]))
  const nextAssigned = row.variants.reduce((n,v)=>n+(counts[v.id] ?? v.onHand),0)
  const left = allocating ? row.total-nextAssigned : counts.unallocated ?? row.stock
  const total = left+nextAssigned
  const invalid = Object.values(values).some(x=>x==='' || !Number.isSafeInteger(Number(x)) || Number(x)<0)
  const changed = row.variants.some(v=>(counts[v.id] ?? v.onHand)!==v.onHand) || left!==row.stock
  const belowReserved = row.variants.some(v=>(counts[v.id] ?? v.onHand)<v.reserved)
  const warning = invalid ? 'Use whole numbers, including zero.' : left<0 ? 'Reduce the assigned quantities to fit the current total.' :
    belowReserved ? 'A count cannot be lower than reserved units.' : ''
  function field(id:string,label:string,original:number,min=0) {
    return <input type="number" min={min} required aria-label={label} value={values[id] ?? original}
      onFocus={e=>e.target.select()} onChange={e=>setValues({...values,[id]:e.target.value})}/>
  }
  return <dialog className="stock-dialog" ref={ref} aria-labelledby="stock-title"
    onCancel={e=>{e.preventDefault();if (!busy) close()}}>
    <form onSubmit={e=>{
      e.preventDefault()
      if (!busy && changed && !warning && note.trim()) save({product:row.id,expected_revision:row.revision,operation:mode,counts,note:note.trim()})
    }}>
      <header className="desk-line"><div><small>{row.sku}</small><h2 id="stock-title">{row.name}</h2></div>
        <button type="button" aria-label="Close" disabled={busy} onClick={close}><X/></button>
      </header>
      <fieldset disabled={busy}>
        <div className="desk-tabs">
          {(['allocate','recount'] as const).filter(m=>owner||m==='allocate').map(m=><button key={m} type="button" aria-pressed={mode===m}
            onClick={()=>{if (mode!==m) {setMode(m);setValues({});setNote('')}}}>
            {m==='allocate'?'Assign existing units':'Correct stock count'}</button>)}
        </div>
        {!owner&&<small>Submit physical count corrections in Locations for approval.</small>}
        <p>{allocating ? 'Enter quantities for each size and color. The total stays the same.' :
          'Enter the new physical quantities after a delivery, loss or stock check. This changes the total.'}</p>
        <div className="count-summary"><span>On hand <b>{row.total}{!allocating && ' → '+total}</b></span>
          <span>Assigned <b>{nextAssigned}</b></span><span>Unallocated {allocating ? <b>{left}</b> : field('unallocated','Unallocated',row.stock)}</span></div>
        <div className="desk-scroll">
          <table><thead><tr><th>Color / size</th>{row.sizes.map(s=><th key={s}>{s}</th>)}</tr></thead>
            <tbody>{row.colors.map(c=><tr key={c.name}>
              <th><i style={{background:c.hex}}/>{c.name}</th>
              {row.sizes.map(s=>{
                const v=row.variants.find(x=>x.size===s && x.color===c.name)
                return <td key={s}>{v ? <>{field(v.id,c.name+' / '+s,v.onHand,v.reserved)}
                  {v.reserved>0 && <small>{v.reserved} reserved</small>}</> : '—'}</td>
              })}
            </tr>)}</tbody>
          </table>
        </div>
        <label>Reason for change<input type="text" required maxLength={240} value={note} onChange={e=>setNote(e.target.value)}
          placeholder={allocating?'e.g. Sorted showroom stock':'e.g. Received supplier delivery'}/></label>
      </fieldset>
      {(warning || error) && <p role="alert">{warning || error}</p>}
      <footer className="desk-line"><button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button className="desk-primary" disabled={busy || !changed || !!warning || !note.trim()}>
          {busy?'Saving…':allocating?'Save allocation':'Save count'}</button></footer>
    </form>
  </dialog>
}
