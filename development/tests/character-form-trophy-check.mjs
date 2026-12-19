import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const section = name => read('development/src/sections/' + name + '.js');

function game(changes = '') {
  return vm.runInNewContext([
    read('prototype/data/cards.js'),
    read('prototype/data/foils.js'),
    changes,
    section('02-card-model').replace(/^\(\(\)=>\{\s*/, ''),
    section('03-card-catalog'),
    section('04-pack-definitions-and-draw'),
    section('04-economy-rules'),
    `let save;
    const loadCollectedPerson=key=>cardByUid.get(key);
    ({cardByUid, getStats: keys=>{save={keys};return trophyStats();}});`,
  ].join('\n'), { window: {}, document: { documentElement: { dataset: {} } } });
}

const key = (artwork, finish = 'foil_flat') => JSON.stringify([artwork, finish]);
const original = game();
const baseBurst = key('C016_00');
const basePortrait = key('PORTRAIT_C016');
const alternate = key('PORTRAIT_C016_01');
const third = key('PORTRAIT_C016_02');
const unbound = key('PORTRAIT_C016_03');
const other = key('PORTRAIT_C013');
for (const value of [baseBurst, basePortrait, alternate, third, unbound, other]) {
  assert.ok(original.cardByUid.has(value), value);
}

// Distinct foil/portrait presentations of the same form cannot stand in for a missing form.
assert.equal(original.getStats([baseBurst, basePortrait, alternate]).nikkeVariantSets, 0);
assert.equal(original.getStats([baseBurst, basePortrait, alternate, unbound, other]).nikkeVariantSets, 0);
assert.equal(original.getStats([basePortrait, alternate, third]).nikkeVariantSets, 1);
assert.equal(original.getStats([baseBurst, key('C016_00', 'foil_silver_text'), alternate, third]).nikkeVariantSets, 1);

// A retired burst is omitted from the currently collectable form requirement.
const retired = game(`window.NIKKE_CARD_DATA.retiredArtworkIds.push('C016_02');`);
assert.equal(retired.getStats([baseBurst, basePortrait, third]).nikkeVariantSets, 0);
assert.equal(retired.getStats([baseBurst, alternate]).nikkeVariantSets, 1);
console.log('Verified character form trophies count bound portraits and burst forms once, preserve old UIDs, and ignore retired requirements.');
