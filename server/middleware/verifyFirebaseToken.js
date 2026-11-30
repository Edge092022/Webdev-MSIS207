import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const invalidTokenCodes = new Set([
  'auth/argument-error',
  'auth/id-token-expired',
  'auth/id-token-revoked',
  'auth/invalid-id-token',
  'auth/user-disabled',
]);

let firebaseAuth;

function getFirebaseAuth() {
  if (firebaseAuth) {
    return firebaseAuth;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase Admin credentials are not configured.');
  }

  const app =
    getApps().find(({ name }) => name === '[DEFAULT]') ??
    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, '\n'),
      }),
      projectId,
    });

  firebaseAuth = getAuth(app);
  return firebaseAuth;
}

export async function verifyFirebaseToken(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({ error: 'A Firebase Bearer token is required.' });
  }

  try {
    req.user = await getFirebaseAuth().verifyIdToken(match[1]);
    return next();
  } catch (error) {
    if (invalidTokenCodes.has(error.code)) {
      return res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
    }

    return next(error);
  }
}
