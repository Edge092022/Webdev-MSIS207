import { isStepCount, ToolLoopAgent, type LanguageModel, type ModelMessage, type ToolSet } from 'ai';
import { createApplyPatchTool, ApplyPatchInput, previewPatch } from './tools/applyPatch.js';

export const MAX_STEPS = 20;

export const QA_INSTRUCTIONS = `You are a QA agent for a React 19 + Express 5 lab project.
1. Run check_env_leaks and audit_wcag_buttons on the directories you are given.
2. Report every finding grouped by severity, with file:line.
3. For WCAG issues you are confident about, propose a minimal fix with applyPatch (one small find/replace per call).
   Never touch .env files, lockfiles or test fixtures. Never try to "fix" a leaked secret by editing it — tell the human to rotate it.
4. Finish with a short summary of what was fixed and what still needs a human.`;

/** ToolLoopAgent: audit MCP tools + applyPatch, at most 20 steps, applyPatch gated by user approval. */
export function createQaAgent({ model, auditTools, workspaceRoot }: { model: LanguageModel; auditTools: ToolSet; workspaceRoot: string }) {
  const tools = { ...auditTools, applyPatch: createApplyPatchTool(workspaceRoot) };
  return new ToolLoopAgent({
    model,
    instructions: QA_INSTRUCTIONS,
    tools,
    stopWhen: isStepCount(MAX_STEPS),
    toolApproval: { applyPatch: 'user-approval' },
  });
}

export interface ApprovalPrompt {
  approvalId: string;
  toolName: string;
  input: unknown;
  /** Unified diff for applyPatch, or the reason it cannot be applied. */
  diff: string;
}

/** Decide one pending approval. Return true only when the human said yes. */
export type AskApproval = (req: ApprovalPrompt) => Promise<boolean>;

/**
 * Run the agent; whenever it stops on a tool-approval request, show the diff,
 * ask the human, send the decision back, and continue. Denied patches are never written.
 */
export async function runWithApproval(
  agent: ReturnType<typeof createQaAgent>,
  prompt: string,
  ask: AskApproval,
  workspaceRoot: string,
  maxRounds = 10,
) {
  const messages: ModelMessage[] = [{ role: 'user', content: prompt }];
  for (let round = 0; round < maxRounds; round++) {
    const result = await agent.generate({ messages });
    messages.push(...result.response.messages);

    const pending = result.content.filter((part) => part.type === 'tool-approval-request');
    if (pending.length === 0) return { text: result.text, messages };

    const decisions = [];
    for (const req of pending) {
      let diff: string;
      const parsed = ApplyPatchInput.safeParse(req.toolCall.input);
      if (req.toolCall.toolName === 'applyPatch' && parsed.success) {
        diff = await previewPatch(workspaceRoot, parsed.data).then(
          (p) => p.diff,
          (err: unknown) => `Cannot apply: ${err instanceof Error ? err.message : String(err)}`,
        );
      } else {
        diff = JSON.stringify(req.toolCall.input, null, 2);
      }
      const approved = diff.startsWith('Cannot apply:')
        ? false
        : await ask({ approvalId: req.approvalId, toolName: req.toolCall.toolName, input: req.toolCall.input, diff });
      decisions.push({
        type: 'tool-approval-response' as const,
        approvalId: req.approvalId,
        approved,
        reason: approved ? 'Approved by user' : 'Rejected by user',
      });
    }
    messages.push({ role: 'tool', content: decisions });
  }
  throw new Error(`Stopped after ${maxRounds} approval rounds.`);
}
