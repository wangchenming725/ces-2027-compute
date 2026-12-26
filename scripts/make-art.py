#!/usr/bin/env python3
"""Generate original editorial concept art (SVG), hero, favicon and social image.
All illustrations are original, abstract, vector-only and intentionally low-weight.
Run: python scripts/make-art.py
"""
from __future__ import annotations

import html
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ART_DIR = ROOT / "site" / "assets" / "art"
ASSETS = ROOT / "site" / "assets"
DATA = json.loads((ROOT / "site" / "data" / "products.json").read_text(encoding="utf-8"))

TAGS = {
    "hp-elitebook-x-g3i": "70 TOPS NPU",
    "hp-elitebook-x-flip-g3i": "FLIP / TOUCH",
    "hp-elitebook-x-g3a": "NEXT-GEN AMD",
    "hp-zbook-ultra-g3a-14": "192GB UNIFIED",
    "hp-elitepad-g2i-13": "2.8K OLED TABLET",
    "hp-hyperx-omen-16-2027": "140W USB-C",
    "lg-gram-pro-ai-2027": "990g / 16-IN OLED",
    "gigabyte-aorus-master-2027": "DUAL PLATFORM",
    "alienware-thin-light-2027": "LIGHTER / 2027",
    "lenovo-thinkbook-14-vertiflex": "ROTATE 90°",
    "asus-rog-zephyrus-2027": "ROG LAB / 01.05",
    "samsung-galaxy-book-7-pro": "GALAXY AI / RUMOR",
    "intel-core-ultra-series-4-nova-lake": "SERIES 4 / 70 TOPS",
    "amd-ryzen-ai-500-medusa-point": "ZEN 6 / EXPECTED",
    "qualcomm-snapdragon-x2-elite": "ARM PC / LINUX",
    "nvidia-rtx-spark": "GRACE + BLACKWELL",
    "show-gmktec-neo-x3": "RYZEN AI MAX+ 388",
    "show-minisforum-ai-x2": "ZEN 6 / 128GB",
    "show-lenovo-legion-go-gen2-intel": "ARC G3 EXTREME?",
    "show-gigabyte-aorus-rtx-5090-ai-box": "RTX 5090 / TB5",
    "show-gigabyte-z990-series": "Z990 / LGA1954",
    "show-kioxia-eg8": "PCIE 5.0 / QLC",
    "show-rog-pg32ucdn": "4K 360Hz / 1800nit",
    "show-rog-xg32ucdmg": "4K 240Hz / TRIPLE",
    "show-rog-pg27aqwpr-w": "GLOSSY 2.0 / -70% REFLECT",
    "show-rog-xg27aqdng-gen2": "QHD / 750Hz",
    "show-hkc-koorui-antgamer-ces2027": "12K / 1000Hz",
    "show-thunderobot-ces2027": "FULL SCENARIO",
}


def esc(s) -> str:
    return html.escape(str(s), quote=True)


def lighten(hexc: str, amt: float) -> str:
    hexc = hexc.lstrip("#")
    if len(hexc) != 6:
        return "#ffffff"
    r, g, b = [int(hexc[i:i + 2], 16) for i in (0, 2, 4)]
    r = int(r + (255 - r) * amt); g = int(g + (255 - g) * amt); b = int(b + (255 - b) * amt)
    return f"#{r:02x}{g:02x}{b:02x}"


def darken(hexc: str, amt: float) -> str:
    hexc = hexc.lstrip("#")
    if len(hexc) != 6:
        return "#000000"
    r, g, b = [int(hexc[i:i + 2], 16) for i in (0, 2, 4)]
    r = int(r * (1 - amt)); g = int(g * (1 - amt)); b = int(b * (1 - amt))
    return f"#{r:02x}{g:02x}{b:02x}"


def rainbow(accent: str, i: int) -> str:
    # For RGB gaming accents: blend accent with cyan / violet for a controlled duotone.
    other = ["#57d9ff", "#9b7bff", "#ff5d8f"][i % 3]
    return other if accent.lower() not in (other.lower(),) else accent


def defs(accent: str, a2: str) -> str:
    return f"""<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0c121a"/><stop offset=".55" stop-color="#080c11"/><stop offset="1" stop-color="#070a0e"/></linearGradient>
  <radialGradient id="glow" cx=".52" cy=".46" r=".62"><stop offset="0" stop-color="{accent}" stop-opacity=".42"/><stop offset=".42" stop-color="{accent}" stop-opacity=".13"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient>
  <radialGradient id="glow2" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="{a2}" stop-opacity=".28"/><stop offset="1" stop-color="{a2}" stop-opacity="0"/></radialGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3c4858"/><stop offset=".28" stop-color="#1d2632"/><stop offset=".62" stop-color="#0e141c"/><stop offset="1" stop-color="#222c38"/></linearGradient>
  <linearGradient id="metal2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c3744"/><stop offset=".5" stop-color="#10161e"/><stop offset="1" stop-color="#28323f"/></linearGradient>
  <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#07131d"/><stop offset=".55" stop-color="#081019"/><stop offset="1" stop-color="#04080d"/></linearGradient>
  <linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{accent}" stop-opacity="0"/><stop offset=".35" stop-color="{accent}" stop-opacity=".8"/><stop offset=".7" stop-color="{a2}" stop-opacity=".6"/><stop offset="1" stop-color="{a2}" stop-opacity="0"/></linearGradient>
  <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a2}"/><stop offset="1" stop-color="{accent}"/></linearGradient>
  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#ffffff" stroke-opacity=".04" stroke-width="1"/></pattern>
  <pattern id="keys" width="18" height="9" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="14" height="6" rx="1.5" fill="#ffffff" fill-opacity=".14"/></pattern>
  <pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1" fill="{accent}" fill-opacity=".32"/></pattern>
  <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1h4" stroke="#000" stroke-opacity=".25"/></pattern>
  <clipPath id="scr"><polygon points="-173,-146 173,-146 193,60 -193,60"/></clipPath>
  <clipPath id="scrFlat"><rect x="-160" y="-100" width="320" height="190" rx="5"/></clipPath>
</defs>"""


def backdrop(accent: str, a2: str) -> str:
    return f"""<rect width="800" height="560" fill="url(#bg)"/>
<rect width="800" height="560" fill="url(#grid)"/>
<circle cx="420" cy="270" r="330" fill="url(#glow)"/>
<circle cx="670" cy="430" r="220" fill="url(#glow2)" opacity=".55"/>
<path d="M0 0h800v3H0z" fill="url(#edge)"/>
<g opacity=".5"><rect x="782" y="0" width="18" height="560" fill="url(#dots)"/></g>
<g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1"><path d="M30 42h18M30 42v18"/><path d="M770 518h-18M770 518v-18"/></g>"""


def frame_texts(label: str, tag: str, index: str, accent: str) -> str:
    return f"""<g font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" fill="#eef3f7">
  <text x="34" y="38" font-size="9.5" letter-spacing="2.2" fill="#9ba7b4">CES 2027 / COMPUTE FRONTIER</text>
  <text x="766" y="38" text-anchor="end" font-size="8" letter-spacing="1.5" fill="#6e7a86">EDITORIAL CONCEPT / NOT OFFICIAL</text>
  <text x="34" y="512" font-size="22" font-weight="700" letter-spacing=".3">{esc(label)}</text>
  <text x="35" y="531" font-size="8.5" letter-spacing="1.7" fill="{accent}">{esc(tag)}</text>
  <text x="766" y="512" text-anchor="end" font-size="8.5" letter-spacing="1.6" fill="#6e7a86">CONCEPT {index}</text>
  <text x="766" y="530" text-anchor="end" font-size="8" letter-spacing="1.3" fill="#4d5965">800 × 560 / SVG</text>
</g>"""


def laptop_screen(accent: str, a2: str, tag: str, variant: str) -> str:
    heading = {
        "gaming-laptop": ("FRAME", "UNLOCKED"),
        "workstation": ("LOCAL", "192GB"),
    }.get(variant, ("ON-DEVICE", "AGENTS"))
    if variant == "workstation":
        body = f"""<circle cx="278" cy="94" r="45" fill="none" stroke="#ffffff" stroke-opacity=".1" stroke-width="8"/>
          <circle cx="278" cy="94" r="45" fill="none" stroke="{accent}" stroke-width="8" stroke-linecap="round" stroke-dasharray="222 283" transform="rotate(-90 278 94)"/>
          <text x="278" y="92" text-anchor="middle" font-size="20" font-weight="700">192</text><text x="278" y="106" text-anchor="middle" font-size="7.5" fill="#9aa7b4" letter-spacing="1">GB UNIFIED</text>
          <g stroke="#ffffff" stroke-opacity=".16" stroke-width="1"><path d="M20 160h150M20 172h120M20 184h140"/></g>"""
    elif variant == "gaming-laptop":
        bars = "".join(f'<rect x="{232 + i*15}" y="{148 - h}" width="8" height="{h}" rx="1.5" fill="{rainbow(accent, i)}" opacity=".85"/>' for i, h in enumerate([24, 38, 30, 54, 44, 66, 58, 78, 70, 86]))
        body = f'<g>{bars}</g><text x="232" y="164" font-size="7" fill="#8b98a5" letter-spacing="1.2">FPS / 2027</text>'
    else:
        body = f"""<circle cx="278" cy="94" r="45" fill="none" stroke="#ffffff" stroke-opacity=".1" stroke-width="8"/>
          <circle cx="278" cy="94" r="45" fill="none" stroke="{accent}" stroke-width="8" stroke-linecap="round" stroke-dasharray="185 283" transform="rotate(-90 278 94)"/>
          <text x="278" y="91" text-anchor="middle" font-size="20" font-weight="700">70</text><text x="278" y="105" text-anchor="middle" font-size="7.5" fill="#9aa7b4" letter-spacing="1">TOPS NPU</text>
          <g stroke="#ffffff" stroke-opacity=".15" stroke-width="1"><path d="M20 160h150M20 172h120M20 184h140"/></g>
          <rect x="20" y="160" width="88" height="2" fill="{accent}" opacity=".8"/>"""
    return f"""<g clip-path="url(#scr)">
  <rect x="-200" y="-160" width="400" height="240" fill="#07111a"/>
  <circle cx="305" cy="20" r="130" fill="url(#glow)" opacity=".7"/>
  <rect x="-200" y="-160" width="400" height="24" fill="#ffffff" fill-opacity=".035"/>
  <circle cx="-165" cy="-148" r="2.4" fill="{accent}"/><circle cx="-157" cy="-148" r="2.4" fill="#ffffff" fill-opacity=".25"/><circle cx="-149" cy="-148" r="2.4" fill="#ffffff" fill-opacity=".25"/>
  <text x="-136" y="-145" font-family="Bahnschrift, Arial" font-size="7.5" fill="#7c8996" letter-spacing="1.4">FRONTIER OS / 2027</text>
  <text x="-180" y="-89" font-family="Bahnschrift, Arial" font-size="24" font-weight="700" fill="#f5f8fa" letter-spacing="-0.6">{heading[0]}</text>
  <text x="-180" y="-63" font-family="Bahnschrift, Arial" font-size="24" font-weight="700" fill="{accent}" letter-spacing="-0.6">{heading[1]}</text>
  <rect x="-180" y="-46" width="102" height="20" rx="10" fill="{accent}" fill-opacity=".12" stroke="{accent}" stroke-opacity=".35"/>
  <text x="-170" y="-32" font-family="Bahnschrift, Arial" font-size="8" fill="{lighten(accent, .35)}" letter-spacing="1">{esc(tag)}</text>
  bias = 170 if variant != "gaming-laptop" else 170
  <g transform="translate(0 0)">{body}</g>
  <rect x="-200" y="-160" width="400" height="240" fill="url(#scan)" opacity=".25"/>
</g>"""


def t_laptop(accent: str, a2: str, tag: str, variant: str) -> str:
    bg = backdrop(accent, a2)
    if variant == "gaming-laptop":
        bg += f'<path d="M0 380 800 220v60L0 450z" fill="{accent}" opacity=".055"/><path d="M0 460 800 300v26L0 500z" fill="{rainbow(accent,0)}" opacity=".05"/>'
    return bg + f"""<g transform="translate(400 285)">
  <ellipse cx="0" cy="150" rx="298" ry="24" fill="#000" opacity=".55"/>
  <g transform="rotate(-2)">
    <rect x="-196" y="-167" width="392" height="248" rx="16" fill="#03060a" opacity=".7" transform="translate(8 11)"/>
    <polygon points="-196,-168 196,-168 221,82 -221,82" fill="url(#metal)" stroke="#ffffff" stroke-opacity=".2" stroke-width="1.2"/>
    <polygon points="-181,-154 181,-154 202,68 -202,68" fill="#04080c"/>
    <polygon points="-173,-146 173,-146 193,60 -193,60" fill="url(#screen)"/>
    {laptop_screen(accent, a2, tag, variant)}
    <circle cx="0" cy="-158" r="1.9" fill="{accent}" opacity=".9"/>
    <path d="M-190 -160 173 -160" stroke="{accent}" stroke-opacity=".45" stroke-width="1.4"/>
    <polygon points="-245,88 216,88 278,138 -294,132" fill="url(#metal)" stroke="#ffffff" stroke-opacity=".17" stroke-width="1.1"/>
    <polygon points="-222,94 198,94 247,128 -258,124" fill="#121922"/>
    <g transform="translate(-206 97) skewX(10)"><rect x="0" y="0" width="390" height="27" fill="url(#keys)" opacity=".85"/></g>
    <polygon points="-35,117 48,117 65,130 -49,130" fill="#0b1017" stroke="#fff" stroke-opacity=".14"/>
    <path d="M-275 132 270 138" stroke="{accent}" stroke-opacity=".65" stroke-width="1.6"/>
    {('<path d="M-288 130 283 136" stroke="url(#edge)" stroke-width="2.2"/>' if variant == 'gaming-laptop' else '')}
    <circle cx="-282" cy="136" r="2" fill="{accent}" opacity=".8"/>
  </g>
</g>
<g font-family="Bahnschrift, Arial" fill="#6f7c89" font-size="7.5" letter-spacing="1.3">
  <text x="34" y="84">FORM / {variant.upper()}</text>
  <text x="766" y="84" text-anchor="end">AXIS 01 — 2027</text>
</g>
{frame_texts('', tag, '', accent)}"""
    # note: frame_texts is added separately with real label in generate()


def t_tablet(accent: str, a2: str, tag: str) -> str:
    bg = backdrop(accent, a2)
    bg += f'<circle cx="150" cy="440" r="140" fill="none" stroke="{accent}" stroke-opacity=".12"/>'
    return bg + f"""<g transform="translate(410 275) rotate(-7)">
  <ellipse cx="0" cy="152" rx="255" ry="20" fill="#000" opacity=".5"/>
  <polygon points="-205,80 210,80 258,132 -255,128" fill="url(#metal)" stroke="#fff" stroke-opacity=".18"/>
  <g transform="translate(0 -8) skewX(10)"><rect x="-175" y="94" width="340" height="24" fill="url(#keys)" opacity=".8"/></g>
  <rect x="-212" y="-146" width="424" height="248" rx="17" fill="url(#metal)" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>
  <rect x="-198" y="-132" width="396" height="220" rx="10" fill="#04080c"/>
  <g clip-path="url(#scrFlat)">
    <rect x="-160" y="-100" width="320" height="190" rx="5" fill="#07111a"/>
    <circle cx="100" cy="10" r="115" fill="url(#glow)" opacity=".8"/>
    <text x="-140" y="-72" font-family="Bahnschrift, Arial" font-size="9" fill="#7f8c99" letter-spacing="1.5">PEN / TOUCH / AGENT</text>
    <text x="-140" y="-38" font-family="Bahnschrift, Arial" font-size="27" font-weight="700" fill="#f5f8fa">2.8K</text>
    <text x="-140" y="-14" font-family="Bahnschrift, Arial" font-size="27" font-weight="700" fill="{accent}">OLED</text>
    <rect x="-140" y="8" width="125" height="22" rx="11" fill="{accent}" fill-opacity=".12" stroke="{accent}" stroke-opacity=".35"/>
    <text x="-129" y="23" font-family="Bahnschrift, Arial" font-size="8" fill="{lighten(accent,.35)}">{esc(tag)}</text>
    <g stroke="#fff" stroke-opacity=".16"><path d="M-140 56h110M-140 68h84M-140 80h100"/></g>
    <rect x="74" y="36" width="80" height="42" rx="6" fill="#fff" fill-opacity=".05" stroke="#fff" stroke-opacity=".12"/>
    <rect x="164" y="36" width="60" height="42" rx="6" fill="{accent}" fill-opacity=".16" stroke="{accent}" stroke-opacity=".35"/>
    <rect x="74" y="88" width="150" height="30" rx="6" fill="#fff" fill-opacity=".045" stroke="#fff" stroke-opacity=".1"/>
    <rect x="-160" y="-100" width="320" height="190" fill="url(#scan)" opacity=".25"/>
  </g>
  <circle cx="0" cy="-138" r="2" fill="{accent}"/>
  <g transform="translate(195 -45) rotate(13)"><rect x="0" y="0" width="8" height="165" rx="4" fill="#d8e0e8"/><polygon points="0,141 8,141 4,160" fill="{accent}"/><rect x="0" y="0" width="8" height="26" rx="4" fill="#3b4653"/></g>
</g>
{frame_texts('', tag, '', accent)}"""


def chip_screen(accent: str, a2: str, tag: str) -> str:
    # used by the chip template
    return f"""<g transform="translate(400 272)">
  <circle r="218" fill="none" stroke="{accent}" stroke-opacity=".16" stroke-dasharray="3 9"/>
  <circle r="180" fill="none" stroke="#ffffff" stroke-opacity=".08"/>
  <circle r="238" fill="none" stroke="{accent}" stroke-opacity=".12" stroke-dasharray="40 160" stroke-width="2"/>
  <g fill="none" stroke="{accent}" stroke-opacity=".4">
    <path d="M0 -180v-32M0 180v32M-180 0h-32M180 0h32" stroke-width="1.5"/>
    <circle cx="0" cy="-221" r="3" fill="{accent}"/><circle cx="0" cy="221" r="3" fill="{a2}"/>
  </g>
  <g transform="rotate(-2)">
    <rect x="-156" y="-156" width="312" height="312" rx="24" fill="#0a1017" stroke="#ffffff" stroke-opacity=".16" stroke-width="1.2"/>
    <rect x="-140" y="-140" width="280" height="280" rx="18" fill="#0c141d" stroke="{accent}" stroke-opacity=".38"/>
    <g fill="{accent}" fill-opacity=".55">
      {''.join(f'<rect x="{x}" y="-153" width="8" height="8" rx="2"/><rect x="{x}" y="145" width="8" height="8" rx="2"/>' for x in range(-128, 129, 24))}
      {''.join(f'<rect x="-153" y="{y}" width="8" height="8" rx="2"/><rect x="145" y="{y}" width="8" height="8" rx="2"/>' for y in range(-128, 129, 24))}
    </g>
    <rect x="-104" y="-104" width="208" height="208" rx="14" fill="#060b11" stroke="#ffffff" stroke-opacity=".12"/>
    <g transform="translate(-84 -84)">
      {''.join(f'<rect x="{(i%5)*34}" y="{(i//5)*34}" width="27" height="27" rx="5" fill="{accent}" fill-opacity="{0.08 + ((i*7)%5)*0.035:.2f}" stroke="{accent}" stroke-opacity=".28"/>' for i in range(25))}
    </g>
    <circle cx="0" cy="0" r="40" fill="#081019" stroke="{accent}" stroke-opacity=".65" stroke-width="1.5"/>
    <text x="0" y="-6" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="24" font-weight="700" fill="#f6f9fb">27</text>
    <text x="0" y="11" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="7.5" letter-spacing="1.6" fill="{accent}">CES 2027</text>
    <text x="0" y="25" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="6.2" letter-spacing="1" fill="#7e8b98">COMPUTE FRONTIER</text>
  </g>
  <g transform="translate(0 0)">
    <rect x="-112" y="176" width="224" height="30" rx="15" fill="#0a0f15" stroke="#ffffff" stroke-opacity=".12"/>
    <text x="0" y="195" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="9" letter-spacing="2" fill="{accent}">{esc(tag)}</text>
  </g>
</g>
{frame_texts('', tag, '', accent)}"""


def t_chip(accent, a2, tag):
    return backdrop(accent, a2) + chip_screen(accent, a2, tag)


def t_minipc(accent, a2, tag):
    bg = backdrop(accent, a2)
    bg += f'<ellipse cx="410" cy="438" rx="260" ry="24" fill="#000" opacity=".55"/>'
    return bg + f"""<g transform="translate(400 286)">
  <g transform="translate(-8 0)">
    <polygon points="-216,-88 40,-146 236,-80 236,42 42,118 -216,56" fill="url(#metal2)" stroke="#fff" stroke-opacity=".2" stroke-width="1.2"/>
    <polygon points="-216,-88 40,-146 236,-80 38,-18" fill="#1b2531" stroke="#fff" stroke-opacity=".14"/>
    <polygon points="-216,56 42,118 42,0 -216,-88" fill="#0d141c" stroke="#fff" stroke-opacity=".1"/>
    <polygon points="42,118 236,42 236,-80 42,0" fill="#111923" stroke="#fff" stroke-opacity=".1"/>
    <polygon points="-196,32 22,86 22,101 -196,45" fill="#05080c"/>
    <g fill="{accent}" fill-opacity=".5">{''.join(f'<rect x="{-180 + i*14}" y="{42 + i*3.2:.1f}" width="4" height="11" rx="2" transform="rotate(13 {(-180 + i*14)} {42 + i*3.2:.1f})"/>' for i in range(13))}</g>
    <rect x="-152" y="-44" width="138" height="8" rx="4" fill="{accent}" fill-opacity=".2"/>
    <circle cx="148" cy="28" r="36" fill="#060b11" stroke="{accent}" stroke-opacity=".5"/>
    <circle cx="148" cy="28" r="24" fill="none" stroke="{accent}" stroke-width="2" stroke-dasharray="106 160" transform="rotate(-70 148 28)"/>
    <circle cx="148" cy="28" r="4" fill="{accent}"/>
    <g fill="#93a1af"><circle cx="84" cy="56" r="3"/><circle cx="99" cy="63" r="3"/><rect x="112" y="68" width="18" height="6" rx="3"/></g>
    <text x="-192" y="-96" font-family="Bahnschrift, Arial" font-size="9" fill="#d6e0e9" letter-spacing="1.5">MINI / LOCAL AI</text>
    <text x="42" y="-102" font-family="Bahnschrift, Arial" font-size="72" font-weight="700" fill="#ffffff" fill-opacity=".055">AI</text>
  </g>
  <g transform="translate(0 184)"><rect x="-150" y="-14" width="300" height="28" rx="14" fill="#0a0f15" stroke="{accent}" stroke-opacity=".35"/><text x="0" y="5" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="9" letter-spacing="1.8" fill="{accent}">{esc(tag)}</text></g>
</g>
{frame_texts('', tag, '', accent)}"""


def t_handheld(accent, a2, tag):
    bg = backdrop(accent, a2)
    return bg + f"""<g transform="translate(400 277) rotate(-5)">
  <ellipse cx="0" cy="146" rx="280" ry="22" fill="#000" opacity=".55"/>
  <rect x="-318" y="-105" width="636" height="214" rx="82" fill="url(#metal)" stroke="#fff" stroke-opacity=".2" stroke-width="1.2"/>
  <rect x="-288" y="-88" width="576" height="180" rx="60" fill="#0c141d" stroke="#fff" stroke-opacity=".12"/>
  <rect x="-166" y="-94" width="332" height="192" rx="10" fill="#04080c" stroke="#fff" stroke-opacity=".14"/>
  <g clip-path="url(#scrFlat)">
    <rect x="-160" y="-94" width="320" height="190" rx="5" fill="#07111a"/>
    <circle cx="70" cy="-10" r="125" fill="url(#glow)" opacity=".85"/>
    <text x="-140" y="-64" font-family="Bahnschrift, Arial" font-size="9" fill="#7f8c99" letter-spacing="1.5">HANDHELD / 2027</text>
    <text x="-140" y="-26" font-family="Bahnschrift, Arial" font-size="35" font-weight="700" fill="#f5f8fa">8.8</text>
    <text x="-140" y="0" font-family="Bahnschrift, Arial" font-size="20" font-weight="700" fill="{accent}">OLED</text>
    <g transform="translate(-140 32)"><rect width="122" height="21" rx="10" fill="{accent}" fill-opacity=".12" stroke="{accent}" stroke-opacity=".38"/><text x="10" y="14" font-family="Bahnschrift, Arial" font-size="8" fill="{lighten(accent,.35)}">{esc(tag)}</text></g>
    <g stroke="#fff" stroke-opacity=".16"><path d="M-140 72h90M-140 84h62"/></g>
    <rect x="-160" y="-94" width="320" height="190" fill="url(#scan)" opacity=".24"/>
  </g>
  <g transform="translate(-252 0)">
    <circle cx="0" cy="-30" r="27" fill="#101820" stroke="#fff" stroke-opacity=".2"/><path d="M-7 -30h14M0 -37v14" stroke="{accent}" stroke-width="2.3" stroke-linecap="round"/>
    <circle cx="0" cy="34" r="23" fill="#0b1118" stroke="#fff" stroke-opacity=".16"/>
    <circle cx="24" cy="-62" r="8" fill="{accent}" fill-opacity=".3" stroke="{accent}" stroke-opacity=".7"/>
    <circle cx="-26" cy="76" r="6" fill="#fff" fill-opacity=".25"/>
  </g>
  <g transform="translate(252 0)">
    <circle cx="0" cy="-30" r="27" fill="#101820" stroke="#fff" stroke-opacity=".2"/><text x="0" y="-25" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="8" fill="{accent}" letter-spacing=".8">A</text>
    <circle cx="0" cy="34" r="23" fill="#0b1118" stroke="#fff" stroke-opacity=".16"/>
    <circle cx="-24" cy="-62" r="8" fill="#fff" fill-opacity=".22"/>
    <circle cx="26" cy="76" r="6" fill="{accent}" fill-opacity=".35"/>
  </g>
  <rect x="-100" y="-116" width="100" height="4" rx="2" fill="{accent}" fill-opacity=".75"/>
</g>
{frame_texts('', tag, '', accent)}"""


def t_egpu(accent, a2, tag):
    bg = backdrop(accent, a2)
    return bg + f"""<g transform="translate(400 276)">
  <ellipse cx="0" cy="148" rx="254" ry="24" fill="#000" opacity=".55"/>
  <g transform="rotate(-3)">
    <rect x="-196" y="-150" width="392" height="286" rx="26" fill="url(#metal)" stroke="#fff" stroke-opacity=".2"/>
    <rect x="-176" y="-130" width="352" height="246" rx="17" fill="#0c131b" stroke="#fff" stroke-opacity=".1"/>
    <circle cx="-68" cy="-12" r="92" fill="#060b11" stroke="{accent}" stroke-opacity=".45" stroke-width="1.5"/>
    <circle cx="-68" cy="-12" r="76" fill="none" stroke="#fff" stroke-opacity=".1"/>
    <g fill="{accent}" fill-opacity=".18" stroke="{accent}" stroke-opacity=".4">
      {''.join(f'<path d="M-68 -12 L{-68 + 68*math.cos(math.radians(a)):.1f} {-12 + 68*math.sin(math.radians(a)):.1f} L{-68 + 68*math.cos(math.radians(a+18)):.1f} {-12 + 68*math.sin(math.radians(a+18)):.1f}Z"/>' for a in range(0, 360, 45))}
    </g>
    <circle cx="-68" cy="-12" r="27" fill="#0b121a" stroke="{accent}" stroke-opacity=".65"/>
    <circle cx="-68" cy="-12" r="6" fill="{accent}"/>
    <g transform="translate(48 -110)">
      <text font-family="Bahnschrift, Arial" font-size="9" fill="#8d9aa7" letter-spacing="1.7">AORUS / AI BOX</text>
      <text y="42" font-family="Bahnschrift, Arial" font-size="40" font-weight="700" fill="#f5f8fa">5090</text>
      <text y="62" font-family="Bahnschrift, Arial" font-size="9" fill="{accent}" letter-spacing="2">THUNDERBOLT 5</text>
      <g transform="translate(0 82)"><rect width="112" height="23" rx="11" fill="{accent}" fill-opacity=".12" stroke="{accent}" stroke-opacity=".36"/><text x="10" y="15" font-family="Bahnschrift, Arial" font-size="7.5" fill="{lighten(accent,.3)}">{esc(tag)}</text></g>
    </g>
    <g transform="translate(48 76)" fill="none" stroke="#8f9daa" stroke-opacity=".7"><path d="M0 20V5h15M0 20h15V5" stroke-width="2"/><path d="M2 24h11"/></g>
    <g fill="{accent}"><circle cx="154" cy="-118" r="3"/><circle cx="164" cy="-118" r="3" opacity=".5"/></g>
    <rect x="-170" y="60" width="340" height="36" rx="10" fill="#070c12" stroke="#fff" stroke-opacity=".08"/>
    <g fill="#d8e1e9" fill-opacity=".35"><rect x="-152" y="73" width="42" height="10" rx="3"/><rect x="-100" y="73" width="18" height="10" rx="3"/><circle cx="-62" cy="78" r="5"/><rect x="-42" y="73" width="34" height="10" rx="3"/></g>
    <rect x="-170" y="66" width="70" height="3" rx="1.5" fill="{accent}" opacity=".8"/>
  </g>
</g>
{frame_texts('', tag, '', accent)}"""


def t_motherboard(accent, a2, tag):
    bg = backdrop(accent, a2)
    return bg + f"""<g transform="translate(400 278) rotate(4)">
  <ellipse cx="0" cy="158" rx="232" ry="24" fill="#000" opacity=".55"/>
  <rect x="-238" y="-170" width="476" height="330" rx="16" fill="#0b1118" stroke="#fff" stroke-opacity=".17" stroke-width="1.3"/>
  <g fill="none" stroke="{accent}" stroke-opacity=".13"><path d="M-210 -140h130M-210 -132h100M-210 -124h120M120 90h90M120 100h70M120 110h80"/></g>
  <rect x="-210" y="-150" width="56" height="88" rx="6" fill="#1a232e" stroke="#fff" stroke-opacity=".17"/>
  <g fill="#080d13">{''.join(f'<rect x="-202" y="{-142 + i*11}" width="40" height="6" rx="2"/>' for i in range(7))}</g>
  <rect x="-118" y="-152" width="128" height="126" rx="9" fill="#151e28" stroke="{accent}" stroke-opacity=".45"/>
  <rect x="-103" y="-137" width="98" height="96" rx="6" fill="#0a1118" stroke="#fff" stroke-opacity=".12"/>
  <g fill="{accent}" fill-opacity=".22">{''.join(f'<rect x="{-94 + (i%4)*23}" y="{-128 + (i//4)*23}" width="17" height="17" rx="3" stroke="{accent}" stroke-opacity=".3"/>' for i in range(16))}</g>
  <g transform="translate(34 -160)"><rect width="92" height="21" rx="8" fill="{accent}" fill-opacity=".2" stroke="{accent}" stroke-opacity=".45"/><text x="10" y="14" font-family="Bahnschrift, Arial" font-size="8" fill="{lighten(accent,.35)}">{esc(tag)}</text></g>
  <g transform="translate(44 -118)">
    <rect x="0" y="0" width="150" height="10" rx="4" fill="#1a2430"/><rect x="0" y="19" width="150" height="10" rx="4" fill="#1a2430"/><rect x="0" y="38" width="150" height="10" rx="4" fill="{accent}" fill-opacity=".25"/>
    <g fill="#dbe4ec" fill-opacity=".24">{''.join(f'<rect x="{i*14}" y="-8" width="7" height="5" rx="1"/>' for i in range(11))}</g>
    <g fill="#dbe4ec" fill-opacity=".2">{''.join(f'<rect x="{i*14}" y="11" width="7" height="5" rx="1"/>' for i in range(11))}</g>
  </g>
  <g transform="translate(-208 74)">
    <rect x="0" y="0" width="160" height="68" rx="7" fill="#111923" stroke="{accent}" stroke-opacity=".38"/>
    <rect x="12" y="12" width="108" height="34" rx="4" fill="#060b11"/>
    <g fill="{accent}" fill-opacity=".55">{''.join(f'<rect x="{18 + i*12}" y="48" width="6" height="8" rx="1"/>' for i in range(11))}</g>
    <text x="12" y="62" font-family="Bahnschrift, Arial" font-size="6.5" fill="#7d8b98" letter-spacing="1">PCIe 5.0 x16</text>
  </g>
  <g transform="translate(16 86)">
    <rect x="0" y="0" width="96" height="50" rx="6" fill="url(#metal2)" stroke="#fff" stroke-opacity=".15"/>
    <g stroke="{accent}" stroke-opacity=".55" stroke-width="2"><path d="M14 12h68M14 20h68M14 28h68M14 36h68"/></g>
  </g>
  <g transform="translate(130 80)">
    <rect x="0" y="0" width="40" height="34" rx="4" fill="#0a1017" stroke="#fff" stroke-opacity=".14"/>
    <circle cx="20" cy="17" r="9" fill="#0c141c" stroke="{accent}" stroke-opacity=".5"/><circle cx="20" cy="17" r="3" fill="{accent}" fill-opacity=".65"/>
  </g>
  <g fill="{accent}" fill-opacity=".55">{''.join(f'<circle cx="{-205 + i*11}" cy="142" r="2"/>' for i in range(22))}</g>
  <text x="190" y="-136" text-anchor="end" font-family="Bahnschrift, Arial" font-size="7" fill="#6f7c89" letter-spacing="1.5">ATX / LGA 1954</text>
</g>
{frame_texts('', tag, '', accent)}"""


def t_ssd(accent, a2, tag):
    bg = backdrop(accent, a2)
    bg += f'<circle cx="620" cy="150" r="160" fill="none" stroke="{accent}" stroke-opacity=".13" stroke-dasharray="2 8"/>'
    return bg + f"""<g transform="translate(398 278) rotate(-12)">
  <ellipse cx="0" cy="108" rx="280" ry="22" fill="#000" opacity=".45"/>
  <rect x="-280" y="-58" width="560" height="112" rx="10" fill="#0a1118" stroke="#fff" stroke-opacity=".15"/>
  <rect x="-266" y="-46" width="532" height="88" rx="6" fill="url(#metal)" stroke="#fff" stroke-opacity=".13"/>
  <path d="M-280 36h-28l-10 10 10 10h28M-280 6h-20" fill="none" stroke="{accent}" stroke-width="2"/>
  <g fill="#e4b54d" fill-opacity=".85">{''.join(f'<rect x="{-274 + i*5}" y="-20" width="2.4" height="36" rx="1"/>' for i in range(10))}</g>
  <rect x="-212" y="-34" width="112" height="66" rx="6" fill="#0d1520" stroke="{accent}" stroke-opacity=".4"/>
  <text x="-198" y="-11" font-family="Bahnschrift, Arial" font-size="9" fill="{accent}" letter-spacing="1.3">KIOXIA</text>
  <text x="-198" y="11" font-family="Bahnschrift, Arial" font-size="18" font-weight="700" fill="#f4f7f9">EG8</text>
  <text x="-198" y="25" font-family="Bahnschrift, Arial" font-size="6.5" fill="#8a97a4" letter-spacing="1.1">PCIE 5.0 / NVME 2.0d</text>
  <g>
    <rect x="-80" y="-35" width="72" height="68" rx="5" fill="#0c141d" stroke="#fff" stroke-opacity=".13"/>
    <rect x="2" y="-35" width="72" height="68" rx="5" fill="#0c141d" stroke="#fff" stroke-opacity=".13"/>
    <text x="-44" y="4" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="9" fill="#9daab7">BICS 8</text>
    <text x="38" y="4" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="9" fill="#9daab7">QLC</text>
    <g stroke="{accent}" stroke-opacity=".4"><path d="M-64 -20h40M-64 20h40M18 -20h40M18 20h40"/></g>
  </g>
  <rect x="94" y="-38" width="144" height="74" rx="8" fill="#080e14" stroke="{accent}" stroke-opacity=".35"/>
  <text x="108" y="-14" font-family="Bahnschrift, Arial" font-size="8" fill="#8d9aa7" letter-spacing="1.3">SEQUENTIAL</text>
  <text x="108" y="15" font-family="Bahnschrift, Arial" font-size="27" font-weight="700" fill="{accent}">10.3</text>
  <text x="164" y="15" font-family="Bahnschrift, Arial" font-size="8" fill="#8d9aa7">GB/s</text>
  <text x="108" y="29" font-family="Bahnschrift, Arial" font-size="6.5" fill="#687582" letter-spacing=".8">READ / 512GB–2TB / M.2</text>
  <g fill="#dbe3ea" fill-opacity=".24">{''.join(f'<rect x="249" y="{-44 + i*10}" width="5" height="7" rx="1"/>' for i in range(9))}</g>
  <path d="M-262 42h520" stroke="{accent}" stroke-opacity=".55" stroke-width="1.2"/>
</g>
{frame_texts('', tag, '', accent)}"""


def t_monitor(accent, a2, tag, variant: str = "hero"):
    bg = backdrop(accent, a2)
    if variant == "750":
        heading = "750Hz"
        sub = "QHD / TRIPLE MODE"
    elif variant == "glossy":
        heading = "2.0"
        sub = "TRUEBLACK GLOSSY / -70% REFLECT"
    elif variant == "240":
        heading = "4K / 240Hz"
        sub = "TRIPLE MODE / 0.03ms"
    else:
        heading = "4K / 360Hz"
        sub = "TRIPLE MODE / 1800nit"
    return bg + f"""<g transform="translate(400 262)">
  <ellipse cx="0" cy="180" rx="280" ry="22" fill="#000" opacity=".55"/>
  <rect x="-285" y="-148" width="570" height="290" rx="10" fill="#04070a"/>
  <rect x="-272" y="-136" width="544" height="264" rx="4" fill="#060a0f" stroke="#fff" stroke-opacity=".14"/>
  <rect x="-264" y="-128" width="528" height="230" fill="#07111a"/>
  <g clip-path="url(#scrFlat)">
    <rect x="-264" y="-128" width="528" height="230" fill="#07111a"/>
    <circle cx="150" cy="-16" r="220" fill="url(#glow)" opacity=".9"/>
    <path d="M-264 50 264 -70v34L-264 84z" fill="{accent}" opacity=".07"/>
    <text x="-232" y="-82" font-family="Bahnschrift, Arial" font-size="9" fill="#7e8b98" letter-spacing="2.2">ROG SWIFT OLED / 31.5 IN</text>
    <text x="-236" y="-26" font-family="Bahnschrift, Arial" font-size="57" font-weight="700" fill="#f6f9fb" letter-spacing="-1.2">{esc(heading)}</text>
    <text x="-232" y="2" font-family="Bahnschrift, Arial" font-size="11" fill="{accent}" letter-spacing="2.2">{esc(sub)}</text>
    <g transform="translate(-232 32)">
      <rect width="160" height="34" rx="6" fill="#fff" fill-opacity=".045" stroke="#fff" stroke-opacity=".12"/>
      <text x="12" y="14" font-family="Bahnschrift, Arial" font-size="7" fill="#8e9ba8" letter-spacing="1.2">TRIPLE MODE</text>
      <text x="12" y="26" font-family="Bahnschrift, Arial" font-size="8" fill="#e8eef3">4K · QHD · FHD</text>
      <rect x="174" width="150" height="34" rx="6" fill="{accent}" fill-opacity=".13" stroke="{accent}" stroke-opacity=".38"/>
      <text x="186" y="14" font-family="Bahnschrift, Arial" font-size="7" fill="{lighten(accent,.3)}" letter-spacing="1.1">PEAK BRIGHTNESS</text>
      <text x="186" y="26" font-family="Bahnschrift, Arial" font-size="8" fill="#e8eef3">1800 nit / 0.03 ms</text>
    </g>
    <g transform="translate(170 -118)" opacity=".55"><circle cx="0" cy="0" r="12" fill="none" stroke="{accent}" stroke-width="2"/><circle cx="0" cy="0" r="3" fill="{accent}"/></g>
    <rect x="-264" y="-128" width="528" height="230" fill="url(#scan)" opacity=".22"/>
  </g>
  <rect x="-70" y="142" width="140" height="30" rx="5" fill="url(#metal)"/>
  <path d="M-118 201h236l35 28h-306z" fill="url(#metal)" stroke="#fff" stroke-opacity=".14"/>
  <path d="M-46 147h92" stroke="{accent}" stroke-opacity=".8" stroke-width="1.4"/>
  <circle cx="0" cy="155" r="3" fill="{accent}"/>
</g>
{frame_texts('', tag, '', accent)}"""


def t_ecosystem(accent, a2, tag):
    bg = backdrop(accent, a2)
    return bg + f"""<g transform="translate(400 276)">
  <ellipse cx="0" cy="158" rx="290" ry="24" fill="#000" opacity=".5"/>
  <g transform="translate(-206 -18)">
    <polygon points="-95,-128 58,-152 116,-70 116,56 -95,84" fill="url(#metal2)" stroke="#fff" stroke-opacity=".17"/>
    <polygon points="-78,-112 52,-132 98,-64 98,42 -78,68" fill="#07121b" stroke="{accent}" stroke-opacity=".35"/>
    <text x="-56" y="-28" font-family="Bahnschrift, Arial" font-size="9" fill="{accent}" letter-spacing="1.5">GAMING</text>
    <text x="-56" y="-4" font-family="Bahnschrift, Arial" font-size="22" font-weight="700" fill="#f2f6f8">PC</text>
  </g>
  <g transform="translate(92 -54)">
    <rect x="-80" y="-74" width="192" height="128" rx="7" fill="#05090d" stroke="#fff" stroke-opacity=".18"/>
    <rect x="-70" y="-64" width="172" height="104" fill="#08131d"/>
    <circle cx="48" cy="-12" r="90" fill="url(#glow)" opacity=".8"/>
    <text x="-58" y="-20" font-family="Bahnschrift, Arial" font-size="9" fill="{accent}" letter-spacing="1.5">WORKSTATION</text>
    <text x="-58" y="10" font-family="Bahnschrift, Arial" font-size="16" font-weight="700" fill="#f2f6f8">MULTI-GPU</text>
    <rect x="-70" y="57" width="14" height="20" fill="url(#metal)"/><rect x="42" y="57" width="14" height="20" fill="url(#metal)"/>
    <path d="M-62 84h148l16 16h-180z" fill="url(#metal)"/>
  </g>
  <g transform="translate(150 84)">
    <rect x="-86" y="-56" width="172" height="96" rx="14" fill="url(#metal)" stroke="#fff" stroke-opacity=".17"/>
    <rect x="-72" y="-44" width="144" height="72" rx="8" fill="#0b141d"/>
    <g fill="{accent}" fill-opacity=".45">{''.join(f'<rect x="{-58 + i*12}" y="{-30 + (i%2)*18}" width="8" height="26" rx="2"/>' for i in range(10))}</g>
    <circle cx="-66" cy="44" r="2.4" fill="{accent}"/><text x="-56" y="47" font-family="Bahnschrift, Arial" font-size="7" fill="#c5d0da" letter-spacing="1.2">4-BAY NAS</text>
  </g>
  <g transform="translate(-168 90)">
    <rect x="-78" y="-50" width="142" height="86" rx="13" fill="url(#metal)" stroke="#fff" stroke-opacity=".17"/>
    <rect x="-64" y="-38" width="114" height="60" rx="8" fill="#07111a"/>
    <text x="-52" y="-12" font-family="Bahnschrift, Arial" font-size="8" fill="{accent}" letter-spacing="1.3">MINI PC</text>
    <text x="-52" y="9" font-family="Bahnschrift, Arial" font-size="15" font-weight="700" fill="#f1f5f7">LOCAL AI</text>
    <circle cx="43" cy="40" r="3" fill="{accent}"/>
  </g>
  <g transform="translate(0 168)"><rect x="-176" y="-15" width="352" height="30" rx="15" fill="#0a0f15" stroke="{accent}" stroke-opacity=".36"/><text x="0" y="5" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="9" letter-spacing="1.9" fill="{accent}">{esc(tag)}</text></g>
</g>
{frame_texts('', tag, '', accent)}"""


def product_svg(p, idx: int) -> str:
    accent = p["accent"]
    a2 = lighten(accent, 0.33)
    tag = TAGS.get(p["id"], p.get("typeLabel", "").upper())
    art = p["artType"]
    label = p["artLabel"]
    if art == "laptop":
        body = t_laptop(accent, a2, tag, "laptop")
    elif art == "gaming-laptop":
        body = t_laptop(accent, a2, tag, "gaming-laptop")
    elif art == "workstation":
        body = t_laptop(accent, a2, tag, "workstation")
    elif art == "tablet":
        body = t_tablet(accent, a2, tag)
    elif art == "chip":
        body = t_chip(accent, a2, tag)
    elif art == "minipc":
        body = t_minipc(accent, a2, tag)
    elif art == "handheld":
        body = t_handheld(accent, a2, tag)
    elif art == "egpu":
        body = t_egpu(accent, a2, tag)
    elif art == "motherboard":
        body = t_motherboard(accent, a2, tag)
    elif art == "ssd":
        body = t_ssd(accent, a2, tag)
    elif art == "monitor":
        variant = "750" if "xg27" in p["id"] else "glossy" if "pg27" in p["id"] else "240" if "xg32" in p["id"] else "hero"
        body = t_monitor(accent, a2, tag, variant)
    elif art == "ecosystem":
        body = t_ecosystem(accent, a2, tag)
    else:
        body = t_chip(accent, a2, tag)
    # Replace blank frame texts (templates call frame_texts('', tag, '', accent)); append the real footer.
    body = body.replace(f'<text x="34" y="512" font-size="22" font-weight="700" letter-spacing=".3"></text>', f'<text x="34" y="512" font-size="22" font-weight="700" letter-spacing=".3">{esc(label)}</text>')
    body = body.replace('<text x="766" y="512" text-anchor="end" font-size="8.5" letter-spacing="1.6" fill="#6e7a86">CONCEPT </text>', f'<text x="766" y="512" text-anchor="end" font-size="8.5" letter-spacing="1.6" fill="#6e7a86">CONCEPT {idx:02d} / 28</text>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="800" height="560" role="img" aria-label="{esc(p["name"])} 概念示意图">\n{defs(accent, a2)}\n{body}\n</svg>\n'


def hero_svg() -> str:
    accent, a2 = "#c9ff45", "#6d8cff"
    random.seed(27)
    stars = "".join(f'<circle cx="{random.randint(80, 720)}" cy="{random.randint(60, 740)}" r="{random.choice([0.7, 0.9, 1.2])}" fill="#ffffff" opacity="{random.choice([0.18, 0.28, 0.4])}"/>' for _ in range(54))
    ticks = "".join(
        f'<line x1="0" y1="-322" x2="0" y2="{-322 + (13 if i % 5 else 23)}" stroke="{accent}" stroke-opacity="{0.65 if i % 5 == 0 else 0.32}" stroke-width="1.2" transform="rotate({i*6})"/>'
        for i in range(60)
    )
    nodes = ""
    for ang, rad, r in [(20, 264, 4), (78, 286, 3), (132, 262, 5), (190, 300, 3), (246, 270, 4), (300, 290, 3), (338, 258, 4)]:
        x = 400 + rad * math.cos(math.radians(ang)); y = 400 + rad * math.sin(math.radians(ang))
        nodes += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{accent}"/><circle cx="{x:.1f}" cy="{y:.1f}" r="{r+5}" fill="none" stroke="{accent}" stroke-opacity=".28"/>'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img" aria-label="CES 2027 计算前沿概念主视觉">
<defs>
  <radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5d80ff" stop-opacity=".48"/><stop offset=".45" stop-color="#5d80ff" stop-opacity=".15"/><stop offset="1" stop-color="#5d80ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="halo2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="{accent}" stop-opacity=".24"/><stop offset=".65" stop-color="{accent}" stop-opacity=".04"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient>
  <linearGradient id="chip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#25324a"/><stop offset=".45" stop-color="#0b111c"/><stop offset="1" stop-color="#141d30"/></linearGradient>
  <linearGradient id="die" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#142844"/><stop offset=".5" stop-color="#08101c"/><stop offset="1" stop-color="#0f1c2f"/></linearGradient>
  <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{accent}" stop-opacity=".9"/><stop offset=".5" stop-color="{a2}" stop-opacity=".5"/><stop offset="1" stop-color="{accent}" stop-opacity=".06"/></linearGradient>
  <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".35"/><stop offset=".4" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="soft"><feGaussianBlur stdDeviation="4"/></filter>
</defs>
<circle cx="400" cy="395" r="370" fill="url(#halo)"/>
<circle cx="400" cy="395" r="250" fill="url(#halo2)"/>
{stars}
<g transform="translate(400 395)">
  <circle r="322" fill="none" stroke="#ffffff" stroke-opacity=".07"/>
  <g opacity=".9">{ticks}</g>
  <circle r="286" fill="none" stroke="url(#ring)" stroke-width="1.6" stroke-dasharray="128 36 12 44 90 70" opacity=".7"/>
  <circle r="242" fill="none" stroke="#ffffff" stroke-opacity=".1" stroke-dasharray="2 10"/>
  <g transform="rotate(-26)"><path d="M-300 0A300 300 0 0 1 0 -300" fill="none" stroke="{accent}" stroke-width="2" opacity=".55"/><circle cx="0" cy="-300" r="4.5" fill="{accent}"/></g>
  <g transform="rotate(48)"><path d="M300 0A300 300 0 0 1 0 300" fill="none" stroke="{a2}" stroke-width="1.5" opacity=".55"/><circle cx="0" cy="300" r="3.5" fill="{a2}"/></g>
  {nodes}
  <g transform="rotate(-2)">
    <rect x="-158" y="-158" width="316" height="316" rx="38" fill="#05080d" opacity=".8" filter="url(#blur)"/>
    <rect x="-156" y="-156" width="312" height="312" rx="36" fill="url(#chip)" stroke="#ffffff" stroke-opacity=".24" stroke-width="1.4"/>
    <rect x="-138" y="-138" width="276" height="276" rx="26" fill="url(#die)" stroke="{accent}" stroke-opacity=".5" stroke-width="1.3"/>
    <path d="M-138 -66C-80 -112 80 -112 138 -66L138 -138L-138 -138Z" fill="url(#shine)" opacity=".35"/>
    <g fill="{accent}" fill-opacity=".7">
      {''.join(f'<rect x="{x}" y="-151" width="9" height="9" rx="2.5"/><rect x="{x}" y="142" width="9" height="9" rx="2.5"/>' for x in range(-122, 123, 24))}
      {''.join(f'<rect x="-151" y="{y}" width="9" height="9" rx="2.5"/><rect x="142" y="{y}" width="9" height="9" rx="2.5"/>' for y in range(-122, 123, 24))}
    </g>
    <g transform="translate(-104 -104)">
      {''.join(f'<rect x="{(i%4)*52}" y="{(i//4)*52}" width="42" height="42" rx="7" fill="{accent if (i in (0,5,10,15)) else "#ffffff"}" fill-opacity="{0.2 if i in (0,5,10,15) else 0.045}" stroke="{accent if i in (0,5,10,15) else "#ffffff"}" stroke-opacity="{0.55 if i in (0,5,10,15) else 0.12}"/>' for i in range(16))}
    </g>
    <circle r="71" fill="#07101a" stroke="{accent}" stroke-opacity=".65" stroke-width="1.5"/>
    <circle r="64" fill="none" stroke="#ffffff" stroke-opacity=".09" stroke-dasharray="2 8"/>
    <text x="0" y="-10" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial" font-size="38" font-weight="700" fill="#f6f9fb" letter-spacing="-1">CES</text>
    <text x="0" y="28" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial" font-size="31" font-weight="700" fill="{accent}" letter-spacing="2">2027</text>
    <text x="0" y="48" text-anchor="middle" font-family="Bahnschrift, Arial" font-size="6.2" letter-spacing="2.2" fill="#9ab0c8">COMPUTE FRONTIER</text>
    <path d="M-118 -146 118 -146" stroke="{accent}" stroke-opacity=".65" stroke-width="1.5"/>
    <circle cx="0" cy="-152" r="2.8" fill="{accent}"/>
  </g>
  <g font-family="Bahnschrift, Arial" fill="#dbe6ef">
    <text x="-318" y="-266" font-size="8.5" letter-spacing="2" fill="{accent}">01 / SILICON</text>
    <text x="204" y="-286" font-size="8.5" letter-spacing="2" fill="{a2}">02 / AGENTIC PC</text>
    <text x="250" y="292" font-size="8.5" letter-spacing="2" fill="{accent}">03 / LOCAL AI</text>
    <text x="-340" y="300" font-size="8.5" letter-spacing="2" fill="#94a7bc">04 / JAN 6–9</text>
  </g>
</g>
</svg>
'''


def favicon_svg() -> str:
    return '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="#070a0e"/>
<path d="M8 8h30l18 18v30H26L8 38V8Z" fill="none" stroke="#c9ff45" stroke-width="2.4"/>
<path d="M22 22h24v9H32v8h14v9H22V22Z" fill="#c9ff45"/>
<circle cx="51" cy="13" r="4" fill="#6d8cff"/>
</svg>
'''


def make_raster_assets():
    try:
        from PIL import Image, ImageDraw, ImageFont
    except Exception as e:
        print("Pillow not available, skipping PNG assets:", e)
        return
    # Social card 1200x630
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), "#070a0e")
    px = img.load()
    # Diagonal gradient + glows
    for y in range(H):
        for x in range(W):
            t = (x / W + y / H) / 2
            r = int(7 + 9 * t); g = int(10 + 12 * t); b = int(14 + 19 * t)
            px[x, y] = (r, g, b)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for rad, alpha in [(460, 8), (380, 12), (300, 18), (220, 24), (150, 30)]:
        gd.ellipse((900 - rad, 210 - rad, 900 + rad, 210 + rad), fill=(201, 255, 69, alpha))
    gd.ellipse((-160, 380, 480, 1000), fill=(91, 124, 255, 46))
    img = Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")
    d = ImageDraw.Draw(img)
    fonts = Path("C:/Windows/Fonts")
    def font(name, size):
        try: return ImageFont.truetype(str(fonts / name), size)
        except Exception: return ImageFont.load_default()
    fb = font("bahnschrift.ttf", 82)
    fm = font("bahnschrift.ttf", 42)
    fs = font("segoeui.ttf", 24)
    fsm = font("bahnschrift.ttf", 18)
    fcn = font("msyhbd.ttc", 44)
    fl = font("bahnschrift.ttf", 22)
    # grid
    for x in range(0, W, 60):
        d.line((x, 0, x, H), fill=(255, 255, 255, 14), width=1)
    for y in range(0, H, 60):
        d.line((0, y, W, y), fill=(255, 255, 255, 14), width=1)
    lime = (201, 255, 69)
    d.rectangle((70, 62, 74, 568), fill=lime)
    d.text((100, 62), "CES 2027 / COMPUTE FRONTIER", font=fsm, fill=(179, 193, 205))
    d.text((100, 112), "CES 2027", font=fb, fill=(246, 249, 251))
    d.text((100, 205), "计算前沿", font=fcn, fill=lime)
    d.text((100, 288), "下一代个人计算，先在这里显形。", font=font("msyh.ttc", 38), fill=(233, 239, 244))
    d.text((100, 368), "产品参数 · 可溯源 AI 问答 · CNY 模拟选装", font=font("msyh.ttc", 26), fill=(159, 172, 184))
    # chips
    chips = [("28 项产品 / 平台", lime), ("22 条新闻", (143, 164, 255)), ("每 2 小时自动更新", (201, 255, 69)), ("AI 问答", (143, 164, 255))]
    x = 100
    for label, col in chips:
        f = font("msyh.ttc", 21)
        tw = d.textlength(label, font=f)
        d.rounded_rectangle((x, 450, x + tw + 30, 494), radius=9, outline=col, width=2, fill=(12, 20, 22))
        d.text((x + 15, 458), label, font=f, fill=col)
        x += tw + 42
    d.text((100, 552), "LAS VEGAS / JAN 6–9 / 非官方独立展前情报", font=font("msyh.ttc", 19), fill=(145, 158, 170))
    d.text((1100, 552), "自研矢量插画 · 低算力静态站", font=font("msyh.ttc", 18), fill=(112, 126, 138), anchor="ra")
    # right: stylised chip rings
    cx, cy = 930, 280
    for r, w, a in [(245, 1, 32), (205, 2, 80), (170, 1, 50), (138, 2, 120)]:
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(201, 255, 69, a), width=w)
    for i in range(12):
        ang = math.radians(i * 30 + 8)
        d.line((cx + 232 * math.cos(ang), cy + 232 * math.sin(ang), cx + 250 * math.cos(ang), cy + 250 * math.sin(ang)), fill=(201, 255, 69, 110), width=2)
    d.rounded_rectangle((cx - 95, cy - 95, cx + 95, cy + 95), radius=24, fill=(9, 16, 24), outline=(201, 255, 69), width=2)
    d.rounded_rectangle((cx - 72, cy - 72, cx + 72, cy + 72), radius=15, fill=(12, 26, 38), outline=(109, 140, 255), width=2)
    d.text((cx, cy - 12), "CES", font=font("bahnschrift.ttf", 58), fill=(246, 249, 251), anchor="mm")
    d.text((cx, cy + 38), "2027", font=font("bahnschrift.ttf", 38), fill=lime, anchor="mm")
    d.text((cx, cy + 126), "AI PC · SILICON · LOCAL AI", font=font("bahnschrift.ttf", 15), fill=(170, 185, 198), anchor="mm")
    img.save(ASSETS / "og.png", optimize=True)
    # PWA icons
    def icon_png(size):
        ic = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        dd = ImageDraw.Draw(ic)
        dd.rounded_rectangle((0, 0, size - 1, size - 1), radius=int(size * 0.22), fill=(7, 10, 14, 255))
        pad = int(size * 0.13)
        dd.line((pad, pad, int(size * 0.62), pad, int(size - pad), int(size * 0.38), int(size - pad), size - pad, int(size * 0.4), size - pad, pad, int(size * 0.6), pad, pad), fill=lime, width=max(2, int(size * 0.045)), joint="curve")
        f = font("bahnschrift.ttf", int(size * 0.4))
        dd.text((size * 0.49, size * 0.51), "CF", font=f, fill=lime, anchor="mm")
        dd.ellipse((size * 0.72, size * 0.13, size * 0.86, size * 0.27), fill=(109, 140, 255, 255))
        ic.save(ASSETS / f"icon-{size}.png", optimize=True)
    icon_png(192); icon_png(512)


def main():
    ART_DIR.mkdir(parents=True, exist_ok=True)
    for i, p in enumerate(DATA["items"], 1):
        svg = product_svg(p, i)
        (ART_DIR / f"{p['id']}.svg").write_text(svg, encoding="utf-8")
    (ART_DIR / "hero.svg").write_text(hero_svg(), encoding="utf-8")
    (ASSETS / "favicon.svg").write_text(favicon_svg(), encoding="utf-8")
    make_raster_assets()
    print(f"generated {len(DATA['items'])} product SVGs + hero + favicon + raster assets")


if __name__ == "__main__":
    main()
