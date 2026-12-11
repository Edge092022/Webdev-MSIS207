import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { z } from 'zod';

/** Public web config only (VITE_*). These values are not secrets. */
const FirebaseEnvSchema = z.object({
  VITE_FIREBASE_API_KEY: z.string().min(1),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().min(1),
  VITE_FIREBASE_PROJECT_ID: z.string().min(1),
  VITE_FIREBASE_APP_ID: z.string().min(1),
});

function readConfig() {
  const parsed = FirebaseEnvSchema.safeParse(import.meta.env);
  if (!parsed.success) {
    throw new Error(
      'Missing Firebase config. Copy apps/web/.env.example to .env and fill the VITE_FIREBASE_* values.',
    );
  }
  const env = parsed.data;
  return {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  };
}

let auth: Auth | undefined;

/** Lazily initialise so importing this module never throws during tests. */
export function getFirebaseAuth(): Auth {
  if (!auth) {
    const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(readConfig());
    auth = getAuth(app);
  }
  return auth;
}
