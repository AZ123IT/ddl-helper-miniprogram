function buildImportedTasks(plan, openid, serverDate) {
  const now = typeof serverDate === 'function' ? serverDate() : serverDate
  const tasksSnapshot = Array.isArray(plan.tasksSnapshot) ? plan.tasksSnapshot : []

  return tasksSnapshot.map((task) => ({
    _openid: openid,
    importId: '',
    title: String(task.taskName || '未命名任务').trim(),
    deadline: String(task.deadline || '').trim(),
    dateConfidence: normalizeDateConfidence(task.dateConfidence),
    submitMethod: String(task.submissionMethod || task.submitMethod || '').trim(),
    missingFields: [],
    materials: normalizeStringList(task.materials),
    priority: normalizePriority(task.priority),
    scenario: String(plan.sourceScenario || 'general_notice').trim() || 'general_notice',
    status: 'todo',
    evidenceText: String(task.evidenceText || '').trim(),
    warnings: normalizeStringList(task.warnings),
    sourceShareId: String(plan.shareId || '').trim(),
    sourcePlanTitle: String(plan.title || '').trim(),
    importedAt: now,
    importedFromSharedPlan: true,
    createdAt: now,
    updatedAt: now
  }))
}

function hasAlreadyImported(result) {
  return Array.isArray(result.data) && result.data.length > 0
}

function buildImportLockId(openid, shareId) {
  return `${String(openid || '').trim()}_${String(shareId || '').trim()}`
}

function isDuplicateKeyError(error) {
  const message = String((error && (error.errMsg || error.message)) || '')
  return /duplicate key|E11000/i.test(message)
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

module.exports = {
  buildImportedTasks,
  buildImportLockId,
  hasAlreadyImported,
  isDuplicateKeyError
}
