const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
}
const limit = 5 * 1024 * 1024

function reply(status: number, body: object) {
  return Response.json(body, { status, headers })
}

async function validImage(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const matches = (...signature: number[]) => signature.every((b,i) => b === bytes[i])
  if (file.type === 'image/jpeg') return matches(255,216,255)
  if (file.type === 'image/png') return matches(137,80,78,71,13,10,26,10)
  if (file.type === 'image/webp') {
    return matches(82,73,70,70) && String.fromCharCode(...bytes.slice(8)) === 'WEBP'
  }
  return false
}

export async function uploadProductImage(req: Request, env: (name:string)=>string | undefined, send = fetch) {
  if (req.method === 'OPTIONS') return new Response(null, {status:204, headers})
  if (req.method !== 'POST') return reply(405, {error:'POST required'})
  const authorization = req.headers.get('authorization')
  if (!authorization?.startsWith('Bearer ')) return reply(401, {error:'Sign in required'})
  try {
    // PostgREST verifies the caller's JWT. The database looks up the current staff role.
    const check = await send(env('SUPABASE_URL') + '/rest/v1/rpc/dury_role', {
      method:'POST',
      headers:{authorization, apikey:env('SUPABASE_ANON_KEY')!, 'Content-Type':'application/json'},
      body:'{}',
    })
    if (!check.ok || !['owner','manager'].includes(await check.json())) {
      return reply(403,{error:'Manager access required'})
    }

    const key = env('CLOUDINARY_API_KEY')
    const secret = env('CLOUDINARY_API_SECRET')
    const cloud = env('CLOUDINARY_CLOUD_NAME')
    if (!key || !secret || !cloud) return reply(503,{error:'Media service is not configured'})
    if (Number(req.headers.get('content-length')) > limit + 65536) return reply(413,{error:'File too large'})
    const form = await req.formData().catch(()=>null)
    const file = form?.get('file')
    if (file instanceof File && file.size > limit) return reply(413,{error:'File too large'})
    if (!(file instanceof File) || !await validImage(file)) {
      return reply(400,{error:'Choose a JPEG, PNG or WebP up to 5 MB'})
    }

    const timestamp = String(Math.floor(Date.now()/1000))
    const publicId = 'dury/products/' + crypto.randomUUID()
    const params = 'overwrite=false&public_id=' + publicId + '&timestamp=' + timestamp
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(params + secret))
    const signature = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('')
    const body = new FormData()
    body.set('file',file,'garment')
    body.set('api_key',key)
    body.set('timestamp',timestamp)
    body.set('overwrite','false')
    body.set('public_id',publicId)
    body.set('signature',signature)
    const uploaded = await send('https://api.cloudinary.com/v1_1/' + encodeURIComponent(cloud) + '/image/upload',
      {method:'POST',body,signal:AbortSignal.timeout(45000)})
    if (!uploaded.ok) return reply(502,{error:'Cloudinary could not accept the image'})
    const result = await uploaded.json()
    if (result.public_id !== publicId || !Number.isInteger(result.version)) {
      return reply(502,{error:'Unexpected image response'})
    }
    const url = 'https://res.cloudinary.com/' + cloud + '/image/upload/f_auto,q_auto,w_1600,c_limit/v' + result.version + '/' + publicId
    return reply(200,{url})
  } catch {
    return reply(502,{error:'Could not reach the image service'})
  }
}
