from pathlib import Path
import base64, html, json

root = Path(__file__).resolve().parents[2]
out = Path(__file__).resolve().parent

packs = [
    ('base', '普通包', 'STANDARD', '01', '#e4be6a', '#241c32', None, 'standard'),
    ('missilis', '米西利斯包', 'MISSILIS', '02', '#e4be6a', '#443513', 'manufacturer/missilis.png', 'company'),
    ('elysion', '极乐净土包', 'ELYSION', '03', '#7ab6e8', '#153454', 'manufacturer/elysion.png', 'company'),
    ('tetra', '泰特拉包', 'TETRA LINE', '04', '#e88aae', '#4f2037', 'manufacturer/tetra.png', 'company'),
    ('pilgrim', '朝圣者包', 'PILGRIM', '05', '#f2ddb0', '#3d1c2b', 'manufacturer/pilgrim.png', 'company'),
    ('b1', 'B1角色包', 'BURST I', '06', '#e6c174', '#4b3319', 'burst/burst-1.png', 'burst'),
    ('b2', 'B2角色包', 'BURST II', '07', '#e6c174', '#4b3319', 'burst/burst-2.png', 'burst'),
    ('b3', 'B3角色包', 'BURST III', '08', '#e6c174', '#4b3319', 'burst/burst-3.png', 'burst'),
    ('elementFire', '火属性包', 'FIRE', '09', '#ee6d5f', '#54201f', 'element/fire.png', 'element'),
    ('elementWater', '水属性包', 'WATER', '10', '#6bb8ea', '#18405c', 'element/water.png', 'element'),
    ('elementWind', '风属性包', 'WIND', '11', '#82d6b0', '#1a493e', 'element/wind.png', 'element'),
    ('elementElectronic', '电属性包', 'ELECTRIC', '12', '#e1bf69', '#4f3d16', 'element/electric.png', 'element'),
    ('elementIron', '铁属性包', 'IRON', '13', '#ccbde2', '#3a2f48', 'element/iron.png', 'element'),
    ('bunny', '兔女郎包', 'BUNNY', '14', '#ec96b7', '#502137', None, 'bunny'),
    ('swimsuit', '泳装包', 'SUMMER', '15', '#7dd4dc', '#1b4956', None, 'summer'),
    ('attacker', '攻击型包', 'ATTACKER', '16', '#f08e62', '#522a21', 'class/attacker.png', 'class'),
    ('defender', '防御型包', 'DEFENDER', '17', '#75b7ec', '#193952', 'class/defender.png', 'class'),
    ('supporter', '辅助型包', 'SUPPORTER', '18', '#c38ee8', '#382750', 'class/supporter.png', 'class'),
    ('other', '其他包', 'OTHER', '19', '#8cb4ea', '#212b48', None, 'other'),
]

SUN_MOON_SHIELD_ART = '''<g>
  <defs>
    <linearGradient id="smField" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4774b0"/>
      <stop offset="1" stop-color="#1f3963"/>
    </linearGradient>
    <linearGradient id="smRim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff4ce"/>
      <stop offset=".45" stop-color="#e4be6a"/>
      <stop offset="1" stop-color="#a17428"/>
    </linearGradient>
  </defs>
  <path d="M188 272 L300 248 L412 272 V394 C412 468 358 518 300 546 C242 518 188 468 188 394 Z" fill="url(#smField)" stroke="url(#smRim)" stroke-width="11" stroke-linejoin="round"/>
  <path d="M204 285 L300 264 L396 285 V392 C396 456 350 499 300 524 C250 499 204 456 204 392 Z" fill="none" stroke="rgba(255,244,206,.35)" stroke-width="2.5"/>
  <g fill="#f6f0e4" transform="translate(200 286) scale(2)">
    <path fill-rule="evenodd" d="M49 16 A35 35 0 1 0 79.8 67.5 A27 27 0 1 1 67.5 21.8 A35 35 0 0 0 49 16 Z"/>
    <path d="M54 8 L57.4 40.5 L72 28 L60.2 44.6 L89 48 L60.2 51.4 L72 68 L57.4 55.5 L54 87 L50.6 55.5 L36 68 L47.8 51.4 L10 48 L47.8 44.6 L36 28 L50.6 40.5 Z"/>
  </g>
</g>'''


def build_svg(name, en, num, accent, dark, icon, kind, include_title=True):
    if icon:
        data = base64.b64encode((root / 'logo/native' / icon).read_bytes()).decode()
        art = f'<image href="data:image/png;base64,{data}" x="180" y="272" width="240" height="240" preserveAspectRatio="xMidYMid meet"/>'
    elif kind == 'bunny':
        art = '<g fill="#fff5f8"><path fill-rule="evenodd" d="M278 378 L244 292 L256 270 L282 296 L296 370 Z M262 300 L276 314 L284 358 L272 358 Z"/><path d="M305 370 L318 318 L342 306 L324 378 Z M320 308 L348 274 L382 298 L368 328 L344 300 Z"/><path d="M300 414 L318 434 L300 454 L282 434 Z M276 430 L218 398 L206 434 L218 470 L276 438 Z M324 430 L382 398 L394 434 L382 470 L324 438 Z M284 452 L262 496 L282 496 L296 462 Z M316 452 L338 496 L318 496 L304 462 Z"/></g>'
    elif kind == 'summer':
        art = '<g fill="#f2ffff"><path fill-rule="evenodd" d="M300 306 L325 317 L336 342 L325 367 L300 378 L275 367 L264 342 L275 317 Z M300 321 L306 336 L321 342 L306 348 L300 363 L294 348 L279 342 L294 336 Z"/><path d="M300 264 L309 286 L300 296 L291 286 Z M300 416 L309 396 L300 388 L291 396 Z M222 342 L244 333 L254 342 L244 351 Z M378 342 L356 333 L346 342 L356 351 Z M246 288 L268 298 L266 308 L256 310 Z M354 288 L332 298 L334 308 L344 310 Z M246 396 L268 386 L266 376 L256 374 Z M354 396 L332 386 L334 376 L344 374 Z"/><path d="M202 442 L236 424 L268 442 L300 424 L332 442 L364 424 L398 442 L388 456 L364 442 L332 460 L300 442 L268 460 L236 442 L212 456 Z M216 474 L244 458 L272 474 L300 458 L328 474 L356 458 L384 474 L374 488 L356 476 L328 492 L300 476 L272 492 L244 476 L226 488 Z"/></g>'
    elif kind == 'other':
        art = '<g fill="#f2f6fc"><path d="M300 282 L344 318 L328 330 L300 306 L272 330 L256 318 Z M300 494 L344 458 L328 446 L300 470 L272 446 L256 458 Z M204 388 L242 342 L254 356 L228 388 L254 420 L242 434 Z M396 388 L358 342 L346 356 L372 388 L346 420 L358 434 Z"/><path fill-rule="evenodd" d="M300 326 L354 388 L300 450 L246 388 Z M300 352 L310 378 L336 388 L310 398 L300 424 L290 398 L264 388 L290 378 Z"/></g>'
    else:
        art = SUN_MOON_SHIELD_ART

    label = html.escape(name)
    en_esc = html.escape(en)
    title_el = f'<text x="300" y="710" text-anchor="middle" fill="#f8f5ec" font-family="Microsoft YaHei, Noto Sans CJK SC, sans-serif" font-size="45" font-weight="800" letter-spacing="3">{label}</text>' if include_title else ''

    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="600" height="865" viewBox="0 0 600 865">\n'
        f'<defs>'
        f'<linearGradient id="bg" x2="1" y2="1"><stop stop-color="#221b2d"/><stop offset=".48" stop-color="{dark}"/><stop offset="1" stop-color="#0d0a12"/></linearGradient>'
        f'<linearGradient id="foil" x2="1" y2="0"><stop stop-color="#7c581e"/><stop offset=".18" stop-color="#fff2c8"/><stop offset=".39" stop-color="#9d7329"/><stop offset=".66" stop-color="#f7e4ad"/><stop offset="1" stop-color="#75521a"/></linearGradient>'
        f'<radialGradient id="halo"><stop stop-color="{accent}" stop-opacity=".28"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient>'
        f'<pattern id="seam" width="13" height="8" patternUnits="userSpaceOnUse"><path d="M1 0V8" stroke="#18120c" stroke-opacity=".38" stroke-width="3"/></pattern>'
        f'<pattern id="lattice" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M22 0 L44 22 L22 44 L0 22 Z" fill="none" stroke="{accent}" stroke-opacity=".06" stroke-width="1"/></pattern>'
        f'<clipPath id="face"><path d="M32 76 L568 76 L553 784 L47 784Z"/></clipPath>'
        f'</defs>\n'
        f'<path d="M19 26 L581 26 L568 76 L553 784 L577 839 L23 839 L47 784 L32 76Z" fill="#0d0a12" stroke="#d8b263" stroke-width="3"/>\n'
        f'<path d="M19 26 H581 L568 76 H32Z M47 784 H553 L577 839 H23Z" fill="url(#foil)"/><path d="M19 26 H581 L568 76 H32Z M47 784 H553 L577 839 H23Z" fill="url(#seam)"/>\n'
        f'<g clip-path="url(#face)">'
        f'<rect x="30" y="75" width="540" height="710" fill="url(#bg)"/>'
        f'<rect x="30" y="75" width="540" height="710" fill="url(#lattice)"/>'
        f'<ellipse cx="300" cy="385" rx="280" ry="300" fill="url(#halo)"/>'
        f'<path d="M60 91 H540 V770 H60Z" fill="none" stroke="#e4be6a" stroke-opacity=".68" stroke-width="2.2"/>'
        f'<path d="M72 103 H528 V758 H72Z" fill="none" stroke="{accent}" stroke-opacity=".28" stroke-width="1"/>'
        f'<path d="M84 91 L60 115 M516 91 L540 115 M84 770 L60 746 M516 770 L540 746" stroke="#e4be6a" stroke-width="2.5" opacity=".82"/>'
        f'<path d="M76 158 H524 M76 655 H524" stroke="{accent}" stroke-opacity=".42" stroke-width="2"/>\n'
        f'<text x="82" y="138" fill="#f6f0e4" font-family="Arial,sans-serif" font-size="19" font-weight="800" letter-spacing="3">CROWN KINGDOM</text>'
        f'<text x="518" y="138" fill="{accent}" text-anchor="end" font-family="Arial,sans-serif" font-size="11.5" font-weight="700" letter-spacing="2">ROYAL EDITION</text>\n'
        f'<path d="M123 222 H181 M419 222 H477 M123 590 H181 M419 590 H477" stroke="{accent}" stroke-width="3" opacity=".72"/>'
        f'<path d="M300 206 L458 298 V480 L300 572 L142 480 V298Z" fill="none" stroke="{accent}" stroke-opacity=".42" stroke-width="2"/>'
        f'<path d="M300 231 L435 309 V468 L300 546 L165 468 V309Z" fill="#0d0a12" fill-opacity=".32" stroke="{accent}" stroke-opacity=".2" stroke-width="1"/>{art}\n'
        f'<text x="300" y="635" text-anchor="middle" fill="{accent}" font-family="Arial,sans-serif" font-size="16" font-weight="700" letter-spacing="5">{en_esc} / {num}</text>'
        f'{title_el}'
        f'<text x="300" y="749" text-anchor="middle" fill="#d8cfc0" font-family="Arial,sans-serif" font-size="13" letter-spacing="3">COLLECTIBLE CARD PACK</text>\n'
        f'<path d="M86 180 V230 M514 180 V230 M86 580 V630 M514 580 V630" stroke="{accent}" stroke-opacity=".42" stroke-width="2"/>\n'
        f'</g><path d="M38 76 H562 M48 784 H552" stroke="#fff4d6" opacity=".6" stroke-width="2"/><path d="M49 84 L62 774 M551 84 L538 774" stroke="#fff4d6" opacity=".1" stroke-width="4"/></svg>'
    )


runtime_urls = {}
for key, name, en, num, accent, dark, icon, kind in packs:
    preview_svg = build_svg(name, en, num, accent, dark, icon, kind, include_title=True)
    (out / 'covers' / f'{num}-{name}.svg').write_text(preview_svg, encoding='utf-8')
    runtime_svg = build_svg(name, en, num, accent, dark, icon, kind, include_title=False)
    b64 = base64.b64encode(runtime_svg.encode('utf-8')).decode('ascii')
    runtime_urls[key] = f'data:image/svg+xml;base64,{b64}'

cover_data_js = (
    '// Pack cover SVGs (base64 data URIs) generated by development/卡包封面方案/生成封面.py\n'
    f'const NIKKE_COVER_URLS={json.dumps(runtime_urls, separators=(",", ":"))};\n'
)
(root / 'development/src/sections/03-pack-cover-data.js').write_text(cover_data_js, encoding='utf-8')

entries = '\n'.join(
    f'<figure><img src="covers/{num}-{name}.svg" alt="{name}封面"><figcaption>{name}<span>{en}</span></figcaption></figure>'
    for _, name, en, num, *_ in packs
)
page = f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>皇冠王国典藏卡 · 卡包封面设计</title><style>*{{box-sizing:border-box}}body{{margin:0;background:#100e16;color:#f6f0e4;font-family:system-ui,"Microsoft YaHei",sans-serif}}main{{max-width:1460px;margin:auto;padding:54px 32px}}header{{display:flex;align-items:end;justify-content:space-between;gap:25px;flex-wrap:wrap;border-bottom:1px solid rgba(228,190,106,.24);padding-bottom:25px}}h1{{font-size:clamp(28px,4vw,44px);margin:9px 0}}.tag{{color:#e4be6a;letter-spacing:.22em;font-size:11px;font-weight:700}}header p{{color:#cec4b6;font-size:14px;line-height:1.8;margin:0;max-width:650px}}.grid{{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:40px 25px;margin:38px 0}}figure{{margin:0}}figure img{{width:100%;display:block;filter:drop-shadow(0 16px 18px #0008)}}figcaption{{display:flex;justify-content:space-between;gap:6px;font-size:14px;font-weight:700;margin-top:13px}}figcaption span{{font-size:10px;letter-spacing:.1em;color:#968b7e}}footer{{border-top:1px solid rgba(228,190,106,.24);padding-top:22px;color:#968b7e;line-height:1.8;font-size:13px}}@media(max-width:950px){{.grid{{grid-template-columns:repeat(3,minmax(0,1fr))}}}}@media(max-width:560px){{main{{padding:30px 16px}}.grid{{grid-template-columns:repeat(2,minmax(0,1fr));gap:25px 14px}}figcaption{{display:block}}figcaption span{{display:block;margin-top:4px}}}}</style></head><body><main><header><div><div class="tag">CROWN KINGDOM COLLECTION / PACK COVER STUDY</div><h1>皇冠王国典藏卡包</h1></div><p>统一香槟锻金封口与皇家双线切角金框，普通包采用皇冠城堡蓝底金边「日月盾徽」，其余 18 款保留官方原生与主题徽记并全面切换为圣殿黑曜金涂装。</p></header><section class="grid">{entries}</section><footer>封面设计预览 · 19 种皇冠王国典藏卡包 · 已同步至游戏运行时数据；张数标识与 3D 质感由游戏引擎实时叠加。</footer></main></body></html>'''
(out / 'index.html').write_text(page, encoding='utf-8')
print(f'Generated {len(packs)} covers and synced 03-pack-cover-data.js.')
