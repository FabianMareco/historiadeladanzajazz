'use client';

import { useState, type FormEvent } from 'react';
import { useAdminActions } from '@/lib/admin/actions';
import { useAdminData } from '@/lib/admin/AdminData';
import { slugify } from '@/lib/plain';
import { SOURCE_TYPES, sourceSchema, type Source } from '@/lib/schema';
import { FormActions, FormError, Select, StatusFields, TextInput, toInt } from '../fields';

type Draft = Omit<Source, 'createdAt' | 'updatedAt' | 'deletedAt' | 'i18n'>;

const TYPE_LABELS: Record<(typeof SOURCE_TYPES)[number], string> = {
  libro: 'Libro',
  articulo: 'Artículo',
  video: 'Video',
  web: 'Página web',
  programa: 'Programa de cátedra',
  entrevista: 'Entrevista',
  otro: 'Otro',
};

export default function SourceForm({ id, onDone }: { id?: string; onDone: () => void }) {
  const { sources, ready } = useAdminData();
  const actions = useAdminActions();
  const existing = id ? sources.find((s) => s.id === id) : undefined;
  const [d, setD] = useState<Draft>(
    existing ?? { slug: '', apa: '', authors: '', year: null, title: '', type: 'libro', url: undefined, notes: '', status: 'published', verified: false },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  if (id && !existing) return <p className="pb-6">{ready ? 'No se encontró la fuente.' : 'Cargando…'}</p>;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const slug = existing?.slug ?? slugify(`${d.authors.split(/[,;]/)[0]} ${d.year ?? 'sf'} ${d.title}`.slice(0, 60));
    const parsed = sourceSchema.safeParse({ ...d, slug, url: d.url?.trim() || undefined });
    if (!parsed.success) {
      const i = parsed.error.issues[0];
      return setError(`Revisá «${i.path.join('.')}»: ${i.message}`);
    }
    setSaving(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- campos del servidor
      const { createdAt, updatedAt, deletedAt, ...data } = parsed.data;
      await actions.save('sources', slug, data, !existing);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <TextInput
        label="Referencia APA"
        value={d.apa}
        onChange={(v) => set('apa', v)}
        required
        hint={
          <>
            Usá <code>*asteriscos*</code> para la cursiva. Ej.: Stearns, M., &amp; Stearns, J. (1994). *Jazz dance…*. Da Capo Press.
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <TextInput label="Autores/as" value={d.authors} onChange={(v) => set('authors', v)} hint="Para ordenar y buscar." />
        </div>
        <TextInput label="Año" type="number" value={d.year} onChange={(v) => set('year', toInt(v))} />
      </div>
      <TextInput label="Título" value={d.title} onChange={(v) => set('title', v)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Tipo" value={d.type} onChange={(v) => v && set('type', v)} options={SOURCE_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] }))} />
        <TextInput label="URL" type="url" value={d.url} onChange={(v) => set('url', v)} placeholder="https://" />
      </div>
      <TextInput label="Notas" value={d.notes} onChange={(v) => set('notes', v)} />
      <StatusFields status={d.status} verified={d.verified} onStatus={(v) => set('status', v)} onVerified={(v) => set('verified', v)} />
      <FormError error={error} />
      <FormActions
        saving={saving}
        onCancel={onDone}
        submitLabel={existing ? 'Guardar cambios' : 'Crear fuente'}
        extra={
          existing && (
            <button
              type="button"
              className="rounded px-3 py-2 font-bold text-red-900 underline"
              onClick={async () => {
                if (!confirm('¿Mandar la fuente a la papelera?')) return;
                await actions.trash('sources', existing.id);
                onDone();
              }}
            >
              Mandar a la papelera
            </button>
          )
        }
      />
    </form>
  );
}
