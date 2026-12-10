import Pusher from 'pusher';
import { ROOM_IDS, isValidRoomId } from './config/rooms.js';
import Message from './models/Message.js';

const reconnectDelayMs = 1000;

// Lọc ngay trên MongoDB (rules 13.5.2): chỉ insert của phòng hợp lệ mới tới server.
// Tin chèn tay vào Atlas với roomId lạ không bao giờ được broadcast.
export const messageInsertPipeline = [
  { $match: { operationType: 'insert', 'fullDocument.roomId': { $in: [...ROOM_IDS] } } },
];

// Mỗi phòng 1 channel riêng → client phòng A không nhận event phòng B.
export const roomChannelName = (roomId) => `room-${roomId}`;

export function startMessageChangeStream() {
  const pusherConfig = {
    appId: process.env.PUSHER_APP_ID,
    key: process.env.PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.PUSHER_CLUSTER,
  };
  const missingPusherConfig = Object.entries(pusherConfig)
    .filter(([, value]) => typeof value !== 'string' || value.trim() === '')
    .map(([key]) => key);

  if (missingPusherConfig.length > 0) {
    throw new Error(`Missing Pusher configuration: ${missingPusherConfig.join(', ')}.`);
  }

  const pusher = new Pusher({ ...pusherConfig, useTLS: true });
  let changeStream;
  let reconnectTimer;

  function scheduleReconnect() {
    if (changeStream || reconnectTimer) {
      return;
    }

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      watchMessages();
    }, reconnectDelayMs);
  }

  async function publishMessage(change) {
    const message = change.fullDocument;
    if (!message?._id || !message.roomId) {
      console.error('Cannot broadcast a message change without its document, ID, and room ID.');
      return;
    }
    // Phòng thủ thêm một lớp nếu pipeline bị đổi sau này.
    if (!isValidRoomId(message.roomId)) {
      return;
    }

    const payload = {
      _id: message._id.toString(),
      roomId: message.roomId,
      text: message.text,
      senderUid: message.senderUid,
      senderName: message.senderName,
      role: message.role,
      createdAt: message.createdAt,
      updatedAt: message.updatedAt,
    };

    try {
      await pusher.trigger(roomChannelName(message.roomId), 'chat-message', payload);
    } catch (error) {
      console.error('Failed to broadcast a chat message through Pusher.', error);
    }
  }

  function watchMessages() {
    try {
      const stream = Message.watch(messageInsertPipeline);
      changeStream = stream;

      stream.on('change', (change) => {
        void publishMessage(change);
      });

      stream.on('error', (error) => {
        console.error('Message change stream failed; reconnecting.', error);
        if (changeStream === stream) {
          changeStream = undefined;
        }

        void stream.close().catch((closeError) => {
          console.error('Failed to close the errored message change stream.', closeError);
        });
        scheduleReconnect();
      });
    } catch (error) {
      console.error('Could not start the message change stream; reconnecting.', error);
      scheduleReconnect();
    }
  }

  watchMessages();
}
