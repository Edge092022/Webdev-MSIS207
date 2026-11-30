import mongoose from 'mongoose';

const evidenceReelSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    videoUrl: { type: String, required: true, trim: true },
    fps: { type: Number, required: true, min: 0 },
    verticalRecoilDeg: { type: Number, required: true },
    playerTag: { type: String, required: true, trim: true },
    stage: { type: String, required: true, trim: true },
    endorsements: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

evidenceReelSchema.index({ createdAt: -1, endorsements: -1 });

const EvidenceReel =
  mongoose.models.EvidenceReel || mongoose.model('EvidenceReel', evidenceReelSchema);

export default EvidenceReel;
