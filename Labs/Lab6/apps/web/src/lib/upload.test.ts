import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkFile, createPost, signUpload } from './upload';

const file = (size: number, type: string) => new File([new Uint8Array(size)], 'a', { type });
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('checkFile', () => {
  it('accepts small jpeg/png/webp', () => {
    expect(checkFile(file(10, 'image/webp'))).toBeNull();
  });
  it('rejects > 5MB, wrong MIME and empty files', () => {
    expect(checkFile(file(5 * 1024 * 1024 + 1, 'image/png'))).toMatch(/5MB/);
    expect(checkFile(file(10, 'image/gif'))).toMatch(/JPEG/);
    expect(checkFile(file(0, 'image/png'))).toMatch(/rỗng/);
  });
});

describe('signUpload', () => {
  it('sends mimeType/size with a bearer token and parses the response', async () => {
    const fetchMock = vi.fn(async () =>
      json(200, { uploadUrl: 'https://b.r2.example/k?X-Amz-Expires=120', publicUrl: 'https://cdn.example/k' }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await signUpload(file(2048, 'image/png'), 'tok');
    expect(res.publicUrl).toBe('https://cdn.example/k');

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/api\/v2\/media\/sign$/);
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(JSON.parse(init.body as string)).toEqual({ mimeType: 'image/png', size: 2048 });
  });

  it('throws when res.ok is false', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(401, { error: 'Missing bearer token' })));
    await expect(signUpload(file(1, 'image/png'), 'tok')).rejects.toThrow(/Missing bearer token/);
  });
});

describe('createPost', () => {
  it('posts JSON metadata only and validates the returned post', async () => {
    const post = {
      _id: 'p1',
      authorUid: 'u',
      username: 'alice',
      caption: 'hi',
      mediaUrl: 'https://cdn.example/k',
      createdAt: '2026-12-11T10:00:00.000Z',
    };
    const fetchMock = vi.fn(async () => json(201, post));
    vi.stubGlobal('fetch', fetchMock);

    await expect(createPost({ caption: 'hi', mediaUrl: post.mediaUrl }, 'tok')).resolves.toEqual(post);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('throws on a non-2xx response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(400, { error: 'Invalid request' })));
    await expect(createPost({ caption: '', mediaUrl: 'https://x.y/z' }, 't')).rejects.toThrow(/Invalid request/);
  });
});
