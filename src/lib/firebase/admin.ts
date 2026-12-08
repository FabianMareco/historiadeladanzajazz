import 'server-only';

import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { EMULATOR_PROJECT_ID, useEmulators } from './config';

/**
 * Firebase Admin (sólo servidor). Credenciales:
 *  - FIREBASE_SERVICE_ACCOUNT_KEY: JSON de la cuenta de servicio, en base64 (Vercel).
 *  - o los emuladores locales (NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true).
 * Devuelve null si no hay credenciales: el sitio usa entonces el contenido semilla incluido.
 */
let app: App | null | undefined;

function initAdmin(): App | null {
  if (app !== undefined) return app;
  if (getApps().length) return (app = getApp());

  if (useEmulators) {
    process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
    process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= '127.0.0.1:9199';
    return (app = initializeApp({ projectId: EMULATOR_PROJECT_ID }));
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!raw) return (app = null);

  try {
    const json = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    const creds = JSON.parse(json);
    return (app = initializeApp({
      credential: cert(creds),
      projectId: creds.project_id,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    }));
  } catch (err) {
    console.error('[firebase-admin] FIREBASE_SERVICE_ACCOUNT_KEY inválida:', err);
    return (app = null);
  }
}

export function adminDb(): Firestore | null {
  const a = initAdmin();
  return a ? getFirestore(a) : null;
}

export function adminAuth() {
  const a = initAdmin();
  return a ? getAuth(a) : null;
}

/** Verifica un ID token de Firebase y que el email esté en /admins. Devuelve el email o null. */
export async function verifyAdminToken(idToken: string | undefined | null): Promise<string | null> {
  if (!idToken) return null;
  const auth = adminAuth();
  const db = adminDb();
  if (!auth || !db) return null;
  try {
    const decoded = await auth.verifyIdToken(idToken);
    const email = decoded.email?.toLowerCase();
    if (!email || !decoded.email_verified) return null;
    const snap = await db.collection('admins').doc(email).get();
    return snap.exists ? email : null;
  } catch {
    return null;
  }
}
