/**
 * Carga el contenido semilla en Firestore.
 *
 *   npm run seed -- --emulator          → emuladores locales
 *   npm run seed                        → proyecto real (requiere credenciales, ver README)
 *   npm run seed -- --force             → sobreescribe los campos sembrados (pide confirmación)
 *   npm run seed -- --force --yes       → sin confirmación
 *
 * Idempotente: los IDs son los slugs, así que correrlo de nuevo no duplica nada.
 * Sin --force, sólo crea lo que no existe (no pisa lo que editaste desde el admin).
 */
import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { initScriptAdmin } from './lib-admin.mts';
import { seedEvents, seedLineage, seedNotes, seedPages, seedPeople, seedPlaces, seedSources, seedStyles } from '../src/content/seed/index.ts';

const force = process.argv.includes('--force');
const yes = process.argv.includes('--yes');

const { db, target } = initScriptAdmin();
db.settings({ ignoreUndefinedProperties: true });

if (force && !yes) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(
    `--force sobreescribe en ${target} los campos de todo el contenido semilla (tus ediciones en esos documentos se pierden). ¿Seguir? (s/N) `,
  );
  rl.close();
  if (!/^s(i|í)?$/i.test(answer.trim())) {
    console.log('Cancelado.');
    process.exit(0);
  }
}

type Doc = { createdAt?: string; updatedAt?: string; deletedAt?: string | null } & Record<string, unknown>;

/** Convierte fechas ISO del semilla en Timestamps de Firestore. */
function toFirestore(d: Doc) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- se descartan: las pone el servidor
  const { createdAt: _c, updatedAt: _u, deletedAt, ...rest } = d;
  return { ...rest, deletedAt: deletedAt ? Timestamp.fromDate(new Date(deletedAt)) : null };
}

async function seedCollection(name: string, items: (Doc & { slug?: string; id?: string })[]) {
  let created = 0;
  let updated = 0;
  let skipped = 0;
  // Lotes de hasta 400 escrituras
  for (let i = 0; i < items.length; i += 400) {
    const chunk = items.slice(i, i + 400);
    const refs = chunk.map((it) => db.collection(name).doc((it.id ?? it.slug) as string));
    const snaps = await db.getAll(...refs);
    const batch = db.batch();
    chunk.forEach((it, j) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- el id va en la ruta del documento
      const { id: _id, ...data } = it;
      const exists = snaps[j].exists;
      if (exists && !force) {
        skipped++;
        return;
      }
      const payload = { ...toFirestore(data), updatedAt: FieldValue.serverTimestamp() };
      if (exists) {
        batch.set(refs[j], payload, { merge: true });
        updated++;
      } else {
        batch.set(refs[j], { ...payload, createdAt: FieldValue.serverTimestamp() });
        created++;
      }
    });
    await batch.commit();
  }
  console.log(`  ${name.padEnd(8)} creados: ${created} · actualizados: ${updated} · ya existían: ${skipped}`);
}

console.log(`Sembrando en ${target}${force ? ' (--force)' : ''}…`);
await seedCollection('sources', seedSources);
await seedCollection('people', seedPeople);
await seedCollection('lineage', seedLineage);
await seedCollection('places', seedPlaces);
await seedCollection('events', seedEvents);
await seedCollection('notes', seedNotes);
await seedCollection('styles', seedStyles);
await seedCollection('pages', seedPages);

const admins = (process.env.ADMIN_EMAILS ?? '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
for (const email of admins) {
  await db.doc(`admins/${email}`).set({ addedAt: FieldValue.serverTimestamp(), addedBy: 'seed' }, { merge: true });
}
if (admins.length) console.log(`  admins   ${admins.length} desde ADMIN_EMAILS`);
console.log('Listo.');
process.exit(0);
