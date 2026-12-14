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

/**
 * Re-seed the feed when the initial GET resolves without losing posts that
 * arrived earlier (a local upload or a Pusher delta that beat the fetch).
 * Those extra posts stay on top; the fetched list follows in server order.
 */
export function seedFeed(current: Post[], initial: Post[]): Post[] {
  const fetched = new Set(initial.map((p) => p._id));
  const earlier = current.filter((p) => !fetched.has(p._id));
  return earlier.length === 0 ? initial : [...earlier, ...initial];
}
