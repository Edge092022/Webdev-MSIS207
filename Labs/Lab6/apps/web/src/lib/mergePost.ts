import { PostSchema, type Post } from '../types/post';

/** Merge one delta into the feed: newest first, ignore duplicates by _id. */
export function mergePost(prev: Post[], doc: Post): Post[] {
  return prev.some((p) => p._id === doc._id) ? prev : [doc, ...prev];
}

/** Validate an untrusted realtime payload, then merge. Invalid payloads leave state unchanged. */
export function applyInsertedEvent(prev: Post[], payload: unknown): Post[] {
  const parsed = PostSchema.safeParse(payload);
  return parsed.success ? mergePost(prev, parsed.data) : prev;
}
