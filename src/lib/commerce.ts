import { useRef, useState } from 'react'
import type { CartItem, Product } from '../types'
import { supabase } from './account'

export function option(product: Product, size:string, color:string) {
  return product.options?.find(v=>v.size===size && v.color===color)
}
export function available(product:Product,size:string,color:string) {
  return option(product,size,color)?.available ?? 0
}

interface Sale {
  channel:'web'|'pos'
  items:CartItem[]
  method:string
  total:number
  customer:object
  coupon?:string
  shipping?:string
  discount?:number
  tax?:number
  creditCode?:string
  cash?:number
  tender?:number
}

export function newTicket() {
  if (typeof crypto.randomUUID==='function') return crypto.randomUUID()
  const bytes=crypto.getRandomValues(new Uint8Array(16))
  bytes[6]=(bytes[6]&15)|64
  bytes[8]=(bytes[8]&63)|128
  return Array.from(bytes,(b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('')
}

export function useCheckout(queue?:string) {
  const pending=useRef(false)
  const attempt=useRef({body:'',ticket:''})
  const [saving,setSaving]=useState(false)
  async function submit(sale:Sale) {
    if (pending.current) return
    pending.current=true
    setSaving(true)
    try {
      const items=sale.items.map(i=>{
        const selected=option(i.product,i.selectedSize,i.selectedColor)
        if (!selected) throw new Error('This variant is unavailable. Remove the item and select it again.')
        return {id:selected.id,price:'unitPrice' in i ? i.unitPrice : i.product.price,quantity:i.quantity}
      })
      const payload={...sale,items}
      const body=JSON.stringify(payload)
      if (attempt.current.body!==body) attempt.current={body,ticket:newTicket()}
      const ticket=attempt.current.ticket
      if(sale.creditCode&&!navigator.onLine)throw Error('Store credit requires an online register.')
      const result=navigator.onLine ? await supabase.rpc('dury_checkout',{ticket,payload}) : null
      if(queue && !sale.creditCode && (!result || result.status===0)){
        if(!window.confirm('Offline. Queue a pending bill on this device? Stock and prices will be checked at sync.'))return
        localStorage.setItem(queue+ticket,JSON.stringify({ticket,payload}))
        attempt.current={body:'',ticket:''}
        return {id:ticket,reference:'PENDING-'+ticket.slice(0,8),createdAt:new Date().toISOString(),queued:true}
      }
      if(!result)throw Error('Reconnect before placing an order.')
      const {data,error}=result
      if (error) throw new Error(error.code==='P0001'?error.message:'Could not confirm the sale. Check the connection before retrying.')
      attempt.current={ticket:'',body:''}
      return {tracking:data.tracking,receipt:data.receipt,queued:false,id:ticket,reference:String(data.reference),createdAt:String(data.createdAt)}
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to complete checkout.')
    } finally {
      pending.current=false
      setSaving(false)
    }
  }
  return {saving,submit}
}
