Page({
  data: {
    parseCount: 0,
    savedCount: 0,
    cloudTaskCount: 0
  },

  onShow() {
    this.setData({
      parseCount: wx.getStorageSync('localParseCount') || 0,
      savedCount: wx.getStorageSync('localSavedCount') || 0
    })
    this.loadCloudTaskCount()
  },

  async loadCloudTaskCount() {
    try {
      const response = await wx.cloud.callFunction({
        name: 'getMyTasks',
        data: { status: 'all' }
      })
      const result = response.result || {}
      if (!result.success) return

      this.setData({ cloudTaskCount: (result.tasks || []).length })
    } catch (error) {
      console.warn('读取云端任务数失败', error)
    }
  }
})
