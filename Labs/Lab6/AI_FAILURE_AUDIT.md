# AI Failure Audit – Lab 6

Ghi lại mỗi lần code do AI sinh ra bị sai (API không tồn tại, package deprecated, version sai, type error…) và cách sửa đã kiểm chứng.

## Mẫu
```
### F<n> – <tiêu đề ngắn> (YYYY-MM-DD, task Cx)
1. Prompt issued: ...
2. Faulty AI output: ...
3. Root-cause explanation: ...
4. Verified manual fix: ... (lệnh kiểm chứng + kết quả)
```

## Tổng hợp
| # | Task | Loại lỗi | Phát hiện bằng | Trạng thái |
|---|---|---|---|---|
| F1 | C3 | Type error (narrowing union bằng `in`) | `tsc --noEmit` | Đã sửa |
| F2 | C3 | Lỗi runtime im lặng (`currentTarget` sau `await`) | Review code | Đã sửa |
| F3 | C6 | Version/bảo mật (Mongoose 8 → driver có CVE) | `npm audit` | Giảm thiểu, còn 2 advisory, xem D11 |
| F4 | C7 | Hiểu sai API (presigner không ký `content-type`) | Vitest + supertest | Đã sửa |
| F5 | C10 | Rule quá rộng (báo nhầm secret) | Chạy tool trên chính repo | Đã sửa + thêm test |
| F6 | C11 | Test sai giả định (`Request` không có `Host`) | Vitest | Đã sửa test |
| F7 | C12 | Type error (kiểu của `vi.fn` mock) | `tsc --noEmit` | Đã sửa |
| F8 | C5 → C14 | Anti-pattern React (`setState` trong effect, mất bài đăng sớm) | ESLint `react-hooks/set-state-in-effect` | Đã sửa + test tái hiện bug |
| F9 | C10 → C15 | `any` trong test JSON-RPC | ESLint `no-explicit-any` | Đã sửa |

### Đề bài so với thực tế npm (kiểm tra 2026-12-11)
| Đề ghi | Thực tế | Xử lý |
|---|---|---|
| `@modelcontextprotocol/server` v2 + `zod/v4` | Có thật: 2.5.0, peer `zod ^4.2` | Dùng đúng như đề (D20) |
| `multer >= 2.3.0` | Có thật: mới nhất 2.5.0 | Dùng 2.5.0 (D16) |
| Mongoose 8 | Mới nhất là 9.13.4; bản 8 dùng driver có advisory | Giữ 8 + override driver (D11, F3) |
| `ToolLoopAgent`, `stopWhen: isStepCount(20)`, `toolApproval` | Có thật trong `ai` 7.1.4 | Dùng đúng như đề (D25) |
| Model `claude-3-5-sonnet-20241022` | Đã cũ, đề ưu tiên Gemini | Model lấy từ env `QA_MODEL`, không hardcode (D28) |

## Các mục
### F1 – Narrowing union kết quả Zod bằng `'username' in` (2026-12-11, task C3)
1. **Prompt issued:** "LoginDialog dùng `<dialog>`, useId, onSubmit, validate bằng Zod schema login/register."
2. **Faulty AI output:** `const parsed = mode === 'login' ? LoginSchema.safeParse(raw) : RegisterSchema.safeParse(raw);` rồi `if ('username' in parsed.data) await register(parsed.data)`. `tsc` báo TS2345: `username` có kiểu `unknown`, không gán được cho `string`.
3. **Root-cause explanation:** Toán tử `in` của TypeScript chỉ narrow được khi các thành viên của union là các kiểu phân biệt rõ. Ở đây kiểu login không khai báo `username`, nên TS thêm `Record<"username", unknown>` vào kiểu login thay vì chọn kiểu register. AI giả định `in` narrow như discriminated union.
4. **Verified manual fix:** Tách hai nhánh `if (mode === 'login')`; mỗi nhánh tự `safeParse` bằng đúng schema của nó và tạo closure `submit`. Chạy lại `npm run typecheck`: pass, 0 lỗi.

### F2 – Đọc `event.currentTarget` sau `await` (2026-12-11, task C3)
1. **Prompt issued:** Như F1.
2. **Faulty AI output:** Gọi `event.currentTarget?.reset()` sau `await login(...)`.
3. **Root-cause explanation:** Sau khi dispatch xong sự kiện, DOM gán `currentTarget` về `null`. Vì vậy dòng này không reset được form. Đây là lỗi runtime im lặng, `tsc` không bắt được.
4. **Verified manual fix:** Lưu `const form = event.currentTarget` ngay đầu handler, sau đó gọi `form.reset()`. Lỗi được phát hiện khi review code, typecheck pass.

### F3 – "Mongoose 8" kéo theo driver MongoDB có lỗ hổng critical (2026-12-11, task C6)
1. **Prompt issued:** "Scaffold `apps/api` Express 5 + Mongoose 8…"
2. **Faulty AI output:** `npm install mongoose@^8` được coi là "bản mới nhất an toàn". Sau khi cài, `npm audit` báo 2 lỗi critical: `mongoose@8.24.13` → `mongodb@6.20.0` dính GHSA-77w5-j825-v4qm, GHSA-qmhq-mh7j-xr7c, GHSA-c5cf-gf4q-92vj.
3. **Root-cause explanation:** Đề cố định major 8, nhưng `npm view mongoose version` hiện là 9.13.4. Mongoose 8 khóa `mongodb ~6.20.0`, trong khi 2 advisory chỉ được vá ở driver 7.8 / 7.9. Giả định "pin major cũ vẫn an toàn" là sai.
4. **Verified manual fix:** Thêm `"overrides": { "mongodb": "6.22.0" }`. Kết quả: `npm ls mongodb` cho thấy 6.22.0 (overridden), `npm audit` còn 2 advisory thay vì 3; typecheck pass, 5/5 test pass. Phần còn lại ghi ở Rủi ro trong TASK_DECOMPOSITION (D11).

### F4 – Cho rằng `ContentType` trong `PutObjectCommand` tự được ký vào presigned URL (2026-12-11, task C7)
1. **Prompt issued:** "`/api/v2/media/sign`: `PutObjectCommand` bind `ContentType`; `getSignedUrl(..., { expiresIn: 120 })`."
2. **Faulty AI output:** `getSignedUrl(client, new PutObjectCommand({ ..., ContentType }), { expiresIn: 120 })` với giả định Content-Type đã bị khóa. Test supertest cho thấy `X-Amz-SignedHeaders=content-length;host`, không có `content-type`, nên client vẫn PUT được file với MIME khác.
3. **Root-cause explanation:** Presigner của SDK v3 mặc định đưa `content-type` vào `unsignableHeaders`. Muốn ký phải truyền `signableHeaders` (đã xác nhận trong `@smithy/types/dist-types/signature.d.ts`: "signableHeaders… override those provided via unsignableHeaders"). AI dựa vào ví dụ cũ mà không kiểm tra URL thực tế sinh ra.
4. **Verified manual fix:** Thêm `signableHeaders: new Set(['content-type'])`. Test `media.test.ts` kiểm tra `X-Amz-SignedHeaders` chứa `content-type` và `X-Amz-Expires=120`: pass, 10/10 test. Cùng lúc sửa assertion trong test, vì AI giả định path-style `/bucket/key` trong khi SDK v3 mặc định virtual-hosted (`bucket.host/key`).

### F5 – Rule `hardcoded-secret` quá rộng, báo nhầm (2026-12-11, task C10)
1. **Prompt issued:** "Tool `check_env_leaks`: quét thư mục, tìm API key/secret hardcode…"
2. **Faulty AI output:** Regex `(secret|api_key|token|password)\s*[:=]\s*'…{8,}'` chỉ loại các giá trị placeholder. Chạy thử trên chính Lab6, tool báo nhầm 2 chỗ: `apps/api/package-lock.json:209` (`"@aws-sdk/token-providers": "3.x"`) và `LoginDialog.tsx:95` (`'current-password' : 'new-password'`).
3. **Root-cause explanation:** AI chỉ kiểm tra tên khóa mà không xét hình dạng của giá trị, và không loại lockfile. Test ban đầu chỉ dùng fixture "xấu", không có mẫu "sạch" để bắt cảnh báo nhầm.
4. **Verified manual fix:** Thêm `looksLikeSecret()` (giá trị phải có cả chữ lẫn số, không phải semver, không phải placeholder) và bỏ qua lockfile. Thêm vào `clean.ts` của test hai mẫu từng bị báo nhầm. Kết quả: 6/6 test pass; quét lại Lab6 chỉ còn các phát hiện trong fixture/test (đều cố ý).

### F6 – Test HTTP giả định `Request` của fetch có sẵn header `Host` (2026-12-11, task C11)
1. **Prompt issued:** "Streamable HTTP bind 127.0.0.1, kiểm tra header `Origin` → sai trả 403 + tests."
2. **Faulty AI output:** Test "allows a localhost Origin" tạo `new Request('http://127.0.0.1:3333/mcp', { headers: { origin: 'http://localhost:5173' } })` và kỳ vọng 200, nhưng nhận 403 với body `{"message":"Missing Host header"}`.
3. **Root-cause explanation:** Một `Request` của WHATWG/undici tạo bằng tay không tự sinh header `Host` (chỉ được thêm khi gửi qua mạng). Code server từ chối đúng; AI viết test sai giả định.
4. **Verified manual fix:** Thêm `host: '127.0.0.1:3333'` vào test, giữ hành vi chặn khi thiếu Host. Thêm case Host lạ → 403. Test qua socket thật (`startHttpServer(0)`) xác nhận `address === '127.0.0.1'`. Kết quả: 18/18 test pass.

### F7 – Kiểu của `vi.fn` mock cho callback duyệt (2026-12-11, task C12)
1. **Prompt issued:** "Test luồng approval của ToolLoopAgent bằng mock model."
2. **Faulty AI output:** `const ask = vi.fn(async () => false)` rồi đọc `ask.mock.calls[0]?.[0].diff`. `tsc` báo TS2493 "Tuple type '[]' of length '0' has no element at index '0'" (Vitest vẫn chạy pass, vì lỗi chỉ ở mức kiểu).
3. **Root-cause explanation:** Vitest suy ra kiểu tham số của mock từ hàm cài sẵn; hàm không khai báo tham số nên `mock.calls` có kiểu `[][]`. AI không ghi kiểu `AskApproval` cho mock.
4. **Verified manual fix:** `vi.fn<AskApproval>(async () => false)`; đồng thời thêm `@ai-sdk/provider` vào devDependencies vì test import type `LanguageModelV4GenerateResult` (trước đó chỉ có gián tiếp). Kết quả: `npm run typecheck` pass, 7/7 test pass.

### F8 – `setPosts(initialPosts)` trong `useEffect` làm mất bài đăng đến sớm (2026-12-14, task C5, sửa ở C14)
1. **Prompt issued:** "Feed `key={_id}`, `useSocialFeed` delta + cleanup + test" (C5).
2. **Faulty AI output:** `useEffect(() => { setPosts(initialPosts); }, [initialPosts]);` để nạp lại feed khi GET `/posts` trả về. Typecheck và Vitest đều pass nên lỗi lọt qua C5.
3. **Root-cause explanation:** Đây là state suy ra từ prop nhưng lại đồng bộ bằng effect: React phải render thêm một lần với dữ liệu cũ, và lệnh gán đè xoá mất bài vừa đăng (`addLocal`) hoặc bài Pusher đẩy tới trước khi GET xong. Test C5 chỉ kiểm tra hàm `mergePost`, không kiểm tra lúc nạp lại. Phát hiện khi chạy thử ESLint (`eslint-plugin-react-hooks` 7, rule `set-state-in-effect`) cho cổng CI ở Ex 3.1.
4. **Verified manual fix:** Thêm hàm thuần `seedFeed(current, initial)` (giữ bài đến sớm ở đầu, không trùng `_id`) và điều chỉnh state ngay trong render (`if (seed !== initialPosts) { … }`), bỏ effect. Thêm 2 test tái hiện bug trong `mergePost.test.ts`. Kết quả: `npm test` 17/17 pass, `npm run lint` 0 lỗi.

### F9 – `result?: any` trong test JSON-RPC của MCP server (2026-12-14, task C10, sửa ở C15)
1. **Prompt issued:** "Test stdio chỉ in JSON-RPC, trả structuredContent, lỗi trả isError" (C10).
2. **Faulty AI output:** `new Map<number, (msg: { result?: any; error?: unknown }) => void>()` và `Promise<{ result?: any; … }>`, rồi đọc `list.result.tools.find(...)` không kiểm tra.
3. **Root-cause explanation:** AI dùng `any` cho nhanh nên mọi truy cập vào `result` không được kiểm tra kiểu; `tsc` không báo vì `any` hợp lệ. ESLint `@typescript-eslint/no-explicit-any` bắt được khi thêm cổng lint.
4. **Verified manual fix:** Khai báo interface `RpcMessage` mô tả đúng các field test đọc (`tools`, `isError`, `structuredContent`, `content`), dùng `tool?.` và `content[0]?.` theo `noUncheckedIndexedAccess`. Kết quả: typecheck pass, 18/18 test pass, lint 0 lỗi.

