'use client';

import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';
import { EMULATOR_PROJECT_ID, firebaseConfig, isFirebaseConfigured, useEmulators } from './config';

type Clients = { app: FirebaseApp; auth: Auth; db: Firestore; storage: FirebaseStorage };

let clients: Clients | null = null;

/** Inicializa (una sola vez) el SDK web de Firebase. Devuelve null si no hay configuración. */
export function getFirebase(): Clients | null {
  if (clients) return clients;
  if (!isFirebaseConfigured) return null;

  const config = useEmulators
    ? {
        ...firebaseConfig,
        apiKey: firebaseConfig.apiKey || 'demo-api-key',
        projectId: EMULATOR_PROJECT_ID,
        authDomain: firebaseConfig.authDomain || `${EMULATOR_PROJECT_ID}.firebaseapp.com`,
        storageBucket: `${EMULATOR_PROJECT_ID}.appspot.com`,
      }
    : firebaseConfig;

  const app = getApps().length ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = getStorage(app);

  if (useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectStorageEmulator(storage, '127.0.0.1', 9199);
  }

  clients = { app, auth, db, storage };
  return clients;
}
