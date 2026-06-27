const cloud = require('wx-server-sdk')
const {
  buildSharePath,
  generateShareId,
  normalizeSharedPlanInput
} = require('./planNormalizer')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()

  try {
    const normalizedPlan = normalizeSharedPlanInput(event || {})
    const shareId = await createUniqueShareId()
    const now = db.serverDate()
    const data = {
      ...normalizedPlan,
      shareId,
      creatorOpenid: OPENID,
      createdAt: now,
      updatedAt: now
    }

    await db.collection('ddl_plans').add({ data })
    await logUsage(OPENID, 'createSharedPlan', true, '')

    return {
      success: true,
      shareId,
      sharePath: buildSharePath(shareId)
    }
  } catch (error) {
    await logUsage(OPENID, 'createSharedPlan', false, error.message)
    return {
      success: false,
      errorMessage: error.message || '生成分享计划失败，请稍后重试'
    }
  }
}

async function createUniqueShareId() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const shareId = generateShareId()
    const existing = await db.collection('ddl_plans')
      .where({ shareId })
      .limit(1)
      .get()

    if (!existing.data || existing.data.length === 0) return shareId
  }

  throw new Error('生成分享ID失败，请重试')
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
