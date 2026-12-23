import { createClient } from '@supabase/supabase-js'
import { storefrontConfig } from './storefrontConfig'

export function createDuryClient() {
  const {url, key} = storefrontConfig(
    import.meta.env.PROD ? window.location.hostname : '',
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  )
  return createClient(url, key)
}
