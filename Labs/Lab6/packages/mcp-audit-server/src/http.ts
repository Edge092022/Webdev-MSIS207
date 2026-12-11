#!/usr/bin/env node
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import {
  WebStandardStreamableHTTPServerTransport,
  hostHeaderValidationResponse,
  localhostAllowedHostnames,
  localhostAllowedOrigins,
  originValidationResponse,
} from '@modelcontextprotocol/server';
import { createAuditServer } from './server.js';

export const HOST = '127.0.0.1';
const MCP_PATH = '/mcp';

/** Extra allowed origin hostnames, e.g. MCP_ALLOWED_ORIGINS=inspector.local */
function allowedOrigins(): string[] {
  const extra = (process.env.MCP_ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return [...localhostAllowedOrigins(), ...extra];
}

/**
 * Web-standard handler: Host + Origin checks (DNS-rebinding / CSRF defence → 403),
 * then a stateless Streamable HTTP transport with a fresh server per request.
 */
export async function handleMcpRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);
  if (url.pathname !== MCP_PATH) {
    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { 'content-type': 'application/json' } });
  }

  const badOrigin = originValidationResponse(req, allowedOrigins());
  if (badOrigin) return badOrigin; // 403
  const badHost = hostHeaderValidationResponse(req, localhostAllowedHostnames());
  if (badHost) return badHost;

  const server = createAuditServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    void server.close();
  }
}

function toWebRequest(req: IncomingMessage): Request {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
    else if (v !== undefined) headers.set(k, v);
  }
  const method = req.method ?? 'GET';
  const hasBody = method !== 'GET' && method !== 'HEAD';
  return new Request(`http://${req.headers.host ?? HOST}${req.url ?? '/'}`, {
    method,
    headers,
    body: hasBody ? (Readable.toWeb(req) as ReadableStream<Uint8Array>) : undefined,
    duplex: 'half',
  } as RequestInit);
}

async function writeWebResponse(res: ServerResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  if (response.body) {
    for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) res.write(chunk);
  }
  res.end();
}

/** Start the HTTP entry, bound to 127.0.0.1 only (never 0.0.0.0). */
export function startHttpServer(port = Number(process.env.MCP_HTTP_PORT ?? 3333)): Promise<Server> {
  const httpServer = createServer((req, res) => {
    handleMcpRequest(toWebRequest(req))
      .then((response) => writeWebResponse(res, response))
      .catch((err: unknown) => {
        console.error('[mcp-audit-server/http] request failed:', err);
        if (!res.headersSent) res.statusCode = 500;
        res.end();
      });
  });
  return new Promise((resolve) => {
    httpServer.listen(port, HOST, () => resolve(httpServer));
  });
}

// Run directly: `tsx src/http.ts`
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const server = await startHttpServer();
  const addr = server.address();
  console.error(`[mcp-audit-server] Streamable HTTP on http://${HOST}:${typeof addr === 'object' && addr ? addr.port : '?'}${MCP_PATH}`);
}
