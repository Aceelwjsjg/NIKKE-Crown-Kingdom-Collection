(() => {
  const storeKey = 'nikke-card-archive-v3';
  const cardData = window.NIKKE_CARD_DATA;
  const foilConfig = window.NIKKE_CARD_FOIL_CONFIG;

  const page = decodeURIComponent(location.pathname);
  if (location.protocol !== 'file:' ||
      !page.endsWith('/prototype/方舟卡册.html')) {
    throw new Error('Open prototype/方舟卡册.html before running this script.');
  }
  if (!cardData || !foilConfig?.effects) {
    throw new Error('The game card data is not loaded. Reload the game and try again.');
  }

  const characters = (cardData.characters || []).filter(row =>
    row.artwork?.hasLocalArtwork && row.artwork.files?.length,
  );
  const characterArtworkIds = characters.flatMap(row => row.artwork.files.map(file =>
    file.match(/_(c\d{3}_\d{2})\.webp$/i)?.[1]?.toUpperCase() ?? file,
  ));
  const illustrationArtworkIds = (cardData.illustrations || []).map(row => row.characterCode);
  const characterFinishCodes = foilConfig.effects.filter(effect => effect.inGame).map(effect => effect.code);
  const cgFinishCodes = (foilConfig.cgEffects || []).map(effect => effect.code);
  const keys = [...new Set([
    ...characterArtworkIds.flatMap(artworkId =>
      characterFinishCodes.map(finishCode => JSON.stringify([artworkId, finishCode])),
    ),
    ...illustrationArtworkIds.flatMap(artworkId =>
      cgFinishCodes.map(finishCode => JSON.stringify([artworkId, finishCode])),
    ),
  ])];

  if (characterArtworkIds.length !== 188 || illustrationArtworkIds.length !== 157 ||
      characterFinishCodes.length !== 27 || cgFinishCodes.length !== 4 || keys.length !== 5704) {
    throw new Error(`Unexpected card data: ${characterArtworkIds.length}+${illustrationArtworkIds.length} artworks, ${characterFinishCodes.length}/${cgFinishCodes.length} finishes, ${keys.length} UIDs.`);
  }

  const oldRaw = localStorage.getItem(storeKey);
  if (!oldRaw) throw new Error('No existing game save was found.');
  const oldSave = JSON.parse(oldRaw);
  if (!oldSave || typeof oldSave !== 'object' || Array.isArray(oldSave)) {
    throw new Error('The current save could not be read.');
  }

  const keySet = new Set(keys);
  if (oldSave.keys?.length === keys.length && keys.every(key => oldSave.keys.includes(key))) {
    console.info('The current save already contains all 5,704 card and foil UIDs.');
    return;
  }

  const backupKey = `${storeKey}.backup.full-deck.${new Date().toISOString().replace(/[:.]/g, '-')}`;
  if (localStorage.getItem(backupKey) !== null) throw new Error('A backup with this name already exists.');
  localStorage.setItem(backupKey, oldRaw);

  const nextSave = {
    ...oldSave,
    keys,
    favorites: (oldSave.favorites || []).filter(key => keySet.has(key)),
  };
  localStorage.setItem(storeKey, JSON.stringify(nextSave));

  const written = JSON.parse(localStorage.getItem(storeKey));
  if (written.keys.length !== keys.length || !keys.every(key => written.keys.includes(key))) {
    localStorage.setItem(storeKey, oldRaw);
    throw new Error('Save verification failed. The original save was restored.');
  }

  console.info(`Full research collection saved: ${written.keys.length} card and foil UIDs. Backup key: ${backupKey}`);
  setTimeout(() => location.reload(), 500);
})();
