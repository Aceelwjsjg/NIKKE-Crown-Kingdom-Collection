# -*- coding: utf-8 -*-
"""
Download NIKKE squad (部队) icons used on the GameKee database page.

Mapping (code, zh-CN name, icon file) is captured from the database page's
部队 filter overlay DOM (authoritative rendered src). Squads without a
dedicated icon fall back to the shared placeholder icn_abnormal.png.
Dedup: same file is saved only once.
"""
import csv
import json
import os
import time
import urllib.request
import urllib.error

BASE = "https://cdnstatic.gamekee.com/wiki-v2/assets/nikke-source-media/ui-assets/squads/"
OUT_DIR = r"C:\Users\wjsjg\Doubao\chats\2026-12-02\new-chat-1\nikke-squad-icons"

# (code, name, file) — order matches the 部队 <select> options 1..66
ROWS = [
    ("OverTheHorizon", "超地平线部队", "icn_overthehorizon.png"),
    ("Goddess", "女神部队", "icn_goddess.png"),
    ("Counters", "反击部队", "icn_counters.png"),
    ("LittleCannon", "小加农炮部队", "icn_littlecannon.png"),
    ("RealKindness", "真善美部队", "icn_realkindness.png"),
    ("Matis", "墨提斯部队", "icn_matis.png"),
    ("73", "73", "icn_abnormal.png"),
    ("72", "72", "icn_abnormal.png"),
    ("Akademeia", "学术界部队", "icn_academia.png"),
    ("OldTales", "远古故事部队", "icn_oldtales.png"),
    ("71", "71", "icn_arkranger.png"),
    ("70", "70", "icn_ttstar.png"),
    ("Overseer", "监督者部队", "icn_overseer.png"),
    ("69", "69", "icn_veiledorder.png"),
    ("BestSeller", "热销如潮部队", "icn_bestseller.png"),
    ("Exotic", "外来者部队", "icn_exotic.png"),
    ("68", "68", "icn_abnormal.png"),
    ("MaidForYou", "专属女仆部队", "icn_maidforyou.png"),
    ("InfinityRail", "无限轨道部队", "icn_infinityrail.png"),
    ("Heretic", "异端者", "icn_heretic.png"),
    ("Pioneer", "开拓者部队", "icn_pioneer.png"),
    ("Weissritter", "白骑士部队", "icn_weissritter.png"),
    ("Scouting", "侦察者部队", "icn_scouting.png"),
    ("CE007", "B.S.T.", "icn_abnormal.png"),
    ("CafeSweety", "咖啡厅甜心部队", "icn_cafesweety.png"),
    ("Absolute", "特种部队", "icn_absolut.png"),
    ("ElectricShock", "电力冲击部队", "icn_electricshock.png"),
    ("Inherit", "继承者部队", "icn_inherit.png"),
    ("CE006_02", "第二空降小队", "icn_abnormal.png"),
    ("CE006_01", "第七空降小队", "icn_abnormal.png"),
    ("SiegePerilous", "危险席部队", "icn_siegeperilous.png"),
    ("Wardress", "警备卫士部队", "icn_wardress.png"),
    ("Incubator", "孵化器部队", "icn_incubator.png"),
    ("CookingOil", "食用油部队", "icn_cookingoil.png"),
    ("BotanicGarden", "植物园部队", "icn_botanicgarden.png"),
    ("CE004", "NERV", "icn_abnormal.png"),
    ("CE005", "WILLE", "icn_abnormal.png"),
    ("Aegis", "宙斯盾部队", "icn_aegis.png"),
    ("MMR", "M.M.R.", "icn_mmr.png"),
    ("External", "外界部队", "icn_external.png"),
    ("LifeTonic", "生命补药部队", "icn_lifetonic.png"),
    ("777", "777", "icn_777.png"),
    ("SchoolCircle", "校园社团部队", "icn_schoolcircle.png"),
    ("UnderworldQueen", "黑道女王部队", "icn_underworldqueen.png"),
    ("Rewind", "倒带部队", "icn_rewind.png"),
    ("Unlimited", "无极限部队", "icn_unlimited.png"),
    ("HeavyGram", "克重部队", "icn_heavygram.png"),
    ("CE003", "爱蜜莉雅阵营", "icn_abnormal.png"),
    ("HappyZoo", "快乐动物园部队", "icn_happyzoo.png"),
    ("ACPU", "A.C.P.U.", "icn_acpu.png"),
    ("DazzlingPearl", "耀眼珍珠部队", "icn_dazzlingpearl.png"),
    ("Ce002_01", "寄叶", "icn_abnormal.png"),
    ("Seraphim", "六翼天使部队", "icn_seraphim.png"),
    ("Ce_01", "恶魔猎人", "icn_abnormal.png"),
    ("RecallRelease", "召回释放部队", "icn_recallrelease.png"),
    ("Talentum", "达兰特部队", "icn_talentum.png"),
    ("PrimaDonna", "首席女歌手部队", "icn_primadonna.png"),
    ("Protocol", "协议部队", "icn_protocol.png"),
    ("Triangle", "三角部队", "icn_triangle.png"),
    ("MightyTools", "非凡工具部队", "icn_mightytools.png"),
    ("MasterHand", "大师之手部队", "icn_masterhand.png"),
    ("74", "74", "icn_abnormal.png"),
    ("CE006_03", "第五空降小队", "icn_abnormal.png"),
    ("Ce002_02", "机械生命体", "icn_abnormal.png"),
    ("Replace", "替代者部队", "icn_replace.png"),
    ("AprilFoolsSpecial", "愚人节特别角色", None),  # virtualized in overlay; probe below
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36",
    "Referer": "https://v3.gamekee.com/",
    "Accept": "image/png,image/*;q=0.8",
}


def probe(url, retries=3):
    """Return (ok, status, ctype, size, bytes)."""
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = resp.read()
                ctype = resp.headers.get("Content-Type", "")
                ok = data[:8] == b"\x89PNG\r\n\x1a\n"
                return ok, resp.status, ctype, len(data), data
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (403, 404):
                return False, e.code, "", 0, None
        except Exception as e:  # network glitch / timeout -> retry
            last = e
            time.sleep(1.2 * (attempt + 1))
    return False, getattr(last, "code", "ERR"), "", 0, None


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    records = []
    downloaded = {}  # file -> (url, size)
    missing = []

    for code, name, file in ROWS:
        if file is None:
            # AprilFoolsSpecial: probe a natural slug, fall back to placeholder
            guess = "icn_aprilfoolsspecial.png"
            ok, status, ctype, size, data = probe(BASE + guess)
            if ok:
                file = guess
            else:
                file = "icn_abnormal.png"
                missing.append((code, name, guess, status))
        url = BASE + file
        records.append({"code": code, "name": name, "file": file,
                        "url": url, "fallback": file == "icn_abnormal.png"})

        if file in downloaded:
            continue  # dedup: already saved
        ok, status, ctype, size, data = probe(url)
        if ok and data is not None:
            with open(os.path.join(OUT_DIR, file), "wb") as f:
                f.write(data)
            downloaded[file] = (url, size)
            print(f"[OK] {file}  {size}B  <- {name}")
        else:
            missing.append((code, name, file, status))
            print(f"[FAIL] {file}  status={status} type={ctype} <- {name}")

    # Write mapping CSV + JSON
    csv_path = os.path.join(OUT_DIR, "部队图标映射.csv")
    with open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["部队代号", "部队名称", "图标文件名", "图标URL", "是否占位图"])
        for r in records:
            w.writerow([r["code"], r["name"], r["file"], r["url"],
                        "是" if r["fallback"] else "否"])

    json_path = os.path.join(OUT_DIR, "部队图标映射.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump({"base": BASE, "squads": records,
                   "distinct_files": sorted(downloaded.keys())},
                  f, ensure_ascii=False, indent=2)

    print("\n===== SUMMARY =====")
    print(f"队伍条目: {len(records)}")
    print(f"去重后下载图标: {len(downloaded)}")
    if missing:
        print("未命中(回退占位图或失败):")
        for m in missing:
            print("  ", m)


if __name__ == "__main__":
    main()
