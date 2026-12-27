import test from 'node:test'
import assert from 'node:assert/strict'
import {adjustCount, loadProgress} from '../app/src/lib/storage.ts'

test('keep intact progress and recover from a damaged record', () => {
  const good = {count:2, lastAt:'2025-01-01T00:00:00Z'}
  let raw = JSON.stringify({good, broken:{...good, count:'2'}, missing:null})
  globalThis.localStorage = {getItem: () => raw, setItem: (_, v) => {raw = v}}
  assert.deepEqual(Object.keys(loadProgress()), ['good'])
  assert.equal(adjustCount('broken', 1).broken.count, 1)
  assert.equal(adjustCount('good', -3).good, undefined)
})
