import { describe, expect, it } from 'vitest';
import { CreatePostFormSchema, MAX_MEDIA_BYTES } from './createPostForm';

const file = (size: number, type: string) => new File([new Uint8Array(size)], 'a', { type });

describe('CreatePostFormSchema', () => {
  it('accepts a small jpeg with caption', () => {
    const r = CreatePostFormSchema.safeParse({ caption: ' hi ', media: file(10, 'image/jpeg') });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.caption).toBe('hi');
  });

  it('rejects files over 5MB', () => {
    const r = CreatePostFormSchema.safeParse({ caption: '', media: file(MAX_MEDIA_BYTES + 1, 'image/png') });
    expect(r.success).toBe(false);
  });

  it('rejects disallowed mime types', () => {
    const r = CreatePostFormSchema.safeParse({ caption: '', media: file(10, 'image/gif') });
    expect(r.success).toBe(false);
  });

  it('rejects a missing file (FormData.get returns null)', () => {
    const r = CreatePostFormSchema.safeParse({ caption: '', media: null });
    expect(r.success).toBe(false);
  });
});
