import cors from 'cors';
import express from 'express';
import { startMessageChangeStream } from './changeStream.js';
import { connectDatabase } from './db.js';
import { errorHandler } from './middleware/errorHandler.js';
import messagesRouter from './routes/messages.js';
import reelsRouter from './routes/reels.js';

const app = express();
const port = Number(process.env.PORT || 3000);

// CLIENT_ORIGIN: 1 hoặc nhiều origin, cách nhau dấu phẩy (ví dụ URL Vercel + http://localhost:5173).
// Không khai báo → không gửi header CORS nào (chỉ same-origin / proxy Vite), không bao giờ mở '*' (rules 12 #13).
const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// Tin 1 proxy phía trước (Render) để req.ip là IP thật của client, dùng cho voterHash (rules 13.3).
app.set('trust proxy', 1);
// Origin không nằm trong danh sách → không có Access-Control-Allow-Origin → trình duyệt chặn đọc response.
app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(express.json({ limit: '16kb' }));
app.use('/api/v2/reels', reelsRouter);
app.use('/api/v2/rooms', messagesRouter);

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use(errorHandler);

await connectDatabase();
startMessageChangeStream();

app.listen(port, '0.0.0.0', () => {
  console.log(`API server listening on port ${port}`);
});
