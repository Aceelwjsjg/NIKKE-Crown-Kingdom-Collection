import sqlite3

p = r"J:\WeGameApps\rail_apps\胜利女神：新的希望(2002017)\nikke_Data\runtime_data\saus\saus\lss\Locale_Character.lss"
con = sqlite3.connect("file:" + p.replace("\\", "/") + "?mode=ro", uri=True)
cur = con.cursor()
cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
print("tables:", [r[0] for r in cur.fetchall()][:8])
cur.execute("SELECT Key, [zh-CN] FROM Locale_Character WHERE Key LIKE 'c907_CON_Shop%' OR Key LIKE 'c928_CON_Shop%'")
rows = cur.fetchall()
for k, v in rows:
    print(k, "|", (v or "").replace("\n", " / "))
print("rows", len(rows))
