const crypto = require('crypto')

const SHARE_ID_PATTERN = /^sp_[a-f0-9]{24}$/

function generateShareId() {
  return `sp_${crypto.randomBytes(12).toString('hex')}`
}

function buildSharePath(shareId) {
  validateShareId(shareId)
  return `/pages/plan/plan?shareId=${shareId}`
}

function validateShareId(shareId) {
  const value = String(shareId || '').trim()
  if (!SHARE_ID_PATTERN.test(value)) throw new Error('无效的分享ID')
  return value
}

function normalizeSharedPlanInput(input) {
  const tasksSnapshot = normalizeTasksSnapshot(input.tasks)
  const title = normalizeTitle(input.title, tasksSnapshot)
  const sourceScenario = String(input.sourceScenario || 'general_notice').trim() || 'general_notice'
  const summary = String(input.summary || '').trim()

  return {
    title,
    sourceScenario,
    summary,
    taskCount: tasksSnapshot.length,
    nearestDeadline: getNearestDeadline(tasksSnapshot),
    tasksSnapshot,
    requiredMaterials: getRequiredMaterials(tasksSnapshot),
    warningCount: tasksSnapshot.filter((task) => task.warnings.length > 0).length,
    shareCount: 0,
    openCount: 0,
    importCount: 0
  }
}

function normalizeTasksSnapshot(tasks) {
  if (!Array.isArray(tasks) || tasks.length === 0) throw new Error('分享计划至少需要 1 个任务')
  if (tasks.length > 20) throw new Error('分享计划最多支持 20 个任务')

  return tasks.map((task, index) => {
    const taskName = String(task.taskName || task.title || '').trim()
    if (!taskName) throw new Error('任务标题不能为空')

    return {
      taskName,
      deadline: String(task.deadline || '').trim(),
      dateConfidence: normalizeDateConfidence(task.dateConfidence),
      priority: normalizePriority(task.priority),
      materials: normalizeStringList(task.materials),
      submissionMethod: String(task.submissionMethod || task.submitMethod || '').trim(),
      evidenceText: String(task.evidenceText || '').trim(),
      warnings: normalizeStringList(task.warnings),
      originalIndex: Number.isInteger(task.originalIndex) ? task.originalIndex : index
    }
  })
}

function normalizeTitle(title, tasksSnapshot) {
  const value = String(title || '').trim()
  if (value) return trimToLength(value, 40)
  return trimToLength(tasksSnapshot[0].taskName, 40)
}

function normalizeDateConfidence(dateConfidence) {
  if (['high', 'medium', 'low'].includes(dateConfidence)) return dateConfidence
  return 'low'
}

function normalizePriority(priority) {
  if (['high', 'medium', 'low'].includes(priority)) return priority
  return 'medium'
}

function normalizeStringList(value) {
  const list = Array.isArray(value)
    ? value
    : String(value || '').split(/[、,，\n]/)

  return list
    .map((item) => String(item).trim())
    .filter(Boolean)
    .filter((item, index, items) => items.indexOf(item) === index)
}

function getNearestDeadline(tasksSnapshot) {
  const deadlines = tasksSnapshot
    .map((task) => task.deadline)
    .filter(Boolean)
    .sort()

  return deadlines[0] || ''
}

function getRequiredMaterials(tasksSnapshot) {
  const materials = []
  tasksSnapshot.forEach((task) => {
    task.materials.forEach((item) => {
      if (!materials.includes(item)) materials.push(item)
    })
  })
  return materials
}

function trimToLength(value, maxLength) {
  const text = String(value || '').trim()
  return text.length > maxLength ? text.slice(0, maxLength) : text
}

function stripPrivatePlanFields(plan) {
  const copied = { ...plan }
  delete copied.creatorOpenid
  return copied
}

module.exports = {
  SHARE_ID_PATTERN,
  buildSharePath,
  generateShareId,
  getNearestDeadline,
  getRequiredMaterials,
  normalizeSharedPlanInput,
  normalizeTasksSnapshot,
  stripPrivatePlanFields,
  validateShareId
}
