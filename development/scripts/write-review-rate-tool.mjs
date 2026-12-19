import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export async function writeReviewRateTool(out, reviewPage) {
  if (typeof reviewPage !== 'string' || !/^[^/\\:\x00-\x1f]+\.html$/i.test(reviewPage)) {
    throw new Error('Pass the HTML filename at the root of the review package.');
  }
  const toolDir = path.join(out, 'tools', 'card-rate-tool');
  const source = new URL('../tools/card-rate-tool/', import.meta.url);
  const launcher = 'Card Drop Rate Tool.cmd';
  await mkdir(toolDir, { recursive: true });
  await Promise.all([
    ...['server.mjs', 'index.html', 'bridge.js'].map(file => copyFile(new URL(file, source), path.join(toolDir, file))),
    copyFile(new URL('../' + launcher, import.meta.url), path.join(out, launcher)),
    writeFile(path.join(toolDir, 'review-page.json'), JSON.stringify(reviewPage) + '\n', 'utf8'),
  ]);
}
