// views/stats.js - "Stats" screen: totals, cards per box and reviews over the last 14 days.
// The bar charts are plain CSS (see .bars in styles.css): no chart library, no canvas.
import { getAll } from '../db.js';
import { countDue } from '../scheduler.js';
import { countByBox, reviewsPerDay, accuracy, streak } from '../statsCalc.js';
import { el } from '../ui.js';

const DAYS = 14; // length of the review chart

export async function render(root) {
  // Everything is calculated from two arrays read from IndexedDB, so the screen also works offline.
  const [cards, reviews] = await Promise.all([getAll('cards'), getAll('reviews')]);
  const now = Date.now();
  const perDay = reviewsPerDay(reviews, DAYS, now);
  const recentDates = new Set(perDay.map((bucket) => bucket.date));
  const recentAccuracy = accuracy(reviews.filter((review) => recentDates.has(review.date)));

  root.append(
    el('h1', { text: 'Stats' }),
    el('div', { className: 'stats-grid' }, [
      tile('Cards', cards.length),
      tile('Due now', countDue(cards, now)),
      tile(`Accuracy (${DAYS} days)`, recentAccuracy === null ? '-' : `${recentAccuracy}%`),
      tile('Day streak', streak(reviews, now)),
    ]),
    el('h2', { text: 'Cards per box' }),
    bars(countByBox(cards).map((count, i) => ({ label: `Box ${i + 1}`, value: count }))),
    el('h2', { text: `Reviews in the last ${DAYS} days` }),
    bars(perDay.map((bucket) => ({
      label: bucket.date.slice(8), // day of the month ('05'): 14 short labels fit on a phone
      value: bucket.total,
      title: `${bucket.date}: ${bucket.correct} of ${bucket.total} correct`,
    }))),
  );
  if (reviews.length === 0) {
    root.append(el('p', { className: 'empty', text: 'Study a deck to see your progress here.' }));
  }
}

/** One number with a caption, for example "12" over "Due now". */
function tile(label, value) {
  return el('div', { className: 'stat-tile' }, [
    el('span', { className: 'stat-value', text: String(value) }),
    el('span', { className: 'stat-label', text: label }),
  ]);
}

/**
 * A bar chart from [{ label, value, title? }]. Each bar's height is a percentage of the largest value,
 * set as an inline style; Math.max(1, ...) avoids dividing by zero when every value is 0.
 */
function bars(items) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return el('div', { className: 'bars' }, items.map((item) => (
    el('div', { className: 'bar', title: item.title ?? `${item.label}: ${item.value}` }, [
      el('div', { className: 'bar-track' }, [
        el('div', { className: 'bar-fill', style: `height: ${Math.round((item.value / max) * 100)}%` }),
      ]),
      el('span', { className: 'bar-value', text: String(item.value) }),
      el('span', { className: 'bar-label', text: item.label }),
    ])
  )));
}
