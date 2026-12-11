import type { AuthedUser } from '../routes/posts.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthedUser;
    }
  }
}

export {};
