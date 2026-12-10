import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareMilestone } from './timeline.js';

test('handcam before, same day and after a milestone', () => {
  assert.deepEqual(compareMilestone('2026-09-23', '2026-09-17T10:00:00.000Z'), {
    relation: 'handcam-before-milestone',
    daysFromHandcam: 6,
  });
  assert.deepEqual(compareMilestone('2026-09-23', '2026-09-23T23:59:59.000Z'), {
    relation: 'same-day',
    daysFromHandcam: 0,
  });
  assert.deepEqual(compareMilestone('2026-09-17', '2026-12-10T08:00:00.000Z'), {
    relation: 'handcam-after-milestone',
    daysFromHandcam: -84,
  });
});

test('missing or invalid dates give unknown, never throw', () => {
  const unknown = { relation: 'unknown', daysFromHandcam: null };
  assert.deepEqual(compareMilestone(null, '2026-09-17T10:00:00.000Z'), unknown);
  assert.deepEqual(compareMilestone('2026-09-23', undefined), unknown);
  assert.deepEqual(compareMilestone('not-a-date', '2026-09-17'), unknown);
  assert.deepEqual(compareMilestone('2026-09-23', 12345), unknown);
});
