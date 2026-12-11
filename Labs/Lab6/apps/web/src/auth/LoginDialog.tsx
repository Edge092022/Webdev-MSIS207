import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { LoginSchema, RegisterSchema } from './schemas';
import { useAuth } from './AuthProvider';

type Mode = 'login' | 'register';

interface LoginDialogProps {
  open: boolean;
  onClose: () => void;
}

export function LoginDialog({ open, onClose }: LoginDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { login, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const titleId = useId();
  const usernameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const errorId = useId();

  // Sync the React `open` prop with the native <dialog> (showModal gives focus trap + Esc).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    // Capture the form now: currentTarget is null once we cross an await.
    const form = event.currentTarget;
    const raw = Object.fromEntries(new FormData(form));
    let submit: () => Promise<void>;
    if (mode === 'login') {
      const parsed = LoginSchema.safeParse(raw);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Dữ liệu chưa hợp lệ');
        return;
      }
      submit = () => login(parsed.data);
    } else {
      const parsed = RegisterSchema.safeParse(raw);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Dữ liệu chưa hợp lệ');
        return;
      }
      submit = () => register(parsed.data);
    }

    setPending(true);
    try {
      await submit();
      form.reset();
      onClose();
    } catch {
      setError(
        mode === 'login'
          ? 'Không đăng nhập được. Kiểm tra lại email và mật khẩu rồi thử lại.'
          : 'Không tạo được tài khoản. Có thể email đã được dùng, hãy thử đăng nhập.',
      );
    } finally {
      setPending(false);
    }
  }

  const title = mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản';

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} onClose={onClose} className="auth-dialog">
      <form method="dialog" onSubmit={handleSubmit} noValidate aria-describedby={error ? errorId : undefined}>
        <h2 id={titleId}>{title}</h2>

        {mode === 'register' && (
          <p>
            <label htmlFor={usernameId}>Tên người dùng</label>
            <input id={usernameId} name="username" autoComplete="username" required />
          </p>
        )}
        <p>
          <label htmlFor={emailId}>Email</label>
          <input id={emailId} name="email" type="email" autoComplete="email" required />
        </p>
        <p>
          <label htmlFor={passwordId}>Mật khẩu</label>
          <input
            id={passwordId}
            name="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={6}
            required
          />
        </p>

        {error && (
          <p id={errorId} role="alert">
            {error}
          </p>
        )}

        <div className="auth-dialog__actions">
          <button type="submit" disabled={pending}>
            {pending ? 'Đang xử lý…' : title}
          </button>
          <button type="button" onClick={onClose}>
            Đóng
          </button>
        </div>

        <button
          type="button"
          className="auth-dialog__switch"
          onClick={() => {
            setError(null);
            setMode(mode === 'login' ? 'register' : 'login');
          }}
        >
          {mode === 'login' ? 'Chưa có tài khoản? Tạo tài khoản' : 'Đã có tài khoản? Đăng nhập'}
        </button>
      </form>
    </dialog>
  );
}
