import { S3Client } from '@aws-sdk/client-s3';
import { z } from 'zod';

const StorageEnv = z.object({
  S3_ENDPOINT: z.url().optional(), // R2: https://<account>.r2.cloudflarestorage.com
  S3_REGION: z.string().default('auto'),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  MEDIA_PUBLIC_BASE_URL: z.url(), // public CDN / r2.dev base for reading objects
});

export type StorageConfig = z.infer<typeof StorageEnv>;

let cached: { client: S3Client; config: StorageConfig } | undefined;

export function getStorage() {
  if (!cached) {
    const parsed = StorageEnv.safeParse(process.env);
    if (!parsed.success) {
      throw new Error('Storage env missing (S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, MEDIA_PUBLIC_BASE_URL).');
    }
    const config = parsed.data;
    const client = new S3Client({
      region: config.S3_REGION,
      endpoint: config.S3_ENDPOINT,
      credentials: { accessKeyId: config.S3_ACCESS_KEY_ID, secretAccessKey: config.S3_SECRET_ACCESS_KEY },
    });
    cached = { client, config };
  }
  return cached;
}

/** For tests: forget the cached client after changing env. */
export function resetStorage() {
  cached = undefined;
}
