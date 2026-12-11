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
