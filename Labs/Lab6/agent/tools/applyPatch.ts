import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tool } from 'ai';
import { createTwoFilesPatch } from 'diff';
import { z } from 'zod';

export const ApplyPatchInput = z.object({
  path: z.string().min(1).describe('File path relative to the workspace root'),
  find: z.string().min(1).describe('Exact text to replace; must occur exactly once in the file'),
  replace: z.string().describe('Replacement text'),
  reason: z.string().min(1).describe('Why this change fixes the reported issue'),
});
export type ApplyPatchInput = z.infer<typeof ApplyPatchInput>;

/** Resolve `rel` inside `root`; refuse anything that escapes it (../, absolute paths, other drives). */
export function resolveInside(root: string, rel: string): string {
  const base = path.resolve(root);
  const target = path.resolve(base, rel);
  const relative = path.relative(base, target);
  if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Refusing to touch a path outside the workspace: ${rel}`);
  }
  if (/(^|[\\/])(\.env(\..*)?|node_modules|\.git)([\\/]|$)/.test(relative)) {
    throw new Error(`Refusing to edit protected path: ${rel}`);
  }
  return target;
}

export interface PatchPreview {
  file: string;
  before: string;
  after: string;
  diff: string;
}

/** Build the unified diff for a proposed edit without writing anything. */
export async function previewPatch(root: string, input: ApplyPatchInput): Promise<PatchPreview> {
  const file = resolveInside(root, input.path);
  const before = await readFile(file, 'utf8');
  const count = before.split(input.find).length - 1;
  if (count !== 1) {
    throw new Error(`"find" must match exactly once in ${input.path} (found ${count}).`);
  }
  const after = before.replace(input.find, () => input.replace);
  const diff = createTwoFilesPatch(`a/${input.path}`, `b/${input.path}`, before, after, undefined, undefined, { context: 3 });
  return { file, before, after, diff };
}

/**
 * The write tool. It only runs after the user approves it: the agent sets
 * `toolApproval: { applyPatch: 'user-approval' }`, so the SDK stops and asks first.
 * The file is re-read and the diff recomputed, so a stale approval cannot clobber edits.
 */
export function createApplyPatchTool(root: string) {
  return tool({
    description:
      'Propose a small edit to one file by exact find/replace. The user sees the unified diff and must approve before anything is written.',
    inputSchema: ApplyPatchInput,
    execute: async (input) => {
      const preview = await previewPatch(root, input);
      await writeFile(preview.file, preview.after, 'utf8');
      return { applied: true as const, path: input.path, diff: preview.diff };
    },
  });
}
