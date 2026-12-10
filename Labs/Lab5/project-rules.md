# project-rules.md — Lab 5: Real-Time & Agentic Web

> Repo: `Edge092022/Webdev-MSIS207` · thư mục `Labs/Lab5` · Môn Web (UIT S3T) · Lab 5
> File này là "luật chơi" của repo. Mọi code (tự viết hay AI gợi ý) đều phải tuân theo. Code vi phạm thì không merge.

---

## 1. Tech stack (chốt phiên bản)

| Phần | Công nghệ | Ghi chú |
|---|---|---|
| Frontend | React 19 + Vite | Không dùng CRA |
| State | `useReducer` + Split Context | Không dùng Redux/Zustand |
| Styling | CSS Modules + CSS thuần (`@container`, `@keyframes`, `scroll-snap`) | Không dùng styled-components, MUI v4 |
| Icon | `lucide-react` | Không dùng phosphor-react |
| Font | `@fontsource/cinzel` (400, 700) | Thêm ở UI-01, chỉ cho tiêu đề/nút; chữ thân giữ `system-ui` |
| Backend | Express 5 (ESM) | Async handler, không cần wrap try/catch |
| Database | MongoDB Atlas (replica set) + Mongoose 8 | Change Streams **bắt buộc** cần replica set |
| Real-time | Pusher Channels (`pusher` server, `pusher-js` client) | |
| Auth | Firebase v10+ Modular SDK (client) + `firebase-admin` (server) | Không dùng Firebase v8 namespace |
| Agentic | W3C WebMCP `navigator.modelContext` | Có feature-detect + fallback |
| Validation | `zod` (client tool WebMCP) | Đã có từ S3-07 |
| Rate limit | `express-rate-limit` | Thêm ở HW2, chỉ cho endpoint read-only agent dùng |
| CORS | `cors` | Thêm ở HW3-07, chỉ cho origin trong `CLIENT_ORIGIN` (mục 13.6) |
| Deploy | Frontend: Vercel · Backend: Render | Có thể đổi, ghi lại lý do nếu đổi |

> Nếu muốn chạy MongoDB local thay vì Atlas: `mongod --replSet rs0` rồi `rs.initiate()` trong mongosh. MongoDB standalone **không** chạy được `watch()`.

---

## 2. Cấu trúc thư mục

```
Labs/Lab5/
├── .env.example            # liệt kê key, KHÔNG có giá trị thật
├── .gitignore              # có .env, node_modules, dist
├── project-rules.md
├── TASK_DECOMPOSITION.md
├── AI_FAILURE_AUDIT.md
├── README.md               # cách chạy, link deploy, link prompt
├── public/
│   ├── llms.txt
│   └── robots.txt
├── src/
│   ├── context/            # AppProvider.jsx, appReducer.js, hooks useAppState/useAppDispatch
│   ├── hooks/              # useRealtimeRoom, useEvidenceMcp, useWebMcpChatTools
│   ├── agent/              # webmcpRegistry.js, devModelContextMock.js (chỉ dev)
│   ├── components/         # EvidenceGrid, ReelCard, RecoilTelemetryHud, AppealDraftPanel, ChatWorkspace...
│   ├── lib/                # firebase.js, api.js, telemetry.js (hàm thuần), rooms.js
│   └── styles/
└── server/
    ├── config/             # rooms.js (danh sách phòng hợp lệ)
    ├── data/               # caseTimeline.js (mốc vụ việc + nguồn)
    ├── models/             # EvidenceReel, AppealSignature, Message
    ├── routes/             # reels.js, messages.js, pusherAuth.js
    ├── middleware/         # verifyFirebaseToken.js, errorHandler.js, rateLimit.js
    ├── changeStream.js
    └── index.js
```

---

## 3. Luật State & Rendering

1. **Reducer thuần:** `appReducer(state, action)` chỉ trả về state mới. Không gọi API, không `console.log` side effect, không đụng DOM, không mutate state cũ.
2. **Split Context:** state đi qua `AppStateContext`, `dispatch` đi qua `AppDispatchContext`. Component chỉ cần dispatch (ví dụ `ThemeToggle`) **chỉ** được dùng `useAppDispatch()`.
3. **Action type** viết HOA_SNAKE: `SET_THEME`, `SET_PAGE`, `SET_FILTER`, `APPEND_MESSAGE`, `SET_ROOM`...
4. **Zero-effect derived state:** pagination, filter, `totalPages`, `visibleItems` tính ngay trong render (dùng `useMemo` nếu tốn). **Cấm** `useEffect` để set lại một state suy ra từ state khác.
5. `useEffect` chỉ dùng để **đồng bộ với hệ thống bên ngoài**: DOM (`dataset.theme`), IntersectionObserver, Pusher, WebMCP, fetch có `AbortController`.
6. **Key ổn định:** luôn `key={item._id}`. Cấm dùng index mảng.
7. Khởi tạo đúng kiểu: mảng là `useState([])`, không phải `useState("")`.
8. Fetch trong effect phải có `AbortController` và abort ở cleanup.

## 4. Luật Reels & Media

1. Container `height: 100dvh`, `scroll-snap-type: y mandatory`. Video dùng `object-fit: cover`, `width/height: 100%`.
2. Autoplay qua `IntersectionObserver({ threshold: 0.75 })`. `video.play()` luôn có `.catch()` (bị chặn autoplay thì chuyển sang muted). Ra khỏi viewport thì `pause()`.
3. Observer phải `disconnect()` trong cleanup.
4. Ticker/marquee bằng `@keyframes` + `translate3d`. Có `@media (prefers-reduced-motion: reduce)` để tắt animation.
5. Không cài `react-ticker`, `@material-ui/*`, `react-virtualized-legacy`.

## 5. Luật Backend (Express 5 + Mongoose 8)

1. Chỉ dùng `async/await`. **Cấm** callback kiểu `Model.find({}, (err, docs) => ...)`.
2. **Cấm** option cũ: `useNewUrlParser`, `useUnifiedTopology`, `useCreateIndex`, `useFindAndModify`.
3. Bộ đếm dùng atomic: `findByIdAndUpdate(id, { $inc: { endorsements: 1 } }, { new: true, runValidators: true })`. **Cấm** read-modify-write (`findById` → `++` → `save()`).
4. Số là `Number`: `endorsements: { type: Number, default: 0, min: 0 }`. Không lưu số dưới dạng `String`.
5. Schema có `{ timestamps: true }`.
6. Không tìm thấy thì trả `404`, trùng chữ ký (E11000) thì trả `409`, thiếu hoặc sai token thì `401`. Lỗi còn lại đi qua error middleware chung và trả JSON `{ error }`.
7. API có prefix `/api/v2/...`.

## 6. Luật Real-time

1. `useRealtimeRoom(roomId)` có dependency **chỉ** `[roomId, dispatch]`. **Cấm** đưa `messages` vào dependency.
2. Cleanup bắt buộc đủ 3 bước: `channel.unbind_all()` → `pusher.unsubscribe(channelName)` → `pusher.disconnect()`.
3. Handler chỉ `dispatch({ type: 'APPEND_MESSAGE', payload })`. Bỏ qua tin trùng theo `_id`.
4. **Tên channel/event thống nhất** (slide ghi lệch nhau, repo này chốt như sau):
   - Channel: `room-${roomId}` (nếu làm HW3-04 thì đổi thành `private-room-${roomId}`, xem mục 13.5)
   - Event tin nhắn: `chat-message`
   - Event cập nhật reel: `evidence-updated`
5. Change Stream: `Model.watch([{ $match: { operationType: 'insert' } }])` (hoặc `fullDocument: 'updateLookup'` khi cần update). Có `on('error')` để reconnect. Gửi `_id.toString()` cho client.
6. Kiểm chứng: Chrome DevTools → Network → WS có **đúng 1** kết nối sau ≥ 20 tin nhắn.

## 7. Luật Auth & Bảo mật

1. **Không commit secret.** `.env` nằm trong `.gitignore`. `.env.example` chỉ có tên key.
2. Biến phía client bắt đầu bằng `VITE_` (`VITE_PUSHER_KEY`, `VITE_PUSHER_CLUSTER`, `VITE_FIREBASE_*`, `VITE_API_URL`). Secret server (`PUSHER_SECRET`, `MONGODB_URI`, service account Firebase) chỉ ở server qua `process.env`.
3. Firebase client: `initializeApp`, `getAuth`, `GoogleAuthProvider`, `signInWithPopup` (import từ `firebase/app` và `firebase/auth`).
4. Server: middleware `verifyFirebaseToken` đọc `Authorization: Bearer <idToken>` và verify bằng `firebase-admin`. Từ Sprint 3 trở đi, các route ghi dữ liệu bắt buộc qua `verifyFirebaseToken` (route endorse ở Sprint 2 được gắn guard bổ sung tại S3-02).
5. Nội dung chat là **dữ liệu không tin cậy**: sanitize khi hiển thị (React escape mặc định, cấm `dangerouslySetInnerHTML`), giới hạn độ dài.
6. Trước mỗi commit chạy `git diff --cached` để kiểm tra không lọt key.

## 8. Luật WebMCP (Agentic Web)

1. Lấy WebMCP context tương thích nhiều bản: `const mc = document.modelContext ?? navigator.modelContext;`. Nếu không có context thì return; app vẫn chạy bình thường khi không có WebMCP.
2. Đăng ký tool trong `useEffect` bằng `mc.registerTool(tool, { signal: controller.signal })`. Dùng `AbortController` để quản lý vòng đời đăng ký.
3. Tool chỉ đọc khai báo cả `annotations: { readOnlyHint: true }` (theo spec hiện hành) và `readOnlyHint: true` ở cấp tool (tương thích slide).
4. Cleanup gọi `controller.abort()` trước; nếu `mc.unregisterTool` tồn tại thì gọi thêm `mc.unregisterTool(name)` để tương thích API cũ.
5. Tool thay đổi dữ liệu phải xin xác nhận trước khi gọi API: dùng `await client.requestUserInteraction(...)` nếu có; nếu không, fallback sang `window.confirm()`. Người dùng từ chối thì throw và không gọi API. `client` là tham số thứ hai của `execute(params, client)`.
6. Input schema viết bằng JSON Schema đầy đủ (`type`, `properties`, `required`), field tên `inputSchema`. Validate lại trong `execute` (Zod) trước khi dùng.
7. Không cài package lạ (ví dụ `@webmcp/runtime`) khi chưa xác minh trên npm.
8. `public/llms.txt` mô tả endpoint, rate limit, chính sách an toàn. `public/robots.txt` khai báo quyền crawler.

## 9. Accessibility (WCAG 2.2 AA)

- Touch target ≥ 44×44px. Tương phản chữ ≥ 4.5:1.
- Dùng `<button>` thật, có `aria-label`, `aria-pressed`, `aria-expanded` đúng trạng thái.
- Khung chat có `aria-live="polite"`.
- Có `prefers-reduced-motion`.
- Lighthouse Accessibility ≥ 95 trước khi nộp.

## 10. Luật Git

1. **Commit chỉ đứng tên mình.** Cấm `Co-Authored-By`, `Generated with ...` hay bất kỳ ghi công AI nào trong commit, PR, file.
2. **Mỗi task trong TASK_DECOMPOSITION.md = 1 commit** (tối thiểu ≥ 10, kế hoạch 50). Cấm commit cả bài một lần.
3. Commit theo Conventional Commits: `feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `test:`, `chore:`, kèm scope. Ví dụ: `feat(reels): add IntersectionObserver autoplay`.
4. Code phải chạy được ở mỗi commit (không commit code hỏng).
5. Không commit `node_modules`, `dist`, `.env`.
6. Commit trong repo chung `Webdev-MSIS207`; chỉ `git add` file trong `Labs/Lab5` thuộc task đang làm (cấm `git add .` ở thư mục gốc repo).
7. Tự commit và tự push. AI chỉ gợi ý commit message, không tự chạy `git commit`/`git push`.

## 11. Quy trình làm việc với AI

1. Viết/cập nhật task trong `TASK_DECOMPOSITION.md` **trước**, rồi mới code.
2. Mỗi lần chỉ giao AI **1 task**, kèm file này làm ngữ cảnh.
3. Tự đọc từng dòng code AI đưa, tự chạy và kiểm chứng theo tiêu chí của task.
4. AI sinh code sai (vi phạm mục 3–8) thì ghi ngay vào `AI_FAILURE_AUDIT.md`: prompt, code sai, nguyên nhân, code đã sửa.
5. Phải giải thích được mọi dòng code đã nộp (chuẩn bị vấn đáp).

## 12. Danh sách cấm (theo slide 29)

| # | Pattern cấm | Cách đúng |
|---|---|---|
| 1 | `useEffect(..., [roomId, messages])` cho Pusher | `[roomId, dispatch]` + cleanup đủ |
| 2 | `firebase.initializeApp()`, `firebase.auth()` (v8) | `initializeApp()`, `getAuth(app)` (v10) |
| 3 | Mongoose callback, `useNewUrlParser` | `await Model.findById(id)` |
| 4 | `react-ticker`, `@material-ui/core`, styled-components | CSS `@keyframes`, CSS Modules, lucide-react |
| 5 | Tool WebMCP ghi dữ liệu không hỏi người dùng | `await client.requestUserInteraction()` trước |
| 6 | `useEffect` set state slice/filter | Tính trong render (`useMemo`) |
| 7 | `key={index}` | `key={item._id}` |
| 8 | Hardcode API key | `import.meta.env.VITE_*` / `process.env` |
| 9 | Ký appeal kiểu `countDocuments` rồi `set`, hoặc `findById` → `++` → `save()` | Insert `AppealSignature` (unique index) → `$inc`; E11000 → 409 |
| 10 | Tool WebMCP tự POST dữ liệu cuối cùng | Chỉ stage bản nháp sau khi người dùng đồng ý; người dùng tự bấm gửi |
| 11 | Mock `modelContext` lọt vào bản production | Chỉ nạp khi `import.meta.env.DEV` |
| 12 | Bịa số liệu/kết luận về người thật rồi trình bày như sự thật | Mốc thời gian có nguồn; số telemetry gắn nhãn dữ liệu mẫu |
| 13 | `cors()` mở cho mọi origin khi deploy | `cors({ origin: process.env.CLIENT_ORIGIN })` |

## 13. Luật riêng cho Homework

> Slide 19–21 và 30–32 có vài chỗ mâu thuẫn hoặc thiếu chi tiết. Repo chốt như dưới đây; khi nộp, ghi lý do trong README nếu khác slide.

### 13.1 Dữ liệu vụ việc (HW1, HW2)

1. Himass và TanVuu là người thật. Mốc thời gian (ngày ban, giải đấu, phản hồi của nhà phát hành) phải có **link nguồn** (báo, thông báo chính thức) lưu trong `server/data/caseTimeline.js`.
2. Mốc nào không tìm được nguồn (ví dụ ngày 23/09/2026 trong slide) thì ghi `source: 'đề bài Lab 5 (slide 19)'`, không viết như sự thật đã kiểm chứng.
3. Số telemetry (fps, recoil, syncOffsetMs) là **dữ liệu mẫu** cho bài lab. UI và output tool WebMCP phải có nhãn "sample data". Không viết câu kết luận ai gian lận hay không gian lận.
4. Reel có `isSample = true` thì UI và tool WebMCP phải hiện nhãn sample data.

### 13.2 Telemetry HUD (HW1)

1. Ngưỡng và phép tính nằm trong `src/lib/telemetry.js` dưới dạng **hàm thuần**: `getFpsBadge(fps)` → `'NOMINAL'` (≥ 59.4) / `'MARGINAL'` (≥ 55) / `'DESYNC'` (< 55), `calcZoneDelta(verticalRecoilDeg, zone)`. HUD và tool `queryEvidenceTelemetry` dùng chung, không viết ngưỡng hai nơi.
2. HUD tính trong render (`useMemo` nếu cần), không `useEffect`. Marquee dùng `@keyframes` + tắt khi `prefers-reduced-motion`.
3. Schema `EvidenceReel`: `syncOffsetMs` là `Number`, required, **không** `min`. Quy ước dấu: dương = handcam chậm hơn game (đi sau), âm = handcam đi trước.
4. `zone` là `String`, required, trim, **không** enum. `calcZoneDelta` gặp zone không có trong bảng thì trả `0`, không throw.
5. Mở rộng so với slide: `getFpsBadge` trả `'UNKNOWN'` khi fps không phải số hữu hạn (`Number.isFinite`, không ép kiểu, không throw), vì thiếu dữ liệu không được gắn nhãn DESYNC cho người thật. `calcZoneDelta` trả `null` khi recoil không hữu hạn (ưu tiên hơn zone lạ). Lib không làm tròn; UI tự format.

### 13.3 Chữ ký appeal idempotent (HW1)

1. Slide lệch nhau: slide 19 ghi `PATCH /api/v2/reels/:id/endorse`, slide 30 ghi `POST /api/v2/reels/:id/signatures`. **Chốt:** `POST /signatures` là đường chính; `PATCH /endorse` gọi chung một hàm service nên cũng idempotent.
2. Thứ tự: kiểm tra reel tồn tại (404) → `AppealSignature.create({ reelId, voterHash })` → nếu thành công mới `$inc: { endorsements: 1 }` → E11000 (`err.code === 11000`) trả **409**, không tăng số.
3. `voterHash = sha256(req.ip + req.user.uid)` đúng theo slide 30. Bật `app.set('trust proxy', 1)` để `req.ip` đúng khi chạy sau proxy Render. Hạn chế: cùng tài khoản đổi IP thì ký được lần nữa, ghi hạn chế này vào README.
4. Route ký bắt buộc qua `verifyFirebaseToken`.

### 13.4 WebMCP toolkit (HW2)

1. 3 tool HW2 khai báo trong `src/agent/webmcpRegistry.js`, đăng ký qua một hook duy nhất, theo đúng mục 8. Tên tool giữ đúng slide: `queryEvidenceTelemetry`, `compareBanTimeline`, `draftCommunityAppeal`. Tool S3 (`searchEvidenceClips`, `sendSupportMessage`) giữ nguyên để không làm hỏng Sprint 3.
2. Output tool là JSON có cấu trúc. Text không tin cậy (tiêu đề reel, nội dung chat) đặt trong field dữ liệu riêng, cắt độ dài, không ghép vào câu hướng dẫn cho agent.
3. `draftCommunityAppeal`: validate Zod → `requestUserInteraction` (fallback `window.confirm`) → `dispatch({ type: 'STAGE_APPEAL_DRAFT' })`. Tool **không** gọi API ghi. Người dùng xem bản nháp ở `AppealDraftPanel` rồi tự bấm gửi hoặc hủy.
4. Endpoint read-only cho agent (`/telemetry`, `/ban-timeline`) giới hạn 100 request/phút, quá thì 429. Con số này ghi đúng trong `llms.txt`.
5. Mock `modelContext` để demo trên trình duyệt chưa hỗ trợ WebMCP chỉ nạp khi `import.meta.env.DEV`.

### 13.5 Multi-room chat (HW3)

1. Phòng hợp lệ khai báo một chỗ mỗi phía: `src/lib/rooms.js` và `server/config/rooms.js`.
   - `community-appeal-hub` — Community Appeal Hub
   - `hen-ho-nhung-khong-yeu` — Hen Ho Nhung Khong Yeu
2. Server từ chối room không có trong danh sách (400). Change stream `$match` theo `fullDocument.roomId` thuộc danh sách.
3. (HW3-04, theo slide 32 "intercepts WebSocket handshakes") Dùng Pusher private channel `private-room-${roomId}`, endpoint `POST /api/pusher/auth` qua `verifyFirebaseToken`, kiểm tra room hợp lệ trước khi ký auth.
4. Đổi phòng chỉ đổi `activeRoom`; hook tự cleanup phòng cũ. Vẫn đúng **1** WebSocket sau 20+ tin và nhiều lần đổi phòng.

### 13.6 Deploy (HW3)

1. Server: `cors({ origin: process.env.CLIENT_ORIGIN })`, `trust proxy`, đọc `PORT` từ host.
2. Biến mới thêm vào `.env.example` (chỉ tên key): `CLIENT_ORIGIN`.
3. Frontend Vercel: `vercel.json` rewrite SPA, `VITE_API_URL` trỏ tới URL Render.
4. Firebase → Authorized domains thêm domain Vercel. Atlas → Network Access cho phép IP của Render.
5. Render free sẽ ngủ khi không có request; change stream chạy cùng process server nên phải "đánh thức" server trước khi demo.
