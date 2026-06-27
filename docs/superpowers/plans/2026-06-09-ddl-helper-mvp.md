# DDL 小助手 MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a text-only native WeChat Mini Program MVP that parses pasted notices into editable tasks, shows card and table previews, saves through CloudBase cloud functions, and shows saved DDL items.

**Architecture:** The mini program has four pages and four cloud functions. Parser logic is isolated in `cloudfunctions/parseTextToTasks/parser.js` so a real AI provider can replace the mock implementation without changing page code.

**Tech Stack:** Native WeChat Mini Program WXML/WXSS/JS/JSON, WeChat Cloud Development, cloud database, Node.js cloud functions, Node built-in test runner.

---

### Task 1: Parser Contract

**Files:**
- Create: `package.json`
- Create: `cloudfunctions/parseTextToTasks/parser.test.js`
- Create: `cloudfunctions/parseTextToTasks/parser.js`

- [ ] Write a failing test for the parser JSON shape, deadline extraction, materials extraction, and uncertainty warnings.
- [ ] Run `npm test` and verify the parser module is missing.
- [ ] Implement a deterministic mock parser with the required JSON shape.
- [ ] Run `npm test` and verify parser behavior passes.

### Task 2: Cloud Functions

**Files:**
- Create: `cloudfunctions/parseTextToTasks/index.js`
- Create: `cloudfunctions/parseTextToTasks/package.json`
- Create: `cloudfunctions/saveTasks/index.js`
- Create: `cloudfunctions/saveTasks/package.json`
- Create: `cloudfunctions/getMyTasks/index.js`
- Create: `cloudfunctions/getMyTasks/package.json`
- Create: `cloudfunctions/generateReplyDraft/index.js`
- Create: `cloudfunctions/generateReplyDraft/package.json`

- [ ] Add common cloud function patterns using `wx-server-sdk`.
- [ ] Scope all database reads and writes to `OPENID`.
- [ ] Log function calls into `usage_logs`.
- [ ] Keep real AI provider integration as a placeholder wrapper only.

### Task 3: Mini Program Shell

**Files:**
- Create: `project.config.json`
- Create: `app.js`
- Create: `app.json`
- Create: `app.wxss`
- Create: `sitemap.json`

- [ ] Configure cloud init placeholder.
- [ ] Register pages and tabBar.
- [ ] Add global mobile-first styles.

### Task 4: Pages

**Files:**
- Create: `pages/index/index.*`
- Create: `pages/result/result.*`
- Create: `pages/tasks/tasks.*`
- Create: `pages/me/me.*`

- [ ] Build text input and scenario picker.
- [ ] Build editable parse result cards and save flow.
- [ ] Build saved task list with status filter and done toggle.
- [ ] Build usage/history notice page.

### Task 4.5: Table Preview

**Files:**
- Create: `utils/table.js`
- Create: `utils/table.test.js`
- Modify: `pages/result/result.*`
- Modify: `pages/tasks/tasks.*`
- Modify: `README.md`

- [ ] Add Markdown table formatting helpers.
- [ ] Add card/table switch on the result page.
- [ ] Add list/table switch on the saved tasks page.
- [ ] Use horizontal `scroll-view` for mobile table preview.
- [ ] Add copy Markdown table actions.
- [ ] Do not add Excel export, CSV export, OCR, PDF upload, image upload, payment, membership, MCP, or Skill production files.

### Task 5: Documentation and Verification

**Files:**
- Create: `README.md`

- [ ] Document CloudBase env ID configuration.
- [ ] Document collection creation.
- [ ] Document cloud function deployment.
- [ ] Document manual test steps in WeChat Developer Tools.
- [ ] Run Node tests and structural checks.
