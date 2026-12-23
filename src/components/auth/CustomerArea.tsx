import {Rewards,WriteReview} from './Rewards'
import {Tracking} from '../cart/Tracking'
import {finance} from '../../lib/finance'
import { useEffect, useState } from 'react'
import { tools } from '../../lib/tools'
import { supabase } from '../../lib/account'

type Profile={addresses?:string[];[key:string]:string|string[]|undefined}
type RecordData={profile:Profile;credit:number;points:number;orders:{
  reference:string;state:string;placed:string;total:number
  items:{id:string;name:string;color:string;size:string;returned:boolean;request?:string}[]
}[]}

export function CustomerArea({recovery}:{recovery:boolean}){
  const [record,setRecord]=useState<RecordData>()
  const [voucher,setVoucher]=useState('')
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  async function update(op:string,args={}){
    setBusy(true)
    try{
      const data=await tools(op,args)
      setRecord(data)
      if(op!=='account')setMessage('Saved')
    }catch(e){setMessage((e as Error).message)}
    finally{setBusy(false)}
  }
  useEffect(()=>{const t=setTimeout(()=>void update('account'),0);return ()=>clearTimeout(t)},[])
  return <>
    <details open={recovery}>
      <summary>Set a new password</summary>
      <form onSubmit={async e=>{
        e.preventDefault()
        const form=e.currentTarget
        const {error}=await supabase.auth.updateUser({password:String(new FormData(form).get('next'))})
        setMessage(error?.message??'Password updated')
        if(!error)form.reset()
      }}>
        <input required minLength={8} autoComplete="new-password" type="password" name="next" placeholder="New password"/>
        <button className="btn-secondary">Update password</button>
      </form>
    </details>
    <small role="status">{message}</small>
    {record && <>
      <p>{record.points} loyalty points · Rs. {record.credit} store credit</p>
      <Rewards first={!record.orders.length} refresh={()=>void update('account')}/>
      {record.credit>0&&<details><summary>Pay with credit in store</summary>
        <form onSubmit={async e=>{
          e.preventDefault()
          const amount=Number(new FormData(e.currentTarget).get('amount'))
          setBusy(true);setVoucher('')
          try{
            const result=await finance<{code:string}>('code',{amount})
            setVoucher('PKR '+amount+' · '+result.code)
          }catch(error){setMessage((error as Error).message)}finally{setBusy(false)}
        }}>
          <label>Exact bill total (PKR)<input type="number" min={1} max={record.credit} name="amount" required/></label>
          <button className="btn-secondary" disabled={busy}>Generate payment code</button>
          {voucher&&<p><b>{voucher}</b></p>}
          <small>Show only to your cashier. Valid once for five minutes. A new code replaces the previous one.</small>
        </form>
      </details>}
      <details><summary>Addresses &amp; tailoring measurements</summary>
        <form onSubmit={e=>{
          e.preventDefault()
          const input=Object.fromEntries(new FormData(e.currentTarget))
          void update('profile',{...input,addresses:String(input.addresses).split('\n').map(s=>s.trim()).filter(Boolean)})
        }}>
          <label>Delivery addresses, one per line<textarea name="addresses" rows={4} defaultValue={record.profile.addresses?.join('\n')}/></label>
          {['Bust','Waist','Hips','Shoulder','Length'].map(k=><label key={k}>{k} (inches)
            <input name={k} type="number" min="0" step="0.1" defaultValue={String(record.profile[k]??'')}/></label>)}
          <button disabled={busy} className="btn-primary">Save details</button>
        </form>
      </details>
      <h3>My online orders</h3>
      {!record.orders.length && <p>Orders placed while signed in will appear here.</p>}
      {record.orders.map(o=><details key={o.reference}>
        <summary>{o.reference} · {o.state} · Rs. {o.total}</summary>
        <Tracking reference={o.reference}/>
        {o.items.map(u=><div key={u.id}>
          <p>{u.name} · {u.color} / {u.size} {u.returned?'· Returned':u.request}</p>
          {o.state==='Delivered'&&!u.returned&&<WriteReview unit={u.id}/>}
          {o.state==='Delivered'&&!u.returned&&u.request!=='Pending'&&<button className="btn-secondary" disabled={busy} onClick={()=>{
            const reason=prompt('Reason for return')
            if(reason?.trim())void update('request',{unit:u.id,reason})
          }}>Request return</button>}
        </div>)}
      </details>)}
    </>}
  </>
}
