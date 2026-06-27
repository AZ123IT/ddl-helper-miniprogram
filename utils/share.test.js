const test = require('node:test')
const assert = require('node:assert/strict')

const {
  buildShareMessage,
  buildSharePlanPayload,
  buildSharePreview,
  buildTaskSignature
} = require('./share')

const tasks = [
  {
    taskName: '提交 COMP9444 Assignment 1',
    deadline: '2026-06-20 23:59',
    dateConfidence: 'high',
    priority: 'medium',
    submitMethod: 'Moodle',
    materials: ['report.pdf', '代码', 'README'],
    evidenceText: 'COMP9444 Assignment 1 请于 2026年6月20日 23:59 前通过 Moodle 提交',
    warnings: []
  },
  {
    taskName: '提交报名表',
    deadline: '',
    dateConfidence: 'low',
    priority: 'high',
    submitMethod: '',
    materials: ['报名表', '学生证照片'],
    evidenceText: '',
    warnings: ['原通知中的时间表达不明确，需人工确认。']
  }
]

test('builds createSharedPlan payload from edited tasks only', () => {
  const payload = buildSharePlanPayload({
    parsed: {
      title: '原始标题',
      scenario: 'course_assignment',
      summary: '原始摘要'
    },
    tasks
  })

  assert.equal(payload.title, '原始标题')
  assert.equal(payload.sourceScenario, 'course_assignment')
  assert.equal(payload.summary, '原始摘要')
  assert.equal(payload.tasks.length, 2)
  assert.deepEqual(payload.tasks[0], tasks[0])
  assert.equal(Object.prototype.hasOwnProperty.call(payload, 'rawText'), false)
})

test('builds a compact share preview for result page', () => {
  const preview = buildSharePreview({
    shareId: 'sp_1234567890abcdef12345678',
    sharePath: '/pages/plan/plan?shareId=sp_1234567890abcdef12345678',
    payload: buildSharePlanPayload({ parsed: { title: '课程 DDL', scenario: 'course_assignment' }, tasks })
  })

  assert.equal(preview.shareId, 'sp_1234567890abcdef12345678')
  assert.equal(preview.title, '课程 DDL')
  assert.equal(preview.taskCountLabel, '2 个 DDL')
  assert.equal(preview.nearestDeadline, '2026-06-20 23:59')
  assert.deepEqual(preview.mainMaterials, ['report.pdf', '代码', 'README', '报名表', '学生证照片'])
  assert.equal(preview.warningCount, 1)
  assert.equal(preview.warningCountLabel, '1 项需确认')
  assert.equal(preview.branding, '由 DDL 小助手整理')
})

test('builds share message only when shareId exists', () => {
  assert.deepEqual(
    buildShareMessage({ shareId: 'sp_1234567890abcdef12345678', title: '课程 DDL' }),
    {
      title: '课程 DDL',
      path: '/pages/plan/plan?shareId=sp_1234567890abcdef12345678'
    }
  )

  assert.deepEqual(
    buildShareMessage({ shareId: '', title: '' }),
    {
      title: '请先生成分享卡',
      path: '/pages/index/index'
    }
  )
})

test('task signature changes after edited task content changes', () => {
  const before = buildTaskSignature(tasks)
  const after = buildTaskSignature([
    { ...tasks[0], materials: ['report.pdf', '代码', 'README', '截图'] },
    tasks[1]
  ])

  assert.notEqual(before, after)
  assert.equal(before, buildTaskSignature(tasks))
})
