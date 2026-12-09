import { Router } from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import EvidenceReel from '../models/EvidenceReel.js';
import { signReel } from '../services/signReel.js';

const reelsRouter = Router();

reelsRouter.get('/', async (_req, res) => {
  const reels = await EvidenceReel.find()
    .sort({ createdAt: -1, endorsements: -1 })
    .lean();

  res.status(200).json(reels);
});

// Handler chung: POST /signatures là đường chính, PATCH /endorse dùng lại để cũng idempotent (rules 13.3).
async function handleSign(req, res) {
  const { status, reel } = await signReel({
    reelId: req.params.id,
    ip: req.ip, // đúng IP client sau proxy nhờ app.set('trust proxy', 1)
    uid: req.user.uid,
  });

  if (status === 404) {
    return res.status(404).json({ error: 'Evidence reel not found.' });
  }
  if (status === 409) {
    return res.status(409).json({ error: 'You have already signed this appeal.', reel });
  }
  return res.status(200).json(reel);
}

reelsRouter.post('/:id/signatures', verifyFirebaseToken, handleSign);
reelsRouter.patch('/:id/endorse', verifyFirebaseToken, handleSign);

export default reelsRouter;
