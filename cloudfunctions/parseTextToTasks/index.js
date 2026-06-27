const cloud = require('wx-server-sdk')
const { parseTextToTasks } = require('./parser')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const rawText = String(event.rawText || event.text || '').trim()
  const sourceType = event.sourceType || 'other'
  let importId = ''

  try {
    if (!rawText) throw new Error('请输入需要整理的文字')
    if (rawText.length > 5000) throw new Error('文字太长，请先压缩到5000字以内')

    await ensureUser(OPENID)

    const importResult = await db.collection('imports').add({
      data: {
        _openid: OPENID,
        rawText,
        sourceType,
        parseStatus: 'success',
        createdAt: db.serverDate()
      }
    })
    importId = importResult._id

    // 当前为 mock parser。以后接真实模型时，只替换 parser 内部实现。
    const parsed = parseTextToTasks(rawText, sourceType)

    await db.collection('users').where({ _openid: OPENID }).update({
      data: {
        totalParseCount: _.inc(1),
        freeCountToday: _.inc(1),
        updatedAt: db.serverDate()
      }
    })
    await logUsage(OPENID, 'parseTextToTasks', true, '')

    return {
      success: true,
      importId: importResult._id,
      result: parsed
    }
  } catch (error) {
    if (rawText && !importId) {
      await recordFailedImport(OPENID, rawText, sourceType)
    }
    await logUsage(OPENID, 'parseTextToTasks', false, error.message)
    return {
      success: false,
      errorMessage: error.message || '整理失败，请稍后重试'
    }
  }
}

async function recordFailedImport(openid, rawText, sourceType) {
  try {
    await db.collection('imports').add({
      data: {
        _openid: openid,
        rawText,
        sourceType,
        parseStatus: 'failed',
        createdAt: db.serverDate()
      }
    })
  } catch (error) {
    console.error('记录失败导入失败', error)
  }
}

async function ensureUser(openid) {
  const existing = await db.collection('users').where({ _openid: openid }).limit(1).get()
  if (existing.data.length > 0) return

  await db.collection('users').add({
    data: {
      _openid: openid,
      freeCountToday: 0,
      totalParseCount: 0,
      createdAt: db.serverDate(),
      updatedAt: db.serverDate()
    }
  })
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
