// library.js - ready-made decks shipped with the app (data/decks/*.json) and the first-run starter deck.
// The JSON files are precached by the service worker and served Stale-While-Revalidate (see sw.js),
// so the library also works offline.
import { getAll, put, putMany } from './db.js';
import { parseDeckJson, deckToRecords } from './deckFormat.js';
import { readFlag, writeFlag } from './flags.js';

const CATALOG_URL = './data/catalog.json';
const STARTER_DECK_URL = './data/decks/ccna-fundamentals.json';
const SEEDED_KEY = 'netcards:seeded';

/** The list of library decks: [{ id, name, description, file, cardCount }]. */
export async function fetchCatalog() {
  const response = await fetch(CATALOG_URL);
  // fetch() only rejects on network errors; an HTTP error such as 404 must be checked by hand.
  if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
  return response.json();
}

/** Downloads one deck file and stores it as a new deck. Returns the deck record. */
export async function importDeckFromUrl(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Deck request failed (${response.status})`);
  return importDeckData(await response.json());
}

/** Validates deck JSON and stores it as a new deck with its cards. Returns the deck record. */
export async function importDeckData(data) {
  const { deck, cards } = deckToRecords(parseDeckJson(data)); // throws a readable Error for invalid data
  await put('decks', deck);
  await putMany('cards', cards); // one transaction for all cards
  return deck;
}

/**
 * First launch only: if the user has no decks yet, import the starter deck so the app is not empty.
 * Resolves true when a deck was added. The flag is written in both cases, so a starter deck the user
 * deleted never comes back; if the download fails, the next launch tries again.
 */
export async function seedIfFirstRun() {
  if (readFlag(SEEDED_KEY)) return false;
  try {
    const decks = await getAll('decks');
    const isEmpty = decks.length === 0;
    if (isEmpty) await importDeckFromUrl(STARTER_DECK_URL);
    writeFlag(SEEDED_KEY);
    return isEmpty;
  } catch (error) {
    console.warn('The starter deck could not be added; the next launch tries again.', error);
    return false;
  }
}
