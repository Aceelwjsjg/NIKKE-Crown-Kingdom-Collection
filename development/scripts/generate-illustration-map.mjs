import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const devDir = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(devDir, '..');
const dataDir = path.join(devDir, 'data');
const mappingPath = path.join(dataDir, '插画卡面映射表.csv');
const artworkDir = path.join(repoRoot, '卡面图2');
const backupDir = 'archive/01-备份/_backup/card-art-2-originals-2026-12-03';
const backupCompressionPath = path.join(repoRoot, backupDir, 'compression.json');

const columns = ['编号', '备份原图文件名', '当前文件名', '后续目标文件名', '游戏显示名称', '企业类型', '默认稀有度', '原图备份路径'];
const poolTiersColumn = '卡池档位';
const rarityTier = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };
const poolTiers = Object.keys(rarityTier);

function csvCell(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

function parseCsv(source) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === '') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\r' || char === '\n') {
      row.push(field); field = '';
      if (row.some(value => value !== '')) rows.push(row);
      row = [];
      if (char === '\r' && source[i + 1] === '\n') i++;
    } else field += char;
  }
  if (field !== '' || row.length) {
    row.push(field);
    if (row.some(value => value !== '')) rows.push(row);
  }
  return rows;
}

async function initializeMapping() {
  try {
    await fs.access(mappingPath);
    throw new Error(`映射表已存在，不覆盖用户编辑：${mappingPath}`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const backup = JSON.parse(await fs.readFile(backupCompressionPath, 'utf8'));
  const outputs = [...(backup.outputs ?? [])].sort((a, b) => a.output.localeCompare(b.output, 'en'));
  if (!outputs.length) throw new Error(`原图备份清单中没有卡面记录：${backupCompressionPath}`);
  const activeFiles = new Set((await fs.readdir(artworkDir)).map(name => name.toLowerCase()));
  const records = outputs.map((item, index) => [
    `ILLUSTRATION_${String(index + 1).padStart(3, '0')}`,
    item.source,
    item.output,
    '',
    '插画',
    '插画',
    'SR',
    `${backupDir}/${item.source}`,
    poolTiers.filter(tier => rarityTier[tier] >= rarityTier.SR).join('/'),
  ]).filter(([, , filename]) => activeFiles.has(filename.toLowerCase()));
  const csv = `\uFEFF${[[...columns, poolTiersColumn], ...records].map(row => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
  await fs.writeFile(mappingPath, csv, 'utf8');
}

export async function readIllustrations({ artworkDirectory = artworkDir, preferWebp = false } = {}) {
  let bytes;
  try {
    bytes = await fs.readFile(mappingPath);
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`找不到映射表。首次生成请运行：node development/scripts/generate-illustration-map.mjs --init`);
    throw error;
  }
  let csv;
  try {
    csv = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // Excel on Windows can save Chinese CSV files using the system code page.
    csv = new TextDecoder('gb18030', { fatal: true }).decode(bytes);
  }
  const table = parseCsv(csv);
  const header = table.shift() ?? [];
  if (columns.some(column => !header.includes(column))) throw new Error(`映射表列名不完整，必须包含：${columns.join('、')}`);
  const records = table.map(values => Object.fromEntries(header.map((key, index) => [key, values[index] ?? ''])));
  const ids = new Set(), currentNames = new Set(), targetNames = new Set();
  const directoryNames = await fs.readdir(artworkDirectory);
  const directoryByName = new Map(directoryNames.map(name => [name.toLowerCase(), name]));
  const mappedStems = new Set();
  const cards = [];
  for (const record of records) {
    const id = record['编号'].trim();
    const currentName = record['当前文件名'].trim();
    const name = record['游戏显示名称'].trim() || '插画';
    const corporationName = record['企业类型'].trim() || '插画';
    const rarity = record['默认稀有度'].trim().toUpperCase() || 'SR';
    const configuredTiers = record[poolTiersColumn]?.trim();
    const allowedTierNames = configuredTiers
      ? configuredTiers.split('/').map(tier => tier.trim().toUpperCase())
      : poolTiers.filter(tier => rarityTier[tier] >= rarityTier[rarity]);
    const renameTarget = record['后续目标文件名'].trim();
    if (!/^ILLUSTRATION_\d{3,}$/.test(id) || !currentName) throw new Error(`映射行缺少有效的卡面编号或文件名：${JSON.stringify(record)}`);
    if (path.basename(currentName) !== currentName || currentName.includes('/') || currentName.includes('\\')) throw new Error(`当前文件名必须是单个文件名：${currentName}`);
    const extension = path.extname(currentName).toLowerCase();
    if (!['.avif', '.webp'].includes(extension)) throw new Error(`当前卡面必须是 AVIF 或 WebP 文件：${currentName}`);
    if (!rarityTier.hasOwnProperty(rarity)) throw new Error(`不支持的默认稀有度 ${rarity}：${id}`);
    if (!allowedTierNames.length ||
        new Set(allowedTierNames).size !== allowedTierNames.length ||
        allowedTierNames.some(tier => !Object.hasOwn(rarityTier, tier) || rarityTier[tier] < rarityTier[rarity])) {
      throw new Error(`卡池档位无效或低于默认稀有度 ${rarity}：${id}`);
    }
    if (ids.has(id)) throw new Error(`映射编号重复：${id}`);
    if (currentNames.has(currentName.toLowerCase())) throw new Error(`当前文件名重复：${currentName}`);
    if (renameTarget) {
      if (path.basename(renameTarget) !== renameTarget || renameTarget.includes('/') || renameTarget.includes('\\')) throw new Error(`后续目标文件名必须是单个文件名：${renameTarget}`);
      if (targetNames.has(renameTarget.toLowerCase())) throw new Error(`后续目标文件名重复：${renameTarget}`);
      targetNames.add(renameTarget.toLowerCase());
    }
    ids.add(id);
    currentNames.add(currentName.toLowerCase());
    const stem = path.parse(currentName).name.toLowerCase();
    if (mappedStems.has(stem)) throw new Error(`同一插画文件被多个编号引用：${currentName}`);
    mappedStems.add(stem);
    // 移动端 WebView 对 AVIF 解码不稳定，卡面统一优先 WebP。
    const activeName = directoryByName.get(stem + '.webp') ?? directoryByName.get(stem + '.avif');
    cards.push({
      characterCode: id,
      originalFileName: record['备份原图文件名'].trim(),
      renameTarget: renameTarget || null,
      name,
      nameZhCN: name,
      nameEn: null,
      isIllustration: true,
      hideCornerBadges: true,
      rarity,
      baseTier: rarityTier[rarity],
      allowedTiers: allowedTierNames.map(tier => rarityTier[tier]),
      squad: null,
      corporation: { code: 'ILLUSTRATION', nameZhCN: corporationName, logoFile: null },
      element: null,
      burst: null,
      weapon: null,
      role: null,
      retiredMissing: !activeName,
      artwork: { hasLocalArtwork: Boolean(activeName), files: [activeName ? `卡面图2/${activeName}` : ''] },
      tags: { corporation: ['ILLUSTRATION'], burst: [], element: [], weapon: [], role: [], squad: [], theme: [] },
    });
  }

  const unmappedFiles = directoryNames.filter(name =>
    ['.avif', '.webp'].includes(path.extname(name).toLowerCase()) &&
    !mappedStems.has(path.parse(name).name.toLowerCase())
  );
  if (unmappedFiles.length) {
    throw new Error(`卡面与映射表不一致：未映射 ${unmappedFiles.length} 个文件。`);
  }
  return cards;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--init')) await initializeMapping();
  const cards = await readIllustrations();
  const retiredCount = cards.filter(card => card.retiredMissing).length;
  console.log(`已核对 ${cards.length - retiredCount} 张现存插画，保留 ${retiredCount} 张缺图的历史编号。`);
}
