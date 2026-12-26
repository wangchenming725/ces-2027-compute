# CES 2027 电脑整机与平台调研笔记

- **信息截止（asOf）**：2026-12-26 11:35（UTC+8）
- **调研范围**：CES 2027 官方日程/发布会；已确认或可靠报道的电脑整机与平台（HP、Dell/Alienware、Lenovo、ASUS、GIGABYTE、LG、Samsung、Intel、AMD、Qualcomm、NVIDIA）
- **交付文件**：`research/pcs.json`（16 个条目：12 个具体整机 + 4 个平台）、本笔记 `research/pcs-notes.md`
- **状态口径**：`official`（CES/厂商正式发布，可为已上市平台）｜`official-preview`（厂商正式公告、预热或展前发布，但未在 CES 2027 正式发布/上市）｜`reported`（可靠媒体引述消息源/泄露，厂商未确认）｜`rumor`（传闻或仅认证推测）

> **重要前提：截至 2026-12-26，CES 2027 尚未开幕。** 本文件是“展前前瞻”，不是展后报道。除 Intel/AMD/Qualcomm/NVIDIA 等平台发布计划与部分整机上市窗口外，绝大多数价格、完整 SKU 与真实性能要等 2027-01-05 至 01-08 才公布。信息可能继续变化。

---

## 一、条目与状态总览

| 状态 | 数量 | 条目 |
|---|---|---|
| official | 2 | Qualcomm Snapdragon X2 Elite/Extreme；NVIDIA RTX Spark（均为已发布平台，CES 2027 为宣讲/展示窗口） |
| official-preview | 10 | HP EliteBook X G3i；HP EliteBook X Flip G3i；HP EliteBook X G3a；HP ZBook Ultra G3a 14；HP ElitePad G2i 13；LG gram Pro AI 2027；GIGABYTE AORUS Master 2027；Alienware 超轻薄游戏本（预告）；ASUS ROG Zephyrus 2027；Intel Core Ultra Series 4（Nova Lake） |
| reported | 3 | HP HyperX OMEN 16 2027；Lenovo ThinkBook 14 VertiFlex；AMD Ryzen AI 500 / Medusa Point（预期） |
| rumor | 1 | Samsung Galaxy Book 7 Pro（14/16） |

**整机/平台拆分**：`laptop` 6（HP G3i、HP Flip G3i、HP G3a、LG gram Pro、ThinkBook 14 VertiFlex、Galaxy Book 7 Pro）｜`mobile-workstation` 1（ZBook Ultra G3a 14）｜`tablet` 1（ElitePad G2i 13）｜`gaming-laptop` 4（HyperX OMEN 16、AORUS Master、Alienware、ROG Zephyrus）｜`platform` 4（Intel、AMD、Qualcomm、NVIDIA）。**具体整机合计 12 个，满足“至少 6 个具体整机”的要求。**

---

## 二、已核实的 CES 2027 官方信息

来源：CTA 新闻稿（2026-11-17）、CES 2027 Keynotes 官方页、CTA Lenovo 新闻稿（2026-10-07）、AMD/Intel/Qualcomm 官方活动页、ASUS/Samsung 官方新闻室。

- **时间**：2027-01-06 至 2027-01-09；**地点**：Las Vegas（LVCC、Venetian Expo、Mandalay Bay、Wynn、Sphere、Fontainebleau 等）；2027 年为 CES 60 周年。
- **Media Days**：2027-01-04、01-05（仅持证媒体/创作者/分析师）。
  - 01-04 15:00 PT：CTA Tech Trends to Watch（Mandalay Bay, Oceanside Ballroom）
  - 01-04 16:00–19:00 PT：CES Unveiled Las Vegas（Mandalay Bay, Shoreline Exhibit Hall，100+ 展商）
  - 01-05 下午：**首次**将部分发布会/导览延伸到 LVCC 展馆现场（Brunswick、Hisense、Bosch）
  - Mandalay Bay 的 Media Days 展商：ADT、AMD、Bosch、Chamberlain Group、Kia、LG Electronics、Siemens、Volkswagen
  - 01-06 10:00 PT 展馆正式开放
- **重点发布会/主题演讲（PT）**：
  - 01-04 19:00 Samsung *The First Look 2027*（Wynn Las Vegas；主题 “The Next Era of TV Begins”，以电视为核心；展区 01-05 至 01-07）
  - 01-05 10:00 **AMD** 新闻发布会主题演讲（Jack Huynh，EVP & GM, Computing and Graphics Group）
  - 01-05 15:00–17:30 **Intel Global Flagship Event**（The Venetian 4F Delfino Ballroom；仅限受邀，Intel.com/CES 公开直播；“look at the future of silicon”）
  - 01-05 15:00 ASUS 虚拟发布会（Ubiquitous AI. Incredible Possibilities；AI 笔记本/台式机/迷你主机/工作站）
  - 01-05 16:00 GIGABYTE “Agentic in Action”（AORUS Master 新机详情）
  - 01-05 18:30–19:45 Waymo Keynote（Tekedra Mawakana）
  - 01-05 19:00 **ROG** “Explore the ROG Lab”（Zephyrus 新阵容、下一代显卡/电源、ROG Swift OLED 显示器）
  - 01-06 08:30–10:00 CTA State of the Industry + Warner Music Group Keynote
  - 01-06 10:40–11:05 **Qualcomm** CES Foundry Keynote（Cristiano Amon 与 Bloomberg Ed Ludlow 对谈；Fontainebleau, Level 4 Azure Ballroom）
  - 01-06 17:00–18:30 **Lenovo Tech World @ CES**（Sphere；杨元庆；需单独购票；Human + AI / Hybrid AI）
  - 01-07 10:00–10:40 Take-Two Interactive C Space Keynote
  - **NVIDIA**：未出现在 CES 官方 Keynote 名单；官方 CES 页面（01-05 至 01-09）将 RTX Spark、GeForce RTX、AI 工作站、机器人、自动驾驶列为展示重点。是否单独开发布会未确认。
- 韩国媒体报道（Chosun Biz，2026-12-24）：AMD CEO 苏姿丰、Intel CEO 陈立武预计出席 2027-01-06 Lenovo Tech World。黄仁勋是否到场未获 NVIDIA 官方确认。

**时区换算提醒（北京时间为 UTC+8，PT 为 UTC-8）**：01-04 19:00 PT = 01-05 11:00 北京；01-05 10:00 PT = 01-06 02:00 北京；01-05 15:00 PT = 01-06 07:00 北京；01-05 19:00 PT = 01-06 11:00 北京；01-06 10:40 PT = 01-07 02:40 北京；01-06 17:00 PT = 01-07 09:00 北京。

---

## 三、最关键 6 条发现（可直接用于编辑/产品页）

1. **HP 抢跑最激进，几乎单枪匹马撑起展前“实机”供给**：2026-12-09 Amplify 一次性端出 EliteBook X G3i / Flip G3i（Intel Nova Lake，NPU 最高 70 TOPS，2027-03）、EliteBook X G3a（AMD 下一代平台，2027 夏季）、ZBook Ultra G3a 14（Ryzen AI Max PRO 400，最高 192GB 统一内存，2027-02）、ElitePad G2i 13（约 2,719 美元起，2027-01）。但**全部没有官方人民币价格**，HP 明确“pricing closer to availability”。
2. **Intel Nova Lake 是 CES 2027 最大 PC 平台看点，且 70 TOPS NPU 已由 HP 提前“剧透”**：Intel 12-01 发预告，01-05 15:00–17:30 PT 全球旗舰活动。完整 SKU、频率、功耗、性能仍未公布；HP 仅确认 G3i 可选 Core Ultra 5/7。
3. **AMD 的 CES 发布会时间与主讲人已官宣，但“Ryzen AI 500 / Medusa Point”仍非官方命名**：01-05 10:00 PT 由 Jack Huynh 主讲；HP（G3a）与 GIGABYTE（AORUS Master AMD 版）只说“下一代 AMD 处理器 / Next-Gen AMD Ryzen AI”。零售型号、核心数、RDNA 4m 等均需在 01-05 现场确认。
4. **本地 AI 的竞争从“算力”转向“统一内存容量”**：ZBook Ultra G3a 14 做到最高 192GB（较上代 128GB），NVIDIA RTX Spark 为最高 128GB，AMD Ryzen AI Max PRO 400（Gorgon Halo）与 Qualcomm Snapdragon X2（最高 64GB 级 Windows 设备）形成不同价位与生态的“本地大模型主机”分层。192GB 版本预计价格很高（HP 未公布价格；媒体分析）。
5. **轻薄本/游戏本双线都有可写的新品，但多数是“预热”而非“发布”**：LG gram Pro AI 2027（16 英寸 990g，Aerocarbon，韩国 01-05 开卖，价格未公布）；GIGABYTE AORUS Master 双平台预热（01-05 16:00 PT）；Alienware 超轻薄游戏本预告（细节 1 月公布）；ROG Zephyrus 新阵容（01-05 19:00 PT）；Lenovo ThinkBook 14 VertiFlex 旋转屏（泄露报道，或 01-06 Tech World 亮相）。
6. **三星 Galaxy Book 7 Pro 只是入网传闻，不能当作“CES 2027 已确认新品”**：14/16 英寸型号 NP940XKA / NP960XKA 仅出现在中国 MIIT 认证，无线模块 BE211D2W；CPU/屏幕/内存/电池全未知。SamMobile 明确讨论“可能跳过 CES 2027、改在 IFA 2027”。三星 01-04 19:00 PT 的 The First Look 2027 官方主题是电视。

---

## 四、逐条证据强度与关键来源

| 条目 | 状态 | 核心依据 | confidence |
|---|---|---|---|
| HP EliteBook X G3i | official-preview | HP 新闻稿 12-09；CNET 12-09；Notebookcheck 12-10（70 TOPS NPU）、12-14 实机上手（3 月上市） | 88 |
| HP EliteBook X Flip G3i | official-preview | HP 新闻稿 12-09；CNET 12-09；HP 台湾产品页（3 月、85 TOPS） | 78 |
| HP EliteBook X G3a | official-preview | HP 新闻稿（下一代 AMD、2027 夏季）；Notebookcheck 12-09（点名 Medusa Point 为预期） | 72 |
| HP ZBook Ultra G3a 14 | official-preview | HP 新闻稿 12-09；CNET 12-09；Notebookcheck 12-09；Forge PC 12-10（HP.com 2 月） | 85 |
| HP ElitePad G2i 13 | official-preview | CNET 12-09；Notebookcheck 12-09（约 $2,719 起、1 月、Core Ultra 7 365） | 84 |
| HP HyperX OMEN 16 2027 | reported | Notebookcheck 12-08；VideoCardz；HP 官方用户指南侧面验证设计/接口 | 68 |
| LG gram Pro AI 2027 | official-preview | Yonhap Infomax 12-20（英文稿）；IT之家/凤凰 12-20；韩联社 12-20 | 84 |
| GIGABYTE AORUS Master 2027 | official-preview | Notebookcheck 12-16（Intel Nova Lake、01-05 揭晓）；TechPowerUp 12-24（AMD 版）；IT之家 12-23 | 74 |
| Alienware 超轻薄游戏本 | official-preview | Frandroid 12-14；Club386 12-14；网易/快科技 12-14 | 70 |
| Lenovo ThinkBook 14 VertiFlex | reported | Android Authority 12-09（引 Windows Latest 12-08 泄露营销素材）；Guru3D | 62 |
| ASUS ROG Zephyrus 2027 | official-preview | ROG 官方新闻稿 12-14（01-05 19:00 PT、Zephyrus 新阵容）；TechPowerUp 12-22（预告片） | 78 |
| Samsung Galaxy Book 7 Pro | rumor | SamMobile 12-25（MIIT 认证、命名/尺寸为推断、或延至 IFA 2027） | 55 |
| Intel Core Ultra Series 4（Nova Lake） | official-preview | Intel CES 媒体通告/活动页；OC3D 12-01；Notebookcheck 12-10（NPU 70 TOPS 来自 HP） | 86 |
| AMD Ryzen AI 500 / Medusa Point | reported | AMD CES 官方活动页（01-05 10:00 PT）；Notebookcheck 12-09；TechPowerUp 12-24（AMD 版 AORUS）；IT之家 12-23 | 68 |
| Qualcomm Snapdragon X2 Elite/Extreme | official | Xinhua 2025-09-25；Qualcomm 发布稿（Edge AI and Vision Alliance）；X2 Linux：Phoronix 2026-09-23、Linux Magazine 2026-09-29；CES Keynotes 官方页 | 86 |
| NVIDIA RTX Spark | official | NVIDIA GeForce News（Computex 2026 发布）；NVIDIA CES 官方页；Notebookcheck 12-17（Legion 7n 泄露）；Lenovo Yoga Pro 9n 官方页 | 78 |

**未收录但值得留意**：
- **Lenovo Yoga Foldable 折叠屏概念本**（Gadgets360 12-22，引 Windows Latest）：13.3 英寸折叠屏、或于 01-06 Tech World 展示。因 Gadgets360 页面 403、未能读取一手素材，且属概念/传闻，本版仅在笔记记录，不进 JSON 条目。
- **Lenovo Legion 7n**（RTX Spark 游戏本，Windows Latest 12-16 泄露）：已在 `nvidia-rtx-spark` 条目中作为“传闻新机”记录，避免重复计为独立已确认产品。
- **Acer、MSI**：截至 2026-12-26 无可靠 CES 2027 整机发布信息。Acer 仅 Android Authority 的常规猜测（Swift/Nitro/Aspire）；MSI 的 CES 预热集中在 Z990 / LGA-1954 主板（属于组件线）。No entry better than a made-up one.
- **HP Z2 Mini G3a**（Ryzen AI Max PRO 400 迷你工作站）属桌面/迷你主机，建议归入组件/迷你主机调研线，不在本文件展开。

---

## 五、不确定性与风险（上线前请阅读）

1. **展前状态风险**：CES 2027 尚未开始。任何“发布/定价/上市”信息都可能在 01-05 至 01-08 被推翻或补充。JSON 中 `asOf`、每条 `dataAsOf` 与 `caveats` 已标注；前端应展示“展前前瞻 / 截至 2026-12-26”提示，而不是“已发布”。
2. **价格风险**：16 条中仅 ElitePad G2i 有约 2,719 美元的媒体转述起价；其余全部 `priceNote: 尚未公布`。`priceCny` 全部为 `null`，未做任何汇率换算或媒体预估。请勿在前端用美元数字换算成“人民币售价”。
3. **HP 70 TOPS vs 85 TOPS 口径冲突**：HP 主规格表/Notebookcheck 报道 Nova Lake 移动 NPU 最高 70 TOPS；HP 台湾 EliteBook X 产品页则写 Flip G3i 最高 85 TOPS。本版在 G3i 写 70 TOPS，Flip G3i 不把 85 写入 specs，并在 caveats 标注，等待 HP 最终规格页确认。
4. **LG gram Pro 处理器代际反常**：Yonhap Infomax 明确写 “Intel Core Ultra Series 3”，但 2027 年 CES 周期 Intel 主推 Series 4（Nova Lake），且 gram Pro 为 2027 款旗舰。可能是沿用 Series 3（Panther Lake）清库存/成本考虑，也可能是原文或 LG 表述误差。**本版按来源原文记录并明确提示冲突**；发布前建议向 LG 新闻室核实。
5. **AMD 命名风险**：“Ryzen AI 500” 是媒体最常用的预期名称，但 AMD 官方尚未公布零售型号目录；HP 官方只说 “next-generation AMD processor”，GIGABYTE 只说 “Next-Gen AMD Ryzen AI processor”。请不要在标题层写成“AMD 正式发布 Ryzen AI 500”。TechPowerUp 对 AMD 版 AORUS Master 明言“芯片未点名，Medusa Point 是最稳妥的猜测”。
6. **HP ZBook 型号容易混淆**：ZBook Ultra G3a 14 采用 **Ryzen AI Max PRO 400 系列（Gorgon Halo）**，不是 Medusa Point；16 英寸 ZBook Ultra G3a 已于 2026-09 推出，不是 CES 2027 新品。另有部分中文媒体把 “ZBook G3a 14 / EliteBook X G3a” 都写成 Ryzen AI 500，本版以 CNET + Notebookcheck 的 “Ryzen AI Max PRO 400 / Gorgon Halo” 为准，并把 “最高 160GB 可分给 GPU、可跑 300B 模型” 标为 HP 对媒体口径、非独立验证。
7. **Galaxy Book 7 Pro 不能当已确认**：只有 MIIT 认证；尺寸/“Pro”命名是 SamMobile 按型号规则推断；三星可能延至 IFA 2027。CES 2027 的三星 The First Look（01-04 19:00 PT）以电视为主，不是 Galaxy Book 发布会。
8. **泄露类条目的边界**：
   - HP HyperX OMEN 16 2027 的设计/接口/充电来自 HP 官方用户指南（可信度较高），但 CPU/GPU、价格、发布时间均未官宣；“首款 AMD Zen 6 游戏本”是 VideoCardz 的推测。
   - Lenovo ThinkBook 14 VertiFlex 全部来自 Windows Latest 获取的营销素材；“60+ TOPS”未说明是 NPU 还是整机算力；发布日 01-06 是媒体推测。
   - Lenovo Legion 7n（RTX Spark）与 Yoga Foldable 也属泄露/传闻。
   - Alienware 除“超轻薄、细节 1 月公布”外，17mm/14-16 英寸是 2026 年 CES 旧口径；Nova Lake + RTX 5000 是 Frandroid 预测。
9. **平台时间线**：Snapdragon X2 Elite/Extreme 是 2025-09-24 发布、2026 年上市的平台；NVIDIA RTX Spark 是 2026 年 Computex 发布、2026 年上市。两者都不是 CES 2027 首发，本文件将其标记为 `official` 并在 `whyItMatters`/`caveats` 说明 CES 2027 的角色（宣讲、生态、新机传闻）。
10. **抓取限制（透明度）**：调研期间 hp.com 新闻室、amd.com、nvidia.com、news.samsung.com、digitaltrends.com、wccftech.com、tomshardware.com 等出现超时/403，部分官方页面无法直接读取全文。对应信息通过以下方式交叉验证：搜索摘要 + 多个一级媒体（CNET、Notebookcheck、TechPowerUp、Android Authority、Yonhap Infomax、Frandroid、Club386、SamMobile）+ 官方 URL 引用。标注为 `approx.` 或 `n.d. (accessed 2026-12-26)` 的发布时间为估计或访问日期；`2026-12-01 (approx.)` 的 Intel 媒体通告日期来自 OC3D 报道与搜索摘要（官方页面未成功抓取全文）。
11. **缺少 Acer / MSI 整机**：不是遗漏，而是截至截止日没有可靠来源；后续若出现官方预热应补充。MSI 主板（Z990、LGA-1954）由组件调研线覆盖。
12. **人民币价格与国行信息**：全部缺失。除三星/HP 部分产品有中国台湾页面外，没有国行上市时间、配置或定价。前端需用“待公布”占位，不应展示虚构 CNY。

---

## 六、建议的后续更新方式

**1) 关键直播/发布窗口（北京时间，2027 年）**
- 01-05 07:00：CTA Tech Trends；11:00 Samsung The First Look（电视为主）
- 01-06 02:00：AMD 发布会（Ryzen AI 500 / Medusa Point、可能还有 Ryzen Z3 掌机）
- 01-06 07:00：Intel Global Flagship Event（Core Ultra Series 4 / Nova Lake）
- 01-06 08:00：GIGABYTE Agentic in Action；11:00 ROG Explore the ROG Lab
- 01-07 02:40：Qualcomm CES Foundry Keynote（Amon）
- 01-07 09:00：Lenovo Tech World @ CES（Sphere）
- 01-07 至 01-09：展馆开放，HP/ASUS/LG/联想等 hands-on 与规格页更新

**2) 更新优先级**
- **P0（发布后 0–6 小时）**：把 AMD/Intel 发布会实际公布的平台名、SKU、核心数、NPU TOPS、上市季度写入 `intel-core-ultra-series-4-nova-lake` 与 `amd-ryzen-ai-500-medusa-point`；把已证实的整机从 `official-preview` 升级为 `official`，补 `announcedAt` 精确时间与官方新闻稿 URL。
- **P1（24 小时内）**：补 HP G3i/Flip G3a、ZBook Ultra G3a 14、LG gram Pro、AORUS Master、ROG Zephyrus、Alienware 的官方定价、配置 SKU、上市日期；重点核对 HP 70 vs 85 TOPS、LG 处理器代际、Galaxy Book 7 是否亮相；处理 `priceCny`（仅当有国行官方价时填入）。
- **P2（48–72 小时）**：加入实测/上手（Notebookcheck、The Verge、Engadget、Tom's Hardware 等）与基准成绩；补“与上代对比”数据；为前端卡片补价格区间与购买链接。
- **P3（CES 后一周）**：将仍无官方确认的传闻条目标记归档或删除；把 `reported/rumor` 条目按最终情况调整 confidence 或移除。

**3) 建议的监控源（一手优先）**
- CES 官方：ces.tech/press-releases、ces.tech/attend/keynotes、ces.tech/schedule（媒体日/发布会日程）
- 厂商：HP Newsroom（hp.com/us-en/newsroom）、ASUS Pressroom（press.asus.com）、Lenovo StoryHub（news.lenovo.com）、LG Newsroom、Samsung Newsroom、Intel Newsroom、AMD Newsroom、Qualcomm Newsroom、NVIDIA Newsroom
- 一级媒体：Notebookcheck、CNET、The Verge、Engadget、Digital Trends、Tom's Hardware、ZDNet、Windows Central、Android Authority、TechPowerUp、SamMobile（三星线）、Yonhap Infomax（LG 线）
- 可抓取 RSS/Atom 清单与筛选关键词由 task-2 的 `research/feeds.json` 统一维护（本文件不重复列举未经核实的 feed URL）。

**4) 自动化与字段维护建议**
- 每次更新同步刷新 `asOf`，并为每条 `dataAsOf` 打补丁；增加可选的 `statusHistory`（如 2026-12-26 official-preview → 2027-01-06 official）与 `lastVerifiedAt`。
- 为每条保留 `officialUrl`（首个厂商新闻稿/产品页）与 `priceSource`（官方/媒体/无），避免前端把媒体转述当官方价。
- 建立 diff 检查：`priceCny` 只在官方人民币价出现时非空；`specs` 中每个数字必须能回溯到 `sources` 中至少一条；新增条目必须带 `confidence` 与 `caveats`。
- 关注中国官网/京东/天猫上架与国行价格；在国行价格出现前，前端统一显示“价格待公布（海外参考价见 priceNote）”。

---

## 七、主要来源（按主题）

**CES / 活动**
- CTA: CTA Announces Expanded Official CES 2027 Media Days Schedule — https://www.ces.tech/press-releases/cta-announces-expanded-official-ces-2027-media-days-schedule （2026-11-17）
- CTA: Lenovo Takes CES 2027 Keynote to New Heights with Immersive Experience at Sphere — https://www.ces.tech/press-releases/lenovo-takes-ces-2027-keynote-to-new-heights-with-immersive-experience-at-sphere （2026-10-07）
- CTA: CES 2027 Keynotes — https://www.ces.tech/attend/keynotes/ （访问 2026-12-26）
- AMD at CES 2027 — https://www.amd.com/en/corporate/events/ces.html （访问 2026-12-26）
- Intel at CES 2027（媒体通告） — https://www.intel.com/content/www/us/en/newsroom/news/corporate/ces-2027-media-alert.html
- Intel at CES 2027（活动页） — https://www.intel.com/content/www/us/en/events/ces.html
- Qualcomm at CES 2027 — https://www.qualcomm.com/company/events/ces
- NVIDIA at CES 2027 — https://www.nvidia.com/en-us/events/ces/
- Samsung: The First Look 2027 — https://news.samsung.com/global/the-first-look-2027
- Android Authority: CES 2027: What to expect — https://www.androidauthority.com/ces-2027-what-to-expect-3748244/ （2026-12-21）
- OC3D: Intel confirms “Global Flagship Event” at CES 2027 — https://overclock3d.net/news/cpu_mainboard/intel-confirms-global-flagship-event-at-ces-2027/ （2026-12-01）

**HP（Amplify 2026，2026-12-09）**
- HP Newsroom: HP Brings Trusted AI to Work… — https://www.hp.com/us-en/newsroom/press-releases/2026/hp-brings-trusted-ai-to-work-with-connected-intelligence.html
- HP Newsroom: HP Brings AI Closer to Where Work Happens — https://www.hp.com/us-en/newsroom/press-releases/2026/hp-brings-ai-closer-to-where-work-happens.html
- CNET: HP Resurrects the ElitePad as an AI-First Business Tablet — https://www.cnet.com/tech/computing/hp-resurrects-the-elitepad-as-an-ai-first-business-tablet/ （2026-12-09）
- Notebookcheck: New HP EliteBook X G3 is the first Intel Nova Lake and AMD Medusa Point laptop — https://www.notebookcheck.net/New-HP-EliteBook-X-G3-is-the-first-Intel-Nova-Lake-and-AMD-Medusa-Point-laptop.1473082.0.html （2026-12-09）
- Notebookcheck: 40 percent faster: HP reveals Intel Nova Lake mobile NPU TOPS performance — https://www.notebookcheck.net/40-percent-faster-HP-reveals-Intel-Nova-Lake-mobile-NPU-TOPS-performance.1474224.0.html （2026-12-10）
- Notebookcheck: The first Intel Nova Lake laptop: HP EliteBook X G3i hands-on — https://www.notebookcheck.net/The-first-Intel-Nova-Lake-laptop-HP-EliteBook-X-G3i-hands-on.1478908.0.html （2026-12-14）
- Notebookcheck: Now with 192 GB RAM and AMD Gorgon Halo: HP updates ZBook Ultra 14 AI workstation — https://www.notebookcheck.net/Now-with-192-GB-RAM-and-AMD-Gorgon-Halo-HP-updates-ZBook-Ultra-14-AI-workstation.1473090.0.html （2026-12-09）
- Notebookcheck: HP launches new 13-inch tablet with 64 GB RAM for business users — https://www.notebookcheck.net/HP-launches-new-13-inch-tablet-with-64-GB-RAM-for-business-users.1473100.0.html （2026-12-09）
- Notebookcheck: Next-gen HyperX Omen 16 gaming laptop pictured ahead of official launch — https://www.notebookcheck.net/Next-gen-HyperX-Omen-16-gaming-laptop-pictured-ahead-of-official-launch.1471791.0.html （2026-12-08）
- Forge PC: HP Z2 Mini G3a and ZBook Ultra G3a 14 Bring 192GB Ryzen AI Max PRO 400 to Local AI — https://forgepc.co.uk/news/hp-z2-mini-g3a-zbook-ultra-g3a-14-192gb （2026-12-10）

**LG / GIGABYTE / Alienware / Lenovo / ASUS / Samsung**
- Yonhap Infomax: LG Electronics Unveils 990g Lightweight 'LG Gram Pro' Laptop with Large Display — https://en.infomaxai.com/news/articleView.html?idxno=153923 （2026-12-20）
- IT之家（凤凰转载）: 16"机型＜1kg：LG公布gram Pro 2027 AI (16Z99V)超轻薄本 — https://tech.ifeng.com/c/8z113Raq4Z6 （2026-12-20）
- Notebookcheck: Aorus Master: Gigabyte launching new thin and light gaming laptop with Intel Nova Lake — https://www.notebookcheck.net/Aorus-Master-Gigabyte-launching-new-thin-and-light-gaming-laptop-with-Intel-Nova-Lake.1480927.0.html （2026-12-16）
- TechPowerUp: GIGABYTE Teases an AMD Ryzen Version of Its Next AORUS Master Laptop — https://www.techpowerup.com/356088/gigabyte-teases-an-amd-ryzen-version-of-its-next-aorus-master-laptop （2026-12-24）
- IT之家: 技嘉 AORUS Master 游戏本预热：搭载 AMD 锐龙 AI 500 处理器 — https://digi.ithome.com/archiver/1/046/557.htm （2026-12-23）
- Frandroid: Alienware sort de sa zone de confort avec un PC portable gaming fin et léger — https://www.frandroid.com/actualites-generales/3363423_alienware-sort-de-sa-zone-de-confort-avec-un-pc-portable-gaming-fin-et-leger （2026-12-14）
- Club386: Alienware teases new “ultraportable” gaming laptop — https://www.club386.com/alienware-laptop-tease-ces-2027/ （2026-12-14）
- Android Authority: Lenovo's wild rotating-screen laptop may be going from concept to store shelves — https://www.androidauthority.com/lenovo-rotating-screen-laptop-production-3744301/ （2026-12-09）
- Windows Latest: Exclusive: Lenovo ThinkBook 14 VertiFlex with Intel Core Ultra Series 4… — https://www.windowslatest.com/2026/12/08/exclusive-lenovo-thinkbook-14-vertiflex-with-intel-core-ultra-series-4-brings-the-ifa-concepts-rotating-14-inch-oled-screen-to-a-real-laptop/ （2026-12-08）
- ASUS Pressroom: ASUS to Showcase Its Vision for an Agentic AI Future at CES 2027 — https://press.asus.com/news/press-releases/asus-agentic-ai-ecosystem-zenni-agent-ces-2027/ （2026-12-14）
- ASUS Pressroom: ASUS ROG Announces Explore the ROG Lab Virtual Launch Event for CES 2027 — https://press.asus.com/news/press-releases/rog-explore-the-rog-lab-virtual-launch-event-ces-2027 （2026-12-14）
- TechPowerUp: ASUS Shows First Glimpse of New ROG Zephyrus Laptops for CES 2027 — https://www.techpowerup.com/356025/asus-shows-first-glimpse-of-new-rog-zephyrus-laptops-for-ces-2027 （2026-12-22）
- SamMobile: Galaxy Book 7 Pro 14-inch, 16-inch models leak — https://www.sammobile.com/news/galaxy-book-7-pro-14-inch-16-inch-models-leak/ （2026-12-25）

**平台 / 生态**
- TechPowerUp: AMD's 22-Core Zen 6 “Medusa Point” APU Shows Up in Geekbench — https://www.techpowerup.com/355919/amds-22-core-zen-6-medusa-point-apu-shows-up-in-geekbench （2026-12-18）
- Xinhua: Qualcomm unveils cutting-edge platforms to accelerate AI experiences — https://english.news.cn/northamerica/20250925/64473bd56d16410085ec304ee9abde5c/c.html （2025-09-25）
- Qualcomm 发布稿（Edge AI and Vision Alliance 转载）: New Snapdragon X2 Elite Extreme and Snapdragon X2 Elite… — https://www.edge-ai-vision.com/2025/09/new-snapdragon-x2-elite-extreme-and-snapdragon-x2-elite-are-the-fastest-and-most-efficient-processors-for-windows-pcs/ （2025-09-24）
- Phoronix: Qualcomm Talks Up Linux On Snapdragon X2 Laptops — https://www.phoronix.com/news/Qualcomm-Talks-Up-X2-Linux （2026-09-23）
- Linux Magazine: Linux May Soon Work on Snapdragon X2-Based PCs — https://www.linuxpromagazine.com/Online/News/Linux-May-Soon-Work-on-Snapdragon-X2-Based-PCs/ （2026-09-29）
- NVIDIA GeForce News: NVIDIA RTX Spark Unveiled（Computex 2026） — https://www.nvidia.com/en-us/geforce/news/gfecnt/20266/computex-2026-nvidia-geforce-rtx-announcements/ （2026-06）
- Notebookcheck: Lenovo gaming laptop leaks with up to 128 GB RAM, 20-core CPU, and Nvidia Blackwell GPU — https://www.notebookcheck.net/Lenovo-gaming-laptop-leaks-with-up-to-128-GB-RAM-20-core-CPU-and-Nvidia-Blackwell-GPU.1481230.0.html （2026-12-17 左右）
- Lenovo Yoga Pro 9n Gen 11（15-inch NVIDIA）产品页 — https://www.lenovo.com/gb/en/p/laptops/yoga/yoga-pro-series/yoga-pro-9n-gen-11-15-inch-nvidia/len101y0077

---

## 八、数据完整性自检

- `items` 16 条：12 整机 + 4 平台；每条均有 `status`、`statusLabel`、`priceCny`（全 null）、`priceNote`、`sources`（每项 ≥2 条）、`confidence`、`dataAsOf`、`caveats`、`artDirection`。
- 所有 `sources` 均含 `title`、`url`、`publishedAt`（部分为 `n.d. (accessed 2026-12-26)` 或 `approx.`，已在 caveats 说明）。
- 无人民币价格、无杜撰规格；所有确定性数字均可回溯到 JSON 中对应来源。
- 未写入任何“二手内容农场”的无源数字（如非官方跑分、未经证实的重量/续航）。
- JSON 已通过解析校验（16 条）；如需前端消费，请以 `asOf` 作为“截至时间”展示，并按 `status` 使用不同标签颜色：official 绿、official-preview 蓝、reported 橙、rumor 灰。
