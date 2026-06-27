# Material Academic + Quiet Pipeline Design

## Goal

Refine Stage 1 UI for DDL 小助手 so the product feels academic, clean, trustworthy, and intentionally designed while keeping the scope limited to manually pasted WeChat group notices.

## Direction

Use a Material Academic visual system:

- Deep graphite text for clarity.
- Soft lavender/off-white page background.
- Near-white card surfaces.
- Muted green-gray as the primary action color.
- Taupe as a restrained academic accent.
- Soft amber for warnings.
- Sage and warm paper chips for extracted deadlines and materials.

## Transition

Use Quiet Pipeline for the `生成待办` interaction:

1. User taps `生成待办`.
2. Input card compresses and softens.
3. Button changes to a refined loading surface with a pulse dot.
4. A compact pipeline panel appears with three rotating/active stages:
   - `正在识别截止时间…`
   - `正在整理材料…`
   - `正在生成 DDL 卡片…`
5. Result page reveals summary first, then task cards with a light stagger.

## Scope

Only Stage 1 UI/UX changes are in scope. No sharing, no `shareId`, no `ddl_plans`, no plan page, no reminders, no upload/OCR/PDF features, and no cloud function behavior changes.
