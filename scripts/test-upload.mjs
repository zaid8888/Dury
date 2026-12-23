import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { uploadProductImage } from '../supabase/functions/product-image/upload.ts'

const env = name => ({
  SUPABASE_URL:'https://mock.invalid',
  SUPABASE_ANON_KEY:'public',
  CLOUDINARY_API_KEY:'test',
  CLOUDINARY_API_SECRET:'example-secret',
  CLOUDINARY_CLOUD_NAME:'example'
})[name]

async function test(role,bytes,status) {
  const body = new FormData()
  body.set('file',new Blob([bytes],{type:'image/jpeg'}),'photo.jpg')
  const headers = role ? {authorization:'Bearer token'} : {}
  const request = new Request('https://mock.invalid',{method:'POST',headers,body})
  let uploads = 0
  const response = await uploadProductImage(request,env,async(url,options)=>{
    if (url.endsWith('/dury_role')) {
      assert.equal(options.headers.authorization,'Bearer token')
      return Response.json(role)
    }
    uploads++
    assert.equal(url,'https://api.cloudinary.com/v1_1/example/image/upload')
    const data = options.body
    const public_id = data.get('public_id')
    const signature = createHash('sha256').update('overwrite=false&public_id='+public_id+
      '&timestamp='+data.get('timestamp')+'example-secret').digest('hex')
    assert.equal(data.get('signature'),signature)
    return Response.json({public_id,version:100})
  })
  assert.equal(response.status,status)
  assert.equal(uploads,status===200 ? 1 : 0)
  if (status===200) assert.match((await response.json()).url,/^https:\/\/res\.cloudinary\.com\/example\/image\/upload\/.*\/dury\/products\//)
}

const photo=readFileSync('public/images/products/hero-raw-silk.jpg')
await test(null,photo,401)
for (const role of ['customer','cashier','inventory']) await test(role,photo,403)
await test('manager','invalid',400)
await test('manager',new Uint8Array(6*1024*1024),413)
for (const role of ['owner','manager']) await test(role,photo,200)
console.log('Upload roles, file validation and signed requests passed')
