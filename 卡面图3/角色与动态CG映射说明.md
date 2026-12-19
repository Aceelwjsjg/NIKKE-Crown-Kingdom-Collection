# 角色与动态 CG 映射说明

> 当前状态：目录为 449 组立绘（.avif 供游戏读取，.webp 为母版）。下文是抓取时的原始口径与来源，数量按当时记录。

- 数据基线：Nikke-DB Visualiser 当前 `l2d.json`，769 个唯一资源 ID；中文名称优先使用 `cn` 字段，缺失时按网站逻辑回退英文名。当前页面列表显示 766 条，另有 3 条隐藏名称记录也保留在映射中。
- 本地文件：目录原有 522 张 WebP；本次新增 203 张首帧 WebP。总计 725 张。
- 本次补齐候选 206 项：203 项可取得模型并保存为 WebP；3 项 `ce009_skill_01/02/03` 没有完整骨架或可用角色缩略图，映射中标为未能导出。
- 保存规则：`c` 数字 ID 使用原 ID 作文件名；其它条目使用英文名加资源 ID，避免同名冲突。动态条目保存默认皮肤的 `idle` 首帧；没有 `idle` 时保存首个动作首帧。
- Alpha：所有新增 WebP 均保留 RGBA；具体透明范围逐文件记在 CSV。
- 映射保留当前目录已有条目，并标记未收录的纯剧情场景/壁纸、敌方单位、网站示例以及旧目录独有条目。
- 来源：[Visualiser](https://nikke-db.pages.dev/visualiser)；[上游角色清单](https://github.com/Nikke-db/nikke-db-vue/blob/main/src/utils/json/l2d.json)。
