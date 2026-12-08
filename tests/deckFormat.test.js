// Unit tests for js/deckFormat.js - the deck JSON format used by the deck library. Written before the implementation (TDD).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDeckJson, deckToRecords } from '../js/deckFormat.js';

const valid = {
  name: ' OSI ',
  description: ' Layers ',
  cards: [{ front: ' Q1 ', back: ' A1 ' }, { front: 'Q2', back: 'A2' }],
};

test('parseDeckJson trims and returns name, description and cards', () => {
  assert.deepEqual(parseDeckJson(valid), {
    name: 'OSI',
    description: 'Layers',
    cards: [{ front: 'Q1', back: 'A1' }, { front: 'Q2', back: 'A2' }],
  });
});

test('parseDeckJson rejects invalid input with a readable message', () => {
  assert.throws(() => parseDeckJson(null), /JSON object/);
  assert.throws(() => parseDeckJson([]), /JSON object/);
  assert.throws(() => parseDeckJson({ cards: [{ front: 'a', back: 'b' }] }), /"name"/);
  assert.throws(() => parseDeckJson({ name: 'x', cards: [] }), /"cards"/);
  assert.throws(() => parseDeckJson({ name: 'x', cards: [{ front: 'only front' }] }), /Card 1/);
});

test('deckToRecords creates a deck and cards that point to it', () => {
  const { deck, cards } = deckToRecords(parseDeckJson(valid), 42);
  assert.equal(deck.name, 'OSI');
  assert.equal(cards.length, 2);
  assert.ok(cards.every((card) => card.deckId === deck.id && card.box === 1 && card.due === 42));
});

test('every library deck file is valid and matches the catalog', () => {
  // Reads the real files under data/, so a typo in a deck file fails the tests instead of the app.
  const readJson = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
  const catalog = readJson('data/catalog.json');
  assert.ok(catalog.length > 0);
  for (const item of catalog) {
    const deck = parseDeckJson(readJson(item.file));
    assert.equal(deck.name, item.name, item.file);
    assert.equal(deck.description, item.description, item.file);
    assert.equal(deck.cards.length, item.cardCount, item.file);
  }
});
