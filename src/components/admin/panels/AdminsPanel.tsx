'use client';

import { collection, onSnapshot } from 'firebase/firestore';
import { useEffect, useState, type FormEvent } from 'react';
import { useAdminActions } from '@/lib/admin/actions';
import { useAuth } from '@/lib/auth/AuthProvider';
import { getFirebase } from '@/lib/firebase/client';

export function AdminsPanel() {
  const { user } = useAuth();
  const actions = useAdminActions();
  const [admins, setAdmins] = useState<string[]>([]);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const me = user?.email?.toLowerCase();

  useEffect(() => {
    const fb = getFirebase();
    if (!fb) return;
    return onSnapshot(collection(fb.db, 'admins'), (s) => setAdmins(s.docs.map((d) => d.id).sort()));
  }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const clean = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return setError('Email inválido.');
    try {
      await actions.setAdmin(clean, true, me ?? '');
      setEmail('');
    } catch {
      setError('No se pudo agregar.');
    }
  }

  return (
    <section aria-labelledby="admins" className="space-y-3">
      <h2 id="admins" className="marker text-3xl">
        Personas con permiso de edición
      </h2>
      <p className="text-sm">Ingresan con su cuenta de Google. Sólo pueden editar los emails de esta lista.</p>
      <ul className="divide-y divide-ink/15 rounded bg-paper/80">
        {admins.map((a) => (
          <li key={a} className="flex items-center gap-3 px-3 py-2">
            <span className="flex-1 break-all">
              {a}
              {a === me && ' (vos)'}
            </span>
            {a !== me && (
              <button
                type="button"
                className="text-sm font-bold text-red-900 underline"
                onClick={() => confirm(`¿Quitar a ${a}?`) && actions.setAdmin(a, false, me ?? '').catch(() => setError('No se pudo quitar.'))}
              >
                Quitar
              </button>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="nuevo-admin">
          Email
        </label>
        <input id="nuevo-admin" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="persona@gmail.com" className="min-w-0 flex-1 rounded border-2 border-ink bg-white px-3 py-1.5" />
        <button type="submit" className="rounded border-2 border-ink px-4 py-1.5 font-bold">
          Agregar
        </button>
      </form>
      {error && <p role="alert" className="font-bold text-red-900">{error}</p>}
    </section>
  );
}
