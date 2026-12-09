'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/lib/auth/AuthProvider';
import { firebaseKit } from '@/lib/firebase/lazy';
import { compareEvents } from '@/lib/order';
import { plain } from '@/lib/plain';
import type { DanceEvent, LineageEdge, Note, Page, Person, Place, Source, Style } from '@/lib/schema';

type WithId<T> = T & { id: string };

export type AdminCollections = {
  events: WithId<DanceEvent>[];
  people: WithId<Person>[];
  places: WithId<Place>[];
  sources: WithId<Source>[];
  notes: WithId<Note>[];
  lineage: WithId<LineageEdge>[];
  styles: WithId<Style>[];
  pages: WithId<Page>[];
};

type AdminDataState = AdminCollections & { ready: boolean };

const empty: AdminDataState = {
  events: [],
  people: [],
  places: [],
  sources: [],
  notes: [],
  lineage: [],
  styles: [],
  pages: [],
  ready: false,
};

const AdminDataContext = createContext<AdminDataState>(empty);

const NAMES = ['events', 'people', 'places', 'sources', 'notes', 'lineage', 'styles', 'pages'] as const;

/**
 * Para admins: todo el contenido en vivo (borradores, papelera y notas privadas incluidos),
 * con una sola suscripción compartida por todo el sitio.
 */
export function AdminDataProvider({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  const [data, setData] = useState<AdminDataState>(empty);

  useEffect(() => {
    // Con sesión de admin, Firebase ya está cargado (lo cargó AuthProvider)
    const kit = firebaseKit();
    if (!isAdmin || !kit) return;
    const { fs, clients } = kit;
    const loaded = new Set<string>();
    const unsubs = NAMES.map((name) =>
      fs.onSnapshot(fs.collection(clients.db, name), (snap) => {
        const docs = snap.docs.map((d) => ({ ...(plain(d.data({ serverTimestamps: 'estimate' })) as object), id: d.id }));
        loaded.add(name);
        setData((prev) => ({
          ...prev,
          [name]: name === 'events' ? (docs as WithId<DanceEvent>[]).sort(compareEvents) : docs,
          ready: loaded.size === NAMES.length,
        }));
      }),
    );
    return () => {
      unsubs.forEach((u) => u());
      setData(empty);
    };
  }, [isAdmin]);

  return <AdminDataContext.Provider value={data}>{children}</AdminDataContext.Provider>;
}

export function useAdminData() {
  return useContext(AdminDataContext);
}

/** Lo que no está en la papelera. */
export function useLive<K extends keyof AdminCollections>(name: K): AdminCollections[K] {
  const data = useAdminData();
  return useMemo(
    () => (data[name] as { deletedAt?: string | null }[]).filter((d) => !d.deletedAt) as AdminCollections[K],
    [data, name],
  );
}
