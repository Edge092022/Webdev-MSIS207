import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MockLanguageModelV4 } from 'ai/test';
import type { LanguageModelV4GenerateResult } from '@ai-sdk/provider';
import { createQaAgent, MAX_STEPS, runWithApproval, type AskApproval } from '../createQaAgent.js';
import { previewPatch, resolveInside } from '../tools/applyPatch.js';

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};

const toolCallTurn = (input: object): LanguageModelV4GenerateResult => ({
  content: [{ type: 'tool-call', toolCallId: 'call-1', toolName: 'applyPatch', input: JSON.stringify(input) }],
  finishReason: { unified: 'tool-calls', raw: 'tool_calls' },
  usage,
  warnings: [],
});
const textTurn = (text: string): LanguageModelV4GenerateResult => ({
  content: [{ type: 'text', text }],
  finishReason: { unified: 'stop', raw: 'stop' },
  usage,
  warnings: [],
});

const ORIGINAL = '<div className="post__option" onClick={like}>Like</div>\n';
const patchInput = {
  path: 'src/Like.tsx',
  find: '<div className="post__option" onClick={like}>Like</div>',
  replace: '<button type="button" className="post__option" onClick={like}>Like</button>',
  reason: 'WCAG 2.1.1: clickable div is not keyboard accessible',
};

let root: string;
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'qa-agent-'));
  await writeFile(path.join(root, 'package.json'), '{}');
  await import('node:fs/promises').then((fs) => fs.mkdir(path.join(root, 'src')));
  await writeFile(path.join(root, 'src', 'Like.tsx'), ORIGINAL);
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

function agentWith(turns: LanguageModelV4GenerateResult[]) {
  const model = new MockLanguageModelV4({ doGenerate: turns });
  return { model, agent: createQaAgent({ model, auditTools: {}, workspaceRoot: root }) };
}

describe('applyPatch helpers', () => {
  it('builds a unified diff without writing', async () => {
    const p = await previewPatch(root, patchInput);
    expect(p.diff).toContain('-<div className="post__option" onClick={like}>Like</div>');
    expect(p.diff).toContain('+<button type="button"');
    expect(await readFile(path.join(root, 'src', 'Like.tsx'), 'utf8')).toBe(ORIGINAL);
  });

  it('refuses paths outside the workspace and protected files', () => {
    expect(() => resolveInside(root, '../escape.ts')).toThrow(/outside the workspace/);
    expect(() => resolveInside(root, path.resolve(root, '..', 'x.ts'))).toThrow(/outside the workspace/);
    expect(() => resolveInside(root, '.env')).toThrow(/protected/);
    expect(() => resolveInside(root, 'node_modules/a/index.js')).toThrow(/protected/);
  });

  it('rejects an ambiguous or missing find string', async () => {
    await expect(previewPatch(root, { ...patchInput, find: 'nope' })).rejects.toThrow(/found 0/);
  });
});

describe('ToolLoopAgent approval flow', () => {
  it(`is configured with stopWhen=${MAX_STEPS} steps and applyPatch requires user approval`, () => {
    const { agent } = agentWith([textTurn('ok')]);
    const settings = (agent as unknown as { settings: { toolApproval: unknown; stopWhen: unknown } }).settings;
    expect(settings.toolApproval).toEqual({ applyPatch: 'user-approval' });
    expect(settings.stopWhen).toBeDefined();
  });

  it('does NOT write the file when the user denies', async () => {
    const { agent } = agentWith([toolCallTurn(patchInput), textTurn('Left the file unchanged.')]);
    const ask = vi.fn<AskApproval>(async () => false);

    const { text } = await runWithApproval(agent, 'fix it', ask, root);

    expect(ask).toHaveBeenCalledOnce();
    expect(ask.mock.calls[0]?.[0].diff).toContain('+<button type="button"');
    expect(await readFile(path.join(root, 'src', 'Like.tsx'), 'utf8')).toBe(ORIGINAL);
    expect(text).toBe('Left the file unchanged.');
  });

  it('writes the file only after the user approves', async () => {
    const { agent } = agentWith([toolCallTurn(patchInput), textTurn('Fixed 1 issue.')]);
    const ask = vi.fn<AskApproval>(async () => true);

    const { text } = await runWithApproval(agent, 'fix it', ask, root);

    expect(ask).toHaveBeenCalledOnce();
    expect(await readFile(path.join(root, 'src', 'Like.tsx'), 'utf8')).toContain('<button type="button"');
    expect(text).toBe('Fixed 1 issue.');
  });

  it('auto-denies a patch that cannot apply, without asking', async () => {
    const { agent } = agentWith([toolCallTurn({ ...patchInput, path: '../outside.ts' }), textTurn('Could not patch.')]);
    const ask = vi.fn<AskApproval>(async () => true);

    await runWithApproval(agent, 'fix it', ask, root);
    expect(ask).not.toHaveBeenCalled();
  });
});
