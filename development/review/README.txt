ARK CARD ARCHIVE (方舟卡册)
Private prototype for internal review by SHIFT UP

Play the prototype

1. Extract the entire ZIP to a folder.
2. Open Ark Card Archive.html in a desktop browser.
3. Choose “Continue to game,” then “Open pack.” Open the card album
   to browse the cards you have collected. The language picker is at the bottom.

This mode runs offline and stores progress in the current browser.
The game is free and has no advertising or in-game purchases.

Optional card drop rate tool

With Node.js 22.13 or later installed, run Card Drop Rate Tool.cmd on
Windows, or open a terminal in the extracted folder and run:

    node tools/card-rate-tool/server.mjs

The tool opens a separate playtest. Enter SR, SSR, and UR base rates and
view the effective odds for each slot in the selected pack. You can use
the presets or restore the default rates at any time.

Optional local leaderboard demo

With Node.js 22.13 or later installed, open a terminal in the extracted
folder and run:

    node server/leaderboards.mjs

Open the loopback address printed in the terminal. The default is
http://127.0.0.1:8797/. Use the Rankings button to view Collection,
UR cards, and Weekly active time. This demo uses a separate local save
and can be stopped with Ctrl+C in the terminal.

Rights notice

This work is an unofficial fan creation and is not officially affiliated
with or endorsed by SHIFT UP CORP. or its associated companies. All
intellectual property rights to GODDESS OF VICTORY: NIKKE, including its
characters, game graphics, CGs, and UI assets, belong to
SHIFT UP CORP. and/or their respective rights holders.
