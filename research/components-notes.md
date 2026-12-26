# CES 2027 组件、外设与数据管线调研备注

- **截止时间**：2026-12-26（Asia/Shanghai）
- **范围**：电脑组件（CPU/主板/内存/SSD/GPU/机箱/电源/散热/显示器/外设）、CES 2027 新品与趋势、可自动抓取的 RSS/Atom 信息源
- **交付**：[components.json](./components.json)、[feeds.json](./feeds.json)、本文件
- **价格口径**：**价格为 2026-12 中国市场估算/含税参考，非官方定价，会波动**

---

## 1. 交付概览

| 文件 | 内容 | 数量 |
|---|---|---|
| `research/components.json` | `components`（在售参考件） | **31 件**：CPU 4、主板 4、内存 3、SSD 3、GPU 4、机箱 2、电源 3、散热 2、显示器 3、外设 3 |
| 同上 | `ces2027Showcase`（CES 2027 新品/前瞻，价格 null，不计入预算） | **13 件**：显示器 5、迷你主机 2、掌机 1、eGPU 1、主板 1、SSD 1、CPU 平台 1、生态 1 |
| 同上 | `trends` / `risks` / `meta.buildTemplates` | 趋势 11 条、风险 10 条、可一键装载的兼容整机方案 5 套 |
| `research/feeds.json` | 已双端实测的 RSS/Atom 源 | **19 个**（en 14、zh-CN 3、de 2），全部 PowerShell + Python 200 可解析 |
| 同上 | 失败/排除记录 | 失败 19 个、可用但未入库 8 个；含请求头、超时、去重、关键词与 GitHub Actions 建议 |

> 所有 `priceCny` 为人民币含税参考；**`showcase` 条目 `priceCny=null`**，因为 CES 2027 新品官方均未公布中国价格，绝不编造。当前在售件的价格置信度分为 high/medium/low，并在每件 `priceNote` 中写明锚点与区间。

---

## 2. CES 2027 时间线与“发布 ≠ 开卖”

| 事项 | 时间（当地） | 来源 |
|---|---|---|
| CES 2027 展期 | **2027-01-06 至 09**，拉斯维加斯 | CES 官网 |
| Media Days | **2027-01-04 至 05**；展馆 1 月 6 日 10:00 PT 开放 | CTA 官方新闻稿 |
| Intel 全球旗舰活动 | **2027-01-05 15:00–17:30 PST**，威尼斯人酒店 | 超能网/网易（引 Intel 预告） |
| Lenovo 主题演讲 | **2027-01-06**，Sphere | CES 官方新闻稿（2026-10-07） |
| GIGABYTE 线上发布会 | **2027-01-05 16:00 PST** | GIGABYTE 新闻稿（2026-12-16） |

**关键判断：CES 2027 是“预告/预览场”，不等于零售开卖。**

- Intel 已确认参展并放出 Core Ultra Series 4（Nova Lake）首个预告，1 月 5 日发布会预计披露更多细节（新浪/环球网 2026-12-22；Digital Today 2026-12-18）。
- 但 TechPowerUp 引爆料（Jaykihn，2026-12-05）：单晶片 Nova Lake-S 全部同日发布，**时间不是 CES 2027**，或为 **2027-02 柏林**；GIGABYTE 只是“preview Z990 series”。
- 因此站内应把 Nova Lake / Z990 标为 `official-teaser` / `reported`，不要写成“CES 2027 发布/开卖”。
- NVIDIA / AMD 是否在 CES 2027 公布新游戏 GPU **并不确定**；两家重点在 AI 服务器（Digital Today 2026-12-18）。当前在售 RTX 50 / RX 9000 / Arc B580 仍是装机主力。
- ROG 新 OLED 显示器“预计 2027 Q1 初上市”；Kioxia EG8“搭载系统 2027 Q1 出货”；GMKtec NEO-X3 价格待 1 月 7 日发布会；Legion Go Gen 2 (Intel) 仍是爆料。

---

## 3. 价格口径与 2026-12 行情

### 3.1 口径定义

1. **CNY、含税、中国大陆零售参考**；不含运费、装机服务费、操作系统、延保。
2. 锚点优先级：京东自营/华硕商城/LG 官方商城等活动价 > ZOL 装机单/报价页 > 慢慢买/什么值得买比价记录 > 媒体导购文中的区间 > 论坛/小红书/第三方聚合（仅作 low confidence 参考）。
3. 每件含 `priceCny`、`priceRangeCny`、`priceConfidence`、`priceNote`；`priceNote` 写明日期与来源性质。标为 **estimate** 的为推断值，不是直接报价。
4. **不是官方定价**：本表从未把厂商 RCP（如 Intel $219–229、$339–349）当作中国零售价，也未把未公布的新品写成确定价格。

### 3.2 2026-12 价格锚点（节选）

| 品类 | 锚点 | 观察价 | 日期/来源 |
|---|---|---|---|
| CPU | Intel Core Ultra 7 270K Plus | 京东自营面价约 **¥2139**（另有首发 2499 → 2299 的降价报道） | 慢慢买/超能网，2026-12 |
| CPU | Intel Core Ultra 5 250KF Plus（无核显） | 京东 **¥1449** | ZOL 装机单，2026-11-25 |
| CPU | AMD Ryzen 7 9800X3D | 盒装 **¥3299**；散片低至 ¥2494 | ZOL 2026-12-03；IT168 2026-12-14 |
| CPU | AMD Ryzen 5 9600X | **¥1169**（区间 1269–1499） | ZOL 2026-12-11；IT168 |
| 主板 | ASUS TUF Z890-PLUS WIFI | **¥2199**（原价 2299） | 华硕商城 |
| 主板 | MSI MAG B850 TOMAHAWK MAX WIFI | **¥1749**（页面价 2553 返后） | 京东商品卡/装机单 2026-12 |
| 主板 | ASUS TUF B850M-PLUS WIFI | **¥1399** | ZOL 2026-12-23 |
| 主板 | 铭瑄 MS-Terminator Z890-C WIFI | **¥1249**，2026-11-27 开售 | IT之家/太平洋 2026-11-24 |
| 内存 | 金百达 银爵 DDR5-6000 C36 32GB | 京东 **¥3299**；C30 第三方 ¥2669 | 京东；博客行情 |
| 内存 | 芝奇 皇家戟X 6000 C36 32GB | “四千出头” → 估 **¥4099** | IT168 2026-12-15 |
| 内存 | 雷克沙 雷神之刃二代 64GB(32×2) CL40 | **¥5984**（页面 6299，促销后） | SMZDM 2026-12；ZOL 秒杀 5999 |
| SSD | 致态 TiPlus7100 2TB | **¥899** | ZOL 2026-12-25 |
| SSD | WD_BLACK SN850X 2TB | **¥1850**（第三方行情，样本少） | 航业算力 2026-12-19 |
| SSD | 致态 TiPro9000 2TB（联名版） | **¥2359** | 超能网 |
| 显卡 | Intel Arc B580 12GB | **约 ¥3200**（首发 ¥2049） | 快科技/17173 2026-11-03 |
| 显卡 | RTX 5060 8GB | “回到 3000 元价位”；iGame 活动 4999/参考 4099 → 估 **¥3399** | SMZDM 2026-12-23；ZOL |
| 显卡 | 蓝宝石 PULSE RX 9070 XT 16GB | 同档瀚铠补贴后 **¥7428** → 估 **¥7499** | ZOL 2026-12-12 |
| 显卡 | 技嘉 RTX 5070 Ti GAMING OC 16G | **¥7999**（京东价 8399） | ZOL 2026-12-08 |
| 机箱 | 联力 LANCOOL 216 | 全新约 ¥400 多，¥410–430 好价 → 取 **¥429** | NGA 讨论（low confidence） |
| 机箱 | 先马 平头哥M2 | **¥129** / 京东 ¥119 | ZOL 2026-12-23 |
| 电源 | 振华 LEADEX III 850W | **¥799** | 京东自营 |
| 电源 | 振华 LEADEX III 1000W | **¥849**（活动曾 799） | ZOL 2026-12-06；SMZDM |
| 电源 | 微星 MAG A650BN III | 估 **¥299**（ZOL 京东 259 / 淘宝 329） | ZOL 电源报价 |
| 散热 | 利民 PA120 SE | **¥136.37** | 京东 |
| 散热 | 九州风神 AK620 G2 数显 | 估 **¥404**（G2 起价 379） | 渠道页/超能网 |
| 显示器 | LG 27GX790A-B 480Hz OLED | **¥4999** | LG 官方商城 |
| 显示器 | 雷神 JQ27F320E-WB 2K 320Hz QD-OLED | **¥3499** | IT之家 2026-11-13 |
| 显示器 | 雷神 JQ27F240P 2K 240Hz Fast IPS | **¥799**（官方商城 1199） | IT之家 2026-11-27；雷神商城 |
| 外设 | ROG 游侠2 98 无线版 | **¥1099**（原价 1299） | 华硕商城 |
| 外设 | 罗技 MX Master 3S | **¥399**（促销低至 318） | ZOL 2026-11-11 |
| 外设 | HyperX Cloud III | **¥499** | 京东 |

### 3.3 三条最重要的价格结论

1. **内存是 2026 年最大变量**：32GB DDR5-6000 从 2025 年低点约 $72（≈¥480）涨到 2026-12 的 $430–440（≈¥2870–2940）；48GB 套条年内 +77.3%；64GB 套条接近 ¥6000。装机预算必须先把内存与 SSD 算清，再反推 CPU/显卡（163/快科技 2026-12-09；IT168 2026-12-14；TPU 称内存 12 个月涨近 500%）。
2. **显卡两极分化**：入门 RTX 5060 回落到 ¥3000 档，但 RTX 5070 Ti 仍 ¥7999–8399，RX 9070 XT 到手 ¥7428，RTX 5080 限定版到手 ¥21,270–21,599；Arc B580 从首发 ¥2049 涨到约 ¥3200。高端卡溢价与 AI 需求、GDDR 成本直接相关。
3. **整机总价被内存抬升**：本表 5 套方案从 **¥13,873（1080p 入门，含显示器键鼠耳机）到 ¥29,308（64GB + 5070 Ti 创作）**。若只看主机（不含显示器/外设），分别为 **¥18,167 / ¥19,060 / ¥11,077 / ¥11,680 / ¥22,312**（由各方案减去显示器与外设得出，仅作参考）。

---

## 4. 选装兼容设计

### 4.1 自动校验规则（`meta.compatibilityRules`）

1. **插槽**：`cpu.socket == motherboard.socket`。LGA1851 ↔ Z890；AM5 ↔ B850。不支持跨平台。
2. **内存**：`memory.memoryType == motherboard.memoryType`（全表 DDR5）；2 条套条优先 A2/B2。AM5 甜点 6000；Intel 200S Plus 官方最高 DDR5-7200。
3. **板型**：ATX 主板不能进“先马平头哥M2”（仅 mATX/ITX）。
4. **显卡长度**：`gpu.lengthMm ≤ case.gpuLengthMax`。L216=392mm；M2 官方/社区 345mm，**本站保守取 330mm**。
5. **散热**：`cooler.heightMm ≤ case.coolerHeightMax` 且 `cooler.socketSupport` 含主板插槽；同时 **`cooler.maxTdpW ≥ cpu.compatibility.tdp`**（CPU 取最大 Turbo Power，不取基频）。
6. **电源**：`psu.wattage ≥ gpu.recommendedPsuWatts` 且 `≥ 1.25 × (cpu.maxTurboPowerW + gpu.tdpW + 80W)`；并检查 8-pin 数量 / 12V-2x6 是否满足显卡。
7. **SSD**：M.2 2280 通用；PCIe 5.0 SSD 必须插在主板 PCIe 5.0 M.2（4 块主板均至少 1 个），否则降速。
8. **未自动校验**：机箱背线/越肩/厚度、电源线长、CPU 供电 EPS 数量、BIOS 版本（LGA1851 上 200S Plus / AM5 上 9000 系可能需要先刷 BIOS）、散热器扣具最终兼容列表。页面应提示“以厂商页面/说明书为准”。

### 4.2 关键“能装下”的边界

| 组合 | 数值 | 结果 |
|---|---|---|
| RTX 5070 Ti 魔鹰（342mm） + L216（392mm） | 余 50mm | ✅ 可装；M2（330mm）❌ |
| RX 9070 XT PULSE（320mm） + L216 / M2 | 余 72mm / 余 10mm | ✅ 可装（M2 为保守值；3 槽厚度需实测） |
| Arc B580（272mm） + M2（330mm） | 余 58mm | ✅ |
| RTX 5060 双风扇参考（约 240mm） + M2 | 余 90mm | ✅（具体 AIB 200–280mm） |
| AK620 G2（159mm） / PA120 SE（155mm） + M2（160mm） | 余 1mm / 5mm | ✅ 风冷可进；数显线材需理线 |
| 皇家戟X 高约 44mm + PA120 SE/AK620 43mm 避让 | 超 1mm | ⚠️ 不放进默认方案；需抬高前风扇或水冷（已在 `compatibility.note` 标注） |
| ATX 主板 + M2 | 不支持 | ❌ 已在规则中排除 |

### 4.3 5 套整机模板（全部通过自动校验）

| # | 方案 | CPU / 主板 / GPU | 内存 / SSD / 电源 / 散热 | 估算峰值 / 电源余量 | 总价 |
|---|---|---|---|---|---|
| 1 | 2K 高刷 · Intel 均衡 | 270K Plus / TUF Z890-PLUS / RTX 5070 Ti | 银爵 32GB / TiPlus7100 2TB / 850W / AK620 G2 | 630W / 1.35× | **¥23,663** |
| 2 | 2K 高帧 · AMD 3D V-Cache | 9800X3D / MSI B850 TOMAHAWK / RX 9070 XT | 银爵 32GB / SN850X 2TB / 850W / PA120 SE | 504W / 1.69× | **¥26,056.37** |
| 3 | 1080p 入门 · Intel + Arc | 250K Plus / 铭瑄 Z890-C / Arc B580 | 银爵 32GB / TiPlus7100 2TB / 650W / AK620 G2 | 520W / 1.25× | **¥13,873** |
| 4 | 紧凑 mATX · AMD + 5060 | 9600X / TUF B850M-PLUS / RTX 5060 | 银爵 32GB / SN850X 2TB / 650W / PA120 SE | 290W / 2.24× | **¥14,476.37** |
| 5 | 本地 AI / 4K 创作 | 270K Plus / TUF Z890-PLUS / RTX 5070 Ti | 雷克沙 64GB / TiPro9000 2TB / 850W / AK620 G2 | 630W / 1.35× | **¥29,308** |

> 每套均含显示器（方案 1/3/4 为雷神 2K 240Hz 或 320Hz；方案 2/5 为 LG 480Hz OLED）+ ROG 键盘 + MX Master 3S + HyperX Cloud III。可让用户勾选“仅主机”减去外设。
>
> 方案 2 的 9800X3D 用银爵而非皇家戟X，是为避开 44mm 灯条与风冷 43mm 避让的 1mm 干涉；皇家戟X 仍可单独选购（备注已写）。
>
> 方案 3 的 650W 对 520W 估算峰值正好 1.25×（B580 官方最低 600W）；若用户超频/长时间满载，建议升级到 850W。

### 4.4 兼容性自检脚本建议

上线前可用 `meta.compatibilityRules` 做前端/CI 校验：任选 CPU/主板/内存/SSD/GPU/机箱/电源/散热/显示器/外设，按上述 7 条规则判断并给出中文原因。本文件生成时已用 Python 逐条校验 5 套方案，全部 `errors=[]`，总价与 `totalCny` 一致。

---

## 5. 性能分数方法

- **尺度**：0–100 品类内相对指数，**100 = 本表该品类最佳参考件**；仅用于条形图/排序，**不是实测分数、不是 FPS、不可跨品类相加**。
- **CPU**：`score = round(0.6 × gaming1440p + 0.4 × productivity)`。
  - 游戏：9800X3D = 100；270K Plus 1080p/1440p 91/92；250K Plus 82/83；9600X 78/78。
  - 生产力：270K Plus = 100；250K Plus 80；9800X3D 62；9600X 48。
  - 结果：270K Plus 95、9800X3D 85、250K Plus 82、9600X 66。
- **GPU**：`score = round(0.7 × gaming1440p + 0.3 × productivity)`。
  - 1440p 游戏：RTX 5070 Ti = 100；RX 9070 XT 96；RTX 5060 50；Arc B580 42。
  - 生产力：5070 Ti = 100；9070 XT 88；5060 55；B580 45。
  - 结果：5070 Ti 100、9070 XT 94、5060 52、B580 43。
- **其他品类**：内存（带宽/延迟/容量）、SSD（读写/随机/DRAM/容量）、主板（供电/扩展/网络）、机箱（空间/风道）、电源（功率/效率/接口/质保）、散热（解热/噪音/安装）、显示器（分辨率/刷新/面板/HDR）、外设（体验/做工/价格）。其 `gaming1080p/gaming1440p/productivity` 是“整机体验贡献指数”，**不是帧数**，JSON 的 `performanceMethod.other` 已注明。
- **AI TOPS**：CPU `npuTops` 为厂商标称 NPU INT8 TOPS（270K Plus / 250K Plus 约 13；9800X3D / 9600X 无 NPU 记 0）；GPU `aiTops` 为厂商标称峰值（RTX 5070 Ti 1406、RTX 5060 614、RX 9070 XT 1557、Arc B580 233）。**NVIDIA/AMD/Intel 口径含稀疏与不同精度，不可直接横比，也不代表持续推理吞吐**。
- **误差**：±5–10 分；来源为公开规格、厂商标称与多家评测的定性/相对结论综合，2026-12-26 校准。上线后若有自有测试，应替换并公开测试平台（CPU/驱动/分辨率/画质/是否开光追与超分）。
- **不要做的事**：把 `score` 乘价格算“性价比排名”而不分组（低分入门件会天然占优）；把 `npuTops` 当整机 AI 性能；把显示器/SSD 的指数与 GPU 指数平均。

---

## 6. CES 2027 新品、外设与趋势（可核实部分）

### 6.1 Showcase 清单（13 件，价格未公布）

| 类别 | 产品 | 已核实要点 | 状态 |
|---|---|---|---|
| 迷你主机 | **GMKtec NEO-X3** | AMD Ryzen AI Max+ 388（8 个 Zen 5 核心、最高约 5GHz、完整 GPU）；最高 128GB；CES 2027 展出，1 月 7 日旗舰发布会；价格/发售未公布；NEO-X6 计划 2027-03 | official-preview |
| 迷你主机 | **Minisforum AI X2** | 最高 128GB DDR5、2× M.2、AMD Zen 6（Medusa Point，或命名 Ryzen 500）；1 月 5 日公布详情；价格未公布 | official-preview |
| 掌机 | **Lenovo Legion Go Gen 2（8.8 英寸 Intel 版）** | 爆料：最高 Intel Arc G3 Extreme、8.8 英寸 OLED、可拆 TrueStrike 手柄；商品页 “Coming Soon”；Lenovo 未官宣 | reported / rumor |
| eGPU | **GIGABYTE AORUS RTX 5090 AI BOX** | 32GB VRAM、>3000 AI TOPS、Thunderbolt 5；面向兼容 PC，把轻薄本变本地 AI 工作站 | official-preview |
| 主板 | **GIGABYTE Z990 系列** | 为 Core Ultra Series 4 设计，CES 2027 预览；LGA1954（主板厂商预告/泄露）；MSI/ASUS/ASRock/NZXT/Biostar 也有 Z990/Z970/B960 曝光 | official-preview |
| SSD | **KIOXIA EG8** | PCIe 5.0 x4、BiCS 8 QLC、512GB/1TB/2TB、顺序读 10.3GB/s / 写 10GB/s、145 万/133 万 IOPS、M.2 2230/2242/2280、无 DRAM + HMB；CES 2027 展出，OEM 系统 2027 Q1 出货 | official-preview |
| 显示器 | **ROG Swift PG32UCDN** | 31.5" 4K Tandem RGB QD-OLED；4K 360Hz / QHD 520Hz / FHD 680Hz；0.03ms、1800nit、DisplayHDR TB600、DP 2.1 + HDMI 2.1 + USB-C 98W；2027 Q1 初 | official-preview |
| 显示器 | **ROG Strix XG32UCDMG** | 31.5" 4K 240Hz / QHD 360Hz / FHD 480Hz；1800nit、TB600、BlackShield、ThermalBridge；2027 Q1 初 | official-preview |
| 显示器 | **ROG Swift PG27AQWPR-W** | 26.5" QHD QD-OLED；TrueBlack Glossy 2.0（反射 −70%）；具体刷新率待完整规格 | official-preview |
| 显示器 | **ROG XG27AQDNG Gen2（XG27AQDNGR）** | 26.5" QHD QD-OLED、BlackShield、三模最高 750Hz；XG27ACDMS Gen2 同步更新 | official-preview |
| 显示器 | **HKC / KOORUI / ANTGAMER 阵容** | HKC：83.4" 12K 超宽曲面、24:9 AI 创作屏、S2741LM 4K Mini LED；KOORUI：27" 三模、MiniLED/OLED/双模；ANTGAMER：原生 1000Hz + HMO 氧化物；LVCC 南馆 1 号馆 #30424 | official-preview |
| 生态 | **雷神 THUNDEROBOT** | 游戏本/台式机/显示器/手柄/耳机/鼠标/键盘 + 桌面多卡工作站、移动工作站、四盘位桌面 NAS（预计首秀）、迷你工作站/迷你主机 | official-preview |
| CPU 平台 | **Intel Core Ultra Series 4（Nova Lake-S）** | Intel 已确认 CES 2027 旗舰活动并发预告；泄露：最高 28 核、144MB bLLC、LGA1954、Z990；零售或 2027-02 柏林 | official-teaser + leaks |

**未纳入 showcase 的传闻**：AMD Zen 6 桌面具体型号/价格（仅预告游戏与笔记本）、NVIDIA RTX 60 “Rubin”（TPU 称计划成形，无日期/规格）、RTX 50 Super（无可靠来源）——均不写入具体新品卡，只在趋势中标注“不确定”。

### 6.2 趋势要点（供首页/专题直接改写）

1. **AI 智能体（Agentic AI）成 PC 叙事主线**：GIGABYTE “AGENTIC IN ACTION”、AI TOP AERO（1 FP4 PFLOPS、128GB 统一内存）、AORUS RTX 5090 AI BOX、GPU Selector；Intel/AMD 新品均强调 NPU。对应站内字段：`npuTops`、`aiTops`，但须标注“厂商标称、非持续吞吐”。
2. **内存危机重写预算**：32GB 从约 ¥480 涨到约 ¥2900；64GB 接近 ¥6000；DDR4 可能“复活”（Intel Raptor Lake Next 爆料支持 DDR4）。站内应显示价格波动提示与“32GB 起步/64GB AI 起步”。
3. **显卡：高端贵、入门回落**：5060 回到 ¥3000 档；5070 Ti ¥7999；9070 XT 到手 ¥7428；5080 限定版 ¥21,270–21,599；B580 约 ¥3200（首发 2049）。新手别用 2025 年价格做预算。
4. **显示器进入“千帧/三模/超宽”军备竞赛**：ROG 4K 360Hz 三模 + 1800nit；ANTGAMER 原生 1000Hz；HKC 83.4" 12K、24:9 AI 创作屏；KOORUI 27" 三模。价格/实测待定。
5. **迷你主机＝本地 AI 盒子**：GMKtec NEO-X3、Minisforum AI X2 都上 128GB；与 DIY 64GB 主机相比省空间但不可升级、价格未知。
6. **掌机出现 Intel 变量**：Legion Go Gen 2 (Intel Arc G3 Extreme) 爆料；若成真，CES 2027 是掌机从 AMD 独大到双平台竞争的开端。
7. **中国品牌/中国供应链存在感增强**：雷神、HKC/KOORUI/ANTGAMER、GMKtec、Minisforum、铭瑄、致态；国内价格与售后更贴近本站用户。
8. **PCIe 5.0 + QLC 普及**：Kioxia EG8 10GB/s 级 QLC（无 DRAM + HMB），2027 Q1 OEM 出货；对“系统盘够快、仓库盘更大”的配置思路有影响，但 QLC 持续写入与寿命需实测。
9. **“CES 2027 发布 ≠ 开卖”要写进日历**：Nova Lake 或 2027-02 才零售；ROG 新 OLED 2027 Q1；Kioxia 2027 Q1；Legion Go 未定。站内用 `confirmed / official-preview / reported / rumor` 四级标签。
10. **AM5 仍是 2026-12 最稳游戏平台**：9800X3D + B850 是 2K 高帧答案；LGA1851 是末代平台，270K Plus 偏生产力。等 Nova Lake 的用户应被明确告知“要等到 2 月以后”。

---

## 7. 可自动抓取信息源（feeds.json）

### 7.1 入库 19 个（全部 PowerShell + Python 实测 200 可解析）

| ID | 名称 | 语言 | 权重 | 条目 | 字节 | PS / Py（ms） | 主要 topics |
|---|---|---|---|---|---|---|---|
| techpowerup | TechPowerUp News | en | 5 | 98 | 284KB | 10482 / 2739 | gpu,cpu,ssd,motherboard,ces2027 |
| toms-hardware | Tom's Hardware | en | 4 | 50 | 1.25MB | 9090 / 2698 | cpu,gpu,ssd,display,ai-pc |
| guru3d | Guru3D | en | 3 | 20 | 12KB | 1083 / 1911 | gpu,cpu,gaming |
| techradar | TechRadar | en | 4 | 50 | 1.54MB | 877 / 975 | display,peripheral,ai-pc,ces2027 |
| windowscentral | Windows Central | en | 3 | 50 | 1.21MB | 1278 / 867 | ai-pc,handheld,minipc |
| the-verge | The Verge | en | 2 | 10 | 58KB | 389 / 429 | tech,ces2027,handheld |
| arstechnica | Ars Technica | en | 2 | 20 | 73KB | 1350 / 1672 | tech,ai,policy |
| phoronix | Phoronix | en | 2 | 32 | 22KB | 855 / 1905 | cpu,gpu,linux,benchmark |
| ithome | IT之家 | zh-CN | 5 | 60 | 208KB | 180 / 160 | ces2027,cpu,gpu,memory,ssd,display,minipc,handheld,peripheral |
| expreview | 超能网 | zh-CN | 4 | 28 | 131KB | 120 / 94 | cpu,gpu,motherboard,ssd,memory,ces2027 |
| ifanr | 爱范儿 | zh-CN | 2 | 20 | 406KB | 500 / 351 | tech,ai-pc,ces2027 |
| kitguru | KitGuru | en | 3 | 30 | 195KB | 1524 / 1524 | gpu,cpu,motherboard,cooling |
| tweaktown | TweakTown | en | 3 | 20 | 30KB | 1899 / 1899 | gpu,cpu,ssd,motherboard |
| computerbase | ComputerBase | de | 3 | 50 | 53KB | 1444 / 1444 | cpu,gpu,motherboard,ssd,memory |
| igorslab | igor'sLAB | de | 3 | 30 | 133KB | 3047 / 3047 | gpu,cpu,cooling,psu |
| servethehome | ServeTheHome | en | 2 | 6 | 9KB | 698 / 698 | ai,server,storage,minipc |
| macrumors | MacRumors | en | 2 | 20 | 79KB | 3230 / 1819 | apple,ai-pc,laptop |
| cnet | CNET | en | 1 | 25 | 26KB | 971 / 971 | tech,ces2027,ai-pc,display |
| digitimes | DIGITIMES | en | 3 | 35 | 39KB | 902 / 902 | supply-chain,gpu,memory,ssd |

**推荐每 2 小时抓取核心 10 个**：techpowerup、toms-hardware、ithome、expreview、techradar、windowscentral、guru3d、kitguru、tweaktown、computerbase。其余 9 个可并入同一 job 或降频（每 6 小时）。TechPowerUp、IT之家、超能网对 CES 2027 线索命中率最高；Tom's/TechRadar/Windows Central 体积 >1MB，注意超时与内存。

### 7.2 测试失败/排除（重要）

- **失败（19）**：VideoCardz（连接重置，硬件爆料强源，CI 可复测或作为可选）、TechSpot 403、PCWorld 403、Wccftech 403、Digital Trends 403、XDA 连接关闭、AnandTech 返回 HTML（RSS 已失效）、Engadget 202 空响应、Neowin 超时、Notebookcheck 404、cnBeta 返回 HTML、雷锋网 502、安卓网 404、快科技猜测 RSS 404、太平洋 403、Overclock3D 403、HEXUS 404、PCGame 连接关闭、Eurogamer 403。
- **可用但未入库（8）**：PC Gamer（4.6MB 过大）、GSMArena、Android Authority、9to5Google、Android Central、ZDNET、Techtesters、少数派（主题相关度低或体积/更新量不合适）。
- **未使用 Google News RSS**：避免模糊跳转与聚合归因问题；直接源可保留原文链接与来源权重。
- **国内网络 vs GitHub Actions**：以上结果来自中国大陆 Windows 出口；GitHub Actions（美国 IP）可能对部分 403 站更宽松，也可能被中文站限流。建议 CI 里把失败记录为 `status`，不阻断其他源，并在运行 1–2 周后按实际成功率调整。

### 7.3 抓取与筛选建议

- **请求头**：Chrome 131 UA + Accept（见 `feeds.json.meta.requestHeaders`）；超时 25s；重试 2 次（5s/20s）。
- **条件请求**：保存 ETag / Last-Modified；304 跳过。**去重**：guid/link（去 utm）+ 跨源标题相似度 >0.9。
- **体积**：Tom's/TechRadar/Windows Central 丢弃 `content:encoded`，只留标题/链接/摘要；单 feed 上限 100 条。
- **关键词**：`include`（英+中）、`highPriority`、`byTopic`、`exclude`（优惠券/带货/抽奖/股票等）、`demote`（rumor/leak 降权打标）。命中 highPriority 权重 ×2；rumor ×0.6。
- **每 2 小时输出**：20–30 条候选 → 首页展示 6–8 条；按 `weight × 关键词分 × 时间衰减` 排序；同事件合并（如 CES 2027 三篇 ROG 显示器稿合并为 1 条 + 3 来源）。
- **GitHub Actions**：cron `23 */2 * * *`（UTC）；`workflow_dispatch` 手动触发；输出每源状态到 artifact；原子写 JSON；失败源不阻断。
- **合规**：只抓公开 RSS/Atom，不抓付费墙正文；保留原文链接与来源；转载/商业推广（尤其 IT之家转发稿）在页面标注来源性质。

---

## 8. 来源可信度分级

| 级别 | 类型 | 本报告示例 | 用法 |
|---|---|---|---|
| A | 厂商官方新闻稿/规格页/官方商城 | ASUS Pressroom、Intel ARK、AMD 官网、GIGABYTE 新闻稿、CES 官网、LG 官方商城、Kioxia（经 TPU 转述）、华硕商城、雷神商城 | 规格/日期/发布事实的最终依据 |
| B | 一线/专业媒体与价格数据库 | TechPowerUp、Tom's Hardware、超能网、IT之家（新闻）、ZOL 装机单/报价、什么值得买、慢慢买、IT168 | 价格锚点、上市信息、性能相对判断 |
| C | 二线媒体/聚合/论坛 | NGA 价格讨论、小红书装机单、百度商品卡、第三方行情聚合、Perplexity 摘要 | 仅作价格区间/线索，需交叉验证（confidence 标 low/medium） |
| D | 泄露/爆料 | Jaykihn、Windows Latest（Legion Go 2）、Z990 规格、Nova Lake 发布时间 | 只在 trends/showcase 标 `reported`/`rumor`，不写成事实 |

**本报告的原则**：A 级定规格与官方时间；B 级定价格与“已发布”；C 级仅用于价格区间并标 low；D 级只进前瞻并显式标注。所有条目 `sources` 均给出 URL + 发布日期（官方规格页无日期写 `n.d.` + `accessedAt`）。

---

## 9. 风险与待核实清单

1. **价格全部会变**：本表为 2026-12-26 快照；内存/显卡日波动大，促销/国补/PLUS/散片/盒装/第三方差异大。上线前建议对 10 个核心 SKU 做一次京东/天猫页面复核。
2. **CES 2027 新品未定价**：showcase 的 13 件全部 `priceCny=null`；`meta.buildTemplates` 与其完全隔离。不要在前端把 showcase 加进购物车或算总价。
3. **Nova Lake 发布日不确定**：官方只说 1 月 5 日活动 + 预告；零售或 2 月柏林（爆料）。页面用“预计/传闻/待官宣”。
4. **Legion Go Gen 2 (Intel) 未官宣**：仅 Windows Latest 爆料 + 多家跟进；规格/价格/时间都可能变。
5. **AIB 显卡差异**：5070 Ti 魔鹰 342mm、9070 XT PULSE 320mm、B580 272mm 为具体型号；RTX 5060 240mm 为双风扇参考。用户买其他 AIB 可能更长/更厚/不同供电。
6. **电源边界**：650W 只够 B580/5060 级；850W 够 5070 Ti/9070 XT；1000W 是升级余量。RTX 5080/5090 未列入本表选件（价格过高且 5080 建议 850W 起、实际建议 1000W）；如后续加入需重算。
7. **散热与内存避让**：AK620 G2 / PA120 SE 的 43mm 内存避让 vs 皇家戟X 44mm；LGA1851 扣具、LGA1954（未来）沿用情况需以厂商最终列表为准。
8. **性能分数是估算**：不是 FPS/跑分；AI TOPS 口径不一；上线后建议以自有实测或明确引用评测替换。
9. **RSS 可用性漂移**：部分源在本地 403/超时；GitHub Actions 出口不同；站点改版、限流、Cloudflare 都可能影响。必须监控每源成功率并准备降级（核心源失败时用备用源/上次缓存）。
10. **转载与广告**：IT之家等中文源含大量品牌供稿/转载（如 HKC、雷神预览稿），需保留“来源：品牌供稿/转载”或至少链接原文；不要当作独立评测。
11. **论坛/聚合价格可信度**：L216 价格来自 NGA、G.SKILL 价格来自 IT168 区间、SN850X 来自单一聚合报价、250K Plus/5060/9070 XT PULSE/AK620 为估算；置信度已标 low/medium，建议二次核价。
12. **未覆盖**：Apple 整机（不参与装机，仅 MacRumors feed 监控）、笔记本、路由器、NAS 整机、VR/AR、汽车/机器人（不在本站组件范围）。雷神 NAS、GMKtec/Minisforum 整机仅在 showcase 提及。

---

## 10. 维护与下一步

1. **立即**：把 `components.json` 接入前端选装器；用 `meta.buildTemplates` 做“一键配置”和兼容校验；showcase 单独展示。
2. **1 月 4–9 日（CES 2027）**：feeds 每 2 小时抓取；人工在 1 月 5 日 Intel/GIGABYTE 发布会、1 月 6 日 Lenovo 主题演讲后复核 Nova Lake、Legion Go、ROG 价格/上市时间；把 `reported` 升级为 `confirmed` 或删除。
3. **1 月中旬**：用实际发布信息更新 showcase；如 ROG/Kioxia/GMKtec 公布价格，再决定是否进入“可购/预售”状态（仍需 CNY 估算逻辑）。
4. **价格刷新**：每周至少一次重新抓取京东/ZOL/慢慢买；内存、显卡可加“30 日价格走势”。
5. **性能校准**：收集 3–5 家评测（TechPowerUp、超能网、Tom's 等）对同一 GPU/CPU 的相对结果，替换当前估算指数，并在页面公开方法。
6. **Feed 运维**：记录每个源的成功率、延迟、条目数；每 2 周淘汰连续失败的源；VideoCardz 可在 CI 侧单独复测。

---

## 11. 关键核验链接（便于复查）

**CES 官方/时间线**
- https://www.ces.tech/press-releases/cta-announces-expanded-official-ces-2027-media-days-schedule
- https://exhibit.ces.tech/exhibit2027/
- https://www.ces.tech/press-releases/lenovo-takes-ces-2027-keynote-to-new-heights-with-immersive-experience-at-sphere

**CPU/平台**
- Intel 270K Plus：https://www.intel.com/content/www/us/en/products/sku/245692/intel-core-ultra-7-processor-270k-plus-36m-cache-up-to-5-50-ghz/specifications.html
- Intel 250K Plus：https://www.intel.com/content/www/us/en/products/sku/245694/intel-core-ultra-5-processor-250k-plus-30m-cache-up-to-5-30-ghz/specifications.html
- AMD 9800X3D：https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-7-9800x3d.html
- AMD 9600X：https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-5-9600x.html
- IT168 CPU 导购（2026-12-14）：https://cpu.it168.com/a2026/1214/6963/000006963405.shtml
- TPU Nova Lake 发布日爆料（2026-12-05）：https://www.techpowerup.com/355494/intel-reportedly-launching-all-single-tile-nova-lake-s-chips-on-the-same-day
- 超能网/网易 Intel 预告：https://m.163.com/dy/article/LD5OBC7K05118EDB.html

**GPU/存储/显示器**
- Intel B580 规格：https://www.intel.cn/content/www/cn/zh/products/sku/241598/intel-arc-b580-graphics/specifications.html
- 万丽 RTX 5060 规格：https://www.manli.com.cn/cn/product-detail-%e4%b8%87%e4%b8%bd_UF_GeForce_RTX_5060_OC_8GB_GDDR7-479.html
- 蓝宝石 9070 XT 脉动规格（ZOL）：https://diy.zol.com.cn/1147/11470923_all.html
- 技嘉 5070 Ti 魔鹰规格：https://www.gigabyte.com/hk/Graphics-Card/GV-N507TGAMING-OC-16GD/sp
- 致态 TiPlus7100：https://www.ymtc.com/cn/products/55.html?cat=44
- ASUS ROG CES 2027 显示器：https://press.asus.com/news/press-releases/rog-announces-next-oled-gaming-monitors-for-ces-2027/
- Kioxia EG8（TPU）：https://www.techpowerup.com/355872/kioxia-develops-eg8-series-pcie-5-0-client-ssds-featuring-bics-flash-generation-8-qlc-flash-memory
- HKC 系（IT之家）：https://www.ithome.com/1/045/320.htm
- 雷神（IT之家）：https://it.ithome.com/archiver/1/047/402.htm

**内存危机/行情**
- 163/快科技 32GB 内存：https://www.163.com/dy/article/LDNJFE0V0511CPVM.html
- 橙柿互动/大河网 48GB 涨价：https://www.hntv.tv/news/0/2134066161784053761
- SMZDM 显卡行情（2026-12-23）：https://post.smzdm.com/p/aggopqom/
- ZOL RX 9070 XT 到手 ¥7428：https://diy.zol.com.cn/1282/12828504_all.html
- PConline RTX 5080 限定版：https://diy.pconline.com.cn/2187/21870188.html

**迷你主机/掌机**
- GMKtec NEO-X3（IT之家）：https://it.ithome.com/archiver/1/046/675.htm
- Minisforum AI X2（Notebookcheck）：https://www.notebookcheck.com/Minisforum-AI-X2-Neuer-Mini-PC-setzt-auf-bis-zu-128GB-RAM-und-AMD-Zen-6.1487335.0.html
- Newegg 掌机前瞻：https://www.newegg.com/insider/gaming-handheld-buy-now-or-after-ces-2027
- GIGABYTE 新闻稿（Yonhap 转载）：https://m-en.yna.co.kr/view/RPR20261216000300353?section=press-release/index

---

*本文件与 JSON 均为 2026-12-26 快照。价格、发布日期与“是否官宣”请以最新页面为准；所有未公布价格的新品均未编造价格。*
