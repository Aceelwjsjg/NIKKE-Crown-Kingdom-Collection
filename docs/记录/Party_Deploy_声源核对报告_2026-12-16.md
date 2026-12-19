# Party_Deploy 声源核对报告（2026-12-16）

## 核对对象

- 目标目录：`U:\nikke视频\开包小游戏\voice\Party_Deploy`
- 目标文件：271 个 `.ogg`（日语版 Opus，48kHz 单声道）
- 参考源：`U:\nikke视频\开包小游戏1\其他杂物（没有用户明确指示时跳过）\语音`（原始 speechId 文件名 WAV）+ `D:\DSH\Zming\NIKKE_voice\archive\ja-appdata`（已改台词名归档）+ NIKKE 日语 API `details.voices` 台词核对。

## 核对方法与判定标准

- 将小游戏 `.ogg` 与原始 `.wav` 统一解码为 48kHz 单声道，先做**精确时长差**初筛（0.1 秒级 → 秒差 ≤0.35s 候选），再做**波形归一化互相关**复核。
- 真 Party_Deploy 与 Ult_Skill 同名文件的时长几乎完全一致（0.000000s 级），仅靠时长会把 Ult_Skill 误判为真；因此最终以**文件名 + 时长 + 波形相关度**三者共同定性。
- 相关度 ≥0.7 视为同一条录音；本次全部确认匹配的最小相关度为 0.816。另用 SHA256 完全一致、API 台词、本地 Whisper 日语转写复核特殊个案。

## 总结结论

- 总文件数：**271**
- 真 Party_Deploy：**167**
- 错配（非真正 Party_Deploy）：**104**
  - Ult_Skill 错配：**99**（其中普通 `Ult_Skill_1.wav` 93 条，皮肤变体 `01_Ult_Skill_1.wav` 6 条）
  - 其他来源错配：**5**（Lobby_Touch / Gacha_Get / 两段 Ult 拼接 / 跨角色 C161 Ult / c511_03 Ult）

## 重点说明：C901 与 C907

- `c901_Party_Deploy_1.ogg`：时长 4.609771s，与 `c901_Party_Deploy_1.wav`（4.609771s）相关度 **0.9319** → **真 Party_Deploy**（不是 Ult_Skill；`c901_Ult_Skill_1.wav` 为 3.478479s）。
- `c907_Party_Deploy_1.ogg`：时长 2.282479s，与 `c907_Ult_Skill_1.wav`（2.282479s）相关度 **0.9701** → **Ult_Skill 错配**（真 `c907_Party_Deploy_1.wav` 为 3.610458s）。
- 因此当前 `voice/Party_Deploy` 中只有 C907 符合“误用 Ult_Skill”的记忆，C901 实际是真正的 Party_Deploy。

## 其他来源错配（5 条）

| 小游戏文件 | 小游戏时长 | 实际来源 | 来源时长 | 相关度/依据 | 备注 |
|---|---:|---|---:|---:|---|
| `c013_Party_Deploy_1.ogg` | 3.033s | c013_Lobby_Touch_1.wav | 3.033s | 0.8794 | Lobby_Touch_1（Lobby 触摸语音）；转写：指揮官 必ずお守りします |
| `c103_Party_Deploy_1.ogg` | 4.244s | c103_01_Ult_Skill_1.wav + c103_Ult_Skill_1.wav（两段 Ult_Skill 拼接） | 4.244s | 0.8315 | 时长=2.209167+2.035021=4.244188s；转写：限界を超え…ヒーローになる…ミョルニル、スマイト |
| `c162_Party_Deploy_1.ogg` | 3.196s | C161 米哈拉/c161_Ult_Skill_1.wav | 3.196s | 0.9549 | 跨角色错配：C161 米哈拉 Ult_Skill_1；转写：さあ、思いっきり殴ってちょうだい |
| `c330_01_Party_Deploy_1.ogg` | 8.064s | C330_01 皇冠 国王的新衣/c330_01_Gacha_Get_1.wav | 8.064s | 0.9772 | Gacha_Get_1（抽卡获得语音）；转写：神の光を見にまとった今… |
| `c511_03_Party_Deploy_1.ogg` | 3.017s | c511_03_Ult_Skill_1.ogg（新增语音/Ult_Skill） | 3.017s | 1.0000 | 与 Ult_Skill/c511_03_Ult_Skill_1.ogg SHA256 完全一致；转写：ご主人様、どこを見つめているの？ |

> 补充：`c850`、`c850_03`、`c851`、`c852`、`c140_03` 初筛曾落入“其他/待查”，经日语 API 的 `speechId/text` 与归档台词文件对照后确认台词均为 `Party_Deploy`，已排除出错配清单（其中 `c140_03` 对应 `バニーガールの実力を見せてあげる。`，`c850` 对应 `いつでも戦う準備はできている。`，`c850_03` 对应 `戦闘？あ、準備する。`，`c851` 对应 `私を意のままにできるのは、あの方だけだ。`，`c852` 对应 `え？あたし？あたしは戦闘員じゃないけど…`）。

## Ult_Skill 错配清单（99 条）

| 小游戏文件 | 小游戏时长 | 实际来源文件 | 来源时长 | 相关度 | 时长差 |
|---|---:|---|---:|---:|---:|
| `c019_01_Party_Deploy_1.ogg` | 3.415s | `c019_01_Ult_Skill_1.wav` | 3.415s | 0.8845 | +0.000000s |
| `c019_Party_Deploy_1.ogg` | 3.577s | `c019_Ult_Skill_1.wav` | 3.577s | 0.8509 | +0.000000s |
| `c032_Party_Deploy_1.ogg` | 3.562s | `c032_Ult_Skill_1.wav` | 3.562s | 0.8996 | +0.000000s |
| `c043_Party_Deploy_1.ogg` | 3.550s | `c043_Ult_Skill_1.wav` | 3.550s | 0.9079 | +0.000000s |
| `c072_Party_Deploy_1.ogg` | 3.523s | `c072_Ult_Skill_1.wav` | 3.523s | 0.8763 | +0.000000s |
| `c074_Party_Deploy_1.ogg` | 3.792s | `c074_Ult_Skill_1.wav` | 3.792s | 0.9114 | +0.000000s |
| `c080_Party_Deploy_1.ogg` | 3.584s | `c080_Ult_Skill_1.wav` | 3.584s | 0.8920 | +0.000000s |
| `c090_Party_Deploy_1.ogg` | 3.388s | `c090_01_Ult_Skill_1.wav` | 3.388s | 0.9406 | +0.000000s |
| `c091_Party_Deploy_1.ogg` | 4.016s | `c091_Ult_Skill_1.wav` | 4.016s | 0.9334 | +0.000000s |
| `c092_Party_Deploy_1.ogg` | 3.477s | `c092_Ult_Skill_1.wav` | 3.477s | 0.9289 | +0.000000s |
| `c094_Party_Deploy_1.ogg` | 3.518s | `c094_01_Ult_Skill_1.wav` | 3.518s | 0.9298 | +0.000000s |
| `c095_Party_Deploy_1.ogg` | 2.203s | `c095_Ult_Skill_1.wav` | 2.203s | 0.9327 | +0.000000s |
| `c100_Party_Deploy_1.ogg` | 3.603s | `c100_Ult_Skill_1.wav` | 3.603s | 0.8996 | +0.000000s |
| `c102_Party_Deploy_1.ogg` | 3.092s | `c102_Ult_Skill_1.wav` | 3.092s | 0.8813 | +0.000000s |
| `c104_Party_Deploy_1.ogg` | 3.118s | `c104_Ult_Skill_1.wav` | 3.118s | 0.9119 | +0.000000s |
| `c110_Party_Deploy_1.ogg` | 3.235s | `c110_Ult_Skill_1.wav` | 3.235s | 0.9269 | +0.000000s |
| `c111_Party_Deploy_1.ogg` | 3.944s | `c111_Ult_Skill_1.wav` | 3.944s | 0.8826 | +0.000000s |
| `c113_Party_Deploy_1.ogg` | 2.291s | `c113_01_Ult_Skill_1.wav` | 2.291s | 0.9055 | +0.000000s |
| `c130_Party_Deploy_1.ogg` | 4.049s | `c130_Ult_Skill_1.wav` | 4.049s | 0.9259 | +0.000000s |
| `c131_Party_Deploy_1.ogg` | 3.297s | `c131_Ult_Skill_1.wav` | 3.297s | 0.8606 | +0.000000s |
| `c140_Party_Deploy_1.ogg` | 4.134s | `c140_Ult_Skill_1.wav` | 4.134s | 0.9561 | +0.000000s |
| `c150_Party_Deploy_1.ogg` | 3.108s | `c150_Ult_Skill_1.wav` | 3.108s | 0.9013 | +0.000000s |
| `c162_01_Party_Deploy_1.ogg` | 2.318s | `c162_01_Ult_Skill_1.wav` | 2.318s | 0.9145 | +0.000000s |
| `c170_04_Party_Deploy_1.ogg` | 2.437s | `c170_04_Ult_Skill_1.wav` | 2.437s | 0.9257 | +0.000000s |
| `c170_Party_Deploy_1.ogg` | 2.483s | `c170_Ult_Skill_1.wav` | 2.483s | 0.9423 | +0.000000s |
| `c171_Party_Deploy_1.ogg` | 3.798s | `c171_Ult_Skill_1.wav` | 3.798s | 0.9360 | +0.000000s |
| `c172_Party_Deploy_1.ogg` | 3.041s | `c172_Ult_Skill_1.wav` | 3.041s | 0.9331 | +0.000000s |
| `c183_Party_Deploy_1.ogg` | 3.756s | `c183_Ult_Skill_1.wav` | 3.756s | 0.9612 | +0.000000s |
| `c190_Party_Deploy_1.ogg` | 4.288s | `c190_Ult_Skill_1.wav` | 4.288s | 0.9470 | +0.000000s |
| `c191_Party_Deploy_1.ogg` | 4.330s | `c191_Ult_Skill_1.wav` | 4.330s | 0.9531 | +0.000000s |
| `c192_Party_Deploy_1.ogg` | 3.644s | `c192_Ult_Skill_1.wav` | 3.644s | 0.8719 | +0.000000s |
| `c194_Party_Deploy_1.ogg` | 3.860s | `c194_Ult_Skill_1.wav` | 3.860s | 0.9458 | +0.000000s |
| `c195_Party_Deploy_1.ogg` | 3.184s | `c195_Ult_Skill_1.wav` | 3.184s | 0.9553 | +0.000000s |
| `c200_Party_Deploy_1.ogg` | 3.787s | `c200_Ult_Skill_1.wav` | 3.787s | 0.9288 | +0.000000s |
| `c210_Party_Deploy_1.ogg` | 3.614s | `c210_Ult_Skill_1.wav` | 3.614s | 0.8903 | +0.000000s |
| `c212_Party_Deploy_1.ogg` | 3.628s | `c212_Ult_Skill_1.wav` | 3.628s | 0.9383 | +0.000000s |
| `c220_Party_Deploy_1.ogg` | 2.910s | `c220_Ult_Skill_1.wav` | 2.910s | 0.9083 | +0.000000s |
| `c221_Party_Deploy_1.ogg` | 3.731s | `c221_Ult_Skill_1.wav` | 3.731s | 0.9402 | +0.000000s |
| `c222_Party_Deploy_1.ogg` | 2.785s | `c222_Ult_Skill_1.wav` | 2.785s | 0.9410 | +0.000000s |
| `c223_01_Party_Deploy_1.ogg` | 4.243s | `c223_01_Ult_Skill_1.wav` | 4.243s | 0.9009 | +0.000000s |
| `c223_Party_Deploy_1.ogg` | 3.545s | `c223_Ult_Skill_1.wav` | 3.545s | 0.9261 | +0.000000s |
| `c225_01_Party_Deploy_1.ogg` | 1.977s | `c225_01_Ult_Skill_1.wav` | 1.977s | 0.9559 | +0.000000s |
| `c225_Party_Deploy_1.ogg` | 2.698s | `c225_Ult_Skill_1.wav` | 2.698s | 0.9277 | +0.000000s |
| `c226_Party_Deploy_1.ogg` | 3.145s | `c226_Ult_Skill_1.wav` | 3.145s | 0.9590 | +0.000000s |
| `c230_Party_Deploy_1.ogg` | 4.085s | `c230_Ult_Skill_1.wav` | 4.085s | 0.8701 | +0.000000s |
| `c231_Party_Deploy_1.ogg` | 2.681s | `c231_01_Ult_Skill_1.wav` | 2.681s | 0.9374 | +0.000000s |
| `c232_Party_Deploy_1.ogg` | 3.770s | `c232_Ult_Skill_1.wav` | 3.770s | 0.9586 | +0.000000s |
| `c233_01_Party_Deploy_1.ogg` | 2.653s | `c233_01_Ult_Skill_1.wav` | 2.653s | 0.9199 | +0.000000s |
| `c233_Party_Deploy_1.ogg` | 3.267s | `c233_Ult_Skill_1.wav` | 3.267s | 0.9434 | +0.000000s |
| `c234_Party_Deploy_1.ogg` | 3.817s | `c234_Ult_Skill_1.wav` | 3.817s | 0.9267 | +0.000000s |
| `c260_02_Party_Deploy_1.ogg` | 3.039s | `c260_02_Ult_Skill_1.wav` | 3.039s | 0.9077 | +0.000000s |
| `c262_01_Party_Deploy_1.ogg` | 2.362s | `c262_01_Ult_Skill_1.wav` | 2.362s | 0.9246 | +0.000000s |
| `c262_Party_Deploy_1.ogg` | 3.807s | `c262_Ult_Skill_1.wav` | 3.807s | 0.8784 | +0.000000s |
| `c270_03_Party_Deploy_1.ogg` | 2.578s | `c270_03_Ult_Skill_1.wav` | 2.578s | 0.8896 | +0.000000s |
| `c270_Party_Deploy_1.ogg` | 2.790s | `c270_01_Ult_Skill_1.wav` | 2.790s | 0.9352 | -0.000012s |
| `c271_Party_Deploy_1.ogg` | 2.339s | `c271_Ult_Skill_1.wav` | 2.339s | 0.9048 | +0.000000s |
| `c272_01_Party_Deploy_1.ogg` | 2.163s | `c272_01_Ult_Skill_1.wav` | 2.163s | 0.9275 | +0.000000s |
| `c280_02_Party_Deploy_1.ogg` | 3.021s | `c280_02_Ult_Skill_1.wav` | 3.021s | 0.8958 | +0.000000s |
| `c281_02_Party_Deploy_1.ogg` | 6.962s | `c281_02_Ult_Skill_1.wav` | 6.962s | 0.9538 | +0.000000s |
| `c331_Party_Deploy_1.ogg` | 4.127s | `c331_Ult_Skill_1.wav` | 4.127s | 0.8849 | +0.000000s |
| `c350_Party_Deploy_1.ogg` | 2.618s | `c350_Ult_Skill_1.wav` | 2.618s | 0.9504 | +0.000000s |
| `c352_Party_Deploy_1.ogg` | 2.930s | `c352_Ult_Skill_1.wav` | 2.930s | 0.8981 | +0.000000s |
| `c353_Party_Deploy_1.ogg` | 3.270s | `c353_Ult_Skill_1.wav` | 3.270s | 0.9367 | +0.000000s |
| `c354_01_Party_Deploy_1.ogg` | 2.706s | `c354_01_Ult_Skill_1.wav` | 2.706s | 0.9579 | +0.000000s |
| `c354_Party_Deploy_1.ogg` | 3.412s | `c354_Ult_Skill_1.wav` | 3.412s | 0.9568 | +0.000000s |
| `c391_Party_Deploy_1.ogg` | 3.521s | `c391_Ult_Skill_1.wav` | 3.521s | 0.9239 | +0.000000s |
| `c411_Party_Deploy_1.ogg` | 2.367s | `c411_Ult_Skill_1.wav` | 2.367s | 0.9039 | +0.000000s |
| `c412_Party_Deploy_1.ogg` | 3.533s | `c412_Ult_Skill_1.wav` | 3.533s | 0.9153 | +0.000000s |
| `c430_02_Party_Deploy_1.ogg` | 2.928s | `c430_02_Ult_Skill_1.wav` | 2.928s | 0.8976 | +0.000000s |
| `c430_Party_Deploy_1.ogg` | 2.867s | `c430_Ult_Skill_1.wav` | 2.867s | 0.9358 | +0.000000s |
| `c441_Party_Deploy_1.ogg` | 3.450s | `c441_Ult_Skill_1.wav` | 3.450s | 0.9134 | +0.000000s |
| `c450_02_Party_Deploy_1.ogg` | 2.360s | `c450_02_Ult_Skill_1.wav` | 2.360s | 0.9500 | +0.000000s |
| `c450_Party_Deploy_1.ogg` | 4.089s | `c450_Ult_Skill_1.wav` | 4.089s | 0.9240 | +0.000000s |
| `c470_01_Party_Deploy_1.ogg` | 3.297s | `c470_01_Ult_Skill_1.wav` | 3.297s | 0.9291 | +0.000000s |
| `c471_01_Party_Deploy_1.ogg` | 3.366s | `c471_01_Ult_Skill_1.wav` | 3.366s | 0.9071 | +0.000000s |
| `c472_Party_Deploy_1.ogg` | 4.014s | `c472_Ult_Skill_1.wav` | 4.014s | 0.9232 | +0.000000s |
| `c473_Party_Deploy_1.ogg` | 3.133s | `c473_Ult_Skill_1.wav` | 3.133s | 0.9543 | +0.000000s |
| `c500_Party_Deploy_1.ogg` | 2.384s | `c500_Ult_Skill_1.wav` | 2.384s | 0.9071 | +0.000000s |
| `c502_Party_Deploy_1.ogg` | 3.284s | `c502_Ult_Skill_1.wav` | 3.284s | 0.9266 | +0.000000s |
| `c511_01_Party_Deploy_1.ogg` | 3.239s | `c511_01_Ult_Skill_1.wav` | 3.239s | 0.9479 | +0.000000s |
| `c511_Party_Deploy_1.ogg` | 3.086s | `c511_Ult_Skill_1.wav` | 3.086s | 0.9508 | +0.000000s |
| `c513_01_Party_Deploy_1.ogg` | 3.099s | `c513_01_Ult_Skill_1.wav` | 3.099s | 0.9434 | +0.000000s |
| `c513_03_Party_Deploy_1.ogg` | 3.906s | `c513_03_Ult_Skill_1.wav` | 3.906s | 0.9460 | +0.000000s |
| `c513_Party_Deploy_1.ogg` | 2.321s | `c513_Ult_Skill_1.wav` | 2.321s | 0.9287 | +0.000000s |
| `c514_Party_Deploy_1.ogg` | 1.699s | `c514_Ult_Skill_1.wav` | 1.699s | 0.8934 | +0.000000s |
| `c520_Party_Deploy_1.ogg` | 3.054s | `c520_Ult_Skill_1.wav` | 3.054s | 0.9234 | +0.000000s |
| `c530_Party_Deploy_1.ogg` | 3.882s | `c530_Ult_Skill_1.wav` | 3.882s | 0.8944 | +0.000000s |
| `c532_Party_Deploy_1.ogg` | 4.404s | `c532_Ult_Skill_1.wav` | 4.404s | 0.9362 | +0.000000s |
| `c550_Party_Deploy_1.ogg` | 2.241s | `c550_01_Ult_Skill_1.wav` | 2.241s | 0.9076 | +0.000000s |
| `c580_01_Party_Deploy_1.ogg` | 3.593s | `c580_01_Ult_Skill_1.wav` | 3.593s | 0.9479 | +0.000000s |
| `c580_Party_Deploy_1.ogg` | 3.633s | `c580_Ult_Skill_1.wav` | 3.633s | 0.9283 | +0.000000s |
| `c582_Party_Deploy_1.ogg` | 3.481s | `c582_Ult_Skill_1.wav` | 3.481s | 0.9541 | +0.000000s |
| `c590_Party_Deploy_1.ogg` | 3.252s | `c590_Ult_Skill_1.wav` | 3.252s | 0.9302 | +0.000000s |
| `c600_Party_Deploy_1.ogg` | 2.297s | `c600_Ult_Skill_1.wav` | 2.297s | 0.9449 | +0.000000s |
| `c601_Party_Deploy_1.ogg` | 3.080s | `c601_Ult_Skill_1.wav` | 3.080s | 0.8971 | +0.000000s |
| `c620_Party_Deploy_1.ogg` | 3.547s | `c620_Ult_Skill_1.wav` | 3.547s | 0.9130 | +0.000000s |
| `c8004_Party_Deploy_1.ogg` | 4.116s | `c8004_Ult_Skill_1.wav` | 4.116s | 0.9395 | +0.000000s |
| `c8005_Party_Deploy_1.ogg` | 3.641s | `c8005_Ult_Skill_1.wav` | 3.641s | 0.9500 | +0.000000s |
| `c907_Party_Deploy_1.ogg` | 2.282s | `c907_Ult_Skill_1.wav` | 2.282s | 0.9701 | +0.000000s |

## 交付文件

- `Party_Deploy_声源核对明细_271条_2026-12-16.csv`：271 条完整明细（含全部真 Party_Deploy 与错配）。
- `Party_Deploy_错配清单_104条_2026-12-16.csv`：仅错配的 104 条清单（99 Ult + 5 其他）。