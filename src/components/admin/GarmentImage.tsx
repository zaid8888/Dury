import {appPath} from '../../lib/paths'
import { useState } from 'react'
import { supabase } from '../../lib/account'

interface Props {
  label: string
  url: string
  disabled: boolean
  onChange: (url:string)=>void
  onUploading: (pending:boolean)=>void
  optional?: boolean
}

export function GarmentImage({label,url,disabled,onChange,onUploading,optional}:Props) {
  const [message,setMessage] = useState('')
  async function upload(file:File) {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5*1024*1024 || !file.size) {
      setMessage('Choose a JPEG, PNG or WebP up to 5 MB.')
      return
    }
    onUploading(true)
    setMessage('Uploading…')
    try {
      const body = new FormData()
      body.set('file',file)
      const {data,error} = await supabase.functions.invoke('product-image',{body})
      if (error || !data?.url) {
        const details = await error?.context?.json?.().catch(()=>null)
        setMessage(details?.error || 'Upload failed. Check your connection and try again.')
        return
      }
      onChange(data.url)
      setMessage('Uploaded. Save the draft to apply this photo.')
    } catch {
      setMessage('Upload failed. Try again.')
    } finally {
      onUploading(false)
    }
  }

  return <div className="garment-image">
    {url && <img src={appPath(url)} alt={label + ' preview'} referrerPolicy="no-referrer" />}
    <div>
      <label>{label}
        <input type="file" disabled={disabled} accept="image/jpeg,image/png,image/webp" onChange={event=>{
          const file = event.target.files?.[0]
          event.target.value=''
          if (file) void upload(file)
        }}/>
      </label>
      <small role="status">{message || 'JPEG, PNG or WebP · Up to 5 MB'}</small>
      {optional && url && <button type="button" disabled={disabled} onClick={()=>{onChange('');setMessage('')}}>Remove from draft</button>}
    </div>
  </div>
}
