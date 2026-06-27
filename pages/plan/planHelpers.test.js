const test = require('node:test')
const assert = require('node:assert/strict')

const {
  getEvidenceDisplayText,
  normalizePlanForDisplay
} = require('./planHelpers')

test('normalizes shared plan fields for display', () => {
  const display = normalizePlanForDisplay({
    title: 'COMP9444 Assignment 1',
    sourceScenario: 'course_assignment',
    taskCount: 2,
    nearestDeadline: '2026-06-20 23:59',
    warningCount: 1,
    requiredMaterials: ['report.pdf', '代码'],
    tasksSnapshot: [
      {
        taskName: '提交 COMP9444 Assignment 1',
        deadline: '2026-06-20 23:59',
        dateConfidence: 'high',
        priority: 'medium',
        materials: ['report.pdf', '代码'],
        submissionMethod: 'Moodle',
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
        evidenceText: '',
        warnings: ['原通知中的时间表达不明确，需人工确认。']
      }
    ]
  }, false)

  assert.equal(display.title, 'COMP9444 Assignment 1')
  assert.equal(display.scenarioLabel, '课程作业')
  assert.equal(display.taskCountLabel, '2 个 DDL')
  assert.equal(display.nearestDeadlineLabel, '2026-06-20 23:59')
  assert.equal(display.warningCountLabel, '1 项需确认')
  assert.deepEqual(display.requiredMaterials, ['report.pdf', '代码'])
  assert.equal(display.imported, false)
  assert.equal(display.importButtonText, '保存到我的待办')
  assert.equal(display.importButtonDisabled, false)

  assert.equal(display.tasks[0].deadlineLabel, '2026-06-20 23:59')
  assert.equal(display.tasks[0].showLowConfidence, false)
  assert.equal(display.tasks[0].showMediumConfidence, false)
  assert.deepEqual(display.tasks[0].materialsList, ['report.pdf', '代码'])
  assert.equal(display.tasks[0].submissionMethodLabel, 'Moodle')

  assert.equal(display.tasks[1].deadlineLabel, '无明确截止时间')
  assert.equal(display.tasks[1].showLowConfidence, true)
  assert.deepEqual(display.tasks[1].materialsList, ['报名表', '学生证照片'])
  assert.equal(display.tasks[1].submissionMethodLabel, '')
  assert.equal(display.tasks[1].evidenceDisplayText, '暂无明确证据，需人工确认。')
})

test('normalizes already imported shared plans', () => {
  const display = normalizePlanForDisplay({
    title: '班级 DDL',
    tasksSnapshot: [{ taskName: '提交报名表' }]
  }, true)

  assert.equal(display.imported, true)
  assert.equal(display.importButtonText, '已保存到我的待办')
  assert.equal(display.importButtonDisabled, true)
})

test('uses fallback evidence text when evidence is empty', () => {
  assert.equal(getEvidenceDisplayText(''), '暂无明确证据，需人工确认。')
  assert.equal(getEvidenceDisplayText('  原通知依据  '), '原通知依据')
})
