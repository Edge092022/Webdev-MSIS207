# AGENTS.md – Webdev-MSIS207

Repository of the UIT S3T Web course (MSIS207). Each lab lives in its own folder under `Labs/` or `Homework/` and has its own toolchain.

## Scope

Before editing, read the AGENTS.md closest to the file you change (for example `Labs/Lab6/AGENTS.md`, then `Labs/Lab6/apps/web/AGENTS.md`). The closest file wins. Work only inside the lab folder you were asked to change.

## Repo-wide rules

- Never commit secrets: `.env` files stay untracked, only `.env.example` with fake values is committed.
- The student is the author: agents suggest commit messages, they do not commit or push. No AI attribution (`Co-authored-by`, "Generated with …") in commits or files.
- One task = one commit, Conventional Commits in English.
- CI workflows live in `.github/workflows/` and are scoped to their lab folder with `paths` filters.
