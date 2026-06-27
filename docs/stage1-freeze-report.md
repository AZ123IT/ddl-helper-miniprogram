# Stage 1 Freeze Report

## Product

Product name: DDL 小助手

Core sentence:

> 复制群通知，一键生成全班可保存的 DDL 清单。

## Stage 1 Scope

Stage 1 is the manually pasted WeChat group notice to DDL checklist workflow.

- Manual paste group notice.
- Generate DDL tasks.
- Extract deadline, materials, submission method, evidence, and warnings.
- Review mode DDL cards.
- Edit before save.
- Save to my tasks.
- Mark done / undone.
- Table view.
- Copy Markdown table.
- Copy class DDL checklist.
- Compact AI 判断依据 with bottom sheet.
- Vague date warning.

## Explicit Non-Goals

- No automatic WeChat chat record reading.
- No OCR.
- No PDF upload.
- No image upload.
- No reminders.
- No real AI API.
- No Stage 2 sharing loop yet.
- No payment.
- No membership.
- No GitHub upload.

## Current Cloud Functions

- parseTextToTasks
- saveTasks
- getMyTasks
- generateReplyDraft

## Current Cloud Database Collections

- tasks
- users
- imports
- usage_logs

## Final QA Status

- npm test: 23/23 pass.
- JS syntax check passed.
- JSON parse check passed.
- WXML handler binding check passed.
- Forbidden scope scan passed.

## Manual WeChat DevTools Checklist

Before treating this as the frozen Stage 1 build in WeChat DevTools:

1. Open the mini program home page.
2. Confirm the home page asks for 群通知原文 and has no large scenario selector.
3. Paste a group notice such as:

   ```text
   同学们，COMP9444 Assignment 1 请于 2026年6月20日 23:59 前提交，材料包括 report.pdf、代码、README。
   ```

4. Tap 生成待办.
5. Confirm the loading/organizing transition is visible.
6. Confirm the result page opens in card review mode, not edit form mode.
7. Confirm the generated card shows the task title, deadline, materials, and submission method.
8. Confirm materials appear as chips.
9. Confirm high-confidence tasks do not show a prominent 时间较明确 warning.
10. Tap AI 判断依据 / 查看依据 and confirm the bottom sheet opens with the evidence text.
11. Close the evidence bottom sheet.
12. Tap 编辑.
13. Modify a field such as submission method or materials.
14. Save the edit and confirm the review card updates.
15. Tap 保存到我的待办.
16. Open 我的待办.
17. Confirm the saved task displays correctly.
18. Mark the task done.
19. Mark the task undone.
20. Change the status filter and confirm filtering works.
21. Switch to table view and confirm the table displays correctly.
22. Copy the Markdown table and confirm it includes 时间可信度.
23. Return to the result page and copy the class DDL checklist.
24. Confirm the copied checklist is suitable for manually sending back to a WeChat group.
25. Test a vague date notice such as:

   ```text
   各位同学，本周五前提交报名表和学生证照片，近期会统一审核，尽快完成。
   ```

26. Confirm no fake precise deadline is generated.
27. Confirm dateConfidence is low.
28. Confirm the warning says 原通知中的时间表达不明确，需人工确认。

## Stage 2 Entry Note

Stage 2 should start from design only. Do not write Stage 2 code as part of this freeze.

Stage 2 design topics:

- Shareable DDL plan.
- shareId.
- Plan detail page.
- Save shared tasks to my todo.
- share/import count.

Do not implement Stage 2 until it is separately approved.
