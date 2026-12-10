/**
 * Tests de las reglas de Firestore contra el emulador.
 * Se ejecutan con: npm run test:rules
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  setDoc,
  terminate,
  type Firestore,
} from 'firebase/firestore';
import { initializeApp as initAdmin, deleteApp as deleteAdminApp } from 'firebase-admin/app';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';

const PROJECT = 'demo-danza-jazz';
const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':');

const ADMIN_EMAIL = 'admin@example.com';
const apps: FirebaseApp[] = [];
const dbs: Firestore[] = [];

function client(user?: { email: string; verified?: boolean }): Firestore {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'demo' }, `app-${apps.length}`);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, HOST, Number(PORT), {
    mockUserToken: user
      ? { sub: user.email, user_id: user.email, email: user.email, email_verified: user.verified ?? true }
      : undefined,
  });
  apps.push(app);
  dbs.push(db);
  return db;
}

const adminApp = initAdmin({ projectId: PROJECT }, 'rules-admin');
const root = getAdminFirestore(adminApp);

const ev = (over: Record<string, unknown> = {}) => ({
  slug: 'x',
  title: 'Evento',
  category: 'estilo',
  status: 'published',
  verified: true,
  deletedAt: null,
  ...over,
});

beforeAll(async () => {
  // Limpia y siembra con privilegios (el Admin SDK ignora las reglas)
  await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await root.doc(`admins/${ADMIN_EMAIL}`).set({ addedAt: new Date() });
  await root.doc('events/publicado').set(ev());
  await root.doc('events/borrador').set(ev({ status: 'draft' }));
  await root.doc('events/en-papelera').set(ev({ deletedAt: new Date() }));
  await root.doc('notes/publica').set({ body: 'hola', visibility: 'public', deletedAt: null });
  await root.doc('notes/privada').set({ body: 'secreto', visibility: 'private', deletedAt: null });
});

afterAll(async () => {
  await Promise.all(dbs.map((d) => terminate(d)));
  await Promise.all(apps.map((a) => deleteApp(a)));
  await deleteAdminApp(adminApp);
});

describe('lectura pública', () => {
  it('lee eventos publicados', async () => {
    const snap = await getDoc(doc(client(), 'events/publicado'));
    expect(snap.exists()).toBe(true);
  });

  it('no lee borradores ni la papelera', async () => {
    const db = client();
    await expect(getDoc(doc(db, 'events/borrador'))).rejects.toThrow();
    await expect(getDoc(doc(db, 'events/en-papelera'))).rejects.toThrow();
  });

  it('lee notas públicas pero no privadas', async () => {
    const db = client();
    expect((await getDoc(doc(db, 'notes/publica'))).exists()).toBe(true);
    await expect(getDoc(doc(db, 'notes/privada'))).rejects.toThrow();
  });

  it('no lee la lista de admins', async () => {
    await expect(getDoc(doc(client(), `admins/${ADMIN_EMAIL}`))).rejects.toThrow();
  });
});

describe('usuario logueado que no es admin', () => {
  it('no puede escribir', async () => {
    const db = client({ email: 'otra@example.com' });
    await expect(setDoc(doc(db, 'events/nuevo'), ev())).rejects.toThrow();
    await expect(getDoc(doc(db, 'events/borrador'))).rejects.toThrow();
  });

  it('puede consultar si él mismo es admin (y recibe "no existe")', async () => {
    const snap = await getDoc(doc(client({ email: 'otra@example.com' }), 'admins/otra@example.com'));
    expect(snap.exists()).toBe(false);
  });
});

describe('admin', () => {
  it('lee borradores y notas privadas', async () => {
    const db = client({ email: ADMIN_EMAIL });
    expect((await getDoc(doc(db, 'events/borrador'))).exists()).toBe(true);
    expect((await getDoc(doc(db, 'notes/privada'))).exists()).toBe(true);
  });

  it('crea y borra eventos válidos', async () => {
    const db = client({ email: ADMIN_EMAIL });
    await setDoc(doc(db, 'events/creado'), ev({ status: 'draft', verified: false }));
    await deleteDoc(doc(db, 'events/creado'));
  });

  it('rechaza eventos con categoría inválida o sin estado', async () => {
    const db = client({ email: ADMIN_EMAIL });
    await expect(setDoc(doc(db, 'events/malo'), ev({ category: 'otra' }))).rejects.toThrow();
    await expect(setDoc(doc(db, 'events/malo2'), { title: 'x', category: 'estilo' })).rejects.toThrow();
  });

  it('crea relaciones de linaje (también con instituciones) y rechaza tipos inválidos', async () => {
    const db = client({ email: ADMIN_EMAIL });
    const rel = (type: string) => ({ from: 'a', to: 'b', type, status: 'draft', verified: false, deletedAt: null });
    await setDoc(doc(db, 'lineage/a__institucion__b'), rel('institucion'));
    await setDoc(doc(db, 'lineage/a__colega__b'), rel('colega'));
    await expect(setDoc(doc(db, 'lineage/a__otro__b'), rel('pariente'))).rejects.toThrow();
  });

  it('con email sin verificar no es admin', async () => {
    const db = client({ email: ADMIN_EMAIL, verified: false });
    await expect(setDoc(doc(db, 'events/nuevo'), ev())).rejects.toThrow();
  });

  it('no puede quitarse a sí mismo de la lista de admins', async () => {
    const db = client({ email: ADMIN_EMAIL });
    await expect(deleteDoc(doc(db, `admins/${ADMIN_EMAIL}`))).rejects.toThrow();
  });
});
