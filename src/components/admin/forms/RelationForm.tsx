'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useAdminActions } from '@/lib/admin/actions';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { lineageEdgeSchema, lineageId, type LineageType } from '@/lib/schema';
import { useEditor } from '../EditorHost';
import { FormActions, FormError, MultiPick, Select, StatusFields, TextInput } from '../fields';

const TYPES: { value: LineageType; label: string }[] = [
  { value: 'alumno_de', label: 'fue alumno/a de' },
  { value: 'influencia', label: 'recibió la influencia de' },
  { value: 'colega', label: 'fue colega / contemporáneo/a de' },
  { value: 'institucion', label: 'formó parte de (institución)' },
];

export default function RelationForm({ id, from, onDone }: { id?: string; from?: string; onDone: () => void }) {
  const { lineage, ready } = useAdminData();
  const people = useLive('people');
  const sources = useLive('sources');
  const actions = useAdminActions();
  const editor = useEditor();
  const existing = id ? lineage.find((l) => l.id === id) : undefined;

  const [a, setA] = useState(existing?.from ?? from ?? '');
  const [b, setB] = useState(existing?.to ?? '');
  const [type, setType] = useState<LineageType>(existing?.type ?? 'alumno_de');
  const [note, setNote] = useState(existing?.note ?? '');
  const [sourceIds, setSourceIds] = useState<string[]>(existing?.sourceIds ?? []);
  const [status, setStatus] = useState(existing?.status ?? 'draft');
  const [verified, setVerified] = useState(existing?.verified ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const personOptions = useMemo(
    () => people.map((p) => ({ value: p.id, label: p.name })).sort((x, y) => x.label.localeCompare(y.label, 'es')),
    [people],
  );
  const name = (pid: string) => people.find((p) => p.id === pid)?.name ?? '…';

  if (id && !existing) return <p className="pb-6">{ready ? 'No se encontró la relación.' : 'Cargando…'}</p>;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (a && a === b) return setError('Una persona no puede relacionarse consigo misma.');
    const parsed = lineageEdgeSchema.safeParse({ from: a, to: b, type, note, sourceIds, status, verified });
    if (!parsed.success) return setError('Elegí las dos personas.');
    const newKey = lineageId(parsed.data);
    setSaving(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- campos del servidor
      const { createdAt, updatedAt, deletedAt, ...data } = parsed.data;
      await actions.save('lineage', existing?.id ?? newKey, data, !existing);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Select label="Persona" value={a} onChange={setA} options={personOptions} emptyLabel="Elegí…" required />
      <Select<LineageType> label="Relación" value={type} onChange={(v) => v && setType(v)} options={TYPES} required />
      <Select label="Con" value={b} onChange={setB} options={personOptions} emptyLabel="Elegí…" required />
      {existing && <p className="text-sm text-kraft-900">Para cambiar las personas o el tipo, mandá esta relación a la papelera y creá otra.</p>}
      {a && b && (
        <p className="rounded bg-white/70 p-3">
          <strong>{name(a)}</strong> {TYPES.find((t) => t.value === type)?.label} <strong>{name(b)}</strong>.
        </p>
      )}
      <button type="button" className="text-sm underline" onClick={() => editor.open({ kind: 'person' })}>
        + Crear persona nueva
      </button>
      <TextInput label="Nota" value={note} onChange={setNote} hint="Ej.: dónde y cuándo; qué está por verificar." />
      <MultiPick label="Fuentes" options={sources.map((s) => ({ value: s.id, label: s.apa.replace(/\*/g, '') }))} value={sourceIds} onChange={setSourceIds} />
      <StatusFields status={status} verified={verified} onStatus={setStatus} onVerified={setVerified} />
      <FormError error={error} />
      <FormActions
        saving={saving}
        onCancel={onDone}
        submitLabel={existing ? 'Guardar cambios' : 'Crear relación'}
        extra={
          existing && (
            <button
              type="button"
              className="rounded px-3 py-2 font-bold text-red-900 underline"
              onClick={async () => {
                if (!confirm('¿Mandar la relación a la papelera?')) return;
                await actions.trash('lineage', existing.id);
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
