// inventory.js — 8 slots, select-then-use. Items are data; the use table is the only
// place that decides what fits what (the rusty key fits nothing: it is the red herring).

import { INVENTORY_SLOTS } from '../core/state.js';

export const ITEMS = {
  cabinetKey: { name: 'Cabinet key', kind: 'key', blurb: 'A brass key, stamped with a bell.' },
  tornNote: { name: 'Torn note', kind: 'readable', blurb: 'Keeper Ansel\'s handwriting.' },
  signalCard: { name: 'Signal card', kind: 'readable', blurb: 'The Halden Light flash pattern.' },
  rustyKey: { name: 'Rusty key', kind: 'key', blurb: 'Heavy, pitted, and oddly warm.' },
  matches: { name: 'Matches', kind: 'tool', blurb: 'Ansel\'s storm matches, kept dry.' },
  oilCan: { name: 'Oil can', kind: 'tool', blurb: 'Lamp oil. Click the lamp or the pedestal.' },
};

// itemId + hotspotId -> outcome code the caller turns into feedback.
const USE_TABLE = {
  'cabinetKey:hornBox': 'unlock-horn-cover',
  'oilCan:lamp': 'refill-lamp',
  'oilCan:rings': 'oil-beacon',
  'matches:rings': 'light-beacon',
};

export function takeItem(state, itemId) {
  if (state.inventory.includes(itemId)) return false;
  if (state.inventory.length >= INVENTORY_SLOTS) return false;
  state.inventory.push(itemId);
  return true;
}

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

export function useItemOn(state, itemId, hotspotId) {
  const outcome = USE_TABLE[`${itemId}:${hotspotId}`];
  if (outcome) return outcome;
  if (itemId === 'rustyKey') return 'fits-nothing';
  return 'no-use';
}
