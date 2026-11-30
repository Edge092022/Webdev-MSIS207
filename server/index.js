import express from 'express';
import { connectDatabase } from './db.js';

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

await connectDatabase();

app.listen(port, '0.0.0.0', () => {
  console.log(`API server listening on port ${port}`);
});
