// deckFormat.js - the JSON format of a deck file, used by the deck library (data/decks/*.json):
// { "name": "...", "description": "...", "cards": [{ "front": "...", "back": "..." }] }
// Pure functions: no DOM, no storage, unit-tested in tests/deckFormat.test.js.
import { createDeck, createCard } from './models.js';

/**
 * Validates deck JSON and returns clean { name, description, cards }. The input is treated as untrusted:
 * every field is type-checked and trimmed, and a readable Error explains the first problem found.
 */
export function parseDeckJson(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Deck file must be a JSON object');
  }
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  if (!name) throw new Error('Deck needs a "name"');
  const description = typeof data.description === 'string' ? data.description.trim() : '';
  if (!Array.isArray(data.cards) || data.cards.length === 0) {
    throw new Error('Deck needs a non-empty "cards" array');
  }
  const cards = data.cards.map((card, index) => {
    const front = typeof card?.front === 'string' ? card.front.trim() : '';
    const back = typeof card?.back === 'string' ? card.back.trim() : '';
    if (!front || !back) throw new Error(`Card ${index + 1} needs both "front" and "back"`);
    return { front, back };
  });
  return { name, description, cards };
}

/** Turns parsed deck JSON into records ready for IndexedDB: a new deck and its cards (box 1, due now). */
export function deckToRecords(parsed, now = Date.now()) {
  const deck = createDeck({ name: parsed.name, description: parsed.description }, now);
  const cards = parsed.cards.map((card) => createCard({ deckId: deck.id, front: card.front, back: card.back }, now));
  return { deck, cards };
}
