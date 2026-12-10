'use client';

import { useState, type FormEvent } from 'react';
import { newId, useAdminActions } from '@/lib/admin/actions';
import { useAdminData } from '@/lib/admin/AdminData';
import { pageSchema, type Page } from '@/lib/schema';
import { FormActions, FormError, MarkdownField, StatusFields, TextInput } from '../fields';

type Draft = Omit<Page, 'createdAt' | 'updatedAt' | 'deletedAt' | 'i18n'>;

/** Texto largo por secciones (Raíces). Cada sección es un tramo del relato. */
export default function PageForm({ id, onDone }: { id: string; onDone: () => void }) {
  const { pages, ready } = useAdminData();
  const actions = useAdminActions();
  const existing = pages.find((p) => p.id === id);
  const [d, setD] = useState<Draft>(existing ?? { slug: id, title: '', sections: [], status: 'draft', verified: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!ready) return <p className="pb-6">Cargando…</p>;

  const setSection = (i: number, patch: Partial<Draft['sections'][number]>) =>
    setD((p) => ({ ...p, sections: p.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const move = (i: number, dir: -1 | 1) =>
    setD((p) => {
      const s = [...p.sections];
      const j = i + dir;
      if (j < 0 || j >= s.length) return p;
      [s[i], s[j]] = [s[j], s[i]];
      return { ...p, sections: s };
    });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = pageSchema.safeParse({ ...d, sections: d.sections.filter((s) => s.title.trim() || s.body.trim()) });
    if (!parsed.success) {
      const i = parsed.error.issues[0];
      return setError(`Revisá «${i.path.join('.')}»: ${i.message}`);
    }
    setSaving(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- campos del servidor
      const { createdAt, updatedAt, deletedAt, ...data } = parsed.data;
      await actions.save('pages', id, data, !existing);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  const small = 'rounded border-2 border-ink px-2 py-0.5 text-sm font-bold disabled:opacity-40';

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <p className="text-sm">
        Para dejar una cita pendiente escribí <code>[CITA A COMPLETAR — Stearns p. __]</code>: se muestra como un recuadro punteado hasta
        que la reemplaces por la cita real.
      </p>
      {d.sections.map((s, i) => (
        <fieldset key={s.id} className="space-y-3 rounded border-2 border-ink/30 p-4">
          <legend className="marker px-1 text-lg">Sección {i + 1}</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Subir la sección ${i + 1}`}>
              ↑ Subir
            </button>
            <button
              type="button"
              className={small}
              disabled={i === d.sections.length - 1}
              onClick={() => move(i, 1)}
              aria-label={`Bajar la sección ${i + 1}`}
            >
              ↓ Bajar
            </button>
            <button
              type="button"
              className={`${small} text-red-900`}
              onClick={() => confirm('¿Quitar esta sección?') && setD((p) => ({ ...p, sections: p.sections.filter((_, j) => j !== i) }))}
            >
              Quitar
            </button>
          </div>
          <TextInput label="Título" value={s.title} onChange={(v) => setSection(i, { title: v })} required />
          <MarkdownField label="Texto" value={s.body} onChange={(v) => setSection(i, { body: v })} rows={8} />
        </fieldset>
      ))}
      <button
        type="button"
        className="rounded border-2 border-dashed border-ink px-4 py-2 font-bold"
        onClick={() => setD((p) => ({ ...p, sections: [...p.sections, { id: newId(), title: '', body: '' }] }))}
      >
        + Sección
      </button>
      <StatusFields
        status={d.status}
        verified={d.verified}
        onStatus={(v) => setD((p) => ({ ...p, status: v }))}
        onVerified={(v) => setD((p) => ({ ...p, verified: v }))}
      />
      <FormError error={error} />
      <FormActions saving={saving} onCancel={onDone} submitLabel="Guardar texto" />
    </form>
  );
}
