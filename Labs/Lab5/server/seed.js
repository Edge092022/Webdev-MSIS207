import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import AppealSignature from './models/AppealSignature.js';
import EvidenceReel from './models/EvidenceReel.js';

// SAMPLE DATA cho bài lab — KHÔNG phải số đo thật của người chơi (rules 13.1).
// fps, verticalRecoilDeg, syncOffsetMs, zone đều là số mẫu; mọi reel có isSample: true.
// Video là clip CC0 của MDN, không phải clip thật của người chơi.
// fps phủ đủ 3 vùng: NOMINAL (≥ 59.4), MARGINAL (≥ 55), DESYNC (< 55), có giá trị biên 59.4 và 55.
// zone: 'AS', 'KR', 'SEA' là mã mẫu, không phải server thật đã kiểm chứng.
const sampleVideoUrl = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
const DAY1 = 'Asia Stars 2026 – Day 1';
const DAY2 = 'Asia Stars 2026 – Day 2';
const SCRIM = 'Scrim (sample)';
const RANKED = 'Ranked (sample)';

const seedReels = [
  { title: 'Himass handcam 01', playerTag: 'Himass', stage: DAY1, fps: 60, verticalRecoilDeg: 0.72, syncOffsetMs: 12, zone: 'AS' },
  { title: 'Himass handcam 02', playerTag: 'Himass', stage: DAY2, fps: 59.4, verticalRecoilDeg: 0.81, syncOffsetMs: -8, zone: 'AS' },
  { title: 'Himass handcam 03', playerTag: 'Himass', stage: SCRIM, fps: 57.2, verticalRecoilDeg: 0.94, syncOffsetMs: 35, zone: 'SEA' },
  { title: 'Himass handcam 04', playerTag: 'Himass', stage: RANKED, fps: 52.6, verticalRecoilDeg: 1.08, syncOffsetMs: -60, zone: 'KR' },
  { title: 'TanVuu handcam 01', playerTag: 'TanVuu', stage: DAY1, fps: 59.8, verticalRecoilDeg: 0.69, syncOffsetMs: -15, zone: 'AS' },
  { title: 'TanVuu handcam 02', playerTag: 'TanVuu', stage: DAY2, fps: 55, verticalRecoilDeg: 0.88, syncOffsetMs: 22, zone: 'KR' },
  { title: 'TanVuu handcam 03', playerTag: 'TanVuu', stage: SCRIM, fps: 54.9, verticalRecoilDeg: 1.01, syncOffsetMs: 48, zone: 'SEA' },
  { title: 'TanVuu handcam 04', playerTag: 'TanVuu', stage: RANKED, fps: 60, verticalRecoilDeg: 0.77, syncOffsetMs: 0, zone: 'SEA' },
].map((reel) => ({ ...reel, videoUrl: sampleVideoUrl, endorsements: 0, isSample: true }));

const shouldReset = process.argv.includes('--reset');

try {
  await connectDatabase();

  if (shouldReset) {
    console.warn(
      'WARNING: --reset sẽ xoá TOÀN BỘ AppealSignature và EvidenceReel (kể cả số endorsements) rồi seed lại.',
    );
    // Xoá chữ ký trước để không còn chữ ký mồ côi trỏ tới reel đã bị xoá.
    const { deletedCount: deletedSignatures } = await AppealSignature.deleteMany({});
    console.warn(`Deleted ${deletedSignatures} appeal signatures.`);
    const { deletedCount } = await EvidenceReel.deleteMany({});
    console.warn(`Deleted ${deletedCount} reels.`);
  }

  let insertedCount = 0;
  for (const reel of seedReels) {
    const result = await EvidenceReel.updateOne(
      { title: reel.title },
      { $setOnInsert: reel },
      { upsert: true, runValidators: true },
    );
    insertedCount += result.upsertedCount ?? 0;
  }

  console.log(`Inserted ${insertedCount} sample reels; existing records were preserved.`);
} finally {
  await mongoose.disconnect();
}
