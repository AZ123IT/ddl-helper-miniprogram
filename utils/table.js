function formatTasksAsMarkdownTable(tasks) {
  const rows = Array.isArray(tasks) ? tasks : []
  const header = '| 任务 | 截止日期 | 时间可信度 | 提交方式 | 待确认信息 | 材料 | 优先级 | 状态 | AI 判断依据 |'
  const divider = '|---|---|---|---|---|---|---|---|---|'
  const body = rows.map((task) => {
    const title = cleanCell(task.taskName || task.title || '未命名任务')
    const deadline = cleanCell(task.deadline || '无明确截止时间')
    const confidence = cleanCell(formatDateConfidence(task.dateConfidence))
    const submitMethod = cleanCell(task.submitMethod || '待确认')
    const missingFields = cleanCell(normalizeMissingFields(task.missingFields))
    const materials = cleanCell(normalizeMaterials(task.materialsText || task.materials))
    const priority = cleanCell(formatPriority(task.priority))
    const status = cleanCell(formatStatus(task.status || 'draft'))
    const evidence = cleanCell(task.evidenceText || '暂无明确证据，需人工确认。')
    return `| ${title} | ${deadline} | ${confidence} | ${submitMethod} | ${missingFields} | ${materials} | ${priority} | ${status} | ${evidence} |`
  })

  return [header, divider].concat(body).join('\n')
}

function formatTasksAsClassDdlList(tasks) {
  const rows = Array.isArray(tasks) ? tasks : []
  const lines = ['DDL 小助手已整理：']

  rows.forEach((task, index) => {
    lines.push('')
    lines.push(`${index + 1}. ${task.taskName || task.title || '未命名任务'}`)
    lines.push(`截止：${task.deadline || '待确认'}`)
    lines.push(`提交方式：${task.submitMethod || '待确认'}`)
    lines.push(`材料：${normalizeMaterials(task.materialsText || task.materials)}`)
    const missingFields = normalizeMissingFields(task.missingFields)
    if (missingFields !== '无') lines.push(`待确认：${missingFields}`)
    lines.push(`依据：${task.evidenceText || '暂无明确证据，需人工确认。'}`)
  })

  lines.push('')
  lines.push('由 DDL 小助手整理')
  return lines.join('\n')
}

function normalizeMaterials(materials) {
  if (Array.isArray(materials)) {
    const list = materials.map((item) => String(item).trim()).filter(Boolean)
    return list.length > 0 ? list.join('、') : '无'
  }

  const list = String(materials || '')
    .split(/[、,，\n]/)
    .map((item) => item.trim())
    .filter(Boolean)

  return list.length > 0 ? list.join('、') : '无'
}

function normalizeMissingFields(missingFields) {
  if (Array.isArray(missingFields)) {
    const list = normalizeList(missingFields)
    return list.length > 0 ? list.join('、') : '无'
  }

  const list = normalizeList(String(missingFields || '').split(/[、,，\n]/))
  return list.length > 0 ? list.join('、') : '无'
}

function normalizeList(list) {
  return list
    .map((item) => String(item).trim())
    .filter(Boolean)
    .filter((item, index, items) => items.indexOf(item) === index)
}

function formatStatus(status) {
  const map = {
    todo: '待完成',
    done: '已完成',
    draft: '未保存'
  }
  return map[status] || '未保存'
}

function formatPriority(priority) {
  const map = {
    high: '高',
    medium: '中',
    low: '低'
  }
  return map[priority] || '中'
}

function formatDateConfidence(dateConfidence) {
  const map = {
    high: '时间较明确',
    medium: '时间需复核',
    low: '有信息需要人工确认。'
  }
  return map[dateConfidence] || map.low
}

function cleanCell(value) {
  return String(value || '')
    .replace(/\|/g, '/')
    .replace(/\r?\n/g, ' ')
    .trim()
}

module.exports = {
  formatTasksAsMarkdownTable,
  formatTasksAsClassDdlList,
  normalizeMaterials,
  normalizeMissingFields,
  formatStatus,
  formatPriority,
  formatDateConfidence
}
