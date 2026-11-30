# AI Failure Audit

Ghi lại lỗi AI thực tế, nguyên nhân và cách sửa; không thêm lỗi giả định.

## P0-03: Khai báo Mongoose trùng lặp

- Prompt: Kết nối MongoDB Atlas bằng Mongoose 8 trong P0-03.
- Code sai: `package.json` khai báo `"mongoose": "^8.24.11"` hai lần.
- Nguyên nhân: `npm install` đã thêm dependency vào manifest, sau đó bản vá thêm cùng dependency lần nữa mà không kiểm tra lại nội dung.
- Cách sửa: Xóa khai báo lặp, giữ một dependency Mongoose 8; xác nhận manifest parse được và `npm ls mongoose --depth=0` chỉ hiển thị một package.

## P0-03: Giá trị PORT rỗng chọn cổng ngẫu nhiên

- Prompt: Kết nối MongoDB Atlas bằng Mongoose 8 và nạp cấu hình server từ `.env`.
- Code sai: `Number(process.env.PORT ?? 3000)` dùng giá trị rỗng trong `.env.example`, chuyển thành `0`.
- Nguyên nhân: Toán tử `??` không fallback khi biến môi trường là chuỗi rỗng; Node nạp giá trị này từ file `.env`.
- Cách sửa: Dùng `Number(process.env.PORT || 3000)` để giá trị rỗng dùng cổng mặc định 3000.

## Mẫu ghi nhận lỗi mới

Sao chép mẫu này cho mỗi lỗi AI đã xảy ra; không ghi lỗi giả định.

### <Task ID>: <mô tả ngắn>

- Prompt:
- Code sai:
- Nguyên nhân:
- Cách sửa:
