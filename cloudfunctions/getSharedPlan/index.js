const cloud = require('wx-server-sdk')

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

    await db.collection('ddl_plans')
      .where({ shareId })
      .update({
        data: {
          openCount: _.inc(1),
          updatedAt: db.serverDate()
        }
      })

    const imported = await db.collection('tasks')
      .where({
        _openid: OPENID,
        sourceShareId: shareId,
        importedFromSharedPlan: true
      })
      .limit(1)
      .get()

    await logUsage(OPENID, 'getSharedPlan', true, '')

    return {
      success: true,
      plan: stripPrivatePlanFields({
        ...plan,
        openCount: Number(plan.openCount || 0) + 1
      }),
      alreadyImported: Array.isArray(imported.data) && imported.data.length > 0
    }
  } catch (error) {
    await logUsage(OPENID, 'getSharedPlan', false, error.message)
    return {
      success: false,
      errorMessage: error.message || '读取分享计划失败，请稍后重试'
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

function validateShareId(shareId) {
  const value = String(shareId || '').trim()
  if (!SHARE_ID_PATTERN.test(value)) throw new Error('无效的分享ID')
  return value
}

function stripPrivatePlanFields(plan) {
  const copied = { ...plan }
  delete copied.creatorOpenid
  return copied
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
