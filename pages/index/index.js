const PARSE_STAGES = [
  { label: '正在识别截止时间…' },
  { label: '正在整理材料…' },
  { label: '正在生成 DDL 卡片…' }
]

Page({
  data: {
    rawText: '',
    loading: false,
    parseStages: PARSE_STAGES,
    parseStageIndex: 0,
    parseStageText: PARSE_STAGES[0].label
  },

  onUnload() {
    this.stopParseStages()
  },

  onTextInput(event) {
    this.setData({ rawText: event.detail.value })
  },

  useSample() {
    this.setData({
      rawText: '同学们，COMP9444 Assignment 1 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf、代码、README。请大家不要迟交。'
    })
  },

  clearText() {
    this.setData({ rawText: '' })
  },

  async handleParse() {
    const rawText = this.data.rawText.trim()
    if (!rawText) {
      wx.showToast({ title: '请先粘贴文字', icon: 'none' })
      return
    }

    this.setData({
      loading: true,
      parseStageIndex: 0,
      parseStageText: PARSE_STAGES[0].label
    })
    this.startParseStages()
    const sourceType = 'auto'

    try {
      const response = await wx.cloud.callFunction({
        name: 'parseTextToTasks',
        data: { rawText, sourceType }
      })
      const result = response.result || {}
      if (!result.success) throw new Error(result.errorMessage || '整理失败')

      const parseCount = wx.getStorageSync('localParseCount') || 0
      wx.setStorageSync('localParseCount', parseCount + 1)
      wx.setStorageSync('latestParseResult', {
        rawText,
        sourceType,
        importId: result.importId,
        parsed: result.result
      })

      await wait(220)
      this.stopParseStages()
      wx.navigateTo({ url: '/pages/result/result' })
    } catch (error) {
      wx.showToast({
        title: error.message || '整理失败，请检查云函数',
        icon: 'none'
      })
    } finally {
      this.stopParseStages()
      this.setData({ loading: false })
    }
  },

  startParseStages() {
    this.stopParseStages()
    let stageIndex = 0
    this.parseStageTimer = setInterval(() => {
      stageIndex = (stageIndex + 1) % PARSE_STAGES.length
      this.setData({
        parseStageIndex: stageIndex,
        parseStageText: PARSE_STAGES[stageIndex].label
      })
    }, 560)
  },

  stopParseStages() {
    if (!this.parseStageTimer) return
    clearInterval(this.parseStageTimer)
    this.parseStageTimer = null
  }
})

function wait(duration) {
  return new Promise((resolve) => setTimeout(resolve, duration))
}
