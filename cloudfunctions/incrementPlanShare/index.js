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
    const result = await db.collection('ddl_plans')
      .where({ shareId })
      .update({
        data: {
          shareCount: _.inc(1),
          updatedAt: db.serverDate()
        }
      })

    if (!result.stats || result.stats.updated === 0) throw new Error('分享计划不存在')

    await logUsage(OPENID, 'incrementPlanShare', true, '')
    return {
      success: true
    }
  } catch (error) {
    await logUsage(OPENID, 'incrementPlanShare', false, error.message)
    return {
      success: false,
      errorMessage: error.message || '记录分享失败，请稍后重试'
    }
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
