/**
 * Agrega a la lista de administradores los emails de ADMIN_EMAILS (separados por coma)
 * o los pasados como argumentos.
 *
 *   npm run admins:add -- --emulator persona@gmail.com
 *   ADMIN_EMAILS="a@gmail.com,b@gmail.com" npm run admins:add
 */
import 'dotenv/config';
import { FieldValue } from 'firebase-admin/firestore';
import { initScriptAdmin } from './lib-admin.mts';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const emails = [...args, ...(process.env.ADMIN_EMAILS ?? '').split(',')]
  .map((e) => e.trim().toLowerCase())
  .filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));

if (!emails.length) {
  console.error('No hay emails. Pasalos como argumento o en ADMIN_EMAILS.');
  process.exit(1);
}

const { db, target } = initScriptAdmin();
for (const email of new Set(emails)) {
  await db.doc(`admins/${email}`).set({ addedAt: FieldValue.serverTimestamp(), addedBy: 'script' }, { merge: true });
  console.log(`✔ admin: ${email}`);
}
console.log(`Listo (${target}).`);
