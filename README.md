# DDL 小助手

DDL 小助手是一个微信群通知的 DDL 整理和分享工具。当前版本已支持 Stage 1 的手动整理与个人待办，也支持 Stage 2 的分享卡：用户手动复制微信群里的辅导员通知、课程作业、班级公告、竞赛报名、社团活动或申请/求职通知，粘贴到小程序后生成可编辑的 DDL 待办清单，并可把整理后的分享卡发回微信群，让同学保存到自己的待办。

核心句：

> 复制群通知，一键生成全班可保存的 DDL 清单。

当前版本仍然只使用手动粘贴文本，不会自动读取微信群消息或聊天记录。分享卡只包含整理后的任务快照，不保存完整原始粘贴文本。

![DDL 小助手运行截图](运行截图/运行.png)

## 当前范围：Stage 1 + Stage 2

已支持：

- 手动粘贴群通知原文。
- 生成 DDL 任务卡片。
- 展示截止时间、时间可信度、材料、优先级、AI 判断依据和人工确认提示。
- 展示提交方式，例如 Moodle、邮箱、问卷星、腾讯文档或微信群。
- 检查缺失信息，例如截止时间、提交方式或材料清单。
- 模糊时间不伪造精确日期，例如“本周五”“下周前”“月底前”“尽快”“近期”“这几天”会标记为低可信度。
- 保存前编辑任务。
- 保存到我的待办。
- 在我的待办中标记完成/未完成。
- 轻量表格视图。
- 复制 Markdown 表格。
- 复制班级版 DDL 清单，方便手动发回微信群。
- 生成分享卡。
- 通过 `shareId` 打开分享详情页。
- 同学从分享详情页保存共享任务到自己的待办。
- 防止同一用户重复导入同一个分享卡。
- 基础分享、打开和导入统计。

暂不支持：

- OCR。
- PDF 上传。
- 图片上传。
- 自动读取微信群聊天记录。
- 订阅提醒或定时提醒。
- 真实 AI API Key。
- Excel/CSV 导出。
- 支付、会员、完整日历系统。
- 生产 MCP 文件或生产 SKILL.md 文件。

## 目录结构

```text
app.js
app.json
app.wxss
pages/
  index/    首页，手动粘贴群通知并调用 parseTextToTasks
  result/   编辑整理结果、查看 AI 判断依据、表格预览、复制班级清单、保存任务、生成分享卡
  plan/     分享详情页，按 shareId 读取共享 DDL 计划并导入到我的待办
  tasks/    查看我的待办、列表/表格切换、筛选、标记完成
  me/       使用概览和版本说明
utils/
  table.js  Markdown 表格格式化工具
  share.js  分享卡 payload、预览和分享路径工具
cloudfunctions/
  parseTextToTasks/
  saveTasks/
  getMyTasks/
  generateReplyDraft/
  createSharedPlan/
  getSharedPlan/
  importSharedPlan/
  incrementPlanShare/
docs/superpowers/
  specs/
  plans/
```

## 手动配置

### 1. 配置 AppID

打开 `project.config.json`，把：

```json
"appid": "touristappid"
```

改成你自己的微信小程序 AppID。仅本地游客测试可以暂时不改。

### 2. 配置云开发环境 ID

打开 `app.js`，把：

```js
envId: 'your-cloudbase-env-id'
```

改成你的云开发环境 ID。

### 3. 创建云数据库集合

在微信开发者工具中进入“云开发”面板，创建 5 个集合：

- `users`
- `imports`
- `tasks`
- `usage_logs`
- `ddl_plans`

### 4. 部署云函数

在微信开发者工具左侧找到 `cloudfunctions`，分别右键以下目录：

- `parseTextToTasks`
- `saveTasks`
- `getMyTasks`
- `generateReplyDraft`
- `createSharedPlan`
- `getSharedPlan`
- `importSharedPlan`
- `incrementPlanShare`

选择“上传并部署：云端安装依赖”。

## 本地测试

本项目有 Node 单元测试，用于验证 mock parser、保存字段标准化、Markdown 表格格式化和页面兼容逻辑。

```bash
npm test
```

预期看到全部测试通过。

## 微信开发者工具手动测试

1. 用微信开发者工具导入当前项目目录。
2. 确认 `project.config.json` 的 AppID 和 `app.js` 的云环境 ID 已配置。
3. 创建 5 个集合：`users`、`imports`、`tasks`、`usage_logs`、`ddl_plans`。
4. 上传并部署 8 个云函数：`parseTextToTasks`、`saveTasks`、`getMyTasks`、`generateReplyDraft`、`createSharedPlan`、`getSharedPlan`、`importSharedPlan`、`incrementPlanShare`。
5. 打开首页，确认副标题是“复制群通知，一键生成全班可保存的 DDL 清单。”
6. 点击“填入示例”或手动粘贴一段微信群通知。
7. 点击“生成待办”。
8. 在整理结果页检查任务标题、截止时间、提交方式、时间可信度、材料、优先级、AI 判断依据和提示。
9. 用“本周五前提交报名表”“尽快补充材料”等文本测试模糊时间，确认不会生成虚假精确截止时间，并显示“有信息需要人工确认。”
10. 在整理结果页编辑任意字段后点击“保存到我的待办”。
11. 切换到“我的待办”，确认任务按截止日期展示，并能标记完成/未完成。
12. 点击“复制班级 DDL 清单”，确认剪贴板里是适合手动发回微信群的文本。
13. 在结果页和我的待办页切换表格视图，确认包含“时间可信度”“提交方式”“待确认信息”和“AI 判断依据”列。
14. 点击“复制表格”，确认剪贴板里是 Markdown 表格。
15. 回到结果页，点击“生成分享卡”，确认出现分享预览，包含标题、任务数量、最近截止、材料、需确认数量和“由 DDL 小助手整理”。
16. 生成分享卡后点击“查看分享卡”，确认跳转到 `/pages/plan/plan?shareId=xxx`。
17. 在分享详情页点击“保存到我的待办”，确认任务进入当前用户的“我的待办”。
18. 重复打开同一个分享卡，确认页面显示已保存状态，不能重复导入。
19. 在生成分享卡后回到结果页修改任务，确认“分享给同学”不可用，并提示需要重新生成分享卡。

## AI 接入说明

`cloudfunctions/parseTextToTasks/parser.js` 当前是 mock parser。后续接入真实 AI 时，建议只替换 `parseTextToTasks` 内部实现，继续保持同样 JSON 输出结构：

```json
{
  "title": "string",
  "scenario": "counselor_notice | course_assignment | class_announcement | competition_registration | club_activity | application_job | general_notice",
  "summary": "string",
  "tasks": [
    {
      "taskName": "string",
      "deadline": "YYYY-MM-DD HH:mm or empty string",
      "dateConfidence": "high | medium | low",
      "priority": "high | medium | low",
      "submitMethod": "string",
      "missingFields": ["截止时间 | 提交方式 | 材料清单"],
      "materials": ["string"],
      "evidenceText": "string",
      "warnings": ["string"]
    }
  ],
  "replyDraft": {
    "needReply": true,
    "subject": "string",
    "body": "string"
  },
  "warnings": ["string"]
}
```

不要把真实 AI API Key 放进小程序前端。真实密钥只能放在云函数环境变量或云端密钥管理中。

## 隐私与安全

- 用户必须手动粘贴群通知文本。
- 小程序不自动读取微信群消息或聊天记录。
- 页面不展示 `_openid`。
- 云函数使用 `cloud.getWXContext().OPENID` 识别当前用户。
- `getMyTasks` 只返回当前用户的任务。
- `saveTasks` 更新状态时同时校验 `_id` 和 `_openid`。
- 解析结果保存前可编辑。
- 日期或材料不明确时显示人工确认提示。
