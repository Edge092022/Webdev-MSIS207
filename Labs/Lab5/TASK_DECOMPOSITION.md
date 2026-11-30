# TASK_DECOMPOSITION.md — Lab 5: Real-Time & Agentic Web

> Mỗi task = 1 commit. Cập nhật cột **Trạng thái** (Todo / Doing / Done) sau mỗi task.
> Luật code xem `project-rules.md`. Lỗi AI ghi vào `AI_FAILURE_AUDIT.md`.

## Tổng quan

| Giai đoạn | Nội dung | Số task/commit | Điểm rubric (slide 33) |
|---|---|---|---|
| P0 Setup | Repo, env, Atlas, docs | 4 | Điều kiện nền |
| S1 Sprint 1 | Split Context + derived pagination | 5 | Mục 1 (25đ) |
| S2 Sprint 2 | Reels 60fps + atomic `$inc` | 6 | Mục 2 (25đ) |
| S3 Sprint 3 | Real-time chat + Firebase + WebMCP | 8 | Mục 3 (20đ) + một phần Mục 4 |
| HW1 | Telemetry HUD + idempotent signature | 4 | Mục 2 (bổ sung), 20% |
| HW2 | WebMCP toolkit + llms.txt | 4 | Mục 4 (30đ), 20% |
| HW3 | Multi-room + guard + deploy | 5 | Mục 3 + 4, 20% |
| D Defense | Audit, Lighthouse, luyện vấn đáp | 3 | AI audit 15% |
| **Tổng** | | **39** | |

Thứ tự phụ thuộc: `P0 → S1 → S2 → S3 → HW1 → HW2 → HW3 → D`. HW1 dựa trên S2, HW2 dựa trên S3 (WebMCP), HW3 dựa trên S3 (chat).

---

## P0 — Setup

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| P0-01 | Khởi tạo Vite React 19 + thư mục `server/` (Express 5, ESM) | `package.json`, `vite.config.js`, `server/index.js` | `npm run dev` chạy client và server, `GET /api/health` trả 200 | Trình duyệt + curl | 30' | `chore: scaffold vite react 19 and express 5 server` | Done |
| P0-02 | `.gitignore`, `.env.example` (đủ key, không có giá trị) | `.gitignore`, `.env.example` | `.env` không xuất hiện trong `git status` | `git status` | 10' | `chore: add env example and gitignore` | Done |
| P0-03 | Kết nối MongoDB Atlas (replica set) bằng Mongoose 8, không có option cũ | `server/db.js` | Log "connected", thử `watch()` không lỗi | Chạy server | 30' | `feat(server): connect mongodb atlas with mongoose 8` | Done |
| P0-04 | Thêm `project-rules.md`, `TASK_DECOMPOSITION.md`, `AI_FAILURE_AUDIT.md` (khung), `README.md` | root | Đủ 4 file | Xem repo | 15' | `docs: add project rules, task decomposition and audit template` | Done |

## S1 — Sprint 1: Evidence Dashboard Shell (Ex 0.1 + 0.2)

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| S1-01 | Viết `appReducer` thuần + `initialState` (theme, activeTab, evidenceList, filterTag, currentPage, pageSize, activeRoom, messages) | `src/context/appReducer.js` | Reducer không side effect, action HOA_SNAKE, default trả state cũ | Đọc code + test tay 2–3 action | 30' | `feat(state): add pure appReducer and initial state` | Done |
| S1-02 | `AppProvider` tách `AppStateContext` / `AppDispatchContext` + hook `useAppState`, `useAppDispatch`; effect sync `dataset.theme` với dependency `[state.theme]` | `src/context/AppProvider.jsx` | 2 provider lồng nhau, hook throw nếu dùng ngoài provider | Đổi theme → thuộc tính `data-theme` trên `<html>` đổi | 30' | `feat(state): split state and dispatch contexts` | Done |
| S1-03 | `ThemeToggle` chỉ dùng `useAppDispatch` (sửa lỗi `class=` → `className`, đảo toggle đúng) | `src/components/ThemeToggle.jsx` | Toggle đúng dark ↔ light | React DevTools Profiler: đổi trang → ThemeToggle **không** render | 20' | `feat(ui): add dispatch-only ThemeToggle` | Done |
| S1-04 | `EvidenceGrid` + `EvidenceCard`: filter + slice tính trong render (`useMemo`), `totalPages`, nút phân trang, `key={_id}` | `src/components/EvidenceGrid.jsx`, `EvidenceCard.jsx`, `Pagination.jsx` | Không có `useEffect` nào để tính slice, không warning key | Grep `useEffect` trong file = 0, console sạch | 45' | `feat(evidence): add zero-effect derived pagination grid` | Done |
| S1-05 | Layout responsive: `100dvh`, `@container`, touch target 44px; ghép vào `App.jsx` | `src/styles/*.css`, `src/App.jsx` | Không còn khung cứng 800px, co giãn 375px → 1280px | DevTools responsive mode | 40' | `style(layout): responsive shell with container queries` | Done |

## S2 — Sprint 2: Handcam Reels + Atomic Counter (Ex 1.1 + 1.2)

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| S2-01 | Model `EvidenceReel` (title, videoUrl, fps, verticalRecoilDeg, playerTag, stage, endorsements Number min 0, timestamps) + index `{createdAt:-1, endorsements:-1}` | `server/models/EvidenceReel.js` | Schema đúng kiểu, không còn `likes: String` | Tạo thử 1 doc | 20' | `feat(server): add EvidenceReel mongoose 8 schema` | Done |
| S2-02 | Seed data (6–10 reel, video ngắn hợp lệ) + `GET /api/v2/reels` | `server/seed.js`, `server/routes/reels.js` | API trả mảng có `_id` | curl | 30' | `feat(api): add reels list endpoint and seed data` | Done |
| S2-03 | `PATCH /api/v2/reels/:id/endorse` dùng `$inc` atomic, 404 nếu không có, error middleware chung | `server/routes/reels.js`, `server/middleware/errorHandler.js` | Không có read-modify-write | Stress test: 50 request song song → tăng đúng 50 | 30' | `feat(api): atomic $inc endorse endpoint` | Done |
| S2-04 | `ReelsFeed` + `ReelCard`: `100dvh`, `scroll-snap`, `object-fit: cover` | `src/components/ReelsFeed.jsx`, `ReelCard.jsx`, `src/styles/Reels.css` | Mỗi lần cuộn snap đúng 1 reel | Cuộn thử trên mobile view | 40' | `feat(reels): vertical scroll-snap feed layout` | Done |
| S2-05 | Autoplay `IntersectionObserver(0.75)` + `play().catch()` → muted, pause khi ra khỏi màn hình, `disconnect()` khi unmount; nút play/pause `aria-pressed` | `ReelCard.jsx` | Chỉ 1 video phát tại 1 thời điểm | Cuộn nhanh → video cũ dừng | 40' | `feat(reels): intersection observer autoplay lifecycle` | Done |
| S2-06 | Nút Endorse gọi PATCH (có `AbortController`), cập nhật số từ response; ticker `@keyframes` + reduced-motion | `ReelCard.jsx`, `src/lib/api.js`, `Reels.css` | Số đếm khớp DB, ticker tắt khi reduced-motion | Bấm liên tục + bật reduced-motion trong DevTools | 40' | `feat(reels): wire endorse button and css ticker` | Done |

## S3 — Sprint 3: Real-Time Agentic Chat (Ex 2.1, 2.2, 3.1, 3.2)

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| S3-01 | Firebase v10 modular client: `initializeApp`, `getAuth`, `GoogleAuthProvider`; nút đăng nhập/đăng xuất | `src/lib/firebase.js`, `src/components/AuthButton.jsx` | Đăng nhập Google được, key từ `VITE_FIREBASE_*` | Đăng nhập thử | 40' | `feat(auth): firebase v10 modular google sign-in` | Done |
| S3-02 | Middleware `verifyFirebaseToken` (firebase-admin), 401 khi thiếu/sai token | `server/middleware/verifyFirebaseToken.js` | Không token → 401, token đúng → `req.user` | curl không có header → 401 | 30' | `feat(server): firebase admin bearer token guard` | Done |
| S3-03 | Model `Message` (roomId, text, senderUid, senderName, role, timestamps) + `POST/GET /api/v2/rooms/:roomId/messages` có guard | `server/models/Message.js`, `server/routes/messages.js`, `server/index.js` | Lưu được, text bị giới hạn độ dài | curl/Postman | 30' | `feat(api): message model and guarded chat routes` | Done |
| S3-04 | Change Stream `Message.watch` insert → `pusher.trigger('room-${roomId}', 'chat-message', …)`, có `on('error')` reconnect | `server/changeStream.js`, `server/index.js`, `package.json`, `package-lock.json` | Insert trực tiếp trên Atlas → client nhận được | Insert trong Atlas UI | 40' | `feat(realtime): mongodb change stream to pusher broadcast` | Done |
| S3-05 | Hook `useRealtimeRoom(roomId)`: dependency `[roomId, dispatch]`, cleanup `unbind_all` → `unsubscribe` → `disconnect`, dispatch `APPEND_MESSAGE` (bỏ trùng `_id`) | `src/hooks/useRealtimeRoom.js`, `package.json`, `package-lock.json` | Không reconnect khi có tin mới | DevTools → WS: **1** kết nối sau 20 tin | 40' | `feat(realtime): leak-free useRealtimeRoom hook` | Done |
| S3-06 | `ChatWorkspace` UI: danh sách tin (`aria-live="polite"`), form gửi, nút gửi 44px | `src/components/ChatWorkspace.jsx`, `src/styles/ChatWorkspace.css`, `src/App.jsx`, `src/lib/api.js`, `src/context/appReducer.js` | Gửi/nhận tin real-time 2 tab | Mở 2 tab, chat qua lại | 45' | `feat(chat): accessible chat workspace ui` | Done |
| S3-07 | WebMCP read-only: `searchEvidenceClips` (`readOnlyHint: true`), feature-detect, `unregisterTool` khi unmount | `src/hooks/useEvidenceMcp.js`, `src/App.jsx`, `src/lib/api.js`, `package.json`, `package-lock.json` | Trình duyệt không có WebMCP → app không lỗi | Console sạch + test trên trình duyệt có hỗ trợ (nếu có) | 30' | `feat(agent): register read-only evidence webmcp tool` | Done |
| S3-08 | WebMCP mutating: `sendSupportMessage` gọi `client.requestUserInteraction()` trước khi POST; từ chối → throw | `src/hooks/useWebMcpChatTools.js`, `src/App.jsx` | Không có đường nào gọi API khi chưa xác nhận | Đọc code + test từ chối | 30' | `feat(agent): consent-gated sendSupportMessage tool` | Done |

## HW1 — Telemetry Reels Platform (slide 19, 30)

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| HW1-01 | Thêm telemetry vào schema (`syncOffsetMs`) + seed dữ liệu Himass/TanVuu, các vòng giải | `EvidenceReel.js`, `seed.js` | Mỗi reel có fps, verticalRecoilDeg, syncOffsetMs, playerTag, stage | API trả đủ field | 30' | `feat(server): add telemetry fields and case seed data` | Todo |
| HW1-02 | `RecoilTelemetryHud`: badge NOMINAL (≥59.4) / MARGINAL (≥55) / DESYNC (<55), tính trong render | `src/components/RecoilTelemetryHud.jsx` | Badge đúng theo ngưỡng | Đổi fps trong seed để thử 3 trường hợp | 40' | `feat(reels): recoil telemetry hud overlay` | Todo |
| HW1-03 | Filter theo player tag + stage (zero-effect), fetch có `AbortController` | `ReelsFeed.jsx` / `EvidenceGrid.jsx` | Không `useEffect` để lọc, nút filter `aria-pressed` | Đổi filter nhanh → không race | 40' | `feat(evidence): zero-effect player and stage filtering` | Todo |
| HW1-04 | Model `AppealSignature` + unique index `{reelId, voterHash}`; `POST /api/v2/reels/:id/signatures`: insert → `$inc`, E11000 → 409, `voterHash = sha256(ip + uid)` | `server/models/AppealSignature.js`, `routes/reels.js` | Ký lần 2 → 409, số đếm không tăng | Gửi 2 request cùng user | 45' | `feat(api): idempotent appeal signature with 409 on duplicate` | Todo |

## HW2 — Agentic WebMCP Copilot (slide 20, 31)

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| HW2-01 | `webmcpRegistry.js` + tool `queryEvidenceTelemetry` (read-only) + `GET /api/v2/reels/:id/telemetry` | `src/agent/webmcpRegistry.js`, `routes/reels.js` | Trả fps, recoil, desync | Gọi thử `execute` | 40' | `feat(agent): queryEvidenceTelemetry tool and endpoint` | Todo |
| HW2-02 | Tool `compareBanTimeline` (read-only), so mốc ban với timestamp handcam | `webmcpRegistry.js`, data ban log | Trả kết quả so sánh có cấu trúc | Gọi thử `execute` | 40' | `feat(agent): compareBanTimeline read-only tool` | Todo |
| HW2-03 | Tool `draftCommunityAppeal` (`readOnlyHint: false`): validate Zod → `requestUserInteraction` → stage payload; sanitize input từ chat | `webmcpRegistry.js` | Input sai → lỗi rõ ràng; không xác nhận → không ghi | Test input xấu + từ chối | 45' | `feat(agent): consent-gated draftCommunityAppeal with zod` | Todo |
| HW2-04 | `public/llms.txt` (endpoint, rate limit, chính sách) + `public/robots.txt` | `public/` | Truy cập `/llms.txt` được | Mở trên trình duyệt | 20' | `docs(agent): add llms.txt and robots.txt` | Todo |

## HW3 — Multi-Room Chat & Deploy (slide 21, 32)

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| HW3-01 | 2 phòng: Community Appeal Hub & Hen Ho Nhung Khong Yeu; `SET_ROOM` đổi phòng, hook tự cleanup phòng cũ | `ChatWorkspace.jsx`, `appReducer.js` | Đổi phòng không lẫn tin | WS vẫn **1** kết nối sau 20 tin + đổi phòng | 40' | `feat(chat): multi-room switching` | Todo |
| HW3-02 | Change stream lọc theo phòng, chỉ broadcast đúng channel | `server/changeStream.js` | Tin phòng A không hiện ở phòng B | 2 tab, 2 phòng | 20' | `refactor(realtime): scope change stream broadcast per room` | Todo |
| HW3-03 | Drawer `@container` chuyển ở 600px, nút toggle `aria-expanded` | `ChatWorkspace.css` | Dưới 600px drawer ẩn/hiện đúng | Responsive mode | 40' | `style(chat): container query drawer with aria-expanded` | Todo |
| HW3-04 | A11y polish: target 44px, tương phản bubble ≥ 4.5:1 | CSS | Lighthouse Accessibility ≥ 95 | Lighthouse | 40' | `fix(a11y): touch targets and bubble contrast` | Todo |
| HW3-05 | Deploy frontend (Vercel) + backend (Render), cấu hình env trên host, cập nhật README | `README.md` | Link chạy được, không lộ key | Mở link trên điện thoại | 60' | `chore(deploy): deploy client and server, update readme` | Todo |

## D — Defense & Nộp bài

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| D-01 | Hoàn thiện `AI_FAILURE_AUDIT.md` (mỗi lỗi: prompt, code sai, nguyên nhân, code đúng) | `AI_FAILURE_AUDIT.md` | ≥ 5 mục thật | Đọc lại | 40' | `docs: complete ai failure audit` | Todo |
| D-02 | Rà soát bảo mật: grep key trong lịch sử git, kiểm tra `.env.example` | — | Không có secret trong repo | `git log -p \| grep -i key` | 20' | `chore: security review before submission` | Todo |
| D-03 | Luyện 4 challenge vấn đáp (slide 28): A split context, B zero-effect, C websocket leak, D consent guard; README có link prompt | `README.md` | Tự làm mỗi challenge < 3 phút | Bấm giờ | 60' | `docs: add defense notes and prompt link to readme` | Todo |

---

## Checklist kiểm chứng trước khi nộp

- [ ] ≥ 10 commit (kế hoạch 39), không có ghi công AI
- [ ] Profiler: ThemeToggle không render khi đổi trang
- [ ] Không còn `useEffect` nào để tính pagination/filter
- [ ] Stress test `$inc`: N request song song → tăng đúng N
- [ ] Ký trùng → 409
- [ ] DevTools WS: đúng 1 kết nối sau 20 tin
- [ ] Không token → 401
- [ ] Tool WebMCP ghi dữ liệu luôn hỏi xác nhận
- [ ] `/llms.txt`, `/robots.txt` truy cập được
- [ ] Lighthouse Accessibility ≥ 95
- [ ] Không có secret trong repo, `.env.example` đầy đủ
- [ ] Link deploy + link prompt trong README
