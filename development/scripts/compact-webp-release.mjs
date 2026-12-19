import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, stat, unlink, rename } from 'node:fs/promises';
import path from 'node:path';

// Re-encode only oversized WebP assets, keeping the original whenever the result is not smaller.
// Usage: node development/scripts/compact-webp-release.mjs <releaseDirectory> [--quality 86] [--min-bytes 80000]
const args = process.argv.slice(2);
const directory = args[0];
if (!directory) throw new Error('用法：node development/scripts/compact-webp-release.mjs <发布目录> [--quality 86] [--min-bytes 80000]');
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index < 0 ? fallback : Number(args[index + 1]);
};
const quality = option('--quality', 86);
const minBytes = option('--min-bytes', 80000);
const maxBytes = option('--max-bytes', Infinity);
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';
if (!Number.isInteger(quality) || quality < 1 || quality > 100) throw new Error('--quality 必须是 1-100 的整数');

async function* webpFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* webpFiles(file);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.webp')) yield file;
  }
}
function encode(source, target) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', source,
      '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', target], { windowsHide: true });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(Error('ffmpeg exited with ' + code + ': ' + source)));
  });
}

let total = 0, encoded = 0, replaced = 0, saved = 0;
for await (const file of webpFiles(directory)) {
  const info = await stat(file);
  total += info.size;
  if (info.size < minBytes || info.size >= maxBytes) continue;
  const temp = file + '.compact.webp';
  try {
    await encode(file, temp);
    const small = await stat(temp);
    encoded++;
    if (small.size < info.size * 0.98) {
      await unlink(file).catch(() => {});
      await rename(temp, file);
      replaced++;
      saved += info.size - small.size;
    } else {
      await unlink(temp);
    }
  } catch (error) {
    await unlink(temp).catch(() => {});
    console.warn('跳过 ' + file + '：' + error.message);
  }
}
if (!existsSync(directory)) throw new Error('目录不存在：' + directory);
console.log(`检查 ${(total / 1048576).toFixed(2)} MB WebP；重编码 ${encoded} 张，替换 ${replaced} 张，节省 ${(saved / 1048576).toFixed(2)} MB。`);
