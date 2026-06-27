const SCENARIO_MAP = {
  counselor_notice: 'counselor_notice',
  course_assignment: 'course_assignment',
  course_deadline: 'course_assignment',
  class_announcement: 'class_announcement',
  competition_registration: 'competition_registration',
  club_activity: 'club_activity',
  application_job: 'application_job',
  notice: 'counselor_notice',
  course: 'course_assignment',
  email: 'class_announcement',
  application: 'application_job',
  job: 'application_job',
  other: 'general_notice'
}

const VAGUE_DATE_WARNING = '原通知中的时间表达不明确，需人工确认。'

const VAGUE_DATE_PATTERN = /本周五|下周前|月底前|尽快|近期|这几天|后续通知|另行通知/

function parseTextToTasks(rawText, sourceType = 'other') {
  const text = normalizeText(rawText)
  const scenario = inferScenario(text, sourceType)
  const deadlineInfo = extractDeadline(text)
  const materials = extractMaterials(text)
  const submitMethod = extractSubmitMethod(text)
  const taskName = inferTaskName(text, scenario, materials)
  const missingFields = buildMissingFields(text, deadlineInfo, materials, submitMethod)
  const warnings = buildWarnings(text, deadlineInfo, materials)

  return {
    title: inferTitle(text, taskName),
    scenario,
    summary: buildSummary(text, taskName, deadlineInfo, materials, submitMethod),
    tasks: [
      {
        taskName,
        deadline: deadlineInfo.deadline,
        priority: inferPriority(text, deadlineInfo),
        submitMethod,
        missingFields,
        materials,
        evidenceText: extractEvidence(text, deadlineInfo, materials, submitMethod),
        dateConfidence: deadlineInfo.confidence,
        warnings
      }
    ],
    replyDraft: buildReplyDraft(text, scenario),
    warnings
  }
}

function normalizeText(rawText) {
  return String(rawText || '')
    .replace(/\r/g, '\n')
    .replace(/\s+\n/g, '\n')
    .replace(/\n\s+/g, '\n')
    .trim()
}

function inferTitle(text, taskName) {
  const firstLine = text.split('\n').find(Boolean) || taskName
  return trimToLength(firstLine.replace(/[：:。；;]+$/, ''), 28)
}

function inferScenario(text, sourceType) {
  if (hasCourseAssignment(text)) return 'course_assignment'
  if (/投递|面试|笔试|实习|JD|岗位|求职|简历|Cover Letter/i.test(text)) return 'application_job'
  if (/竞赛|比赛|contest|competition|参赛/i.test(text)) return 'competition_registration'
  if (/社团|协会|活动/.test(text)) return 'club_activity'
  if (/班级公告|班级通知/.test(text)) return 'class_announcement'
  if (/辅导员|班委|统计|收集|班群/.test(text)) return 'counselor_notice'
  if (/申请|护照|成绩单|推荐信|作品集/.test(text)) return 'application_job'
  return SCENARIO_MAP[sourceType] || 'general_notice'
}

function inferTaskName(text, scenario, materials) {
  const courseAssignment = extractCourseAssignmentName(text)
  if (courseAssignment) return `提交 ${courseAssignment}`

  const submitTarget = extractSubmitTarget(text)
  if (submitTarget) return `提交${submitTarget}`

  if (/竞赛|比赛|contest|competition|参赛/i.test(text) && /报名/.test(text)) return '完成竞赛报名'
  if (/投递|面试|笔试|实习|JD|岗位/.test(text)) return '跟进实习/求职事项'
  if (/社团|协会|活动/.test(text) || scenario === 'club_activity') return '完成社团活动事项'
  if (/辅导员|班委|统计|收集/.test(text) || scenario === 'counselor_notice') return '完成班级通知事项'
  if (/申请|护照|成绩单|推荐信/.test(text) || scenario === 'application_job') return '准备申请/求职材料'
  if (/作业|DDL|课程|提交|考试|quiz|assignment/i.test(text)) return '完成课程任务'
  if (materials.length > 0) return `提交${materials[0]}`
  return '处理通知事项'
}

function hasCourseAssignment(text) {
  return /Assignment\s*\d*|Lab\s*\d*|Quiz\s*\d*|Project\s*\d*|Homework\s*\d*|作业|实验报告|实验|课程|DDL|COMP\d+/i.test(text)
}

function extractCourseAssignmentName(text) {
  const codeWithWork = text.match(/([A-Z]{2,}\d{3,}\s+(?:Assignment|Lab|Quiz|Project|Homework)\s*\d*)/i)
  if (codeWithWork) return cleanTaskTarget(codeWithWork[1])

  const namedEnglishWork = text.match(/([\u4e00-\u9fffA-Za-z0-9]+(?:\s+[\u4e00-\u9fffA-Za-z0-9]+){0,4}\s+(?:Assignment|Lab|Quiz|Project|Homework)\s*\d*)/i)
  if (namedEnglishWork) return cleanTaskTarget(namedEnglishWork[1])

  const spacedChineseWork = text.match(/([\u4e00-\u9fffA-Za-z0-9]+(?:\s+[\u4e00-\u9fffA-Za-z0-9]+){0,4}\s+(?:第[一二三四五六七八九十\d]+次)?(?:作业|实验报告|实验|小测|报告)\s*\d*)/)
  if (spacedChineseWork) return cleanTaskTarget(spacedChineseWork[1])

  const namedChineseWork = text.match(/([\u4e00-\u9fffA-Za-z0-9]+(?:第[一二三四五六七八九十\d]+次)?(?:作业|实验报告|实验|小测|报告)\s*\d*)/)
  if (namedChineseWork) return cleanTaskTarget(namedChineseWork[1])

  const workOnly = text.match(/((?:Assignment|Lab|Quiz|Project|Homework)\s*\d*)/i)
  if (workOnly) return cleanTaskTarget(workOnly[1])

  const chineseWork = text.match(/((?:课程)?作业\s*\d*|实验\s*\d*|小测\s*\d*)/)
  if (chineseWork) return cleanTaskTarget(chineseWork[1])

  return ''
}

function cleanTaskTarget(target) {
  return String(target || '')
    .replace(/^[:：,，、和\s]+|[:：,，、和\s]+$/g, '')
    .replace(/^(?:同学们|各位同学|各位|同学|请大家|通知|班群通知|微信群通知)[:：,，、\s]*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractSubmitTarget(text) {
  const patterns = [
    /前\s*提交\s*([^，,。；;\n]+)/,
    /需(?:要)?提交\s*([^，,。；;\n]+)/,
    /请[^，,。；;\n]{0,20}?提交\s*([^，,。；;\n]+)/,
    /提交材料\s*[:：]\s*([^。；;\n]+)/
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (!match) continue
    const materials = splitMaterials(match[1])
    if (materials.length > 0) return materials[0]
  }

  return ''
}

function extractDeadline(text) {
  const chineseDate = text.match(/(20\d{2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?\s*(?:(\d{1,2})\s*[:：点时]\s*(\d{1,2})?)?/)
  if (chineseDate) return formatDeadline(chineseDate)

  const dashedDate = text.match(/(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\s*(?:(\d{1,2})\s*[:：]\s*(\d{1,2}))?/)
  if (dashedDate) return formatDeadline(dashedDate)

  return {
    deadline: '',
    confidence: 'low'
  }
}

function formatDeadline(match) {
  const year = match[1]
  const month = pad2(match[2])
  const day = pad2(match[3])
  const hour = pad2(match[4] || '23')
  const minute = pad2(match[5] || '59')

  return {
    deadline: `${year}-${month}-${day} ${hour}:${minute}`,
    confidence: match[4] ? 'high' : 'medium'
  }
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

function extractMaterials(text) {
  const found = []

  const patterns = [
    /材料(?:包括|包含|有|为)\s*[:：]?\s*([^。；;\n]+)/,
    /材料\s*[:：]\s*([^。；;\n]+)/,
    /提交材料\s*[:：]\s*([^。；;\n]+)/,
    /需(?:要)?提交\s*([^，,。；;\n]+)/,
    /需要\s*([^，,。；;\n]+)/,
    /准备\s*([^，,。；;\n]+)/,
    /前\s*提交\s*([^，,。；;\n]+)/,
    /提交\s*([^，,。；;\n]+)/
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (!match) continue
    splitMaterials(match[1]).forEach((item) => {
      if (item && !found.includes(item)) found.push(item)
    })
    if (found.length > 0) break
  }

  return found
}

function extractSubmitMethod(text) {
  const platform = extractKnownSubmitPlatform(text)
  if (platform) return platform

  const patterns = [
    /(?:通过|在|用|使用)\s*([^，,。；;\n]{1,30}?)\s*(?:提交|上传|递交)/i,
    /(?:提交|上传|递交)(?:到|至|在)\s*([^，,。；;\n]{1,30})/i,
    /(?:发送|发)(?:到|至|给)\s*([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|[^，,。；;\n]{1,30})/i,
    /(?:邮箱|邮件)\s*[:：]?\s*([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/i,
    /(?:线下|现场)(?:提交|递交|交到|交至)?\s*([^，,。；;\n]{1,30})/
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (!match) continue
    const method = cleanSubmitMethod(match[1])
    if (method) return method
  }

  return ''
}

function extractKnownSubmitPlatform(text) {
  const platforms = [
    { pattern: /Moodle/i, label: 'Moodle' },
    { pattern: /Canvas/i, label: 'Canvas' },
    { pattern: /Blackboard/i, label: 'Blackboard' },
    { pattern: /Gradescope/i, label: 'Gradescope' },
    { pattern: /WebCMS/i, label: 'WebCMS' },
    { pattern: /问卷星/, label: '问卷星' },
    { pattern: /腾讯文档/, label: '腾讯文档' },
    { pattern: /金山文档/, label: '金山文档' },
    { pattern: /群接龙/, label: '群接龙' }
  ]

  const hit = platforms.find((item) => item.pattern.test(text))
  if (hit) return hit.label

  const email = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)
  if (email) return email[0]

  if (/(?:提交|上传|递交|发送|发|交)(?:到|至|在)?\s*(?:班级群|微信群|群里|群内)/.test(text)) return '微信群'
  if (/(?:班级群|微信群|群里|群内)\s*(?:提交|上传|递交|发送|发|交)/.test(text)) return '微信群'

  return ''
}

function cleanSubmitMethod(method) {
  const cleaned = String(method || '')
    .replace(/^[:：,，、和\s]+|[:：,，、和\s]+$/g, '')
    .replace(/^(?:请|大家|各位|同学们|同学)/, '')
    .replace(/(?:提交|上传|递交|即可|完成).*$/i, '')
    .trim()

  return isDeadlineLikeSubmitMethod(cleaned) ? '' : cleaned
}

function isDeadlineLikeSubmitMethod(method) {
  const value = String(method || '').trim()
  if (!value) return false

  if (/20\d{2}\s*(?:年|[-/.])/.test(value)) return true
  if (/\d{1,2}\s*[:：]\s*\d{2}/.test(value)) return true
  if (/本周|下周|月底|尽快|近期|这几天|后续通知|另行通知/.test(value)) return true
  if (/(?:前|之前|截止)$/.test(value) && /(?:\d|周|月|日|号|天)/.test(value)) return true

  return false
}

function splitMaterials(text) {
  return String(text || '')
    .replace(/^(?:材料)?(?:包括|包含|有|为)?[:：,，、和\s]+/g, '')
    .replace(/^(?:提交|准备|需要|需提交|材料)[:：,，、和\s]+/g, '')
    .split(/[、,，]|和|及/)
    .map(cleanMaterial)
    .filter((item) => item.length > 0 && item.length <= 40)
    .filter((item) => !VAGUE_DATE_PATTERN.test(item))
    .filter((item, index, list) => list.indexOf(item) === index)
}

function cleanMaterial(item) {
  return String(item || '')
    .replace(/^[:：,，、和\s]+|[:：,，、和\s]+$/g, '')
    .replace(/^请(?:大家|各位同学|各位)?/, '')
    .replace(/^在?\s*20\d{2}.*?前\s*/, '')
    .replace(/^于?\s*20\d{2}.*?前\s*/, '')
    .trim()
}

function inferPriority(text, deadlineInfo) {
  if (/紧急|尽快|马上|今天|明天|DDL|截止|必须/.test(text)) return 'high'
  if (deadlineInfo.deadline) return 'medium'
  return 'low'
}

function buildSummary(text, taskName, deadlineInfo, materials, submitMethod) {
  const parts = [taskName]
  if (deadlineInfo.deadline) parts.push(`截止时间：${deadlineInfo.deadline}`)
  if (submitMethod) parts.push(`提交方式：${submitMethod}`)
  if (materials.length > 0) parts.push(`材料：${materials.join('、')}`)
  if (parts.length === 1) parts.push(trimToLength(text, 42))
  return parts.join('；')
}

function buildMissingFields(text, deadlineInfo, materials, submitMethod) {
  const missing = []
  if (!deadlineInfo.deadline) missing.push('截止时间')
  if (!submitMethod && /提交|上传|递交|发送|发到|发至|交到|交至/i.test(text)) missing.push('提交方式')
  if (materials.length === 0 && /材料|提交材料|需提交|需要|准备|申请/.test(text)) missing.push('材料清单')
  return missing
}

function buildWarnings(text, deadlineInfo, materials) {
  const warnings = []
  if (!deadlineInfo.deadline) warnings.push('截止时间不明确，需人工确认')
  if (!deadlineInfo.deadline && hasVagueDatePhrase(text)) warnings.push(VAGUE_DATE_WARNING)
  if (materials.length === 0 && /材料|提交|准备|申请/.test(text)) warnings.push('材料信息不完整，需人工确认')
  if (/签证|法律|医疗|投资|录取结果|offer保证/i.test(text)) {
    warnings.push('仅整理待办信息，不提供法律、签证、医疗、投资或录取结论')
  }
  return warnings
}

function hasVagueDatePhrase(text) {
  return VAGUE_DATE_PATTERN.test(text)
}

function extractEvidence(text, deadlineInfo, materials, submitMethod) {
  const sentences = text.split(/[。；;\n]/).map((item) => item.trim()).filter(Boolean)
  const evidence = sentences.find((sentence) => {
    const hasDeadline = deadlineInfo.deadline && /\d{4}|截止|DDL|前/.test(sentence)
    const hasMaterial = materials.some((item) => sentence.includes(item))
    const hasSubmitMethod = submitMethod && sentence.includes(submitMethod)
    return hasDeadline || hasMaterial || hasSubmitMethod
  })
  return evidence || trimToLength(text, 80)
}

function buildReplyDraft(text, scenario) {
  const needReply = scenario === 'school_email' || /回复|确认|邮件|收到|能否|是否/.test(text)
  if (!needReply) {
    return {
      needReply: false,
      subject: '',
      body: ''
    }
  }

  return {
    needReply: true,
    subject: 'Re: 关于通知事项的确认',
    body: '您好，我已收到并了解相关要求。我会按时完成所需事项。如有需要补充的信息，请您告诉我。谢谢！'
  }
}

function trimToLength(text, maxLength) {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength - 1)}…`
}

module.exports = {
  parseTextToTasks
}
