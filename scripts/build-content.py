#!/usr/bin/env python3
"""Build the site data files from the verified research snapshots.

Usage: python scripts/build-content.py
Sources:
  research/pcs.json        — CES 2027 PC / platform research (as of 2026-12-26)
  research/components.json — CNY reference components, showcases, presets
  research/feeds.json      — auto-update feed directory
  scripts/curated-news.json — hand-edited news (if present)
Existing auto-ingested news in site/data/news.json is preserved.
"""
from __future__ import annotations

import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESEARCH = ROOT / "research"
SITE_DATA = ROOT / "site" / "data"
SCRIPTS = ROOT / "scripts"
CST = timezone(timedelta(hours=8))
NOW = datetime.now(CST)


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def dump(path: Path, data, pretty: bool = True):
    path.parent.mkdir(parents=True, exist_ok=True)
    if pretty:
        text = json.dumps(data, ensure_ascii=False, indent=1)
    else:
        text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    path.write_text(text + "\n", encoding="utf-8")


def iso_now() -> str:
    return NOW.replace(microsecond=0).isoformat()


# ---------------------------------------------------------------------------
# Curated mappings for CES 2027 products
# ---------------------------------------------------------------------------

GROUPS = [
    {"id": "laptops", "label": "AI 笔记本", "en": "AI LAPTOPS", "index": "01",
     "desc": "商用旗舰、轻薄本、工作站与平板：端侧智能体和统一内存首先落地的地方。"},
    {"id": "gaming", "label": "游戏与掌机", "en": "GAMING & HANDHELD", "index": "02",
     "desc": "新模具、新平台与掌机新变量；游戏本正在同时变薄、变强。"},
    {"id": "desktop", "label": "台式、迷你与扩展", "en": "DESKTOP & MINI", "index": "03",
     "desc": "128GB 本地 AI 小主机、Thunderbolt 5 显卡坞与全场景桌面装备。"},
    {"id": "platform", "label": "芯片与平台", "en": "SILICON", "index": "04",
     "desc": "Nova Lake、下一代 Ryzen AI、骁龙 X2 与 RTX Spark：2027 的底座之争。"},
    {"id": "display", "label": "显示与存储", "en": "DISPLAY & STORAGE", "index": "05",
     "desc": "4K 360Hz 三模 OLED、原生 1000Hz、12K 超宽与 PCIe 5.0 QLC。"},
]

GROUP_BY_ID = {g["id"]: g for g in GROUPS}

# Product group overrides (by id) — everything else inferred from category.
SHOWCASE_GROUP = {
    "show-gmktec-neo-x3": "desktop",
    "show-minisforum-ai-x2": "desktop",
    "show-lenovo-legion-go-gen2-intel": "gaming",
    "show-gigabyte-aorus-rtx-5090-ai-box": "desktop",
    "show-gigabyte-z990-series": "platform",
    "show-kioxia-eg8": "display",
    "show-rog-pg32ucdn": "display",
    "show-rog-xg32ucdmg": "display",
    "show-rog-pg27aqwpr-w": "display",
    "show-rog-xg27aqdng-gen2": "display",
    "show-hkc-koorui-antgamer-ces2027": "display",
    "show-thunderobot-ces2027": "desktop",
}

TAGLINES = {
    "hp-elitebook-x-g3i": "首批 Nova Lake 商用本，把最高 70 TOPS NPU 与智能体工作流装进 14 英寸机身。",
    "hp-elitebook-x-flip-g3i": "同一套 Nova Lake 平台，翻折成手写、演示与智能体三合一。",
    "hp-elitebook-x-g3a": "HP 的 AMD 下一代平台商用旗舰，把上市窗口指向 2027 年夏季。",
    "hp-zbook-ultra-g3a-14": "最高 192GB 统一内存，把本地大模型装进 14 英寸移动工作站。",
    "hp-elitepad-g2i-13": "ElitePad 回归：2.8K 120Hz OLED、模块化 SSD，起价约 2,719 美元。",
    "hp-hyperx-omen-16-2027": "140W USB-C、后置三出风口与反转除尘，2027 游戏本新模具的线索。",
    "lg-gram-pro-ai-2027": "把 16 英寸 OLED 压进 990g，韩国 1 月 5 日、CES 开幕前一天先开卖。",
    "gigabyte-aorus-master-2027": "一款游戏本，两套 2027 平台：Nova Lake 与下一代 Ryzen AI 都要上。",
    "alienware-thin-light-2027": "Alienware 也要做超轻薄游戏本，但目前只确认了“更轻”。",
    "lenovo-thinkbook-14-vertiflex": "屏幕能横能竖的 14 英寸 OLED 触控本，概念机可能要量产了。",
    "asus-rog-zephyrus-2027": "ROG Zephyrus 新阵容，1 月 5 日 19:00 PT 在 Explore the ROG Lab 揭晓。",
    "samsung-galaxy-book-7-pro": "只出现在入网认证里的 Galaxy Book 7，会不会来 CES 仍是问号。",
    "intel-core-ultra-series-4-nova-lake": "CES 2027 最核心的 PC 平台；移动 NPU 最高 70 TOPS 已由 HP 提前披露。",
    "amd-ryzen-ai-500-medusa-point": "Zen 6 移动平台要来了？AMD 只确认了发布会，零售型号仍待揭晓。",
    "qualcomm-snapdragon-x2-elite": "已上市的骁龙 X2，在 CES 2027 把叙事转向 Linux 与开发者生态。",
    "nvidia-rtx-spark": "Grace CPU + Blackwell GPU + 最高 128GB 统一内存，Arm PC 的另一条路线。",
    "show-gmktec-neo-x3": "Ryzen AI Max+ 388 加最高 128GB 内存，本机 AI 迷你主机的新选手。",
    "show-minisforum-ai-x2": "Zen 6 APU 与最高 128GB DDR5，1 月 5 日公布详情。",
    "show-lenovo-legion-go-gen2-intel": "8.8 英寸 OLED 加 Intel Arc G3 Extreme？先把爆料当作线索。",
    "show-gigabyte-aorus-rtx-5090-ai-box": "把 RTX 5090 装进 Thunderbolt 5 外置坞，为本地多 Agent 工作流而生。",
    "show-gigabyte-z990-series": "Nova Lake 的座驾：GIGABYTE 将在 CES 2027 预览 Z990 系列。",
    "show-kioxia-eg8": "PCIe 5.0 QLC 做到 10GB/s 级，2027 Q1 进入 OEM 整机。",
    "show-rog-pg32ucdn": "4K 360Hz / QHD 520Hz / FHD 680Hz 三模，1800nit 的 OLED 天花板。",
    "show-rog-xg32ucdmg": "4K 240Hz 三模 OLED，更主流的 32 英寸高刷旗舰。",
    "show-rog-pg27aqwpr-w": "TrueBlack Glossy 2.0 抗反射，26.5 英寸 QHD QD-OLED 的新答案。",
    "show-rog-xg27aqdng-gen2": "QHD 三模最高 750Hz，为极致 FPS 玩家准备。",
    "show-hkc-koorui-antgamer-ces2027": "83.4 英寸 12K、原生 1000Hz、24:9 AI 创作屏，一次全摆上。",
    "show-thunderobot-ces2027": "从游戏本到四盘位 NAS，雷神把全场景阵容带到拉斯维加斯。",
}

FEATURED = {
    "hp-elitebook-x-g3i": 1,
    "intel-core-ultra-series-4-nova-lake": 2,
    "lg-gram-pro-ai-2027": 3,
    "show-rog-pg32ucdn": 4,
    "gigabyte-aorus-master-2027": 5,
}

HEAT = {
    "intel-core-ultra-series-4-nova-lake": 100,
    "hp-elitebook-x-g3i": 98,
    "lg-gram-pro-ai-2027": 94,
    "show-gmktec-neo-x3": 92,
    "asus-rog-zephyrus-2027": 91,
    "show-rog-pg32ucdn": 90,
    "gigabyte-aorus-master-2027": 89,
    "amd-ryzen-ai-500-medusa-point": 88,
    "hp-zbook-ultra-g3a-14": 87,
    "show-minisforum-ai-x2": 86,
    "nvidia-rtx-spark": 85,
    "qualcomm-snapdragon-x2-elite": 84,
    "show-gigabyte-aorus-rtx-5090-ai-box": 82,
    "hp-elitepad-g2i-13": 81,
    "show-hkc-koorui-antgamer-ces2027": 80,
    "alienware-thin-light-2027": 79,
    "show-rog-xg32ucdmg": 78,
    "lenovo-thinkbook-14-vertiflex": 77,
    "hp-elitebook-x-g3a": 76,
    "hp-elitebook-x-flip-g3i": 75,
    "show-gigabyte-z990-series": 74,
    "show-kioxia-eg8": 72,
    "show-rog-xg27aqdng-gen2": 71,
    "show-rog-pg27aqwpr-w": 69,
    "hp-hyperx-omen-16-2027": 68,
    "show-lenovo-legion-go-gen2-intel": 67,
    "show-thunderobot-ces2027": 64,
    "samsung-galaxy-book-7-pro": 60,
}
DEFAULT_HEAT = 65

ACCENTS = {
    "hp-elitebook-x-g3i": "#5f86ff",
    "hp-elitebook-x-flip-g3i": "#8da2ff",
    "hp-elitebook-x-g3a": "#ff7a45",
    "hp-zbook-ultra-g3a-14": "#ffb454",
    "hp-elitepad-g2i-13": "#63d6ff",
    "hp-hyperx-omen-16-2027": "#ff5a5a",
    "lg-gram-pro-ai-2027": "#e6f1ff",
    "gigabyte-aorus-master-2027": "#b18cff",
    "alienware-thin-light-2027": "#77d8ff",
    "lenovo-thinkbook-14-vertiflex": "#57e0c0",
    "asus-rog-zephyrus-2027": "#ff4d6d",
    "samsung-galaxy-book-7-pro": "#9aa8ff",
    "intel-core-ultra-series-4-nova-lake": "#5c8cff",
    "amd-ryzen-ai-500-medusa-point": "#ff6b3d",
    "qualcomm-snapdragon-x2-elite": "#ef4458",
    "nvidia-rtx-spark": "#bdff45",
    "show-gmktec-neo-x3": "#1bd3a5",
    "show-minisforum-ai-x2": "#4aa8ff",
    "show-lenovo-legion-go-gen2-intel": "#9b8cff",
    "show-gigabyte-aorus-rtx-5090-ai-box": "#ffd166",
    "show-gigabyte-z990-series": "#ff8a3d",
    "show-kioxia-eg8": "#2de2e6",
    "show-rog-pg32ucdn": "#c9ff45",
    "show-rog-xg32ucdmg": "#ffb347",
    "show-rog-pg27aqwpr-w": "#7ee8ff",
    "show-rog-xg27aqdng-gen2": "#ff5f8a",
    "show-hkc-koorui-antgamer-ces2027": "#ff5f57",
    "show-thunderobot-ces2027": "#ffcf5c",
}

ART_LABEL = {
    "hp-elitebook-x-g3i": "ELITEBOOK X G3i",
    "hp-elitebook-x-flip-g3i": "ELITEBOOK X FLIP",
    "hp-elitebook-x-g3a": "ELITEBOOK X G3a",
    "hp-zbook-ultra-g3a-14": "ZBOOK ULTRA G3a",
    "hp-elitepad-g2i-13": "ELITEPAD G2i 13",
    "hp-hyperx-omen-16-2027": "OMEN 16 / 2027",
    "lg-gram-pro-ai-2027": "GRAM PRO 16",
    "gigabyte-aorus-master-2027": "AORUS MASTER",
    "alienware-thin-light-2027": "ALIENWARE / LIGHT",
    "lenovo-thinkbook-14-vertiflex": "THINKBOOK VERTIFLEX",
    "asus-rog-zephyrus-2027": "ROG ZEPHYRUS",
    "samsung-galaxy-book-7-pro": "GALAXY BOOK 7",
    "intel-core-ultra-series-4-nova-lake": "NOVA LAKE / SERIES 4",
    "amd-ryzen-ai-500-medusa-point": "RYZEN AI 500",
    "qualcomm-snapdragon-x2-elite": "SNAPDRAGON X2",
    "nvidia-rtx-spark": "RTX SPARK",
    "show-gmktec-neo-x3": "NEO-X3",
    "show-minisforum-ai-x2": "MINISFORUM AI X2",
    "show-lenovo-legion-go-gen2-intel": "LEGION GO GEN 2",
    "show-gigabyte-aorus-rtx-5090-ai-box": "RTX 5090 AI BOX",
    "show-gigabyte-z990-series": "Z990 SERIES",
    "show-kioxia-eg8": "KIOXIA EG8",
    "show-rog-pg32ucdn": "PG32UCDN",
    "show-rog-xg32ucdmg": "XG32UCDMG",
    "show-rog-pg27aqwpr-w": "PG27AQWPR-W",
    "show-rog-xg27aqdng-gen2": "XG27AQDNG GEN2",
    "show-hkc-koorui-antgamer-ces2027": "HKC / 12K / 1000Hz",
    "show-thunderobot-ces2027": "THUNDEROBOT",
}

SHOWCASE_META = {
    "show-gmktec-neo-x3": {"announcedAt": "2026-12-23", "confidence": 86, "eventShort": "CES 2027 · 1 月 7 日发布会"},
    "show-minisforum-ai-x2": {"announcedAt": "2026-12-23", "confidence": 82, "eventShort": "CES 2027 · 1 月 5 日公布详情"},
    "show-lenovo-legion-go-gen2-intel": {"announcedAt": "2026-12-15", "confidence": 62, "eventShort": "CES 2027 · 未官宣"},
    "show-gigabyte-aorus-rtx-5090-ai-box": {"announcedAt": "2026-12-16", "confidence": 88, "eventShort": "CES 2027 · 1 月 5 日发布会"},
    "show-gigabyte-z990-series": {"announcedAt": "2026-12-16", "confidence": 76, "eventShort": "CES 2027 · 展前预览"},
    "show-kioxia-eg8": {"announcedAt": "2026-12-16", "confidence": 86, "eventShort": "CES 2027 · 展出"},
    "show-rog-pg32ucdn": {"announcedAt": "2026-12-22", "confidence": 88, "eventShort": "CES 2027 · 展前发布"},
    "show-rog-xg32ucdmg": {"announcedAt": "2026-12-22", "confidence": 86, "eventShort": "CES 2027 · 展前发布"},
    "show-rog-pg27aqwpr-w": {"announcedAt": "2026-12-22", "confidence": 84, "eventShort": "CES 2027 · 展前发布"},
    "show-rog-xg27aqdng-gen2": {"announcedAt": "2026-12-22", "confidence": 84, "eventShort": "CES 2027 · 展前发布"},
    "show-hkc-koorui-antgamer-ces2027": {"announcedAt": "2026-12-21", "confidence": 80, "eventShort": "CES 2027 · 展台 #30424"},
    "show-thunderobot-ces2027": {"announcedAt": "2026-12-25", "confidence": 80, "eventShort": "CES 2027 · 展前预览"},
}

SHOWCASE_SPEC_LABELS = {
    "cpu": "处理器 / 平台", "memory": "内存", "storage": "存储", "useCase": "适用场景",
    "ports": "接口", "display": "屏幕", "controllers": "手柄", "note": "备注", "gpu": "显卡",
    "aiPerformance": "AI 算力", "connection": "连接", "software": "软件", "chipset": "芯片组",
    "socket": "插槽", "features": "特性", "interface": "接口", "nand": "NAND", "capacities": "容量",
    "sequentialRead": "顺序读取", "sequentialWrite": "顺序写入", "randomRead": "随机读取",
    "randomWrite": "随机写入", "formFactors": "尺寸", "dram": "DRAM", "security": "安全",
    "vsPrev": "对比上代", "sizeInch": "尺寸", "resolution": "分辨率", "panel": "面板",
    "tripleMode": "三模 / 刷新率", "responseMs": "响应时间", "brightness": "亮度", "hdr": "HDR",
    "surface": "表面处理", "refreshHz": "刷新率", "HKC": "HKC", "KOORUI": "KOORUI",
    "ANTGAMER": "ANTGAMER", "booth": "展位", "gaming": "游戏阵容", "AI": "AI 阵容",
    "official": "官方信息", "leaked": "爆料", "launchNote": "上市线索", "event": "活动",
}

SHOWCASE_EXTRA_HIGHLIGHTS = {
    "show-gmktec-neo-x3": ["AMD Ryzen AI Max+ 388，官方称最高 128GB 内存", "CES 2027 旗舰发布会定档 1 月 7 日", "价格与发售时间尚未公布"],
    "show-minisforum-ai-x2": ["Zen 6（预期 Medusa Point）APU，最高 128GB DDR5", "双 M.2 插槽，定位本地 AI 迷你主机", "详情 1 月 5 日公布；是否保留 OCuLink 未确认"],
    "show-lenovo-legion-go-gen2-intel": ["8.8 英寸 OLED 屏幕，可拆卸 TrueStrike 手柄", "最高 Intel Arc G3 Extreme（Windows Latest 爆料）", "Lenovo 尚未官宣，规格与价格都可能变化"],
    "show-gigabyte-aorus-rtx-5090-ai-box": ["RTX 5090 桌面级 GPU，32GB 显存", "Thunderbolt 5 连接，厂商标称超过 3,000 AI TOPS", "GPU Selector 支持多 GPU 工作负载调度"],
    "show-gigabyte-z990-series": ["面向 Intel Core Ultra Series 4（Nova Lake-S）", "Z990 / Z970 / B960 等 900 系芯片组同期曝光", "LGA1954 与现售 LGA1851 不兼容；零售时间未公布"],
    "show-kioxia-eg8": ["PCIe 5.0 x4、NVMe 2.0d，最高 10.3 GB/s 顺序读取", "BiCS FLASH 第 8 代 QLC，无独立 DRAM（HMB）", "M.2 2230 / 2242 / 2280，预计 2027 Q1 进入 OEM 整机"],
    "show-rog-pg32ucdn": ["4K 360Hz / QHD 520Hz / FHD 680Hz 三模", "31.5 英寸 4K Tandem RGB QD-OLED，峰值最高 1800nit", "DisplayPort 2.1、HDMI 2.1、USB-C 98W PD"],
    "show-rog-xg32ucdmg": ["4K 240Hz / QHD 360Hz / FHD 480Hz 三模", "31.5 英寸 4K Tandem RGB QD-OLED，0.03ms 响应", "峰值 1800nit，DisplayHDR True Black 600"],
    "show-rog-pg27aqwpr-w": ["TrueBlack Glossy 2.0 表面，反射较上代降低约 70%", "26.5 英寸 2560×1440 QD-OLED", "OLED Care Pro、ROG ThermalBridge、ROG Gaming AI"],
    "show-rog-xg27aqdng-gen2": ["26.5 英寸 QHD QD-OLED，三模最高 750Hz", "BlackShield Film 与 ROG ThermalBridge", "面向极致 FPS 玩家；价格未公布"],
    "show-hkc-koorui-antgamer-ces2027": ["HKC：83.4 英寸 12K 超宽曲面屏、24:9 AI 创作屏", "ANTGAMER：原生 1000Hz 电竞屏，自研 HMO 氧化物技术", "KOORUI：27 英寸三模显示器与 MiniLED / OLED 阵容"],
    "show-thunderobot-ces2027": ["游戏本、台式整机、显示器、手柄、耳机、键鼠全场景", "桌面多卡工作站、移动工作站、四盘位 NAS 首秀", "具体型号、价格与上市时间尚未公布"],
}

# Which showcase ids duplicate a PC entry already in pcs.json.
SKIP_SHOWCASE = {"show-intel-core-ultra-series-4-nova-lake"}

LANCZOS_NOTE = "示意图为本站编辑的概念插画，不是官方产品图。"


def short_value(value: str, limit: int = 30) -> str:
    value = re.sub(r"\s+", " ", str(value)).strip()
    if len(value) <= limit:
        return value
    return value[: limit - 1].rstrip("，,、；; ") + "…"


def pick_card_specs(specs: list[dict], limit: int = 3) -> list[dict]:
    priority = ["处理器", "平台", "芯片", "NPU", "显卡", "AI 算力", "内存", "屏幕", "刷新率", "三模", "分辨率", "面板", "重量", "容量", "最高配置"]
    picked = []
    used = set()
    for key in priority:
        for i, s in enumerate(specs):
            if i in used:
                continue
            if key in s["label"]:
                picked.append({"label": s["label"], "value": short_value(s["value"], 24)})
                used.add(i)
                break
        if len(picked) >= limit:
            break
    if len(picked) < limit:
        for i, s in enumerate(specs):
            if i not in used and s["label"] not in ("形态", "接口", "摄像头", "对比上代", "备注"):
                picked.append({"label": s["label"], "value": short_value(s["value"], 24)})
                used.add(i)
            if len(picked) >= limit:
                break
    return picked[:limit]


def make_product_pc(item: dict) -> dict:
    pid = item["id"]
    category = item.get("category", "laptop")
    group = {
        "laptop": "laptops", "mobile-workstation": "laptops", "tablet": "laptops",
        "gaming-laptop": "gaming", "platform": "platform",
    }.get(category, "laptops")
    art_type = {
        "laptop": "laptop", "mobile-workstation": "workstation", "tablet": "tablet",
        "gaming-laptop": "gaming-laptop", "platform": "chip",
    }.get(category, "laptop")
    status = item.get("status", "reported")
    status_short = {
        "official": "已发布平台", "official-preview": "官方预热",
        "reported": "媒体报道", "rumor": "传闻",
    }.get(status, "待核实")
    source_short = {
        "hp-elitebook-x-g3i": "HP", "hp-elitebook-x-flip-g3i": "HP", "hp-elitebook-x-g3a": "HP",
        "hp-zbook-ultra-g3a-14": "HP", "hp-elitepad-g2i-13": "HP", "hp-hyperx-omen-16-2027": "HP",
        "lg-gram-pro-ai-2027": "LG", "gigabyte-aorus-master-2027": "GIGABYTE",
        "alienware-thin-light-2027": "Alienware", "lenovo-thinkbook-14-vertiflex": "Lenovo",
        "asus-rog-zephyrus-2027": "ROG", "samsung-galaxy-book-7-pro": "Samsung",
        "intel-core-ultra-series-4-nova-lake": "Intel", "amd-ryzen-ai-500-medusa-point": "AMD",
        "qualcomm-snapdragon-x2-elite": "Qualcomm", "nvidia-rtx-spark": "NVIDIA",
    }.get(pid, item.get("brand", ""))
    price_ref = None
    if pid == "hp-elitepad-g2i-13":
        price_ref = "US$2,719 起（海外参考，非国行定价）"
    highlights = item.get("highlights") or []
    specs = item.get("specs") or []
    return {
        "id": pid,
        "name": item["name"],
        "brand": source_short,
        "brandKey": source_short,
        "group": group,
        "groupLabel": GROUP_BY_ID[group]["label"],
        "sourceType": category,
        "typeLabel": {
            "laptop": "AI 笔记本", "mobile-workstation": "移动工作站", "tablet": "二合一平板",
            "gaming-laptop": "游戏本", "platform": "芯片平台",
        }.get(category, "电脑"),
        "status": status,
        "statusLabel": status_short,
        "statusDetail": item.get("statusLabel", status_short),
        "event": item.get("event", "CES 2027"),
        "eventShort": "CES 2027 · 展前前瞻",
        "announcedAt": item.get("announcedAt"),
        "availability": item.get("availability", "尚未公布"),
        "priceCny": None,
        "priceNote": item.get("priceNote", "尚未公布"),
        "priceRef": price_ref,
        "tagline": TAGLINES.get(pid, item.get("whyItMatters", "")[:80]),
        "why": item.get("whyItMatters", ""),
        "specs": specs,
        "cardSpecs": pick_card_specs(specs),
        "highlights": highlights[:5],
        "caveats": item.get("caveats", ""),
        "sources": item.get("sources", [])[:4],
        "confidence": item.get("confidence", 70),
        "art": pid,
        "artType": art_type,
        "artLabel": ART_LABEL.get(pid, pid.upper()),
        "accent": ACCENTS.get(pid, "#c9ff45"),
        "featured": FEATURED.get(pid, 0),
        "heat": HEAT.get(pid, DEFAULT_HEAT),
        "pickable": True,
    }


def make_product_showcase(item: dict) -> dict:
    pid = item["id"]
    meta = SHOWCASE_META.get(pid, {})
    group = SHOWCASE_GROUP.get(pid, "desktop")
    status = item.get("announcementStatus") or "official-preview"
    if status == "official-teaser":
        status = "official-preview"
    status_short = {
        "official": "已发布平台", "official-preview": "官方预热",
        "reported": "媒体报道", "rumor": "传闻",
    }.get(status, "官方预热")
    ord_map = {k: i for i, k in enumerate([
        "show-gmktec-neo-x3", "show-minisforum-ai-x2", "show-gigabyte-aorus-rtx-5090-ai-box",
        "show-thunderobot-ces2027", "show-rog-pg32ucdn", "show-rog-xg32ucdmg",
        "show-rog-pg27aqwpr-w", "show-rog-xg27aqdng-gen2", "show-hkc-koorui-antgamer-ces2027",
        "show-kioxia-eg8", "show-gigabyte-z990-series", "show-lenovo-legion-go-gen2-intel",
    ])}
    raw = item.get("specs") or {}
    specs = []
    for k, v in raw.items():
        if v in (None, "", [], {}):
            continue
        label = SHOWCASE_SPEC_LABELS.get(k, k)
        if isinstance(v, list):
            value = "；".join(str(x) for x in v)
        else:
            value = str(v)
        specs.append({"label": label, "value": value})
    art_type = {
        "minipc": "minipc", "handheld": "handheld", "egpu": "egpu",
        "motherboard": "motherboard", "ssd": "ssd", "monitor": "monitor",
        "ecosystem": "ecosystem", "cpu-platform": "chip",
    }.get(item.get("type", ""), "minipc")
    highlights = SHOWCASE_EXTRA_HIGHLIGHTS.get(pid) or [s["value"] for s in specs[:3]]
    tagline = TAGLINES.get(pid, item.get("why", "")[:80])
    return {
        "id": pid,
        "name": item["name"],
        "brand": item.get("brand", ""),
        "brandKey": {
            "ASUS ROG": "ROG", "GIGABYTE": "GIGABYTE", "HKC 惠科": "HKC",
            "THUNDEROBOT 雷神": "雷神", "GMKtec": "GMKtec", "Minisforum": "Minisforum",
            "Lenovo": "Lenovo", "KIOXIA": "KIOXIA",
        }.get(item.get("brand", ""), item.get("brand", "")),
        "group": group,
        "groupLabel": GROUP_BY_ID[group]["label"],
        "sourceType": item.get("type", ""),
        "typeLabel": item.get("category", "CES 2027 新品"),
        "status": status,
        "statusLabel": status_short,
        "statusDetail": status_short,
        "event": item.get("event", "CES 2027"),
        "eventShort": meta.get("eventShort", "CES 2027 · 展前前瞻"),
        "announcedAt": meta.get("announcedAt"),
        "availability": item.get("availability", "尚未公布"),
        "priceCny": None,
        "priceNote": item.get("priceNote", "官方未公布价格"),
        "priceRef": None,
        "tagline": tagline,
        "why": item.get("why", ""),
        "specs": specs,
        "cardSpecs": pick_card_specs(specs),
        "highlights": highlights[:5],
        "caveats": "",
        "sources": item.get("sources", [])[:4],
        "confidence": meta.get("confidence", 78),
        "art": pid,
        "artType": art_type,
        "artLabel": ART_LABEL.get(pid, pid.upper().replace("SHOW-", "")),
        "accent": ACCENTS.get(pid, item.get("imageHint", {}).get("accent", "#c9ff45")),
        "featured": FEATURED.get(pid, 0),
        "heat": HEAT.get(pid, DEFAULT_HEAT),
        "pickable": True,
        "showcaseOrder": ord_map.get(pid, 99),
    }


def build_products(pcs: dict, comp: dict) -> dict:
    items = [make_product_pc(x) for x in pcs.get("items", [])]
    for x in comp.get("ces2027Showcase", []):
        if x["id"] in SKIP_SHOWCASE:
            continue
        items.append(make_product_showcase(x))
    # Attach related news ids computed after news is built (in main).
    order = {"laptops": 0, "gaming": 1, "desktop": 2, "platform": 3, "display": 4}
    items.sort(key=lambda x: (order.get(x["group"], 9), -x["heat"], x["name"]))
    # brand list in a curated order
    brand_order = ["HP", "Lenovo", "LG", "Samsung", "Alienware", "ROG", "GIGABYTE", "Intel", "AMD", "Qualcomm", "NVIDIA", "GMKtec", "Minisforum", "HKC", "雷神", "KIOXIA"]
    brands_present = []
    for b in brand_order:
        n = sum(1 for i in items if i["brandKey"] == b)
        if n:
            brands_present.append({"id": b, "label": b, "count": n})
    for b in sorted(set(i["brandKey"] for i in items)):
        if not any(x["id"] == b for x in brands_present):
            brands_present.append({"id": b, "label": b, "count": sum(1 for i in items if i["brandKey"] == b)})
    counts = {g["id"]: sum(1 for i in items if i["group"] == g["id"]) for g in GROUPS}
    return {
        "asOf": iso_now(),
        "dataCutoff": "2026-12-26T11:35:00+08:00",
        "groups": GROUPS,
        "brands": brands_present,
        "counts": counts,
        "total": len(items),
        "items": items,
        "notes": {
            "art": LANCZOS_NOTE,
            "price": "CES 2027 展前产品绝大多数尚未公布官方人民币价格。本站只展示已确认的价格信息；priceCny 为空时显示“待公布”，绝不用估算冒充官方价。",
            "rumor": "标为“传闻”或“媒体报道”的条目未经厂商确认，不能视为 CES 2027 正式发布。",
        },
    }


# ---------------------------------------------------------------------------
# Parts / builder
# ---------------------------------------------------------------------------

PART_GROUPS = [
    {"id": "cpu", "label": "处理器", "en": "CPU", "icon": "cpu", "required": True,
     "hint": "先定平台：Intel LGA1851 或 AMD AM5；插槽必须与主板一致。"},
    {"id": "motherboard", "label": "主板", "en": "MOTHERBOARD", "icon": "motherboard", "required": True,
     "hint": "芯片组与 CPU 插槽匹配，板型必须装得进机箱。"},
    {"id": "memory", "label": "内存", "en": "MEMORY", "icon": "memory", "required": True,
     "hint": "2026 年最大预算变量；32GB 起步，本地 AI / 4K 剪辑建议 64GB。"},
    {"id": "gpu", "label": "显卡", "en": "GRAPHICS", "icon": "gpu", "required": True,
     "hint": "长度必须小于机箱限长，供电接口与功率要匹配电源。"},
    {"id": "ssd", "label": "固态硬盘", "en": "STORAGE", "icon": "ssd", "required": True,
     "hint": "PCIe 5.0 SSD 需插在主板 PCIe 5.0 M.2 插槽才能跑满。"},
    {"id": "cooler", "label": "散热器", "en": "COOLER", "icon": "cooler", "required": True,
     "hint": "按 CPU 最大睿频功耗校验，而不是只看基础功耗。"},
    {"id": "case", "label": "机箱", "en": "CASE", "icon": "case", "required": True,
     "hint": "显卡限长、散热限高、主板板型与电源长度都要放得下。"},
    {"id": "psu", "label": "电源", "en": "POWER", "icon": "psu", "required": True,
     "hint": "要求 ≥ 显卡推荐功率，并为估算峰值留 1.25× 余量。"},
    {"id": "monitor", "label": "显示器", "en": "MONITOR", "icon": "monitor", "required": False,
     "hint": "可选：搭配一台显示器，让清单更接近真实桌面。"},
    {"id": "keyboard", "label": "键盘", "en": "KEYBOARD", "icon": "keyboard", "required": False,
     "hint": "可选：按手感与连接方式选择。"},
    {"id": "mouse", "label": "鼠标", "en": "MOUSE", "icon": "mouse", "required": False,
     "hint": "可选：办公与 FPS 的侧重点不同。"},
    {"id": "headset", "label": "耳机", "en": "HEADSET", "icon": "headset", "required": False,
     "hint": "可选：语音会议与游戏都适用。"},
]

GROUP_ORDER = [g["id"] for g in PART_GROUPS]

SPEC_LABELS = {
    "cores": "核心 / 线程", "threads": "线程数", "boostClockGhz": "最高频率", "baseClockGhz": "基础频率",
    "cacheTotalMb": "缓存总量", "radiatorMm": "冷排规格", "features": "特性",
    "l3CacheMb": "L3 缓存", "l2CacheMb": "L2 缓存", "basePowerW": "基础功耗", "maxTurboPowerW": "最大睿频功耗",
    "tdpW": "功耗", "socket": "插槽", "memorySupport": "内存支持", "pcie": "PCIe", "integratedGraphics": "核显",
    "npuTops": "NPU 算力", "coolerIncluded": "原装散热", "launch": "上市时间", "chipset": "芯片组",
    "formFactor": "板型", "memoryType": "内存类型", "memorySlots": "内存插槽", "maxMemoryGb": "最大内存",
    "pcieX16": "PCIe x16", "m2Slots": "M.2 插槽", "m2Pcie5Slots": "PCIe 5.0 M.2", "lan": "有线网络", "wifi": "无线网络",
    "usb": "USB", "capacityGb": "容量", "kit": "套装", "type": "类型", "speedMtps": "频率", "latency": "时序",
    "voltageV": "电压", "profile": "超频配置", "heightMm": "高度", "rgb": "灯效", "interface": "接口",
    "sequentialReadMbS": "顺序读取", "sequentialWriteMbS": "顺序写入", "nand": "NAND", "dram": "独立缓存",
    "tbw": "TBW", "warrantyYears": "质保", "architecture": "架构", "vramGb": "显存", "vramType": "显存类型",
    "busWidthBit": "位宽", "memorySpeedGbps": "显存速率", "cudaCores": "CUDA 核心", "xeCores": "Xe 核心",
    "streamProcessors": "流处理器", "boostClockMhz": "加速频率", "aiTops": "AI 算力", "lengthMm": "长度",
    "widthMm": "宽度", "slots": "槽位", "powerConnector": "供电接口", "outputs": "视频输出",
    "recommendedPsuWatts": "推荐电源", "formFactorSupport": "支持板型", "gpuLengthMax": "显卡限长",
    "coolerHeightMax": "散热限高", "psuLengthMaxMm": "电源限长", "motherboardFormFactors": "主板支持",
    "dimensionsMm": "尺寸", "radiatorSupport": "水冷支持", "fansIncluded": "标配风扇", "frontPanel": "前面板",
    "sidePanel": "侧板", "wattage": "额定功率", "efficiency": "效率认证", "standard": "规范", "modular": "模组",
    "native12v2x6": "12V-2x6", "pcie8pinCount": "PCIe 8-pin", "eps8pinCount": "EPS 8-pin", "lengthMm": "长度",
    "fanMm": "风扇", "type": "类型", "heatpipes": "热管", "fans": "风扇", "tdpRatingW": "解热能力",
    "socketSupport": "扣具支持", "ramClearanceMm": "内存避让", "noise": "噪音", "weightG": "重量",
    "sizeInch": "尺寸", "resolution": "分辨率", "refreshHz": "刷新率", "panel": "面板", "responseMs": "响应时间",
    "hdr": "HDR", "color": "色域", "surface": "表面", "ports": "接口", "adaptiveSync": "同步技术",
    "vesa": "VESA", "stand": "支架", "layout": "配列", "connection": "连接", "switch": "轴体",
    "keycaps": "键帽", "battery": "续航", "sensor": "传感器", "buttons": "按键", "scroll": "滚轮",
    "compatibility": "兼容性", "driverMm": "单元", "frequencyResponse": "频响", "microphone": "麦克风",
    "cable": "线材",
}


def part_rows(specs: dict) -> list[dict]:
    rows = []
    for k, v in specs.items():
        if v is None or k in ("note", "coolerIncluded", "rgb"):
            continue
        if isinstance(v, list):
            v = " / ".join(str(x) for x in v)
        elif isinstance(v, bool):
            v = "是" if v else "否"
        elif k.endswith("Gb") or k.endswith("Mb") or k.endswith("Mm"):
            if k == "capacityGb":
                v = f"{v} GB"
            elif k == "vramGb":
                v = f"{v} GB"
            elif k == "l3CacheMb" or k == "l2CacheMb":
                v = f"{v} MB"
            else:
                v = f"{v} mm"
        elif k.endswith("Ghz"):
            v = f"{v} GHz"
        elif k.endswith("W"):
            v = f"{v} W"
        elif k.endswith("MbS"):
            v = f"{v} MB/s"
        elif k.endswith("Mhz"):
            v = f"{v} MHz"
        elif k == "heightMm":
            v = f"{v} mm"
        elif k == "sizeInch":
            v = f"{v} 英寸"
        elif k == "refreshHz":
            v = f"{v} Hz" if isinstance(v, (int, float)) else str(v)
        elif k == "warrantyYears":
            v = f"{v} 年"
        rows.append({"label": SPEC_LABELS.get(k, k), "value": str(v)})
    return rows


def part_summary(typ: str, specs: dict, part: dict) -> tuple[str, str, str]:
    """Returns (shortName, summary, perfTag). Explicit per-part overrides win."""
    if part.get("shortName") or part.get("summary") or part.get("perfTag"):
        short = part.get("shortName") or part.get("name", "")
        summary = part.get("summary") or ""
        perf = part.get("perfTag") or ""
        return short, summary, perf
    s = specs
    if typ == "cpu":
        short = part["name"].replace("Intel Core ", "").replace("AMD ", "")
        fps = part.get("performance", {}).get("metrics", {})
        summary = f"{s.get('cores','')} · 最高 {s.get('boostClockGhz','')}GHz · {s.get('socket','')}"
        perf = f"游戏 {fps.get('gaming1440p','—')} · 生产力 {fps.get('productivity','—')}"
        if s.get("npuTops"):
            summary += f" · NPU {s['npuTops']} TOPS"
        return short, summary, perf
    if typ == "motherboard":
        short = {
            "mb-asus-tuf-z890-plus-wifi": "TUF Z890-PLUS",
            "mb-msi-mag-b850-tomahawk-max-wifi": "MAG B850 TOMAHAWK",
            "mb-asus-tuf-b850m-plus-wifi": "TUF B850M-PLUS",
            "mb-maxsun-terminator-z890-c-wifi": "MS-Terminator Z890-C",
        }.get(part["id"], part["name"])
        summary = f"{s.get('chipset','')} · {s.get('formFactor','')} · Wi-Fi {'7' if s.get('wifi') == 'Wi-Fi 7' else '6E'}"
        return short, summary, f"{s.get('m2Slots','')}× M.2"
    if typ == "memory":
        short = {
            "ram-kingbank-silver-32gb-6000": "金百达 银爵 32GB",
            "ram-gskill-trident-z5-royal-x-32gb-6000": "芝奇 皇家戟X 32GB",
            "ram-lexar-thor-64gb-6000": "雷克沙 雷神 64GB",
        }.get(part["id"], part["name"])
        summary = f"{s.get('kit','')} · DDR5-{s.get('speedMtps','')} · {s.get('latency','')} · 高 {s.get('heightMm','')}mm"
        return short, summary, f"{s.get('capacityGb','')}GB"
    if typ == "ssd":
        short = {
            "ssd-zhitai-tiplus7100-2tb": "致态 TiPlus7100 2TB",
            "ssd-wd-black-sn850x-2tb": "WD SN850X 2TB",
            "ssd-zhitai-tipro9000-2tb": "致态 TiPro9000 2TB",
        }.get(part["id"], part["name"])
        summary = f"{s.get('capacityGb','')}GB · PCIe {s.get('interface','').split('PCIe ')[-1].split(' ')[0] if 'PCIe' in s.get('interface','') else '—'} · 读 {s.get('sequentialReadMbS','')}MB/s"
        return short, summary, f"{s.get('sequentialReadMbS','')}MB/s"
    if typ == "gpu":
        short = {
            "gpu-intel-arc-b580": "Arc B580 12GB",
            "gpu-nvidia-rtx-5060": "RTX 5060 8GB",
            "gpu-amd-rx-9070-xt": "RX 9070 XT 16GB",
            "gpu-nvidia-rtx-5070-ti": "RTX 5070 Ti 16GB",
        }.get(part["id"], part["name"])
        summary = f"{s.get('vramGb','')}GB {s.get('vramType','')} · 长 {s.get('lengthMm','')}mm · {s.get('tdpW','')}W · {s.get('powerConnector','')}"
        perf = f"游戏 {part.get('performance', {}).get('metrics', {}).get('gaming1440p','—')} · 创作 {part.get('performance', {}).get('metrics', {}).get('productivity','—')}"
        return short, summary, perf
    if typ == "case":
        short = {"case-lianli-lancool-216": "联力 LANCOOL 216", "case-sama-pinghead-m2": "先马 平头哥 M2"}.get(part["id"], part["name"])
        summary = f"支持 {'/'.join(s.get('motherboardFormFactors', []))} · 显卡 ≤{s.get('gpuLengthMax','')}mm · 风冷 ≤{s.get('coolerHeightMax','')}mm"
        return short, summary, f"GPU ≤{s.get('gpuLengthMax','')}mm"
    if typ == "psu":
        short = {
            "psu-superflower-leadex3-850": "振华 LEADEX III 850W",
            "psu-superflower-leadex3-1000": "振华 LEADEX III 1000W",
            "psu-msi-mag-a650bn-iii": "微星 MAG A650BN 650W",
        }.get(part["id"], part["name"])
        summary = f"{s.get('wattage','')}W · {s.get('efficiency','')} · {s.get('modular','')} · {'原生 12V-2x6' if s.get('native12v2x6') else '无 12V-2x6'}"
        return short, summary, f"{s.get('wattage','')}W"
    if typ == "cooler":
        short = {"cooler-thermalright-pa120-se": "利民 PA120 SE", "cooler-deepcool-ak620-g2-digital": "九州风神 AK620 G2"}.get(part["id"], part["name"])
        summary = f"{s.get('type','')} · 高 {s.get('heightMm','')}mm · 解热 {s.get('tdpRatingW','')}W"
        return short, summary, f"{s.get('tdpRatingW','')}W"
    if typ == "monitor":
        short = {
            "monitor-lg-27gx790a": "LG 27GX790A 480Hz",
            "monitor-thunderobot-jq27f320e-wb": "雷神 JQ27F320E 320Hz",
            "monitor-thunderobot-jq27f240p": "雷神 JQ27F240P 240Hz",
        }.get(part["id"], part["name"])
        summary = f"{s.get('sizeInch','')} 英寸 · {s.get('resolution','')} · {s.get('refreshHz','')}Hz · {s.get('panel','')}"
        return short, summary, f"{s.get('refreshHz','')}Hz"
    if typ == "keyboard":
        short = "ROG 游侠2 98 无线"
        summary = f"{s.get('layout','')} · {s.get('connection','')} · {s.get('switch','')}"
        return short, summary, "三模"
    if typ == "mouse":
        short = "罗技 MX Master 3S"
        summary = f"{s.get('sensor','')} · {s.get('connection','')} · {s.get('weightG','')}g"
        return short, summary, "办公 / 创作"
    if typ == "headset":
        short = "HyperX Cloud III"
        weight = str(s.get("weightG", ""))
        weight = weight if weight.endswith("g") else weight + "g"
        summary = f"{s.get('driverMm','')}mm 单元 · {s.get('connection','')} · {weight}"
        return short, summary, "有线"
    return part["name"], "", ""


def build_parts(comp: dict) -> dict:
    grouped = {g["id"]: [] for g in PART_GROUPS}
    for typ, items in comp.get("components", {}).items():
        for p in items:
            group = typ
            if typ == "peripheral":
                # Prefer the explicit subtype; fall back to legacy id keywords
                # so older data files keep classifying correctly.
                subtype = p.get("subtype", "")
                if subtype in ("keyboard", "mouse", "headset"):
                    group = subtype
                elif "scope" in p["id"] or "keyboard" in p["id"]:
                    group = "keyboard"
                elif "master-3s" in p["id"] or "mouse" in p["id"]:
                    group = "mouse"
                elif "cloud-iii" in p["id"] or "headset" in p["id"]:
                    group = "headset"
            if group not in grouped:
                continue
            short, summary, perf = part_summary(group, p.get("specs", {}), p)
            perf_metrics = p.get("performance", {}).get("metrics", {})
            row = {
                "id": p["id"],
                "name": p["name"],
                "shortName": short,
                "brand": p.get("brand", ""),
                "group": group,
                "priceCny": p.get("priceCny"),
                "priceRangeCny": p.get("priceRangeCny"),
                "priceConfidence": p.get("priceConfidence"),
                "priceNote": p.get("priceNote", ""),
                "summary": summary,
                "perfTag": perf,
                "status": p.get("status", "current"),
                "specs": p.get("specs", {}),
                "specRows": part_rows(p.get("specs", {})),
                "compat": p.get("compatibility", {}),
                "metrics": perf_metrics,
                "score": p.get("performance", {}).get("score"),
                "perfNote": p.get("performance", {}).get("note", ""),
                "why": p.get("why", ""),
                "sources": p.get("sources", [])[:3],
                "accent": p.get("imageHint", {}).get("accent", "#c9ff45"),
                "icon": p.get("imageHint", {}).get("icon", group),
                "isReference": True,
            }
            grouped[group].append(row)
    presets_src = comp.get("meta", {}).get("buildTemplates", [])
    presets = []
    order = ["build-intel-1080p-value", "build-amd-compact", "build-intel-2k", "build-amd-2k-highfps", "build-intel-ai-creator", "build-amd-4k-flagship", "build-intel-creator-flagship", "build-amd-dual-x3d", "build-rtx-5090-flagship"]
    names = {
        "build-intel-1080p-value": "1080p 入门",
        "build-amd-compact": "紧凑 mATX",
        "build-intel-2k": "2K 均衡",
        "build-amd-2k-highfps": "2K 高帧",
        "build-intel-ai-creator": "本地 AI 创作",
        "build-amd-4k-flagship": "480Hz 双修旗舰",
        "build-intel-creator-flagship": "Ultra 9 创作旗舰",
        "build-amd-dual-x3d": "双 X3D 旗舰",
        "build-rtx-5090-flagship": "RTX 5090 旗舰",
    }
    by_id = {p["id"]: p for arr in grouped.values() for p in arr}
    for ps in presets_src:
        items = ps.get("items", {})
        total = sum(by_id[i]["priceCny"] * 1 for i in items.values() if i in by_id)
        presets.append({
            "id": ps["id"],
            "name": names.get(ps["id"], ps.get("name", ps["id"])),
            "fullName": ps.get("name", ""),
            "useCase": ps.get("useCase", ""),
            "tag": names.get(ps["id"], "方案"),
            "items": items,
            "notes": ps.get("notes", ""),
            "targetResolution": ps.get("targetResolution", ""),
            "estimatedPeakWatts": ps.get("estimatedPeakWatts"),
            "totalCny": total,
            "order": order.index(ps["id"]) if ps["id"] in order else 99,
        })
    presets.sort(key=lambda x: x["order"])
    notes = comp.get("risks", [])
    return {
        "asOf": iso_now(),
        "dataCutoff": comp.get("meta", {}).get("asOf", "2026-12-26"),
        "currency": "CNY",
        "priceDisclaimer": comp.get("meta", {}).get("priceDisclaimer", "价格为 2026-12 中国市场估算/含税参考，非官方定价，会波动。"),
        "priceMethod": comp.get("meta", {}).get("priceMethod", ""),
        "taxNote": comp.get("meta", {}).get("taxNote", ""),
        "groupsMeta": PART_GROUPS,
        "groupOrder": GROUP_ORDER,
        "requiredGroups": [g["id"] for g in PART_GROUPS if g["required"]],
        "optionalGroups": [g["id"] for g in PART_GROUPS if not g["required"]],
        "parts": grouped,
        "presets": presets,
        "defaultPreset": "build-intel-1080p-value",
        "formula": {
            "peakPower": "估算整机峰值 P = CPU 最大睿频功耗 + 显卡功耗 + 80W（主板、内存、风扇、存储余量）",
            "psu": "电源额定功率需 ≥ 显卡推荐功率，且 ≥ 1.25 × P；并满足显卡供电接口。",
            "gamingIndex": "GPU 1440p 游戏指数以 RTX 5070 Ti=100 为基准（RTX 5080 / 5090 等可超过 100）。综合游戏指数 = 0.82 × GPU 1440p 游戏指数 + 0.18 × CPU 1440p 游戏指数；核显模式使用核显相对指数。",
            "creationIndex": "创作指数（0–100）= 0.60 × CPU 生产力 + 0.30 × 显卡创作指数 + 0.10 × 内存生产力。",
            "fps": "FPS 为基于 RTX 5070 Ti≈100 与公开评测相对定位的区间中值估算：1080p 约 200、1440p 约 150、4K 约 78（高画质、原生分辨率、无帧生成），再按 GPU/CPU 相对指数缩放并施加 CPU 上限；RTX 5080 / 5090 等更高端型号按相对指数外推，误差更大。不是实测。",
            "prices": "总价 = 所选配件 2026-12 中国市场 CNY 估算参考价之和；不含运费、装机服务、操作系统与延保。",
            "disclaimer": "游戏指数以 RTX 5070 Ti≈100 为基准、可超过 100；创作指数为 0–100。两者均为本站内部相对估算（误差约 ±5–10 分），FPS 估算误差更大；仅用于横向比较，不可当作评测数据或购买承诺。",
        },
        "compatibilityRules": comp.get("meta", {}).get("compatibilityRules", []),
        "notes": notes,
    }


# ---------------------------------------------------------------------------
# Site meta / news linkage
# ---------------------------------------------------------------------------

def build_event(pcs: dict) -> dict:
    ev = pcs.get("event", {})
    return {
        "name": "CES 2027",
        "edition": ev.get("edition", "CES 60 周年"),
        "start": ev.get("start", "2027-01-06"),
        "end": ev.get("end", "2027-01-09"),
        "city": ev.get("city", "Las Vegas"),
        "state": ev.get("state", "Nevada"),
        "country": ev.get("country", "United States"),
        "venue": "Las Vegas Convention Center 及周边场馆",
        "mediaDays": ev.get("mediaDays", ["2027-01-04", "2027-01-05"]),
        "showFloorOpenPt": "2027-01-06T10:00:00-08:00",
        "showFloorOpenLocal": "2027-01-07T02:00:00+08:00",
        "countdownLabel": "展馆开幕 · 北京时间 1 月 7 日 02:00",
        "countdownNote": "对应拉斯维加斯时间 1 月 6 日 10:00 PT",
        "officialUrl": "https://www.ces.tech/",
        "mediaDaysUrl": "https://www.ces.tech/press-releases/cta-announces-expanded-official-ces-2027-media-days-schedule",
        "agenda": ev.get("schedule", []),
        "scheduleCards": [
            {"id": "media-day", "date": "01.04", "weekday": "周一", "title": "媒体日：趋势与展前预览",
             "desc": "CTA Tech Trends 15:00 PT；CES Unveiled 16:00–19:00 PT；三星 The First Look 19:00 PT。",
             "beijing": "北京时间 1 月 5 日 07:00 起", "tag": "MEDIA DAY 01", "start": "2027-01-04", "end": "2027-01-04"},
            {"id": "keynote-day", "date": "01.05", "weekday": "周二", "title": "芯片双雄登场",
             "desc": "AMD 10:00 PT；Intel 15:00–17:30 PT；ASUS 15:00 PT；GIGABYTE 16:00 PT；ROG 19:00 PT。",
             "beijing": "北京时间 1 月 6 日 02:00 起", "tag": "KEYNOTE DAY", "start": "2027-01-05", "end": "2027-01-05"},
            {"id": "opening-day", "date": "01.06", "weekday": "周三", "title": "展馆开门，Lenovo 登 Sphere",
             "desc": "展馆 10:00 PT 开放；Qualcomm 10:40 PT；Lenovo Tech World 17:00 PT。",
             "beijing": "北京时间 1 月 7 日 02:00 开展", "tag": "SHOW OPENS", "start": "2027-01-06", "end": "2027-01-06"},
            {"id": "show-days", "date": "01.07–09", "weekday": "周四至周六", "title": "现场体验与跟进",
             "desc": "GMKtec 1 月 7 日发布会；新品上手、价格与上市信息在这三天集中释放。",
             "beijing": "北京时间 1 月 8–10 日", "tag": "SHOW DAYS", "start": "2027-01-07", "end": "2027-01-09"},
        ],
        "sources": ev.get("sources", []),
    }


def build_site(pcs: dict, comp: dict, feeds: dict) -> dict:
    chosen_feeds = ["techpowerup", "toms-hardware", "guru3d", "windowscentral", "techradar", "kitguru", "tweaktown", "the-verge", "phoronix", "ithome", "expreview"]
    feed_map = {f["id"]: f for f in feeds.get("feeds", [])}
    site_feeds = []
    for fid in chosen_feeds:
        f = feed_map.get(fid)
        if not f:
            continue
        site_feeds.append({
            "id": f["id"], "name": f["name"], "url": f["url"], "siteUrl": f.get("siteUrl", ""),
            "language": f.get("language", "en"), "weight": f.get("weight", 3),
        })
    signals = [
        {
            "id": "signal-on-device",
            "num": "01",
            "tag": "端侧智能体",
            "color": "#c9ff45",
            "title": "算力重心，正在回到桌面与掌边",
            "body": "HP 提前披露 Nova Lake 移动 NPU 最高 70 TOPS；ZBook Ultra G3a 14 把统一内存推到 192GB，RTX Spark 与两台 128GB 迷你主机紧随其后。2027 的 PC 叙事，正从“TOPS 数字”转向“本地能跑多大的智能体”。",
            "meta": "端侧 AI · 统一内存 · Agentic PC",
            "link": "#/product/intel-core-ultra-series-4-nova-lake",
            "linkLabel": "查看 Nova Lake",
            "source": "HP · NVIDIA · Qualcomm · GMKtec / Minisforum",
            "sources": [
                {"title": "HP EliteBook X G3i: 70 TOPS NPU — Notebookcheck", "url": "https://www.notebookcheck.net/40-percent-faster-HP-reveals-Intel-Nova-Lake-mobile-NPU-TOPS-performance.1474224.0.html"},
                {"title": "NVIDIA RTX Spark — NVIDIA", "url": "https://www.nvidia.com/en-us/geforce/news/gfecnt/20266/computex-2026-nvidia-geforce-rtx-announcements/"},
                {"title": "GMKtec NEO-X3 — IT之家", "url": "https://it.ithome.com/archiver/1/046/675.htm"},
            ],
        },
        {
            "id": "signal-platform-gap",
            "num": "02",
            "tag": "购买时机",
            "color": "#6d8cff",
            "title": "平台换代在即，但 CES 不是开卖日",
            "body": "Nova Lake 的完整细节要等 Intel 1 月 5 日发布会，零售节奏仍可能晚于 CES；AMD 只确认了发布会，Ryzen AI 500 的名字都还没官宣。刚需装机看现在的 AM5 / LGA1851，想等新平台，先看清“发布”和“买到”之间的时差。",
            "meta": "Nova Lake · Ryzen AI 500 · 购买建议",
            "link": "#/build",
            "linkLabel": "先用在售件配一台",
            "source": "Intel · AMD · TechPowerUp",
            "sources": [
                {"title": "Intel Global Flagship Event — OC3D", "url": "https://overclock3d.net/news/cpu_mainboard/intel-confirms-global-flagship-event-at-ces-2027/"},
                {"title": "Nova Lake-S 发布时点 — TechPowerUp", "url": "https://www.techpowerup.com/355494/intel-reportedly-launching-all-single-tile-nova-lake-s-chips-on-the-same-day"},
            ],
        },
        {
            "id": "signal-memory",
            "num": "03",
            "tag": "预算变量",
            "color": "#ff9159",
            "title": "内存危机，正在改写整机预算",
            "body": "32GB DDR5-6000 套装从年初约 480 元涨到 12 月约 2,900 元，本站参考价锚点为 ¥3,299；64GB 套装接近 ¥6,000。2027 年装机的第一件事，不再是选显卡，而是先决定 32GB 还是 64GB，再反推 CPU 与 GPU。",
            "meta": "DDR5 · 2026-12 行情 · 预算重排",
            "link": "#/news/dram-price-crisis",
            "linkLabel": "读内存行情分析",
            "source": "快科技 · IT168 · 大河网",
            "sources": [
                {"title": "32GB 内存从 480 元涨到 2900 元 — 网易/快科技", "url": "https://www.163.com/dy/article/LDNJFE0V0511CPVM.html"},
                {"title": "2026 年 12 月装机：先算内存和固态 — IT168", "url": "https://cpu.it168.com/a2026/1214/6963/000006963405.shtml"},
            ],
        },
    ]
    source_directory = [
        {"name": "CES 官方 / CTA", "note": "展期、媒体日、主题演讲与日程", "url": "https://www.ces.tech/"},
        {"name": "HP Newsroom", "note": "EliteBook / ZBook / ElitePad 2027 阵容", "url": "https://www.hp.com/us-en/newsroom/press-releases/2026/hp-brings-trusted-ai-to-work-with-connected-intelligence.html"},
        {"name": "Intel Newsroom", "note": "CES 2027 媒体通告与 Core Ultra 预告", "url": "https://www.intel.com/content/www/us/en/newsroom/news/corporate/ces-2027-media-alert.html"},
        {"name": "AMD at CES 2027", "note": "发布会时间、主讲人与直播", "url": "https://www.amd.com/en/corporate/events/ces.html"},
        {"name": "ASUS Pressroom", "note": "ROG Zephyrus、ROG OLED 显示器", "url": "https://press.asus.com/news/press-releases/rog-announces-next-oled-gaming-monitors-for-ces-2027/"},
        {"name": "Samsung Newsroom", "note": "The First Look 2027", "url": "https://news.samsung.com/global/the-first-look-2027"},
        {"name": "NVIDIA", "note": "RTX Spark 与 CES 2027 活动页", "url": "https://www.nvidia.com/en-us/events/ces/"},
        {"name": "Qualcomm", "note": "Snapdragon X2 与 CES 2027", "url": "https://www.qualcomm.com/company/events/ces"},
        {"name": "Notebookcheck", "note": "HP / LG / 游戏本实机与规格核验", "url": "https://www.notebookcheck.net/"},
        {"name": "TechPowerUp", "note": "平台、存储、主板与行业线索", "url": "https://www.techpowerup.com/"},
        {"name": "IT之家", "note": "中文 CES 线索与国内显示/迷你主机动态", "url": "https://www.ithome.com/"},
        {"name": "Tom's Hardware", "note": "装机、评测与硬件新闻", "url": "https://www.tomshardware.com/"},
    ]
    faq = [
        {"q": "为什么很多 CES 2027 产品还没有价格？", "a": "截至 2026-12-26，CES 2027 尚未开幕，多数整机只做了展前预告或发布，厂商尚未公布官方人民币定价。本站绝不会用估算冒充官方价；能做的，是把“尚未公布”、海外参考价、来源和置信度都写清楚。能在国内买到的在售参考件，则在模拟选装里标为 2026-12 估算价。"},
        {"q": "新闻真的每 2 小时更新吗？", "a": "GitHub Actions 计划每 2 小时（UTC 奇数小时第 23 分）抓取 11 个中英文电脑科技 RSS/Atom 源，自动筛选、翻译、去重并写入新闻数据，再部署到 GitHub Pages。GitHub 的定时任务可能延迟数分钟；如遇源站故障，会保留上一次成功的数据。产品库的规格与价格由编辑人工核验，快讯不会自动改写产品参数。"},
        {"q": "“可点亮”是不是保证装好一定能开机？", "a": "不是。模拟器校验的是最关键的硬兼容项：CPU 插槽、内存类型、主板板型、显卡限长、散热限高与扣具、电源功率与供电接口、机箱与电源尺寸等。它不替代 BIOS 版本、背线空间、显卡厚度/越肩、电源线材数量与个体装配差异的人工复核。请把结果当作一份可解释的装机检查清单。"},
        {"q": "性能指数和 FPS 是实测吗？", "a": "不是。游戏指数以 RTX 5070 Ti≈100 为基准，可超过 100；创作指数为 0–100 内部指数。二者都是本站基于公开规格与相对定位建立的相对估算；FPS 是根据 GPU 相对指数与目标分辨率计算的区间中值估算，并施加 CPU 上限。它们用于横向比较，误差可能达到 ±10 分，FPS 误差更大（RTX 5080 / 5090 等更高端型号为相对指数外推）。每个部件页都给出了口径与来源；厂商 TOPS 数字也不可直接跨架构对比。"},
        {"q": "AI 助手接入的是什么？会泄露我的问题吗？", "a": "默认在浏览器内检索本站产品、新闻、配件与口径资料，直接生成带引用的回答，不发送问题到任何服务器。开启“联网增强”后，问题和精选的站内上下文才会发送到第三方在线模型（DeepSeek 或备用模型）润色；也可以关闭联网，只使用本地检索。请不要在对话里输入个人敏感信息。"},
        {"q": "这是 CES 官方或 NVIDIA / DeepSeek 的网站吗？", "a": "不是。本站是独立编辑的展前情报项目，与 CTA、CES、NVIDIA、AMD、Intel、DeepSeek 或任何厂商均无隶属、赞助或背书关系。视觉语言参考了消费电子与 AI 产品的暗色编辑风格，但所有概念插画与界面均为原创，不构成官方产品图。"},
        {"q": "为什么没有 Acer、MSI 的整机？", "a": "截至 2026-12-26，Acer 与 MSI 的 CES 2027 整机信息尚无可核实的一手发布；MSI 的预热集中在 Z990 等主板组件线。本站选择宁缺毋滥，不把常规猜测写成新品。后续如出现可靠官方信息，会补入产品库与新闻流。"},
    ]
    update = {
        "cron": "23 */2 * * *",
        "cronUtc": True,
        "beijing": "每 2 小时的第 23 分（UTC 奇数小时）→ 北京时间 09:23 / 11:23 / 13:23 …",
        "note": "GitHub Actions 的 schedule 为最佳努力触发，可能延迟数分钟；源站限流或故障时会跳过并在下一次重试。产品库规格与价格需人工核验，不随快讯自动改写。",
        "workflowUrl": "https://github.com/wangchenming725/ces-2027-compute/actions/workflows/update.yml",
    }
    method = {
        "dataCutoff": "2026-12-26",
        "dataCutoffLocal": "2026-12-26T11:35:00+08:00",
        "editorialLine": "已确认的发布 / 官方预热 / 可靠报道 / 传闻，四种状态严格分开。",
        "pricePolicy": "整机：只录入有来源的价格；人民币官方价未公布时显示“待公布”，不换算、不估算。选装件：2026-12 中国大陆含税估算参考，非官方定价，波动可能达 ±10–30%。",
        "performancePolicy": "整机性能只引用厂商口径并明确标注；模拟选装的指数、FPS 与功耗为本站估算，不是实测。",
        "artPolicy": LANCZOS_NOTE,
        "linkPolicy": "所有事实尽量链接到一手来源或一级媒体；传闻与报道独立标注。",
        "updatePolicy": "快讯每 2 小时自动更新；产品库人工核验；不自动把快讯里未经确认的数字写成产品规格。",
    }
    ai = {
        "intro": "前沿助手默认在浏览器内检索本站数据，不需要服务器或 API Key；可开启联网增强，把问题和精选上下文交给在线模型润色。",
        "architecture": [
            "本地检索：对 28 个 CES 2027 产品/平台、20+ 条新闻与 31 个在售参考件做关键词与意图打分。",
            "本地回答：按“产品/价格/对比/选装/最新/日程”等意图生成结构化答案，附站内链接与来源。",
            "联网增强：开启开关后，尝试调用 DeepSeek（Puter.js）或备用在线模型；失败时自动回退到本地检索，不会让问题悬空。",
            "可选 BYOK：在联网增强中可使用用户自己的 DeepSeek API Key（仅保存在当前浏览器），直连官方 OpenAI 兼容接口。",
        ],
        "privacy": "本地模式不发出任何问题内容。联网增强会把问题与检索到的站内资料发送给所选第三方模型提供商；不要输入敏感个人信息。",
        "limits": "AI 可能误解问题或遗漏信息；涉及价格、规格与兼容性时，请以标注的来源和人工复核为准。",
    }
    questions = [
        "HP EliteBook X G3i 的 NPU 是多少？",
        "Nova Lake 什么时候能买到？",
        "2K 游戏机怎么配？预算 1.5 万够吗？",
        "32GB 内存为什么这么贵？",
        "CES 2027 有哪些 OLED 显示器？",
        "RTX Spark 和锐龙 AI Max 有什么区别？",
    ]
    return {
        "asOf": iso_now(),
        "dataCutoff": "2026-12-26T11:35:00+08:00",
        "site": {
            "name": "计算前沿",
            "en": "COMPUTE FRONTIER",
            "title": "CES 2027 · 计算前沿",
            "tagline": "下一代个人计算，先在这里显形。",
            "description": "CES 2027 与电脑有关的一切：已确认发布、可靠前瞻、产品参数与价格、每 2 小时更新的新闻、可溯源 AI 问答，以及 CNY 模拟选装与性能估算。",
            "github": "https://github.com/wangchenming725/ces-2027-compute",
            "pages": "https://wangchenming725.github.io/ces-2027-compute/",
            "independence": "独立编辑项目，不代表 CTA、CES、NVIDIA、AMD、Intel、DeepSeek 或任何厂商。CES® 是 Consumer Technology Association 的注册商标。",
        },
        "event": build_event(pcs),
        "signals": signals,
        "sources": source_directory,
        "feeds": site_feeds,
        "faq": faq,
        "update": update,
        "method": method,
        "ai": ai,
        "questions": questions,
        "builder": {
            "priceDisclaimer": "价格为 2026-12 中国市场估算/含税参考，非官方定价，会波动；不含运费、装机服务、操作系统与延保。",
            "inspiredBy": "方案基于 research/components.json 的 2026-12 价格锚点与公开规格；并非实时电商报价。",
        },
    }


# ---------------------------------------------------------------------------
# News linking + merge
# ---------------------------------------------------------------------------

NEWS_LINK_RULES = [
    (r"nova lake|core ultra series 4|core ultra 4000|z990|lga1954", ["intel-core-ultra-series-4-nova-lake"]),
    (r"hp|elitebook|zbook|elitepad|omen", ["hp-elitebook-x-g3i", "hp-elitebook-x-flip-g3i", "hp-elitebook-x-g3a", "hp-zbook-ultra-g3a-14", "hp-elitepad-g2i-13", "hp-hyperx-omen-16-2027"]),
    (r"lg gram|gram pro", ["lg-gram-pro-ai-2027"]),
    (r"aorus master", ["gigabyte-aorus-master-2027"]),
    (r"alienware", ["alienware-thin-light-2027"]),
    (r"thinkbook|vertiflex", ["lenovo-thinkbook-14-vertiflex"]),
    (r"zephyrus|rog lab", ["asus-rog-zephyrus-2027"]),
    (r"galaxy book", ["samsung-galaxy-book-7-pro"]),
    (r"ryzen ai 500|medusa point|zen 6", ["amd-ryzen-ai-500-medusa-point"]),
    (r"snapdragon x2|骁龙 x2", ["qualcomm-snapdragon-x2-elite"]),
    (r"rtx spark", ["nvidia-rtx-spark"]),
    (r"neo-x3|gmktec|极摩客", ["show-gmktec-neo-x3"]),
    (r"minisforum|ai x2", ["show-minisforum-ai-x2"]),
    (r"legion go", ["show-lenovo-legion-go-gen2-intel"]),
    (r"5090 ai box|ai box", ["show-gigabyte-aorus-rtx-5090-ai-box"]),
    (r"kioxia|eg8", ["show-kioxia-eg8"]),
    (r"rog.*(oled|monitor|pg32|xg32|pg27|xg27)|pg32ucdn|xg32ucdmg|pg27aqwpr|xg27aqdng", ["show-rog-pg32ucdn", "show-rog-xg32ucdmg", "show-rog-pg27aqwpr-w", "show-rog-xg27aqdng-gen2"]),
    (r"hkc|koorui|antgamer|1000hz", ["show-hkc-koorui-antgamer-ces2027"]),
    (r"thunderobot|雷神", ["show-thunderobot-ces2027"]),
    (r"samsung|galaxy book|the first look", ["samsung-galaxy-book-7-pro"]),
]


def link_news_to_products(news_items: list[dict], products: list[dict]) -> None:
    valid = {p["id"] for p in products}
    for n in news_items:
        if n.get("relatedProducts"):
            n["relatedProducts"] = [x for x in n["relatedProducts"] if x in valid]
            continue
        text = " ".join([n.get("title", ""), n.get("summary", ""), " ".join(n.get("tags", []))]).lower()
        found = []
        for pattern, ids in NEWS_LINK_RULES:
            if re.search(pattern, text, re.I):
                for i in ids:
                    if i in valid and i not in found:
                        found.append(i)
        n["relatedProducts"] = found


def main():
    pcs = load(RESEARCH / "pcs.json")
    comp = load(RESEARCH / "components.json")
    feeds = load(RESEARCH / "feeds.json")

    SITE_DATA.mkdir(parents=True, exist_ok=True)
    products = build_products(pcs, comp)
    parts = build_parts(comp)
    site = build_site(pcs, comp, feeds)

    curated_path = SCRIPTS / "curated-news.json"
    curated = load(curated_path) if curated_path.exists() else []
    news_path = SITE_DATA / "news.json"
    existing_auto = []
    if news_path.exists():
        try:
            old = load(news_path)
            existing_auto = [x for x in old.get("items", []) if x.get("auto")]
        except Exception:
            existing_auto = []

    items = list(curated) + existing_auto
    # de-dupe by id
    seen = set()
    deduped = []
    for n in items:
        if n["id"] in seen:
            continue
        seen.add(n["id"])
        deduped.append(n)
    for n in curated:
        n.setdefault("auto", False)
    link_news_to_products(deduped, products["items"])
    deduped.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)

    # Attach related news ids (top 4) to products.
    for p in products["items"]:
        rel = [n["id"] for n in deduped if p["id"] in n.get("relatedProducts", [])][:4]
        p["relatedNews"] = rel

    news = {
        "total": len(deduped),
        "asOf": iso_now(),
        "dataCutoff": "2026-12-26T11:35:00+08:00",
        "updateNote": "编辑精选 + 每 2 小时自动抓取快讯。自动快讯为机器筛选与翻译，标题与摘要以原始来源为准。",
        "items": deduped,
    }

    dump(SITE_DATA / "products.json", products)
    dump(SITE_DATA / "parts.json", parts)
    dump(SITE_DATA / "site.json", site)
    dump(SITE_DATA / "news.json", news, pretty=True)

    print(f"products: {len(products['items'])}")
    print(f"parts: {sum(len(v) for v in parts['parts'].values())} in {len(parts['parts'])} groups")
    print(f"presets: {len(parts['presets'])}")
    print(f"news: {len(deduped)} ({len(curated)} curated, {len(existing_auto)} auto preserved)")
    print("groups:", products["counts"])
    print("brands:", [(b["id"], b["count"]) for b in products["brands"]])


if __name__ == "__main__":
    main()
