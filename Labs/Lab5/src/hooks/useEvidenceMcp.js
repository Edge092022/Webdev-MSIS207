import { useEffect } from 'react';
import { z } from 'zod';
import { getEvidenceReels } from '../lib/api.js';

const toolName = 'searchEvidenceClips';
const searchInputSchema = z
  .object({
    query: z.string().trim().min(1).max(100),
  })
  .strict();

const toolInputSchema = {
  type: 'object',
  properties: {
    query: {
      type: 'string',
      minLength: 1,
      maxLength: 100,
      description: 'Text to search in clip titles, player tags, and stages.',
    },
  },
  required: ['query'],
  additionalProperties: false,
};

export function useEvidenceMcp() {
  useEffect(() => {
    const mc = document.modelContext ?? navigator.modelContext;
    if (!mc) {
      return undefined;
    }
    if (typeof mc.registerTool !== 'function') {
      console.error('The available WebMCP context does not support registerTool().');
      return undefined;
    }

    const controller = new AbortController();
    const tool = {
      name: toolName,
      title: 'Search evidence clips',
      description: 'Find evidence clips by title, player tag, or stage.',
      inputSchema: toolInputSchema,
      annotations: { readOnlyHint: true },
      readOnlyHint: true,
      async execute(params, { signal } = {}) {
        const { query } = searchInputSchema.parse(params);
        const normalizedQuery = query.toLowerCase();
        const reels = await getEvidenceReels({ signal });

        return reels
          .filter((reel) =>
            [reel.title, reel.playerTag, reel.stage]
              .filter((value) => typeof value === 'string')
              .some((value) => value.toLowerCase().includes(normalizedQuery)),
          )
          .map((reel) => ({
            _id: reel._id,
            title: reel.title,
            videoUrl: reel.videoUrl,
            playerTag: reel.playerTag,
            stage: reel.stage,
            fps: reel.fps,
            verticalRecoilDeg: reel.verticalRecoilDeg,
            endorsements: reel.endorsements,
          }));
      },
    };

    try {
      Promise.resolve(mc.registerTool(tool, { signal: controller.signal })).catch((error) => {
        if (!controller.signal.aborted) {
          console.error('Could not register the searchEvidenceClips WebMCP tool.', error);
        }
      });
    } catch (error) {
      console.error('Could not register the searchEvidenceClips WebMCP tool.', error);
    }

    return () => {
      controller.abort();
      if (typeof mc.unregisterTool === 'function') {
        try {
          Promise.resolve(mc.unregisterTool(toolName)).catch((error) => {
            console.error('Could not unregister the searchEvidenceClips WebMCP tool.', error);
          });
        } catch (error) {
          console.error('Could not unregister the searchEvidenceClips WebMCP tool.', error);
        }
      }
    };
  }, []);
}
