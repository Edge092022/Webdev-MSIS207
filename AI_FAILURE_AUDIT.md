# AI Failure Audit

Ghi lại lỗi AI thực tế, nguyên nhân và cách sửa; không thêm lỗi giả định.

## P0-03: Khai báo Mongoose trùng lặp

- Prompt: Kết nối MongoDB Atlas bằng Mongoose 8 trong P0-03.
- Code sai: `package.json` khai báo `"mongoose": "^8.24.11"` hai lần.
- Nguyên nhân: `npm install` đã thêm dependency vào manifest, sau đó bản vá thêm cùng dependency lần nữa mà không kiểm tra lại nội dung.
- Cách sửa: Xóa khai báo lặp, giữ một dependency Mongoose 8; xác nhận manifest parse được và `npm ls mongoose --depth=0` chỉ hiển thị một package.
