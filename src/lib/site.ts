import {createContext,useContext} from 'react'
import {supabase} from './account'

export const fields={
  banner:'Announcement',heading:'Hero heading',intro:'Introduction',image:'Hero image · /images/ or Cloudinary URL',cta:'Collection button',
  collection:'Featured collection',home:'Home',shop:'Shop',collections:'Collections',story:'Our Story',journal:'Journal',
  about:'About the boutique',shipping:'Shipping',returns:'Returns',privacy:'Privacy',terms:'Terms',faq:'FAQ',contact:'Contact',title:'Page title',description:'Search description'
}
export type Copy=Partial<Record<keyof typeof fields,string>>&{stories?:{title:string;body:string}[];paused?:boolean}
export type Site={draft:Copy;live:Copy;revision:number;published:string|null;previous:Copy|null;pending_limit:number;paused:boolean}
export const Content=createContext<Copy>({})
export const useContent=()=>useContext(Content)
export async function site<T=Site>(op:string,args:object={}):Promise<T>{
  const {data,error}=await supabase.rpc('dury_site',{op,args})
  if(error)throw Error(error.message)
  return data
}
