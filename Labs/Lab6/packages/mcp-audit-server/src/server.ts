import { McpServer, type CallToolResult } from '@modelcontextprotocol/server';
import { CheckEnvLeaksInput, CheckEnvLeaksOutput, checkEnvLeaks } from './tools/checkEnvLeaks.js';
import { AuditWcagButtonsInput, AuditWcagButtonsOutput, auditWcagButtons } from './tools/auditWcagButtons.js';

/** Expected failures become a tool error result — the process never crashes. */
export function toolError(err: unknown): CallToolResult {
  const message = err instanceof Error ? err.message : String(err);
  console.error('[mcp-audit-server] tool error:', message);
  return { isError: true, content: [{ type: 'text', text: message }] };
}

/** Build a fresh server with all audit tools registered (used by stdio and HTTP entries). */
export function createAuditServer(): McpServer {
  const server = new McpServer({ name: 'mcp-audit-server', version: '0.1.0' });

  server.registerTool(
    'check_env_leaks',
    {
      title: 'Check env & secret leaks',
      description:
        'Scan a directory for hardcoded API keys/secrets, .env files not covered by .gitignore, and *.herokuapp.com URLs. Secret values are redacted in the output.',
      inputSchema: CheckEnvLeaksInput,
      outputSchema: CheckEnvLeaksOutput,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (args) => {
      try {
        const result = await checkEnvLeaks(args);
        const summary = `${result.findings.length} finding(s) in ${result.scannedFiles} file(s) under ${result.root}`;
        return { content: [{ type: 'text', text: `${summary}\n${JSON.stringify(result.findings, null, 2)}` }], structuredContent: result };
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'audit_wcag_buttons',
    {
      title: 'Audit WCAG buttons',
      description:
        'Scan .tsx/.jsx files for clickable non-interactive elements (<div onClick>), buttons without an accessible name, and buttons without an explicit type.',
      inputSchema: AuditWcagButtonsInput,
      outputSchema: AuditWcagButtonsOutput,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (args) => {
      try {
        const result = await auditWcagButtons(args);
        const { errors, warnings } = result.summary;
        const summary = `${errors} error(s), ${warnings} warning(s) in ${result.scannedFiles} file(s) under ${result.root}`;
        return { content: [{ type: 'text', text: `${summary}\n${JSON.stringify(result.issues, null, 2)}` }], structuredContent: result };
      } catch (err) {
        return toolError(err);
      }
    },
  );

  return server;
}
