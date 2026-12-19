var developerRates;
let developerRateRevision = 0;

function developerPackWeights(lv) {
  const weights = levelWeights(lv);
  if (!developerRates) return weights;
  const commonShare = Math.max(0, 1 - developerRates.reduce((sum, share) => sum + share, 0));
  const nShare = weights[0] / (weights[0] + weights[1]);
  return [commonShare * nShare, commonShare * (1 - nShare), ...developerRates];
}

window.arkCardRateTool = Object.freeze({
  apply(percentages) {
    if (percentages !== null && (!Array.isArray(percentages) || percentages.length !== 3 ||
        !percentages.every(value => Number.isFinite(value) && value >= 0 && value <= 100) ||
        percentages.reduce((sum, value) => sum + value, 0) > 100 + 1e-10)) {
      throw new Error('Each rate must be from 0 to 100%. The combined rate must be 100% or less.');
    }
    developerRates = percentages?.map(value => value / 100) ?? null;
    developerRateRevision++;
  },
  odds(previous) {
    const { currentPack, level, urPity, pity, pitySR } = save;
    const key = validPackKey(currentPack) ? currentPack : 'base:1';
    const signature = JSON.stringify([key, level.lv, level.charge, urPity, pity, pitySR,
      isStarterSlot(key, 0), developerRateRevision]);
    if (signature === previous) return null;
    const count = packCards(key);
    return {
      signature,
      label: `${trIn('en',packKind(key).name) ?? key} · ${count} ${count === 1 ? 'card' : 'cards'} · Lv. ${level.lv}`,
      defaultRates: weightShares(levelWeights(level.lv)).slice(2).map(share => share * 100),
      slots: packSlotOdds(key),
    };
  },
});
