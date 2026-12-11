import { createApp } from './app.js';
import { connectDb } from './db.js';

const port = Number(process.env.PORT ?? 4000);
const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error('MONGODB_URI is not set. Copy apps/api/.env.example to .env.');
}

await connectDb(uri);
createApp().listen(port, () => {
  console.error(`[api] listening on http://localhost:${port}`);
});
