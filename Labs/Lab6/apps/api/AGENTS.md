# AGENTS.md – apps/api

Inherits [../../AGENTS.md](../../AGENTS.md). Rules here apply only to the Express API.

## Stack

Express 5, Mongoose 8 (driver pinned with an override), AWS SDK v3 presigner (R2/S3), Multer 2.5, firebase-admin 14.

## Commands

- `npm run typecheck`, `npm test` (supertest; Firebase Admin and Mongoose are mocked, no network)
- `npm run dev` needs `MONGODB_URI` in `.env`

## Rules

- Routes are `async`; let Express 5 forward rejected promises to the shared error middleware in `src/app.ts`. Do not add try/catch only to call `next(err)`.
- Every write route is behind `middleware/auth.ts` (Firebase ID token, missing or invalid → 401). Bad input → 400 through Zod.
- Presigned PUT URLs sign `ContentType`, expire in 120 s and are limited to 5 MB and the allowed image MIME types.
- Uploaded avatars are checked by magic bytes, not by extension or client MIME.
- Queries on the feed use the `createdAt: -1` index, `.limit()` and `.lean()`.
- Never use Mongoose callbacks, `gridfs-stream` or `multer-gridfs-storage`.
