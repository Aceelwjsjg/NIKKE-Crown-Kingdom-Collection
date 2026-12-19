import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const host = '127.0.0.1';
const reviewPage = await readFile(new URL('review-page.json', import.meta.url), 'utf8')
  .then(JSON.parse, error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
if (reviewPage !== null && (typeof reviewPage !== 'string' || !/^[^/\\:\x00-\x1f]+\.html$/i.test(reviewPage))) {
  throw new Error('The review package contains an invalid game page name.');
}
const workspace = await realpath(fileURLToPath(new URL(reviewPage ? '../../' : '../../../', import.meta.url)));
const gameRoot = reviewPage ? '' : 'prototype/';
const assetRoot = reviewPage ? 'assets/' : '';
const gamePage = reviewPage ?? `${gameRoot}皇冠王国典藏卡.html`;
const mainPath = gameRoot + 'main.js';
const gameUrl = '/' + gamePage.split('/').map(encodeURIComponent).join('/');
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.ogg': 'audio/ogg',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};
const runtimeFiles = new Set([
  'main.js', 'style.css', 'data/cards.js', 'data/foils.js',
  'vendor/cards-css-runtime/browser.css', 'vendor/cards-css-runtime/browser.js',
]);

function isGameFile(name) {
  if (name.split('/').some(part => !part || part === '.' || part === '..' || /[\\:\0]/.test(part))) return false;
  if (name.startsWith(gameRoot)) {
    const relative = name.slice(gameRoot.length);
    if (runtimeFiles.has(relative) || /^fonts\/[^/]+\.woff2?$/.test(relative) ||
        /^foil-runtime\/.+\.(?:css|js|png|jpg|svg|webp)$/.test(relative)) return true;
  }
  if (!name.startsWith(assetRoot)) return false;
  const relative = name.slice(assetRoot.length);
  return /^(?:卡面图|卡面图2)\/[^/]+\.(?:webp|avif)$/.test(relative) ||
    /^立绘卡面处理\/高清\/portrait_c\d{3,4}(?:_\d{2})?\.webp$/.test(relative) ||
    /^卡面图3\/c\d{3,4}(?:_\d{2})?\.webp$/i.test(relative) ||
    /^logo\/(?:(?:native\/(?:element|manufacturer)\/[^/]+|nikke-squad-icons\/[^/]+|sim_100[27])\.png|crown_voucher\.svg)$/.test(relative) ||
    !reviewPage && /^voice\/(?:Gacha_Get|Party_Deploy)\/[\w-]+\.ogg$/.test(relative);
}

const [panel, main, bridge, markup] = await Promise.all([
  readFile(new URL('index.html', import.meta.url), 'utf8'),
  readFile(path.join(workspace, mainPath), 'utf8'),
  readFile(new URL('bridge.js', import.meta.url), 'utf8'),
  readFile(path.join(workspace, gamePage), 'utf8'),
]);

// Apply the override only to the copy of the game served by this tool.
const drawWeights = 'pityWeights(levelWeights(lv))';
const closing = /\r?\n\}\)\(\);\s*$/;
if (main.split(drawWeights).length !== 2 || !closing.test(main)) {
  throw new Error('The Card Drop Rate Tool could not locate the pack draw rules. Use the tool and game from the same build.');
}
const patchedMain = main.replace(drawWeights, 'pityWeights(developerPackWeights(lv))')
  .replace(closing, () => `\n${bridge}\n})();\n`);
new Script(patchedMain, { filename: 'developer-pack-main.js' });
const generated = new Map([
  ['', Buffer.from(panel.replace('src="__GAME_PAGE__"', `src="${gameUrl}"`))],
  [mainPath, Buffer.from(patchedMain)],
  [gamePage, Buffer.from(markup.replace(/\sdata-ranked-api="[^"]*"/, ''))],
]);

const server = createServer(async (request, response) => {
  try {
    const authority = `${host}:${server.address().port}`;
    if (request.headers.host !== authority) return response.writeHead(403).end();
    if (request.method !== 'GET' && request.method !== 'HEAD') return response.writeHead(405).end();
    const url = new URL(request.url, `http://${authority}`);
    const name = decodeURIComponent(url.pathname.slice(1));
    if (name === 'favicon.ico') return response.writeHead(204).end();
    const body = generated.get(name);
    const headers = {
      'Content-Type': contentTypes[path.extname(name || 'index.html')],
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'X-Frame-Options': 'SAMEORIGIN',
    };
    if (body) {
      return response.writeHead(200, { ...headers, 'Content-Length': body.length })
        .end(request.method === 'HEAD' ? undefined : body);
    }
    if (!isGameFile(name)) return response.writeHead(404).end();
    const file = await realpath(path.join(workspace, name));
    if (!isGameFile(path.relative(workspace, file).split(path.sep).join('/'))) return response.writeHead(404).end();
    const info = await stat(file);
    if (!info.isFile()) return response.writeHead(404).end();
    response.writeHead(200, { ...headers, 'Content-Length': info.size });
    if (request.method === 'HEAD') return response.end();
    await pipeline(createReadStream(file), response);
  } catch (error) {
    if (response.headersSent || response.destroyed) return;
    const status = error instanceof URIError ? 400 : ['ENOENT', 'ENOTDIR'].includes(error.code) ? 404 : 500;
    if (status === 500) console.error(error);
    response.writeHead(status).end();
  }
});

server.listen(0, host, () => {
  const url = `http://${host}:${server.address().port}/`;
  console.log(url);
  console.log('Close this window to stop the Card Drop Rate Tool.');
  if (process.argv.includes('--no-open')) return;
  const [program, args] = process.platform === 'win32'
    ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]];
  const browser = spawn(program, args, { stdio: 'ignore', windowsHide: true });
  browser.on('error', () => console.log('Copy the address above into your browser.'));
  browser.unref();
});
