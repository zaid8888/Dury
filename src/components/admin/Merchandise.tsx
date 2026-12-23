import {appPath} from '../../lib/paths'
import {useEffect,useState,useRef} from 'react'
import {tools} from '../../lib/tools'
import {GarmentImage} from './GarmentImage'
import type {StockRow, Variant} from './inventory'

export type Library={categories:Record<string,string>;collections:string[];media:string[]}
export function Barcode({code}:{code:string}){
  const ref=useRef<SVGSVGElement>(null)
  useEffect(()=>{
    let disposed=false
    if(/^[ -~]+$/.test(code))void import('jsbarcode').then(({default:draw})=>{
      if(!disposed && ref.current) draw(ref.current,code,{format:'CODE128',height:36,width:1.5,fontSize:13,margin:4})
    })
    return ()=>{disposed=true}
  },[code])
  return <svg ref={ref} key={code} aria-label={code}/>
}

export function Merchandising({rows,library,refresh}:{rows:StockRow[];library:Library;refresh:()=>Promise<void>}){
  const [selected,setSelected]=useState('')
  const [variants,setVariants]=useState<Variant[]>([])
  const [revision,setRevision]=useState(0)
  const [ids,setIds]=useState<string[]>([])
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [price,setPrice]=useState('')
  const [category,setCategory]=useState('')
  const [collection,setCollection]=useState('')
  const [sheet,setSheet]=useState<object[]>([])
  const product=rows.find(p=>p.id===selected)
  const draft=product?.status==='draft'
  async function run(op:string,args:object){
    if(busy)return
    setBusy(true);setNotice('')
    try {
      await tools(op,args)
      setNotice('Saved successfully')
      setIds([]);setSheet([]);setSelected('');setVariants([])
      await refresh()
    } catch(e){setNotice((e as Error).message)}
    finally{setBusy(false)}
  }
  function group(kind:'category'|'collection',old?:string){
    const name=prompt('Enter '+kind+' name',old ? library.categories[old] || old : '')?.trim()
    if(name) void run(kind,{name,...(kind==='category'?{id:old}:{old})})
  }
  async function preview(file:File){
    setSheet([]);setNotice('')
    try{
      const {readSheet}=await import('read-excel-file/browser')
      const [headers,...lines]=await readSheet(file)
      if(headers.map(h=>String(h).trim().toLowerCase()).join(',')!=='sku,name,price,stock,category,collection,image,size,color,hex' || lines.length>500)throw Error('Use the displayed columns and up to 500 rows.')
      const result=lines.map((row,i)=>{
        const [sku,name,price,stock,label,collection,image,size,color,hex]=row.map(x=>String(x??'').trim())
        const category=Object.keys(library.categories).find(k=>library.categories[k]===label)
        if(row.length!==10 || !row.every(x=>String(x??'').trim()) || !category || !/^#[a-f0-9]{6}$/i.test(hex)
          || !/^(https:\/\/|\/images\/)/.test(image) || !Number.isInteger(+price)||+price<=0||!Number.isInteger(+stock)||+stock<0)throw Error('Check spreadsheet row '+(i+2))
        return {sku,name,price:+price,stock:+stock,category,collection,images:[image],sizes:[size],colors:[{name:color,hex}],
          subtitle:'',description:'',fabric:'',care:'',craftsmanship:'',featured:false}
      })
      setSheet(result)
    }catch(e){setNotice((e as Error).message)}
  }
  return <section className="desk-panel merchandise">
    <p role="status">{notice}</p>
    <h2>Categories &amp; collections</h2>
    <div className="desk-tools">
      <button className="desk-primary" onClick={()=>group('category')}>New category</button>
      {Object.entries(library.categories).map(([id,name])=><button key={id} title="Rename" onClick={()=>group('category',id)}>{name} ↗</button>)}
    </div>
    <div className="desk-tools">
      <button className="desk-primary" onClick={()=>group('collection')}>New collection</button>
      {library.collections.map(name=><button key={name} title="Rename" onClick={()=>group('collection',name)}>{name} ↗</button>)}
    </div>
    <h2>Variant prices &amp; labels</h2>
    <div className="desk-tools">
      <select value={selected} aria-label="Select garment" onChange={e=>{
        const p=rows.find(r=>r.id===e.target.value)
        setSelected(e.target.value);setVariants(p?.variants??[]);setRevision(p?.revision??0)
      }}><option value="">Choose a garment</option>{rows.map(p=><option key={p.id} value={p.id}>{p.sku} · {p.name}</option>)}</select>
      {product && <button className="desk-secondary" onClick={()=>window.print()}>Print labels</button>}
      {draft && <><button onClick={()=>setVariants(variants.map((v,i)=>({...v,sku:v.sku||product.sku+'-'+(i+1)})))}>Generate missing SKUs</button>
        <button className="desk-primary" disabled={busy} onClick={()=>run('variants',{id:selected,revision,rows:variants})}>Save variants</button></>}
    </div>
    {product && <>
      <p>{draft?'Blank prices inherit the garment price. Save generated SKUs before scanning.':'Unpublish before changing variants.'}</p>
      <div className="desk-scroll"><table><thead><tr><th>Variant</th><th>SKU</th><th>Price (PKR)</th><th>Image</th><th>Code 128</th></tr></thead>
        <tbody>{variants.map((v,i)=>{
          const update=(patch:Partial<Variant>)=>setVariants(variants.map((x,j)=>j===i?{...x,...patch}:x))
          return <tr key={v.id}><td>{v.color} / {v.size}</td>
            <td><input disabled={!draft} value={v.sku??''} onChange={e=>update({sku:e.target.value.toUpperCase()})}/></td>
            <td><input disabled={!draft} type="number" min={1} placeholder={String(product.price)} value={v.price??''} onChange={e=>update({price:e.target.value?Number(e.target.value):null})}/></td>
            <td><select disabled={!draft} value={v.photo??''} onChange={e=>update({photo:e.target.value})}>
              <option value="">Default</option>{library.media.map((url,n)=><option key={url} value={url}>Photo {n+1}</option>)}</select>
              <img width="40" src={appPath(v.photo||product.images[0])} alt={v.color}/></td>
            <td>{v.sku && <Barcode code={v.sku}/>}</td></tr>
        })}</tbody></table></div>
      <div className="print-labels">{variants.filter(v=>v.sku).map(v=><div key={v.id}>DURY · {product.name} · {v.size} / {v.color} · Rs. {v.price??product.price}<br/><Barcode code={v.sku!}/></div>)}</div>
    </>}
    <h2>Media library</h2>
    <GarmentImage label="Add photo to library" url="" disabled={busy} onUploading={setBusy} onChange={url=>void run('media',{url})}/>
    <div className="media-grid">{library.media.map((url,i)=><button key={url} onClick={()=>navigator.clipboard.writeText(url).then(()=>setNotice('Image link copied'))}>
      <img src={appPath(url)} loading="lazy" alt=""/>Copy #{i+1}</button>)}</div>
    <h2>Bulk edit drafts</h2>
    <div className="draft-list">{rows.filter(p=>p.status==='draft').map(p=><label key={p.id}>
      <input type="checkbox" checked={ids.includes(p.id)} onChange={e=>setIds(e.target.checked?[...ids,p.id]:ids.filter(x=>x!==p.id))}/> {p.sku} · {p.name}
    </label>)}</div>
    <div className="desk-tools">
      <input placeholder="Base price (PKR)" type="number" min={1} value={price} onChange={e=>setPrice(e.target.value)}/>
      <select value={category} onChange={e=>setCategory(e.target.value)}><option value="">Keep category</option>{Object.entries(library.categories).map(([id,n])=><option key={id} value={id}>{n}</option>)}</select>
      <select value={collection} onChange={e=>setCollection(e.target.value)}><option value="">Keep collection</option>{library.collections.map(n=><option key={n}>{n}</option>)}</select>
      <button className="desk-primary" disabled={busy||!ids.length||!(price||collection||category)} onClick={()=>{
        if(confirm('Update '+ids.length+' drafts?'))void run('batch',{rows:rows.filter(p=>ids.includes(p.id)).map(p=>({id:p.id,revision:p.revision,price:price||undefined,category:category||undefined,collection:collection||undefined}))})
      }}>Update {ids.length} drafts</button>
    </div>
    <h2>Import Excel drafts</h2>
    <p>One row per new garment with a single initial variant. First sheet headers in order</p>
    <code>sku, name, price, stock, category, collection, image, size, color, hex</code>
    <p>Use an existing category name, HTTPS image URL and a color such as #F5F0E8. Stock starts unallocated.</p>
    <input type="file" accept=".xlsx" onChange={e=>{const f=e.target.files?.[0];if(f)void preview(f)}}/>
    {!!sheet.length && <><pre>{JSON.stringify(sheet[0],null,2)}</pre><button className="desk-primary" disabled={busy} onClick={()=>run('batch',{rows:sheet})}>Import {sheet.length} drafts</button></>}
    <p role="status">{notice}</p>
  </section>
}
