import { useCallback, useEffect, useState } from 'react';
import Pusher from 'pusher-js';
import type { Post } from '../types/post';
import { applyInsertedEvent, mergePost, seedFeed } from '../lib/mergePost';

const CHANNEL = 'posts';
const EVENT = 'inserted';

/**
 * Feed state seeded from the initial fetch, then kept in sync by Pusher deltas.
 * Each `inserted` event is validated and merged — we never refetch the whole /posts list.
 */
export function useSocialFeed(initialPosts: Post[]) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [seed, setSeed] = useState<Post[]>(initialPosts);

  // Re-seed when a new initial list arrives (e.g. after the first GET resolves).
  // Adjusted during render instead of in an effect: no extra commit with stale
  // data, and posts that arrived before the fetch are kept (seedFeed).
  if (seed !== initialPosts) {
    setSeed(initialPosts);
    setPosts((prev) => seedFeed(prev, initialPosts));
  }

  useEffect(() => {
    const key = import.meta.env.VITE_PUSHER_KEY;
    const cluster = import.meta.env.VITE_PUSHER_CLUSTER;
    if (!key || !cluster) return; // realtime disabled without config; feed still works

    const pusher = new Pusher(key, { cluster });
    const channel = pusher.subscribe(CHANNEL);
    channel.bind(EVENT, (payload: unknown) => {
      setPosts((prev) => applyInsertedEvent(prev, payload));
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(CHANNEL);
      pusher.disconnect();
    };
  }, []);

  /** Optimistically add a post we just created (dedup protects against the echo event). */
  const addLocal = useCallback((post: Post) => {
    setPosts((prev) => mergePost(prev, post));
  }, []);

  return { posts, addLocal };
}
