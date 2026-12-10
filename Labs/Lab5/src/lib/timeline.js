// Hàm thuần so mốc vụ việc với timestamp handcam (HW2-03). Không React, không side effect.
// Chỉ so thứ tự thời gian theo ngày (UTC), không suy luận gì về người thật (rules 13.1).

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// Đổi về mốc 00:00 UTC của ngày; trả null nếu không hợp lệ.
function toUtcDay(value) {
  if (typeof value !== 'string' || !value) return null;
  const time = Date.parse(DATE_ONLY.test(value) ? `${value}T00:00:00Z` : value);
  if (!Number.isFinite(time)) return null;
  return Math.floor(time / DAY_MS);
}

// relation (vị trí handcam so với mốc):
//   'handcam-before-milestone' | 'same-day' | 'handcam-after-milestone' | 'unknown' (thiếu/sai ngày).
// daysFromHandcam = ngày mốc − ngày handcam (dương = mốc xảy ra sau handcam).
export function compareMilestone(milestoneDate, handcamTimestamp) {
  const milestoneDay = toUtcDay(milestoneDate);
  const handcamDay = toUtcDay(handcamTimestamp);
  if (milestoneDay === null || handcamDay === null) {
    return { relation: 'unknown', daysFromHandcam: null };
  }

  const daysFromHandcam = milestoneDay - handcamDay;
  let relation = 'same-day';
  if (daysFromHandcam > 0) relation = 'handcam-before-milestone';
  if (daysFromHandcam < 0) relation = 'handcam-after-milestone';
  return { relation, daysFromHandcam };
}
