import { createClient } from '@supabase/supabase-js'

export function createDuryClient() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key?.startsWith('sb_publishable_')) {
    throw new Error('Configure the Supabase URL and publishable key in .env.local')
  }
  return createClient(url, key)
}
