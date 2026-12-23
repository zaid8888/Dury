import type {Order} from '../components/admin/Sales'
import {useEffect,useState} from 'react'
import {supabase} from './account'

export type Rate={country:string;city:string;standard:number;express:number}
export function useRates(enabled:boolean){
  const [rates,setRates]=useState<Rate[]>()
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    if(!enabled)return
    let active=true
    void supabase.rpc('dury_rates').then(({error,data})=>{if(active)setRates(error?[]:data)})
    return ()=>{active=false}
  },[enabled,attempt])
  return {rates,refresh:()=>{setRates(undefined);retry(n=>n+1)}}
}


export const refundDue=(o:Order)=>o.paid?Math.max(0,Math.min(o.refunded-(o.credit_at_payment??0),o.paid_amount??o.total)-(o.settled_refunds??0)):0
