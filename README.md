# CES 2027 · 计算前沿 / COMPUTE FRONTIER

一个只关心“电脑”的 CES 2027 中文展前情报站：**产品库 · 每 2 小时更新的新闻 · 可溯源 AI 问答 · CNY 模拟选装**。

- 线上地址：<https://wangchenming725.github.io/ces-2027-compute/>
- 仓库：<https://github.com/wangchenming725/ces-2027-compute>
- 数据截至：2026-12-26（产品/新闻）；模拟选装与价格参考更新至 2026-12-29（CES 2027 尚未开幕；展期 2027-01-06 至 01-09）
- 定位：独立编辑的展前情报项目，不是 CES / CTA / NVIDIA / DeepSeek 或任何厂商的官方网站。

![首页预览](docs/preview-home.png)

## 已实现的功能

| 要求 | 实现 |
| --- | --- |
| 每 2 小时实时更新 | GitHub Actions `23 */2 * * *`（UTC）抓取 11 个中英文 RSS/Atom 源，筛选 → 去重 → 机翻 → 关联产品 → 校验 → 提交并部署 Pages。源站故障时保留上次数据。客户端也会在更新窗口后自动拉取新数据。 |
| 产品 / 新闻两个板块 | 28 项 CES 2027 产品与平台线索（含整机、平台、迷你主机、显示、存储），22 条人工精选新闻 + 自动快讯；产品详情含规格、价格、看点、口径提醒与来源；另设 10 个主题的「方法与来源」页。 |
| 接入 AI 问答 | 右下角「问 AI」/ 首页 AI 区。默认在浏览器内做 RAG 检索并按意图生成带引用回答（不联网）；「联网增强」可直连 DeepSeek 官方 API（用户自备 Key，仅存 sessionStorage），未填 Key 时尝试免费备用模型，任何失败自动回退本地检索。 |
| 分类、索引与搜索 | 5 个产品分类 + 16 个品牌索引 + 信息状态筛选；全站 `Ctrl/⌘ K` 搜索（产品、新闻、选装件）；产品库/新闻页各自有站内搜索与筛选；支持 URL 参数分享筛选结果。 |
| 模拟选装 | 「自选装机」：**138 款在售参考件 + 5 款 CES 2027 新品部件 = 143 个选装条目**。12 个分组全部达到「11 款以上已定价产品、至少 10 个不同价位」：CPU 13、主板 12、内存 11、显卡 13、SSD 11（另 1 款 CES 新品）、散热 11、机箱 11、电源 11、显示器 12（另 4 款 CES 新品）、键盘 11、鼠标 11、耳机 11。覆盖 ¥75–¥1,799 外设、¥299–¥1,799 电源、¥89–¥1,199 散热、¥129–¥1,499 机箱、¥619–¥6,499 显示器、¥879–¥2,399 的 2TB SSD；卡片按价格由低到高排列，标题显示分组款数；实时兼容校验、CNY 估算合计、游戏/创作指数、FPS 估算、峰值功耗；**9 套已验证预设**；「产品清单」：勾选 CES 2027 产品并查看已知价、待公布项、规格摘要。 |
| 暗色高级视觉 | 自研暗色编辑设计系统（参考消费电子与 AI 产品站点的克制、技术感，不复刻官方页面）；28 张原创 SVG 概念插画 + 主视觉 + OG 图；无外链图片、无外部字体。 |
| 最少算力 | 纯静态 HTML/CSS/ES Modules，无框架、无构建依赖、无 CDN、无 Web 字体、无统计/追踪；图片全部轻量 SVG；本地检索与本地选装计算不消耗服务端算力；AI 在线增强为显式开关。 |

另含：全部 28 项产品的分类详情页、新闻文章页、方法页、404、移动端适配、`prefers-reduced-motion`、键盘可达（搜索面板、菜单、焦点态）、`robots.txt`、`sitemap.xml`、manifest、PWA 图标、结构化数据。

## 目录结构

```text
.
├─ site/                       ← GitHub Pages 发布的静态目录
│  ├─ index.html               单页壳；hash 路由（#/products、#/product/:id、#/article/:id、#/build、#/about）
│  ├─ assets/css/style.css     设计系统与响应式
│  ├─ assets/js/
│  │  ├─ app.js                路由、站内搜索、全局事件、滚动/刷新调度
│  │  ├─ data.js               数据装载、检索索引、实体查询
│  │  ├─ core.js               图标、转义、CNY/日期/存储等工具
│  │  ├─ views.js              首页/产品/详情/新闻/文章/方法/404 视图
│  │  ├─ builder.js            模拟选装 UI（按价格排序、分组款数）与 localStorage/URL 状态
│  │  ├─ builder-core.js       纯函数：兼容、功耗、性能、预算（浏览器与 Node 共用）
│  │  └─ assistant.js          本地 RAG 意图问答 + 可选在线增强
│  ├─ assets/art/              28 张产品概念 SVG + hero.svg（由脚本生成）
│  ├─ data/                    site.json / products.json / news.json / parts.json
│  └─ manifest / robots / sitemap / favicon / OG / icons
├─ scripts/
│  ├─ build-content.py         由 research/ 生成产品、选装数据、站点配置
│  ├─ make-art.py              生成全部 SVG、OG 图与图标（Pillow 仅用于 OG/PNG 图标）
│  ├─ curated-news.json        人工编辑的新闻/分析（自动更新不会覆盖）
│  ├─ update.mjs               RSS/Atom 抓取 → 筛选 → 去重 → 翻译 → 关联 → 写回 news.json
│  ├─ validate.mjs             CI 校验：数据形态、来源、兼容规则、9 套预设总价、每组 11+ 款/10+ 价位的覆盖门槛
│  ├─ test-site.mjs + cdp-helper.mjs  本地 Chromium/CDP 端到端 QA（可选，仅开发用）
│  └─ make-art.py 等
├─ research/                   调研快照与证据（pcs.json / components.json / feeds.json / notes）
├─ .github/workflows/update.yml  每 2 小时更新并部署 Pages
├─ package.json                ESM 声明与便捷脚本（无需 npm install）
└─ docs/                       预览图
```

## 本地运行

要求 Node.js ≥ 22（用于更新/校验脚本）；Python 3 + Pillow 仅在重新生成数据/插画时需要。

```bash
# 1) 预览（无需安装依赖）
python3 -m http.server 8099 --directory site
# 打开 http://127.0.0.1:8099/

# 2) 拉取最新快讯（联网）
node scripts/update.mjs

# 3) 校验数据、兼容规则与预设总价
node scripts/validate.mjs

# 4) 可选：从 research/ 重新生成产品与选装数据（会保留自动快讯）
python3 scripts/build-content.py

# 5) 可选：重新生成 SVG / OG / 图标
python3 scripts/make-art.py
```

浏览器回归测试（可选，需要本机 Chrome 以 `--remote-debugging-port=9222` 启动，并先运行本地预览）：

```bash
node scripts/test-site.mjs          # 本地全流程（搜索、筛选、选装、AI、移动端…）
node scripts/test-online.mjs       # 线上 Pages 冒烟测试
node scripts/test-online-ai.mjs    # 线上「联网增强」路径测试
```

## 数据口径（重要）

- **状态四级**：`官方发布 / 官方预热 / 媒体报道 / 传闻`。产品页与新闻页均显示状态；传闻与报道未经厂商确认，不当作正式发布。
- **整机价格**：截至 2026-12-26，CES 2027 产品绝大多数没有官方人民币定价。本站显示“待公布”，保留有来源的海外参考价，但**不换算、不估算国行价**。
- **选装价格**：138 个在售参考件为 **2026-12 中国大陆含税估算参考**（原 48 款沿用 2026-12-26 锚点；2026-12-29 新增 90 款，优先取 ZOL 中关村在线 2026-12 报价库、IT168 显示器导购等同日公开页面，无直接报价的按同档行情推算并标为 estimate/低置信度），非官方定价；内存与显卡波动最大，促销/地区仓/国补会造成 ±10–30% 或更大差异。每个配件带 `priceNote`、区间与置信度。**RTX 5080 / 5090 当前处于明显溢价区间**（2026-12 渠道参考约 ¥21,270 / ¥24,399），`priceNote` 已明确标注这是特定 AIB 活动价/渠道参考，不是官方建议零售价；RTX 5060 Ti / RX 9060 XT / RX 9070 为对应时点参考价。**RTX 5060 于 2026-12-29 复核后由 ¥3,399 下调至 ¥2,899**（ZOL 报价：七彩虹约 ¥2,699、微星 GAMING TRIO OC 约 ¥2,899），紧凑 mATX 预设总价随之由 ¥14,476.37 变为 ¥13,976.37。5 个 CES 2027 新品部件（ROG 4 款 OLED、KIOXIA EG8）继续标有“CES 2027 新品”，**价格待公布、暂不计入合计与预算比较**；发布/定价后更新为参考价即可计入。
- **CES 新品如何进入选装**：所有已收录的 CES 2027 产品都已在「产品清单」可勾选；能确定兼容性的部件（当前 5 项）已加入自选装对应槽位。后续有官方规格与价格的新品，按 `research/components.json → components` 的同一结构补入（`status: "ces-2027"`，有价格后改为 `current` 或直接填 `priceCny`），重新运行 `build-content.py` 与 `validate.mjs` 即可通过 CI 自动部署，无需改前端。官方未定价的新品保持待公布，不用估算冒充官方价。
- **性能**：整机只引用厂商/来源口径并标注“非实测”；模拟器中的游戏/创作指数与 FPS 为站内估算。游戏指数以 **RTX 5070 Ti≈100** 为基准，可超过 100；创作指数为 0–100；FPS 按 GPU/CPU 相对指数外推并施加 CPU 上限。公式见「方法与来源」页与 `site/data/parts.json → formula`。
- **兼容校验**：覆盖 CPU 插槽、内存类型、主板板型、显卡长度、散热扣具/限高/解热、电源功率/接口/长度、内存马甲避让、M.2 代际；不覆盖 BIOS 版本、背线空间、显卡越肩/厚度、CPU EPS 数量、个体装配差异与静音/温度。结果只是可解释的检查清单，不是“保证点亮”。
- **概念插画**：全部为本站原创矢量编辑插画，不是官方产品图；`Credit` 仅作为兼容性/产品标识使用，不暗示合作。
- **自动快讯**：由 RSS/Atom 机器筛选与机器翻译（MyMemory 优先，Google Translate 兜底），可能有错译/标题党/重复；每条都带原始来源，文章页有自动生成声明。快讯不会改写产品库规格与价格，但会自动挂到相关产品页。
- **“所有”的边界**：本站尽力收录截至数据截止日与 CES 2027 有关的已确认发布与可靠前瞻，但 CES 参展商数以千计，未官方确认或与电脑无关的发布不会收录。Acer / MSI 的 CES 2027 整机截至 2026-12-26 没有可靠一手信息，因此产品库未收录其整机（MSI 的 Z990 等主板预热除外）。后续官方信息出现会补充。

## 更新机制

```text
每 2 小时（UTC 奇数小时 :23）
  → GitHub Actions checkout
  → node scripts/update.mjs
       11 个 RSS/Atom：TechPowerUp、Tom's Hardware、Guru3D、Windows Central、TechRadar、
       KitGuru、TweakTown、The Verge、Phoronix、IT之家、超能网
       只保留明确提及 CES 2027 的 PC 新闻；排除优惠/导购、非电脑品类、公关稿、近重复与人工精选已覆盖的话题；每轮最多追加 6 条；自动快讯最多保留 36 条（45 天）
  → node scripts/validate.mjs
  → 若 site/data/news.json 有变化则提交（bot 身份）
  → actions/configure-pages → upload-pages-artifact(site) → deploy-pages
```

- GitHub 的 `schedule` 是最佳努力触发，可能延迟数分钟；工作流也支持 `workflow_dispatch` 手动触发，push 到 `main` 也会触发构建。
- 抓取失败/限流不会清空数据；翻译失败保留原文（英文）。
- 产品库是人工核验内容，**不会**被快讯自动改写；需要编辑在获得官方信息后更新 `research/` 与 `scripts/` 再重新生成。相关新闻会自动出现在产品页。
- 若仓库超过 60 天没有任何活动，GitHub 可能自动停用 public 仓库的计划工作流；CES 期间持续有提交，不会触发此限制。需要时在 Actions 页面重新启用即可。

## AI 问答说明

1. **默认（本地检索）**：`assistant.js` 对 28 个产品/平台、新闻流、143 个选装件与站点口径做关键词与 CJK bigram 检索，按意图（产品、价格、对比、预算装机、解释、最新、列表、趋势、日程）生成带站内链接与来源的回答。**不发送任何问题**，离线可用。
2. **联网增强（默认关闭）**：用户打开开关并发送问题时，将问题与 Top 站内上下文发送到第三方模型。优先使用用户在聊天设置里填入的 DeepSeek API Key（`https://api.deepseek.com/chat/completions`，模型默认 `deepseek-chat`，可改）；未配置 Key 或调用失败时尝试免费备用模型（Pollinations `openai-fast`）；再失败则回退本地检索。Key 只存在 `sessionStorage`，不写入仓库/不经过本站服务器。
3. **会承认不知道**：未收录的显卡型号（如 RTX 6090）、未上市价格、无来源的规格会被明确拒绝编造。
4. **局限**：本地检索是模板化、可解释的回答，不是通用大模型；联网增强可能受第三方限流、CORS 或模型幻觉影响。价格、规格与兼容性请以标注来源与人工复核为准。

> 部署版本没有内置任何 API Key；站点不存在“官方 DeepSeek 密钥”。如需开箱即用的在线问答，请填入自己的 Key 或接入你自己的代理。

## 部署（GitHub Pages）

仓库已配置 `.github/workflows/update.yml`：

1. 仓库 **Settings → Pages → Build and deployment → Source: GitHub Actions**。
2. 推到 `main` 即触发首次构建并发布到 <https://wangchenming725.github.io/ces-2027-compute/>。
3. 工作流需要权限：`contents: write`（提交快讯）、`pages: write`、`id-token: write`；Actions 的默认 `GITHUB_TOKEN` 已足够。
4. 若推 workflow 文件时使用 `gh` OAuth 登录，token 需要 `workflow` scope（本仓库已配置）。
5. 自定义域名可将 `site/CNAME` 加入仓库并配置 DNS；当前使用默认 `github.io` 地址。

## QA 摘要（2026-12-29 选装库扩充后）

- `node scripts/validate.mjs`：通过（28 产品 / 40 新闻（22 精选 + 18 自动，随抓取变化）/ 143 配件（138 在售 + 5 CES 2027 新品）/ 9 预设；9 套预设全部“可点亮”，总价与数据一致，已知插槽冲突会被拦截）。新增覆盖门槛逐组校验「已定价在售件 ≥ 11」且「不同价格数 ≥ 10」，任一品类不达标 CI 会失败。
- Chromium 端到端（1440×1000 与 390×844）：首页、搜索、产品筛选/搜索/重置/品牌、产品详情、加入清单、新闻分类/搜索/重置、文章、选装预设/不兼容提示/切换/产品清单/灵感组合、方法页、404、移动菜单与移动聊天均通过；0 JS 异常、0 console error；无横向溢出。
- 本地 Chromium/Edge 无头端到端（1440×1000 与 390×844）全部通过：首页、搜索、产品库 28 项与筛选、新闻/文章、默认 / AMD / Ryzen 9 / Ultra 9 / RTX 5090 预设（¥13,873 / ¥26,056.37 / ¥31,368 / ¥31,918 / ¥49,113）、12 个分组均 ≥11 个可选件、键盘/鼠标/耳机各 11 款归类正确、选项按价格升序、CES 2027 新品的待公布价处理、AI 本地问答、方法页、404、移动端菜单与聊天；0 JS 异常、0 console error、无横向溢出。
- 预设总价复核：1080p 入门 ¥13,873；紧凑 mATX ¥13,976.37（RTX 5060 更新后）；2K 均衡 ¥23,663；2K 高帧 ¥26,056.37；本地 AI 创作 ¥29,308；480Hz 双修旗舰 ¥31,368；Ultra 9 创作旗舰 ¥31,918；双 X3D 旗舰 ¥33,768；RTX 5090 旗舰 ¥49,113。9 套全部“可点亮”。
- 线上 Pages 冒烟：本次扩充后待部署完成后复核（部署后访问 <https://wangchenming725.github.io/ces-2027-compute/#/build>，确认 143 个选装条目与 12 个分组款数）。
- 自动更新：push 与 `workflow_dispatch` 两条路径均已实际跑通并部署成功；一次手动触发曾遇到 GitHub 侧 artifact 暂态失败，重跑后恢复，工作流已加入 rebase 容错。
- 联网增强：不填 Key 的免费备用模型路径已在线上返回有效回答（显示“免费在线备用模型”标签）；DeepSeek 官方直连路径已实现并做错误回退，但未用真实 Key 做端到端验证。
- 数据/算力：站点无后端、无第三方脚本、无字体文件；首屏只加载 1 个 CSS + ES modules + 4 个小 JSON；产品插画按需懒加载。构建不依赖 npm 包。

## 许可与声明

- 代码：MIT（见 [LICENSE](LICENSE)）。文字、数据编排与原创插画：建议注明来源「CES 2027 · 计算前沿」。
- 第三方商标、产品名、新闻标题与引用的来源内容归各自权利人所有；本站仅作评论、报道与信息汇编之用。
- 发现事实错误或来源问题，请开 GitHub Issue，并附上对应来源；我们优先修正，而不是删除来源。
