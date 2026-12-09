import { Router } from 'express';
import mongoose from 'mongoose';
// Dùng chung hàm thuần với HUD để không khai báo ngưỡng hai nơi (rules 13.2).
import {
  FPS_MARGINAL_MIN,
  FPS_NOMINAL_MIN,
  calcZoneDelta,
  getFpsBadge,
} from '../../src/lib/telemetry.js';
import caseTimeline from '../data/caseTimeline.js';
import { agentReadLimiter } from '../middleware/rateLimit.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import EvidenceReel from '../models/EvidenceReel.js';
import { signReel } from '../services/signReel.js';

const SAMPLE_LABEL = 'sample data';
const MAX_TITLE_LENGTH = 120;

// Text không tin cậy (tiêu đề reel) đặt trong field riêng và cắt độ dài (rules 13.4.2).
const clip = (text, max) => (typeof text === 'string' ? text.slice(0, max) : '');

async function findReelOr404(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ error: 'Evidence reel not found.' });
    return null;
  }
  const reel = await EvidenceReel.findById(req.params.id).lean();
  if (!reel) {
    res.status(404).json({ error: 'Evidence reel not found.' });
    return null;
  }
  return reel;
}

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

// Endpoint read-only cho agent (HW2-01): giới hạn 100 req/phút (rules 13.4.4).
reelsRouter.get('/:id/telemetry', agentReadLimiter, async (req, res) => {
  const reel = await findReelOr404(req, res);
  if (!reel) return undefined;

  const isSample = reel.isSample !== false;
  return res.status(200).json({
    reelId: reel._id.toString(),
    dataLabel: isSample ? SAMPLE_LABEL : 'recorded data',
    isSample,
    playerTag: reel.playerTag,
    stage: reel.stage,
    zone: reel.zone ?? null,
    fps: reel.fps,
    fpsBadge: getFpsBadge(reel.fps),
    verticalRecoilDeg: reel.verticalRecoilDeg,
    zoneRecoilDeltaDeg: calcZoneDelta(reel.verticalRecoilDeg, reel.zone),
    syncOffsetMs: reel.syncOffsetMs ?? null,
    thresholds: { fpsNominalMin: FPS_NOMINAL_MIN, fpsMarginalMin: FPS_MARGINAL_MIN },
    untrusted: { title: clip(reel.title, MAX_TITLE_LENGTH) },
  });
});

reelsRouter.get('/:id/ban-timeline', agentReadLimiter, async (req, res) => {
  const reel = await findReelOr404(req, res);
  if (!reel) return undefined;

  const isSample = reel.isSample !== false;
  return res.status(200).json({
    reelId: reel._id.toString(),
    dataLabel: isSample ? SAMPLE_LABEL : 'recorded data',
    isSample,
    playerTag: reel.playerTag,
    stage: reel.stage,
    // Thời điểm tạo bản ghi reel trong DB; với dữ liệu mẫu đây không phải giờ quay handcam thật.
    handcamTimestamp: reel.createdAt,
    timeline: caseTimeline.map(({ id, date, event, source, sourceTitle }) => ({
      id,
      date,
      event,
      source,
      sourceTitle,
    })),
    untrusted: { title: clip(reel.title, MAX_TITLE_LENGTH) },
  });
});

reelsRouter.post('/:id/signatures', verifyFirebaseToken, handleSign);
reelsRouter.patch('/:id/endorse', verifyFirebaseToken, handleSign);

export default reelsRouter;
