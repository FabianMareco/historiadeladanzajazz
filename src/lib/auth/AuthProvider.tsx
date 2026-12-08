'use client';

import {
  GoogleAuthProvider,
  onIdTokenChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getFirebase } from '@/lib/firebase/client';
import { isFirebaseConfigured, useEmulators } from '@/lib/firebase/config';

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

export function AuthProvider({ children }: { children: ReactNode }) {
  // Mismo valor en servidor y cliente (evita diferencias de hidratación); Firebase se inicia en efectos.
  const [fb] = useState(() => (typeof window === 'undefined' ? null : getFirebase()));
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState<string | null>(null);

  // Sólo con emuladores: ingreso de prueba sin el popup de Google (tests automáticos y desarrollo local).
  useEffect(() => {
    if (!fb || !useEmulators) return;
    const w = window as unknown as { __emulatorSignIn?: (email: string) => Promise<unknown> };
    w.__emulatorSignIn = (email: string) =>
      signInWithCredential(fb.auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })));
    return () => {
      delete w.__emulatorSignIn;
    };
  }, [fb]);

  useEffect(() => {
    if (!fb) return;
    return onIdTokenChanged(fb.auth, async (u) => {
      setUser(u);
      if (!u?.email || !u.emailVerified) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      try {
        const snap = await getDoc(doc(fb.db, 'admins', u.email.toLowerCase()));
        setIsAdmin(snap.exists());
      } catch {
        // Las reglas niegan la lectura a quien no es admin
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    });
  }, [fb]);

  const doSignIn = useCallback(async () => {
    if (!fb) return;
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(fb.auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError('No se pudo iniciar sesión. Probá de nuevo.');
      }
    }
  }, [fb]);

  const doSignOut = useCallback(async () => {
    if (fb) await signOut(fb.auth);
  }, [fb]);

  const getIdToken = useCallback(async () => (fb?.auth.currentUser ? fb.auth.currentUser.getIdToken() : null), [fb]);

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
