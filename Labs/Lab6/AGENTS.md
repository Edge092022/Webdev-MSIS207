# AGENTS.md – Lab 6

Hướng dẫn cho coding agent làm việc trong thư mục này. Quy tắc đầy đủ: [project-rules.md](project-rules.md). Kế hoạch: [TASK_DECOMPOSITION.md](TASK_DECOMPOSITION.md).

## Stack
- `apps/web`: Vite + React 19 + TypeScript strict + Zod v4 + Firebase modular + pusher-js
- `apps/api`: Express 5 + Mongoose 8 + AWS SDK v3 presigner + Multer + firebase-admin
- `packages/mcp-audit-server`: MCP server TypeScript (stdio + Streamable HTTP)
- `agent`: QA agent dùng `ToolLoopAgent` (AI SDK)

## Lệnh (chạy trong thư mục của từng app)
| App | Setup | Typecheck | Test |
|---|---|---|---|
| `apps/web` | `npm install` | `npm run typecheck` | `npm test` |
| `apps/api` | `npm install` | `npm run typecheck` | `npm test` |
| `packages/mcp-audit-server` | `npm install` | `npm run typecheck` | `npm test` |
| `agent` | `npm install` | `npm run typecheck` | — |

_(Bảng sẽ được cập nhật đầy đủ ở C13.)_

## Pattern bị cấm
Xem [project-rules.md §3](project-rules.md#3-pattern-bị-cấm): herokuapp URL, GridFS, `ReactDOM.render`, Firebase v8, `form-data` ở browser, `<div onClick>`, `console.log` trong JSX, `server.tool()`/`SSEServerTransport`, secret hardcode.

## Quy tắc PR / commit
- 1 task = 1 commit, Conventional Commits tiếng Anh.
- Typecheck + test phải pass trước khi commit.
- Không ghi chú tác giả AI.
