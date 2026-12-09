import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import AppealSignature from '../models/AppealSignature.js';
import EvidenceReel from '../models/EvidenceReel.js';

// voterHash = sha256(ip + uid) theo slide 30 (rules 13.3). Không lưu ip/uid thô.
// Hạn chế: cùng tài khoản đổi IP thì ra hash khác và ký được thêm lần nữa (ghi trong README).
export function computeVoterHash(ip, uid) {
  return createHash('sha256').update(`${ip}${uid}`).digest('hex');
}

// Ký appeal idempotent, dùng chung cho POST /signatures và PATCH /endorse.
// Thứ tự (rules 13.3): reel tồn tại? (404) → insert AppealSignature (unique index)
// → chỉ khi insert thành công mới $inc → trùng (E11000) thì 409, không tăng số.
// Trả về { status, reel } để route quyết định HTTP code; không throw cho các ca nghiệp vụ.
export async function signReel({ reelId, ip, uid }) {
  // id không phải ObjectId hợp lệ thì chắc chắn không có reel → 404 (không để CastError thành 400).
  if (!mongoose.isValidObjectId(reelId)) {
    return { status: 404, reel: null };
  }

  const exists = await EvidenceReel.exists({ _id: reelId });
  if (!exists) {
    return { status: 404, reel: null };
  }

  const voterHash = computeVoterHash(ip, uid);
  try {
    await AppealSignature.create({ reelId, voterHash });
  } catch (error) {
    if (error.code === 11000) {
      // Đã ký: trả số hiện tại để client hiển thị đúng, không tăng.
      const reel = await EvidenceReel.findById(reelId).lean();
      return { status: 409, reel };
    }
    throw error; // lỗi khác → error middleware chung (500)
  }

  // Atomic, không read-modify-write (rules 5.3).
  const reel = await EvidenceReel.findByIdAndUpdate(
    reelId,
    { $inc: { endorsements: 1 } },
    { new: true, runValidators: true },
  ).lean();

  if (!reel) {
    // Reel bị xoá giữa lúc ký: gỡ chữ ký vừa tạo để không còn chữ ký mồ côi.
    await AppealSignature.deleteOne({ reelId, voterHash });
    return { status: 404, reel: null };
  }

  return { status: 200, reel };
}
