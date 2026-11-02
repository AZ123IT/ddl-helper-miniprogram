const cloud = require('wx-server-sdk')
const {
  buildImportedTasks,
  buildImportLockId,
  hasAlreadyImported,
  isDuplicateKeyError
} = require('./importNormalizer')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command
const SHARE_ID_PATTERN = /^sp_[a-f0-9]{24}$/

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()

  try {
    const shareId = validateShareId(event && event.shareId)
    const plan = await getPlanByShareId(shareId)
    const duplicate = await findExistingImport(OPENID, shareId)

    if (hasAlreadyImported(duplicate)) {
      await logUsage(OPENID, 'importSharedPlan', true, '')
      return {
        success: true,
        alreadyImported: true
      }
    }

    // 先查询再写入不是原子操作：用户连点两次时两个请求都可能通过上面的检查。
    // 用 openid + shareId 作为确定的 _id 写入锁记录，由数据库主键唯一性兜底。
    const lockId = buildImportLockId(OPENID, shareId)
    const locked = await acquireImportLock(lockId, OPENID, shareId)

    if (!locked) {
      await logUsage(OPENID, 'importSharedPlan', true, '')
      return {
        success: true,
        alreadyImported: true
      }
    }

    const now = db.serverDate()
    const tasks = buildImportedTasks(plan, OPENID, now)
    const taskIds = []

    try {
      for (const task of tasks) {
        const result = await db.collection('tasks').add({ data: task })
        taskIds.push(result._id)
      }
    } catch (error) {
      await rollbackImport(lockId, taskIds)
      throw error
    }

    await db.collection('ddl_plans')
      .where({ shareId })
      .update({
        data: {
          importCount: _.inc(1),
          updatedAt: db.serverDate()
        }
      })

    await logUsage(OPENID, 'importSharedPlan', true, '')

    return {
      success: true,
      alreadyImported: false,
      count: taskIds.length,
      taskIds
    }
  } catch (error) {
    await logUsage(OPENID, 'importSharedPlan', false, error.message)
    return {
      success: false,
      errorMessage: error.message || '保存分享任务失败，请稍后重试'
    }
  }
}

async function getPlanByShareId(shareId) {
  const result = await db.collection('ddl_plans')
    .where({ shareId })
    .limit(1)
    .get()

  if (!result.data || result.data.length === 0) throw new Error('分享计划不存在')
  return result.data[0]
}

async function findExistingImport(openid, shareId) {
  return db.collection('tasks')
    .where({
      _openid: openid,
      sourceShareId: shareId,
      importedFromSharedPlan: true
    })
    .limit(1)
    .get()
}

async function acquireImportLock(lockId, openid, shareId) {
  try {
    await db.collection('plan_imports').add({
      data: {
        _id: lockId,
        _openid: openid,
        shareId,
        createdAt: db.serverDate()
      }
    })
    return true
  } catch (error) {
    if (isDuplicateKeyError(error)) return false
    throw error
  }
}

async function rollbackImport(lockId, taskIds) {
  try {
    for (const taskId of taskIds) {
      await db.collection('tasks').doc(taskId).remove()
    }
    await db.collection('plan_imports').doc(lockId).remove()
  } catch (error) {
    console.error('回滚分享导入失败', error)
  }
}

function validateShareId(shareId) {
  const value = String(shareId || '').trim()
  if (!SHARE_ID_PATTERN.test(value)) throw new Error('无效的分享ID')
  return value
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
