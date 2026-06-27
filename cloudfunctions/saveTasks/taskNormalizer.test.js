const test = require('node:test')
const assert = require('node:assert/strict')

const { normalizeDateConfidence, normalizeStringList } = require('./taskNormalizer')

test('normalizes date confidence values for saved tasks', () => {
  assert.equal(normalizeDateConfidence('high'), 'high')
  assert.equal(normalizeDateConfidence('medium'), 'medium')
  assert.equal(normalizeDateConfidence('low'), 'low')
  assert.equal(normalizeDateConfidence('unknown'), 'low')
  assert.equal(normalizeDateConfidence(''), 'low')
})

test('normalizes string list fields for saved tasks', () => {
  assert.deepEqual(normalizeStringList(['提交方式', '截止时间']), ['提交方式', '截止时间'])
  assert.deepEqual(normalizeStringList('提交方式, 材料清单'), ['提交方式', '材料清单'])
  assert.deepEqual(normalizeStringList(['提交方式', '', '提交方式']), ['提交方式'])
  assert.deepEqual(normalizeStringList(''), [])
})
