import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkEnvLeaks, CheckEnvLeaksOutput } from '../src/tools/checkEnvLeaks.js';
import { spawn } from 'node:child_process';
import { LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/server';

const here = path.dirname(fileURLToPath(import.meta.url));

/** Minimal shape of the JSON-RPC replies this test reads (instead of `any`). */
interface RpcMessage {
  result: {
    tools: Array<{ name: string; outputSchema?: unknown }>;
    isError?: boolean;
    structuredContent?: unknown;
    content: Array<{ type: string; text: string }>;
  };
  error?: unknown;
}
let dir: string;

beforeAll(async () => {
  // Copy the committed fixture and add .env files (which .gitignore keeps out of the repo).
  dir = await mkdtemp(path.join(tmpdir(), 'leaky-'));
  await cp(path.join(here, 'fixtures', 'leaky'), dir, { recursive: true });
  await writeFile(path.join(dir, '.env'), 'DB_PASSWORD=hunter2hunter2\n');
  await writeFile(path.join(dir, '.env.example'), 'DB_PASSWORD=changeme\n');
  await writeFile(path.join(dir, '.gitignore'), 'node_modules/\n');
  await writeFile(
    path.join(dir, 'clean.ts'),
    [
      'export const ok = import.meta.env.VITE_KEY;',
      "export const field = { autoComplete: 'current-password', password: 'new-password' };",
      'export const deps = { "@aws-sdk/token-providers": "3.1189.0" };',
    ].join('\n'),
  );
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('checkEnvLeaks', () => {
  it('finds the planted secrets, herokuapp URL and un-ignored .env', async () => {
    const result = await checkEnvLeaks({ root: dir });
    expect(CheckEnvLeaksOutput.safeParse(result).success).toBe(true);

    const rules = result.findings.map((f) => `${f.file}:${f.rule}`);
    expect(rules).toContain('src/config.ts:aws-access-key');
    expect(rules).toContain('src/config.ts:hardcoded-secret');
    expect(rules).toContain('src/config.ts:herokuapp-url');
    expect(rules).toContain('.env:env-not-ignored');
  });

  it('does not flag env lookups, placeholders, .env.example or clean files', async () => {
    const { findings } = await checkEnvLeaks({ root: dir });
    expect(findings.some((f) => f.file === '.env.example')).toBe(false);
    expect(findings.some((f) => f.file === 'clean.ts')).toBe(false);
    const configLines = findings.filter((f) => f.file === 'src/config.ts').map((f) => f.line);
    expect(configLines).not.toContain(7); // process.env
    expect(configLines).not.toContain(8); // fake-… placeholder
  });

  it('redacts secret values in snippets', async () => {
    const { findings } = await checkEnvLeaks({ root: dir });
    const aws = findings.find((f) => f.rule === 'aws-access-key');
    expect(aws?.snippet).not.toContain('AKIAIOSFODNN7EXAMPLE');
    expect(aws?.snippet).toContain('[redacted]');
  });

  it('accepts .env once it is gitignored', async () => {
    await writeFile(path.join(dir, '.gitignore'), '.env\n');
    const { findings } = await checkEnvLeaks({ root: dir });
    expect(findings.some((f) => f.rule === 'env-not-ignored')).toBe(false);
    await writeFile(path.join(dir, '.gitignore'), 'node_modules/\n');
  });

  it('throws a readable error for a missing directory', async () => {
    await expect(checkEnvLeaks({ root: path.join(dir, 'nope') })).rejects.toThrow(/Directory not found/);
  });
});

describe('check_env_leaks over stdio (real process)', () => {
  it('speaks only JSON-RPC on stdout, returns structuredContent, and reports errors with isError', async () => {
    const tsx = path.join(here, '..', 'node_modules', 'tsx', 'dist', 'cli.mjs');
    const child = spawn(process.execPath, [tsx, path.join(here, '..', 'src', 'stdio.ts')], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const stdoutLines: string[] = [];
    let buf = '';
    const waiters = new Map<number, (msg: RpcMessage) => void>();
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      buf += chunk;
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        stdoutLines.push(line);
        const msg = JSON.parse(line); // throws if anything non-JSON hits stdout
        if (typeof msg.id === 'number') waiters.get(msg.id)?.(msg);
      }
    });
    child.stderr.resume(); // logs go here

    let nextId = 1;
    const rpc = (method: string, params: unknown) =>
      new Promise<RpcMessage>((resolve) => {
        const id = nextId++;
        waiters.set(id, resolve);
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      });

    try {
      const init = await rpc('initialize', {
        protocolVersion: LATEST_PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: 'vitest', version: '0' },
      });
      expect(init.error).toBeUndefined();
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

      const list = await rpc('tools/list', {});
      const tool = list.result.tools.find((t) => t.name === 'check_env_leaks');
      expect(tool?.outputSchema).toBeDefined();

      const ok = await rpc('tools/call', { name: 'check_env_leaks', arguments: { root: dir } });
      expect(ok.result.isError).toBeFalsy();
      expect(CheckEnvLeaksOutput.safeParse(ok.result.structuredContent).success).toBe(true);

      const bad = await rpc('tools/call', { name: 'check_env_leaks', arguments: { root: path.join(dir, 'missing') } });
      expect(bad.result.isError).toBe(true);
      expect(bad.result.content[0]?.text).toMatch(/Directory not found/);

      // Every stdout line was valid JSON-RPC.
      expect(stdoutLines.every((l) => JSON.parse(l).jsonrpc === '2.0')).toBe(true);
      expect(child.exitCode).toBeNull(); // still alive after an error
    } finally {
      child.kill();
    }
  }, 30_000);
});
