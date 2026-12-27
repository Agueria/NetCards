// views/decks.js - "Decks" screen (home): list decks with their due counts, create a deck, start studying,
// and add ready-made decks from the deck library.
import { getAll } from '../db.js';
import { countDue } from '../scheduler.js';
import { el, showToast } from '../ui.js';
import { navigate, refresh } from '../router.js';
import { getInstallState, promptInstall, dismissIosHint } from '../install.js';
import { fetchCatalog, importDeckFromUrl } from '../library.js';
import { updateBadge } from '../badge.js';
import { openDeckDialog } from './deckDialog.js';

export async function render(root) {
  // Read both stores in parallel; every number on this screen is calculated from these two arrays.
  const [decks, cards] = await Promise.all([getAll('decks'), getAll('cards')]);
  const now = Date.now();
  const dueTotal = countDue(cards, now);
  const installArea = el('div', { className: 'install-area' });
  fillInstallArea(installArea);
  const libraryList = el('div'); // filled by fillLibrary() once the catalog has loaded

  root.append(
    el('div', { className: 'view-header' }, [
      el('h1', { text: 'Decks' }),
      el('button', { className: 'btn btn-primary', type: 'button', text: 'New deck', onClick: () => openDeckDialog({ onSaved: refresh }) }),
    ]),
    installArea,
    el('button', {
      className: 'btn btn-study-all',
      type: 'button',
      text: `Study all due (${dueTotal})`,
      disabled: dueTotal === 0, // nothing to study yet
      onClick: () => navigate('#/study/all'),
    }),
    renderDeckList(decks, cards, now),
    el('section', { className: 'library' }, [
      el('h2', { text: 'Deck library' }),
      el('p', { className: 'deck-meta', text: 'Ready-made CCNA decks. An added deck is your own copy: edit it freely.' }),
      libraryList,
    ]),
  );
  // Not awaited: the deck list is shown at once and the library fills in when the catalog arrives.
  fillLibrary(libraryList, decks);

  // The install button can appear after the first render (beforeinstallprompt fires a bit later).
  const onInstallChange = () => fillInstallArea(installArea);
  window.addEventListener('netcards:install-changed', onInstallChange);
  // Cleanup: the router calls this when we leave the screen, so listeners do not pile up.
  return () => window.removeEventListener('netcards:install-changed', onInstallChange);
}

function renderDeckList(decks, cards, now) {
  if (decks.length === 0) {
    return el('p', { className: 'empty', text: 'No decks yet. Create your first deck to start studying.' });
  }
  const sorted = [...decks].sort((a, b) => a.name.localeCompare(b.name)); // copy first, then sort A→Z
  return el('div', { className: 'deck-grid' }, sorted.map((deck) => {
    const deckCards = cards.filter((card) => card.deckId === deck.id);
    const due = countDue(deckCards, now);
    return el('article', { className: 'deck-card' }, [
      el('h2', { text: deck.name }), // textContent: a name like "<b>" is shown as text, never run as HTML
      el('p', { className: 'deck-meta', text: `Cards: ${deckCards.length} · Due: ${due}` }),
      el('div', { className: 'deck-actions' }, [
        el('button', {
          className: 'btn btn-primary',
          type: 'button',
          text: 'Study',
          disabled: due === 0,
          onClick: () => navigate(`#/study/${deck.id}`),
        }),
        el('button', { className: 'btn', type: 'button', text: 'Open', onClick: () => navigate(`#/deck/${deck.id}`) }),
      ]),
    ]);
  }));
}

/** Lists the library decks. A library deck counts as added when one of the user's decks has the same name. */
async function fillLibrary(list, decks) {
  let catalog;
  try {
    catalog = await fetchCatalog(); // precached by the service worker, so this also works offline
  } catch (error) {
    console.error('Loading the deck library failed:', error);
    list.append(el('p', { className: 'hint', text: 'The deck library could not be loaded. Please try again later.' }));
    return;
  }
  const existingNames = new Set(decks.map((deck) => deck.name));
  for (const item of catalog) {
    const added = existingNames.has(item.name);
    const button = el('button', { className: 'btn', type: 'button', text: added ? 'Added' : 'Add', disabled: added });
    button.addEventListener('click', () => addFromLibrary(item, button));
    list.append(el('div', { className: 'library-item' }, [
      el('div', { className: 'grow' }, [
        el('p', { className: 'card-front', text: item.name }),
        el('p', { className: 'deck-meta', text: `${item.description} · ${item.cardCount} cards` }),
      ]),
      button,
    ]));
  }
}

/** Copies a library deck into IndexedDB. The button is disabled first, so a double tap cannot add the deck twice. */
async function addFromLibrary(item, button) {
  button.disabled = true;
  try {
    const deck = await importDeckFromUrl(`./${item.file}`);
    showToast(`Deck "${deck.name}" added`);
  } catch (error) {
    console.error('Adding the library deck failed:', error);
    showToast('Could not add the deck. Please try again.');
    button.disabled = false;
    return;
  }
  updateBadge(); // the new cards are due right away
  refresh();     // draw the deck list and the "Added" state again from the database
}

/** Shows "Install app" (Chrome/Edge/Android), the iPhone instructions, or nothing - see install.js. */
function fillInstallArea(area) {
  area.replaceChildren();
  const state = getInstallState();
  if (state === 'prompt') {
    area.append(el('button', { className: 'btn btn-ghost', type: 'button', text: 'Install app', onClick: () => promptInstall() }));
  } else if (state === 'ios-hint') {
    area.append(el('p', { className: 'hint' }, [
      el('span', { text: 'Install NetCards on your iPhone: tap Share, then "Add to Home Screen". ' }),
      el('button', { className: 'btn btn-ghost btn-small', type: 'button', text: 'Got it', onClick: dismissIosHint }),
    ]));
  }
}
