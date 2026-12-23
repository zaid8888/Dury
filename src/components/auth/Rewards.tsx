import {useEffect,useState,type FormEvent} from 'react'
import {marketing,type Member} from '../../lib/marketing'

type RewardsData=Member & {invite:string;referred:boolean;history:{reason:string;created_at:string;points:number;credit:number}[]}

export function Rewards({refresh,first}:{refresh:()=>void;first:boolean}){
  const [data,setData]=useState<RewardsData>()
  const [busy,setBusy]=useState(false)
  const [status,setStatus]=useState('')
  useEffect(()=>{
    let active=true
    marketing<RewardsData>('me').then(d=>{if(active)setData(d)}).catch(e=>setStatus(e.message))
    return ()=>{active=false}
  },[])
  async function save(e:FormEvent<HTMLFormElement>,op:string){
    e.preventDefault()
    const form=e.currentTarget
    setBusy(true)
    try{
      setData(await marketing<RewardsData>(op,Object.fromEntries(new FormData(form))))
      form.reset()
      setStatus('Saved')
      refresh()
    }catch(error){setStatus((error as Error).message)}
    finally{setBusy(false)}
  }
  if(!data)return <small>{status}</small>
  return <details className="rewards">
    <summary>{data.tier} · Rewards, gifts &amp; newsletter</summary>
    <p>{data.purchases} qualifying orders · Rs. {data.spend} net spend</p>
    <p>Earn 1 point per Rs. 100 on delivered online purchases after discounts, excluding shipping. Sign in before ordering. Silver starts at Rs. 15,000 and Gold at Rs. 50,000.</p>
    {data.owed>0&&<p>Future earnings first cover {data.owed} points reversed for returns.</p>}
    {data.points>0&&!data.owed&&<form onSubmit={e=>save(e,'convert')}>
      <label>Points to convert (1 point = Rs. 1 in-store credit)<input required name="amount" type="number" min={1} max={data.points}/></label>
      <button className="btn-secondary" disabled={busy}>Convert points</button>
    </form>}
    <form onSubmit={e=>save(e,'claim')}>
      <label>Gift card code<input name="code" required autoComplete="off"/></label>
      <button className="btn-secondary" disabled={busy}>Claim in-store credit</button>
    </form>
    <p>Share this referral code. You both earn 25 points when your friend receives their first qualifying order.</p>
    <code style={{overflowWrap:'anywhere',userSelect:'all'}}>{data.invite}</code>
    {first&&!data.referred&&<form onSubmit={e=>save(e,'refer')}>
      <label>Friend’s code (before first order)<input required name="code"/></label>
      <button className="btn-secondary" disabled={busy}>Apply referral</button>
    </form>}
    <form onSubmit={e=>save(e,'opt')}>
      <input type="hidden" name="enabled" value={String(!data.opted)}/>
      <button className="btn-secondary" disabled={busy}>{data.opted?'Unsubscribe from newsletter':'Join the newsletter'}</button>
    </form>
    <p role="status">{status}</p>
    <details><summary>Recent wallet activity</summary>
      {!data.history.length&&<p>No activity yet.</p>}
      {data.history.map((h,i)=><p key={i}>{new Date(h.created_at).toLocaleDateString()} · {h.reason}<br/>{h.points} points · Rs. {h.credit}</p>)}
    </details>
  </details>
}

export function WriteReview({unit}:{unit:string}){
  const [status,setStatus]=useState('')
  return <details><summary>Write or update a review</summary>
    <form onSubmit={async e=>{
      e.preventDefault()
      setStatus('Saving…')
      try{
        await marketing('review',{unit,...Object.fromEntries(new FormData(e.currentTarget))})
        setStatus('Submitted for moderation.')
      }catch(error){setStatus((error as Error).message)}
    }}>
      <label>Stars (1–5)<input required name="stars" min={1} max={5} type="number"/></label>
      <label>Public review<textarea required name="body" rows={3} maxLength={600}/></label>
      <button className="btn-secondary" disabled={status==='Saving…'}>Submit review</button>
      <small role="status">{status}</small>
    </form>
  </details>
}
