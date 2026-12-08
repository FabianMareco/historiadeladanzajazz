'use client';

import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useMemo, useState, type FormEvent } from 'react';
import { clean, useAdminActions } from '@/lib/admin/actions';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { getFirebase } from '@/lib/firebase/client';
import { noteSchema } from '@/lib/schema';
import { FormActions, FormError, MarkdownField, Select } from '../fields';

export default function NoteForm({
  id,
  eventId,
  personId,
  onDone,
}: {
  id?: string;
  eventId?: string;
  personId?: string;
  onDone: () => void;
}) {
  const { notes, ready } = useAdminData();
  const events = useLive('events');
  const people = useLive('people');
  const actions = useAdminActions();
  const existing = id ? notes.find((n) => n.id === id) : undefined;

  const initialTarget = existing?.eventId ? `e:${existing.eventId}` : existing?.personId ? `p:${existing.personId}` : eventId ? `e:${eventId}` : personId ? `p:${personId}` : '';
  const [target, setTarget] = useState(initialTarget);
  const [body, setBody] = useState(existing?.body ?? '');
  const [visibility, setVisibility] = useState<'public' | 'private'>(existing?.visibility ?? 'private');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options = useMemo(
    () => [
      ...events.map((e) => ({ value: `e:${e.id}`, label: `Tarjeta · ${e.title}` })),
      ...people.map((p) => ({ value: `p:${p.id}`, label: `Persona · ${p.name}` })),
    ],
    [events, people],
  );

  if (id && !existing) return <p className="pb-6">{ready ? 'No se encontró la nota.' : 'Cargando…'}</p>;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const data = {
      body,
      visibility,
      eventId: target.startsWith('e:') ? target.slice(2) : undefined,
      personId: target.startsWith('p:') ? target.slice(2) : undefined,
    };
    const parsed = noteSchema.safeParse(data);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Datos inválidos');
    if (!target) return setError('Elegí a qué tarjeta o persona pertenece la nota.');
    setSaving(true);
    try {
      if (existing) {
        await actions.save('notes', existing.id, { ...data, eventId: data.eventId ?? null, personId: data.personId ?? null }, false);
      } else {
        const fb = getFirebase()!;
        await addDoc(collection(fb.db, 'notes'), clean({ ...data, deletedAt: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
        await actions.refresh();
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Select label="Pertenece a" value={target} onChange={setTarget} options={options} emptyLabel="Elegí…" required />
      <MarkdownField label="Nota" value={body} onChange={setBody} rows={8} required />
      <fieldset>
        <legend className="font-bold">Visibilidad</legend>
        <div className="mt-1 flex gap-4">
          <label className="flex items-center gap-1.5">
            <input type="radio" checked={visibility === 'private'} onChange={() => setVisibility('private')} className="h-4 w-4 accent-ink" />
            Privada (sólo admins)
          </label>
          <label className="flex items-center gap-1.5">
            <input type="radio" checked={visibility === 'public'} onChange={() => setVisibility('public')} className="h-4 w-4 accent-ink" />
            Pública
          </label>
        </div>
      </fieldset>
      <FormError error={error} />
      <FormActions
        saving={saving}
        onCancel={onDone}
        extra={
          existing && (
            <button
              type="button"
              className="rounded px-3 py-2 font-bold text-red-900 underline"
              onClick={async () => {
                if (!confirm('¿Mandar la nota a la papelera?')) return;
                await actions.trash('notes', existing.id);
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
