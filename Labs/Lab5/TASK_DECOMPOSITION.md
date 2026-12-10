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
| HW1 | Telemetry HUD + idempotent signature | 8 | Mục 2 (bổ sung), 20% |
| HW2 | WebMCP toolkit + llms.txt | 7 | Mục 4 (30đ), 20% |
| HW3 | Multi-room + guard + deploy | 9 | Mục 3 + 4, 20% |
| D Defense | Audit, Lighthouse, luyện vấn đáp | 3 | AI audit 15% |
| **Tổng** | | **50** | |

Thứ tự phụ thuộc: `P0 → S1 → S2 → S3 → HW1 → HW2 → HW3 → D`. HW1 dựa trên S2, HW2 dựa trên HW1 (telemetry + dữ liệu vụ việc) và S3 (WebMCP), HW3 dựa trên S3 (chat). Luật riêng cho homework: `project-rules.md` mục 13.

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
| HW1-01 | Thêm `syncOffsetMs` (Number) và `zone` (server giải đấu) vào schema `EvidenceReel` | `server/models/EvidenceReel.js` | Field đúng kiểu, có `min`/`required` hợp lý | Tạo thử 1 doc | 15' | `feat(server): add sync offset and zone telemetry fields` | Done |
| HW1-02 | Tìm nguồn và soạn mốc vụ việc Himass/TanVuu (có link) + seed lại reel theo player tag/stage; số telemetry gắn nhãn sample (rules 13.1) | `server/data/caseTimeline.js`, `server/seed.js`, `server/models/EvidenceReel.js` | Mỗi mốc có `source`; mỗi reel đủ fps, recoil, syncOffsetMs, zone, playerTag, stage | `GET /api/v2/reels` trả đủ field | 45' | `feat(server): seed case timeline with sources and telemetry` | Done |
| HW1-03 | Hàm thuần `getFpsBadge`, `calcZoneDelta` | `src/lib/telemetry.js`, `src/lib/telemetry.test.js`, `package.json` | Không import React, không side effect | Thử 60 / 57 / 50 fps → NOMINAL / MARGINAL / DESYNC; biên 59.4 và 55 | 25' | `feat(telemetry): pure fps badge and zone delta helpers` | Done |
| HW1-04 | `RecoilTelemetryHud` overlay trên `ReelCard` (fps, verticalRecoilDeg, syncOffsetMs, badge, nhãn sample) + marquee `@keyframes`, tắt khi reduced-motion | `src/components/RecoilTelemetryHud.jsx`, `ReelCard.jsx`, `Reels.css` | Không `useEffect` trong HUD; chữ HUD tương phản ≥ 4.5:1 | Bật reduced-motion trong DevTools | 45' | `feat(reels): recoil telemetry hud overlay` | Done |
| HW1-05 | Filter theo player tag (Himass / TanVuu) + stage, tính trong render; nút filter `aria-pressed`; fetch danh sách có `AbortController` | `ReelsFeed.jsx`, `appReducer.js`, `Reels.css` | Grep `useEffect` để lọc = 0; `key={_id}` | Đổi filter nhanh, console sạch | 40' | `feat(reels): zero-effect player and stage filtering` | Done |
| HW1-06 | Model `AppealSignature` (`reelId` ObjectId ref, `voterHash`, timestamps) + unique index `{ reelId: 1, voterHash: 1 }` | `server/models/AppealSignature.js` | Index được tạo trên Atlas | Atlas → Indexes | 15' | `feat(server): appeal signature model with compound unique index` | Done |
| HW1-07 | Service ký idempotent + `POST /api/v2/reels/:id/signatures`; `PATCH /endorse` dùng chung service; `trust proxy` (rules 13.3) | `server/services/signReel.js`, `server/routes/reels.js`, `server/index.js` | Ký lần 1 → 200 + số tăng; lần 2 → 409, số không đổi; reel sai id → 404 | Gửi 20 request song song cùng token → số chỉ tăng 1 | 45' | `feat(api): idempotent appeal signature with 409 on duplicate` | Done |
| HW1-08 | Nút "Ký appeal" trên `ReelCard`: gửi Bearer token, 409 → trạng thái "Đã ký" (`aria-pressed="true"`), chưa đăng nhập → nhắc đăng nhập | `ReelCard.jsx`, `src/lib/api.js`, `Reels.css` | Không bao giờ hiện số đếm sai | Bấm 2 lần, F5 lại vẫn đúng | 35' | `feat(reels): sign appeal button with duplicate state` | Done |

## HW2 — Agentic WebMCP Copilot (slide 20, 31)

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| HW2-01 | `GET /api/v2/reels/:id/telemetry` + `GET /api/v2/reels/:id/ban-timeline` + rate limit 100 req/phút | `server/routes/reels.js`, `server/middleware/rateLimit.js`, `package.json`, `package-lock.json` | Request thứ 101 trong 1 phút → 429 | Script/curl lặp 101 lần | 40' | `feat(api): telemetry and ban timeline endpoints with rate limit` | Done |
| HW2-02 | `webmcpRegistry.js` (mảng định nghĩa tool) + hook `useWebMcpRegistry` đăng ký bằng `signal`, cleanup abort + `unregisterTool` fallback; tool `queryEvidenceTelemetry` (read-only, dùng `telemetry.js`) | `src/agent/webmcpRegistry.js`, `src/hooks/useWebMcpRegistry.js`, `src/App.jsx` | Trình duyệt không có WebMCP → app chạy, console sạch | Unmount/mount lại → không đăng ký trùng | 45' | `feat(agent): webmcp registry and queryEvidenceTelemetry tool` | Done |
| HW2-03 | Tool `compareBanTimeline` (read-only): so mốc ban với timestamp handcam, trả JSON có `source` từng mốc | `webmcpRegistry.js`, `src/lib/timeline.js`, `src/lib/timeline.test.js`, `src/lib/api.js` | Output có cấu trúc, có nhãn sample, không kết luận gian lận | Gọi thử `execute` | 35' | `feat(agent): compareBanTimeline read-only tool` | Done |
| HW2-04 | Action `STAGE_APPEAL_DRAFT` / `DISCARD_APPEAL_DRAFT` + `AppealDraftPanel` cho người dùng sửa/gửi/hủy bản nháp | `appReducer.js`, `appReducer.test.js`, `src/components/AppealDraftPanel.jsx`, `src/styles/AppealDraftPanel.css`, `src/App.jsx` | Reducer vẫn thuần; panel dùng được bằng bàn phím | Dispatch tay 1 bản nháp | 40' | `feat(agent): appeal draft staging panel` | Done |
| HW2-05 | Tool `draftCommunityAppeal` (`readOnlyHint: false`): Zod + JSON Schema `inputSchema` → sanitize → `requestUserInteraction`/`confirm` → dispatch stage; không gọi API | `webmcpRegistry.js` | Input sai → lỗi rõ; từ chối → throw, state không đổi | Test input xấu (text dài, chứa câu lệnh "ignore previous...") + từ chối | 45' | `feat(agent): consent-gated draftCommunityAppeal with zod` | Done |
| HW2-06 | Mock `modelContext` chỉ trong dev + panel nhỏ gọi thử 3 tool để demo/quay video | `src/agent/devModelContextMock.js`, `src/main.jsx` | `npm run build` → bundle không chứa mock | Grep `dist/` | 35' | `chore(agent): dev-only webmcp mock for demo` | Done |
| HW2-07 | Cập nhật `public/llms.txt` (endpoint mới, rate limit, chính sách consent, nhãn sample) + thêm `public/robots.txt` | `public/` | Truy cập `/llms.txt`, `/robots.txt` được | Mở trên trình duyệt | 20' | `docs(agent): update llms.txt and add robots.txt` | Done |

## HW3 — Multi-Room Chat & Deploy (slide 21, 32)

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| HW3-01 | Danh sách phòng hợp lệ ở client + server; route messages trả 400 với room lạ | `src/lib/rooms.js`, `src/lib/rooms.test.js`, `server/config/rooms.js`, `server/routes/messages.js`, `src/context/appReducer.js`, `src/components/AppealDraftPanel.jsx` | Room lạ → 400 | curl room lạ | 25' | `feat(chat): shared room whitelist with server validation` | Done |
| HW3-02 | UI chọn 2 phòng (Community Appeal Hub, Hen Ho Nhung Khong Yeu), `SET_ROOM`, hook tự cleanup phòng cũ | `ChatWorkspace.jsx`, `ChatWorkspace.css`, `appReducer.js`, `appReducer.test.js` | Đổi phòng không lẫn tin | WS vẫn **1** kết nối sau 20 tin + đổi phòng nhiều lần | 40' | `feat(chat): multi-room switching` | Done |
| HW3-03 | Change stream `$match` theo `fullDocument.roomId` thuộc danh sách, chỉ broadcast đúng channel | `server/changeStream.js` | Tin phòng A không hiện ở phòng B | 2 tab, 2 phòng | 20' | `refactor(realtime): scope change stream broadcast per room` | Done |
| HW3-04 | Pusher private channel `private-room-${roomId}` + `POST /api/pusher/auth` qua `verifyFirebaseToken` (rules 13.5.3) | `server/routes/pusherAuth.js`, `server/changeStream.js`, `useRealtimeRoom.js` | Chưa đăng nhập → không subscribe được (401) | DevTools Network: auth 401/200 | 45' | `feat(realtime): firebase-guarded pusher private channels` | Skipped — thiếu thời gian, không bắt buộc; giữ channel public `room-${roomId}` (rules 6.4) |
| HW3-05 | Drawer `@container` chuyển ở 600px, nút toggle `aria-expanded` | `ChatWorkspace.jsx`, `ChatWorkspace.css` | Dưới 600px drawer ẩn/hiện đúng | Responsive mode | 40' | `style(chat): container query drawer with aria-expanded` | Done |
| HW3-06 | A11y polish: target 44px, tương phản bubble ≥ 4.5:1, focus ring | `src/styles/App.css` | Lighthouse Accessibility ≥ 95 | Lighthouse (lưu ảnh chụp cho báo cáo) | 40' | `fix(a11y): touch targets and bubble contrast` | Done (code); Lighthouse chờ tự chạy |
| HW3-07 | Chuẩn bị deploy: `cors` theo `CLIENT_ORIGIN`, `trust proxy`, `vercel.json`, cập nhật `.env.example` | `server/index.js`, `vercel.json`, `.env.example`, `package.json`, `package-lock.json`, `project-rules.md` | Chạy local vẫn đúng; origin lạ bị chặn | curl với header `Origin` lạ | 30' | `chore(deploy): cors origin, proxy trust and vercel config` | Done |
| HW3-08 | Deploy backend lên Render, cấu hình env trên host, Atlas Network Access | (host) + `README.md` | `GET /api/health` trên URL Render trả 200 | curl | 40' | `docs(deploy): document render backend deployment` | Todo |
| HW3-09 | Deploy frontend lên Vercel, Firebase Authorized domains, link deploy trong README | (host) + `README.md` | Đăng nhập, chat 2 phòng, ký appeal chạy trên link thật | Mở link trên điện thoại | 40' | `docs(deploy): add live vercel url and verification notes` | Todo |

## UI — Dark fantasy theme

> Chỉ lấy phong cách từ ảnh tham khảo (nền xanh đen, viền vàng ngà, nhấn tím). Không chép icon/họa tiết; họa tiết tự vẽ bằng CSS/SVG đơn giản. Không đổi logic JS. Bắt buộc: chữ ≥ 4.5:1, target ≥ 44px, tắt hoạt ảnh khi `prefers-reduced-motion`, Lighthouse Accessibility ≥ 95, kiểm ở 375/768/1280px.

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| UI-01 | Design tokens 2 theme (dark: xanh đen + vàng ngà + tím; light: giấy da) + font Cinzel cho tiêu đề | `src/styles/App.css`, `src/main.jsx`, `package.json`, `package-lock.json`, `project-rules.md` | Mọi cặp chữ/nền ≥ 4.5:1, viền/focus ≥ 3:1 | Script tính tương phản + build | 30' | `style(theme): dark fantasy design tokens and font` | Done |
| UI-02 | Nút, tab, bộ lọc: khung góc nhọn, 3 trạng thái (thường / hover / active tím), focus ring rõ; nút Play/Pause không đè header | `App.css`, `Reels.css`, `AppealDraftPanel.css` | Target ≥ 44px, focus thấy rõ, không chồng lớp ở 375/768/1280px | Responsive mode + Tab bàn phím | 45' | `style(theme): ornate buttons and tabs` | Todo |
| UI-03 | Khung trang trí cho EvidenceCard, ReelCard (details), HUD | `App.css`, `Reels.css` | Chữ trong card ≥ 4.5:1, HUD vẫn đọc được trên video | Responsive mode | 40' | `style(theme): ornate card frames` | Todo |
| UI-04 | Chat: nút phòng kiểu thanh "Category Name", bubble tin nhắn | `ChatWorkspace.css` | Phòng đang chọn phân biệt không chỉ bằng màu; bubble ≥ 4.5:1 | 2 phòng, 375/768/1280px | 35' | `style(theme): chat rooms and bubbles` | Todo |

## D — Defense & Nộp bài

| ID | Task | File | Tiêu chí hoàn thành | Kiểm chứng | Ước lượng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|
| D-01 | Bổ sung `AI_FAILURE_AUDIT.md` các lỗi AI gặp trong HW1–HW3 (mỗi lỗi: prompt, code sai, nguyên nhân, code đúng) | `AI_FAILURE_AUDIT.md` | Mỗi homework ≥ 1 mục thật | Đọc lại | 40' | `docs: complete ai failure audit` | Todo |
| D-02 | Rà soát bảo mật: grep key trong lịch sử git, kiểm tra `.env.example` | — | Không có secret trong repo | `git log -p \| grep -i key` | 20' | `chore: security review before submission` | Todo |
| D-03 | Luyện 4 challenge vấn đáp (slide 28): A split context, B zero-effect, C websocket leak, D consent guard; README có link prompt | `README.md` | Tự làm mỗi challenge < 3 phút | Bấm giờ | 60' | `docs: add defense notes and prompt link to readme` | Todo |

---

## Checklist kiểm chứng trước khi nộp

- [ ] ≥ 10 commit (kế hoạch 50), không có ghi công AI
- [ ] Profiler: ThemeToggle không render khi đổi trang
- [ ] Không còn `useEffect` nào để tính pagination/filter
- [ ] Stress test `$inc`: N request song song → tăng đúng N
- [ ] Ký trùng → 409; 20 request song song cùng user → số chỉ tăng 1
- [ ] HUD đúng 3 badge NOMINAL / MARGINAL / DESYNC
- [ ] Mốc vụ việc có nguồn; số telemetry có nhãn sample
- [ ] DevTools WS: đúng 1 kết nối sau 20 tin
- [ ] Không token → 401
- [ ] Tool WebMCP ghi dữ liệu luôn hỏi xác nhận và chỉ stage bản nháp
- [ ] Endpoint agent: request thứ 101/phút → 429
- [ ] Room lạ → 400; tin phòng A không lọt sang phòng B
- [ ] Bundle production không chứa mock WebMCP
- [ ] `/llms.txt`, `/robots.txt` truy cập được
- [ ] Lighthouse Accessibility ≥ 95
- [ ] Không có secret trong repo, `.env.example` đầy đủ
- [ ] Link deploy + link prompt trong README
