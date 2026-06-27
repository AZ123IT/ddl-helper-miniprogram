App({
  globalData: {
    envId: 'your-cloudbase-env-id'
  },

  onLaunch() {
    if (!wx.cloud) {
      console.warn('当前基础库不支持云开发，请升级微信开发者工具')
      return
    }

    // 上线前请把 envId 改成自己的云开发环境 ID。
    wx.cloud.init({
      env: this.globalData.envId,
      traceUser: true
    })
  }
})
