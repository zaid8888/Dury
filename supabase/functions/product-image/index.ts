import { uploadProductImage } from './upload.ts'

Deno.serve((request) => uploadProductImage(request, name => Deno.env.get(name)))
