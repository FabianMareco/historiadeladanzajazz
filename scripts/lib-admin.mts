import { cert, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';

/**
 * Inicializa Firebase Admin para scripts de línea de comandos.
 *  --emulator                → emuladores locales (proyecto demo-danza-jazz)
 *  FIREBASE_SERVICE_ACCOUNT_KEY (JSON o base64) o
 *  GOOGLE_APPLICATION_CREDENTIALS (ruta al JSON) → proyecto real
 */
export function initScriptAdmin(argv = process.argv): { app: App; db: FirebaseFirestore.Firestore; target: string } {
  if (argv.includes('--emulator')) {
    process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
    const app = initializeApp({ projectId: 'demo-danza-jazz' });
    return { app, db: getFirestore(app), target: 'emuladores (demo-danza-jazz)' };
  }

  let raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!raw && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    raw = readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8');
  }
  if (!raw) {
    console.error(
      'Faltan credenciales: definí FIREBASE_SERVICE_ACCOUNT_KEY o GOOGLE_APPLICATION_CREDENTIALS, o usá --emulator.',
    );
    process.exit(1);
  }
  const json = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
  const creds = JSON.parse(json);
  const app = initializeApp({ credential: cert(creds), projectId: creds.project_id });
  return { app, db: getFirestore(app), target: `proyecto ${creds.project_id}` };
}
