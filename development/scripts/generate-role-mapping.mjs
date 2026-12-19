import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../..');
const outputDir = path.join(repoRoot, 'development', 'data');
const defaultPaths = {
  api: 'https://nikke-api.pages.dev',
  cardArt: path.join(repoRoot, '卡面图'),
  squadMap: path.join(repoRoot, 'logo', 'nikke-squad-icons', '部队图标映射.json'),
  namesZh: path.resolve(repoRoot, '..', '伤害计算器', 'nikke-calc-source', 'data', 'character_names_zh.json'),
  metadata: path.resolve(repoRoot, '..', '个突排刀模版', 'data', 'character-metadata.json'),
  opencc: path.resolve(repoRoot, '..', '个突排刀模版', 'public', 'vendor', 'opencc-full.js'),
  squadSource: path.join(repoRoot, 'development', 'data', 'role-squad-source.json'),
};

const args = Object.fromEntries(process.argv.slice(2).map((part) => {
  const index = part.indexOf('=');
  return index < 0 ? [part.replace(/^--/, ''), 'true'] : [part.slice(0, index).replace(/^--/, ''), part.slice(index + 1)];
}));
const inputPaths = {
  api: args.api || defaultPaths.api,
  cardArt: args['card-art'] || defaultPaths.cardArt,
  squadMap: args['squad-map'] || defaultPaths.squadMap,
  namesZh: args['names-zh'] || defaultPaths.namesZh,
  metadata: args.metadata || defaultPaths.metadata,
  opencc: args.opencc || defaultPaths.opencc,
  squadSource: args['squad-source'] || defaultPaths.squadSource,
};

async function readJsonIfPresent(filePath) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function getJson(url) {
  let lastError;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const response = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'LocalNikkeRosterMapper/1.0' } });
      if (response.ok) return response.json();
      lastError = new Error(`${response.status} ${response.statusText}: ${url}`);
      if (response.status < 500 && response.status !== 429) break;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, Math.min(8000, 500 * (2 ** attempt))));
  }
  throw lastError;
}

async function fetchSquads(records, apiRoot, snapshot) {
  const byResourceId = new Map((snapshot?.characters ?? []).map((row) => [Number(row.resourceId), row]));
  const result = records.map((character) => byResourceId.get(Number(character.resourceId))?.squad ?? null);
  const pending = records.map((character, index) => ({ character, index }))
    .filter(({ character }) => !byResourceId.has(Number(character.resourceId)));
  for (const { character, index } of pending) {
    const url = `${apiRoot}/api/nikkes/${encodeURIComponent(character.id)}?fields=resourceId,details.squad`;
    const detail = await getJson(url);
    result[index] = detail.details?.squad ?? null;
  }
  return result;
}

function normal(value) {
  return String(value ?? '').trim().toLocaleLowerCase('en-US').replace(/[^a-z0-9]/g, '');
}

function makeSimplifiedConverter(filePath) {
  try {
    const require = createRequire(import.meta.url);
    const opencc = require(filePath);
    return opencc.Converter({ from: 'tw', to: 'cn' });
  } catch {
    return null;
  }
}

function csvCell(value) {
  const text = Array.isArray(value) ? value.join(' | ') : value == null ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function toCsv(rows) {
  const columns = [
    ['角色编号', (row) => row.characterCode],
    ['人名', (row) => row.name],
    ['部队', (row) => row.squad.name],
    ['部队代码', (row) => row.squad.code],
    ['部队Logo文件', (row) => row.squad.logoFile],
    ['企业代码', (row) => row.corporation.code],
    ['企业名称', (row) => row.corporation.nameZhCN],
    ['企业Logo文件', (row) => row.corporation.logoFile],
    ['属性代码', (row) => row.element.code],
    ['属性名称', (row) => row.element.nameZhCN],
    ['爆裂阶段', (row) => row.burst.code],
    ['武器类型', (row) => row.weapon.code],
    ['武器名称', (row) => row.weapon.nameZhCN],
    ['防御攻击辅助型', (row) => row.role.nameZhCN],
    ['标签', (row) => Object.entries(row.tags ?? {}).flatMap(([kind, values]) => values.map((value) => `${kind}:${value}`)).join(' | ')],
    ['稀有度', (row) => row.rarity],
    ['当前卡面', (row) => row.artwork.hasLocalArtwork ? '有' : '暂无'],
    ['卡面文件', (row) => row.artwork.files],
    ['中文名来源/核对状态', (row) => row.nameSource],
  ];
  return `\uFEFF${columns.map(([name]) => csvCell(name)).join(',')}\r\n${rows.map((row) => columns.map(([, getValue]) => csvCell(getValue(row))).join(',')).join('\r\n')}\r\n`;
}

const [rawList, squadMap, nameMap, metadata, previous, squadSnapshot, themeTags] = await Promise.all([
  getJson(`${inputPaths.api}/api/nikkes?limit=500`),
  readJsonIfPresent(inputPaths.squadMap),
  readJsonIfPresent(inputPaths.namesZh),
  readJsonIfPresent(inputPaths.metadata),
  readJsonIfPresent(path.join(outputDir, '角色映射表.json')),
  readJsonIfPresent(inputPaths.squadSource),
  readJsonIfPresent(path.join(outputDir, 'nikke-theme-tags.json')),
]);
const records = rawList.characters ?? [];
if (!records.length) throw new Error('角色列表为空，停止生成。');

const squads = await fetchSquads(records, inputPaths.api, squadSnapshot);
const artworkFiles = await fs.readdir(inputPaths.cardArt);
const artworkFileNames = new Set(artworkFiles.map(file => file.toLowerCase()));
const artworkByCode = new Map();
for (const file of artworkFiles) {
  if (!/\.(?:avif|webp)$/i.test(file)) continue;
  if (/\.webp$/i.test(file) && artworkFileNames.has(file.replace(/\.webp$/i, '.avif').toLowerCase())) continue;
  const match = file.match(/(?:lobby_)?burst_c(\d{3,4})_(\d{2})\.(?:avif|webp)$/i);
  if (!match) continue;
  const code = `C${match[1]}`;
  const current = artworkByCode.get(code) ?? [];
  current.push(file);
  artworkByCode.set(code, current);
}
for (const files of artworkByCode.values()) files.sort();

const iconRecords = squadMap?.squads ?? [];
const iconByCode = new Map(iconRecords.map((icon) => [normal(icon.code), icon]));
const iconByFile = new Map(iconRecords.map((icon) => [normal(path.parse(icon.file ?? '').name), icon]));
const oldRows = previous?.characters ?? [];
const oldByCode = new Map(oldRows.map((row) => [row.characterCode, row]));
const simplify = makeSimplifiedConverter(inputPaths.opencc);
const corporationNames = {
  ELYSION: '极乐净土', MISSILIS: '米西利斯', TETRA: '泰特拉', PILGRIM: '朝圣者', ABNORMAL: '异常',
};
const elementNames = {
  Fire: '火', Water: '水', Wind: '风', Electronic: '电', Iron: '铁',
};
const burstNames = { I: '爆裂 I', II: '爆裂 II', III: '爆裂 III', IV: '爆裂 IV', All: '全阶段爆裂' };
const weaponNames = { AR: '自动步枪', MG: '机枪', RL: '火箭发射器', SG: '霰弹枪', SMG: '冲锋枪', SR: '狙击步枪' };
const roleNames = { Attacker: '攻击型', Defender: '防御型', Supporter: '辅助型' };

const characters = records.map((source, index) => {
  const resourceId = Number(source.resourceId);
  const characterCode = `C${String(resourceId).padStart(3, '0')}`;
  const localMetadata = metadata?.characters?.[characterCode] ?? {};
  const localName = nameMap?.characters?.[source.name?.ko] ?? '';
  const traditionalName = source.name?.['zh-TW'] ?? localMetadata.nameCn ?? '';
  const convertedName = traditionalName && simplify ? simplify(traditionalName) : '';
  const nameZhCN = localName || localMetadata.nameCnSimplified || convertedName || oldByCode.get(characterCode)?.nameZhCN || '';
  const nameSource = localName
    ? '本机简体角色译名表'
    : localMetadata.nameCnSimplified
      ? '本机角色资料表（明确简体名）'
      : convertedName
        ? '本机角色资料表/在线繁体名，经 OpenCC 转简体'
        : nameZhCN
          ? '沿用上次人工核对名'
          : '暂无可靠简体译名，显示英文名';
  const detailSquad = squads[index];
  const squadToken = normal(detailSquad?.key);
  const iconResourceToken = normal(detailSquad?.iconResource);
  const icon = iconByCode.get(squadToken) ?? iconByFile.get(iconResourceToken) ?? null;
  const iconFile = icon && !icon.fallback ? String(icon.file || '').replace(/\.(?:png|webp)$/i, '.avif') : '';
  const logoPath = iconFile ? path.join(repoRoot, 'logo', 'nikke-squad-icons', iconFile) : '';
  const logoAvailable = Boolean(logoPath) && existsSync(logoPath);
  const squadNameZhCN = icon?.name || (detailSquad?.name?.['zh-TW'] && simplify ? simplify(detailSquad.name['zh-TW']) : '') || '';
  const currentArtwork = artworkByCode.get(characterCode) ?? [];
  const name = nameZhCN || traditionalName || source.name?.en || characterCode;
  return {
    characterCode,
    name,
    nameZhCN: nameZhCN || null,
    nameZhTW: traditionalName || null,
    nameEn: source.name?.en || null,
    nameSource,
    characterId: Number(source.id),
    resourceId,
    squad: {
      id: detailSquad?.id ?? null,
      code: detailSquad?.key ?? null,
      name: squadNameZhCN || detailSquad?.name?.['zh-TW'] || detailSquad?.name?.en || null,
      nameZhCN: squadNameZhCN || null,
      nameEn: detailSquad?.name?.en || null,
      iconResource: detailSquad?.iconResource || null,
      logoFile: logoAvailable ? `logo/nikke-squad-icons/${iconFile}` : null,
      logoStatus: !icon ? '未找到对应图标' : icon.fallback ? '目录标记为占位图，按要求留空' : '已匹配本地专属图标',
    },
    corporation: {
      code: source.corporation || null,
      nameZhCN: corporationNames[source.corporation] || source.corporation || null,
      logoFile: source.corporation ? `logo/native/manufacturer/${source.corporation.toLowerCase()}.avif` : null,
    },
    element: {
      code: source.element || null,
      nameZhCN: elementNames[source.element] || source.element || null,
    },
    burst: {
      code: source.burst || null,
      nameZhCN: burstNames[source.burst] || source.burst || null,
    },
    weapon: {
      code: source.weapon?.type || null,
      nameZhCN: weaponNames[source.weapon?.type] || source.weapon?.type || null,
      attackType: source.weapon?.attackType || null,
    },
    role: {
      code: source.class || null,
      nameZhCN: roleNames[source.class] || source.class || null,
    },
    tags: {
      corporation: source.corporation ? [source.corporation] : [],
      burst: source.burst === 'All' ? ['I', 'II', 'III'] : source.burst ? [source.burst] : [],
      element: source.element ? [source.element] : [],
      weapon: source.weapon?.type ? [source.weapon.type] : [],
      role: source.class ? [source.class] : [],
      squad: detailSquad?.key ? [detailSquad.key] : [],
      theme: [...new Set((themeTags?.[characterCode] ?? []).filter((tag) => ['bunny', 'swimsuit'].includes(tag)))],
    },
    rarity: source.rarity || null,
    artwork: {
      hasLocalArtwork: currentArtwork.length > 0,
      files: currentArtwork.map((file) => `卡面图/${file}`),
    },
  };
});

characters.sort((a, b) => a.resourceId - b.resourceId);
const mapCodes = new Set(characters.map((row) => row.characterCode));
const cardCodes = [...artworkByCode.keys()].sort();
const unmatchedArtworkCodes = cardCodes.filter((code) => !mapCodes.has(code));
const missingSquad = characters.filter((row) => !row.squad.code).length;
const missingLogo = characters.filter((row) => row.squad.code && !row.squad.logoFile).length;
const missingChineseNames = characters.filter((row) => !row.nameZhCN).length;
const missingMetadata = characters.filter((row) => !row.corporation.code || !row.element.code || !row.burst.code || !row.weapon.code || !row.role.code).length;
const countTags = (field) => Object.fromEntries([...new Set(characters.flatMap((row) => row.tags[field]))].sort().map((tag) => [tag, characters.filter((row) => row.tags[field].includes(tag)).length]));
const now = new Date().toISOString();
const output = {
  meta: {
    title: 'NIKKE 角色全量映射表',
    schemaVersion: 2,
    generatedAt: now,
    characterCount: characters.length,
    currentCardCharacterCount: characters.filter((row) => row.artwork.hasLocalArtwork).length,
    cardArtworkFileCount: cardCodes.reduce((sum, code) => sum + artworkByCode.get(code).length, 0),
    charactersWithoutCurrentCard: characters.filter((row) => !row.artwork.hasLocalArtwork).length,
    cardCodesNotInRoster: unmatchedArtworkCodes,
    missingChineseNameCount: missingChineseNames,
    missingSquadCount: missingSquad,
    missingOrPlaceholderSquadLogoCount: missingLogo,
    missingBattleMetadataCount: missingMetadata,
    themeTagCounts: {
      bunny: characters.filter((row) => row.tags.theme.includes('bunny')).length,
      swimsuit: characters.filter((row) => row.tags.theme.includes('swimsuit')).length,
    },
    tagCounts: { corporation: countTags('corporation'), burst: countTags('burst'), element: countTags('element'), theme: countTags('theme') },
    sources: {
      characterApi: `${inputPaths.api}/api/nikkes`,
      characterApiDocs: 'https://github.com/leegunwoooo/nikke-api',
      squadSourceSnapshot: path.relative(repoRoot, inputPaths.squadSource).replaceAll('\\', '/'),
      localSimplifiedNameMap: inputPaths.namesZh,
      localCharacterMetadata: inputPaths.metadata,
      squadLogos: 'logo/nikke-squad-icons/部队图标映射.json',
      cardArtworkDirectory: '卡面图/',
      themeTagRules: 'development/data/nikke-theme-tags.json',
      codeRule: 'CXXX 的 XXX 与 API resourceId 及卡面文件名中的 cXXX 对应；本次与当前卡面编号交叉核对。',
    },
    notes: [
      '在线角色资料只在生成时读取；游戏页面引用本地 JSON，不在游玩时请求网络。',
      '部队图标目录标记为占位图的记录不输出 logoFile。',
      '没有可靠简体译名的角色保留英文/繁体名，并在 nameSource 中注明。',
      '企业、爆裂、属性、武器、职业和部队标签由角色资料派生；兔女郎与泳装标签按角色编号在本地规则文件中维护。',
    ],
  },
  characters,
};

await fs.mkdir(outputDir, { recursive: true });
await fs.writeFile(path.join(outputDir, '角色映射表.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8');
await fs.writeFile(path.join(outputDir, '角色映射表.csv'), toCsv(characters), 'utf8');

const cardMatchCount = characters.filter((row) => row.artwork.hasLocalArtwork).length;
const mappedLogoCount = characters.filter((row) => row.squad.logoFile).length;
const guide = `# NIKKE 角色全量映射表\n\n` +
  `这张表按角色编号关联名字、部队、企业、属性、爆裂阶段、武器和职业；将来替换卡面时，按卡面文件名中的 cXXX 找到 CXXX 记录即可。\n\n` +
  `## 当前覆盖\n\n` +
  `- 角色记录：${characters.length} 条。\n` +
  `- 当前卡面编号：${cardMatchCount} 个，全部已匹配到角色资料。\n` +
  `- 当前卡面文件：${output.meta.cardArtworkFileCount} 张。\n` +
  `- 当前没有卡面的角色：${characters.length - cardMatchCount} 个，仍留在全量表中供后续换图使用。\n` +
  `- 有专属小队 Logo 的角色：${mappedLogoCount} 个；缺失或被标为占位图的 Logo 留空。\n` +
  `- 简体名暂缺：${missingChineseNames} 个；未按英文或繁体音译猜名。\n` +
  `- 战斗属性字段缺失：${missingMetadata} 个。\n\n` +
  `## 字段约定\n\n` +
  `- 角色编号：如 C010，匹配卡面名中的 c010。造型后缀 _00/_01 不改变角色编号。\n` +
  `- 属性代码：保留 API 原值 Fire/Water/Wind/Electronic/Iron，另提供中文显示名。\n` +
  `- 爆裂阶段：保留 I/II/III/All。\n` +
  `- 武器类型：保留 AR/MG/RL/SG/SMG/SR 代码，并提供中文名。\n` +
  `- 防御攻击辅助型：保留 Defender/Attacker/Supporter 原值，并提供中文名。\n` +
  `- tags.corporation/burst/element/weapon/role/squad：由角色资料自动派生；爆裂 All 同时加入 I/II/III。\n` +
  `- tags.theme：按 development/data/nikke-theme-tags.json 中的角色编号维护兔女郎与泳装标签。\n` +
  `- 部队Logo文件、企业Logo文件：相对于小游戏根目录的本地文件路径；占位图或缺图时为空。\n\n` +
  `## 数据来源与更新\n\n` +
  `- 角色基础资料和部队关系：${inputPaths.api}/api/nikkes（生成时间：${now}）。公开接口说明：<https://github.com/leegunwoooo/nikke-api>。\n` +
  `- 简体译名：${inputPaths.namesZh}；辅以 ${inputPaths.metadata} 和 OpenCC 繁简转换。\n` +
  `- 部队图标和中文部队名：${inputPaths.squadMap}，仅使用非占位图标。\n` +
  `- 卡面文件：卡面图/。本次检查到 ${cardCodes.length} 个编号，其中未能匹配角色资料的卡面编号：${unmatchedArtworkCodes.length ? unmatchedArtworkCodes.join(', ') : '无'}。\n\n` +
  `需要重新抓取全量数据时，在小游戏根目录运行：\n\n` +
  `~~~powershell\npwsh -ExecutionPolicy Bypass -File development/scripts/update-role-mapping.ps1\n~~~\n\n` +
  `脚本在生成时联网读取一次角色表，随后写入本地 JSON/CSV/JS；游玩过程只读本地文件。若换电脑，请提供同结构的 character_names_zh.json、character-metadata.json，或在 JSON 中补上新译名。\n`;
await fs.writeFile(path.join(outputDir, '角色映射说明.md'), guide, 'utf8');

console.log(JSON.stringify({
  generatedAt: now,
  rosterRows: characters.length,
  currentCardIds: cardMatchCount,
  currentCardFiles: output.meta.cardArtworkFileCount,
  noCurrentCard: characters.length - cardMatchCount,
  logosMapped: mappedLogoCount,
  missingChineseNames,
  missingSquad,
  missingOrPlaceholderLogos: missingLogo,
  missingBattleMetadata: missingMetadata,
  unmatchedArtworkCodes,
  files: ['development/data/角色映射表.json', 'development/data/角色映射表.csv', 'development/data/角色映射说明.md'],
}, null, 2));
