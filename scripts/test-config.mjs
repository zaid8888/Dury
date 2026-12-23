import assert from 'node:assert/strict'
import {storefrontConfig} from '../src/lib/storefrontConfig.ts'

const primary = storefrontConfig('www.dury.store')
assert.match(primary.url, /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/)
assert.match(primary.key, /^sb_publishable_[A-Za-z0-9_-]+$/)
assert.deepEqual(storefrontConfig('dury.store'), primary)
for (const host of ['', 'localhost', 'dury.store.example.org', 'preview.dury.store', 'example.vercel.app']) {
  assert.throws(() => storefrontConfig(host))
}
const url = 'https://test.supabase.co'
const key = 'sb_publishable_example'
assert.deepEqual(storefrontConfig('www.dury.store', url, key), {url, key})
assert.throws(() => storefrontConfig('www.dury.store', url))
assert.throws(() => storefrontConfig('dury.store', undefined, key))
assert.throws(() => storefrontConfig('dury.store', url, 'invalid'))
console.log('Custom domain, explicit settings and preview isolation passed')
