# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-11-28 · 绝不放宽或改写站点自己的门（checks/verify-live.mjs 等）来让已知缺失的功能过关：门必须同时断言访客可见不变量的两半——文案承诺了什么、结果真的交付了什么。深扫门 verify-live.mjs:232 曾被改成『无下载控件』即通过，而文案仍承诺 PDF，QA 把这次改门单独列为新阻断。 — why: run_1a8a4c0a-a2c：被改宽的门祝福了平台上线门恰好判失败的『承诺了却给不出』状态；诚实的修法是改文案与断言完整不变量，不是改门。 (from run_1a8a4c0a-a2c-infra-qa)

## Product decisions
- 2026-11-28 · Maker chose build: On this version's preview, for a signed-out visitor (free-first launch — no Google sign-in, no payments connected): (1) NO page offers sign-in or purchase: remo — why: QA run run_1a8a4c0a-a2c blocked with 14 findings, all in the built pages and none caused by missing owner keys: every page still carries sign-in/payment residue although the site launches free-first; the deep-scan result copy promises a PDF (from run_1a8a4c0a-a2c-infra-qa)
- 2026-11-28 · 免费优先上线期（站长接入 Google 登录与支付之前）：任何页面不得出现登录控件（data-shipsite-google-login）或指向 /api/auth/google/start 等登录/支付路由的入口；付费档可完整展示权益但按钮一律『Coming soon』，今天无物可买。计划里的 Pro 承诺不变，GOOGLE_CLIENT_ID/SECRET 与支付通道接入后原样恢复。 — why: QA commerce 规则：免费优先启动不得卖出还接不通的东西；7 个页面因残留登录控件在 run_1a8a4c0a-a2c 一轮内全数被阻断。 (from run_1a8a4c0a-a2c-infra-qa)
- 2026-11-28 · 免费版结果区（估计与深扫）绝不出现 PDF/下载/导出字样：PDF 报告导出是 Pro 权益（D14，仅限售卖档），PRD T15 冻结决定免费层不建 PDF 下载入口；结果区加购点只用『Try a cloud deep scan』措辞指向 /pricing/。若 QA 把缺陷路由成『直接给免费版发下载』，那是与冻结定价契约冲突的路由——改文案是正解；只有平台步骤被证实为无条件要求下载（文案不提 PDF 也失败）时，才回到计划层面重议  — why: 平台真实使用步骤 real-use-download 只要结果文案提到 PDF 就要求下载可点，已连续两轮因 lib/ui-strings.ts:99,102 仍提 PDF 而阻断；原 m1teul 的『可作明确 Pro 标注』放宽版被证实不够——该步骤是机械匹配，结果区一个 PDF 字样都不能有（本条并入并取代 m1teul）。 (from run_1a8a4c0a-a2c-infra-qa)
- 2026-11-28 · Maker chose build: On this version's preview: / and /account/ load promptly for a signed-out visitor (auth bootstrap makes a single auth call, treats 401/signed-out as a state, ne — why: QA run run_08ec307b-cc4-infra-qa blocked with 10 findings, all in the built pages, none caused by the owner's missing keys: both tools provably run on this preview (verify-live: browser estimate 2065 words → 11% Low in 1s; deep-scan free in (from run_08ec307b-cc4-infra-qa)
- 2026-11-28 · 服务器契约（2026-11-28 起）：/api/auth/me 对未登录访客一律返回 200 {authenticated:false}，绝不返回裸 401；前端启动只发一次认证请求、不重试。另设公开聚合端点 /api/stats/estimates 只返回真实完成计数（整数、无个人数据），供首页诚实证明区（T8）使用。不要把这两条改回 401/隐藏。 — why: 未登录时 auth/me 反复 401 造成每次页面加载 3 次失败请求、6 条控制台报错，QA 的 30–45 秒导航等待被它拖挂（这是 / 与 /account/ 加载挂起的根因证据）；T8 的"真实完成计数"必须有数据源端点，前端不能编造。 (from run_08ec307b-cc4-infra-qa)

## Open issues
- 2026-11-29 · QA keeps finding: route-3:jtbd-e2e-failed:text-transform:contact-message:tool_primary_action_no_terminal_state: after clicking this surface's primary action its data-state stayed "(none)" for 11.5s (expected "success" or — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_d620c39b-e03)
- 2026-11-29 · QA keeps finding: real-use-download:pro-cloud-deep-scan:pdf: the result is described as PDF but no PDF download was offered, in Chromium — why: it blocked 5 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 5×] (from run_d620c39b-e03)
- 2026-11-28 · Maker chose stop: 站长账号里缺三把密钥：GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET、LLM_API_KEY（站长步骤 S1），以及支付平台还没在 Connections 里接通（站长步骤 S2）。"Pro 云端深度扫描"整条付费通道——登录、订阅校验、服务端扫描、存档报告、PDF 导出——代码早已建成，唯 — why: 三个阻断发现同属一处：平台真实使用步骤要求深扫结果提供 PDF 下载，而按冻结定价契约（T15：不建免费 PDF 下载入口；NOT-DO：深扫只售卖不赠送）免费车道不能给下载，付费车道的导出代码已建成但整条 Pro 通道（登录/订阅/服务端）等站长密钥才能运行。连续三轮 build 修复（去 PDF 文案、改门）均无效——本轮结果文案已不含 PDF（mentionsPdf=false）仍在 Chromium 与 WebKit 双双失败，证明该步骤无条件、与文案无关。计划层的改 (from run_ec5c8c5c-816-infra-qa)
- 2026-11-28 · 三个待修侧缺陷（下轮构建一次带上，均不阻断本轮）：(1) DeepScanPanel 仍缺 D16 要求的 data-shipsite-example 与 data-shipsite-example-credit 示例控件（BrowserAiEstimate 已有，深扫面板两轮点名未补）；(2) checks/verify-live.mjs 的 dismiss 断言写错不变量：组件刻意只显示前 3 条被标句（visible.slice( — why: run_ec5c8c5c-816 QA verdict 与 warnings 实测（dismiss 3→3、行集替换、Show dismissed 恢复均正常）；owner_waits 列的 LLM_API_KEY 与 PRD 所需密钥名不一致。 (from run_ec5c8c5c-816-infra-qa)
- 2026-11-28 · 首页首屏的草稿已通过 self_check_draft（无缺陷、无提示），但 render_draft 连续多轮返回 site_browser_busy:no_free_browser，至今没有真实渲染图。 — why: 站长的 Cloudflare 浏览器并发额度被占满，属于平台资源拥堵、不是设计或草稿缺陷；下一轮浏览器空闲时用空 edits 重发即可补画，不要重写草稿。 (from run_d7bf8ec4-0ef-design)

## Lessons
- 2026-11-28 · 深扫 PDF 阻断定性（2026-11-28）：平台 real-use-download 步骤按工具的声明契约生成（tool-specs 写明 "stored report and PDF export"），并经由唯一可达的免费浏览器车道跑到终点后索要下载；免费车道按冻结契约（T15 不建免费 PDF 下载入口、2.3 只售卖不赠送、m1fvcd）不能出现下载，因此三轮 QA 都过不去。定性为站长等待项：GOOGLE_CLIENT_ID — why: run_ec5c8c5c-816 第三轮同因阻断；本轮 mentionsPdf=false 仍双引擎失败，证明步骤无条件、与文案无关；write_prd 被平台决策工具明确拒绝。 (from run_ec5c8c5c-816-infra-qa)
- 2026-11-28 · 结果面板最小完整态＝分数与档位同框：只有百分数、没有 LOW/MEDIUM/HIGH 档位标签时，verify-live 以 "11% undefined" 判失败。完整结果态还须：每个被标句子给模式名+一句话理由、固定一段人话解释百分数含义、误报与局限说明（含"仅在英文上验证"）——这是对照行 T2 与 diff-1 的上线门槛，不是润色。 — why: run_08ec307b-cc4 的 verify-live control result 因缺档位标签失败；差异化检查确认 T2/diff-1 未建、route 结果态渲染的是联系表单而非结果。 (from run_08ec307b-cc4-infra-qa)
- 2026-11-28 · 「工具未挂载」的报错可能是标记缺失而非工具缺失：本轮两件工具在 verify-live 里都真实跑通（2065 词 → 11% Low；深扫免费通道 13%），QA 仍报 tool-spec-unmounted，根因是界面缺少探针标记属性。规则：挂载任何工具界面时必须同时带 data-capability="工具id"、主按钮 data-jtbd-action、示例 data-shipsite-example 与 data-shipsi — why: run_08ec307b-cc4-infra-qa 的 10 条阻断里，工具功能完好却因标记缺失被全部判挂；这类缺陷 grep 一分钟就能自查出来。 (from run_08ec307b-cc4-infra-qa)
- 2026-11-28 · $SHIPSITE_DEV_WORKER / $SHIPSITE_PREVIEW_WORKER / $SHIPSITE_PRODUCTION_WORKER hold Worker NAMES, not hostnames: curl them at `https://$SHIPSITE_DEV_WORKER.mengchenshi9.workers.dev` (a URL without the .workers.dev suffix  — why: The events-route verification sat unverified for a whole turn because the curl URL was built from the bare name. (from run_08ec307b-cc4)
- 2026-11-28 · Layout traps that produced the 1473px/556px home overflow, all fixed in recipe-styles.ts: (1) any `display:grid` without an explicit `grid-template-columns` sizes its implicit track to the CHILDREN'S MAX-CONTENT (unwrapp — why: QA's ruler measured / at 1473px (1440) and 556px (390) across four rounds; the overflowing elements were invisible to rect probes at times (implicit tracks, pseudo-level sizing) and each fix shifted the symptom, so the next run must not reintroduce bare grids  (from run_08ec307b-cc4)
