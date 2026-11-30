import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import EvidenceReel from './models/EvidenceReel.js';

const sampleVideoUrl = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
const seedReels = [
  { title: 'Demo reel 01', fps: 60, verticalRecoilDeg: 0.72, playerTag: 'demo_player_01', stage: 'Practice Range' },
  { title: 'Demo reel 02', fps: 59.9, verticalRecoilDeg: 0.68, playerTag: 'demo_player_02', stage: 'Practice Range' },
  { title: 'Demo reel 03', fps: 60, verticalRecoilDeg: 0.81, playerTag: 'demo_player_03', stage: 'Control Room' },
  { title: 'Demo reel 04', fps: 58.5, verticalRecoilDeg: 0.94, playerTag: 'demo_player_04', stage: 'Control Room' },
  { title: 'Demo reel 05', fps: 60, verticalRecoilDeg: 0.77, playerTag: 'demo_player_05', stage: 'Training Yard' },
  { title: 'Demo reel 06', fps: 59.7, verticalRecoilDeg: 0.85, playerTag: 'demo_player_06', stage: 'Training Yard' },
  { title: 'Demo reel 07', fps: 57.8, verticalRecoilDeg: 1.02, playerTag: 'demo_player_07', stage: 'Practice Range' },
  { title: 'Demo reel 08', fps: 60, verticalRecoilDeg: 0.69, playerTag: 'demo_player_08', stage: 'Control Room' },
].map((reel) => ({ ...reel, videoUrl: sampleVideoUrl, endorsements: 0 }));

try {
  await connectDatabase();

  let insertedCount = 0;
  for (const reel of seedReels) {
    const result = await EvidenceReel.updateOne(
      { title: reel.title },
      { $setOnInsert: reel },
      { upsert: true },
    );
    insertedCount += result.upsertedCount ?? 0;
  }

  console.log(`Inserted ${insertedCount} demo reels; existing seed records were preserved.`);
} finally {
  await mongoose.disconnect();
}
