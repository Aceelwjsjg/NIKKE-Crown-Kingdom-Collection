import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

export function loadRankedEngine(root, rules) {
  const read = name => readFileSync(new URL(name, root), 'utf8');
  const engine = new Script([
    read('data/cards.js'), read('data/foils.js'), rules,
  ].join('\n'), { filename: 'ranked-engine.js' }).runInNewContext({
    window: {},
    document: { documentElement: { dataset: {} } },
    secureRandom: () => randomBytes(6).readUIntBE(0, 6) / 2 ** 48,
  });
  const directory = engine.directory();
  const version = 'cards-' + createHash('sha256').update(JSON.stringify(directory)).digest('hex').slice(0, 16);
  const catalog = Object.freeze({
    version,
    totalUids: directory.length,
    totalUr: directory.filter(([, tier]) => tier === 4).length,
    totalFoil: directory.filter(([, , isFoil]) => isFoil).length,
  });
  return {
    catalog,
    initialState: engine.initialState,
    scores: engine.scores,
    upgradeDiagonalShardUids: engine.upgradeDiagonalShardUids,
    applyAction(state, action, now) {
      return engine.applyAction(structuredClone(state), action, now);
    },
  };
}
