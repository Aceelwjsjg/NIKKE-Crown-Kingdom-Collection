"""Create game-sized transparent portrait cards from the currently selected 卡面图3 files."""

from __future__ import annotations

import csv
import hashlib
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
from pathlib import Path

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[2]
SOURCE_DIR = ROOT / "卡面图3"
CSV_PATH = SOURCE_DIR / "角色与动态CG映射.csv"
OUTPUT_DIR = ROOT / "立绘卡面处理"
DATA_PATH = ROOT / "development" / "data" / "portrait-artwork-map.json"
REPORT_PATH = ROOT / "outputs" / "scheme2-pilot-20261206" / "full-process-report.json"
TARGET_HEIGHT = 340
WEBP_QUALITY = 32
WEBP_METHOD = 4
PADDING_FRACTION = 0.04
WORKERS = 8
PROFILE = {"maxDimension": TARGET_HEIGHT, "webpQuality": WEBP_QUALITY, "webpMethod": WEBP_METHOD, "paddingFraction": PADDING_FRACTION}


def safe_read_csv(path: Path) -> list[dict[str, str]]:
    raw = path.read_bytes()
    for encoding in ("utf-8-sig", "gb18030"):
        try:
            return list(csv.DictReader(raw.decode(encoding).splitlines()))
        except UnicodeDecodeError:
            continue
    raise RuntimeError(f"无法识别映射表编码：{path}")


profile_path = OUTPUT_DIR / "process-profile.json"
resume_incomplete = "--resume-incomplete" in sys.argv
if OUTPUT_DIR.exists():
    if profile_path.exists():
        if json.loads(profile_path.read_text(encoding="utf-8")) != PROFILE:
            raise RuntimeError(f"现有处理目录的参数不同，为保护已有内容而停止：{OUTPUT_DIR}")
    elif resume_incomplete:
        profile_path.write_text(json.dumps(PROFILE, indent=2) + "\n", encoding="utf-8")
    else:
        raise RuntimeError(f"输出目录已存在，为保护已有内容而停止：{OUTPUT_DIR}")
else:
    OUTPUT_DIR.mkdir(parents=True)
    profile_path.write_text(json.dumps(PROFILE, indent=2) + "\n", encoding="utf-8")
if DATA_PATH.exists():
    raise RuntimeError(f"映射文件已存在，为保护已有内容而停止：{DATA_PATH}")

rows = safe_read_csv(CSV_PATH)
by_filename: dict[str, dict[str, str]] = {}
for row in rows:
    filename = Path(row["保存文件名"]).name.lower()
    if filename in by_filename:
        raise RuntimeError(f"映射表文件名重复：{filename}")
    by_filename[filename] = row

sources = sorted(SOURCE_DIR.glob("*.webp"), key=lambda item: item.name.lower())
if len(sources) != 452:
    raise RuntimeError(f"卡面图3 当前候选数量变化：预期 452，实际 {len(sources)}。")
missing = [path.name for path in sources if path.name.lower() not in by_filename]
if missing:
    raise RuntimeError("现存素材未在映射表中：" + ", ".join(missing[:20]))

entries: list[dict[str, object]] = []
source_bytes = output_bytes = 0
category_counts: Counter[str] = Counter()
dimension_counts: Counter[str] = Counter()
seen_artwork_ids: set[str] = set()
for source in sources:
    row = by_filename[source.name.lower()]
    source_id = row["资源ID"].strip().upper()
    base = re.match(r"^(C\d{3,4})(?:_|$)", source_id)
    if not base:
        raise RuntimeError(f"无法从资源编号识别稳定角色编号：{source_id}")
    artwork_id = "PORTRAIT_" + source_id
    if artwork_id in seen_artwork_ids:
        raise RuntimeError(f"立绘 Artwork ID 重复：{artwork_id}")
    seen_artwork_ids.add(artwork_id)


def process_one(source: Path) -> tuple[dict[str, object], int, int, str, str]:
    row = by_filename[source.name.lower()]
    source_id = row["资源ID"].strip().upper()
    base = re.match(r"^(C\d{3,4})(?:_|$)", source_id)
    artwork_id = "PORTRAIT_" + source_id

    with Image.open(source) as opened:
        if getattr(opened, "n_frames", 1) != 1:
            raise RuntimeError(f"预期单帧素材，发现动画 WebP：{source.name}")
        source_dimensions = opened.size
        output_name = "portrait_" + source_id.lower() + ".webp"
        output = OUTPUT_DIR / output_name
        if output.exists() and output.stat().st_size:
            with Image.open(output) as previous:
                if previous.format != "WEBP" or previous.mode != "RGBA" or max(previous.size) > TARGET_HEIGHT:
                    raise RuntimeError(f"已有输出不符合本次配置：{output_name}")
                output_dimensions = previous.size
        else:
            image = ImageOps.exif_transpose(opened).convert("RGBA")
            bbox = image.getchannel("A").getbbox()
            if not bbox:
                raise RuntimeError(f"立绘没有可见像素：{source.name}")
            left, top, right, bottom = bbox
            pad = max(2, round(max(right - left, bottom - top) * PADDING_FRACTION))
            left = max(0, left - pad)
            top = max(0, top - pad)
            right = min(image.width, right + pad)
            bottom = min(image.height, bottom + pad)
            cropped = image.crop((left, top, right, bottom))
            scale = min(1.0, TARGET_HEIGHT / max(cropped.size))
            output_dimensions = (max(1, round(cropped.width * scale)), max(1, round(cropped.height * scale)))
            if output_dimensions != cropped.size:
                cropped = cropped.resize(output_dimensions, Image.Resampling.LANCZOS)
            temporary = output.with_name(output.stem + ".tmp.webp")
            cropped.save(temporary, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD, alpha_quality=100, exact=True, dpi=(72, 72))
            temporary.replace(output)

    output_size = output.stat().st_size
    category = row["资源类别"].strip()
    entry = {
        "artworkId": artwork_id,
        "sourceArtworkId": source_id,
        "characterCode": base.group(1),
        "sourceFile": f"卡面图3/{source.name}",
        "file": f"立绘卡面处理/{output_name}",
        "displayName": row["Visualiser中文语言显示名"].strip(),
        "displayNameEn": row["英文名"].strip(),
        "resourceCategory": category,
        "directoryGroup": row["目录分组"].strip(),
        "sourceWidth": source_dimensions[0],
        "sourceHeight": source_dimensions[1],
        "width": output_dimensions[0],
        "height": output_dimensions[1],
        "bytes": output_size,
        "sha256": hashlib.sha256(output.read_bytes()).hexdigest(),
    }
    return entry, source.stat().st_size, output_size, category, f"{source_dimensions[0]}x{source_dimensions[1]}"


with ThreadPoolExecutor(max_workers=WORKERS) as executor:
    for index, (entry, source_size, output_size, category, dimensions) in enumerate(executor.map(process_one, sources), start=1):
        entries.append(entry)
        source_bytes += source_size
        output_bytes += output_size
        category_counts[category] += 1
        dimension_counts[dimensions] += 1
        if index % 64 == 0 or index == len(sources):
            print(f"processed {index}/{len(sources)}", flush=True)

map_data = {
    "schemaVersion": 1,
    "family": "portrait",
    "profile": PROFILE,
    "sourceDirectory": "卡面图3",
    "sourceMapping": "卡面图3/角色与动态CG映射.csv",
    "candidateCount": len(entries),
    "entries": entries,
}
DATA_PATH.write_text(json.dumps(map_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
report = {
    "candidateCount": len(entries),
    "mappingRowCount": len(rows),
    "sourceBytes": source_bytes,
    "outputBytes": output_bytes,
    "outputMiB": round(output_bytes / 1024 / 1024, 3),
    "averageOutputKiB": round(output_bytes / len(entries) / 1024, 2),
    "profile": map_data["profile"],
    "categoryCounts": dict(category_counts),
    "sourceDimensions": dict(dimension_counts),
    "processedDirectory": "立绘卡面处理",
    "mappingFile": "development/data/portrait-artwork-map.json",
}
REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps(report, ensure_ascii=False, indent=2))
