import { useState } from 'react';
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

export function App() {
  return (
    <AuthProvider>
      <Header />
      <main />
    </AuthProvider>
  );
}
