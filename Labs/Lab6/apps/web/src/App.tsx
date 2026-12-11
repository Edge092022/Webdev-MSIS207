import { useEffect, useState } from 'react';
import { Feed } from './components/Feed';
import { MediaUpload } from './components/MediaUpload';
import { useSocialFeed } from './hooks/useSocialFeed';
import { fetchPosts } from './lib/api';
import type { Post } from './types/post';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { LoginDialog } from './auth/LoginDialog';

function Header() {
  const { user, loading, logout } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <header className="app-header">
      <h1>S3T Social</h1>
      {loading ? null : user ? (
        <div>
          <span>Xin chào, {user.displayName ?? user.email}</span>{' '}
          <button type="button" onClick={() => void logout()}>
            Đăng xuất
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setDialogOpen(true)}>
          Đăng nhập
        </button>
      )}
      <LoginDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </header>
  );
}

function Home() {
  const [initialPosts, setInitialPosts] = useState<Post[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { posts, addLocal } = useSocialFeed(initialPosts);

  // Fetch the feed once; afterwards Pusher deltas keep it fresh.
  useEffect(() => {
    const controller = new AbortController();
    fetchPosts(controller.signal)
      .then(setInitialPosts)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(err instanceof Error ? err.message : 'Không tải được bảng tin.');
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <main>
      <MediaUpload onCreated={addLocal} />
      {loadError && <p role="alert">{loadError}</p>}
      <Feed posts={posts} />
    </main>
  );
}

export function App() {
  return (
    <AuthProvider>
      <Header />
      <Home />
    </AuthProvider>
  );
}
