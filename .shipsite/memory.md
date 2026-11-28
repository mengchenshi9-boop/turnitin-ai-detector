# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-11-28 · 首页首屏的草稿已通过 self_check_draft（无缺陷、无提示），但 render_draft 连续多轮返回 site_browser_busy:no_free_browser，至今没有真实渲染图。 — why: 站长的 Cloudflare 浏览器并发额度被占满，属于平台资源拥堵、不是设计或草稿缺陷；下一轮浏览器空闲时用空 edits 重发即可补画，不要重写草稿。 (from run_d7bf8ec4-0ef-design)

## Lessons
- 2026-11-28 · $SHIPSITE_DEV_WORKER / $SHIPSITE_PREVIEW_WORKER / $SHIPSITE_PRODUCTION_WORKER hold Worker NAMES, not hostnames: curl them at `https://$SHIPSITE_DEV_WORKER.mengchenshi9.workers.dev` (a URL without the .workers.dev suffix  — why: The events-route verification sat unverified for a whole turn because the curl URL was built from the bare name. (from run_08ec307b-cc4)
- 2026-11-28 · Layout traps that produced the 1473px/556px home overflow, all fixed in recipe-styles.ts: (1) any `display:grid` without an explicit `grid-template-columns` sizes its implicit track to the CHILDREN'S MAX-CONTENT (unwrapp — why: QA's ruler measured / at 1473px (1440) and 556px (390) across four rounds; the overflowing elements were invisible to rect probes at times (implicit tracks, pseudo-level sizing) and each fix shifted the symptom, so the next run must not reintroduce bare grids  (from run_08ec307b-cc4)
