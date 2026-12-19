import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { readRankedRules } from './ranked-sources.mjs';

export async function writeReviewLeaderboard(out) {
  const directory = path.join(out, 'server');
  await mkdir(directory);
  const files = ['leaderboards.mjs', 'rank-server.mjs', 'ranked-engine.mjs'];
  await Promise.all([
    ...files.map(file => copyFile(new URL(file, import.meta.url), path.join(directory, file))),
    writeFile(path.join(directory, 'game-rules.js'), readRankedRules(), 'utf8'),
  ]);
}
