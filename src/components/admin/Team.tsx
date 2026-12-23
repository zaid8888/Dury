import {appPath} from '../../lib/paths'
import {useEffect,useState} from 'react'
import {supabase} from '../../lib/account'
import {dateTime} from './inventory'

type Member={user_id:string;email:string;name:string;title:string;role:string;blocked:string[];active:boolean;revision:number}
type Directory={
  templates:Pick<Member,'name'|'role'|'blocked'>[]
  members:Member[]
  pending:{email:string;name:string;role:string;expires:string}[]
  sessions:{email:string;id:string;started:string;seen:string;revoked?:string;current_session:boolean}[]
  events:{id:number;email:string;action:string;happened:string;subject:string}[]
}
const permissions={count:'Adjust stock counts, receive purchases and return supplier stock',publish:'Publish and unpublish',wallet:'Adjust customer balances and record supplier payments or refunds',returns:'Process refunds and exchanges'}

export function Team(){
  const [data,setData]=useState<Directory>()
  const [message,setMessage]=useState('')
  const [editing,setEditing]=useState<Member|null>()
  const [busy,setBusy]=useState(false)
  const [query,setQuery]=useState('')
  const [restrictions,restrict]=useState<string[]>([])
  const [role,setRole]=useState('inventory')
  async function run(op='list',args={}){
    setBusy(true);setMessage('')
    const result=await supabase.rpc('dury_team',{op,args})
    setBusy(false)
    if(result.error){
      if(result.error.code==='42501')setData(undefined)
      setMessage(result.error.code==='23505'?'An invitation already exists for this address.':result.error.code==='P0001'?result.error.message:'Could not access the team. Check permissions and retry.')
      return
    }
    setData(result.data)
    if(op!=='template'&&op!=='forget')setEditing(undefined)
    if(op!=='list')setMessage(op==='invite'?'Access reserved. Copy the invitation below and share it privately.':'Staff records updated.')
  }
  useEffect(()=>{const timer=setTimeout(()=>void run(),0);return ()=>clearTimeout(timer)},[])
  function change(m:Member,op:string){
    if(confirm(op.toUpperCase()+' staff access for '+m.email+'? This leaves the customer account and business history intact.'))void run(op,{id:m.user_id,revision:m.revision})
  }
  return <div className="team">
    <section className="desk-panel">
      <div className="desk-line"><h2>Team directory</h2>
        <button className="desk-primary" disabled={busy} onClick={()=>{setEditing(null);setRole('inventory');restrict([])}}>Invite employee</button>
      </div>
      <p aria-live="polite">{busy?'Updating…':message}</p>
      {!data&&!busy&&<button onClick={()=>void run()}>Retry</button>}
      {editing!==undefined&&<form key={editing?.user_id??'new'} onSubmit={e=>{
        e.preventDefault()
        const form=new FormData(e.currentTarget)
        const args={...Object.fromEntries(form),blocked:form.getAll('blocked'),id:editing?.user_id,revision:editing?.revision}
        if(confirm('Save '+role+' access for '+(editing?.email??form.get('email'))+'?'))void run(editing?'edit':'invite',args)
      }}>
        {data?.templates?.map(t=><div className="desk-actions" key={t.name}>
          <button type="button" className="desk-secondary" onClick={()=>{setRole(t.role);restrict(t.blocked)}}>Apply {t.name} · {t.role}</button>
          <button type="button" disabled={busy} onClick={()=>{if(confirm('Remove this template? Existing assignments are unchanged.'))void run('forget',{name:t.name})}}>Remove template</button>
        </div>)}
        <div className="team-fields">
          <label>Full name<input required name="name" maxLength={80} defaultValue={editing?.name}/></label>
          <label>Email<input required type="email" name="email" readOnly={!!editing} defaultValue={editing?.email}/></label>
          <label>Job title<input name="title" maxLength={60} defaultValue={editing?.title}/></label>
          <label>Base role<select name="role" value={role} onChange={e=>{setRole(e.target.value);restrict([])}}>
            <option value="inventory">Inventory</option><option value="cashier">Cashier</option><option value="manager">Manager</option>
          </select></label>
        </div>
        <p>{role==='manager'?'Catalog, customer, purchasing, reporting and register access. Only owners manage staff.':role==='inventory'?'View inventory and maintain stock counts.':'Sell and handle returns for own POS receipts.'}</p>
        <fieldset key={role}><legend>Disable specific actions</legend>
          {Object.entries(permissions).filter(([key])=>role==='manager'||key===(role==='inventory'?'count':'returns')).map(([key,label])=>
            <label key={key}><input type="checkbox" name="blocked" value={key} checked={restrictions.includes(key)} onChange={e=>restrict(e.target.checked?[...restrictions,key]:restrictions.filter(k=>k!==key))}/> {label}</label>)}
        </fieldset>
        <button type="button" className="desk-secondary" disabled={busy} onClick={()=>{
          const name=prompt('Save a reusable role template. This does not assign access. Template name:')?.trim()
          if(name)void run('template',{name,role,blocked:restrictions})
        }}>Save role template</button>
        {!editing&&<small>Access expires if unclaimed after seven days. The employee must sign in with this verified address. No email is sent automatically.</small>}
        <div className="desk-actions"><button className="desk-primary" disabled={busy}>{editing?'Save profile':'Reserve access'}</button>
          <button type="button" onClick={()=>setEditing(undefined)}>Cancel</button></div>
      </form>}
      {data?.members.map(m=><div className="desk-line desk-item" key={m.user_id}>
        <div><b>{m.name||m.email}</b><small>{m.name&&m.email} · {m.title||m.role} · {m.active?'Active':'Disabled'}</small></div>
        {m.role!=='owner'&&<div className="desk-actions">
          <button className="desk-secondary" onClick={()=>{setEditing(m);setRole(m.role);restrict(m.blocked);window.scrollTo(0,0)}}>Edit</button>
          <button disabled={busy} onClick={()=>change(m,m.active?'disable':'enable')}>{m.active?'Deactivate':'Reactivate'}</button>
          {!m.active&&<button disabled={busy} onClick={()=>change(m,'remove')}>Remove</button>}
        </div>}
      </div>)}
      <h2>Invitations</h2>
      {!data?.pending.length&&<small>No pending invitations</small>}
      {data?.pending.map(p=><div className="desk-line desk-item" key={p.email}>
        <div>{p.name} · {p.role}<small>{p.email} · Expires {dateTime(p.expires)}</small></div>
        <button className="desk-secondary" onClick={async()=>{
          const text='Sign in or create an account using '+p.email+' at '+location.origin+appPath(p.role==='cashier'?'/pos':'/admin')+' and verify your email before '+dateTime(p.expires)+' PKT.'
          try{await navigator.clipboard.writeText(text);setMessage('Invitation copied.')}catch{prompt('Copy invitation',text)}
        }}>Copy invitation</button>
        <button disabled={busy} onClick={()=>{if(confirm('Cancel invitation for '+p.email+'?'))void run('cancel',{email:p.email})}}>Cancel invite</button>
      </div>)}
    </section>
    <section className="desk-panel"><h2>Staff sessions</h2>
      <small>Last 100 sessions by activity. Revoking ends staff access for that session. A new sign-in is allowed for active staff.</small>
      {data?.sessions.map(s=><div key={s.id} className="desk-line desk-item">
        <div>{s.email}<small>First access {dateTime(s.started)} · Last seen {dateTime(s.seen)}</small></div>
        {s.revoked?'Revoked':s.current_session?'This session':<button disabled={busy} onClick={()=>{if(confirm('End staff access for this session?'))void run('revoke',{id:s.id})}}>Revoke</button>}
      </div>)}
    </section>
    <section className="desk-panel"><h2>Staff activity</h2>
      <input type="search" aria-label="Search activity" placeholder="Search latest 200 events" value={query} onChange={e=>setQuery(e.target.value)}/>
      {data?.events.filter(e=>[e.email,e.action,e.subject].join(' ').toLowerCase().includes(query.toLowerCase())).map(e=>
        <div key={e.id} className="desk-item">{e.action} {e.subject}<small>{e.email} · {dateTime(e.happened)}</small></div>)}
    </section>
  </div>
}
