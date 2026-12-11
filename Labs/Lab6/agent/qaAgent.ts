import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { fileURLToPath } from 'node:url';
import { google } from '@ai-sdk/google';
import { createQaAgent, runWithApproval, type AskApproval } from './createQaAgent.js';
import { connectAuditServer } from './tools/auditMcp.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(process.env.QA_WORKSPACE ?? path.join(here, '..'));

function requireEnv() {
  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const modelId = process.env.QA_MODEL;
  const missing = [!key && 'GOOGLE_GENERATIVE_AI_API_KEY', !modelId && 'QA_MODEL'].filter(Boolean);
  if (missing.length > 0 || !modelId) {
    throw new Error(
      `Missing ${missing.join(' and ')}. Copy agent/.env.example to agent/.env and fill it in (see agent/README.md).`,
    );
  }
  return { modelId };
}

async function main() {
  const { modelId } = requireEnv();
  const targets = process.argv.slice(2);
  const dirs = targets.length > 0 ? targets : ['apps/web/src', 'apps/api/src'];

  const audit = await connectAuditServer();
  const rl = createInterface({ input: stdin, output: stdout });

  const ask: AskApproval = async ({ toolName, input, diff }) => {
    console.log(`\n=== ${toolName} wants to write ===`);
    if (input && typeof input === 'object' && 'reason' in input) console.log(`Reason: ${String(input.reason)}`);
    console.log(diff);
    const answer = (await rl.question('Apply this patch? [y/N] ')).trim().toLowerCase();
    return answer === 'y' || answer === 'yes';
  };

  try {
    const agent = createQaAgent({ model: google(modelId), auditTools: audit.tools, workspaceRoot: WORKSPACE });
    const prompt = `Workspace root: ${WORKSPACE}\nAudit these directories (absolute paths): ${dirs
      .map((d) => path.resolve(WORKSPACE, d))
      .join(', ')}.\napplyPatch paths are relative to the workspace root.`;
    const { text } = await runWithApproval(agent, prompt, ask, WORKSPACE);
    console.log(`\n${text}`);
  } finally {
    rl.close();
    await audit.close();
  }
}

main().catch((err: unknown) => {
  console.error(`[qa-agent] ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
