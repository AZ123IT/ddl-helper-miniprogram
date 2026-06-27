const test = require('node:test')
const assert = require('node:assert/strict')

const { parseTextToTasks } = require('./parser')

test('parses a course deadline notice into the required JSON shape', () => {
  const rawText = '课程作业DDL：请在2026年6月20日 23:59前提交Research Proposal，需要PDF、参考文献列表。'

  const result = parseTextToTasks(rawText, 'course_assignment')

  assert.equal(result.scenario, 'course_assignment')
  assert.equal(typeof result.title, 'string')
  assert.equal(typeof result.summary, 'string')
  assert.equal(Array.isArray(result.tasks), true)
  assert.equal(result.tasks.length, 1)
  assert.equal(result.tasks[0].deadline, '2026-06-20 23:59')
  assert.equal(result.tasks[0].priority, 'high')
  assert.equal(result.tasks[0].dateConfidence, 'high')
  assert.equal(result.tasks[0].materials.includes('PDF'), true)
  assert.equal(result.tasks[0].materials.includes('参考文献列表'), true)
  assert.equal(result.tasks[0].evidenceText.includes('2026年6月20日'), true)
  assert.equal(typeof result.replyDraft.needReply, 'boolean')
  assert.equal(Array.isArray(result.warnings), true)
})

test('parses COMP9444 assignment without inventing scenario, materials, or vague warnings', () => {
  const rawText = '同学们，COMP9444 Assignment 1 请于 2026年6月20日 23:59 前通过 Moodle 提交，材料包括 report.pdf、代码、README。请大家不要迟交。'

  const result = parseTextToTasks(rawText, 'competition_registration')
  const task = result.tasks[0]

  assert.equal(result.scenario, 'course_assignment')
  assert.match(task.taskName, /COMP9444|Assignment 1/)
  assert.equal(task.deadline, '2026-06-20 23:59')
  assert.equal(task.dateConfidence, 'high')
  assert.equal(task.submitMethod, 'Moodle')
  assert.equal(task.missingFields.includes('提交方式'), false)
  assert.deepEqual(task.materials, ['report.pdf', '代码', 'README'])
  assert.equal(task.materials.includes('报名表'), false)
  assert.equal(task.materials.includes('身份证'), false)
  assert.equal(task.materials.includes('照片'), false)
  assert.equal(task.warnings.includes('原通知中的时间表达不明确，需人工确认。'), false)
  assert.equal(result.warnings.includes('原通知中的时间表达不明确，需人工确认。'), false)
  assert.equal(task.evidenceText.includes('COMP9444 Assignment 1'), true)
  assert.equal(task.evidenceText.includes('2026年6月20日'), true)
})

test('preserves course names before assignment keywords in task titles', () => {
  const cases = [
    {
      rawText: '同学们，高等数学 Assignment 1 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf、代码、README。请大家不要迟交。',
      expected: '提交 高等数学 Assignment 1'
    },
    {
      rawText: '同学们，COMP9444 Assignment 1 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf、代码、README。请大家不要迟交。',
      expected: '提交 COMP9444 Assignment 1'
    },
    {
      rawText: '同学们，高等数学第一次作业请于 2026年6月20日 23:59 前提交，材料包括 report.pdf、代码、README。',
      expected: '提交 高等数学第一次作业'
    },
    {
      rawText: '各位同学，软件工程 Project 1 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf、代码。',
      expected: '提交 软件工程 Project 1'
    },
    {
      rawText: '班群通知：计算机网络 实验报告 2 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf。',
      expected: '提交 计算机网络 实验报告 2'
    }
  ]

  for (const item of cases) {
    const result = parseTextToTasks(item.rawText, 'course_assignment')

    assert.equal(result.tasks[0].taskName, item.expected)
    assert.equal(result.tasks[0].taskName.includes('同学们'), false)
    assert.equal(result.tasks[0].taskName.includes('各位同学'), false)
    assert.equal(result.tasks[0].taskName.includes('班群通知'), false)
  }
})

test('marks missing submit method as information to confirm', () => {
  const rawText = '同学们，COMP9444 Assignment 1 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf、代码、README。'

  const result = parseTextToTasks(rawText, 'course_assignment')
  const task = result.tasks[0]

  assert.equal(task.deadline, '2026-06-20 23:59')
  assert.equal(task.submitMethod, '')
  assert.equal(task.missingFields.includes('提交方式'), true)
  assert.equal(task.missingFields.includes('截止时间'), false)
  assert.equal(task.missingFields.includes('材料清单'), false)
})

test('parses dashed absolute dates with high confidence', () => {
  const rawText = '班群通知：请在2026-06-20 23:59前提交报名表，需要身份证照片。'

  const result = parseTextToTasks(rawText, 'class_announcement')

  assert.equal(result.tasks[0].deadline, '2026-06-20 23:59')
  assert.equal(result.tasks[0].dateConfidence, 'high')
  assert.equal(result.tasks[0].submitMethod, '')
  assert.equal(result.tasks[0].missingFields.includes('提交方式'), true)
})

test('does not treat WeChat notice source text as a submit method', () => {
  const rawText = '微信群通知：请于2026-06-20 23:59前提交报名表，需要学生证照片。'

  const result = parseTextToTasks(rawText, 'class_announcement')

  assert.equal(result.tasks[0].deadline, '2026-06-20 23:59')
  assert.equal(result.tasks[0].submitMethod, '')
  assert.equal(result.tasks[0].missingFields.includes('提交方式'), true)
})

test('detects WeChat group only when the notice says to submit to the group', () => {
  const rawText = '请于2026-06-20 23:59前提交报名表，并发到群里。'

  const result = parseTextToTasks(rawText, 'class_announcement')

  assert.equal(result.tasks[0].submitMethod, '微信群')
  assert.equal(result.tasks[0].missingFields.includes('提交方式'), false)
})

test('maps group notice scenarios to parser scenarios', () => {
  assert.equal(parseTextToTasks('辅导员通知：请提交材料。', 'counselor_notice').scenario, 'counselor_notice')
  assert.equal(parseTextToTasks('课程作业：请提交实验报告。', 'course_assignment').scenario, 'course_assignment')
  assert.equal(parseTextToTasks('班级公告：请完成统计。', 'class_announcement').scenario, 'class_announcement')
  assert.equal(parseTextToTasks('竞赛报名：请提交报名表。', 'competition_registration').scenario, 'competition_registration')
  assert.equal(parseTextToTasks('社团活动：请准备照片。', 'club_activity').scenario, 'club_activity')
  assert.equal(parseTextToTasks('申请/求职：请提交简历。', 'application_job').scenario, 'application_job')
})

test('extracts comma separated materials without dropping later items', () => {
  const rawText = '同学们，COMP9444 Assignment 1 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf, 代码, README。'

  const result = parseTextToTasks(rawText, 'course_assignment')

  assert.equal(result.scenario, 'course_assignment')
  assert.deepEqual(result.tasks[0].materials, ['report.pdf', '代码', 'README'])
})

test('keeps vague date deadlines empty and marks them low confidence', () => {
  const cases = [
    '本周五前提交报名表',
    '下周前提交材料',
    '月底前完成'
  ]

  for (const text of cases) {
    const result = parseTextToTasks(`班群通知：请${text}。`, 'class_announcement')

    assert.equal(result.tasks[0].deadline, '')
    assert.equal(result.tasks[0].dateConfidence, 'low')
    assert.equal(
      result.tasks[0].warnings.includes('原通知中的时间表达不明确，需人工确认。'),
      true
    )
  }
})

test('marks urgent vague date phrases as low confidence without fake deadlines', () => {
  const phrases = ['尽快完成', '近期提交', '这几天完成']

  for (const phrase of phrases) {
    const result = parseTextToTasks(`辅导员通知：请${phrase}统计表。`, 'counselor_notice')

    assert.equal(result.tasks[0].deadline, '')
    assert.equal(result.tasks[0].dateConfidence, 'low')
    assert.equal(
      result.tasks[0].warnings.includes('原通知中的时间表达不明确，需人工确认。'),
      true
    )
  }
})

test('extracts materials from vague date notices without fake deadlines or invented materials', () => {
  const rawText = '各位同学，本周五前提交报名表和学生证照片，近期会统一审核，尽快完成。'

  const result = parseTextToTasks(rawText, 'class_announcement')
  const task = result.tasks[0]

  assert.equal(task.deadline, '')
  assert.equal(task.dateConfidence, 'low')
  assert.equal(task.missingFields.includes('截止时间'), true)
  assert.equal(task.missingFields.includes('提交方式'), true)
  assert.equal(task.warnings.includes('原通知中的时间表达不明确，需人工确认。'), true)
  assert.deepEqual(task.materials, ['报名表', '学生证照片'])
  assert.equal(task.materials.includes('身份证'), false)
})

test('keeps no-clear-deadline notices low confidence without fake dates', () => {
  const rawText = '班委通知：请大家准备个人信息表、学生证复印件，提交时间后续通知。'

  const result = parseTextToTasks(rawText, 'class_announcement')
  const task = result.tasks[0]

  assert.equal(task.deadline, '')
  assert.equal(task.dateConfidence, 'low')
  assert.equal(task.warnings.includes('原通知中的时间表达不明确，需人工确认。'), true)
  assert.equal(task.warnings.includes('截止时间不明确，需人工确认'), true)
  assert.deepEqual(task.materials, ['个人信息表', '学生证复印件'])
})

test('marks missing deadline information as needing manual confirmation', () => {
  const rawText = '请尽快提交护照扫描件和成绩单，材料不齐会影响审核。'

  const result = parseTextToTasks(rawText, 'application_job')

  assert.equal(result.scenario, 'application_job')
  assert.equal(result.tasks[0].deadline, '')
  assert.equal(result.tasks[0].dateConfidence, 'low')
  assert.equal(result.tasks[0].warnings.includes('截止时间不明确，需人工确认'), true)
  assert.equal(result.tasks[0].warnings.includes('原通知中的时间表达不明确，需人工确认。'), true)
  assert.equal(result.warnings.includes('截止时间不明确，需人工确认'), true)
  assert.equal(result.tasks[0].materials.includes('护照扫描件'), true)
  assert.equal(result.tasks[0].materials.includes('成绩单'), true)
})
