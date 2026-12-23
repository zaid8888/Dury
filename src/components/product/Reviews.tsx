import {useEffect,useState} from 'react'
import {marketing,type Review} from '../../lib/marketing'

export function Reviews({product}:{product:string}){
  const [reviews,setReviews]=useState<Review[]>([])
  useEffect(()=>{
    let active=true
    marketing<Review[]>('reviews',{product}).then(d=>{if(active&&Array.isArray(d))setReviews(d)}).catch(()=>{})
    return ()=>{active=false}
  },[product])
  if(!reviews.length)return null
  return <details style={{margin:'1rem 0',overflowWrap:'anywhere'}}>
    <summary>★ {(reviews.reduce((sum,r)=>sum+r.stars,0)/reviews.length).toFixed(1)} / 5 · Verified reviews ({reviews.length})</summary>
    {reviews.map((r,i)=><p key={i} style={{marginTop:'1rem'}}><strong>{'★'.repeat(r.stars)}</strong> {r.body}</p>)}
  </details>
}
