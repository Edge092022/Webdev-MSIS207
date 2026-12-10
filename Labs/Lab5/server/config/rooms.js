// Danh sách phòng chat hợp lệ phía server (rules 13.5.1). Phải khớp src/lib/rooms.js.
export const ROOMS = Object.freeze([
  Object.freeze({ id: 'community-appeal-hub', name: 'Community Appeal Hub' }),
  Object.freeze({ id: 'hen-ho-nhung-khong-yeu', name: 'Hen Ho Nhung Khong Yeu' }),
]);

export const ROOM_IDS = Object.freeze(ROOMS.map((room) => room.id));

export function isValidRoomId(roomId) {
  return typeof roomId === 'string' && ROOM_IDS.includes(roomId);
}
