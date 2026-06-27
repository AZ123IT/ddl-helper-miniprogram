const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const status = event.status || 'todo'

  try {
    const query = { _openid: OPENID }
    if (status === 'todo' || status === 'done') query.status = status

    const result = await db.collection('tasks')
      .where(query)
      .limit(100)
      .get()

    const tasks = result.data
      .map(stripOpenid)
      .sort(sortByDeadlineAndPriority)

    await logUsage(OPENID, 'getMyTasks', true, '')
    return {
      success: true,
      tasks
    }
  } catch (error) {
    await logUsage(OPENID, 'getMyTasks', false, error.message)
    return {
      success: false,
      errorMessage: error.message || '读取待办失败，请稍后重试',
      tasks: []
    }
  }
}

function stripOpenid(task) {
  const copied = { ...task }
  delete copied._openid
  return copied
}

function sortByDeadlineAndPriority(a, b) {
  const aDeadline = a.deadline || '9999-12-31 23:59'
  const bDeadline = b.deadline || '9999-12-31 23:59'
  if (aDeadline !== bDeadline) return aDeadline.localeCompare(bDeadline)

  const weight = { high: 0, medium: 1, low: 2 }
  return (weight[a.priority] || 1) - (weight[b.priority] || 1)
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
