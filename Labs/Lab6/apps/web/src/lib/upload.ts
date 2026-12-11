import { z } from 'zod';
import { PostSchema, type Post } from '../types/post';
import { ALLOWED_MEDIA_TYPES, MAX_MEDIA_BYTES } from '../components/createPostForm';
import { API_BASE } from './api';

const SignResponseSchema = z.object({
  uploadUrl: z.url(),
  publicUrl: z.url(),
});
export type SignResponse = z.infer<typeof SignResponseSchema>;

/** Client-side guard, run before asking the server for a signature. */
export function checkFile(file: File): string | null {
  if (!(ALLOWED_MEDIA_TYPES as readonly string[]).includes(file.type)) return 'Chỉ nhận ảnh JPEG, PNG hoặc WEBP.';
  if (file.size > MAX_MEDIA_BYTES) return 'Ảnh phải nhỏ hơn hoặc bằng 5MB.';
  if (file.size === 0) return 'Tệp ảnh rỗng.';
  return null;
}

async function errorText(res: Response, fallback: string) {
  try {
    const body = (await res.json()) as { error?: unknown };
    if (typeof body.error === 'string') return `${fallback} (${body.error})`;
  } catch {
    /* non-JSON body */
  }
  return `${fallback} (HTTP ${res.status})`;
}

/** Step 1: ask the API for a presigned PUT URL. */
export async function signUpload(file: File, idToken: string): Promise<SignResponse> {
  const res = await fetch(`${API_BASE}/api/v2/media/sign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ mimeType: file.type, size: file.size }),
  });
  if (!res.ok) throw new Error(await errorText(res, 'Không xin được quyền tải ảnh lên'));
  return SignResponseSchema.parse(await res.json());
}

/**
 * Step 2: PUT the raw file straight to R2/S3. XMLHttpRequest (not fetch) because it
 * exposes upload progress events. Content-Type must equal the signed one.
 */
export function putWithProgress(
  url: string,
  file: File,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(1);
        resolve();
      } else {
        reject(new Error(`Tải ảnh lên kho lưu trữ thất bại (HTTP ${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error('Mất kết nối khi tải ảnh lên. Hãy thử lại.'));
    xhr.onabort = () => reject(new DOMException('Upload aborted', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}

/** Step 3: save only the metadata (JSON) — the file never passes through the API. */
export async function createPost(input: { caption: string; mediaUrl: string }, idToken: string): Promise<Post> {
  const res = await fetch(`${API_BASE}/api/v2/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await errorText(res, 'Không lưu được bài viết'));
  return PostSchema.parse(await res.json());
}
