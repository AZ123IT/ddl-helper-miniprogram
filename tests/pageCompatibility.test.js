const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

test('result page tolerates legacy string materials and invalid priority', async () => {
  const latestParseResult = {
    rawText: '旧缓存',
    sourceType: 'auto',
    importId: 'import-1',
    parsed: {
      scenario: 'course_assignment',
      tasks: [
        {
          taskName: '旧解析任务',
          deadline: '',
          dateConfidence: 'unknown',
          priority: 'unexpected',
          materials: '报名表、学生证',
          evidenceText: '',
          warnings: []
        }
      ],
      replyDraft: {}
    }
  }

  await withPage('result', {
    getStorageSync: () => latestParseResult,
    setStorageSync: () => {},
    showToast: () => {},
    setClipboardData: () => {},
    cloud: { callFunction: async () => ({ result: { success: true, count: 1 } }) }
  }, async (page) => {
    page.onLoad()

    assert.deepEqual(page.data.tasks[0].materialsList, ['报名表', '学生证'])
    assert.equal(page.data.tasks[0].priority, 'medium')
    assert.equal(page.data.tasks[0].priorityLabel, '中')
    assert.equal(page.data.tasks[0].showPriority, false)
    assert.equal(page.data.tableRows[0].materials, '报名表、学生证')
  })
})

test('result page creates a shared plan from edited tasks and tracks share invocation', async () => {
  const latestParseResult = {
    rawText: 'COMP9444 Assignment 1 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf、代码。',
    sourceType: 'auto',
    importId: 'import-1',
    parsed: {
      title: 'COMP9444 Assignment 1',
      scenario: 'course_assignment',
      summary: '提交 COMP9444 Assignment 1',
      tasks: [
        {
          taskName: '提交 COMP9444 Assignment 1',
          deadline: '2026-06-20 23:59',
          dateConfidence: 'high',
          priority: 'medium',
          materials: ['report.pdf', '代码'],
          submitMethod: '',
          evidenceText: 'COMP9444 Assignment 1 请于 2026年6月20日 23:59 前提交',
          warnings: []
        }
      ],
      replyDraft: {}
    }
  }
  const calls = []
  const toasts = []
  const navigations = []

  await withPage('result', {
    getStorageSync: () => latestParseResult,
    setStorageSync: () => {},
    showToast: (message) => toasts.push(message),
    navigateTo: (payload) => navigations.push(payload),
    setClipboardData: () => {},
    cloud: {
      callFunction: async (payload) => {
        calls.push(payload)
        if (payload.name === 'createSharedPlan') {
          return {
            result: {
              success: true,
              shareId: 'sp_1234567890abcdef12345678',
              sharePath: '/pages/plan/plan?shareId=sp_1234567890abcdef12345678'
            }
          }
        }
        if (payload.name === 'incrementPlanShare') {
          return { result: { success: true } }
        }
        return { result: { success: true, count: 1 } }
      }
    }
  }, async (page) => {
    page.onLoad()
    page.startEdit({ currentTarget: { dataset: { index: 0 } } })
    page.onSubmitMethodInput({ currentTarget: { dataset: { index: 0 } }, detail: { value: 'Moodle' } })
    page.finishEdit({ currentTarget: { dataset: { index: 0 } } })

    await page.createSharePlan()

    const createCall = calls.find((call) => call.name === 'createSharedPlan')
    assert.equal(createCall.data.title, 'COMP9444 Assignment 1')
    assert.equal(createCall.data.sourceScenario, 'course_assignment')
    assert.equal(createCall.data.tasks[0].submitMethod, 'Moodle')
    assert.equal(Object.prototype.hasOwnProperty.call(createCall.data, 'rawText'), false)
    assert.equal(page.data.sharePlan.shareId, 'sp_1234567890abcdef12345678')
    assert.equal(page.data.sharePlanDirty, false)
    assert.equal(page.data.shareButtonDisabled, false)

    page.goSharePlan()
    assert.deepEqual(navigations[0], { url: '/pages/plan/plan?shareId=sp_1234567890abcdef12345678' })

    const message = page.onShareAppMessage({ from: 'button' })
    assert.deepEqual(message, {
      title: 'COMP9444 Assignment 1',
      path: '/pages/plan/plan?shareId=sp_1234567890abcdef12345678'
    })
    assert.equal(calls.some((call) => call.name === 'incrementPlanShare'), true)

    page.onMaterialsInput({ currentTarget: { dataset: { index: 0 } }, detail: { value: 'report.pdf、代码、截图' } })
    assert.equal(page.data.sharePlanDirty, true)
    assert.equal(page.data.shareButtonDisabled, true)
    assert.deepEqual(toasts.map((item) => item.title).filter(Boolean), ['分享卡已生成'])
  })
})

test('result page share handler falls back to home when share card is missing', async () => {
  await withPage('result', {
    getStorageSync: () => null,
    setStorageSync: () => {},
    showToast: () => {},
    setClipboardData: () => {},
    cloud: { callFunction: async () => ({ result: { success: true } }) }
  }, async (page) => {
    const message = page.onShareAppMessage({ from: 'menu' })

    assert.deepEqual(message, {
      title: '请先生成分享卡',
      path: '/pages/index/index'
    })
  })
})

test('tasks page tolerates legacy string materials and invalid priority', async () => {
  const toasts = []

  await withPage('tasks', {
    showToast: (message) => toasts.push(message),
    switchTab: () => {},
    setClipboardData: () => {},
    cloud: {
      callFunction: async () => ({
        result: {
          success: true,
          tasks: [
            {
              _id: 'task-1',
              title: '旧保存任务',
              deadline: '',
              dateConfidence: 'unknown',
              priority: 'unexpected',
              status: 'todo',
              materials: '报名表、学生证',
              evidenceText: '',
              warnings: []
            }
          ]
        }
      })
    }
  }, async (page) => {
    await page.loadTasks()

    assert.deepEqual(toasts, [])
    assert.deepEqual(page.data.tasks[0].materialsList, ['报名表', '学生证'])
    assert.equal(page.data.tasks[0].priority, 'medium')
    assert.equal(page.data.tasks[0].priorityLabel, '中优先级')
    assert.equal(page.data.tableRows[0].materials, '报名表、学生证')
  })
})

test('plan page shows missing share card state without shareId', async () => {
  const navigations = []

  await withPage('plan', {
    switchTab: (payload) => navigations.push(payload),
    showToast: () => {},
    cloud: { callFunction: async () => ({ result: { success: false } }) }
  }, async (page) => {
    page.onLoad({})

    assert.equal(page.data.loading, false)
    assert.equal(page.data.errorTitle, '分享卡不存在')
    assert.equal(page.data.errorMessage, '请确认链接是否正确')

    page.goHome()
    assert.deepEqual(navigations[0], { url: '/pages/index/index' })
  })
})

test('plan page loads a shared plan and imports it once', async () => {
  const calls = []
  const toasts = []
  const navigations = []

  await withPage('plan', {
    showToast: (message) => toasts.push(message),
    switchTab: (payload) => navigations.push(payload),
    cloud: {
      callFunction: async (payload) => {
        calls.push(payload)
        if (payload.name === 'getSharedPlan') {
          return {
            result: {
              success: true,
              alreadyImported: false,
              plan: {
                title: 'COMP9444 Assignment 1',
                sourceScenario: 'course_assignment',
                taskCount: 1,
                nearestDeadline: '2026-06-20 23:59',
                warningCount: 0,
                requiredMaterials: ['report.pdf', '代码'],
                tasksSnapshot: [
                  {
                    taskName: '提交 COMP9444 Assignment 1',
                    deadline: '2026-06-20 23:59',
                    dateConfidence: 'high',
                    priority: 'medium',
                    materials: ['report.pdf', '代码'],
                    submissionMethod: 'Moodle',
                    evidenceText: 'COMP9444 Assignment 1 请于 2026年6月20日 23:59 前通过 Moodle 提交',
                    warnings: []
                  }
                ]
              }
            }
          }
        }
        if (payload.name === 'importSharedPlan') {
          return {
            result: {
              success: true,
              alreadyImported: false,
              count: 1,
              taskIds: ['task-1']
            }
          }
        }
        throw new Error(`unexpected function ${payload.name}`)
      }
    }
  }, async (page) => {
    page.setData({ shareId: 'sp_1234567890abcdef12345678' })
    await page.loadSharedPlan()

    assert.equal(calls[0].name, 'getSharedPlan')
    assert.deepEqual(calls[0].data, { shareId: 'sp_1234567890abcdef12345678' })
    assert.equal(page.data.loading, false)
    assert.equal(page.data.plan.title, 'COMP9444 Assignment 1')
    assert.equal(page.data.plan.importButtonDisabled, false)
    assert.equal(page.data.tasks[0].submissionMethodLabel, 'Moodle')

    page.openEvidenceSheet({ currentTarget: { dataset: { index: 0 } } })
    assert.equal(page.data.evidenceSheetVisible, true)
    assert.match(page.data.evidenceSheetText, /COMP9444 Assignment 1/)
    page.closeEvidenceSheet()
    assert.equal(page.data.evidenceSheetVisible, false)

    await page.importSharedPlan()
    assert.equal(calls[1].name, 'importSharedPlan')
    assert.deepEqual(calls[1].data, { shareId: 'sp_1234567890abcdef12345678' })
    assert.equal(page.data.imported, true)
    assert.equal(page.data.plan.importButtonText, '已保存到我的待办')
    assert.equal(page.data.plan.importButtonDisabled, true)
    assert.equal(toasts[0].title, '已保存到我的待办')

    page.goTasks()
    assert.deepEqual(navigations[0], { url: '/pages/tasks/tasks' })
  })
})

test('plan page starts in imported state when shared plan was already imported', async () => {
  await withPage('plan', {
    showToast: () => {},
    switchTab: () => {},
    cloud: {
      callFunction: async () => ({
        result: {
          success: true,
          alreadyImported: true,
          plan: {
            title: '班级 DDL',
            tasksSnapshot: [{ taskName: '提交报名表' }]
          }
        }
      })
    }
  }, async (page) => {
    page.setData({ shareId: 'sp_1234567890abcdef12345678' })
    await page.loadSharedPlan()

    assert.equal(page.data.imported, true)
    assert.equal(page.data.plan.importButtonText, '已保存到我的待办')
    assert.equal(page.data.plan.importButtonDisabled, true)
  })
})

async function withPage(pageName, wxStub, callback) {
  const pageFile = path.join(__dirname, '..', 'pages', pageName, `${pageName}.js`)
  const pageModulePath = require.resolve(pageFile)
  const previousPage = global.Page
  const previousWx = global.wx
  let pageConfig

  delete require.cache[pageModulePath]
  global.Page = (config) => {
    pageConfig = config
  }
  global.wx = wxStub
  require(pageModulePath)

  pageConfig.data = JSON.parse(JSON.stringify(pageConfig.data || {}))
  pageConfig.setData = function setData(data) {
    this.data = {
      ...this.data,
      ...data
    }
  }

  try {
    await callback(pageConfig)
  } finally {
    delete require.cache[pageModulePath]
    global.Page = previousPage
    global.wx = previousWx
  }
}
