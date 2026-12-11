import type { RequestHandler } from 'express';
import { getAdminAuth } from '../lib/firebaseAdmin.js';
import { HttpError } from '../lib/http.js';

/** Verifies `Authorization: Bearer <Firebase ID token>`. Missing or invalid → 401. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.get('authorization') ?? '';
  const match = /^Bearer (.+)$/i.exec(header);
  const token = match?.[1]?.trim();
  if (!token) {
    throw new HttpError(401, 'Missing bearer token');
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    req.user = { uid: decoded.uid, name: decoded.name as string | undefined, email: decoded.email };
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
  next();
};
