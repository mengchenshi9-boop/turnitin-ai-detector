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
- 2026-11-28 · Maker chose build: On this version's preview: / and /account/ load promptly for a signed-out visitor (auth bootstrap makes a single auth call, treats 401/signed-out as a state, ne — why: QA run run_08ec307b-cc4-infra-qa blocked with 10 findings, all in the built pages, none caused by the owner's missing keys: both tools provably run on this preview (verify-live: browser estimate 2065 words → 11% Low in 1s; deep-scan free in (from run_08ec307b-cc4-infra-qa)
- 2026-11-28 · 服务器契约（2026-11-28 起）：/api/auth/me 对未登录访客一律返回 200 {authenticated:false}，绝不返回裸 401；前端启动只发一次认证请求、不重试。另设公开聚合端点 /api/stats/estimates 只返回真实完成计数（整数、无个人数据），供首页诚实证明区（T8）使用。不要把这两条改回 401/隐藏。 — why: 未登录时 auth/me 反复 401 造成每次页面加载 3 次失败请求、6 条控制台报错，QA 的 30–45 秒导航等待被它拖挂（这是 / 与 /account/ 加载挂起的根因证据）；T8 的"真实完成计数"必须有数据源端点，前端不能编造。 (from run_08ec307b-cc4-infra-qa)

## Open issues
- 2026-11-28 · 首页首屏的草稿已通过 self_check_draft（无缺陷、无提示），但 render_draft 连续多轮返回 site_browser_busy:no_free_browser，至今没有真实渲染图。 — why: 站长的 Cloudflare 浏览器并发额度被占满，属于平台资源拥堵、不是设计或草稿缺陷；下一轮浏览器空闲时用空 edits 重发即可补画，不要重写草稿。 (from run_d7bf8ec4-0ef-design)

## Lessons
- 2026-11-28 · Result copy may name a download only as a clearly-labelled Pro stored-report feature, never as part of what the free in-tab result hands the visitor. — why: QA sent it back on / (from copy agent)
- 2026-11-28 · 结果面板最小完整态＝分数与档位同框：只有百分数、没有 LOW/MEDIUM/HIGH 档位标签时，verify-live 以 "11% undefined" 判失败。完整结果态还须：每个被标句子给模式名+一句话理由、固定一段人话解释百分数含义、误报与局限说明（含"仅在英文上验证"）——这是对照行 T2 与 diff-1 的上线门槛，不是润色。 — why: run_08ec307b-cc4 的 verify-live control result 因缺档位标签失败；差异化检查确认 T2/diff-1 未建、route 结果态渲染的是联系表单而非结果。 (from run_08ec307b-cc4-infra-qa)
- 2026-11-28 · 「工具未挂载」的报错可能是标记缺失而非工具缺失：本轮两件工具在 verify-live 里都真实跑通（2065 词 → 11% Low；深扫免费通道 13%），QA 仍报 tool-spec-unmounted，根因是界面缺少探针标记属性。规则：挂载任何工具界面时必须同时带 data-capability="工具id"、主按钮 data-jtbd-action、示例 data-shipsite-example 与 data-shipsi — why: run_08ec307b-cc4-infra-qa 的 10 条阻断里，工具功能完好却因标记缺失被全部判挂；这类缺陷 grep 一分钟就能自查出来。 (from run_08ec307b-cc4-infra-qa)
- 2026-11-28 · $SHIPSITE_DEV_WORKER / $SHIPSITE_PREVIEW_WORKER / $SHIPSITE_PRODUCTION_WORKER hold Worker NAMES, not hostnames: curl them at `https://$SHIPSITE_DEV_WORKER.mengchenshi9.workers.dev` (a URL without the .workers.dev suffix  — why: The events-route verification sat unverified for a whole turn because the curl URL was built from the bare name. (from run_08ec307b-cc4)
- 2026-11-28 · Layout traps that produced the 1473px/556px home overflow, all fixed in recipe-styles.ts: (1) any `display:grid` without an explicit `grid-template-columns` sizes its implicit track to the CHILDREN'S MAX-CONTENT (unwrapp — why: QA's ruler measured / at 1473px (1440) and 556px (390) across four rounds; the overflowing elements were invisible to rect probes at times (implicit tracks, pseudo-level sizing) and each fix shifted the symptom, so the next run must not reintroduce bare grids  (from run_08ec307b-cc4)
