const PRIORITIES = [
  { label: '高', value: 'high' },
  { label: '中', value: 'medium' },
  { label: '低', value: 'low' }
]

const {
  formatTasksAsMarkdownTable,
  formatTasksAsClassDdlList,
  normalizeMaterials,
  normalizeMissingFields,
  formatStatus,
  formatPriority,
  formatDateConfidence
} = require('../../utils/table')

const {
  buildShareMessage,
  buildSharePlanPayload,
  buildSharePreview,
  buildTaskSignature
} = require('../../utils/share')

Page({
  data: {
    parsed: null,
    rawText: '',
    importId: '',
    sourceType: 'other',
    tasks: [],
    tableRows: [],
    taskCount: 0,
    nearestDeadline: '',
    scenarioLabel: '',
    viewMode: 'card',
    priorityOptions: PRIORITIES,
    replyDraft: {},
    saving: false,
    drafting: false,
    creatingSharePlan: false,
    sharePlan: null,
    shareSignature: '',
    sharePlanDirty: false,
    shareButtonDisabled: true,
    evidenceSheetVisible: false,
    evidenceSheetText: ''
  },

  onLoad() {
    const latest = wx.getStorageSync('latestParseResult')
    if (!latest || !latest.parsed) return
    const tasks = normalizeTasks(latest.parsed.tasks || [])

    this.setData({
      parsed: latest.parsed,
      rawText: latest.rawText,
      importId: latest.importId,
      sourceType: latest.sourceType,
      tasks,
      taskCount: tasks.length,
      nearestDeadline: getNearestDeadline(tasks),
      scenarioLabel: formatScenarioLabel(latest.parsed.scenario),
      replyDraft: latest.parsed.replyDraft || {}
    })
    this.refreshTableRows(tasks)
  },

  switchView(event) {
    this.setData({ viewMode: event.currentTarget.dataset.view })
  },

  startEdit(event) {
    const index = Number(event.currentTarget.dataset.index)
    const tasks = this.data.tasks.slice()
    tasks[index] = decorateTask({
      ...tasks[index],
      editBackup: createEditBackup(tasks[index]),
      editing: true
    })
    this.updateTasksState(tasks)
  },

  finishEdit(event) {
    const index = Number(event.currentTarget.dataset.index)
    const tasks = this.data.tasks.slice()
    const nextTask = { ...tasks[index] }
    delete nextTask.editBackup
    tasks[index] = decorateTask({
      ...nextTask,
      editing: false
    })
    this.updateTasksState(tasks)
  },

  cancelEdit(event) {
    const index = Number(event.currentTarget.dataset.index)
    const tasks = this.data.tasks.slice()
    const backup = tasks[index].editBackup || {}
    tasks[index] = decorateTask({
      ...tasks[index],
      ...backup,
      editing: false
    })
    this.updateTasksState(tasks)
  },

  openEvidenceSheet(event) {
    const index = Number(event.currentTarget.dataset.index)
    const task = this.data.tasks[index] || {}
    this.setData({
      evidenceSheetVisible: true,
      evidenceSheetText: getEvidenceDisplayText(task.evidenceText)
    })
  },

  closeEvidenceSheet() {
    this.setData({
      evidenceSheetVisible: false,
      evidenceSheetText: ''
    })
  },

  noop() {
    return undefined
  },

  onTaskNameInput(event) {
    this.updateTask(event, 'taskName', event.detail.value)
  },

  onDeadlineInput(event) {
    this.updateTask(event, 'deadline', event.detail.value)
  },

  onMaterialsInput(event) {
    this.updateTask(event, 'materialsText', event.detail.value)
  },

  onSubmitMethodInput(event) {
    this.updateTask(event, 'submitMethod', event.detail.value)
  },

  onEvidenceInput(event) {
    this.updateTask(event, 'evidenceText', event.detail.value)
  },

  onPriorityChange(event) {
    const index = Number(event.currentTarget.dataset.index)
    const priorityIndex = Number(event.detail.value)
    const tasks = this.data.tasks.slice()
    tasks[index].priorityIndex = priorityIndex
    tasks[index].priority = PRIORITIES[priorityIndex].value
    tasks[index].priorityLabel = PRIORITIES[priorityIndex].label
    tasks[index] = decorateTask(tasks[index])
    this.updateTasksState(tasks)
  },

  updateTask(event, key, value) {
    const index = Number(event.currentTarget.dataset.index)
    const tasks = this.data.tasks.slice()
    tasks[index][key] = value
    tasks[index] = decorateTask(tasks[index])
    this.updateTasksState(tasks)
  },

  async saveTasks() {
    if (this.data.tasks.length === 0) return

    this.setData({ saving: true })
    try {
      const response = await wx.cloud.callFunction({
        name: 'saveTasks',
        data: {
          action: 'create',
          importId: this.data.importId,
          scenario: this.data.parsed.scenario,
          tasks: this.data.tasks.map(toSavableTask)
        }
      })
      const result = response.result || {}
      if (!result.success) throw new Error(result.errorMessage || '保存失败')

      const savedCount = wx.getStorageSync('localSavedCount') || 0
      wx.setStorageSync('localSavedCount', savedCount + result.count)
      wx.showToast({ title: '已保存到我的待办', icon: 'success' })
    } catch (error) {
      wx.showToast({ title: error.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },

  async generateReplyDraft() {
    this.setData({ drafting: true })
    try {
      const response = await wx.cloud.callFunction({
        name: 'generateReplyDraft',
        data: {
          rawText: this.data.rawText,
          sourceType: this.data.sourceType,
          userIntention: '我会按要求完成并及时反馈'
        }
      })
      const result = response.result || {}
      if (!result.success) throw new Error(result.errorMessage || '生成失败')

      this.setData({ replyDraft: result.replyDraft })
    } catch (error) {
      wx.showToast({ title: error.message || '生成失败', icon: 'none' })
    } finally {
      this.setData({ drafting: false })
    }
  },

  copyReplyDraft() {
    const draft = this.data.replyDraft
    wx.setClipboardData({
      data: `${draft.subject || ''}\n\n${draft.body || ''}`.trim()
    })
  },

  copyTable() {
    const markdown = formatTasksAsMarkdownTable(this.data.tasks.map((task) => ({
      ...toSavableTask(task),
      status: 'draft'
    })))

    wx.setClipboardData({
      data: markdown,
      success: () => {
        wx.showToast({ title: '表格已复制', icon: 'success' })
      }
    })
  },

  copyClassDdlList() {
    const text = formatTasksAsClassDdlList(this.data.tasks.map((task) => ({
      ...toSavableTask(task),
      status: 'draft'
    })))

    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({ title: '班级清单已复制', icon: 'success' })
      }
    })
  },

  async createSharePlan() {
    const tasks = this.data.tasks.map(toSavableTask)
    if (tasks.length === 0) {
      wx.showToast({ title: '没有可分享的任务', icon: 'none' })
      return
    }

    if (this.data.sharePlan && !this.data.sharePlanDirty) {
      wx.showToast({ title: '分享卡已生成', icon: 'none' })
      return
    }

    const payload = buildSharePlanPayload({
      parsed: this.data.parsed || {},
      tasks
    })

    this.setData({ creatingSharePlan: true })

    try {
      const response = await wx.cloud.callFunction({
        name: 'createSharedPlan',
        data: payload
      })
      const result = response.result || {}
      if (!result.success) throw new Error(result.errorMessage || '生成分享卡失败')

      const sharePlan = buildSharePreview({
        shareId: result.shareId,
        sharePath: result.sharePath,
        payload
      })

      this.setData({
        sharePlan,
        shareSignature: buildTaskSignature(payload.tasks),
        sharePlanDirty: false,
        shareButtonDisabled: false
      })
      wx.showToast({ title: '分享卡已生成', icon: 'success' })
    } catch (error) {
      wx.showToast({ title: error.message || '生成分享卡失败', icon: 'none' })
    } finally {
      this.setData({ creatingSharePlan: false })
    }
  },

  goSharePlan() {
    if (!this.data.sharePlan || !this.data.sharePlan.sharePath || this.data.sharePlanDirty) {
      wx.showToast({
        title: this.data.sharePlanDirty ? '请重新生成分享卡' : '请先生成分享卡',
        icon: 'none'
      })
      return
    }

    wx.navigateTo({ url: this.data.sharePlan.sharePath })
  },

  onShareAppMessage() {
    const sharePlan = this.data.sharePlan
    if (!sharePlan || !sharePlan.shareId || this.data.sharePlanDirty) {
      wx.showToast({
        title: this.data.sharePlanDirty ? '请重新生成分享卡' : '请先生成分享卡',
        icon: 'none'
      })
      return buildShareMessage({ shareId: '', title: '' })
    }

    this.incrementPlanShare(sharePlan.shareId)
    return buildShareMessage({
      shareId: sharePlan.shareId,
      title: sharePlan.title
    })
  },

  incrementPlanShare(shareId) {
    wx.cloud.callFunction({
      name: 'incrementPlanShare',
      data: { shareId }
    }).catch(() => {
      // Sharing should not fail just because stats recording failed.
    })
  },

  updateTasksState(tasks) {
    const nextState = {
      tasks,
      taskCount: tasks.length,
      nearestDeadline: getNearestDeadline(tasks)
    }

    if (this.data.shareSignature && this.data.sharePlan) {
      const currentSignature = buildTaskSignature(tasks.map(toSavableTask))
      const sharePlanDirty = currentSignature !== this.data.shareSignature
      nextState.sharePlanDirty = sharePlanDirty
      nextState.shareButtonDisabled = sharePlanDirty
    }

    this.setData(nextState)
    this.refreshTableRows(tasks)
  },

  refreshTableRows(tasks = this.data.tasks) {
    this.setData({
      tableRows: tasks.map((task) => ({
        title: task.taskName || '未命名任务',
        deadline: task.deadline || '无明确截止时间',
        dateConfidence: formatDateConfidence(task.dateConfidence),
        submitMethod: task.submitMethod || '待确认',
        missingFields: normalizeMissingFields(task.missingFields),
        materials: normalizeMaterials(task.materialsText || task.materials),
        priority: formatPriority(task.priority),
        status: formatStatus('draft'),
        evidenceText: getEvidenceDisplayText(task.evidenceText)
      }))
    })
  }
})

function normalizeTasks(tasks) {
  return tasks.map((task, index) => {
    const priority = normalizePriority(task.priority)
    const priorityIndex = getPriorityIndex(priority)
    const materials = normalizeMaterialsList(task.materials)
    return decorateTask({
      ...task,
      priority,
      enterDelay: Math.min(145 + index * 55, 310),
      priorityIndex,
      priorityLabel: PRIORITIES[priorityIndex].label,
      materialsText: materials.join('、')
    })
  })
}

function decorateTask(task) {
  const dateConfidence = normalizeDateConfidence(task.dateConfidence)
  const priority = normalizePriority(task.priority)
  const hasWarnings = Array.isArray(task.warnings) && task.warnings.length > 0
  const materialsList = splitMaterials(task.materialsText || normalizeMaterialsList(task.materials).join('、'))
  const submitMethod = String(task.submitMethod || '').trim()
  const missingFieldsList = normalizeMissingFieldsList(task.missingFields, {
    deadline: task.deadline,
    submitMethod,
    materialsList
  })
  const evidenceDisplayText = getEvidenceDisplayText(task.evidenceText)
  return {
    ...task,
    priority,
    submitMethod,
    dateConfidence,
    dateConfidenceLabel: formatDateConfidence(dateConfidence),
    materialsList,
    missingFields: missingFieldsList,
    missingFieldsList,
    missingFieldsText: missingFieldsList.join('、'),
    evidenceDisplayText,
    editing: Boolean(task.editing),
    showPriority: priority !== 'medium',
    hasWarnings,
    showMediumConfidence: dateConfidence === 'medium',
    showLowConfidence: dateConfidence === 'low' && hasWarnings
  }
}

function toSavableTask(task) {
  const materials = splitMaterials(task.materialsText)
  return {
    taskName: task.taskName,
    deadline: task.deadline,
    dateConfidence: normalizeDateConfidence(task.dateConfidence),
    priority: normalizePriority(task.priority),
    submitMethod: String(task.submitMethod || '').trim(),
    missingFields: normalizeMissingFieldsList(task.missingFields, {
      deadline: task.deadline,
      submitMethod: task.submitMethod,
      materialsList: materials
    }),
    materials,
    evidenceText: task.evidenceText,
    warnings: task.warnings || []
  }
}

function splitMaterials(text) {
  return String(text || '')
    .split(/[、,，\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function normalizeDateConfidence(dateConfidence) {
  if (['high', 'medium', 'low'].includes(dateConfidence)) return dateConfidence
  return 'low'
}

function normalizePriority(priority) {
  if (['high', 'medium', 'low'].includes(priority)) return priority
  return 'medium'
}

function getPriorityIndex(priority) {
  const index = PRIORITIES.findIndex((item) => item.value === priority)
  return index >= 0 ? index : 1
}

function normalizeMaterialsList(materials) {
  if (Array.isArray(materials)) return materials.map((item) => String(item).trim()).filter(Boolean)
  return splitMaterials(materials)
}

function normalizeMissingFieldsList(missingFields, task) {
  const list = Array.isArray(missingFields)
    ? missingFields.slice()
    : String(missingFields || '').split(/[、,，\n]/)

  if (!task.deadline) list.push('截止时间')
  if (!String(task.submitMethod || '').trim()) list.push('提交方式')

  return list
    .map((item) => String(item).trim())
    .filter(Boolean)
    .filter((item, index, items) => items.indexOf(item) === index)
}

function getEvidenceDisplayText(evidenceText) {
  const evidence = String(evidenceText || '').trim()
  return evidence || '暂无明确证据，需人工确认。'
}

function getNearestDeadline(tasks) {
  const deadlines = tasks
    .map((task) => task.deadline)
    .filter(Boolean)
    .sort()
  return deadlines[0] || ''
}

function createEditBackup(task) {
  return {
    taskName: task.taskName,
    deadline: task.deadline,
    materialsText: task.materialsText,
    submitMethod: task.submitMethod,
    priority: task.priority,
    priorityIndex: task.priorityIndex,
    priorityLabel: task.priorityLabel,
    evidenceText: task.evidenceText,
    dateConfidence: task.dateConfidence,
    missingFields: task.missingFields || [],
    warnings: task.warnings || []
  }
}

function formatScenarioLabel(scenario) {
  const map = {
    counselor_notice: '辅导员通知',
    course_assignment: '课程作业',
    course_deadline: '课程作业',
    class_announcement: '班级公告',
    competition_registration: '竞赛报名',
    club_activity: '社团通知',
    application_job: '申请/求职',
    general_notice: '群通知'
  }
  return map[scenario] || '群通知'
}
