const SCENARIO_LABELS = {
  counselor_notice: '辅导员通知',
  course_assignment: '课程作业',
  class_announcement: '班级公告',
  competition_registration: '竞赛报名',
  club_activity: '社团活动',
  application_job: '申请/求职',
  general_notice: '群通知'
}

function normalizePlanForDisplay(plan, alreadyImported) {
  const tasks = normalizeTasks(plan.tasksSnapshot || [])
  const warningCount = Number(plan.warningCount || 0)
  return {
    ...plan,
    title: String(plan.title || '共享 DDL 清单').trim(),
    scenarioLabel: SCENARIO_LABELS[plan.sourceScenario] || '群通知',
    taskCount: Number(plan.taskCount || tasks.length),
    taskCountLabel: `${Number(plan.taskCount || tasks.length)} 个 DDL`,
    nearestDeadlineLabel: plan.nearestDeadline || '暂无明确截止时间',
    warningCount,
    warningCountLabel: warningCount > 0 ? `${warningCount} 项需确认` : '',
    requiredMaterials: normalizeStringList(plan.requiredMaterials),
    tasks,
    imported: Boolean(alreadyImported),
    importButtonText: alreadyImported ? '已保存到我的待办' : '保存到我的待办',
    importButtonDisabled: Boolean(alreadyImported)
  }
}

function normalizeTasks(tasksSnapshot) {
  return (Array.isArray(tasksSnapshot) ? tasksSnapshot : []).map((task, index) => {
    const dateConfidence = normalizeDateConfidence(task.dateConfidence)
    const warnings = normalizeStringList(task.warnings)
    return {
      ...task,
      index,
      taskName: String(task.taskName || '未命名任务').trim(),
      deadline: String(task.deadline || '').trim(),
      deadlineLabel: task.deadline || '无明确截止时间',
      dateConfidence,
      materialsList: normalizeStringList(task.materials),
      submissionMethod: String(task.submissionMethod || task.submitMethod || '').trim(),
      submissionMethodLabel: String(task.submissionMethod || task.submitMethod || '').trim(),
      evidenceDisplayText: getEvidenceDisplayText(task.evidenceText),
      warnings,
      warningsText: warnings.join('；'),
      showMediumConfidence: dateConfidence === 'medium',
      showLowConfidence: dateConfidence === 'low',
      enterDelay: Math.min(120 + index * 55, 340)
    }
  })
}

function normalizeDateConfidence(dateConfidence) {
  if (['high', 'medium', 'low'].includes(dateConfidence)) return dateConfidence
  return 'low'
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

function getEvidenceDisplayText(evidenceText) {
  const evidence = String(evidenceText || '').trim()
  return evidence || '暂无明确证据，需人工确认。'
}

module.exports = {
  getEvidenceDisplayText,
  normalizePlanForDisplay,
  normalizeTasks
}
