'use client';

import { useState, type FormEvent } from 'react';
import { newId, useAdminActions } from '@/lib/admin/actions';
import { useAdminData } from '@/lib/admin/AdminData';
import { slugify } from '@/lib/plain';
import { BRANCHES, personSchema, type MediaItem, type Person } from '@/lib/schema';
import { Checkbox, FileInput, FormActions, FormError, MarkdownField, Select, StatusFields, TextInput, toInt } from '../fields';

type Draft = Omit<Person, 'createdAt' | 'updatedAt' | 'deletedAt' | 'i18n'>;

const BRANCH_LABELS: Record<(typeof BRANCHES)[number], string> = {
  principal: 'Línea principal',
  secundaria: 'Rama secundaria',
  argentina: 'Argentina',
};

export default function PersonForm({ id, onDone }: { id?: string; onDone: () => void }) {
  const { people, ready } = useAdminData();
  const actions = useAdminActions();
  const existing = id ? people.find((p) => p.id === id) : undefined;
  const [d, setD] = useState<Draft>(
    existing ?? {
      slug: '',
      kind: 'persona',
      name: '',
      born: null,
      died: null,
      bio: '',
      photo: null,
      roles: [],
      country: '',
      branch: 'secundaria',
      status: 'draft',
      verified: false,
    },
  );
  const [rolesText, setRolesText] = useState((existing?.roles ?? []).join(', '));
  const [file, setFile] = useState<File | null>(null);
  const [credit, setCredit] = useState(existing?.photo?.credit ?? '');
  const [alt, setAlt] = useState(existing?.photo?.alt ?? '');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  if (id && !existing) return <p className="pb-6">{ready ? 'No se encontró la persona.' : 'Cargando…'}</p>;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const slug = existing?.slug ?? (d.slug || slugify(d.name));
    if (file && (!credit.trim() || !alt.trim())) return setError('La foto necesita crédito y texto alternativo.');
    const roles = rolesText.split(',').map((r) => r.trim()).filter(Boolean);
    const parsed = personSchema.safeParse({ ...d, slug, roles, photo: removePhoto ? null : d.photo });
    if (!parsed.success) {
      const i = parsed.error.issues[0];
      return setError(`Revisá «${i.path.join('.')}»: ${i.message}`);
    }
    setSaving(true);
    try {
      let photo: MediaItem | null | undefined = parsed.data.photo;
      if (file) {
        const up = await actions.upload(file, 'images', `people-${slug}`, setProgress);
        photo = { id: newId(), type: 'image', url: up.url, storagePath: up.storagePath, caption: d.name, credit, alt };
      } else if (photo) {
        photo = { ...photo, credit, alt };
      }
      const old = existing?.photo;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- campos del servidor
      const { createdAt, updatedAt, deletedAt, ...data } = parsed.data;
      await actions.save('people', slug, { ...data, photo: photo ?? null }, !existing);
      if (old?.storagePath && (removePhoto || file)) await actions.removeFile(old.storagePath);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
      setProgress(null);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <TextInput label="Nombre" value={d.name} onChange={(v) => set('name', v)} required />
        </div>
        <Select
          label="Tipo"
          value={d.kind}
          onChange={(v) => v && set('kind', v)}
          options={[
            { value: 'persona', label: 'Persona' },
            { value: 'institucion', label: 'Institución' },
          ]}
        />
      </div>
      {!existing && (
        <TextInput label="Slug" value={d.slug || slugify(d.name)} onChange={(v) => set('slug', slugify(v))} hint="Identificador en la URL de su ficha." />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label={d.kind === 'institucion' ? 'Año de fundación' : '★ Año de nacimiento'} type="number" value={d.born} onChange={(v) => set('born', toInt(v))} hint="Vacío si no se sabe con certeza." />
        <TextInput label={d.kind === 'institucion' ? 'Año de cierre' : '† Año de fallecimiento'} type="number" value={d.died} onChange={(v) => set('died', toInt(v))} />
      </div>
      <MarkdownField label="Biografía" value={d.bio} onChange={(v) => set('bio', v)} rows={6} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextInput label="Roles" value={rolesText} onChange={setRolesText} hint="Separados por comas." />
        <TextInput label="País" value={d.country} onChange={(v) => set('country', v)} />
        <Select label="Rama del linaje" value={d.branch} onChange={(v) => v && set('branch', v)} options={BRANCHES.map((b) => ({ value: b, label: BRANCH_LABELS[b] }))} />
      </div>

      <fieldset className="space-y-3 rounded border-2 border-ink/30 p-3">
        <legend className="px-1 font-bold">Foto</legend>
        {d.photo && !removePhoto && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- vista previa */}
            <img src={d.photo.url} alt="" className="h-16 w-16 rounded object-cover" />
            <Checkbox label="Quitar la foto" checked={removePhoto} onChange={setRemovePhoto} />
          </div>
        )}
        <FileInput label={d.photo ? 'Reemplazar foto' : 'Subir foto'} accept="image/jpeg,image/png,image/webp,image/avif" onChange={setFile} progress={progress} hint="Sólo fotos propias o con derechos." />
        {(file || (d.photo && !removePhoto)) && (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextInput label="Crédito" value={credit} onChange={setCredit} required />
            <TextInput label="Texto alternativo" value={alt} onChange={setAlt} required />
          </div>
        )}
      </fieldset>

      <StatusFields status={d.status} verified={d.verified} onStatus={(v) => set('status', v)} onVerified={(v) => set('verified', v)} />
      <FormError error={error} />
      <FormActions
        saving={saving}
        onCancel={onDone}
        submitLabel={existing ? 'Guardar cambios' : 'Crear persona'}
        extra={
          existing && (
            <button
              type="button"
              className="rounded px-3 py-2 font-bold text-red-900 underline"
              onClick={async () => {
                if (!confirm(`¿Mandar a «${existing.name}» a la papelera?`)) return;
                await actions.trash('people', existing.id);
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
