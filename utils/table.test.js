const test = require('node:test')
const assert = require('node:assert/strict')

const {
  formatTasksAsMarkdownTable,
  formatTasksAsClassDdlList,
  normalizeMaterials,
  formatStatus,
  formatPriority,
  formatDateConfidence,
  normalizeMissingFields
} = require('./table')

test('normalizes materials from arrays and strings', () => {
  assert.equal(normalizeMaterials(['PDF', '代码']), 'PDF、代码')
  assert.equal(normalizeMaterials('PDF, 代码\n截图'), 'PDF、代码、截图')
  assert.equal(normalizeMaterials([]), '无')
})

test('normalizes missing fields from arrays and strings', () => {
  assert.equal(normalizeMissingFields(['提交方式', '截止时间']), '提交方式、截止时间')
  assert.equal(normalizeMissingFields('提交方式, 材料清单'), '提交方式、材料清单')
  assert.equal(normalizeMissingFields([]), '无')
})

test('formats priority and status for readable table display', () => {
  assert.equal(formatPriority('high'), '高')
  assert.equal(formatPriority('medium'), '中')
  assert.equal(formatPriority('low'), '低')
  assert.equal(formatPriority('unknown'), '中')

  assert.equal(formatStatus('todo'), '待完成')
  assert.equal(formatStatus('done'), '已完成')
  assert.equal(formatStatus('draft'), '未保存')
})

test('formats date confidence for readable table display', () => {
  assert.equal(formatDateConfidence('high'), '时间较明确')
  assert.equal(formatDateConfidence('medium'), '时间需复核')
  assert.equal(formatDateConfidence('low'), '有信息需要人工确认。')
  assert.equal(formatDateConfidence('unknown'), '有信息需要人工确认。')
})

test('formats tasks as a markdown table', () => {
  const markdown = formatTasksAsMarkdownTable([
    {
      title: '提交作业',
      taskName: '提交作业',
      deadline: '2026-06-20 23:59',
      submitMethod: 'Moodle',
      missingFields: [],
      materials: ['PDF', '代码'],
      priority: 'high',
      status: 'todo',
      dateConfidence: 'high',
      evidenceText: 'due on June 20'
    }
  ])

  assert.match(markdown, /\| 任务 \| 截止日期 \| 时间可信度 \| 提交方式 \| 待确认信息 \| 材料 \| 优先级 \| 状态 \| AI 判断依据 \|/)
  assert.match(markdown, /\|---\|---\|---\|---\|---\|---\|---\|---\|---\|/)
  assert.match(markdown, /\| 提交作业 \| 2026-06-20 23:59 \| 时间较明确 \| Moodle \| 无 \| PDF、代码 \| 高 \| 待完成 \| due on June 20 \|/)
})

test('formats class DDL list for copying back to group chat', () => {
  const text = formatTasksAsClassDdlList([
    {
      taskName: '提交 COMP9444 Assignment 1',
      deadline: '2026-06-20 23:59',
      submitMethod: 'Moodle',
      missingFields: [],
      materials: ['report.pdf', '代码', 'README'],
      evidenceText: 'COMP9444 Assignment 1 请于 2026年6月20日 23:59 前通过 Moodle 提交'
    },
    {
      taskName: '提交报名表',
      deadline: '',
      submitMethod: '',
      missingFields: ['截止时间', '提交方式'],
      materials: ['报名表'],
      evidenceText: ''
    }
  ])

  assert.match(text, /DDL 小助手已整理/)
  assert.match(text, /1\. 提交 COMP9444 Assignment 1/)
  assert.match(text, /截止：2026-06-20 23:59/)
  assert.match(text, /提交方式：Moodle/)
  assert.match(text, /材料：report\.pdf、代码、README/)
  assert.match(text, /待确认：截止时间、提交方式/)
  assert.match(text, /由 DDL 小助手整理/)
})
