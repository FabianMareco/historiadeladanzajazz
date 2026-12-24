'use client';

import { useMemo, useState } from 'react';
import { useAdminActions, type CollectionName } from '@/lib/admin/actions';
import { useAdminData } from '@/lib/admin/AdminData';

const LABEL: Record<string, string> = {
  events: 'Tarjeta',
  people: 'Persona',
  lineage: 'Relación',
  sources: 'Fuente',
  notes: 'Nota',
  places: 'Parada',
  styles: 'Estilo',
  pages: 'Página',
};

export function TrashPanel() {
  const data = useAdminData();
  const actions = useAdminActions();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const items = useMemo(() => {
    const out: { name: CollectionName; id: string; title: string; deletedAt: string }[] = [];
    for (const name of ['events', 'people', 'lineage', 'sources', 'notes', 'places', 'styles', 'pages'] as const) {
      for (const d of data[name] as ({ id: string; deletedAt?: string | null } & Record<string, unknown>)[]) {
        if (!d.deletedAt) continue;
        const title = String(d.title ?? d.name ?? d.apa ?? d.body ?? (d.from ? `${d.from} → ${d.to}` : d.id)).replace(/\*/g, '').slice(0, 120);
        out.push({ name, id: d.id, title, deletedAt: d.deletedAt });
      }
    }
    return out.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
  }, [data]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo completar.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="papelera" className="space-y-3">
      <h2 id="papelera" className="marker text-3xl">
        Papelera
      </h2>
      {error && <p role="alert" className="font-bold text-red-900">{error}</p>}
      {!items.length ? (
        <p>La papelera está vacía.</p>
      ) : (
        <ul className="divide-y divide-ink/15 rounded bg-paper/80">
          {items.map((it) => {
            const key = `${it.name}/${it.id}`;
            return (
              <li key={key} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{it.title}</p>
                  <p className="text-sm text-kraft-900">
                    {LABEL[it.name]} · borrado el {new Date(it.deletedAt).toLocaleDateString('es-AR')}
                  </p>
                </div>
                <button type="button" disabled={busy === key} onClick={() => run(key, () => actions.restore(it.name, it.id))} className="rounded border-2 border-ink px-3 py-1 text-sm font-bold">
                  Restaurar
                </button>
                <button
                  type="button"
                  disabled={busy === key}
                  onClick={() => confirm(`¿Borrar «${it.title}» para siempre? No se puede deshacer.`) && run(key, () => actions.destroy(it.name, it.id))}
                  className="px-2 text-sm font-bold text-red-900 underline"
                >
                  Borrar definitivamente
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
