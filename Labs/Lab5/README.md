# Lab 5 — Real-Time & Agentic Web

Lab môn Web (UIT S3T), scaffold bằng React 19, Vite, Express 5 (ESM) và Mongoose 8. Các tính năng của bài được triển khai theo thứ tự trong [TASK_DECOMPOSITION.md](./TASK_DECOMPOSITION.md).

## Yêu cầu

- Node.js `>=22.12.0` và npm.
- MongoDB Atlas replica set; MongoDB standalone không hỗ trợ Change Streams.

## Cài đặt

```powershell
npm install
Copy-Item .env.example .env
```

Điền `MONGODB_URI` trong `.env` bằng connection string Atlas của bạn. `PORT` không bắt buộc; mặc định server dùng cổng `3000`. Các key còn lại trong `.env.example` được dùng ở những task tiếp theo. Không commit `.env` hoặc secret.

## Chạy ứng dụng

```powershell
npm run dev
```

- Frontend: http://localhost:5173
- API health: http://localhost:3000/api/health

Server kết nối MongoDB và kiểm tra Change Streams trước khi mở cổng. Nếu thiếu `MONGODB_URI`, kết nối thất bại hoặc database không hỗ trợ Change Streams, server báo lỗi và không khởi động.

## Kiểm chứng

Khi cả hai tiến trình đã khởi động:

```powershell
curl.exe -i http://localhost:3000/api/health
```

Kết quả mong đợi là HTTP `200` với body `{"status":"ok"}`. Có thể kiểm tra thêm Vite proxy tại `http://localhost:5173/api/health`.

Build frontend:

```powershell
npm run build
```

## Tài liệu repo

- [Luật code](./project-rules.md)
- [Danh sách task](./TASK_DECOMPOSITION.md)
- [AI Failure Audit](./AI_FAILURE_AUDIT.md)
