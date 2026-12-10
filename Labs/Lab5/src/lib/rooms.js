// Danh sách phòng chat hợp lệ phía client (rules 13.5.1). Phải khớp server/config/rooms.js.
export const ROOMS = Object.freeze([
  Object.freeze({ id: 'community-appeal-hub', name: 'Community Appeal Hub' }),
  Object.freeze({ id: 'hen-ho-nhung-khong-yeu', name: 'Hen Ho Nhung Khong Yeu' }),
]);

export const DEFAULT_ROOM_ID = ROOMS[0].id;
export const APPEAL_ROOM_ID = 'community-appeal-hub';

export function isValidRoomId(roomId) {
  return ROOMS.some((room) => room.id === roomId);
}
