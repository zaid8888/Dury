import {supabase} from './account'

export interface Config {heading:string;footer:string;tax:number|null;paper:58|80;cashier_limit:number;limit:number}
export const defaultConfig:Config={heading:'DURY',footer:'Thank you for shopping with us',tax:null,paper:80,cashier_limit:15,limit:15}

export async function finance<T>(op:string,args:object={}):Promise<T>{
  const {data,error}=await supabase.rpc('dury_finance',{op,args})
  if(error)throw Error(error.code==='P0001'?error.message:error.code==='23505'?'Already recorded. Refresh to verify.':'Check the values, connection and permissions.')
  return data
}
