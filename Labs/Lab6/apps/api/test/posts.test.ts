import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { RequestHandler } from 'express';

const chain = { sort: vi.fn(), limit: vi.fn(), lean: vi.fn() };
const create = vi.fn();

vi.mock('../src/models/Post.js', () => ({
  Post: { find: vi.fn(() => chain), create: (...args: unknown[]) => create(...args) },
}));
vi.mock('../src/lib/realtime.js', () => ({ publishInserted: vi.fn() }));

const { createApp } = await import('../src/app.js');

const fakeAuth: RequestHandler = (req, _res, next) => {
  req.user = { uid: 'uid-1', name: 'alice' };
  next();
};

const createdAt = new Date('2026-12-11T10:00:00.000Z');

beforeEach(() => {
  vi.clearAllMocks();
  chain.sort.mockReturnValue(chain);
  chain.limit.mockReturnValue(chain);
});

describe('GET /api/v2/posts', () => {
  it('returns newest 20 posts as DTOs', async () => {
    chain.lean.mockResolvedValue([
      { _id: 'abc', authorUid: 'u', username: 'bob', caption: 'hi', mediaUrl: 'https://cdn.example.com/a.jpg', createdAt },
    ]);
    const res = await request(createApp()).get('/api/v2/posts');
    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({ _id: 'abc', createdAt: createdAt.toISOString() });
    expect(chain.sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(chain.limit).toHaveBeenCalledWith(20);
  });

  it('forwards async errors to the error middleware (500)', async () => {
    chain.lean.mockRejectedValue(new Error('db down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(createApp()).get('/api/v2/posts');
    expect(res.status).toBe(500);
  });
});

describe('POST /api/v2/posts', () => {
  it('401 without auth', async () => {
    const res = await request(createApp()).post('/api/v2/posts').send({ caption: 'x', mediaUrl: 'https://a.b/c.jpg' });
    expect(res.status).toBe(401);
  });

  it('400 on invalid body', async () => {
    const res = await request(createApp({ auth: fakeAuth })).post('/api/v2/posts').send({ mediaUrl: 'not-a-url' });
    expect(res.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it('201 creates a post with JSON metadata only', async () => {
    create.mockImplementation(async (data: Record<string, unknown>) => ({
      toObject: () => ({ _id: 'new1', createdAt, ...data }),
    }));
    const res = await request(createApp({ auth: fakeAuth }))
      .post('/api/v2/posts')
      .send({ caption: ' hello ', mediaUrl: 'https://cdn.example.com/x.jpg' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ _id: 'new1', authorUid: 'uid-1', username: 'alice', caption: 'hello' });
  });
});
