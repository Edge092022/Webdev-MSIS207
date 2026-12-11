# QA agent (Lab 6 – Ex 2.2)

A `ToolLoopAgent` (AI SDK `ai` 7) that audits the lab with the custom **mcp-audit-server**, then proposes small fixes. Nothing is written to disk until you approve the diff.

| Setting | Value |
|---|---|
| Loop | `ToolLoopAgent`, `stopWhen: isStepCount(20)` |
| Tools | `check_env_leaks`, `audit_wcag_buttons` (from mcp-audit-server over stdio), `applyPatch` (local) |
| Approval | `toolApproval: { applyPatch: 'user-approval' }` |
| Model | Gemini via `@ai-sdk/google`, model id from `QA_MODEL` |

## Setup

```bash
# 1. The audit server must have its dependencies installed
cd packages/mcp-audit-server && npm install && cd ../..

# 2. The agent
cd agent
npm install
cp .env.example .env      # then edit .env
```

`agent/.env` (never commit it; `.gitignore` already excludes it):

```dotenv
GOOGLE_GENERATIVE_AI_API_KEY=<your key from https://aistudio.google.com/apikey>
QA_MODEL=<a current Gemini model id>
# QA_WORKSPACE=..        # optional, defaults to the Lab6 folder
```

If either variable is missing, the agent stops at startup with a message naming the missing variable. `npm run typecheck` and `npm test` do not need a key.

## Run

```bash
cd agent
npm start                          # audits apps/web/src and apps/api/src
npm start -- apps/web/src          # or pass your own directories (relative to the workspace)
```

What happens:

1. The agent starts `mcp-audit-server` over stdio. Its logs go to stderr, which you see in the terminal.
2. The model calls `check_env_leaks` and `audit_wcag_buttons` and reads their `structuredContent`.
3. For each issue it can fix (e.g. `<div onClick>` → `<button type="button">`), it calls `applyPatch` with an exact `find` / `replace` pair.
4. The SDK stops on that call and asks for approval (see below).
5. After at most 20 steps it prints a summary: what was fixed and what still needs a human (leaked secrets must be **rotated**, never "fixed" in code).

## Approving a patch

For each `applyPatch` call you see the reason and a unified diff:

```text
=== applyPatch wants to write ===
Reason: WCAG 2.1.1: clickable div is not keyboard accessible
--- a/apps/web/src/components/Example.tsx
+++ b/apps/web/src/components/Example.tsx
@@ -5,3 +5,3 @@
-      <div className="post__option" onClick={like}>
+      <button type="button" className="post__option" onClick={like}>
Apply this patch? [y/N]
```

- `y` / `yes`: the file is re-read, the diff recomputed, then written.
- Anything else (including Enter): the patch is rejected and the model is told it was denied. The file is untouched.
- Patches that cannot apply (path outside the workspace, `.env*`, `node_modules`, `.git`, or `find` text that does not match exactly once) are rejected automatically without asking.

Review the changes with `git diff` before you commit.

## Browser checks with Playwright MCP and Chrome DevTools MCP

`Lab6/.mcp.json` registers three servers for an MCP-capable client such as Claude Code or VS Code. Open the `Lab6` folder in that client:

| Server | Use it for | Key tools |
|---|---|---|
| `mcp-audit-server` | secrets and WCAG buttons in source | `check_env_leaks`, `audit_wcag_buttons` |
| `playwright` (`@playwright/mcp`) | accessibility tree of the running app | `browser_navigate`, **`browser_snapshot`** |
| `chrome-devtools` (`chrome-devtools-mcp`) | performance, network and console | `performance_start_trace` / `performance_stop_trace` / `performance_analyze_insight` (LCP, INP), `list_network_requests`, `list_console_messages` |

Example session (start `apps/web` with `npm run dev` first):

1. Ask the client to `browser_navigate` to `http://localhost:5173`, then `browser_snapshot`. Check that the Like button shows as `button "Thích bài của …" [pressed=false]` and that the login dialog fields have labels.
2. Ask it to run `performance_start_trace` with reload on the same URL, then `performance_analyze_insight` for LCP. Use `list_network_requests` to confirm uploads go straight to R2/S3 (`PUT` to the bucket host, not to `/api`). Use `list_console_messages` to confirm there are no errors.

Both browser servers run with `--isolated`, a throw-away profile, so they never see your personal Chrome profile or cookies. `--no-performance-crux` stops trace URLs (e.g. `localhost`) from being sent to the public CrUX API.

## Tests

```bash
npm run typecheck
npm test
```

`test/agent.test.ts` drives the real `ToolLoopAgent` with `MockLanguageModelV4` from `ai/test`. It proves that a denied patch leaves the file unchanged, that an approved one is written, and that unsafe paths are refused.
