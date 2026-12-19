import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readdir, readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

// 把卡面目录里只有 WebP 的图片转成同名 AVIF，原始 WebP 保留不动。
// 用法：node development/scripts/convert-artwork-avif.mjs [--dirs 卡面图3,卡面图] [--quality 65] [--effort 6] [--force]
// 依赖 sharp：默认用本地 sharp，可用 SHARP_MODULE 指向任意 sharp 安装目录。
const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_MODULE ?? 'sharp');

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index < 0 ? fallback : args[index + 1];
};
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const directories = String(option('--dirs', '卡面图3,卡面图')).split(',').map(item => item.trim()).filter(Boolean);
const quality = Number(option('--quality', 65));
const effort = Number(option('--effort', 6));
const force = args.includes('--force');
const concurrency = Number(option('--jobs', 8));
if (!Number.isInteger(quality) || quality < 1 || quality > 100) throw new Error('--quality 必须是 1-100 的整数');
if (!Number.isInteger(effort) || effort < 0 || effort > 9) throw new Error('--effort 必须是 0-9 的整数');

async function* webpFiles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* webpFiles(file);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.webp')) yield file;
  }
}

const pending = [];
for (const name of directories) {
  const directory = path.join(repoRoot, name);
  for await (const file of webpFiles(directory)) {
    const target = file.replace(/\.webp$/i, '.avif');
    if (!force && await stat(target).then(() => true, () => false)) continue;
    pending.push({ file, target });
  }
}
console.log(`待转换 ${pending.length} 张 WebP（AVIF 质量 ${quality}、effort ${effort}、4:4:4）。`);

const report = [];
let done = 0;
async function convert({ file, target }) {
  const source = await sharp(file).metadata();
  const before = (await stat(file)).size;
  const buffer = await sharp(file)
    .avif({ quality, effort, chromaSubsampling: '4:4:4', lossless: false })
    .toBuffer();
  const result = await sharp(buffer).metadata();
  if (result.width !== source.width || result.height !== source.height) {
    throw new Error(`尺寸不一致：${file} ${source.width}x${source.height} → ${result.width}x${result.height}`);
  }
  if (Boolean(source.hasAlpha) !== Boolean(result.hasAlpha)) {
    throw new Error(`透明度丢失：${file} hasAlpha ${Boolean(source.hasAlpha)} → ${Boolean(result.hasAlpha)}`);
  }
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, buffer);
  const after = buffer.length;
  report.push({
    file: path.relative(repoRoot, file).replaceAll('\\', '/'),
    target: path.relative(repoRoot, target).replaceAll('\\', '/'),
    width: source.width,
    height: source.height,
    hasAlpha: Boolean(source.hasAlpha),
    webpBytes: before,
    avifBytes: after,
    saved: before - after,
  });
  done++;
  if (done % 50 === 0 || done === pending.length) console.log(`已完成 ${done}/${pending.length}`);
}

const queue = pending.slice();
async function worker() {
  while (queue.length) await convert(queue.shift());
}
await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, pending.length)) }, worker));

const totalBefore = report.reduce((sum, row) => sum + row.webpBytes, 0);
const totalAfter = report.reduce((sum, row) => sum + row.avifBytes, 0);
const grown = report.filter(row => row.avifBytes > row.webpBytes);
console.log(`WebP ${(totalBefore / 1024 / 1024).toFixed(2)} MB → AVIF ${(totalAfter / 1024 / 1024).toFixed(2)} MB，` +
  `节省 ${((totalBefore - totalAfter) / 1024 / 1024).toFixed(2)} MB（${((1 - totalAfter / totalBefore) * 100).toFixed(1)}%）。`);
if (grown.length) console.log(`有 ${grown.length} 张 AVIF 大于原 WebP（已在报告中列出）。`);

const localDate = new Date().toLocaleDateString('sv-SE');
const reportPath = path.join(repoRoot, 'outputs', 'avif-convert-' + localDate + '.json');
await mkdir(path.dirname(reportPath), { recursive: true });
await writeFile(reportPath, JSON.stringify({
  generatedAt: new Date().toISOString(),
  quality, effort, chromaSubsampling: '4:4:4',
  totalWebpBytes: totalBefore, totalAvifBytes: totalAfter, entries: report.sort((a, b) => b.saved - a.saved),
}, null, 2) + '\n');
console.log('报告：' + path.relative(repoRoot, reportPath));
