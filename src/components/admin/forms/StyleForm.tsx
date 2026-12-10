'use client';

import { useState, type FormEvent } from 'react';
import { newId, useAdminActions } from '@/lib/admin/actions';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { detectMediaType } from '@/lib/media';
import { slugify } from '@/lib/plain';
import { styleSchema, type MediaItem, type Style } from '@/lib/schema';
import { FormActions, FormError, MultiPick, StatusFields, TextInput, toInt } from '../fields';

type Draft = Omit<Style, 'createdAt' | 'updatedAt' | 'deletedAt' | 'i18n'>;

/** Ficha de la sección Estilos: rasgos, referentes, tarjetas y videos. */
export default function StyleForm({ id, onDone }: { id?: string; onDone: () => void }) {
  const { styles, ready } = useAdminData();
  const live = useLive('styles');
  const people = useLive('people');
  const events = useLive('events');
  const actions = useAdminActions();
  const existing = id ? styles.find((s) => s.id === id) : undefined;
  const [d, setD] = useState<Draft>(
    existing ?? {
      slug: '',
      name: '',
      summary: '',
      traits: [],
      personIds: [],
      eventIds: [],
      media: [],
      order: Math.max(0, ...live.map((s) => s.order)) + 1,
      status: 'draft',
      verified: false,
    },
  );
  const [traitsText, setTraitsText] = useState((existing?.traits ?? []).join('\n'));
  const [videoUrl, setVideoUrl] = useState('');
  const [videoCaption, setVideoCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  if (id && !existing) return <p className="pb-6">{ready ? 'No se encontró el estilo.' : 'Cargando…'}</p>;

  function addVideo() {
    setError(null);
    const url = videoUrl.trim();
    if (!/^https?:\/\//.test(url)) return setError('Pegá el link completo del video (https://…).');
    const type = detectMediaType(url);
    const item: MediaItem = {
      id: newId(),
      type: type === 'image' || type === 'pdf' ? 'link' : type,
      url,
      caption: videoCaption.trim(),
      credit: '',
    };
    set('media', [...d.media, item]);
    setVideoUrl('');
    setVideoCaption('');
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const slug = existing?.slug ?? slugify(d.name);
    const traits = traitsText
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean);
    const parsed = styleSchema.safeParse({ ...d, slug, traits });
    if (!parsed.success) {
      const i = parsed.error.issues[0];
      return setError(`Revisá «${i.path.join('.')}»: ${i.message}`);
    }
    setSaving(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- campos del servidor
      const { createdAt, updatedAt, deletedAt, ...data } = parsed.data;
      await actions.save('styles', slug, data, !existing);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  const inputCls = 'w-full rounded border-2 border-ink bg-white px-3 py-2';

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <TextInput label="Nombre" value={d.name} onChange={(v) => set('name', v)} required />
      <TextInput label="Resumen" value={d.summary} onChange={(v) => set('summary', v)} />
      <div>
        <label htmlFor="style-traits" className="font-bold">
          Características
        </label>
        <p className="text-sm text-kraft-900">Una por línea.</p>
        <textarea id="style-traits" rows={5} value={traitsText} onChange={(e) => setTraitsText(e.target.value)} className={inputCls} />
      </div>
      <MultiPick
        label="Referentes"
        hint="Personas del linaje."
        options={people
          .filter((p) => p.kind === 'persona')
          .map((p) => ({ value: p.id, label: p.name }))
          .sort((a, b) => a.label.localeCompare(b.label, 'es'))}
        value={d.personIds}
        onChange={(v) => set('personIds', v)}
      />
      <MultiPick
        label="Tarjetas del tablero"
        options={events.map((e) => ({ value: e.id, label: `${e.title}${e.dateLabel ? ` (${e.dateLabel})` : ''}` }))}
        value={d.eventIds}
        onChange={(v) => set('eventIds', v)}
      />
      <fieldset className="space-y-3 rounded border-2 border-ink/30 p-4">
        <legend className="font-bold">Videos</legend>
        {d.media.length > 0 && (
          <ul className="space-y-1">
            {d.media.map((m) => (
              <li key={m.id} className="flex items-center gap-2 text-[15px]">
                <span className="min-w-0 flex-1 truncate">{m.caption || m.url}</span>
                <button
                  type="button"
                  className="font-bold text-red-900 underline"
                  onClick={() =>
                    set(
                      'media',
                      d.media.filter((x) => x.id !== m.id),
                    )
                  }
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
        <TextInput label="Link (YouTube, Vimeo o Drive)" type="url" value={videoUrl} onChange={setVideoUrl} placeholder="https://" />
        <TextInput label="Pie del video" value={videoCaption} onChange={setVideoCaption} />
        <button type="button" onClick={addVideo} className="rounded border-2 border-ink px-3 py-1 font-bold">
          + Agregar video
        </button>
      </fieldset>
      <TextInput label="Orden" type="number" value={d.order} onChange={(v) => set('order', toInt(v) ?? 0)} />
      <StatusFields status={d.status} verified={d.verified} onStatus={(v) => set('status', v)} onVerified={(v) => set('verified', v)} />
      <FormError error={error} />
      <FormActions
        saving={saving}
        onCancel={onDone}
        submitLabel={existing ? 'Guardar cambios' : 'Crear estilo'}
        extra={
          existing && (
            <button
              type="button"
              className="rounded px-3 py-2 font-bold text-red-900 underline"
              onClick={async () => {
                if (!confirm('¿Mandar el estilo a la papelera?')) return;
                await actions.trash('styles', existing.id);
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
