import type { Product } from '../../types'

export type Draft = Product & { revision: number; status: 'draft' | 'active' | 'archived' }
export interface Variant {
  id: string
  productId: string
  size: string
  color: string
  onHand: number
  reserved: number
  counted: boolean
  sku?:string|null
  photo?:string|null
  price?:number|null
}
export interface Movement {
  id: string
  productId: string
  variantId: string | null
  time: string
  reason: string
  actor: string | null
  reservedDelta: number
  delta: number
}
export interface Inventory {
  products: Draft[]
  variants: Variant[]
  movements: Movement[]
}

export function stockRows(snapshot: Inventory) {
  return snapshot.products.map(p => {
    const variants = snapshot.variants.filter(v => v.productId === p.id)
    const total = variants.reduce((n,v) => n + v.onHand,p.stock)
    const reserved = variants.reduce((n,v) => n + v.reserved,0)
    const retailValue=variants.reduce((n,v)=>n+v.onHand*(v.price??p.price),p.stock*p.price)
    return { ...p, retailValue, variants, total, reserved, assigned:total-p.stock, available:total-p.stock-reserved }
  })
}
export type StockRow = ReturnType<typeof stockRows>[number]
export type CountRequest = {
  product: string
  expected_revision: number
  operation: 'allocate' | 'recount'
  counts: Record<string,number>
  note: string
}
export const dateTime = (time:string) => new Date(time).toLocaleString('en-GB',{
  day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',year:'numeric',timeZone:'Asia/Karachi'
})
