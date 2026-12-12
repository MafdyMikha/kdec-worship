import test from 'node:test'
import assert from 'node:assert/strict'
import { safeAvatarUrl } from '../src/lib/avatarUrl.js'

const project = 'https://abc123.supabase.co'

test('only this project\'s storage URLs are used as avatars', () => {
  assert.equal(safeAvatarUrl(`${project}/storage/v1/object/public/avatars/u1.webp`, project), `${project}/storage/v1/object/public/avatars/u1.webp`)
  assert.equal(safeAvatarUrl('https://evil123.supabase.co/storage/v1/object/public/a.png', project), '')
  assert.equal(safeAvatarUrl(`${project}/rest/v1/profiles`, project), '')
  assert.equal(safeAvatarUrl('http://abc123.supabase.co/storage/v1/object/public/a.png', project), '')
  assert.equal(safeAvatarUrl('javascript:alert(1)', project), '')
  assert.equal(safeAvatarUrl('data:image/png;base64,AAAA', project), '')
  assert.equal(safeAvatarUrl('', project), '')
  assert.equal(safeAvatarUrl(`${project}/storage/v1/object/public/a.png`, ''), '')
})
