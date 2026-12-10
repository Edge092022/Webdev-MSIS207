import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as serverRooms from '../../server/config/rooms.js';
import { APPEAL_ROOM_ID, DEFAULT_ROOM_ID, ROOMS, isValidRoomId } from './rooms.js';

test('client and server room whitelists match', () => {
  assert.deepEqual(ROOMS, serverRooms.ROOMS);
});

test('valid and unknown rooms', () => {
  assert.ok(isValidRoomId('community-appeal-hub'));
  assert.ok(isValidRoomId('hen-ho-nhung-khong-yeu'));
  assert.ok(isValidRoomId(DEFAULT_ROOM_ID) && isValidRoomId(APPEAL_ROOM_ID));
  for (const bad of ['room-x', '', ' community-appeal-hub', 'Community-Appeal-Hub', undefined, null, 1]) {
    assert.equal(isValidRoomId(bad), false);
    assert.equal(serverRooms.isValidRoomId(bad), false);
  }
});
