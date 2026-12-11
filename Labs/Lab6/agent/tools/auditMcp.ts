import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMCPClient } from '@ai-sdk/mcp';
import { StdioMCPTransport } from '@ai-sdk/mcp/mcp-stdio';

const here = path.dirname(fileURLToPath(import.meta.url));
export const AUDIT_SERVER_DIR = path.resolve(here, '..', '..', 'packages', 'mcp-audit-server');
export const AUDIT_TOOL_NAMES = ['check_env_leaks', 'audit_wcag_buttons'] as const;

/**
 * Spawn mcp-audit-server over stdio and expose its two tools to the agent.
 * The server's own tsx is used so no global install is needed.
 */
export async function connectAuditServer() {
  const requireFromServer = createRequire(path.join(AUDIT_SERVER_DIR, 'package.json'));
  let tsxCli: string;
  try {
    tsxCli = requireFromServer.resolve('tsx/cli');
  } catch {
    throw new Error(`mcp-audit-server dependencies missing. Run "npm install" in ${AUDIT_SERVER_DIR}.`);
  }

  const client = await createMCPClient({
    transport: new StdioMCPTransport({
      command: process.execPath,
      args: [tsxCli, path.join(AUDIT_SERVER_DIR, 'src', 'stdio.ts')],
      cwd: AUDIT_SERVER_DIR,
      stderr: 'inherit', // server logs (console.error) show up in this terminal
    }),
    clientName: 'lab6-qa-agent',
  });

  const all = await client.tools();
  const tools = Object.fromEntries(
    Object.entries(all).filter(([name]) => (AUDIT_TOOL_NAMES as readonly string[]).includes(name)),
  );
  const missing = AUDIT_TOOL_NAMES.filter((n) => !(n in tools));
  if (missing.length > 0) {
    await client.close();
    throw new Error(`mcp-audit-server is missing tool(s): ${missing.join(', ')}`);
  }
  return { tools, close: () => client.close() };
}
