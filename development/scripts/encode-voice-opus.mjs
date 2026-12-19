import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const valueFor = name => {
  const index = args.indexOf(name);
  return index < 0 ? null : args[index + 1];
};
const sourceRootArg = valueFor('--source-root');
if (args.includes('--help') || !sourceRootArg) {
  console.log('用法: node development/scripts/encode-voice-opus.mjs --source-root <WAV目录> [--baseline-root <含voice目录的根目录>] [--jobs <并行数>] [--force]');
  if (!sourceRootArg) process.exitCode = 2;
  process.exit();
}

const sourceRoot = path.resolve(sourceRootArg);
const baselineRoot = path.resolve(valueFor('--baseline-root') ?? repoRoot);
const force = args.includes('--force');
const jobsArg = Number(valueFor('--jobs') ?? Math.min(8, cpus().length));
if (!Number.isInteger(jobsArg) || jobsArg < 1 || jobsArg > 32) throw new Error('--jobs 必须是 1 到 32 之间的整数。');

const cardsSource = await fs.readFile(path.join(repoRoot, 'prototype/data/cards.js'), 'utf8');
const context = { window: {} };
new Script(cardsSource, { filename: 'prototype/data/cards.js' }).runInNewContext(context);
const voiceRefs = [...new Set(Object.values(context.window.NIKKE_CARD_DATA?.voices ?? {}).flat())];
if (!voiceRefs.length) throw new Error('prototype/data/cards.js 中没有语音引用。');

const clips = voiceRefs.map(reference => {
  if (typeof reference !== 'string') throw new Error('语音引用格式无效。');
  const match = reference.match(/^voice\/(Gacha_Get|Party_Deploy)\/([A-Za-z0-9_-]+)\.(?:m4a|ogg)$/i);
  if (!match) throw new Error('不支持的语音路径：' + reference);
  const [, group, filename] = match;
  const stem = path.posix.join('voice', group, filename);
  return {
    reference,
    relative: stem + '.ogg',
    baseline: path.join(baselineRoot, stem + '.m4a'),
  };
});

const wavByStem = new Map();
async function indexWavs(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await indexWavs(file);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.wav')) {
      const key = path.parse(entry.name).name.toLowerCase();
      const matches = wavByStem.get(key) ?? [];
      matches.push(file);
      wavByStem.set(key, matches);
    }
  }
}
await indexWavs(sourceRoot);

const rootPrefix = repoRoot.endsWith(path.sep) ? repoRoot : repoRoot + path.sep;
const work = [];
for (const clip of clips) {
  const inputMatches = wavByStem.get(path.parse(clip.relative).name.toLowerCase()) ?? [];
  if (inputMatches.length !== 1) {
    throw new Error(`语音 ${clip.reference} 对应 ${inputMatches.length} 个 WAV，要求恰好一个。`);
  }
  const baseline = await fs.stat(clip.baseline).catch(() => null);
  if (!baseline?.isFile()) throw new Error('缺少现用 M4A 体积上限：' + clip.baseline);
  const output = path.resolve(repoRoot, clip.relative);
  if (!output.startsWith(rootPrefix)) throw new Error('输出路径超出项目目录：' + clip.relative);
  if (!force && await fs.stat(output).then(() => true, () => false)) {
    throw new Error('Ogg 已存在；若确认需要重编码，请添加 --force：' + clip.relative);
  }
  work.push({ ...clip, input: inputMatches[0], output, cap: baseline.size });
}

function runFfmpeg(input, output) {
  return new Promise((resolve, reject) => {
    const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
    const child = spawn(ffmpeg, [
      '-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', input,
      '-map_metadata', '-1', '-vn', '-ac', '1', '-ar', '48000',
      '-c:a', 'libopus', '-application', 'voip', '-vbr', 'on',
      '-compression_level', '10', '-b:a', '16k', '-f', 'ogg', output,
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.once('error', reject);
    child.once('close', code => code === 0
      ? resolve()
      : reject(new Error(`ffmpeg 退出码 ${code}: ${stderr.trim()}`)));
  });
}

let cursor = 0;
let totalBytes = 0;
const failures = [];
async function worker() {
  while (cursor < work.length) {
    const clip = work[cursor++];
    const temp = path.join(path.dirname(clip.output), `.${path.basename(clip.output)}.${process.pid}.tmp.ogg`);
    try {
      await fs.mkdir(path.dirname(clip.output), { recursive: true });
      await runFfmpeg(clip.input, temp);
      const encoded = await fs.stat(temp);
      if (encoded.size > clip.cap) throw new Error(`输出 ${encoded.size} B 超过现用文件上限 ${clip.cap} B。`);
      if (force) await fs.rm(clip.output, { force: true });
      await fs.rename(temp, clip.output);
      totalBytes += encoded.size;
    } catch (error) {
      await fs.rm(temp, { force: true }).catch(() => {});
      failures.push(`${clip.relative}: ${error.message}`);
    }
  }
}
await Promise.all(Array.from({ length: Math.min(jobsArg, work.length) }, worker));
if (failures.length) throw new Error(`完成 ${work.length - failures.length}/${work.length} 条；失败：\n${failures.join('\n')}`);
console.log(`已生成 ${work.length} 条 Ogg Opus 语音，合计 ${totalBytes} B（${(totalBytes / 1024 / 1024).toFixed(2)} MiB）。`);
