import { Router } from 'express';
import EvidenceReel from '../models/EvidenceReel.js';

const reelsRouter = Router();

reelsRouter.get('/', async (_req, res) => {
  const reels = await EvidenceReel.find()
    .sort({ createdAt: -1, endorsements: -1 })
    .lean();

  res.status(200).json(reels);
});

export default reelsRouter;
