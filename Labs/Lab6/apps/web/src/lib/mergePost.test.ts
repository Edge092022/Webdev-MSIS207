import { describe, expect, it } from 'vitest';
import { applyInsertedEvent, mergePost, seedFeed } from './mergePost';
import type { Post } from '../types/post';

const post = (id: string): Post => ({
  _id: id,
  authorUid: 'uid-1',
  username: 'alice',
  caption: 'hello',
  mediaUrl: `https://cdn.example.com/${id}.jpg`,
  createdAt: '2026-12-11T10:00:00.000Z',
});

describe('mergePost', () => {
  it('prepends a new post', () => {
    const prev = [post('a')];
    expect(mergePost(prev, post('b')).map((p) => p._id)).toEqual(['b', 'a']);
  });

  it('ignores a duplicate _id and keeps the same array reference', () => {
    const prev = [post('a'), post('b')];
    expect(mergePost(prev, post('b'))).toBe(prev);
  });
});

describe('applyInsertedEvent', () => {
  it('merges a valid Pusher payload', () => {
    expect(applyInsertedEvent([], post('x'))).toHaveLength(1);
  });

  it('drops invalid payloads (bad url / missing fields)', () => {
    const prev = [post('a')];
    expect(applyInsertedEvent(prev, { ...post('z'), mediaUrl: 'not-a-url' })).toBe(prev);
    expect(applyInsertedEvent(prev, { _id: 'q' })).toBe(prev);
    expect(applyInsertedEvent(prev, null)).toBe(prev);
  });

  it('dedups the echo of a post added locally', () => {
    const once = applyInsertedEvent([], post('a'));
    expect(applyInsertedEvent(once, post('a'))).toBe(once);
  });
});

describe('seedFeed', () => {
  // Bug reproduction: the old effect `setPosts(initialPosts)` dropped a post
  // created (or pushed by Pusher) before the first GET /posts resolved.
  it('keeps a post that arrived before the initial fetch', () => {
    const current = [post('local')];
    const initial = [post('a'), post('b')];
    expect(seedFeed(current, initial).map((p) => p._id)).toEqual(['local', 'a', 'b']);
  });

  it('does not duplicate a post that is also in the fetched list', () => {
    const initial = [post('a'), post('b')];
    expect(seedFeed([post('a')], initial)).toBe(initial);
  });
});
