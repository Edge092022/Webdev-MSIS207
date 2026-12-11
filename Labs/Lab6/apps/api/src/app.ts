import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from './lib/http.js';
import { postsRouter } from './routes/posts.js';
import { mediaRouter } from './routes/media.js';
import { avatarRouter } from './routes/avatar.js';
import { requireAuth } from './middleware/auth.js';
import multer from 'multer';

export interface AppDeps {
  /** Auth middleware; injected so tests can swap it. */
  auth: RequestHandler;
}

export function createApp(deps: AppDeps = { auth: requireAuth }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api/v2/posts', postsRouter(deps.auth));
  app.use('/api/v2/media', mediaRouter(deps.auth));
  app.use('/api/v2/users', avatarRouter(deps.auth));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Single error middleware for every async handler.
  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof ZodError) {
      res.status(400).json({ error: 'Invalid request', issues: err.issues });
      return;
    }
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'File exceeds the 5MB limit' : err.message;
      res.status(400).json({ error: message, code: err.code });
      return;
    }
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    console.error('[api] unhandled error', err);
    res.status(500).json({ error: 'Internal server error' });
  };
  app.use(onError);

  return app;
}
