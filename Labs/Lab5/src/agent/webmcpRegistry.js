import { z } from 'zod';
import { getBanTimeline, getEvidenceReels } from '../lib/api.js';
import { compareMilestone } from '../lib/timeline.js';
import {
  FPS_MARGINAL_MIN,
  FPS_NOMINAL_MIN,
  calcZoneDelta,
  getFpsBadge,
} from '../lib/telemetry.js';

// Registry tool WebMCP của HW2 (rules 8, 13.4). Mảng định nghĩa tool, đăng ký qua 1 hook duy nhất
// (src/hooks/useWebMcpRegistry.js). Tool S3 (searchEvidenceClips, sendSupportMessage) giữ ở hook cũ.

const SAMPLE_LABEL = 'sample data';
const MAX_TITLE_LENGTH = 120;
const MAX_RESULTS = 20;
const MAX_EVENT_LENGTH = 400;

// Text không tin cậy: field riêng, cắt độ dài, không ghép vào câu hướng dẫn (rules 13.4.2).
const clip = (text, max) => (typeof text === 'string' ? text.slice(0, max) : '');

// ---------- queryEvidenceTelemetry (read-only) ----------

const telemetryInput = z
  .object({
    reelId: z.string().trim().regex(/^[a-f0-9]{24}$/i, 'reelId must be a 24-character hex id').optional(),
    playerTag: z.string().trim().min(1).max(50).optional(),
  })
  .strict();

function toTelemetry(reel) {
  const isSample = reel.isSample !== false;
  return {
    reelId: reel._id,
    isSample,
    dataLabel: isSample ? SAMPLE_LABEL : 'recorded data',
    playerTag: reel.playerTag,
    stage: reel.stage,
    zone: reel.zone ?? null,
    fps: reel.fps,
    fpsBadge: getFpsBadge(reel.fps),
    verticalRecoilDeg: reel.verticalRecoilDeg,
    zoneRecoilDeltaDeg: calcZoneDelta(reel.verticalRecoilDeg, reel.zone),
    syncOffsetMs: reel.syncOffsetMs ?? null,
    untrusted: { title: clip(reel.title, MAX_TITLE_LENGTH) },
  };
}

const queryEvidenceTelemetry = {
  name: 'queryEvidenceTelemetry',
  title: 'Query evidence telemetry',
  description:
    'Read fps badge, vertical recoil, zone recoil delta and sync offset for evidence reels. ' +
    'Values are sample data for a class lab, not measurements of real players, and do not indicate cheating.',
  inputSchema: {
    type: 'object',
    properties: {
      reelId: { type: 'string', pattern: '^[a-fA-F0-9]{24}$', description: 'Optional reel _id.' },
      playerTag: { type: 'string', minLength: 1, maxLength: 50, description: 'Optional exact player tag.' },
    },
    required: [],
    additionalProperties: false,
  },
  readOnlyHint: true,
  annotations: { readOnlyHint: true },
  createExecute: () =>
    async function execute(params = {}, client) {
      const { reelId, playerTag } = telemetryInput.parse(params ?? {});
      const reels = await getEvidenceReels({ signal: client?.signal });
      const matched = reels.filter(
        (reel) => (!reelId || reel._id === reelId) && (!playerTag || reel.playerTag === playerTag),
      );

      return {
        dataLabel: SAMPLE_LABEL,
        notice: 'Sample telemetry for a class lab. Not evidence of cheating or innocence.',
        thresholds: { fpsNominalMin: FPS_NOMINAL_MIN, fpsMarginalMin: FPS_MARGINAL_MIN },
        total: matched.length,
        reels: matched.slice(0, MAX_RESULTS).map(toTelemetry),
      };
    },
};

// ---------- compareBanTimeline (read-only) ----------

const timelineInput = z
  .object({
    reelId: z.string().trim().regex(/^[a-f0-9]{24}$/i, 'reelId must be a 24-character hex id'),
  })
  .strict();

const compareBanTimeline = {
  name: 'compareBanTimeline',
  title: 'Compare ban timeline',
  description:
    'Compare the case timeline milestones (each with its source link) against the handcam timestamp of one evidence reel. ' +
    'Only reports date order in days. Timestamps are sample data for a class lab and do not indicate cheating.',
  inputSchema: {
    type: 'object',
    properties: {
      reelId: { type: 'string', pattern: '^[a-fA-F0-9]{24}$', description: 'Evidence reel _id.' },
    },
    required: ['reelId'],
    additionalProperties: false,
  },
  readOnlyHint: true,
  annotations: { readOnlyHint: true },
  createExecute: () =>
    async function execute(params = {}, client) {
      const { reelId } = timelineInput.parse(params ?? {});
      // Gọi endpoint agent (rate limit 100 req/phút) để lấy mốc kèm nguồn từ server.
      const data = await getBanTimeline(reelId, { signal: client?.signal });
      const isSample = data.isSample !== false;

      return {
        dataLabel: SAMPLE_LABEL,
        notice:
          'Date comparison only. handcamTimestamp is the sample record creation time, not a verified recording time. ' +
          'Not evidence of cheating or innocence.',
        reelId: data.reelId,
        isSample,
        reelDataLabel: isSample ? SAMPLE_LABEL : 'recorded data',
        playerTag: data.playerTag,
        stage: data.stage,
        handcamTimestamp: data.handcamTimestamp ?? null,
        milestones: data.timeline.map((milestone) => ({
          id: milestone.id,
          date: milestone.date ?? null,
          ...compareMilestone(milestone.date, data.handcamTimestamp),
          source: milestone.source,
          sourceTitle: milestone.sourceTitle,
          event: clip(milestone.event, MAX_EVENT_LENGTH),
        })),
        untrusted: { title: clip(data.untrusted?.title, MAX_TITLE_LENGTH) },
      };
    },
};

// Định nghĩa tool. `createExecute(deps)` nhận phụ thuộc từ React (ví dụ dispatch) khi hook đăng ký.
export const webMcpToolDefinitions = [queryEvidenceTelemetry, compareBanTimeline];

export function buildWebMcpTools(deps = {}) {
  return webMcpToolDefinitions.map(({ createExecute, ...definition }) => ({
    ...definition,
    execute: createExecute(deps),
  }));
}

// Đăng ký danh sách tool vào modelContext; trả về hàm cleanup (rules 8.2, 8.4).
// Tách khỏi hook để test được không cần React.
export function registerWebMcpTools(mc, tools) {
  if (!mc || typeof mc.registerTool !== 'function') {
    return () => {};
  }

  const controller = new AbortController();
  for (const tool of tools) {
    try {
      Promise.resolve(mc.registerTool(tool, { signal: controller.signal })).catch((error) => {
        if (!controller.signal.aborted) {
          console.error(`Could not register the ${tool.name} WebMCP tool.`, error);
        }
      });
    } catch (error) {
      console.error(`Could not register the ${tool.name} WebMCP tool.`, error);
    }
  }

  return () => {
    controller.abort(); // spec hiện hành: abort signal → gỡ tool
    if (typeof mc.unregisterTool === 'function') {
      for (const tool of tools) {
        try {
          Promise.resolve(mc.unregisterTool(tool.name)).catch(() => {});
        } catch {
          // API cũ có thể throw nếu tool đã được gỡ bằng signal; bỏ qua.
        }
      }
    }
  };
}
