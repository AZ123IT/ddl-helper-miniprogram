const test = require('node:test')
const assert = require('node:assert/strict')

const {
  buildImportedTasks,
  buildImportLockId,
  hasAlreadyImported,
  isDuplicateKeyError
} = require('./importNormalizer')

const serverDate = () => 'SERVER_DATE'

test('builds imported tasks with Stage 1 fields and shared plan metadata', () => {
  const plan = {
    shareId: 'sp_1234567890abcdef12345678',
    title: 'COMP9444 Assignment 1',
    sourceScenario: 'course_assignment',
    tasksSnapshot: [
      {
        taskName: '提交 COMP9444 Assignment 1',
        deadline: '2026-06-20 23:59',
        dateConfidence: 'high',
        priority: 'medium',
        materials: ['report.pdf', '代码'],
        submissionMethod: 'Moodle',
        evidenceText: 'COMP9444 Assignment 1 请于 2026年6月20日 23:59 前通过 Moodle 提交',
        warnings: [],
        originalIndex: 0
      },
      {
        taskName: '提交报名表',
        deadline: '',
        dateConfidence: 'low',
        priority: 'high',
        materials: ['报名表'],
        submissionMethod: '',
        evidenceText: '',
        warnings: ['原通知中的时间表达不明确，需人工确认。'],
        originalIndex: 1
      }
    ]
  }

  const tasks = buildImportedTasks(plan, 'openid-1', serverDate)

  assert.equal(tasks.length, 2)
  assert.deepEqual(tasks[0], {
    _openid: 'openid-1',
    importId: '',
    title: '提交 COMP9444 Assignment 1',
    deadline: '2026-06-20 23:59',
    dateConfidence: 'high',
    submitMethod: 'Moodle',
    missingFields: [],
    materials: ['report.pdf', '代码'],
    priority: 'medium',
    scenario: 'course_assignment',
    status: 'todo',
    evidenceText: 'COMP9444 Assignment 1 请于 2026年6月20日 23:59 前通过 Moodle 提交',
    warnings: [],
    sourceShareId: 'sp_1234567890abcdef12345678',
    sourcePlanTitle: 'COMP9444 Assignment 1',
    importedAt: 'SERVER_DATE',
    importedFromSharedPlan: true,
    createdAt: 'SERVER_DATE',
    updatedAt: 'SERVER_DATE'
  })
  assert.equal(tasks[1].dateConfidence, 'low')
  assert.deepEqual(tasks[1].warnings, ['原通知中的时间表达不明确，需人工确认。'])
})

test('detects duplicate import query results', () => {
  assert.equal(hasAlreadyImported({ data: [] }), false)
  assert.equal(hasAlreadyImported({ data: [{ _id: 'task-1' }] }), true)
  assert.equal(hasAlreadyImported({}), false)
})

test('builds a deterministic import lock id per user and share', () => {
  assert.equal(buildImportLockId('openid-a', 'sp_123'), 'openid-a_sp_123')
  assert.equal(buildImportLockId(' openid-a ', ' sp_123 '), 'openid-a_sp_123')
  assert.notEqual(buildImportLockId('openid-a', 'sp_123'), buildImportLockId('openid-b', 'sp_123'))
})

test('recognizes duplicate key errors from the cloud database', () => {
  assert.equal(isDuplicateKeyError({ errMsg: 'multiple write errors: E11000 duplicate key error collection' }), true)
  assert.equal(isDuplicateKeyError(new Error('Duplicate key: _id')), true)
  assert.equal(isDuplicateKeyError(new Error('network timeout')), false)
  assert.equal(isDuplicateKeyError(null), false)
})
