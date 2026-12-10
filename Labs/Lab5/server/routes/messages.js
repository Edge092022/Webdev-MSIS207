import { Router } from 'express';
import { ROOM_IDS, isValidRoomId } from '../config/rooms.js';
import Message from '../models/Message.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';

const messagesRouter = Router();
const messageMaxLength = 2000;
const messageHistoryLimit = 100;

// Room lạ → 400 (rules 13.5.2). Chạy trước verifyFirebaseToken: room không tồn tại thì
// không cần xác thực mới biết, và không tốn lượt verify token.
function requireKnownRoom(req, res, next) {
  if (!isValidRoomId(req.params.roomId)) {
    return res.status(400).json({ error: 'Unknown chat room.', rooms: ROOM_IDS });
  }
  return next();
}

messagesRouter.get('/:roomId/messages', requireKnownRoom, verifyFirebaseToken, async (req, res) => {
  const { roomId } = req.params;

  const messages = await Message.find({ roomId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(messageHistoryLimit)
    .lean();

  return res.status(200).json(messages.reverse());
});

messagesRouter.post('/:roomId/messages', requireKnownRoom, verifyFirebaseToken, async (req, res) => {
  const { roomId } = req.params;

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text) {
    return res.status(400).json({ error: 'Message text is required.' });
  }
  if (text.length > messageMaxLength) {
    return res
      .status(400)
      .json({ error: `Message text must be ${messageMaxLength} characters or fewer.` });
  }

  const { uid, name, email } = req.user;
  if (!uid) {
    return res.status(401).json({ error: 'Authenticated Firebase user is required.' });
  }

  const senderName =
    [name, email, uid].find((value) => typeof value === 'string' && value.trim())?.trim() ||
    'Authenticated user';

  const message = await Message.create({
    roomId,
    text,
    senderUid: uid,
    senderName: senderName.slice(0, 100),
    role: 'user',
  });

  return res.status(201).json(message);
});

export default messagesRouter;
