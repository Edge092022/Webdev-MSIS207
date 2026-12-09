import mongoose from 'mongoose';

const evidenceReelSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    videoUrl: { type: String, required: true, trim: true },
    fps: { type: Number, required: true, min: 0 },
    verticalRecoilDeg: { type: Number, required: true },
    playerTag: { type: String, required: true, trim: true },
    stage: { type: String, required: true, trim: true },
    // Độ lệch đồng bộ handcam ↔ game (ms). Dương = handcam chậm hơn game (đi sau),
    // âm = handcam đi trước. Không đặt min để giữ dấu.
    syncOffsetMs: { type: Number, required: true },
    // Server giải đấu. Không dùng enum; zone lạ được calcZoneDelta xử lý (trả 0).
    zone: { type: String, required: true, trim: true },
    // true = số telemetry là dữ liệu mẫu; UI và tool WebMCP phải hiện nhãn "sample data" (rules 13.1).
    isSample: { type: Boolean, default: true },
    endorsements: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

evidenceReelSchema.index({ createdAt: -1, endorsements: -1 });

const EvidenceReel =
  mongoose.models.EvidenceReel || mongoose.model('EvidenceReel', evidenceReelSchema);

export default EvidenceReel;
