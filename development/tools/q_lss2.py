import sqlite3, os, glob

base = r"J:\WeGameApps\rail_apps\胜利女神：新的希望(2002017)\nikke_Data\runtime_data\saus\saus\lss"
print("lss files:", len(glob.glob(os.path.join(base, "*.lss"))))
con = sqlite3.connect("file:" + os.path.join(base, "Locale_Character.lss").replace("\\", "/") + "?mode=ro", uri=True)
cur = con.cursor()
cur.execute("SELECT COUNT(*) FROM Locale_Character")
print("rows in Locale_Character:", cur.fetchone()[0])
cur.execute("SELECT Key FROM Locale_Character WHERE Key LIKE '%Shop%' LIMIT 20")
print("keys with Shop:", cur.fetchall())
cur.execute("SELECT Key FROM Locale_Character LIMIT 5")
print("sample keys:", cur.fetchall())
cur.execute("PRAGMA table_info(Locale_Character)")
print("cols:", [r[1] for r in cur.fetchall()])
