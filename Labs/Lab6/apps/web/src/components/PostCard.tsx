import { useState } from 'react';
import type { Post } from '../types/post';

export function PostCard({ post }: { post: Post }) {
  const [liked, setLiked] = useState(false);
  const created = new Date(post.createdAt);

  return (
    <article className="post" aria-labelledby={`post-${post._id}-author`}>
      <header className="post__header">
        <h3 id={`post-${post._id}-author`}>{post.username}</h3>
        <time dateTime={post.createdAt}>{created.toLocaleString('vi-VN')}</time>
      </header>
      <img className="post__image" src={post.mediaUrl} alt={post.caption || `Ảnh của ${post.username}`} loading="lazy" />
      <div className="post__actions">
        <button
          type="button"
          className="post__option"
          aria-pressed={liked}
          aria-label={liked ? `Bỏ thích bài của ${post.username}` : `Thích bài của ${post.username}`}
          onClick={() => setLiked((v) => !v)}
        >
          <span aria-hidden="true">{liked ? '♥' : '♡'}</span>
        </button>
      </div>
      {post.caption && (
        <p className="post__caption">
          <strong>{post.username}</strong> {post.caption}
        </p>
      )}
    </article>
  );
}
