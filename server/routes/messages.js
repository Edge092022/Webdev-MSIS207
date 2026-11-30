import { Router } from 'express';
import Message from '../models/Message.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';

const messagesRouter = Router();
const messageMaxLength = 2000;
const roomIdMaxLength = 100;
const messageHistoryLimit = 100;

function getRoomId(req, res) {
  const roomId = req.params.roomId.trim();
  if (!roomId || roomId.length > roomIdMaxLength) {
    res.status(400).json({ error: `Room ID must be between 1 and ${roomIdMaxLength} characters.` });
    return null;
  }

  return roomId;
}

messagesRouter.get('/:roomId/messages', verifyFirebaseToken, async (req, res) => {
  const roomId = getRoomId(req, res);
  if (!roomId) {
    return;
  }

  const messages = await Message.find({ roomId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(messageHistoryLimit)
    .lean();

  return res.status(200).json(messages.reverse());
});

messagesRouter.post('/:roomId/messages', verifyFirebaseToken, async (req, res) => {
  const roomId = getRoomId(req, res);
  if (!roomId) {
    return;
  }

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
