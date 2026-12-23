import {supabase} from './account'
export async function tools(op:string,args:object={}){
  const {data,error}=await supabase.rpc('dury_tools',{op,args})
  if(error)throw new Error(error.code==='23505'?'Duplicate SKU or name.':error.code==='P0001'?error.message:'Check values, access and connection.')
  return data
}
