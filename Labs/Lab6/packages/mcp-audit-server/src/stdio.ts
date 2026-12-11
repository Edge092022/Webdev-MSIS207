#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { createAuditServer } from './server.js';

// stdout carries JSON-RPC only. Every log line goes to stderr via console.error.
const server = createAuditServer();
const transport = new StdioServerTransport();

process.on('uncaughtException', (err) => console.error('[mcp-audit-server] uncaught:', err));
process.on('unhandledRejection', (err) => console.error('[mcp-audit-server] unhandled rejection:', err));

await server.connect(transport);
console.error('[mcp-audit-server] ready on stdio');
