# Stage 2 Freeze Report

## Product

Product name: DDL 小助手

Core sentence:

> 复制群通知，一键生成全班可保存的 DDL 清单。

Freeze status: Stage 2 manual WeChat DevTools testing has passed.

## Stage 1 Completed Scope

Stage 1 is the manually pasted WeChat group notice to personal DDL checklist workflow.

- Manual paste group notice.
- Generate DDL tasks.
- Evidence-first review cards.
- Compact AI 判断依据 bottom sheet.
- Edit before save.
- Save to my tasks.
- Mark done / undone.
- Table view.
- Copy Markdown table.
- Copy class DDL checklist.
- Vague date warning.
- Premium UI/UX.

## Stage 2 Completed Scope

Stage 2 is the shareable DDL plan loop for sending a cleaned DDL plan back to a WeChat group.

- Create shareable DDL plan.
- Generate shareId.
- Store shared plan in ddl_plans.
- Result page 生成分享卡.
- Share preview.
- 分享给同学.
- Plan detail page /pages/plan/plan?shareId=xxx.
- Save shared tasks to my todo.
- Duplicate import prevention.
- Basic share/open/import counts.

## Cloud Database Collections

- users
- imports
- tasks
- usage_logs
- ddl_plans

## Cloud Functions

- parseTextToTasks
- saveTasks
- getMyTasks
- generateReplyDraft
- createSharedPlan
- getSharedPlan
- importSharedPlan
- incrementPlanShare

## Final QA Status

- npm test: 41/41 pass.
- JS syntax check passed.
- JSON parse check passed.
- WXML handler binding check passed.
- Forbidden feature scan passed.
- Manual WeChat DevTools Stage 2 sharing-loop test passed.

## Manual WeChat DevTools Checklist

Before treating this as the frozen Stage 2 build in WeChat DevTools:

1. Open the mini program home page.
2. Paste a group notice, for example:

   ```text
   同学们，COMP9444 Assignment 1 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf、代码、README。
   ```

3. Tap 生成待办.
4. Confirm the result page generates DDL task cards.
5. Confirm task title, deadline, materials, submission method, warnings, and AI 判断依据 display correctly.
6. Tap 编辑 on a task.
7. Modify a field such as materials or submission method.
8. Save the edit and confirm the review card updates.
9. Tap 生成分享卡.
10. Confirm the share preview appears.
11. Confirm the share preview includes title, task count, nearest deadline, materials, warning count, and 由 DDL 小助手整理.
12. Tap 查看分享卡.
13. Confirm navigation opens /pages/plan/plan?shareId=xxx.
14. Confirm the plan detail page loads by shareId.
15. Confirm the plan page shows clean header, task cards, materials, warnings, and compact AI 判断依据.
16. Tap 保存到我的待办.
17. Confirm the shared tasks are imported into the current user's own tasks.
18. Reopen the same share card with the same user.
19. Confirm duplicate import is prevented and the page shows the already saved state.
20. Open CloudBase and check ddl_plans.
21. Confirm the shared plan record exists and includes shareId, task snapshot, requiredMaterials, and share/open/import counts.
22. Check tasks.
23. Confirm imported tasks include sourceShareId, sourcePlanTitle, importedAt, and importedFromSharedPlan.
24. Return to the result page after a share card is generated.
25. Edit a task and confirm sharing is disabled until the share card is regenerated.

Stage 1 regression checks:

1. Paste notice text still works.
2. Parser still extracts deadline, materials, submission method, evidence, and warnings.
3. Vague dates still avoid fake precise deadlines and show manual confirmation warnings.
4. Edit before save still works.
5. Save to my tasks still works.
6. Mark done / undone still works.
7. Task filters still work.
8. Table view still works.
9. Copy Markdown table still works.
10. Copy class DDL checklist still works.
11. AI 判断依据 bottom sheet still works.
12. High-confidence precise dates do not show unnecessary confidence warnings.

## Explicit Non-Goals Still Not Implemented

- No automatic WeChat chat record reading.
- No reminders.
- No OCR.
- No PDF upload.
- No image upload.
- No real AI API.
- No payment.
- No membership.
- No full calendar.

## Next Possible Stage

Stage 3 can be designed later, but should not be implemented as part of this freeze.

Possible Stage 3 topics:

- Subscription reminders.
- Weekly DDL summary.
- Optional OCR/PDF only if explicitly approved later.

Do not implement Stage 3 until it is separately designed and approved.
