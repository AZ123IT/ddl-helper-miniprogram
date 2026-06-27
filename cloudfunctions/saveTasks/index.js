const cloud = require('wx-server-sdk')
const { normalizeDateConfidence, normalizeStringList } = require('./taskNormalizer')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const action = event.action || 'create'

  try {
    if (action === 'updateStatus') {
      return await updateTaskStatus(OPENID, event)
    }

    const tasks = Array.isArray(event.tasks) ? event.tasks : []
    if (tasks.length === 0) throw new Error('没有可保存的任务')

    const createdIds = []
    for (const task of tasks) {
      const data = normalizeTask(OPENID, event.importId || '', task, event.scenario || '')
      const result = await db.collection('tasks').add({ data })
      createdIds.push(result._id)
    }

    await logUsage(OPENID, 'saveTasks', true, '')
    return {
      success: true,
      taskIds: createdIds,
      count: createdIds.length
    }
  } catch (error) {
    await logUsage(OPENID, 'saveTasks', false, error.message)
    return {
      success: false,
      errorMessage: error.message || '保存失败，请稍后重试'
    }
  }
}

function normalizeTask(openid, importId, task, scenario) {
  return {
    _openid: openid,
    importId,
    title: String(task.title || task.taskName || '未命名任务').trim(),
    deadline: String(task.deadline || '').trim(),
    dateConfidence: normalizeDateConfidence(task.dateConfidence),
    submitMethod: String(task.submitMethod || '').trim(),
    missingFields: normalizeStringList(task.missingFields),
    materials: Array.isArray(task.materials) ? task.materials : [],
    priority: normalizePriority(task.priority),
    scenario: String(task.scenario || scenario || 'general_notice'),
    status: 'todo',
    evidenceText: String(task.evidenceText || ''),
    warnings: Array.isArray(task.warnings) ? task.warnings : [],
    createdAt: db.serverDate(),
    updatedAt: db.serverDate()
  }
}

function normalizePriority(priority) {
  if (['high', 'medium', 'low'].includes(priority)) return priority
  return 'medium'
}

async function updateTaskStatus(openid, event) {
  const taskId = event.taskId
  const status = event.status === 'done' ? 'done' : 'todo'
  if (!taskId) throw new Error('缺少任务ID')

  const result = await db.collection('tasks').where({
    _id: taskId,
    _openid: openid
  }).update({
    data: {
      status,
      updatedAt: db.serverDate()
    }
  })

  await logUsage(openid, 'saveTasks', true, '')
  return {
    success: true,
    updated: result.stats.updated,
    status
  }
}

async function logUsage(openid, action, success, errorMessage) {
  try {
    await db.collection('usage_logs').add({
      data: {
        _openid: openid,
        action,
        success,
        errorMessage,
        createdAt: db.serverDate()
      }
    })
  } catch (error) {
    console.error('记录使用日志失败', error)
  }
}
