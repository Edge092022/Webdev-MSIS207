import type { Post } from '../types/post';
import { PostCard } from './PostCard';

export function Feed({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return <p className="feed__empty">Chưa có bài viết nào. Hãy đăng ảnh đầu tiên.</p>;
  }
  return (
    <section className="feed" aria-label="Bảng tin">
      {posts.map((post) => (
        <PostCard key={post._id} post={post} />
      ))}
    </section>
  );
}
