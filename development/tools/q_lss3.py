import sqlite3, os, glob

base = r"J:\WeGameApps\rail_apps\胜利女神：新的希望(2002017)\nikke_Data\runtime_data\saus\saus\lss"
hits = 0
for path in sorted(glob.glob(os.path.join(base, "*.lss"))):
    try:
        con = sqlite3.connect("file:" + path.replace("\\", "/") + "?mode=ro", uri=True)
        cur = con.cursor()
        cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = [r[0] for r in cur.fetchall()]
        for t in tables:
            try:
                cur.execute(f'SELECT COUNT(*) FROM "{t}" WHERE Key LIKE "%CON_Shop%"')
            except Exception:
                continue
            n = cur.fetchone()[0]
            if n:
                print(path.split("\\")[-1], t, n)
                hits += n
                cur.execute(f'SELECT Key, "zh-CN" FROM "{t}" WHERE Key LIKE "%CON_Shop%"')
                for k, v in cur.fetchall():
                    print("   ", k, "|", (v or "").replace("\n", " / "))
        con.close()
    except Exception as e:
        pass
print("total", hits)
