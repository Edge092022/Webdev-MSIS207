import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { detectImageType } from '../src/lib/magicBytes.js';

const verifyIdToken = vi.fn(async (token: string) => {
  if (token === 'good-token') return { uid: 'uid-7' };
  throw new Error('invalid');
});
vi.mock('../src/lib/firebaseAdmin.js', () => ({ getAdminAuth: () => ({ verifyIdToken }) }));

const send = vi.fn(async () => ({}));
vi.mock('../src/lib/s3.js', () => ({
  getStorage: () => ({
    client: { send },
    config: { S3_BUCKET: 'lab6-media', MEDIA_PUBLIC_BASE_URL: 'https://media.example.com' },
  }),
}));

const { createApp } = await import('../src/app.js');
const app = createApp();

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const WEBP = Buffer.from('RIFF\x00\x00\x00\x00WEBPVP8 ', 'binary');
const FAKE = Buffer.from('<?php echo "pwned"; ?>');

const post = () => request(app).post('/api/v2/users/avatar');
const authed = () => post().set('Authorization', 'Bearer good-token');

beforeEach(() => send.mockClear());

describe('detectImageType', () => {
  it('recognises real signatures and rejects others', () => {
    expect(detectImageType(PNG)).toBe('image/png');
    expect(detectImageType(JPEG)).toBe('image/jpeg');
    expect(detectImageType(WEBP)).toBe('image/webp');
    expect(detectImageType(FAKE)).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
  });
});

describe('POST /api/v2/users/avatar', () => {
  it('401 without token', async () => {
    const res = await post().attach('avatar', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(401);
    expect(send).not.toHaveBeenCalled();
  });

  it('400 when file > 5MB (multer LIMIT_FILE_SIZE)', async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
    const res = await authed().attach('avatar', big, { filename: 'big.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('LIMIT_FILE_SIZE');
  });

  it('400 when declared MIME is not allowed', async () => {
    const res = await authed().attach('avatar', FAKE, { filename: 'x.svg', contentType: 'image/svg+xml' });
    expect(res.status).toBe(400);
  });

  it('400 when magic bytes do not match (renamed .php → .png)', async () => {
    const res = await authed().attach('avatar', FAKE, { filename: 'shell.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/not a valid/);
    expect(send).not.toHaveBeenCalled();
  });

  it('400 when field is missing', async () => {
    const res = await authed().field('note', 'no file');
    expect(res.status).toBe(400);
  });

  it('200 for a real PNG, stored with the detected ContentType', async () => {
    // Client lies about the type (jpeg) — the server trusts the bytes (png).
    const res = await authed().attach('avatar', PNG, { filename: 'me.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(200);
    expect(res.body.contentType).toBe('image/png');
    expect(res.body.url).toMatch(/^https:\/\/media\.example\.com\/avatars\/uid-7\/\d+\.png$/);
    expect(send).toHaveBeenCalledOnce();
  });
});
