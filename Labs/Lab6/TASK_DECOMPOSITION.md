# Lab 6 – Task Decomposition (UIT S3T Web, MSIS207)

## 1. Mục tiêu
Hiện đại hoá một ứng dụng mạng xã hội chia sẻ ảnh (kiểu "Instagram clone" cũ dùng GridFS, Heroku, React 17, Firebase v8) thành stack 2026 an toàn, có kiểm chứng:
- Frontend React 19 + TypeScript strict + Zod v4, Firebase modular, feed realtime bằng delta (Pusher).
- Backend Express 5 + Mongoose 8, upload trực tiếp lên R2/S3 bằng presigned URL thay cho GridFS, Multer an toàn cho avatar.
- Một MCP server tự viết để audit secret và WCAG, và một QA agent (AI SDK `ToolLoopAgent`) dùng các MCP đó.

## 2. Phạm vi
| Trong phạm vi | Ngoài phạm vi |
|---|---|
| Exercise 0.1, 0.2, 1.1, 1.2, 2.1, 2.2, 3.1, 3.2 (thêm 3.x ngày 2026-12-14, D31) | Sprint, Homework |

## 3. Kiến trúc & luồng

### 3.1 Cấu trúc repo
```
Lab6/
├── AGENTS.md  AI_FAILURE_AUDIT.md  TASK_DECOMPOSITION.md  project-rules.md  .gitignore  .mcp.json
├── apps/
│   ├── web/    # Vite + React 19 + TS strict + Zod v4
│   └── api/    # Express 5 + Mongoose 8 + AWS SDK v3 presigner + Multer + firebase-admin
├── packages/
│   └── mcp-audit-server/   # MCP server (stdio + Streamable HTTP)
└── agent/      # ToolLoopAgent QA agent
```

### 3.2 Upload trực tiếp 3 bước (Ex 1.1 / 1.2)
```
 Browser (đã đăng nhập)            API (Express 5)                 R2 / S3
 ─────────────────────             ───────────────                 ───────
 1. POST /api/v2/media/sign  ───►  verify ID token (401)
    { mimeType, size }             Zod: mime enum, size ≤ 5MB (400)
                                   PutObjectCommand{ContentType}
                             ◄───  getSignedUrl(expiresIn 120)
    { uploadUrl, publicUrl }       key = evidence/<uid>/<ts>.<ext>
 2. XHR PUT uploadUrl (progress) ─────────────────────────────────►  lưu object
                             ◄─────────────────────────────────────  200
 3. POST /api/v2/posts       ───►  verify token + Zod
    JSON { caption, mediaUrl }     Post.create(...)  → Mongo
                                   trigger Pusher 'posts'/'inserted'
```
File không đi qua server Node → không còn GridFS, không tốn RAM/băng thông API.

### 3.3 Feed realtime theo delta (Ex 0.2)
```
Pusher channel 'posts' ── event 'inserted' (doc) ──► useSocialFeed
   PostSchema.safeParse(doc) ── fail → bỏ qua
                             └─ ok  → setPosts(prev => prev.some(p => p._id === doc._id) ? prev : [doc, ...prev])
cleanup: channel.unbind_all(); pusher.unsubscribe('posts'); pusher.disconnect()
```
Không refetch toàn bộ `/posts` mỗi lần có event.

### 3.4 Agent ↔ MCP (Ex 2.1 / 2.2)
```
qaAgent (ToolLoopAgent, model từ env, stop sau 20 bước)
  ├─ tool check_env_leaks      ─┐  gọi mcp-audit-server (MCP client)
  ├─ tool audit_wcag_buttons   ─┘
  └─ tool applyPatch  (needsApproval → người dùng duyệt mới ghi file)
IDE/Claude Code đọc .mcp.json: mcp-audit-server, @playwright/mcp (browser_snapshot), chrome-devtools-mcp (LCP/INP, network, console)
```

## 4. Lựa chọn công nghệ (scale nhỏ, lab)
| Thành phần | Chọn | Lý do |
|---|---|---|
| Build web | Vite + React 19 | Nhanh, `createRoot` chuẩn, không cần SSR cho lab |
| Validate | Zod v4 | Một schema dùng cho cả type (`z.infer`) và runtime ở mọi boundary |
| Auth | Firebase Auth v10+ modular + firebase-admin | Tree-shake được; verify ID token phía server |
| API | Express 5 | Tự forward lỗi từ async handler → bỏ try/catch boilerplate |
| DB | MongoDB + Mongoose 8 | Giữ mô hình dữ liệu cũ, API Promise-only |
| Media | R2/S3 + `@aws-sdk/s3-request-presigner` | Upload trực tiếp, presign ký offline, R2 không phí egress |
| Realtime | Pusher Channels | Có free tier, client đơn giản, phù hợp delta event |
| Avatar nhỏ | Multer memoryStorage | File ≤ 5MB, cần đọc buffer để kiểm magic bytes |
| Test | Vitest + supertest | Cùng hệ sinh thái Vite, mock module dễ |
| MCP | SDK MCP TypeScript (bản thật mới nhất trên npm) | Xem mục Quyết định |
| Agent | `ai` (AI SDK) `ToolLoopAgent` + Gemini | Có vòng lặp tool + approval sẵn |

## 5. WBS (1 dòng = 1 commit)
| ID | Mô tả | Ex | File dự kiến | Tiêu chí hoàn thành | Trạng thái |
|---|---|---|---|---|---|
| C1 | Tài liệu kế hoạch, quy tắc, khung AGENTS/AUDIT, .gitignore | — | `TASK_DECOMPOSITION.md`, `project-rules.md`, `AGENTS.md`, `AI_FAILURE_AUDIT.md`, `.gitignore` | Đủ 5 file, WBS 13 task | ☑ |
| C2 | Scaffold `apps/web`, `main.tsx` createRoot, `types/post.ts` | 0.1 | `apps/web/{package.json,tsconfig*.json,vite.config.ts,index.html}`, `src/main.tsx`, `src/App.tsx`, `src/types/post.ts` | `typecheck` pass, `#root` thiếu → throw | ☑ |
| C3 | Firebase modular, AuthProvider subscribe 1 lần, LoginDialog | 0.1 | `src/lib/firebase.ts`, `src/auth/AuthProvider.tsx`, `src/auth/LoginDialog.tsx`, `src/auth/schemas.ts`, `.env.example` | deps `[]` + unsubscribe; `<dialog>`, `useId`, `onSubmit`, Zod; typecheck pass | ☑ |
| C4 | CreatePost native FormData, semantic button | 0.2 | `src/components/CreatePost.tsx` | `new FormData(form)`, không set Content-Type, không console.log/postDat | ☑ |
| C5 | Feed `key={_id}`, `useSocialFeed` delta + cleanup + test | 0.2 | `src/hooks/useSocialFeed.ts`, `src/lib/mergePost.ts`, `src/components/Feed.tsx`, `PostCard.tsx`, test | Vitest merge/dedup pass; Like là `<button aria-pressed>` | ☑ |
| C6 | Scaffold `apps/api` Express 5 + Mongoose 8 + Post + GET/POST | 1.2 | `apps/api/src/{app.ts,server.ts,db.ts}`, `models/Post.ts`, `routes/posts.ts` | Index `authorUid`, `createdAt:-1`; `.limit(20).lean()`; typecheck pass | ☑ |
| C7 | Middleware Firebase auth (401) + `/api/v2/media/sign` | 1.1/1.2 | `middleware/auth.ts`, `routes/media.ts`, `lib/s3.ts`, test | 401 thiếu token; 400 Zod; ContentType bound; expiresIn 120 | ☑ |
| C8 | Multer avatar: memoryStorage, 5MB, magic bytes + supertest | 1.2 | `routes/avatar.ts`, `lib/magicBytes.ts`, test | 401/400(size, MIME, magic)/200 pass | ☑ |
| C9 | `MediaUpload.tsx` direct PUT + progress + POST metadata | 1.1 | `src/components/MediaUpload.tsx`, `src/lib/api.ts` | Check 5MB+MIME client; Bearer token; `res.ok`; `<progress>` | ☑ |
| C10 | Scaffold `mcp-audit-server` + `check_env_leaks` | 2.1 | `packages/mcp-audit-server/src/{server.ts,stdio.ts,tools/checkEnvLeaks.ts}` | `registerTool`, log qua stderr, `isError` khi lỗi | ☑ |
| C11 | `audit_wcag_buttons` + outputSchema + Streamable HTTP + tests | 2.1 | `tools/auditWcagButtons.ts`, `http.ts`, `test/fixtures/*`, tests | structuredContent khớp schema; 127.0.0.1; Origin sai → 403; tests pass | ☑ |
| C12 | `agent/qaAgent.ts` ToolLoopAgent, stop 20 bước, approval applyPatch | 2.2 | `agent/{package.json,tsconfig.json,qaAgent.ts,tools/*}` | typecheck pass không cần API key; applyPatch cần duyệt | ☑ |
| C13 | `.mcp.json`, agent README, hoàn thiện AGENTS + AUDIT | 2.2 | `.mcp.json`, `agent/README.md`, `AGENTS.md`, `AI_FAILURE_AUDIT.md` | 3 MCP server cấu hình; tài liệu đầy đủ | ☑ |
| C14 | Sửa `useSocialFeed`: bỏ `setState` trong effect, giữ bài đến sớm + test tái hiện bug | 3.1 | `src/hooks/useSocialFeed.ts`, `src/lib/mergePost.ts`, `src/lib/mergePost.test.ts`, `AI_FAILURE_AUDIT.md` | Test `seedFeed` pass; không còn effect gán state | ☑ |
| C15 | ESLint flat config cho cả Lab 6 (TS, react-hooks, jsx-a11y, cấm `any`/`eval`, cấm `console` ở UI và stdio) | 3.1 | `package.json`, `package-lock.json`, `eslint.config.js`, `mcp-audit-server/test/checkEnvLeaks.test.ts`, `AI_FAILURE_AUDIT.md` | `npm run lint` 0 lỗi | ☑ |
| C16 | Playwright E2E cho `apps/web`: feed, nút Thích, lỗi API, schema sai, dialog đăng nhập, axe WCAG 2.2 AA | 3.1 | `apps/web/{playwright.config.ts,tsconfig.e2e.json,e2e/*,vite.config.ts,package.json,package-lock.json}` | 12/12 pass (desktop + mobile) | ☑ |
| C17 | GitHub Actions: typecheck + Vitest (matrix 4 package), ESLint, Playwright | 3.1 | `/.github/workflows/lab6-ci.yml` | Workflow chạy xanh trên GitHub | ☑ |
| C18 | `AGENTS.md` phân cấp: gốc repo, Lab 6 (scope + pipeline bắt buộc), 4 package | 3.1 | `/AGENTS.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `apps/api/AGENTS.md`, `packages/mcp-audit-server/AGENTS.md`, `agent/AGENTS.md` | File gần nhất được ưu tiên; có lệnh kiểm chứng | ☑ |
| C19 | Ex 3.2: đối chiếu 6 kỹ năng tuyển dụng 2026 với bằng chứng trong repo; cập nhật WBS | 3.2 | `CAREER_SKILLS_2026.md`, `TASK_DECOMPOSITION.md` | Mỗi kỹ năng có bằng chứng kiểm chứng được hoặc ghi rõ còn thiếu | ☑ |

## 6. Quyết định
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| D1 | Tổ chức package | Mỗi thư mục (`apps/web`, `apps/api`, `packages/mcp-audit-server`, `agent`) có `package.json` riêng, cài độc lập bằng npm; không dùng workspace | Lab nhỏ, tránh lỗi hoisting, mỗi app tự `typecheck`/`test` |
| D2 | Package/version đề ghi có thể không tồn tại (`@modelcontextprotocol/server` v2, `multer >= 2.3.0`, model cũ) | Kiểm tra `npm view` trước khi cài; nếu không có thì dùng bản thật gần nhất và ghi `AI_FAILURE_AUDIT.md` | Không đoán API (project-rules) |
| D3 | Không có tài khoản cloud thật | Presign ký offline với key giả; firebase-admin được mock trong Vitest | Test chạy được offline, code vẫn chạy thật khi điền `.env` |
| D4 | Model AI cho agent | Gemini qua `@ai-sdk/google`, tên model lấy từ env (`QA_MODEL`) | Đề ưu tiên Gemini; không hardcode tên model đã cũ |

| D5 | Version thực tế (2026-12-11, `npm view`) | react/react-dom 19.3.1, zod 4.6.7, vite 8.4.2, vitest 5.1.2, typescript 7.0.2 | Bản mới nhất thật; Zod v4 dùng `z.url()`, `z.iso.datetime()` (API top-level mới của v4) |
| D6 | Scaffold web | Tự viết file thay vì `npm create vite` | Template sinh nhiều file mẫu không cần; giữ một `tsconfig.json` strict duy nhất, `vite.config.ts` import `defineConfig` từ `vitest/config` để có khóa `test` có type |
| D7 | Firebase | `firebase` 13.5.0 (≥ v10, modular); khởi tạo lazy qua `getFirebaseAuth()`, config validate bằng Zod | Import module không throw khi test/thiếu `.env`; lỗi rõ ràng khi chạy thật mà thiếu config |
| D8 | displayName | Gọi `updateProfile` một lần ngay lúc đăng ký, không đặt trong effect | Loại bỏ nguyên nhân của bug `useEffect([user, username])` |
| D9 | CreatePost gửi đi đâu | Form đọc bằng `new FormData(form)`, Zod validate (`File`, ≤ 5MB, MIME) rồi gọi `onCreate(values)`; việc gửi file thực hiện ở C9 (presign + PUT) | Ex 1.1 cấm đẩy file qua API; nhờ vậy cũng không bao giờ phải tự set `Content-Type` multipart |
| D10 | Realtime | `pusher-js` 8.6.0 (đã đọc `.d.ts`: `subscribe`, `unsubscribe`, `disconnect`, `Channel.unbind_all`); logic merge tách thành hàm thuần `mergePost`/`applyInsertedEvent` để test bằng Vitest mà không cần DOM hay Pusher | Hook chỉ kết nối các hàm thuần; thiếu `VITE_PUSHER_*` thì tắt realtime, feed vẫn hoạt động |
| D11 | Mongoose 8 vs 9 | Pin `mongoose@^8.24.13` theo đề (npm latest là 9.13.4); override `mongodb` lên 6.22.0 (bản 6.x cuối) | Đề yêu cầu Mongoose 8. Override vá GHSA-77w5-j825-v4qm. Còn 2 advisory chỉ vá ở driver 7.8 / 7.9 (cần Mongoose 9), xem mục Rủi ro |
| D12 | Cấu trúc API | `createApp({ auth })` nhận middleware auth qua tham số; một error middleware chung map `ZodError`→400, `HttpError`→status; `.env` nạp bằng `--env-file-if-exists` của Node/tsx thay vì gói `dotenv` | Test bằng supertest không cần DB hay Firebase; bớt một dependency |
| D13 | Realtime phía server | Sau khi tạo post, gọi `pusher.trigger('posts','inserted', dto)` (gói `pusher` 5.3.4); thiếu env thì bỏ qua, lỗi Pusher chỉ log, không làm fail request | Cung cấp event cho `useSocialFeed` (C5) |
| D14 | Auth server | `firebase-admin` 14.6.0, modular (`firebase-admin/app`, `firebase-admin/auth`), credential bằng `applicationDefault()` (`GOOGLE_APPLICATION_CREDENTIALS`), khởi tạo lazy; test mock `getAdminAuth` | Không hardcode service account; test không cần mạng |
| D15 | Presign | `@aws-sdk/client-s3` + `s3-request-presigner` 3.1189.0; `PutObjectCommand{ContentType, ContentLength}` và `signableHeaders: new Set(['content-type'])`, `expiresIn: 120`; key `evidence/<uid>/<ts>.<ext>`; trả thêm `publicUrl` từ `MEDIA_PUBLIC_BASE_URL` | Mặc định presigner không ký `content-type` (xem F4); cùng một code chạy cho cả R2 (`S3_ENDPOINT`, region `auto`) và S3 |
| D16 | Multer | `multer@^2.5.0` (stable mới nhất, ≥ 2.3.0 như đề; `npm audit` không báo lỗi multer) + `@types/multer`; `memoryStorage`, `limits.fileSize = 5MB`, `files: 1`; route `POST /api/v2/users/avatar` | Đề ghi `multer >= 2.3.0`: phiên bản này có thật, dùng bản mới nhất |
| D17 | Kiểm tra file avatar | `fileFilter` loại sớm theo MIME khai báo, sau đó kiểm tra **magic bytes** (`FF D8 FF`, `89 50 4E 47 0D 0A 1A 0A`, `RIFF....WEBP`) và lưu với `ContentType` lấy từ bytes thật; `MulterError` → 400 trong error middleware chung | Không tin extension hay MIME do client gửi |
| D18 | Client upload | Logic tách ra `lib/upload.ts` (`checkFile`, `signUpload`, `putWithProgress`, `createPost`); `MediaUpload` bọc `CreatePost` và hiển thị `<progress>` theo từng bước; PUT dùng `XMLHttpRequest` với `Content-Type = file.type` (đúng header đã ký ở D15); post vừa tạo được `addLocal` vào feed, dedup bỏ qua event Pusher dội lại | Test được bằng Vitest (stub `fetch`); progress chỉ có ở XHR; tránh post hiện hai lần |
| D19 | CORS khi PUT lên R2/S3 | Phải cấu hình CORS của bucket cho phép `PUT` + header `Content-Type` từ origin web (cấu hình trên dashboard, không nằm trong code) | Trình duyệt sẽ chặn PUT nếu thiếu cấu hình này |
| D20 | SDK MCP | `@modelcontextprotocol/server` **2.5.0** (đã kiểm tra: v2 có thật trên npm, peer `zod ^4.2`), stdio import từ `@modelcontextprotocol/server/stdio`; đăng ký bằng `server.registerTool(name, { inputSchema: z.object(...), outputSchema }, cb)` (dạng raw shape đã `@deprecated` trong d.ts) | Đúng package của đề; dùng API không deprecated |
| D21 | `check_env_leaks` | Rule regex: AWS key, Google key, private key, `sk-…`, gán `secret/api_key/token/password = '<giá trị có cả chữ lẫn số>'`, `*.herokuapp.com`, `.env*` không khớp `.gitignore` (bỏ qua `.env.example`); bỏ qua lockfile, `node_modules`, `dist`; secret trong output được redact | Giảm cảnh báo nhầm (xem F5); không làm lộ lại secret qua output |
| D22 | Fixture có secret giả | Commit `test/fixtures/leaky/src/config.ts` với key mẫu chính thức của AWS (`AKIAIOSFODNN7EXAMPLE`); file `.env` của fixture được tạo trong thư mục tạm khi test | Không bị GitHub push protection chặn; `.gitignore` không cho commit `.env` |
| D23 | `audit_wcag_buttons` | Bộ đọc tag JSX tự viết (theo dõi quote và độ sâu `{}` nên `onClick={() => a > b}` không làm tag kết thúc sớm), không thêm parser AST. Rule: `<div/span/li… onClick>` (bỏ qua khi có đủ `role="button"` + `tabIndex` + `onKeyDown`) → error 2.1.1/4.1.2; `<button>` không có text, `aria-label`, `aria-labelledby` hay `title` (bỏ qua phần tử `aria-hidden`, lấy `alt` của `img`) → error 4.1.2; `<button>` thiếu `type` → warning | Đủ chính xác cho lab, không thêm dependency; chạy trên `apps/web/src`: 0 issue |
| D24 | Streamable HTTP | `node:http` bind **127.0.0.1**, đường dẫn `/mcp`; với mỗi request tạo `McpServer` + `WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })` (stateless); trước đó kiểm tra `originValidationResponse` (Origin lạ hoặc `null` → **403**) và `hostHeaderValidationResponse` (Host lạ hoặc thiếu → 403), cả hai đều là helper của SDK; thêm origin qua `MCP_ALLOWED_ORIGINS` | Chống DNS rebinding/CSRF; dùng helper chính thức thay vì tự viết; stateless nên đơn giản |
| D25 | AI SDK | `ai` 7.1.4: đã xác nhận trong d.ts có `ToolLoopAgent`, `isStepCount` (`stepCountIs` là alias), và thuộc tính `toolApproval` của agent (`'user-approval'`). Dùng đúng `stopWhen: isStepCount(20)` và `toolApproval: { applyPatch: 'user-approval' }` như đề | Không cần thay bằng API tương đương |
| D26 | Vòng duyệt | `runWithApproval`: `agent.generate({ messages })` → lấy các phần `tool-approval-request` → `previewPatch` tạo unified diff (gói `diff` 9) → hỏi người dùng → gửi `{ role: 'tool', content: [{ type: 'tool-approval-response', approvalId, approved }] }` → chạy tiếp. Patch không áp được thì tự từ chối, không hỏi | Ghi file chỉ xảy ra trong `execute` sau khi đã được duyệt; test với `MockLanguageModelV4` chứng minh khi bị từ chối thì file không đổi |
| D27 | `applyPatch` an toàn | Input là `find`/`replace` (phải khớp đúng 1 lần) thay vì patch tự do; chặn path ra ngoài workspace, `.env*`, `node_modules`, `.git`; khi execute tính lại diff từ file hiện tại | Model khó sinh unified diff đúng; tránh ghi đè ngoài phạm vi |
| D28 | Model & MCP client | `@ai-sdk/google` 4.0.138 `google(QA_MODEL)`, key `GOOGLE_GENERATIVE_AI_API_KEY` trong `agent/.env`; thiếu thì báo lỗi rõ ràng lúc chạy. Kết nối tới audit server bằng `@ai-sdk/mcp` 2.0.114 (`createMCPClient` + `StdioMCPTransport`), dùng `tsx` của chính package server | Không hardcode tên model (tên model đổi theo thời gian); typecheck không cần key |
| D29 | `.mcp.json` | Pin `@playwright/mcp@0.0.87 --isolated --headless`, `chrome-devtools-mcp@1.16.0 --isolated --no-performance-crux`; audit server chạy bằng `node …/tsx/dist/cli.mjs …/stdio.ts`, không qua `npm run` (npm có thể in ra stdout, làm hỏng JSON-RPC). Đã chạy `tools/list` thật cho cả 3 server: có `browser_snapshot`, `performance_start_trace`, `list_network_requests`, `list_console_messages` | Pin version để chạy ổn định; profile tạm, không đụng tới Chrome cá nhân; không gửi URL `localhost` lên CrUX |
| D30 | Ngôn ngữ tài liệu | `AGENTS.md` và `agent/README.md` viết tiếng Anh (quy ước cho file dành cho agent/tooling); tài liệu kế hoạch giữ tiếng Việt | Agent và công cụ đọc tiếng Anh ổn định hơn |
| D31 | Phạm vi bổ sung (2026-12-14) | Làm thêm Ex 3.1 và 3.2; vẫn không làm Sprint và Homework | Đề yêu cầu đủ các exercise |
| D32 | ESLint | Một `package.json` tooling ở `Labs/Lab6` (ESLint 9.39, typescript-eslint 8.75, react-hooks 7.1, jsx-a11y 6.10). Chỉ parse, không type-aware; `typescript@5.9` chỉ dùng cho parser | typescript-eslint chưa hỗ trợ TypeScript 7 (peer `<6.1`), jsx-a11y chưa hỗ trợ ESLint 10. Cổng kiểu vẫn là `tsc --noEmit` 7.0 trong từng package |
| D33 | Playwright | `@playwright/test` 1.66 + `@axe-core/playwright` 4.14, chạy trên bản build (`vite preview`), mock API bằng `page.route`, Firebase config giả (config web là public, test không đăng nhập) | CI không cần backend, DB hay tài khoản cloud; đo đúng bản production |
| D34 | CI | Workflow ở `/.github/workflows/lab6-ci.yml` (GitHub chỉ đọc workflow ở gốc repo), lọc `paths: Labs/Lab6/**`; job e2e chạy sau khi job verify xanh | Repo chung nhiều lab; không chạy CI khi sửa lab khác |
| D35 | Ex 3.2 | Viết `CAREER_SKILLS_2026.md`: mỗi kỹ năng ghi bằng chứng có thật trong repo và phần còn thiếu; số liệu thị trường ghi rõ lấy theo slide | Tránh nhận vơ kỹ năng chưa làm |

## 7. Rủi ro
| Rủi ro | Ảnh hưởng | Giảm thiểu |
|---|---|---|
| API của SDK MCP / AI SDK thay đổi giữa các bản | Code không compile | Đọc `.d.ts` trong `node_modules`, pin version |
| AI hallucinate API | Lỗi typecheck/runtime | `tsc --noEmit` + test sau mỗi task, ghi audit |
| Lộ secret khi commit | Mất key | `.env` gitignored, `.env.example` giá trị giả, tool `check_env_leaks` |
| Presigned URL bị lạm dụng | Upload file lạ/lớn | Bind `ContentType`, giới hạn size ở Zod, `expiresIn` 120s, key theo uid |
| Multer giả mạo MIME | Upload file độc | Kiểm tra magic bytes, memoryStorage + limit 5MB, bản Multer đã vá |
| Driver `mongodb` 6.22 còn GHSA-qmhq-mh7j-xr7c (SRV validation) và GHSA-c5cf-gf4q-92vj (OIDC) | Chỉ ảnh hưởng khi dùng URI `mongodb+srv://` không tin cậy hoặc auth OIDC | Lab dùng `mongodb://127.0.0.1` không OIDC; khi deploy thật nâng lên Mongoose 9 (driver ≥ 7.9) |
| Pusher event trùng/không hợp lệ | Feed lặp hoặc crash | `safeParse` + dedup theo `_id` |
