#!/usr/bin/env node
/**
 * 守护脚本：防止 prototype/main.js 被旧版本静默覆盖。
 *
 * 背景：main.js 是由 development/scripts/build-main.mjs 从
 * development/src/sections/*.js 拼接生成的。历史上几次「图鉴/展馆修复
 * 莫名消失」都是因为改动只落在 main.js，而分区源码没跟上，一旦重跑
 * 构建（或用卡牌工作台重新生成）就会被整份覆盖。
 *
 * 所以这里检查两层：
 *   1. main.js 本身带有关键修复（防止有人直接 checkout 旧版）
 *   2. 源分区与 main.js 一致（防止下一次构建把修复抹掉）
 *
 * 用法：node tools/guard-main.mjs
 * 退出码 0 表示关键修复都在；1 表示有缺失，禁止提交。
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'prototype', 'main.js');
const src = readFileSync(file, 'utf8');
const section = name => readFileSync(join(root, 'development', 'src', 'sections', name), 'utf8');

const checks = [
  { name: '图鉴：隐藏/退役闪箔只跳过款式、仍登记卡面', re: /retiredOrHidden/ },
  { name: '图鉴：跳过前先把卡面塞进 binderCollection', re: /binderCollection\.set\(hiddenArt\.id/ },
  { name: '图鉴：闪箔槽位把 retiredFinishes 也算作不可见', re: /const hidden=new Set\(\[\.\.\.\(art\.hiddenFinishes\|\|\[\]\),\.\.\.\(art\.retiredFinishes\|\|\[\]\)\]\)/ },
  { name: '图鉴：无图且 retired 的卡面不进分母', re: /NIKKE_ARTWORKS\.filter\(art=>art\.file\|\|!art\.retired\)/ },
  { name: '展馆：隐藏珍宝多层浮雕（getHiddenMedalLayers）', re: /function getHiddenMedalLayers\(/ },
  { name: '展馆：奖杯/盾徽六种形制货架', re: /\['corp','荣誉奖杯','企业'\]/ },
  { name: '展馆：图鉴满集棱镜皇冠', re: /album-prism-fx/ },
  { name: '语音波形：只读进度条组件', re: /function syncCardVoiceWave\(/ },
];

// 分区源码层面的同名标记：构建后仍然存在，才不会在下次构建时丢失。
const sourceChecks = [
  { name: '源分区 09-album.js：图鉴退役款修复', text: section('09-album.js'), re: /retiredOrHidden/ },
  { name: '源分区 09-album.js：图鉴分母过滤', text: section('09-album.js'), re: /NIKKE_ARTWORKS\.filter\(art=>art\.file\|\|!art\.retired\)/ },
  { name: '源分区 07-card-interface.js：语音波形组件', text: section('07-card-interface.js'), re: /function syncCardVoiceWave\(/ },
  { name: '源分区 06-visual-effects.js：翻牌演出同步波形', text: section('06-visual-effects.js'), re: /syncCardVoiceWave\(\);/ },
  { name: '源分区 11-medal-art.js：多层浮雕勋章', text: section('11-medal-art.js'), re: /function goddessMedalLayers\(/ },
  { name: '源分区 11-trophies-and-startup.js：棱镜皇冠与盾徽去重', text: section('11-trophies-and-startup.js'), re: /album-prism-fx[\s\S]*squadMap\.delete\('Goddess'\)|squadMap\.delete\('Goddess'\)[\s\S]*album-prism-fx/ },
];

const missing = checks.filter(c => !c.re.test(src));
const missingSource = sourceChecks.filter(c => !c.re.test(c.text));
// 修复版约 939 KB；被覆盖的旧版在 904 KB 上下。
const minBytes = 910 * 1024;
const sizeOk = Buffer.byteLength(src) >= minBytes;

for (const c of checks) console.log(`${c.re.test(src) ? 'OK  ' : 'MISS'}  ${c.name}`);
for (const c of sourceChecks) console.log(`${c.re.test(c.text) ? 'OK  ' : 'MISS'}  ${c.name}`);
console.log(`${sizeOk ? 'OK  ' : 'MISS'}  main.js 体积 ≥ ${minBytes} 字节（当前 ${Buffer.byteLength(src)}）`);

// 第三层：真正跑一遍构建的 --check，确认源分区拼出来就是现在这份 main.js。
const build = spawnSync(process.execPath, [join(root, 'development', 'scripts', 'build-main.mjs'), '--check'], {
  cwd: join(root, 'development'),
  encoding: 'utf8',
});
const buildOk = build.status === 0;
console.log(`${buildOk ? 'OK  ' : 'MISS'}  源分区重建结果与 main.js 一致（build-main.mjs --check）`);
if (!buildOk) {
  const msg = (build.stderr || build.stdout || '').trim().split('\n').slice(-3).join('\n');
  if (msg) console.log('      ' + msg.replace(/\n/g, '\n      '));
}

if (missing.length || missingSource.length || !sizeOk || !buildOk) {
  console.error('\n[guard-main] 检测到 main.js 疑似回退，或源分区没跟上，禁止提交。');
  if (missing.length || !sizeOk) {
    console.error('  · main.js 本身缺修复：git checkout <正确的提交> -- prototype/main.js');
  }
  if (missingSource.length || !buildOk) {
    console.error('  · 源分区缺修复：把改动补进 development/src/sections/*.js，然后 node development/scripts/build-main.mjs');
  }
  console.error('  · 注意：不要只改 prototype/main.js，否则下次构建会被整份覆盖。');
  process.exit(1);
}
console.log('\n[guard-main] main.js 关键修复齐全，源分区与产物一致。');
