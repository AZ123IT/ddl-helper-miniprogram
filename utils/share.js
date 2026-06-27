function buildSharePlanPayload({ parsed, tasks }) {
  const currentTasks = Array.isArray(tasks) ? tasks : []
  return {
    title: String((parsed && parsed.title) || currentTasks[0]?.taskName || 'DDL 小助手整理的 DDL 清单').trim(),
    sourceScenario: String((parsed && parsed.scenario) || 'general_notice').trim(),
    summary: String((parsed && parsed.summary) || '').trim(),
    tasks: currentTasks.map(normalizeTaskForShare)
  }
}

function normalizeTaskForShare(task) {
  return {
    taskName: String(task.taskName || task.title || '').trim(),
    deadline: String(task.deadline || '').trim(),
    dateConfidence: normalizeDateConfidence(task.dateConfidence),
    priority: normalizePriority(task.priority),
    submitMethod: String(task.submitMethod || task.submissionMethod || '').trim(),
    materials: normalizeList(task.materialsText || task.materials),
    evidenceText: String(task.evidenceText || '').trim(),
    warnings: normalizeList(task.warnings)
  }
}

function buildSharePreview({ shareId, sharePath, payload }) {
  const tasks = Array.isArray(payload.tasks) ? payload.tasks : []
  const warningCount = tasks.filter((task) => normalizeList(task.warnings).length > 0).length
  return {
    shareId,
    sharePath,
    title: payload.title || 'DDL 小助手整理的 DDL 清单',
    taskCount: tasks.length,
    taskCountLabel: `${tasks.length} 个 DDL`,
    nearestDeadline: getNearestDeadline(tasks),
    mainMaterials: getRequiredMaterials(tasks).slice(0, 6),
    warningCount,
    warningCountLabel: warningCount > 0 ? `${warningCount} 项需确认` : '',
    branding: '由 DDL 小助手整理'
  }
}

function buildShareMessage({ shareId, title }) {
  const value = String(shareId || '').trim()
  if (!value) {
    return {
      title: '请先生成分享卡',
      path: '/pages/index/index'
    }
  }

  return {
    title: String(title || 'DDL 小助手整理的 DDL 清单').trim(),
    path: `/pages/plan/plan?shareId=${value}`
  }
}

function buildTaskSignature(tasks) {
  return JSON.stringify((Array.isArray(tasks) ? tasks : []).map(normalizeTaskForShare))
}

function getNearestDeadline(tasks) {
  const deadlines = (Array.isArray(tasks) ? tasks : [])
    .map((task) => task.deadline)
    .filter(Boolean)
    .sort()
  return deadlines[0] || ''
}

function getRequiredMaterials(tasks) {
  const materials = []
  ;(Array.isArray(tasks) ? tasks : []).forEach((task) => {
    normalizeList(task.materialsText || task.materials).forEach((item) => {
      if (!materials.includes(item)) materials.push(item)
    })
  })
  return materials
}

function normalizeDateConfidence(dateConfidence) {
  if (['high', 'medium', 'low'].includes(dateConfidence)) return dateConfidence
  return 'low'
}

function normalizePriority(priority) {
  if (['high', 'medium', 'low'].includes(priority)) return priority
  return 'medium'
}

function normalizeList(value) {
  const list = Array.isArray(value)
    ? value
    : String(value || '').split(/[、,，\n]/)

  return list
    .map((item) => String(item).trim())
    .filter(Boolean)
    .filter((item, index, items) => items.indexOf(item) === index)
}

module.exports = {
  buildShareMessage,
  buildSharePlanPayload,
  buildSharePreview,
  buildTaskSignature,
  getNearestDeadline,
  getRequiredMaterials
}
