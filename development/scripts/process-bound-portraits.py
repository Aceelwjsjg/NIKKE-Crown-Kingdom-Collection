"""Prepare the portraits with an exact artwork match in the current burst roster."""

from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "development" / "data"
OUTPUT_DIR = ROOT / "立绘卡面处理" / "高清"
MANIFEST = DATA_DIR / "bound-portrait-artwork.json"
PROFILE = {"maxDimension": 860, "webpQuality": 82, "paddingFraction": 0.04}
BURST_ID = re.compile(r"_(c\d{3,4}_\d{2})\.webp$", re.IGNORECASE)


def read_json(filename):
    return json.loads((DATA_DIR / filename).read_text(encoding="utf-8"))


def prepare_pair(pair):
    burst_id, portrait = pair
    source = ROOT / portrait["sourceFile"]
    output = OUTPUT_DIR / (portrait["artworkId"].lower() + ".webp")
    with Image.open(source) as original:
        if original.format != "WEBP" or original.n_frames != 1 or "A" not in original.getbands():
            raise ValueError(f"立绘必须是单帧透明 WebP：{source.name}")
        image = ImageOps.exif_transpose(original).convert("RGBA")
        box = image.getchannel("A").getbbox()
        if box is None:
            raise ValueError(f"立绘没有可见内容：{source.name}")
        left, top, right, bottom = box
        pad = round(max(right - left, bottom - top) * PROFILE["paddingFraction"])
        image = image.crop((
            max(0, left - pad), max(0, top - pad),
            min(image.width, right + pad), min(image.height, bottom + pad),
        ))
        image.thumbnail((PROFILE["maxDimension"],) * 2, Image.Resampling.LANCZOS)
        temporary = output.with_suffix(".tmp.webp")
        image.save(temporary, format="WEBP", quality=PROFILE["webpQuality"],
                   method=4, alpha_quality=100)
        temporary.replace(output)
        width, height = image.size
    return {
        "burstArtworkId": burst_id,
        "portraitArtworkId": portrait["artworkId"],
        "file": output.relative_to(ROOT).as_posix(),
        "width": width,
        "height": height,
        "bytes": output.stat().st_size,
    }


def main():
    portraits = {entry["sourceArtworkId"]: entry for entry in read_json("portrait-artwork-map.json")["entries"]}
    pairs = []
    for character in read_json("角色映射表.json")["characters"]:
        for burst_file in character.get("artwork", {}).get("files", []):
            match = BURST_ID.search(burst_file)
            if not match:
                raise ValueError(f"爆裂卡面文件名没有完整造型编号：{burst_file}")
            burst_id = match[1].upper()
            default_id = burst_id.removesuffix("_00")
            candidates = [
                portraits[source_id] for source_id in dict.fromkeys((burst_id, default_id))
                if source_id in portraits and (ROOT / portraits[source_id]["sourceFile"]).is_file()
            ]
            if len(candidates) > 1:
                raise ValueError(f"爆裂卡面有两个同编号立绘，请核对：{burst_id}")
            if candidates:
                pairs.append((burst_id, candidates[0]))
    if not pairs or len(pairs) != len({portrait["artworkId"] for _, portrait in pairs}):
        raise ValueError("立绘绑定应至少有一项，且一张立绘只对应一张爆裂卡。")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=8) as pool:
        bindings = list(pool.map(prepare_pair, sorted(pairs)))
    temporary = MANIFEST.with_suffix(".tmp.json")
    temporary.write_text(json.dumps({"profile": PROFILE, "bindings": bindings}, ensure_ascii=False, indent=2) + "\n",
                         encoding="utf-8")
    temporary.replace(MANIFEST)
    print(f"Prepared {len(bindings)} bound portraits, {sum(entry['bytes'] for entry in bindings):,} bytes.")


if __name__ == "__main__":
    main()
