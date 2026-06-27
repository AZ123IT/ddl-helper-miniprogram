const test = require('node:test')
const assert = require('node:assert/strict')

const {
  buildSharePath,
  generateShareId,
  normalizeSharedPlanInput,
  normalizeTasksSnapshot
} = require('./planNormalizer')

test('generates non-guessable share ids with a stable path format', () => {
  const shareId = generateShareId()

  assert.match(shareId, /^sp_[a-f0-9]{24}$/)
  assert.equal(buildSharePath(shareId), `/pages/plan/plan?shareId=${shareId}`)
})

test('normalizes a shared plan without raw pasted text', () => {
  const plan = normalizeSharedPlanInput({
    title: 'COMP9444 Assignment 1',
    sourceScenario: 'course_assignment',
    summary: '提交 COMP9444 Assignment 1',
    rawText: 'should not be stored',
    tasks: [
      {
        taskName: '提交 COMP9444 Assignment 1',
        deadline: '2026-06-20 23:59',
        dateConfidence: 'high',
        priority: 'medium',
        materials: ['report.pdf', '代码', 'README', '代码'],
        submitMethod: 'Moodle',
        evidenceText: 'COMP9444 Assignment 1 请于 2026年6月20日 23:59 前通过 Moodle 提交',
        warnings: []
      },
      {
        taskName: '提交报名表',
        deadline: '',
        dateConfidence: 'low',
        priority: 'high',
        materials: '报名表、学生证照片',
        submissionMethod: '',
        evidenceText: '本周五前提交报名表和学生证照片',
        warnings: ['原通知中的时间表达不明确，需人工确认。']
      }
    ]
  })

  assert.equal(plan.title, 'COMP9444 Assignment 1')
  assert.equal(plan.sourceScenario, 'course_assignment')
  assert.equal(plan.taskCount, 2)
  assert.equal(plan.nearestDeadline, '2026-06-20 23:59')
  assert.deepEqual(plan.requiredMaterials, ['report.pdf', '代码', 'README', '报名表', '学生证照片'])
  assert.equal(plan.warningCount, 1)
  assert.equal(plan.shareCount, 0)
  assert.equal(plan.openCount, 0)
  assert.equal(plan.importCount, 0)
  assert.equal(Object.prototype.hasOwnProperty.call(plan, 'rawText'), false)

  assert.deepEqual(plan.tasksSnapshot[0], {
    taskName: '提交 COMP9444 Assignment 1',
    deadline: '2026-06-20 23:59',
    dateConfidence: 'high',
    priority: 'medium',
    materials: ['report.pdf', '代码', 'README'],
    submissionMethod: 'Moodle',
    evidenceText: 'COMP9444 Assignment 1 请于 2026年6月20日 23:59 前通过 Moodle 提交',
    warnings: [],
    originalIndex: 0
  })
  assert.equal(plan.tasksSnapshot[1].dateConfidence, 'low')
  assert.deepEqual(plan.tasksSnapshot[1].materials, ['报名表', '学生证照片'])
  assert.deepEqual(plan.tasksSnapshot[1].warnings, ['原通知中的时间表达不明确，需人工确认。'])
})

test('nearestDeadline ignores empty deadlines and uses earliest precise deadline', () => {
  const plan = normalizeSharedPlanInput({
    title: '多任务清单',
    sourceScenario: 'class_announcement',
    summary: '',
    tasks: [
      { taskName: '任务 A', deadline: '', materials: [] },
      { taskName: '任务 B', deadline: '2026-06-30 23:59', materials: [] },
      { taskName: '任务 C', deadline: '2026-06-20 10:00', materials: [] }
    ]
  })

  assert.equal(plan.nearestDeadline, '2026-06-20 10:00')
})

test('rejects invalid task arrays and missing task names', () => {
  assert.throws(
    () => normalizeSharedPlanInput({ title: '空计划', tasks: [] }),
    /分享计划至少需要 1 个任务/
  )

  assert.throws(
    () => normalizeSharedPlanInput({ title: '太多任务', tasks: new Array(21).fill({ taskName: '任务' }) }),
    /分享计划最多支持 20 个任务/
  )

  assert.throws(
    () => normalizeTasksSnapshot([{ deadline: '2026-06-20 23:59' }]),
    /任务标题不能为空/
  )
})
