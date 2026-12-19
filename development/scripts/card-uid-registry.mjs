const cardKey = ([artwork, finish]) => JSON.stringify([artwork, finish]);

function formerDisplayNumber(pair) {
  const key = cardKey(pair);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  return (hash >>> 0) % 1_000_000;
}

export function registerCardNumbers(pairs, numbers) {
  const registered = new Map();
  const used = new Set();
  for (const [artwork, finishes] of Object.entries(numbers)) {
    for (const [finish, number] of Object.entries(finishes)) {
      if (!Number.isSafeInteger(number) || number < 0 || used.has(number)) {
        throw new Error(`卡面 UID 无效或重复 ${artwork} / ${finish} / ${number}`);
      }
      used.add(number);
      registered.set(cardKey([artwork, finish]), number);
    }
  }
  const ordered = [...pairs].sort((left, right) => cardKey(left).localeCompare(cardKey(right), 'en'));
  const currentKeys = new Set(ordered.map(cardKey));
  if (currentKeys.size !== ordered.length) throw new Error('卡面和特效组合重复。');
  for (const key of registered.keys()) {
    if (!currentKeys.has(key)) throw new Error(`已登记 UID 缺少原卡面或特效 ${key}，请标记退役并保留原编号。`);
  }
  const missing = ordered.filter(pair => !registered.has(cardKey(pair)));
  const add = (pair, number) => {
    used.add(number);
    registered.set(cardKey(pair), number);
    const [artwork, finish] = pair;
    (numbers[artwork] ??= {})[finish] = number;
  };
  if (used.size === 0) {
    // Bootstrap the registry by keeping previous display numbers wherever possible.
    for (const pair of missing) {
      const preferred = formerDisplayNumber(pair);
      if (!used.has(preferred)) add(pair, preferred);
    }
  }
  let next = 1;
  for (const pair of missing) {
    if (registered.has(cardKey(pair))) continue;
    while (used.has(next)) next++;
    add(pair, next++);
  }
  return missing.length;
}

export function formatCardUidRegistry({ retiredArtworkIds, reservedArtworkIds, numbers }) {
  const rows = Object.entries(numbers).sort(([left], [right]) => left.localeCompare(right, 'en'));
  const lines = rows.map(([artwork, finishes]) => `    ${JSON.stringify(artwork)}: ${JSON.stringify(finishes)}`);
  return `{
  "retiredArtworkIds": ${JSON.stringify(retiredArtworkIds)},
  "reservedArtworkIds": ${JSON.stringify(reservedArtworkIds)},
  "numbers": {
${lines.join(',\n')}
  }
}\n`;
}
