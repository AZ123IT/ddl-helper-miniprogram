# Material Academic + Quiet Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the approved Material Academic visual system and Quiet Pipeline generate transition to the Stage 1 mini program UI.

**Architecture:** Keep existing native WeChat Mini Program pages and cloud functions. Changes are limited to WXML/WXSS and small page-state JS updates for loading stages and visual reveal.

**Tech Stack:** WeChat Mini Program WXML/WXSS/JS, existing CloudBase functions, existing Node test suite.

---

### Task 1: Shared Visual System

**Files:**
- Modify: `app.wxss`

- [ ] Update global page/card/button/chip/warning tokens to the Material Academic palette.
- [ ] Preserve existing global class names so pages do not need structural rewrites.

### Task 2: Homepage Quiet Pipeline

**Files:**
- Modify: `pages/index/index.js`
- Modify: `pages/index/index.wxml`
- Modify: `pages/index/index.wxss`

- [ ] Track `parseStageIndex`, `parseStageText`, and `parseStages`.
- [ ] Render the loading pipeline panel with active/completed stages.
- [ ] Add input-card compress/soften state and subtle progress motion.

### Task 3: Result Page Refinement

**Files:**
- Modify: `pages/result/result.wxml`
- Modify: `pages/result/result.wxss`

- [ ] Keep result default as review cards.
- [ ] Apply Material Academic summary/task/table/bottom-sheet styles.
- [ ] Keep `AI 判断依据 · 查看` collapsed by default.
- [ ] Preserve edit, save, table, and Markdown-copy behavior.

### Task 4: Tasks And Me Page Alignment

**Files:**
- Modify: `pages/tasks/tasks.wxml`
- Modify: `pages/tasks/tasks.wxss`
- Modify: `pages/me/me.wxss`

- [ ] Align saved task cards and table styling with result page.
- [ ] Keep mark done/undone behavior.
- [ ] Make Me page cards calmer and less debug-like.

### Task 5: Verification

**Commands:**
- `npm test`
- `node --check pages/index/index.js && node --check pages/result/result.js && node --check pages/tasks/tasks.js && node --check pages/me/me.js`
- Stage 2/prohibited-feature `rg` scan.

- [ ] Confirm all tests pass.
- [ ] Confirm no Stage 2 files/functions/routes were added.
