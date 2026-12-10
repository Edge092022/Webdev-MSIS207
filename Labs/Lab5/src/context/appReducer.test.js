import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APPEAL_DRAFT_MAX_LENGTH, appReducer, initialState } from './appReducer.js';

test('stage, update and discard appeal draft without mutating state', () => {
  const before = structuredClone(initialState);
  const staged = appReducer(initialState, {
    type: 'STAGE_APPEAL_DRAFT',
    payload: { reelId: 'a'.repeat(24), playerTag: 'Himass', text: 'Please review.' },
  });
  assert.deepEqual(initialState, before);
  assert.deepEqual(staged.appealDraft, { reelId: 'a'.repeat(24), playerTag: 'Himass', text: 'Please review.' });

  const edited = appReducer(staged, { type: 'UPDATE_APPEAL_DRAFT', payload: 'Edited.' });
  assert.equal(edited.appealDraft.text, 'Edited.');
  assert.equal(staged.appealDraft.text, 'Please review.');

  const discarded = appReducer(edited, { type: 'DISCARD_APPEAL_DRAFT' });
  assert.equal(discarded.appealDraft, null);
});

test('draft text is capped and no-op actions return the same state', () => {
  const staged = appReducer(initialState, {
    type: 'STAGE_APPEAL_DRAFT',
    payload: { text: 'x'.repeat(APPEAL_DRAFT_MAX_LENGTH + 50) },
  });
  assert.equal(staged.appealDraft.text.length, APPEAL_DRAFT_MAX_LENGTH);
  assert.equal(appReducer(initialState, { type: 'UPDATE_APPEAL_DRAFT', payload: 'x' }), initialState);
  assert.equal(appReducer(initialState, { type: 'DISCARD_APPEAL_DRAFT' }), initialState);
});
