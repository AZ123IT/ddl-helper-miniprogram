const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()

  try {
    const rawText = String(event.rawText || '').trim()
    const userIntention = String(event.userIntention || '确认收到并按要求完成').trim()
    if (!rawText) throw new Error('缺少原始文字')

    // 当前为 mock 草稿生成器。以后接真实模型时，只替换这里的 wrapper。
    const replyDraft = createReplyDraft(rawText, userIntention)
    await logUsage(OPENID, 'generateReplyDraft', true, '')

    return {
      success: true,
      replyDraft
    }
  } catch (error) {
    await logUsage(OPENID, 'generateReplyDraft', false, error.message)
    return {
      success: false,
      errorMessage: error.message || '生成回复失败，请稍后重试'
    }
  }
}

function createReplyDraft(rawText, userIntention) {
  const isEnglish = /Dear|Hi|Hello|Professor|Best regards/i.test(rawText)

  if (isEnglish) {
    return {
      needReply: true,
      subject: 'Re: Confirmation',
      body: `Dear Sir/Madam,\n\nThank you for your message. I have received the information and will follow the requirements. ${userIntention}\n\nBest regards`
    }
  }

  return {
    needReply: true,
    subject: '回复：事项确认',
    body: `您好，我已收到并了解相关要求。${userIntention}。如有需要我补充的信息，请您告诉我。谢谢！`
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
