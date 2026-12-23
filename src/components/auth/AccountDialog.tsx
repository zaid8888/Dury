import {appPath} from '../../lib/paths'
import {Factor} from './Factor'
import {CustomerArea} from './CustomerArea'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { signOut, supabase, type useAccount } from '../../lib/account'

interface Props {
  recovery:boolean
  account: ReturnType<typeof useAccount>
  target: 'admin' | 'pos' | null
  onClose: () => void
  onNavigate: (tab: 'admin' | 'pos') => void
}

export function AccountDialog({recovery,account, target, onClose, onNavigate}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const credentials = {email:String(form.get('email')).trim(), password:String(form.get('password'))}
    setBusy(true)
    setMessage('')
    try {
      if (register) {
        const {data,error} = await supabase.auth.signUp({...credentials,
          options:{emailRedirectTo: window.location.origin+appPath('/')}})
        if (error) throw error
        if (!data.session) {
          setRegister(false)
          setMessage('Check your email to confirm registration, then sign in here.')
        }
      } else {
        const {error} = await supabase.auth.signInWithPassword(credentials)
        if (error) throw error
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to connect. Please retry.')
    } finally {
      setBusy(false)
    }
  }

  return <dialog ref={dialog} className="account-dialog" onCancel={onClose} aria-labelledby="account-title">
    <button aria-label="Close" style={{float:'right'}} onClick={onClose}><X /></button>
    <h2 id="account-title">{account.id ? 'Your account' : register ? 'Create account' : target==='admin'?'Boutique admin sign-in':target==='pos'?'Register sign-in':'Sign in'}</h2>
    {account.loading ? <p>Checking access…</p> : account.id ? <>
      <p>{account.email}</p>
      <p>{account.error || (account.role ? 'Staff · ' + account.role : 'Customer account')}</p>
      {((target==='admin' && !account.canAdmin) || (target==='pos' && !account.canSell)) &&
        <p role="alert">This account does not have access to that area.</p>}
      {account.canAdmin && <button className="btn-primary" onClick={()=>onNavigate('admin')}>Manage inventory</button>}
      {account.canSell && <button className="btn-secondary" onClick={()=>onNavigate('pos')}>Open POS</button>}
      {!account.role&&<details open={!!target}><summary>Two-step verification</summary><Factor/></details>}
      {account.role&&<details><summary>Account security</summary><Factor enroll/></details>}
      <CustomerArea recovery={recovery}/>
      <button className="btn-ghost" onClick={signOut}>Sign out</button>
    </> : <form onSubmit={submit}>
      {target && <p>Staff access requires a verified account with an assigned role.</p>}
      <label>Email<input required type="email" name="email" autoComplete="username" /></label>
      <label>Password<input required type="password" name="password" minLength={register ? 8 : undefined}
        autoComplete={register ? 'new-password' : 'current-password'} /></label>
      {!register && <button type="button" disabled={busy} className="btn-ghost" onClick={async e=>{
        const email=String(new FormData(e.currentTarget.form!).get('email')).trim()
        if(!email)return setMessage('Enter your email first.')
        setBusy(true)
        const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+appPath('/')})
        setMessage(error?.message??'Check your inbox for a password reset link.')
        setBusy(false)
      }}>Forgot password?</button>}
      <p role="status">{message}</p>
      <button disabled={busy} className="btn-primary">{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
      <button disabled={busy} type="button" className="btn-ghost" onClick={()=>{setRegister(!register);setMessage('')}}>
        {register ? 'Already registered? Sign in' : 'Create account'}
      </button>
    </form>}
  </dialog>
}
