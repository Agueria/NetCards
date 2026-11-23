// Unit tests for js/statsCalc.js - the numbers on the Stats screen. Written before the implementation (TDD).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countByBox, reviewsPerDay, accuracy, streak } from '../js/statsCalc.js';
import { dayKey, shiftDays } from '../js/dates.js';

const NOW = new Date(2026, 10, 20, 15, 0).getTime(); // 20 Nov 2026, 15:00 local (month is 0-based)
// Helpers: the day key `offset` days away from NOW, and a review given on that day.
const day = (offset) => dayKey(shiftDays(NOW, offset));
const review = (offset, correct = true) => ({ date: day(offset), correct });

test('countByBox counts cards per box and clamps out-of-range boxes', () => {
  const cards = [{ box: 1 }, { box: 1 }, { box: 3 }, { box: 5 }, { box: 9 }, { box: 0 }];
  assert.deepEqual(countByBox(cards), [3, 0, 1, 0, 2]);
});

test('reviewsPerDay returns one bucket per day, oldest first, including empty days', () => {
  const reviews = [review(0), review(0, false), review(-2), review(-20)];
  assert.deepEqual(reviewsPerDay(reviews, 3, NOW), [
    { date: day(-2), total: 1, correct: 1 },
    { date: day(-1), total: 0, correct: 0 },
    { date: day(0), total: 2, correct: 1 },
  ]);
});

test('accuracy is a rounded percentage, or null without reviews', () => {
  assert.equal(accuracy([]), null);
  assert.equal(accuracy([review(0), review(0), review(0, false)]), 67);
});

test('streak counts consecutive studied days ending today or yesterday', () => {
  assert.equal(streak([], NOW), 0);
  assert.equal(streak([review(0), review(-1), review(-2), review(-4)], NOW), 3);
  assert.equal(streak([review(-1), review(-2)], NOW), 2); // nothing yet today: the streak is still alive
  assert.equal(streak([review(-2)], NOW), 0);
});
