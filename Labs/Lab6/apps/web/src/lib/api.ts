import { PostListSchema, type Post } from '../types/post';

export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export async function fetchPosts(signal?: AbortSignal): Promise<Post[]> {
  const res = await fetch(`${API_BASE}/api/v2/posts`, { signal });
  if (!res.ok) throw new Error(`Không tải được bảng tin (HTTP ${res.status}).`);
  return PostListSchema.parse(await res.json());
}
