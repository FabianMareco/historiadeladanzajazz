'use client';

/**
 * Carga diferida del SDK web de Firebase (~250 KB).
 * Quien visita el sitio no lo descarga: sólo se carga en /admin o si en este navegador
 * hay una sesión de administración abierta (ver AuthProvider).
 */
export type FirebaseKit = {
  clients: NonNullable<ReturnType<typeof import('./client').getFirebase>>;
  fs: typeof import('firebase/firestore');
  st: typeof import('firebase/storage');
  au: typeof import('firebase/auth');
};

let pending: Promise<FirebaseKit | null> | null = null;
let ready: FirebaseKit | null = null;

export function loadFirebase(): Promise<FirebaseKit | null> {
  pending ??= Promise.all([import('./client'), import('firebase/firestore'), import('firebase/storage'), import('firebase/auth')]).then(
    ([client, fs, st, au]) => {
      const clients = client.getFirebase();
      ready = clients ? { clients, fs, st, au } : null;
      return ready;
    },
  );
  return pending;
}

/** El kit, si ya está cargado (para código que corre sólo con sesión de admin). */
export const firebaseKit = () => ready;

/** Marca en este navegador que hay una sesión de administración (para cargar Firebase al entrar). */
const HINT = 'hdj-sesion-admin';
export const sessionHint = {
  get: () => {
    try {
      return localStorage.getItem(HINT) === '1';
    } catch {
      return false;
    }
  },
  set: (on: boolean) => {
    try {
      if (on) localStorage.setItem(HINT, '1');
      else localStorage.removeItem(HINT);
    } catch {
      // Almacenamiento no disponible: se carga sólo en /admin
    }
  },
};
