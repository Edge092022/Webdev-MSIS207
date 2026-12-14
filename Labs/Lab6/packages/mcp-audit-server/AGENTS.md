# AGENTS.md – packages/mcp-audit-server

Inherits [../../AGENTS.md](../../AGENTS.md). Rules here apply only to the MCP server.

## Stack

`@modelcontextprotocol/server` 2.5, Zod 4, stdio and Streamable HTTP transports.

## Commands

- `npm run typecheck`, `npm test`
- `npm start` (stdio), `npm run start:http` (`http://127.0.0.1:3333/mcp`)

## Rules

- Register tools with `server.registerTool(name, { inputSchema, outputSchema }, cb)`. Never `server.tool()` or `SSEServerTransport`.
- The stdio server writes only JSON-RPC to stdout. Logs go to stderr (`console.error`); ESLint blocks other `console` calls in `src/`.
- Tool failures return `isError: true` with a readable message. Do not throw out of a tool callback.
- The HTTP transport binds to 127.0.0.1 and rejects an unknown `Origin` or `Host` with 403.
- `test/fixtures/` holds deliberately broken code (fake secrets, `<div onClick>`). Do not "fix" it, and keep it out of lint.
