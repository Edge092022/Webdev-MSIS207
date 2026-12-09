// Hàm thuần cho telemetry (rules 13.2): không import React, không fetch, không đọc DOM.
// HUD (HW1-04) và tool WebMCP queryEvidenceTelemetry (HW2-02) dùng chung file này,
// không khai báo ngưỡng ở nơi khác.

export const FPS_NOMINAL_MIN = 59.4;
export const FPS_MARGINAL_MIN = 55;

export const FPS_BADGE = Object.freeze({
  NOMINAL: 'NOMINAL',
  MARGINAL: 'MARGINAL',
  DESYNC: 'DESYNC',
  // Mở rộng so với slide: thiếu/hỏng dữ liệu không được gắn nhãn DESYNC cho người thật.
  UNKNOWN: 'UNKNOWN',
});

// SAMPLE DATA: baseline độ giật dọc (độ) theo zone, là số mẫu cho bài lab, không phải số đo thật.
export const ZONE_RECOIL_BASELINE = Object.freeze({ AS: 0.75, KR: 0.8, SEA: 0.85 });

export function getFpsBadge(fps) {
  if (!Number.isFinite(fps)) return FPS_BADGE.UNKNOWN; // NaN, Infinity, '60', null, undefined
  if (fps >= FPS_NOMINAL_MIN) return FPS_BADGE.NOMINAL;
  if (fps >= FPS_MARGINAL_MIN) return FPS_BADGE.MARGINAL;
  return FPS_BADGE.DESYNC;
}

// Độ lệch recoil so với baseline của zone (không làm tròn; UI tự format).
// null = không tính được (recoil hỏng, ưu tiên hơn zone lạ); 0 = zone không có trong bảng.
export function calcZoneDelta(verticalRecoilDeg, zone) {
  if (!Number.isFinite(verticalRecoilDeg)) return null;
  if (!Object.hasOwn(ZONE_RECOIL_BASELINE, zone)) return 0;
  return verticalRecoilDeg - ZONE_RECOIL_BASELINE[zone];
}
