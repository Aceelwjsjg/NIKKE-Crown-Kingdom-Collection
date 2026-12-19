import { loadRankedEngine } from './ranked-engine.mjs';
import { readRankedRules } from './ranked-sources.mjs';

const gameRoot = new URL('../../prototype/', import.meta.url);
const engine = loadRankedEngine(gameRoot, readRankedRules());
export const { applyAction, catalog, initialState, scores, upgradeDiagonalShardUids } = engine;
