const STATUS_OPTIONS = [
  { label: '未完成', value: 'todo' },
  { label: '已完成', value: 'done' },
  { label: '全部', value: 'all' }
]

const {
  formatTasksAsMarkdownTable,
  normalizeMaterials,
  normalizeMissingFields,
  formatStatus,
  formatPriority,
  formatDateConfidence
} = require('../../utils/table')

Page({
  data: {
    statusOptions: STATUS_OPTIONS,
    statusIndex: 0,
    viewMode: 'list',
    tasks: [],
    tableRows: [],
    loading: false,
    evidenceSheetVisible: false,
    evidenceSheetText: ''
  },

  onShow() {
    this.loadTasks()
  },

  onStatusChange(event) {
    this.setData({ statusIndex: Number(event.detail.value) })
    this.loadTasks()
  },

  switchView(event) {
    this.setData({ viewMode: event.currentTarget.dataset.view })
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  },

  async loadTasks() {
    this.setData({ loading: true })
    const status = this.data.statusOptions[this.data.statusIndex].value

    try {
      const response = await wx.cloud.callFunction({
        name: 'getMyTasks',
        data: { status }
      })
      const result = response.result || {}
      if (!result.success) throw new Error(result.errorMessage || '加载失败')

      const tasks = (result.tasks || []).map(formatTask)
      this.setData({
        tasks,
        tableRows: buildTableRows(tasks)
      })
    } catch (error) {
      wx.showToast({ title: error.message || '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  toggleExpand(event) {
    const index = Number(event.currentTarget.dataset.index)
    const tasks = this.data.tasks.slice()
    tasks[index].expanded = !tasks[index].expanded
    this.setData({ tasks })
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

  async toggleStatus(event) {
    const taskId = event.currentTarget.dataset.id
    const currentStatus = event.currentTarget.dataset.status
    const nextStatus = currentStatus === 'done' ? 'todo' : 'done'

    try {
      const response = await wx.cloud.callFunction({
        name: 'saveTasks',
        data: {
          action: 'updateStatus',
          taskId,
          status: nextStatus
        }
      })
      const result = response.result || {}
      if (!result.success) throw new Error(result.errorMessage || '更新失败')

      wx.showToast({ title: '已更新', icon: 'success' })
      this.loadTasks()
    } catch (error) {
      wx.showToast({ title: error.message || '更新失败', icon: 'none' })
    }
  },

  toggleTableRowStatus(event) {
    this.toggleStatus(event)
  },

  copyTable() {
    const markdown = formatTasksAsMarkdownTable(this.data.tasks)
    wx.setClipboardData({
      data: markdown,
      success: () => {
        wx.showToast({ title: '表格已复制', icon: 'success' })
      }
    })
  }
})

function formatTask(task, index) {
  const priority = normalizePriority(task.priority)
  const priorityText = {
    high: '高优先级',
    medium: '中优先级',
    low: '低优先级'
  }

  const dateConfidence = normalizeDateConfidence(task.dateConfidence)
  const hasWarnings = Array.isArray(task.warnings) && task.warnings.length > 0
  const materialsList = normalizeMaterialsList(task.materials)
  const submitMethod = String(task.submitMethod || '').trim()
  const missingFieldsList = normalizeMissingFieldsList(task.missingFields, {
    deadline: task.deadline,
    submitMethod,
    materialsList
  })

  return {
    ...task,
    priority,
    submitMethod,
    missingFields: missingFieldsList,
    missingFieldsList,
    missingFieldsText: missingFieldsList.join('、'),
    enterDelay: Math.min(80 + index * 45, 220),
    expanded: false,
    priorityLabel: priorityText[priority],
    dateConfidence,
    dateConfidenceLabel: formatDateConfidence(dateConfidence),
    showMediumConfidence: dateConfidence === 'medium',
    showLowConfidence: dateConfidence === 'low' && hasWarnings,
    materialsList,
    materialsText: materialsList.join('、'),
    evidenceDisplayText: getEvidenceDisplayText(task.evidenceText),
    warningsText: (task.warnings || []).join('；')
  }
}

function buildTableRows(tasks) {
  return tasks.map((task) => ({
    _id: task._id,
    title: task.title || '未命名任务',
    deadline: task.deadline || '无明确截止时间',
    dateConfidence: task.dateConfidenceLabel || formatDateConfidence(task.dateConfidence),
    submitMethod: task.submitMethod || '待确认',
    missingFields: normalizeMissingFields(task.missingFields),
    materials: normalizeMaterials(task.materialsText || task.materials),
    priority: formatPriority(task.priority),
    status: formatStatus(task.status),
    rawStatus: task.status,
    evidenceText: getEvidenceDisplayText(task.evidenceText)
  }))
}

function normalizeDateConfidence(dateConfidence) {
  if (['high', 'medium', 'low'].includes(dateConfidence)) return dateConfidence
  return 'low'
}

function normalizePriority(priority) {
  if (['high', 'medium', 'low'].includes(priority)) return priority
  return 'medium'
}

function normalizeMaterialsList(materials) {
  if (Array.isArray(materials)) return materials.map((item) => String(item).trim()).filter(Boolean)
  return String(materials || '')
    .split(/[、,，\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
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
