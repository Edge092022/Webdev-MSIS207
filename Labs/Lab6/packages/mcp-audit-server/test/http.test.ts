import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/server';
import { HOST, handleMcpRequest, startHttpServer } from '../src/http.js';
import { AuditWcagButtonsOutput } from '../src/tools/auditWcagButtons.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };

const rpc = (id: number, method: string, params: unknown) => JSON.stringify({ jsonrpc: '2.0', id, method, params });
const initialize = rpc(1, 'initialize', {
  protocolVersion: LATEST_PROTOCOL_VERSION,
  capabilities: {},
  clientInfo: { name: 'vitest', version: '0' },
});

describe('handleMcpRequest (Origin / Host checks)', () => {
  it('403 for a foreign Origin (DNS rebinding / CSRF)', async () => {
    const res = await handleMcpRequest(
      new Request('http://127.0.0.1:3333/mcp', {
        method: 'POST',
        headers: { ...headers, origin: 'https://evil.example' },
        body: initialize,
      }),
    );
    expect(res.status).toBe(403);
  });

  it('403 for the opaque "null" origin', async () => {
    const res = await handleMcpRequest(
      new Request('http://127.0.0.1:3333/mcp', { method: 'POST', headers: { ...headers, origin: 'null' }, body: initialize }),
    );
    expect(res.status).toBe(403);
  });

  it('allows a localhost Origin', async () => {
    const res = await handleMcpRequest(
      new Request('http://127.0.0.1:3333/mcp', {
        method: 'POST',
        // A bare fetch Request has no Host header; a real socket request always does.
        headers: { ...headers, host: '127.0.0.1:3333', origin: 'http://localhost:5173' },
        body: initialize,
      }),
    );
    expect(res.status).toBe(200);
  });

  it('403 for a foreign Host header (DNS rebinding)', async () => {
    const res = await handleMcpRequest(
      new Request('http://127.0.0.1:3333/mcp', {
        method: 'POST',
        headers: { ...headers, host: 'attacker.example:3333' },
        body: initialize,
      }),
    );
    expect(res.status).toBe(403);
  });

  it('404 outside /mcp', async () => {
    const res = await handleMcpRequest(new Request('http://127.0.0.1:3333/other'));
    expect(res.status).toBe(404);
  });
});

describe('Streamable HTTP server (real socket)', () => {
  let server: Awaited<ReturnType<typeof startHttpServer>>;
  let base: string;

  beforeAll(async () => {
    server = await startHttpServer(0);
    const addr = server.address() as AddressInfo;
    base = `http://${HOST}:${addr.port}/mcp`;
  });
  afterAll(() => new Promise<void>((r) => server.close(() => r())));

  it('binds to 127.0.0.1 only', () => {
    expect((server.address() as AddressInfo).address).toBe('127.0.0.1');
  });

  it('serves tools/call for audit_wcag_buttons with structuredContent', async () => {
    const init = await fetch(base, { method: 'POST', headers, body: initialize });
    expect(init.status).toBe(200);

    const list = await fetch(base, { method: 'POST', headers, body: rpc(2, 'tools/list', {}) });
    const tools = ((await list.json()) as { result: { tools: { name: string; outputSchema?: unknown }[] } }).result.tools;
    expect(tools.map((t) => t.name).sort()).toEqual(['audit_wcag_buttons', 'check_env_leaks']);
    expect(tools.every((t) => t.outputSchema)).toBe(true);

    const call = await fetch(base, {
      method: 'POST',
      headers,
      body: rpc(3, 'tools/call', { name: 'audit_wcag_buttons', arguments: { root: path.join(here, 'fixtures', 'inaccessible') } }),
    });
    const body = (await call.json()) as { result: { isError?: boolean; structuredContent: unknown } };
    expect(body.result.isError).toBeFalsy();
    expect(AuditWcagButtonsOutput.safeParse(body.result.structuredContent).success).toBe(true);
  });

  it('returns isError (not a crash) for a bad path', async () => {
    const call = await fetch(base, {
      method: 'POST',
      headers,
      body: rpc(4, 'tools/call', { name: 'audit_wcag_buttons', arguments: { root: path.join(here, 'missing') } }),
    });
    const body = (await call.json()) as { result: { isError?: boolean; content: { text: string }[] } };
    expect(body.result.isError).toBe(true);
    expect(body.result.content[0]?.text).toMatch(/Directory not found/);
  });
});
