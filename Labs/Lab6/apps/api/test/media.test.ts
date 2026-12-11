import { beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const verifyIdToken = vi.fn(async (token: string) => {
  if (token === 'good-token') return { uid: 'uid-42', name: 'alice', email: 'a@example.com' };
  throw new Error('auth/argument-error');
});

vi.mock('../src/lib/firebaseAdmin.js', () => ({ getAdminAuth: () => ({ verifyIdToken }) }));

beforeAll(() => {
  Object.assign(process.env, {
    S3_ENDPOINT: 'https://0000000000000000.r2.cloudflarestorage.com',
    S3_REGION: 'auto',
    S3_BUCKET: 'lab6-media',
    S3_ACCESS_KEY_ID: 'fake-access-key',
    S3_SECRET_ACCESS_KEY: 'fake-secret-key',
    MEDIA_PUBLIC_BASE_URL: 'https://media.example.com/',
  });
});

const { createApp } = await import('../src/app.js');
const app = createApp();
const sign = () => request(app).post('/api/v2/media/sign');

describe('POST /api/v2/media/sign', () => {
  it('401 without Authorization header', async () => {
    const res = await sign().send({ mimeType: 'image/png', size: 1000 });
    expect(res.status).toBe(401);
  });

  it('401 with an invalid token', async () => {
    const res = await sign().set('Authorization', 'Bearer forged').send({ mimeType: 'image/png', size: 1000 });
    expect(res.status).toBe(401);
  });

  it('400 when size > 5MB', async () => {
    const res = await sign()
      .set('Authorization', 'Bearer good-token')
      .send({ mimeType: 'image/png', size: 5 * 1024 * 1024 + 1 });
    expect(res.status).toBe(400);
  });

  it('400 when MIME is not allowed', async () => {
    const res = await sign().set('Authorization', 'Bearer good-token').send({ mimeType: 'image/svg+xml', size: 10 });
    expect(res.status).toBe(400);
  });

  it('200 returns a presigned PUT url bound to ContentType, expiring in 120s', async () => {
    const res = await sign().set('Authorization', 'Bearer good-token').send({ mimeType: 'image/webp', size: 2048 });
    expect(res.status).toBe(200);

    const url = new URL(res.body.uploadUrl);
    expect(url.searchParams.get('X-Amz-Expires')).toBe('120');
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toContain('content-type');
    // SDK v3 defaults to virtual-hosted style: bucket goes into the hostname.
    expect(url.hostname.startsWith('lab6-media.')).toBe(true);
    expect(url.pathname).toMatch(/^\/evidence\/uid-42\/\d+\.webp$/);
    expect(res.body.publicUrl).toMatch(/^https:\/\/media\.example\.com\/evidence\/uid-42\/\d+\.webp$/);
  });
});
