import { calcZoneDelta, getFpsBadge } from '../lib/telemetry.js';

// HUD telemetry (rules 13.2): mọi giá trị tính ngay trong render từ props, không useEffect, không state.
// Ngưỡng badge và baseline zone chỉ nằm trong src/lib/telemetry.js.

const DASH = '—';

function formatSigned(value, digits, unit) {
  if (!Number.isFinite(value)) return DASH;
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(digits)}${unit}`;
}

function formatNumber(value, digits, unit) {
  return Number.isFinite(value) ? `${value.toFixed(digits)}${unit}` : DASH;
}

export default function RecoilTelemetryHud({ reel }) {
  const { fps, verticalRecoilDeg, syncOffsetMs, zone } = reel;
  const badge = getFpsBadge(fps);
  const zoneDelta = calcZoneDelta(verticalRecoilDeg, zone);
  // Rules 13.1: chỉ ẩn nhãn khi dữ liệu được đánh dấu rõ là không phải mẫu.
  const isSample = reel.isSample !== false;

  // fps hiện nguyên giá trị: làm tròn (59.39 → "59.4") sẽ mâu thuẫn với badge MARGINAL ở biên.
  const fpsText = Number.isFinite(fps) ? String(fps) : DASH;
  const recoilText = formatNumber(verticalRecoilDeg, 2, '°');
  const syncText = formatSigned(syncOffsetMs, 0, ' ms');
  const deltaText = zoneDelta === null ? DASH : formatSigned(zoneDelta, 2, '°');
  const zoneText = zone || DASH;

  const marqueeText = `${isSample ? 'SAMPLE DATA · ' : ''}FPS ${fpsText} ${badge} · RECOIL ${recoilText} · SYNC ${syncText} · ZONE ${zoneText} Δ ${deltaText} · `;

  return (
    <div
      className="telemetry-hud"
      role="group"
      aria-label={`Telemetry HUD${isSample ? ' (sample data)' : ''}`}
    >
      <div className="telemetry-hud__header">
        <span className={`telemetry-hud__badge telemetry-hud__badge--${badge.toLowerCase()}`}>
          {badge}
        </span>
        {isSample && <span className="telemetry-hud__sample">Sample data</span>}
      </div>

      <dl className="telemetry-hud__grid">
        <div>
          <dt>FPS</dt>
          <dd>{fpsText}</dd>
        </div>
        <div>
          <dt>Vertical recoil</dt>
          <dd>{recoilText}</dd>
        </div>
        <div>
          <dt>Sync offset</dt>
          <dd>{syncText}</dd>
        </div>
        <div>
          <dt>Zone {zoneText} Δ</dt>
          <dd>{deltaText}</dd>
        </div>
      </dl>

      {/* Marquee chỉ trang trí, nội dung đã có trong <dl> nên ẩn khỏi screen reader. */}
      <div className="telemetry-hud__marquee" aria-hidden="true">
        <div className="telemetry-hud__marquee-track">
          <span>{marqueeText}</span>
          <span>{marqueeText}</span>
        </div>
      </div>
    </div>
  );
}
