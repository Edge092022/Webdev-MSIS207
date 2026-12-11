import { Router, type Request } from 'express';
import { z } from 'zod';
import { Post } from '../models/Post.js';
import { publishInserted } from '../lib/realtime.js';
import { HttpError } from '../lib/http.js';

export const CreatePostBody = z.object({
  caption: z.string().trim().max(2200).default(''),
  mediaUrl: z.url({ protocol: /^https$/ }),
});

/** Shape sent to clients (matches the web PostSchema). */
function toDto(doc: { _id: unknown; authorUid: string; username: string; caption?: string | null; mediaUrl: string; createdAt: Date }) {
  return {
    _id: String(doc._id),
    authorUid: doc.authorUid,
    username: doc.username,
    caption: doc.caption ?? '',
    mediaUrl: doc.mediaUrl,
    createdAt: doc.createdAt.toISOString(),
  };
}

export interface AuthedUser {
  uid: string;
  name?: string;
  email?: string;
}

/** Set by the auth middleware (added in C7). */
export function requireUser(req: Request): AuthedUser {
  const user = req.user;
  if (!user) throw new HttpError(401, 'Unauthorized');
  return user;
}

export function postsRouter(auth: import('express').RequestHandler) {
  const router = Router();

  // Express 5 forwards rejected promises to the error middleware — no try/catch needed.
  router.get('/', async (_req, res) => {
    const docs = await Post.find().sort({ createdAt: -1 }).limit(20).lean();
    res.json(docs.map(toDto));
  });

  router.post('/', auth, async (req, res) => {
    const user = requireUser(req);
    const body = CreatePostBody.parse(req.body);
    const created = await Post.create({
      authorUid: user.uid,
      username: user.name ?? user.email ?? 'anonymous',
      caption: body.caption,
      mediaUrl: body.mediaUrl,
    });
    const dto = toDto(created.toObject());
    await publishInserted(dto);
    res.status(201).json(dto);
  });

  return router;
}
