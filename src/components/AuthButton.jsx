import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase.js';

export default function AuthButton() {
  const [user, setUser] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(!auth);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!auth) {
      return undefined;
    }

    return onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setIsAuthReady(true);
      },
      (authError) => {
        setError(authError.message);
        setIsAuthReady(true);
      },
    );
  }, []);

  async function handleAuth() {
    if (!auth) {
      setError('Firebase is not configured. Add the VITE_FIREBASE_* values to .env.');
      return;
    }

    setIsBusy(true);
    setError('');

    try {
      if (user) {
        await signOut(auth);
      } else {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (authError) {
      setError(authError.message || 'Firebase authentication failed.');
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="auth-control">
      <button type="button" disabled={!auth || !isAuthReady || isBusy} onClick={handleAuth}>
        {isBusy ? 'Working…' : user ? 'Sign out' : 'Sign in with Google'}
      </button>
      {user && (
        <span className="auth-control__status">
          Signed in as {user.displayName || user.email || user.uid}
        </span>
      )}
      {!auth && (
        <p className="auth-control__message">
          Add the VITE_FIREBASE_* values to .env to enable sign-in.
        </p>
      )}
      {error && (
        <p className="auth-control__message" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
