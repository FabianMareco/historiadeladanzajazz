'use client';

import type { User } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isFirebaseConfigured, useEmulators } from '@/lib/firebase/config';
import { loadFirebase, sessionHint, type FirebaseKit } from '@/lib/firebase/lazy';

type AuthState = {
  /** Firebase disponible (configurado o emulado). */
  enabled: boolean;
  loading: boolean;
  user: User | null;
  isAdmin: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  /** ID token actual (para llamar acciones del servidor). */
  getIdToken: () => Promise<string | null>;
};

const AuthContext = createContext<AuthState | null>(null);

const onAdminPage = () => /^\/(?:[a-z]{2}\/)?admin(?:\/|$)/.test(window.location.pathname);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [kit, setKit] = useState<FirebaseKit | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState<string | null>(null);

  // Firebase se carga sólo si hace falta: en /admin o con una sesión abierta en este navegador.
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let cancelled = false;
    const needed = sessionHint.get() || onAdminPage();
    const start = () =>
      loadFirebase().then((k) => {
        if (cancelled) return;
        setKit(k);
        if (!k) setLoading(false);
      });
    if (needed) start();
    else queueMicrotask(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // Sólo con emuladores: ingreso de prueba sin el popup de Google (tests automáticos y desarrollo local).
  useEffect(() => {
    if (!kit || !useEmulators) return;
    const { au, clients } = kit;
    const w = window as unknown as { __emulatorSignIn?: (email: string) => Promise<unknown> };
    w.__emulatorSignIn = (email: string) =>
      au.signInWithCredential(clients.auth, au.GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })));
    return () => {
      delete w.__emulatorSignIn;
    };
  }, [kit]);

  useEffect(() => {
    if (!kit) return;
    const { au, fs, clients } = kit;
    return au.onIdTokenChanged(clients.auth, async (u) => {
      setUser(u);
      sessionHint.set(!!u);
      if (!u?.email || !u.emailVerified) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      try {
        const snap = await fs.getDoc(fs.doc(clients.db, 'admins', u.email.toLowerCase()));
        setIsAdmin(snap.exists());
      } catch {
        // Las reglas niegan la lectura a quien no es admin
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    });
  }, [kit]);

  const doSignIn = useCallback(async () => {
    const k = kit ?? (await loadFirebase());
    if (!k) return;
    if (!kit) setKit(k);
    setError(null);
    try {
      const provider = new k.au.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await k.au.signInWithPopup(k.clients.auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError('No se pudo iniciar sesión. Probá de nuevo.');
      }
    }
  }, [kit]);

  const doSignOut = useCallback(async () => {
    sessionHint.set(false);
    if (kit) await kit.au.signOut(kit.clients.auth);
  }, [kit]);

  const getIdToken = useCallback(async () => (kit?.clients.auth.currentUser ? kit.clients.auth.currentUser.getIdToken() : null), [kit]);

  const value = useMemo<AuthState>(
    () => ({
      enabled: isFirebaseConfigured,
      loading,
      user,
      isAdmin,
      error,
      signIn: doSignIn,
      signOut: doSignOut,
      getIdToken,
    }),
    [loading, user, isAdmin, error, doSignIn, doSignOut, getIdToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
