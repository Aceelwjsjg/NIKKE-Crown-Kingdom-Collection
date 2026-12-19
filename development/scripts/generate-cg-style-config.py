#!/usr/bin/env python3
"""Generate per-CG UR visual metadata (theme, accentColor, titleEn) for 卡面图2."""

from __future__ import annotations

import colorsys
import csv
import json
import math
import re
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
DEV_DATA = REPO_ROOT / "development" / "data"
CSV_PATH = DEV_DATA / "插画卡面映射表.csv"
ARTWORK_DIR = REPO_ROOT / "卡面图2"
OUTPUT_PATH = DEV_DATA / "cg-ur-style-config.json"
# CG 英文标题以中文显示名为准，集中维护在这里；优先级高于下面的 CURATED_OVERRIDES。
TITLE_OVERRIDES_PATH = DEV_DATA / "cg-title-en.json"

CURATED_OVERRIDES: dict[str, dict[str, str]] = {
    "ILLUSTRATION_001": {"titleEn": "AIRCRAFT / INSIDE"},
    "ILLUSTRATION_002": {"titleEn": "ABSOLUTE / TWO OF US"},
    "ILLUSTRATION_003": {"titleEn": "ARK GUARDIAN / 01"},
    "ILLUSTRATION_004": {"titleEn": "ARK GUARDIAN / 07"},
    "ILLUSTRATION_005": {"titleEn": "ARK GUARDIAN / 08"},
    "ILLUSTRATION_006": {"titleEn": "ARK GUARDIAN / 09"},
    "ILLUSTRATION_007": {"titleEn": "ARK GUARDIAN / 10-A"},
    "ILLUSTRATION_008": {"titleEn": "ARK GUARDIAN / 10-B"},
    "ILLUSTRATION_009": {"titleEn": "ARK GUARDIAN / 11"},
    "ILLUSTRATION_010": {"titleEn": "ARK GUARDIAN / 12"},
    "ILLUSTRATION_011": {"titleEn": "ARK RANGER / 11"},
    "ILLUSTRATION_012": {"titleEn": "ARK RANGER / 13"},
    "ILLUSTRATION_013": {"titleEn": "BEAUTY FULL SHOT / 01"},
    "ILLUSTRATION_014": {"titleEn": "BLUEWATER ISLAND / 04"},
    "ILLUSTRATION_015": {"titleEn": "BOOM THE GHOST / 01"},
    "ILLUSTRATION_016": {"titleEn": "CHAPTER 12 / 01"},
    "ILLUSTRATION_017": {"titleEn": "CHAPTER 13 / 01"},
    "ILLUSTRATION_018": {"titleEn": "CHAPTER 20 / 01"},
    "ILLUSTRATION_019": {"titleEn": "CHAPTER 24 / 02"},
    "ILLUSTRATION_020": {"titleEn": "CHAPTER 24 / 09"},
    "ILLUSTRATION_041": {
        "theme": "light",
        "accentColor": "#e86a92",
        "titleEn": "REDEMPTION",
    },
    "ILLUSTRATION_054": {
        "theme": "dark",
        "accentColor": "#00f0c8",
        "titleEn": "HALT // CEASE",
    },
}

EVENT_NAME_MAP = {
    "arkguardian": "ARK GUARDIAN",
    "arkranger": "ARK RANGER",
    "beautyfullshot": "BEAUTY FULL SHOT",
    "bluewaterisland": "BLUEWATER ISLAND",
    "boomtheghost": "BOOM THE GHOST",
    "chocolateplease": "CHOCOLATE PLEASE",
    "coinsinrush": "COINS IN RUSH",
    "doutsiders": "D-OUTSIDERS",
    "foolburstday": "FOOL BURST DAY",
    "foolmetalpanic": "FOOL METAL PANIC",
    "footstepwalkrun": "FOOTSTEP, WALK, RUN",
    "fullfoolday": "FULL FOOL DAY",
    "goddessfall": "GODDESS FALL",
    "greatvillainunion": "GREAT VILLAIN UNION",
    "icedragonsaga": "ICE DRAGON SAGA",
    "lairsend": "LAIR'S END",
    "lastkingdom": "LAST KINGDOM",
    "liecauserecoil": "LIE CAUSE RECOIL",
    "memoriesteller": "MEMORIES TELLER",
    "miraclesnow": "MIRACLE SNOW",
    "neverland": "NEVER LAND",
    "oldtales": "OLD TALES",
    "overthehorizon": "OVER THE HORIZON",
    "overzone": "OVER ZONE",
    "projectmatis": "PROJECT MATIS",
    "redash": "RED ASH",
    "seayouagain": "SEA YOU AGAIN",
    "staranis": "STAR ANIS",
    "twoxtwolove1": "2X2 LOVE I",
    "twoxtwolove2": "2X2 LOVE II",
    "unbreakablesphere": "UNBREAKABLE SPHERE",
    "wavetoyou": "WAVE TO YOU",
    "forrest": "FORREST",
    "absolute": "ABSOLUTE",
    "marian": "MARIAN",
    "main": "MAIN STORY",
    "side": "SIDE STORY",
    "chap": "CHAPTER",
}


def format_token(token: str) -> str:
    low = token.lower()
    if low in EVENT_NAME_MAP:
        return EVENT_NAME_MAP[low]
    spaced = re.sub(r"([a-z])([A-Z])", r"\1 \2", token)
    return spaced.upper()


def derive_title_en(filename: str) -> str:
    stem = Path(filename).stem
    for prefix in ("EventScene_", "EventTitle_"):
        if stem.startswith(prefix):
            stem = stem[len(prefix) :]
            break
    parts = [p for p in stem.split("_") if p]
    if not parts:
        return "CG MEMORY"

    first_low = parts[0].lower()
    if first_low == "chap" and len(parts) >= 2:
        rest = " // ".join(p.upper() for p in parts[2:])
        return f"CHAPTER {parts[1].upper()}" + (f" // {rest}" if rest else "")
    if first_low in ("main", "side") and len(parts) >= 2:
        head = EVENT_NAME_MAP[first_low]
        rest = " // ".join(p.upper() for p in parts[1:])
        return f"{head} // {rest}"

    name = format_token(parts[0])
    if len(parts) == 1:
        return name
    rest = "-".join(p.upper() for p in parts[1:])
    return f"{name} // {rest}"


def detect_theme(img: Image.Image) -> str:
    w, h = img.size
    crop = img.crop((0, int(h * 0.62), int(w * 0.78), int(h * 0.97))).resize((64, 36))
    pixels = list(crop.getdata())
    luminances = [0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in pixels]
    mean_lum = sum(luminances) / len(luminances)
    bright_ratio = sum(1 for lum in luminances if lum >= 175) / len(luminances)
    if mean_lum >= 145 or (mean_lum >= 132 and bright_ratio > 0.45):
        return "light"
    return "dark"


def extract_accent_color(img: Image.Image, theme: str) -> str:
    sample = img.resize((80, 116))
    buckets: list[dict[str, float]] = [
        {"weight": 0.0, "r": 0.0, "g": 0.0, "b": 0.0} for _ in range(36)
    ]

    for r, g, b in sample.getdata():
        h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        if s < 0.18 or v < 0.18 or (v > 0.94 and s < 0.25):
            continue
        weight = (s ** 1.6) * (0.4 + 0.6 * v)
        idx = int(h * 36) % 36
        bucket = buckets[idx]
        bucket["weight"] += weight
        bucket["r"] += r * weight
        bucket["g"] += g * weight
        bucket["b"] += b * weight

    best = max(buckets, key=lambda item: item["weight"])
    if best["weight"] <= 0:
        return "#d87a96" if theme == "light" else "#00f0c8"

    avg_r = best["r"] / best["weight"] / 255.0
    avg_g = best["g"] / best["weight"] / 255.0
    avg_b = best["b"] / best["weight"] / 255.0
    hue, sat, val = colorsys.rgb_to_hsv(avg_r, avg_g, avg_b)

    if theme == "dark":
        sat = max(0.58, min(0.90, sat))
        val = max(0.80, min(0.96, val))
    else:
        sat = max(0.52, min(0.85, sat))
        val = max(0.60, min(0.84, val))

    out_r, out_g, out_b = colorsys.hsv_to_rgb(hue, sat, val)
    return "#{:02x}{:02x}{:02x}".format(
        round(out_r * 255),
        round(out_g * 255),
        round(out_b * 255),
    )


def main() -> None:
    raw = CSV_PATH.read_bytes()
    text = raw.decode("utf-8-sig")
    rows = list(csv.DictReader(text.splitlines()))
    title_overrides: dict[str, str] = (
        json.loads(TITLE_OVERRIDES_PATH.read_text(encoding="utf-8"))
        if TITLE_OVERRIDES_PATH.exists()
        else {}
    )

    result: dict[str, dict[str, str]] = {}
    for row in rows:
        uid = row["编号"].strip()
        filename = row["当前文件名"].strip()
        img_path = ARTWORK_DIR / filename
        with Image.open(img_path) as im:
            rgb = im.convert("RGB")
            theme = detect_theme(rgb)
            accent = extract_accent_color(rgb, theme)

        entry = {
            "theme": theme,
            "accentColor": accent,
            "titleEn": derive_title_en(filename),
        }
        override = CURATED_OVERRIDES.get(uid)
        if override:
            entry.update(override)
        if uid in title_overrides:
            entry["titleEn"] = title_overrides[uid]
        result[uid] = entry

    OUTPUT_PATH.write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    dark_count = sum(1 for v in result.values() if v["theme"] == "dark")
    light_count = sum(1 for v in result.values() if v["theme"] == "light")
    print(f"Generated {len(result)} CG UR styles (dark={dark_count}, light={light_count}) -> {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
