import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../cards-css-study/foil-materials.js', import.meta.url), 'utf8');
let inserted;
const window = {
  NikkeCustomFoilPatterns: { foil_ghost_white: () => () => {} },
  NikkeHoloCards: { mulberry32: () => () => 0.5 },
};
const document = {
  createElement(tag) {
    if (tag === 'canvas') return {
      getContext: () => ({ scale() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} }),
      setAttribute() {}, remove() {},
    };
    assert.equal(tag, 'img');
    return {
      className: '', classList: { add() {} }, attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      addEventListener(name, listener) { this[name] = listener; },
      remove() { this.removed = true; },
    };
  },
};
const context = {
  window, document, MutationObserver: class { observe() {} disconnect() {} },
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
};
vm.runInNewContext(source, context);

function attachArtwork({ loaded = false, source = '' } = {}) {
  const events = new Map();
  const picture = { tagName: 'PICTURE', after(image) { inserted = image; } };
  const art = {
    parentElement: picture, className: 'nikke-artwork holo-card__image',
    complete: loaded, naturalWidth: loaded ? 590 : 0, currentSrc: source,
    src: 'https://example.test/card.webp',
    addEventListener(name, listener) { events.set(name, listener); },
    removeEventListener(name) { events.delete(name); },
  };
  const front = { append() {} };
  const root = {
    classList: { add() {} }, style: {}, isConnected: true,
    querySelector(selector) {
      return selector === '.holo-card__front' ? front
        : selector === 'img.holo-card__image' ? art : null;
    },
  };
  const card = { element: root, destroy() {} };
  const attached = window.NikkeFoilMaterials.attach(card, {
    effect: 'foil_ghost_white', seed: 7, visual: {}, addLabels: false,
  });
  return { art, events, attached, ghost: inserted };
}

const pending = attachArtwork();
assert.equal(pending.ghost.hidden, true);
assert.equal(pending.ghost.src, undefined);
assert.equal(pending.ghost.attributes['data-card-image'], undefined);
pending.art.complete = true;
pending.art.naturalWidth = 590;
pending.art.currentSrc = 'https://example.test/card.avif';
pending.events.get('load')();
assert.equal(pending.ghost.hidden, false);
assert.equal(pending.ghost.src, pending.art.currentSrc);
pending.events.get('error')();
assert.equal(pending.ghost.hidden, true);
pending.art.currentSrc = 'https://example.test/card.webp';
pending.events.get('load')();
assert.equal(pending.ghost.src, pending.art.currentSrc);
pending.attached.destroy();
assert.equal(pending.events.size, 0);
assert.equal(pending.ghost.removed, true);

const cached = attachArtwork({ loaded: true, source: 'https://example.test/cached.avif' });
assert.equal(cached.ghost.src, 'https://example.test/cached.avif');
assert.equal(cached.ghost.hidden, false);
cached.attached.destroy();
console.log('Verified ghost artwork follows selected AVIF or fallback WebP, including delayed loads.');
