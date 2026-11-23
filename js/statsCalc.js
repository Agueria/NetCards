// statsCalc.js - pure functions that turn cards and reviews into the numbers on the Stats screen.
// No DOM and no storage, so every function is unit-tested (tests/statsCalc.test.js).
import { dayKey, shiftDays } from './dates.js';
import { MAX_BOX } from './scheduler.js';

/** [cards in box 1, box 2, ..., box maxBox]. A box outside 1..maxBox is counted in the nearest valid box. */
export function countByBox(cards, maxBox = MAX_BOX) {
  const counts = Array(maxBox).fill(0);
  for (const card of cards) {
    const index = Math.min(Math.max(card.box, 1), maxBox) - 1; // box 1 is index 0
    counts[index] += 1;
  }
  return counts;
}

/**
 * One bucket per calendar day for the last `days` days, oldest first: [{ date, total, correct }].
 * Days without reviews are included with zeros, so the chart always has `days` bars.
 */
export function reviewsPerDay(reviews, days = 14, now = Date.now()) {
  const buckets = new Map(); // 'YYYY-MM-DD' → bucket; a Map keeps the insertion order (oldest first)
  for (let i = days - 1; i >= 0; i--) {
    const date = dayKey(shiftDays(now, -i));
    buckets.set(date, { date, total: 0, correct: 0 });
  }
  for (const review of reviews) {
    const bucket = buckets.get(review.date);
    if (!bucket) continue; // older than the chart: not shown
    bucket.total += 1;
    if (review.correct) bucket.correct += 1;
  }
  return [...buckets.values()];
}

/** Percentage of correct answers, rounded; null when there is nothing to measure (the screen then shows "-"). */
export function accuracy(reviews) {
  if (reviews.length === 0) return null;
  const correct = reviews.filter((review) => review.correct).length;
  return Math.round((correct / reviews.length) * 100);
}

/**
 * Consecutive days with at least one review, counting back from today. If nothing was studied today yet,
 * counting starts at yesterday: the streak only breaks once a whole day passes without studying.
 */
export function streak(reviews, now = Date.now()) {
  const studiedDays = new Set(reviews.map((review) => review.date)); // each day once, however many reviews
  let cursor = now;
  if (!studiedDays.has(dayKey(cursor))) cursor = shiftDays(cursor, -1);
  let count = 0;
  while (studiedDays.has(dayKey(cursor))) {
    count += 1;
    cursor = shiftDays(cursor, -1); // whole calendar days, safe across daylight-saving changes
  }
  return count;
}
