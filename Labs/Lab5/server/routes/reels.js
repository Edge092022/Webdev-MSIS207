import { Router } from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import EvidenceReel from '../models/EvidenceReel.js';

const reelsRouter = Router();

reelsRouter.get('/', async (_req, res) => {
  const reels = await EvidenceReel.find()
    .sort({ createdAt: -1, endorsements: -1 })
    .lean();

  res.status(200).json(reels);
});

reelsRouter.patch('/:id/endorse', verifyFirebaseToken, async (req, res) => {
  const reel = await EvidenceReel.findByIdAndUpdate(
    req.params.id,
    { $inc: { endorsements: 1 } },
    { new: true, runValidators: true },
  );

  if (!reel) {
    return res.status(404).json({ error: 'Evidence reel not found.' });
  }

  return res.status(200).json(reel);
});

export default reelsRouter;
