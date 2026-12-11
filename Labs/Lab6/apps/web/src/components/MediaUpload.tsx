import { useId, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import type { Post } from '../types/post';
import { checkFile, createPost, putWithProgress, signUpload } from '../lib/upload';
import { CreatePost } from './CreatePost';
import type { CreatePostFormValues } from './createPostForm';

type Stage = 'idle' | 'signing' | 'uploading' | 'saving' | 'done';

const STAGE_LABEL: Record<Stage, string> = {
  idle: '',
  signing: 'Đang xin quyền tải lên…',
  uploading: 'Đang tải ảnh lên…',
  saving: 'Đang lưu bài viết…',
  done: 'Đã đăng bài.',
};

/**
 * Direct-to-storage upload: (1) sign on the API, (2) PUT to R2/S3 with progress,
 * (3) POST JSON metadata. Replaces the old GridFS multipart route.
 */
export function MediaUpload({ onCreated }: { onCreated: (post: Post) => void }) {
  const { user, getIdToken } = useAuth();
  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState(0);
  const progressId = useId();

  async function handleCreate({ caption, media }: CreatePostFormValues) {
    const problem = checkFile(media);
    if (problem) throw new Error(problem);

    setProgress(0);
    try {
      setStage('signing');
      const token = await getIdToken();
      const { uploadUrl, publicUrl } = await signUpload(media, token);

      setStage('uploading');
      await putWithProgress(uploadUrl, media, setProgress);

      setStage('saving');
      const post = await createPost({ caption, mediaUrl: publicUrl }, token);
      onCreated(post);
      setStage('done');
    } catch (err) {
      setStage('idle');
      throw err; // CreatePost shows the message in its role="alert" region
    }
  }

  if (!user) {
    return <p>Đăng nhập để đăng ảnh.</p>;
  }

  const busy = stage === 'signing' || stage === 'uploading' || stage === 'saving';

  return (
    <section aria-label="Đăng ảnh">
      <CreatePost onCreate={handleCreate} disabled={busy} />
      {stage !== 'idle' && (
        <div className="upload-status">
          <label htmlFor={progressId}>{STAGE_LABEL[stage]}</label>
          <progress id={progressId} max={1} value={stage === 'signing' ? undefined : progress}>
            {Math.round(progress * 100)}%
          </progress>
          <span aria-live="polite">{stage === 'uploading' ? `${Math.round(progress * 100)}%` : ''}</span>
        </div>
      )}
    </section>
  );
}
