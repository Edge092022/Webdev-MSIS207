import mongoose from 'mongoose';

// Mỗi document = 1 chữ ký appeal của 1 người cho 1 reel (rules 13.3).
// voterHash = sha256(req.ip + req.user.uid) dạng hex, tính ở service HW1-07; không lưu uid/ip thô.
const appealSignatureSchema = new mongoose.Schema(
  {
    reelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EvidenceReel',
      required: true,
    },
    voterHash: {
      type: String,
      required: true,
      match: /^[a-f0-9]{64}$/, // sha256 hex: 64 ký tự thường
    },
  },
  { timestamps: true },
);

// Unique compound index: DB từ chối chữ ký trùng (E11000) kể cả khi nhiều request đến cùng lúc.
appealSignatureSchema.index({ reelId: 1, voterHash: 1 }, { unique: true });

const AppealSignature =
  mongoose.models.AppealSignature || mongoose.model('AppealSignature', appealSignatureSchema);

export default AppealSignature;
