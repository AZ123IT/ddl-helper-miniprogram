const {
  getEvidenceDisplayText,
  normalizePlanForDisplay
} = require('./planHelpers')

Page({
  data: {
    shareId: '',
    loading: true,
    errorTitle: '',
    errorMessage: '',
    plan: null,
    tasks: [],
    imported: false,
    importing: false,
    evidenceSheetVisible: false,
    evidenceSheetText: ''
  },

  onLoad(options = {}) {
    const shareId = String(options.shareId || '').trim()
    if (!shareId) {
      this.showError('分享卡不存在', '请确认链接是否正确')
      return
    }

    this.setData({ shareId })
    this.loadSharedPlan(shareId)
  },

  async loadSharedPlan(shareId = this.data.shareId) {
    this.setData({
      loading: true,
      errorTitle: '',
      errorMessage: ''
    })

    try {
      const response = await wx.cloud.callFunction({
        name: 'getSharedPlan',
        data: { shareId }
      })
      const result = response.result || {}
      if (!result.success) throw new Error(result.errorMessage || '分享卡加载失败')

      const plan = normalizePlanForDisplay(result.plan || {}, result.alreadyImported)
      this.setData({
        plan,
        tasks: plan.tasks,
        imported: plan.imported,
        loading: false
      })
    } catch (error) {
      this.showError('分享卡加载失败', error.message || '请稍后再试')
    }
  },

  async importSharedPlan() {
    if (this.data.imported || this.data.importing) return

    this.setData({ importing: true })

    try {
      const response = await wx.cloud.callFunction({
        name: 'importSharedPlan',
        data: { shareId: this.data.shareId }
      })
      const result = response.result || {}
      if (!result.success) throw new Error(result.errorMessage || '保存失败')

      this.markImported()
      wx.showToast({ title: '已保存到我的待办', icon: 'success' })
    } catch (error) {
      wx.showToast({ title: error.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ importing: false })
    }
  },

  markImported() {
    const plan = this.data.plan
      ? {
          ...this.data.plan,
          imported: true,
          importButtonText: '已保存到我的待办',
          importButtonDisabled: true
        }
      : null

    this.setData({
      imported: true,
      plan
    })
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

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  },

  goTasks() {
    wx.switchTab({ url: '/pages/tasks/tasks' })
  },

  showError(errorTitle, errorMessage) {
    this.setData({
      loading: false,
      errorTitle,
      errorMessage,
      plan: null,
      tasks: []
    })
  }
})
