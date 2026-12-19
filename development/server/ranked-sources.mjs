import { readFileSync } from 'node:fs';

const rules = [
  '../src/sections/02-card-model.js',
  '../src/sections/03-card-catalog.js',
  '../src/sections/04-pack-definitions-and-draw.js',
  '../src/sections/04-economy-rules.js',
  './ranked-actions.js',
];

export function readRankedRules() {
  return rules.map(file => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n');
}
