import { Router, type RequestHandler } from 'express';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { z } from 'zod';
import { getStorage } from '../lib/s3.js';
import { requireUser } from './posts.js';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const SIGN_EXPIRES_SECONDS = 120;

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;

export const SignBody = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES),
});

export function mediaRouter(auth: RequestHandler) {
  const router = Router();

  router.post('/sign', auth, async (req, res) => {
    const user = requireUser(req);
    const { mimeType, size } = SignBody.parse(req.body);
    const { client, config } = getStorage();

    const key = `evidence/${user.uid}/${Date.now()}.${EXT[mimeType]}`;
    // ContentType and ContentLength are part of the signature: the PUT must match them.
    const command = new PutObjectCommand({
      Bucket: config.S3_BUCKET,
      Key: key,
      ContentType: mimeType,
      ContentLength: size,
    });
    // The presigner leaves content-type unsigned by default; force it into SignedHeaders so
    // R2/S3 rejects a PUT whose Content-Type differs from the one we validated.
    const uploadUrl = await getSignedUrl(client, command, {
      expiresIn: SIGN_EXPIRES_SECONDS,
      signableHeaders: new Set(['content-type']),
    });
    const publicUrl = `${config.MEDIA_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`;

    res.json({ uploadUrl, publicUrl, key, expiresIn: SIGN_EXPIRES_SECONDS });
  });

  return router;
}
