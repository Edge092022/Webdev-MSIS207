# Ex 3.2 – Kỹ năng web developer 2026: đối chiếu với Lab 6

Số liệu thị trường lấy theo slide Ex 3.2 của đề (Stack Overflow 2026, GitHub Octoverse 2026, State of JS/React, Stanford Digital Economy Lab 08/2026). Cột "Bằng chứng" chỉ ghi những gì có thật trong thư mục `Labs/Lab6` và kiểm chứng được bằng lệnh.

## Những gì AI đã làm thay được

- CRUD JavaScript không kiểu, clone CSS đơn giản, `useEffect` boilerplate: AI sinh ra được trong vài giây.
- Bẫy "vibe coding": theo slide, 69,3% developer thường gặp code AI trông đúng nhưng sai. Lab 6 gặp đúng điều này 9 lần (F1–F9 trong [AI_FAILURE_AUDIT.md](AI_FAILURE_AUDIT.md)), trong đó F8 lọt qua cả typecheck lẫn test và chỉ bị ESLint bắt.
- Theo slide, tuyển dụng nhóm 22–25 tuổi ở các vị trí phần mềm bị AI ảnh hưởng giảm 19%. Doanh nghiệp cần người kiểm chứng được code, không chỉ người sinh code.

## 6 kỹ năng tạo khác biệt và bằng chứng trong Lab 6

| # | Kỹ năng | Bằng chứng trong Lab 6 | Còn thiếu |
|---|---|---|---|
| 1 | Strict typing + runtime schema | `strict` + `noUncheckedIndexedAccess` ở cả 4 package; Zod ở mọi biên: form (`auth/schemas.ts`), response API và event Pusher (`types/post.ts`), body request API, input/output của tool MCP; ESLint cấm `any` | — |
| 2 | Kiến trúc component hiện đại | React 19 `createRoot`, Vite 8, `<dialog>` native, state suy ra trong render (`seedFeed`, F8) | Chưa dùng Next.js 16 / Server Components |
| 3 | Backend và bảo mật | Firebase ID token → 401; presigned URL ký `content-type`, hết hạn 120 s, ≤ 5 MB; kiểm tra magic bytes cho avatar; MCP HTTP chỉ bind 127.0.0.1, `Origin`/`Host` lạ → 403; secret chỉ trong `.env` | Dùng MongoDB thay vì PostgreSQL; chưa có OAuth 2.1 / CSRF token riêng |
| 4 | CI/CD và observability | Vitest: 59 test ở 4 package; Playwright: 12 test (desktop + mobile); GitHub Actions [lab6-ci.yml](../../.github/workflows/lab6-ci.yml) chạy typecheck, ESLint, Vitest, Playwright | Chưa có Sentry / OpenTelemetry |
| 5 | Kỷ luật kiểm chứng AI | Kiểm tra `npm view` và đọc `.d.ts` trước khi dùng API (D2, D20, D25); 9 mục audit có nguyên nhân và lệnh kiểm chứng; test tái hiện bug trước khi sửa (F8); người học tự commit từng task | — |
| 6 | MCP tooling và accessibility | MCP server tự viết với 2 tool (`check_env_leaks`, `audit_wcag_buttons`); `.mcp.json` nối Playwright MCP và Chrome DevTools MCP; QA agent `ToolLoopAgent` có giới hạn bước và duyệt patch; axe trong Playwright: 0 lỗi serious/critical; Lighthouse Accessibility 98 | — |

## Kế hoạch bù phần còn thiếu

1. Thêm Sentry (lỗi runtime + Core Web Vitals) cho `apps/web` và `apps/api`.
2. Làm một bài nhỏ bằng Next.js 16 với Server Components để so sánh với SPA hiện tại.
3. Thử PostgreSQL (Prisma) cho phần dữ liệu cần quan hệ chặt, ví dụ phân quyền.
