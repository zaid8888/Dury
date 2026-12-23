import {useState} from 'react'
import {supabase} from '../../lib/account'

export function Factor({enroll=false}:{enroll?:boolean}){
  const [factor,setFactor]=useState('')
  const [qr,setQr]=useState('')
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  async function run(code?:string){
    setBusy(true);setStatus('')
    try{
      const api=supabase.auth.mfa
      if(code){
        const {error}=await api.challengeAndVerify({factorId:factor,code})
        if(error)throw error
        location.reload()
        return
      }
      const {data,error}=await api.listFactors()
      if(error)throw error
      if(data.totp.length){
        if(enroll)setStatus('Two-step verification is enabled.')
        else setFactor(data.totp[0].id)
      }else if(enroll){
        const result=await api.enroll({factorType:'totp',issuer:'DURY'})
        if(result.error)throw result.error
        setQr(result.data.totp.qr_code)
        setFactor(result.data.id)
      }else setStatus('No verified authenticator on this account.')
    }catch(e){setStatus((e as Error).message)}
    finally{setBusy(false)}
  }
  return <div>
    {enroll&&<><h3>Two-step verification</h3><p>Keep access to your authenticator. Once activated, staff tools require a code at sign-in.</p></>}
    {!factor?<button disabled={busy} className="btn-secondary" onClick={()=>void run()}>{enroll?'Set up or check authenticator':'Verify authenticator code'}</button>:
      <form onSubmit={e=>{e.preventDefault();void run(String(new FormData(e.currentTarget).get('code')))}}>
        {qr&&<img src={qr} alt="Scan with your authenticator" width={200}/>}
        <label>Six-digit code<input name="code" autoComplete="one-time-code" required inputMode="numeric" pattern="[0-9]{6}"/></label>
        <button disabled={busy} className="btn-secondary">Verify code</button>
      </form>}
    <p role="status">{status}</p>
  </div>
}
