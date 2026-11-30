# Lab 5 Webdev — Real-Time & Agentic Web

## Source

- Link Github: https://github.com/Edge092022/Webdev-MSIS207/tree/main/Labs/Lab5
- Link Prompt: https://claude.ai/share/4c72da94-1345-4cb3-8788-a251ef8a4ab4
- Tài liệu trong repo: `project-rules.md`, `TASK_DECOMPOSITION.md`, `AI_FAILURE_AUDIT.md`, `public/llms.txt`.
- Phạm vi: Exercise 0.1 → 3.2 (Sprint 1–3). Homework 1–3 chưa thực hiện.

## Stack

React 19 + Vite · CSS Modules · lucide-react · Express 5 (ESM) · MongoDB Atlas + Mongoose 8 · Pusher Channels · Firebase v10 modular + firebase-admin · WebMCP.

## Sprint 1 — Pure useReducer, Split Context & Derived Pagination (Ex 0.1, 0.2)

| Task | Nội dung | File chính |
|---|---|---|
| S1-01 | `appReducer` thuần, không side effect | `src/context/appReducer.js` |
| S1-02 | Tách `AppStateContext` / `AppDispatchContext`, sync `dataset.theme` | `src/context/AppProvider.jsx` |
| S1-03 | `ThemeToggle` chỉ dùng dispatch | `src/components/ThemeToggle.jsx` |
| S1-04 | Pagination tính trong render (`useMemo`), `key={_id}` | `src/components/EvidenceGrid.jsx` |
| S1-05 | Layout `100dvh`, `@container`, touch target 44×44px | `src/styles/` |

Kiểm chứng: React DevTools Profiler — đổi trang không làm `ThemeToggle` render lại; không có `useEffect` nào dùng để tính slice/filter.

## Sprint 2 — 60fps Reels & Atomic `$inc` (Ex 1.1, 1.2)

| Task | Nội dung | File chính |
|---|---|---|
| S2-01 | Schema `EvidenceReel` (endorsements Number, min 0, timestamps, index) | `server/models/EvidenceReel.js` |
| S2-02 | Seed + `GET /api/v2/reels` | `server/seed.js`, `server/routes/reels.js` |
| S2-03 | `PATCH /api/v2/reels/:id/endorse` dùng `$inc` atomic, 404 | `server/routes/reels.js` |
| S2-04 | Feed dọc `100dvh`, `scroll-snap-type: y mandatory`, `object-fit: cover` | `src/components/ReelsFeed.jsx` |
| S2-05 | Autoplay `IntersectionObserver(0.75)`, `play().catch()` → muted, pause ngoài viewport, `disconnect()` | `src/components/ReelCard.jsx` |
| S2-06 | Nút Endorse (AbortController), ticker `@keyframes` + `prefers-reduced-motion` | `src/components/ReelCard.jsx`, `src/styles/Reels.css` |

Kiểm chứng: cuộn nhanh — chỉ một video phát tại một thời điểm; bấm Endorse liên tục — số đếm khớp database (không read-modify-write).

## Sprint 3 — Real-Time Chat, Firebase v10 & WebMCP (Ex 2.1, 2.2, 3.1, 3.2)

| Task | Nội dung | File chính |
|---|---|---|
| S3-01 | Firebase v10 modular, đăng nhập Google | `src/lib/firebase.js`, `src/components/AuthButton.jsx` |
| S3-02 | `verifyFirebaseToken` (firebase-admin), 401 khi thiếu/sai token | `server/middleware/verifyFirebaseToken.js` |
| S3-03 | Model `Message` + `GET/POST /api/v2/rooms/:roomId/messages` có guard | `server/models/Message.js`, `server/routes/messages.js` |
| S3-04 | MongoDB Change Stream (insert) → `pusher.trigger('room-${roomId}', 'chat-message')` | `server/changeStream.js` |
| S3-05 | `useRealtimeRoom` deps `[roomId, dispatch]`, cleanup `unbind_all → unsubscribe → disconnect` | `src/hooks/useRealtimeRoom.js` |
| S3-06 | `ChatWorkspace` với `aria-live="polite"` | `src/components/ChatWorkspace.jsx` |
| S3-07 | WebMCP `searchEvidenceClips` (read-only), gỡ tool bằng `AbortController` | `src/hooks/useEvidenceMcp.js` |
| S3-08 | WebMCP `sendSupportMessage` có consent gate trước khi gọi API + `llms.txt` | `src/hooks/useWebMcpChatTools.js`, `public/llms.txt` |

Kiểm chứng: Chrome DevTools → Network → WS giữ đúng 1 kết nối khi gửi nhiều tin; request không có token → 401; tool ghi dữ liệu dừng chờ người dùng xác nhận.

Ghi chú WebMCP: spec hiện hành dùng `document.modelContext` và gỡ tool bằng `AbortSignal`; code hỗ trợ cả `navigator.modelContext` / `unregisterTool` theo slide để tương thích (xem `AI_FAILURE_AUDIT.md` mục 5).

## AI Failure Audit

5 lỗi thực tế được ghi trong `AI_FAILURE_AUDIT.md`: trùng dependency mongoose, `PORT` rỗng, luật guard lệch thứ tự task, commit message mất `$inc`, API WebMCP lỗi thời.
