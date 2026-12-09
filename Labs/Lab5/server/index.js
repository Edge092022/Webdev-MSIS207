import express from 'express';
import { startMessageChangeStream } from './changeStream.js';
import { connectDatabase } from './db.js';
import { errorHandler } from './middleware/errorHandler.js';
import messagesRouter from './routes/messages.js';
import reelsRouter from './routes/reels.js';

const app = express();
const port = Number(process.env.PORT || 3000);

// Tin 1 proxy phía trước (Render) để req.ip là IP thật của client, dùng cho voterHash (rules 13.3).
app.set('trust proxy', 1);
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
