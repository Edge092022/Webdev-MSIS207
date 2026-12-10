# AI Failure Audit — Lab 5

Báo cáo các lỗi thực tế do AI gây ra (hoặc do tài liệu/AI đưa thông tin lỗi thời) trong quá trình làm Lab 5, kèm nguyên nhân và cách sửa đã áp dụng. Không ghi lỗi giả định.

## Tổng hợp

| # | Task | Lỗi | Loại | Commit sửa |
|---|---|---|---|---|
| 1 | P0-03 | Khai báo `mongoose` trùng trong `package.json` | Code sai | `17b388d` |
| 2 | P0-03 | `PORT` rỗng bị chuyển thành cổng `0` | Code sai | `6726d82` |
| 3 | S2-03 | Luật repo bắt guard Firebase trước khi guard tồn tại | Kế hoạch mâu thuẫn | `438ef17` |
| 4 | S2-03 | Commit message mất `$inc` do shell expansion | Lệnh sai | `48380bb` (amend) |
| 5 | S3-07 | API WebMCP lỗi thời (`navigator.modelContext`, `unregisterTool`) | Kiến thức lỗi thời | `734aec7` |
| 6 | HW1-01, HW1-02 | Lệnh kiểm chứng "chờ DB" thiếu nạp `.env` | Lệnh sai | `docs(audit): log env-file omission in verification commands` |
| 7 | HW1-04 | HUD làm tròn fps làm số hiển thị mâu thuẫn với badge ở biên | Code sai | `feat(reels): recoil telemetry hud overlay` |
| 8 | HW1-04 | HUD `position: absolute` bị header fixed đè | Code sai (layout) | `fix(reels): move telemetry hud out of header overlay` |
| 9 | S3-08 | Consent `sendSupportMessage` fail-open khi `requestUserInteraction` trả `undefined` | Code sai (bảo mật) | `fix(agent): fail-closed consent for sendSupportMessage` |
| 10 | S2-05 | Nút Play/Pause `absolute` bị chồng lên nút theme của header fixed ở 375px | Code sai (layout) | `fix(reels): keep play toggle clear of header controls` |

---

## 1. P0-03: Khai báo Mongoose trùng lặp

- **Prompt:** Kết nối MongoDB Atlas bằng Mongoose 8 trong P0-03.
- **Code sai:** `package.json` khai báo `"mongoose": "^8.24.11"` hai lần.
- **Nguyên nhân:** `npm install` đã thêm dependency vào manifest, sau đó AI vá file và thêm cùng dependency lần nữa mà không đọc lại nội dung hiện có.
- **Cách sửa:** Xóa dòng lặp, giữ một dependency Mongoose 8; kiểm tra bằng `npm ls mongoose --depth=0` chỉ còn một package.

## 2. P0-03: Giá trị PORT rỗng chọn cổng ngẫu nhiên

- **Prompt:** Kết nối MongoDB Atlas bằng Mongoose 8 và nạp cấu hình server từ `.env`.
- **Code sai:** `Number(process.env.PORT ?? 3000)` — khi `.env` có `PORT=` (chuỗi rỗng) thì kết quả là `0`, Node chọn cổng ngẫu nhiên.
- **Nguyên nhân:** Toán tử `??` chỉ fallback với `null`/`undefined`, không fallback với chuỗi rỗng.
- **Cách sửa:**
  ```js
  const port = Number(process.env.PORT || 3000);
  ```

## 3. S2-03: Luật bảo mật mâu thuẫn với thứ tự task

- **Prompt:** Soạn `project-rules.md` và `TASK_DECOMPOSITION.md` cho Lab 5.
- **Lỗi:** Mục 7.4 của `project-rules.md` do AI soạn bắt route `PATCH /api/v2/reels/:id/endorse` phải qua `verifyFirebaseToken`, nhưng middleware này nằm ở task S3-02 (Sprint 3), sau S2-03. Agent khi làm S2-03 phát hiện và dừng lại hỏi.
- **Nguyên nhân:** AI viết luật theo trạng thái cuối của hệ thống mà không đối chiếu với thứ tự phụ thuộc giữa các task; slide Ex 1.2 cũng không yêu cầu auth cho endorse.
- **Cách sửa:** Làm S2-03 không có guard (đúng phạm vi Ex 1.2), để TODO; sửa mục 7.4 thành "Từ Sprint 3 trở đi, các route ghi dữ liệu bắt buộc qua `verifyFirebaseToken` (route endorse ở Sprint 2 được gắn guard bổ sung tại S3-02)"; gắn guard cho endorse ở S3-02.

## 4. S2-03: Commit message bị mất `$inc`

- **Prompt:** Soạn sẵn lệnh git để copy chạy sau mỗi task.
- **Lệnh sai:**
  ```bash
  git commit -m "feat(api): atomic $inc endorse endpoint"
  ```
  Kết quả lưu vào lịch sử: `feat(api): atomic  endorse endpoint`.
- **Nguyên nhân:** Trong nháy kép, shell hiểu `$inc` là biến môi trường (rỗng) và thay bằng chuỗi rỗng. AI không escape ký tự `$`.
- **Cách sửa:** Amend lại bằng nháy đơn (shell không expand bên trong):
  ```bash
  git commit --amend -m 'feat(api): atomic $inc endorse endpoint'
  ```
  Quy ước: message có ký tự `$` luôn dùng nháy đơn.

## 5. S3-07: API WebMCP lỗi thời

- **Prompt:** Đăng ký tool WebMCP read-only `searchEvidenceClips` theo `project-rules.md`.
- **Code/luật sai:** Slide và `project-rules.md` (AI soạn theo slide) dùng:
  ```js
  navigator.modelContext.registerTool({ ..., readOnlyHint: true });
  return () => navigator.modelContext.unregisterTool('searchEvidenceClips');
  ```
- **Nguyên nhân:** Spec WebMCP thay đổi nhanh. Spec hiện hành đặt API ở `document.modelContext`, gỡ tool bằng `AbortSignal` (không còn `unregisterTool`), và khai báo read-only qua `annotations: { readOnlyHint: true }`. `navigator.modelContext` là cách cũ, đã deprecated trên Chrome. AI và slide dựa trên bản nháp cũ.
- **Cách sửa:** Agent đối chiếu tài liệu W3C/Chrome hiện hành và dừng lại hỏi; áp dụng cách tương thích cả hai:
  ```js
  const mc = document.modelContext ?? navigator.modelContext;
  if (!mc) return;
  const controller = new AbortController();
  mc.registerTool(
    { name, description, inputSchema, readOnlyHint: true,
      annotations: { readOnlyHint: true }, execute },
    { signal: controller.signal }
  );
  return () => {
    controller.abort();
    mc.unregisterTool?.(name); // tương thích bản cũ
  };
  ```
  Cập nhật mục 8 `project-rules.md` cho khớp.

## 6. HW1-01, HW1-02: Lệnh kiểm chứng thiếu nạp `.env`

- **Prompt:** Làm HW1-01/HW1-02; bước nào cần DB thì ghi "chờ DB" kèm lệnh để tự chạy lại sau.
- **Lệnh sai:**
  ```powershell
  node --input-type=module -e "import { connectDatabase } from './server/db.js'; ..."
  node server/seed.js --reset
  ```
- **Nguyên nhân:** Repo không dùng `dotenv`; biến môi trường được nạp bằng cờ `--env-file-if-exists=.env` trong script `package.json` (`dev:server`, `seed`). AI soạn lệnh `node` trần mà không đọc `package.json`, nên `MONGODB_URI` rỗng và lệnh sẽ lỗi kết nối. Phát hiện khi đọc `package.json` ở bước lập kế hoạch HW1-03, trước khi người dùng chạy lệnh.
- **Cách sửa:**
  ```powershell
  node --env-file=.env --input-type=module -e "..."
  npm run seed -- --reset
  npm run seed
  ```

## 7. HW1-04: HUD làm tròn fps mâu thuẫn với badge

- **Prompt:** Làm HW1-04 `RecoilTelemetryHud` hiển thị fps, recoil, syncOffsetMs và badge dùng chung `telemetry.js`.
- **Code sai:**
  ```js
  const fpsText = formatNumber(fps, 1, ''); // fps.toFixed(1)
  ```
  Với `fps = 59.39`: badge là `MARGINAL` (vì < 59.4) nhưng HUD hiện "59.4", trông như phải là `NOMINAL`.
- **Nguyên nhân:** AI format mọi số cùng một kiểu `toFixed` cho gọn mà không đối chiếu với ngưỡng 59.4 có 1 chữ số thập phân; làm tròn ở lớp hiển thị làm mất đúng phần quyết định badge. Phát hiện khi tự rà code, trước khi bàn giao.
- **Cách sửa:** Hiện fps nguyên giá trị (badge và số luôn khớp); kiểm chứng thêm ca biên 59.39:
  ```js
  const fpsText = Number.isFinite(fps) ? String(fps) : DASH;
  ```

## 8. HW1-04: HUD absolute bị header fixed đè

- **Prompt:** Làm HW1-04 `RecoilTelemetryHud` overlay trên `ReelCard`.
- **Code sai:**
  ```css
  .telemetry-hud { position: absolute; top: 1rem; left: 1rem; z-index: 1; ... }
  ```
  Ở tab Reels, `.app-header--overlay` là `position: fixed; top: 0; z-index: 3`, cao ~68px ở 768–1280px và ~128px ở 375px (nav xuống nhiều hàng). HUD ở `top: 1rem` nằm ngay dưới nút nav; nếu dời xuống thì lại đụng ticker ở `top: 10rem`.
- **Nguyên nhân:** AI chỉ đọc `Reels.css` và `ReelCard.jsx`, không đọc `App.css` để biết header overlay fixed, và không kiểm tra layout ở màn hẹp; kiểm chứng HW1-04 chỉ gồm grep, tương phản và SSR (không có layout thật). Phát hiện khi đọc `App.jsx`/`App.css` lúc làm HW1-05.
- **Cách sửa:** Gộp HUD vào `.reel-card__details` (đứng trên tiêu đề), bỏ `position: absolute` để HUD theo dòng chảy bình thường; khung details neo ở đáy nên không chồng lên header, nav hay ticker ở mọi bề rộng:
  ```jsx
  <div className="reel-card__details">
    <RecoilTelemetryHud reel={reel} />
    <h2>{reel.title}</h2>
  ```
  ```css
  .telemetry-hud { margin-block-end: 0.75rem; padding: 0.75rem; ... }
  ```

## 9. S3-08: Xác nhận `sendSupportMessage` fail-open

- **Prompt:** Làm S3-08 tool `sendSupportMessage` gọi `client.requestUserInteraction()` trước khi POST; từ chối → throw.
- **Code sai:**
  ```js
  const approved = await client.requestUserInteraction();
  if (approved === false) throw new Error('The user declined ...');
  await sendRoomMessage(roomId, text); // undefined vẫn đi tới đây
  ```
- **Nguyên nhân:** AI theo slide gọi `requestUserInteraction()` không có tham số và chỉ chặn khi kết quả đúng bằng `false`. Spec hiện hành là `requestUserInteraction(callback)`, Promise trả về kết quả của callback; gọi không callback (hoặc bản cài đặt trả `undefined`) thì không ai hỏi người dùng mà điều kiện `=== false` vẫn cho qua → tin nhắn được POST không có đồng ý (vi phạm rules 8.5, mục cấm #5). Phát hiện khi viết `draftCommunityAppeal` ở HW2-05.
- **Cách sửa:** Hàm dùng chung `askUserConsent` (trong `webmcpRegistry.js`), fail-closed: chỉ `=== true` mới là đồng ý.
  ```js
  const approved =
    typeof client?.requestUserInteraction === 'function'
      ? await client.requestUserInteraction(async () => ask())
      : ask(); // ask() = window.confirm(message)
  return approved === true;
  ```
  Kiểm chứng: client trả `undefined` → `false`; confirm `true` → `true`; confirm `false` (có/không client) → `false`.

## 10. S2-05: Nút Play/Pause chồng lên header ở 375px

- **Prompt:** Làm S2-05 autoplay `IntersectionObserver` + nút play/pause `aria-pressed` trên `ReelCard`.
- **Code sai:**
  ```css
  .reel-card__play-toggle { position: absolute; top: 5rem; right: 1rem; z-index: 2; ... }
  ```
  Ở tab Reels, `.app-header--overlay` là `position: fixed; top: 0; z-index: 3`. Ở 375px nav + nút đăng nhập + nút "Light mode" xuống nhiều hàng, header cao ~128px, nên nút ở `top: 5rem` (80px) nằm đúng chỗ nút theme ở góc phải. Người dùng phát hiện khi kiểm tra trên trình duyệt.
- **Nguyên nhân:** Cùng gốc với lỗi #8: AI đặt phần tử `absolute` theo toạ độ cố định mà không đọc lớp overlay của `App.css` và không thử ở màn hẹp. Khi sửa lỗi #8 (HUD), AI chỉ dời HUD mà không rà các phần tử `absolute` khác trong cùng thẻ reel.
- **Cách sửa:** Bỏ `position: absolute`, đưa nút vào hàng `.reel-card__actions` trong `.reel-card__details` (khung neo ở đáy, cạnh nút Sign appeal), nên nút theo dòng chảy và không vào vùng header ở 375/768/1280px:
  ```jsx
  <div className="reel-card__actions">
    <button className="reel-card__play-toggle" aria-pressed={isPlaying} ...>{isPlaying ? 'Pause' : 'Play'}</button>
    <button className="reel-card__sign" ...>...</button>
  </div>
  ```
  ```css
  .reel-card__actions { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-block-start: 0.5rem; }
  ```

---

## Bài học

- Luôn đọc lại file trước khi để AI vá thêm (lỗi 1).
- Kiểm tra giá trị rỗng của biến môi trường, không chỉ `undefined` (lỗi 2).
- Luật repo phải khớp với thứ tự phụ thuộc của task (lỗi 3).
- Lệnh shell do AI soạn cần kiểm tra ký tự đặc biệt trước khi chạy (lỗi 4).
- Với API web mới (WebMCP), đối chiếu spec hiện hành thay vì tin hoàn toàn vào slide hoặc AI (lỗi 5).
- Trước khi soạn lệnh chạy tay, đọc `package.json` để biết cách repo nạp `.env` (lỗi 6).
- Làm tròn khi hiển thị không được làm mất phần số quyết định ngưỡng; luôn thử ca biên trên UI, không chỉ trong lib (lỗi 7).
- Cổng xác nhận phải fail-closed: chỉ chấp nhận đúng `true`, không chặn riêng `false` (lỗi 9).
- Trước khi đặt phần tử `absolute`/`fixed`, đọc toàn bộ lớp overlay đang có (header, ticker) và kiểm tra ở 375/768/1280px (lỗi 8).
- Sửa một lỗi layout thì rà mọi phần tử cùng kiểu trong component, không chỉ phần tử vừa báo lỗi (lỗi 10).
