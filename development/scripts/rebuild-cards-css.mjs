import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const devDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runtimeDir = path.resolve(devDir, '../prototype/vendor/cards-css-runtime');
const upstreamDir = path.resolve(process.argv[2] || path.join(devDir, 'vendor', 'cards-css'));
const upstreamRequire = createRequire(path.join(upstreamDir, 'package.json'));
const { build } = upstreamRequire('esbuild');
const common = { bundle: true, minify: true, legalComments: 'none', logLevel: 'silent' };

await Promise.all([
  build({
    ...common,
    entryPoints: [path.join(upstreamDir, 'src', 'index.ts')],
    format: 'iife',
    globalName: 'NikkeHoloCards',
    platform: 'browser',
    target: ['es2020'],
    outfile: path.join(runtimeDir, 'browser.js'),
  }),
  build({
    ...common,
    entryPoints: [path.join(upstreamDir, 'src', 'styles', 'index.css')],
    outfile: path.join(runtimeDir, 'browser.css'),
  }),
  fs.copyFile(path.join(upstreamDir, 'LICENSE'), path.join(runtimeDir, 'LICENSE')),
]);
