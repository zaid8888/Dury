// Public browser settings for the DURY custom domain. Deployments can override
// the pair together. A preview or local build must supply its own configuration.
export function storefrontConfig(hostname: string, url?: string, key?: string) {
  if (!url && !key && (hostname === 'www.dury.store' || hostname === 'dury.store')) {
    return {
      url: 'https://tsnpnsonpwdilwgtyaxj.supabase.co',
      key: 'sb_publishable_RrmVJnWrriRf7yZheNYvmA_DeSoVRUD',
    }
  }
  if (!url || !key?.startsWith('sb_publishable_')) {
    throw new Error('Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY together')
  }
  return {url, key}
}
