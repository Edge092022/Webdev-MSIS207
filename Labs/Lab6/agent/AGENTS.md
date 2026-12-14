# AGENTS.md – agent

Inherits [../AGENTS.md](../AGENTS.md). Rules here apply only to the QA agent.

## Stack

`ai` 7 (`ToolLoopAgent`), `@ai-sdk/google` (model from `QA_MODEL`), `@ai-sdk/mcp` client for the audit server.

## Commands

- `npm run typecheck`, `npm test` (uses `MockLanguageModelV4`, no API key)
- `npm start` needs `GOOGLE_GENERATIVE_AI_API_KEY` and `QA_MODEL` in `.env`

## Rules

- The loop is bounded with `stopWhen: isStepCount(...)`. Never remove the cap.
- `applyPatch` is the only mutating tool and requires `toolApproval: 'user-approval'`. A rejected patch must leave the file unchanged (covered by `test/agent.test.ts`).
- `applyPatch` may not touch paths outside the workspace, `.env*`, `node_modules` or `.git`.
- Do not hardcode a model name; read it from the environment.
