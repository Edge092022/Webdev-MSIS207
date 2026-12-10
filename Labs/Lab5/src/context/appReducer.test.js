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

test('SET_ROOM switches valid rooms only and clears messages', () => {
  const withMsg = { ...initialState, messages: [{ _id: '1', roomId: 'community-appeal-hub' }] };
  const switched = appReducer(withMsg, { type: 'SET_ROOM', payload: 'hen-ho-nhung-khong-yeu' });
  assert.equal(switched.activeRoom, 'hen-ho-nhung-khong-yeu');
  assert.deepEqual(switched.messages, []);
  assert.equal(appReducer(withMsg, { type: 'SET_ROOM', payload: 'room-x' }), withMsg);
  assert.equal(appReducer(withMsg, { type: 'SET_ROOM', payload: 'community-appeal-hub' }), withMsg);
});

test('messages from another room are ignored', () => {
  const state = { ...initialState, activeRoom: 'hen-ho-nhung-khong-yeu' };
  const late = { _id: 'a', roomId: 'community-appeal-hub', createdAt: '2026-12-10T00:00:00Z' };
  const mine = { _id: 'b', roomId: 'hen-ho-nhung-khong-yeu', createdAt: '2026-12-10T00:00:01Z' };
  assert.equal(appReducer(state, { type: 'APPEND_MESSAGE', payload: late }), state);
  assert.deepEqual(appReducer(state, { type: 'APPEND_MESSAGE', payload: mine }).messages, [mine]);
  assert.deepEqual(appReducer(state, { type: 'MERGE_MESSAGES', payload: [late, mine] }).messages, [mine]);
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
