import { useId, useState, type FormEvent } from 'react';
import { ALLOWED_MEDIA_TYPES, readCreatePostForm, type CreatePostFormValues } from './createPostForm';

interface CreatePostProps {
  /** Receives the validated values. The upload flow (C9) sends the file directly to R2/S3. */
  onCreate: (values: CreatePostFormValues) => Promise<void>;
  disabled?: boolean;
}

export function CreatePost({ onCreate, disabled = false }: CreatePostProps) {
  const captionId = useId();
  const mediaId = useId();
  const errorId = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError(null);

    const parsed = readCreatePostForm(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dữ liệu chưa hợp lệ');
      return;
    }

    setPending(true);
    try {
      await onCreate(parsed.data);
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đăng được bài, hãy thử lại.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="create-post" onSubmit={handleSubmit} noValidate aria-describedby={error ? errorId : undefined}>
      <h2>Tạo bài viết</h2>
      <p>
        <label htmlFor={mediaId}>Ảnh (JPEG, PNG, WEBP, tối đa 5MB)</label>
        <input id={mediaId} name="media" type="file" accept={ALLOWED_MEDIA_TYPES.join(',')} required />
      </p>
      <p>
        <label htmlFor={captionId}>Chú thích</label>
        <textarea id={captionId} name="caption" rows={3} maxLength={2200} />
      </p>
      {error && (
        <p id={errorId} role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={disabled || pending}>
        {pending ? 'Đang đăng…' : 'Đăng bài'}
      </button>
    </form>
  );
}
