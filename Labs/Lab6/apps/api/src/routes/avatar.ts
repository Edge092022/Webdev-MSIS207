import { Router, type RequestHandler } from 'express';
import multer from 'multer';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { detectImageType } from '../lib/magicBytes.js';
import { HttpError } from '../lib/http.js';
import { getStorage } from '../lib/s3.js';
import { requireUser } from './posts.js';

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;
const ALLOWED = new Set(Object.keys(EXT));

/**
 * Small avatars only. memoryStorage keeps the file in RAM so we can inspect the
 * bytes; the 5MB limit bounds memory use. No GridFS, no disk temp files.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: AVATAR_MAX_BYTES, files: 1, fields: 5 },
  fileFilter: (_req, file, cb) => {
    // Cheap early reject on the declared MIME; the real check is the magic bytes below.
    if (ALLOWED.has(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, 'Only JPEG, PNG or WEBP images are allowed'));
  },
});

export function avatarRouter(auth: RequestHandler) {
  const router = Router();

  router.post('/avatar', auth, upload.single('avatar'), async (req, res) => {
    const user = requireUser(req);
    const file = req.file;
    if (!file) throw new HttpError(400, 'Field "avatar" is required');

    const realType = detectImageType(file.buffer);
    if (!realType) throw new HttpError(400, 'File content is not a valid JPEG, PNG or WEBP image');

    const { client, config } = getStorage();
    const key = `avatars/${user.uid}/${Date.now()}.${EXT[realType]}`;
    await client.send(
      new PutObjectCommand({ Bucket: config.S3_BUCKET, Key: key, Body: file.buffer, ContentType: realType }),
    );

    res.json({ url: `${config.MEDIA_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`, contentType: realType });
  });

  return router;
}
