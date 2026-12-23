import { useEffect, useState } from 'react'
import { createDuryClient } from './supabase'

export const supabase = createDuryClient()
type Role = 'owner' | 'manager' | 'inventory' | 'cashier'
interface Account {
  blocked?:string[]
  id?: string
  email?: string
  role?: Role
  loading?: boolean
  error?: string
}

export function useAccount() {
  const [account, setAccount] = useState<Account>({loading: true})
  useEffect(() => {
    let version = 0
    let userId: string | undefined
    function refresh() {
      const request = ++version
      if (!userId) return
      if(!navigator.onLine){
        const verified=sessionStorage.getItem('dury_pos_verified')===userId
        setAccount(current=>({...current,loading:false,role:verified?'cashier':undefined,blocked:['returns']}))
        return
      }
      void supabase.rpc('dury_role').then(async ({data, error}) => {
        const profile=data?await supabase.rpc('dury_team',{op:'me'}):null
        if (request !== version) return
        if(!error && ['owner','manager','cashier'].includes(data))sessionStorage.setItem('dury_pos_verified',userId!)
        else sessionStorage.removeItem('dury_pos_verified')
        setAccount(current => ({...current, loading:false, blocked:profile?.data?.blocked??[], role: error ? undefined : data,
          error: error ? 'Account access could not be verified. Please retry.' : undefined}))
      })
    }
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      version++
      const user = session?.user
      if (!user || user.id !== userId) {
        setAccount(user ? {id:user.id, email:user.email, loading:true} : {})
      }
      if(!user)sessionStorage.removeItem('dury_pos_verified')
      userId = user?.id
      if (userId) queueMicrotask(refresh)
      if (_event==='PASSWORD_RECOVERY') window.dispatchEvent(new Event('dury:recovery'))
    })
    window.addEventListener('online',refresh)
    window.addEventListener('focus',refresh)
    const timer = window.setInterval(refresh,60000)
    return () => {
      version++
      userId = undefined
      window.clearInterval(timer)
      window.removeEventListener('online',refresh)
      window.removeEventListener('focus',refresh)
      data.subscription.unsubscribe()
    }
  }, [])
  return {...account, canManage:account.role==='manager' || account.role==='owner',
    canAdmin:!!account.role && account.role!=='cashier',
    canSell:!!account.role && account.role!=='inventory'}
}

export async function signOut() {
  const {error} = await supabase.auth.signOut({scope:'local'})
  if (error) window.alert('Sign-out failed. Check the connection and retry before leaving this device.')
}
