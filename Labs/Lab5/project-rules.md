# project-rules.md — Lab 5: Real-Time & Agentic Web

> Repo: `uits3t-lab5-realtime-agentic` · Môn Web (UIT S3T) · Lab 5
> File này là "luật chơi" của repo. Mọi code (tự viết hay AI gợi ý) đều phải tuân theo. Code vi phạm thì không merge.

---

## 1. Tech stack (chốt phiên bản)

| Phần | Công nghệ | Ghi chú |
|---|---|---|
| Frontend | React 19 + Vite | Không dùng CRA |
| State | `useReducer` + Split Context | Không dùng Redux/Zustand |
| Styling | CSS Modules + CSS thuần (`@container`, `@keyframes`, `scroll-snap`) | Không dùng styled-components, MUI v4 |
| Icon | `lucide-react` | Không dùng phosphor-react |
| Backend | Express 5 (ESM) | Async handler, không cần wrap try/catch |
| Database | MongoDB Atlas (replica set) + Mongoose 8 | Change Streams **bắt buộc** cần replica set |
| Real-time | Pusher Channels (`pusher` server, `pusher-js` client) | |
| Auth | Firebase v10+ Modular SDK (client) + `firebase-admin` (server) | Không dùng Firebase v8 namespace |
| Agentic | W3C WebMCP `navigator.modelContext` | Có feature-detect + fallback |
| Deploy | Frontend: Vercel · Backend: Render | Có thể đổi, ghi lại lý do nếu đổi |

> Nếu muốn chạy MongoDB local thay vì Atlas: `mongod --replSet rs0` rồi `rs.initiate()` trong mongosh. MongoDB standalone **không** chạy được `watch()`.

---

## 2. Cấu trúc thư mục

```
uits3t-lab5-realtime-agentic/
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
│   ├── agent/              # webmcpRegistry.js
│   ├── components/         # EvidenceGrid, ReelCard, RecoilTelemetryHud, ChatWorkspace...
│   ├── lib/                # firebase.js, api.js
│   └── styles/
└── server/
    ├── models/             # EvidenceReel, AppealSignature, Message
    ├── routes/             # reels.js, messages.js
    ├── middleware/         # verifyFirebaseToken.js, errorHandler.js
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
   - Channel: `room-${roomId}`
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
2. **Mỗi task trong TASK_DECOMPOSITION.md = 1 commit** (tối thiểu ≥ 10, kế hoạch ~30). Cấm commit cả bài một lần.
3. Commit theo Conventional Commits: `feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `test:`, `chore:`, kèm scope. Ví dụ: `feat(reels): add IntersectionObserver autoplay`.
4. Code phải chạy được ở mỗi commit (không commit code hỏng).
5. Không commit `node_modules`, `dist`, `.env`.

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
