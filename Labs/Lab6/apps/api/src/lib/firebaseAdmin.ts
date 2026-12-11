import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';

/**
 * Uses Application Default Credentials (GOOGLE_APPLICATION_CREDENTIALS points to the
 * service-account JSON, which stays out of git). Initialised lazily so tests can mock it.
 */
export function getAdminAuth(): Auth {
  if (getApps().length === 0) {
    initializeApp({ credential: applicationDefault(), projectId: process.env.FIREBASE_PROJECT_ID });
  }
  return getAuth();
}
