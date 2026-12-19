import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../../', import.meta.url));
const scripts = path.join(root, 'development', 'scripts');
const fixture = path.join(scripts, '.retired-burst-fixture-' + randomUUID() + '.mjs');
const scratch = await mkdtemp(path.join(os.tmpdir(), 'ark-retired-burst-'));
const output = path.join(scratch, 'release');
const original = await readFile(path.join(scripts, 'build-main.mjs'), 'utf8');
const lookup = "const currentBurstFiles = await fs.readdir(path.join(repoRoot, '卡面图'));";
assert.equal(original.split(lookup).length, 2, 'burst listing is present exactly once');
const simulated = original.replace(lookup,
  lookup + "\nconst removedForCheck = /^(?:burst_c010_00|burst_c610_00)\\.(?:avif|webp)$/i;\n" +
  "for (let i = currentBurstFiles.length - 1; i >= 0; i--) if (removedForCheck.test(currentBurstFiles[i])) currentBurstFiles.splice(i, 1);");

try {
  await writeFile(fixture, simulated, { flag: 'wx' });
  const processResult = spawnSync(process.execPath, [fixture, '--avif-only', '--release', output], {
    cwd: root, encoding: 'utf8', maxBuffer: 2_000_000,
  });
  assert.equal(processResult.status, 0, processResult.stderr || processResult.stdout);
  const dataScript = await readFile(path.join(output, 'data', 'cards.js'), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(dataScript, context);
  const data = context.window.NIKKE_CARD_DATA;
  const registry = JSON.parse(await readFile(path.join(root, 'development/data/card-uid-registry.json'), 'utf8'));
  for (const id of ['C010_00', 'C610_00']) {
    const row = data.characters.find(character => character.characterCode === id.slice(0, -3));
    assert.ok(row.artwork.missingIds.includes(id), id);
    assert.ok(data.retiredArtworkIds.includes(id), id);
    assert.equal(data.publicUids[id].foil_flat, registry.numbers[id].foil_flat, id);
    assert.ok(!row.artwork.files.some(file => file.includes(id.toLowerCase()) &&
      !row.artwork.missingIds.includes(id)), id);
    assert.ok(row.portraitArtwork.files.some(art => art.category === 'other' && art.file), id);
  }
  const runtime = await readFile(path.join(output, 'main.js'), 'utf8');
  assert.match(runtime, /missingIds/);
  const readSection = async name => readFile(path.join(root, 'development/src/sections', name), 'utf8');
  const [foils, model, catalog, pools, economy] = await Promise.all([
    readFile(path.join(output, 'data/foils.js'), 'utf8'),
    readSection('02-card-model.js'), readSection('03-card-catalog.js'),
    readSection('04-pack-definitions-and-draw.js'), readSection('04-economy-rules.js'),
  ]);
  const game = vm.runInNewContext([
    dataScript, foils, model.replace(/^\(\(\)=>\{\s*/, ''), catalog, pools, economy,
    'let save;({cardByUid, artworkById, variantPoolWeights});',
  ].join('\n'), {window: {}, document: {documentElement: {dataset: {}}}});
  for (const id of ['C010_00', 'C610_00']) {
    const key = JSON.stringify([id, 'foil_flat']);
    assert.ok(game.cardByUid.has(key), key);
    assert.equal(game.cardByUid.get(key).publicUid, registry.numbers[id].foil_flat);
    assert.equal(game.artworkById.get(id).file, '');
    for (let tier = 0; tier < 5; tier++) {
      for (const [, { group }] of game.variantPoolWeights({poolKey: 'base'}, tier)) {
        assert.ok(group.entries.every(entry => entry.card.artworkId !== id), id);
      }
    }
  }
  console.log('Verified missing mapped and newly added burst cards preserve UIDs and retire from the pool.');
} finally {
  await rm(fixture, { force: true });
  if (path.dirname(scratch) === path.resolve(os.tmpdir()) && path.basename(scratch).startsWith('ark-retired-burst-')) {
    await rm(scratch, { recursive: true, force: true });
  }
}
