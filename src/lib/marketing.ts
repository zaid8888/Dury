import {supabase} from './account'

export async function marketing<T=unknown>(op:string,args:object={}):Promise<T>{
  const {data,error}=await supabase.rpc('dury_marketing',{op,args})
  if(error)throw Error(error.code==='P0001'?error.message:error.code==='23505'?'This code is already in use.':'Could not save or load data. Check your connection and permissions.')
  return data
}

export type Member={email:string;tier:string;points:number;credit:number;spend:number;purchases:number;abandoned:boolean;opted:boolean;owed:number}
export type Review={stars:number;body:string}
