'use client';

import { useState } from 'react';
import { useAdminActions } from '@/lib/admin/actions';
import { posterUrl } from '@/lib/media';
import type { MediaItem } from '@/lib/schema';

const TYPE_LABEL: Record<MediaItem['type'], string> = {
  image: 'Foto',
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  drive: 'Drive',
  video: 'Video',
  pdf: 'PDF',
  link: 'Link',
};

/** Medios de una tarjeta: cada cambio se guarda al instante. */
export function MediaListEditor({
  eventId,
  media,
  onAdd,
}: {
  eventId: string;
  media: MediaItem[];
  onAdd: (t: 'image' | 'video' | 'material') => void;
}) {
  const actions = useAdminActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function commit(next: MediaItem[], removed: MediaItem[] = []) {
    setBusy(true);
    setError(null);
    try {
      await actions.setMedia(eventId, next, removed);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  }

  const move = (i: number, dir: -1 | 1) => {
    const next = [...media];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    void commit(next);
  };

  return (
    <fieldset className="space-y-3 rounded border-2 border-ink/30 p-3" aria-busy={busy}>
      <legend className="px-1 font-bold">Fotos, videos y materiales</legend>
      {media.length === 0 && <p className="text-sm text-kraft-900">Todavía no hay nada cargado.</p>}
      <ul className="space-y-3">
        {media.map((m, i) => (
          <MediaRow
            key={m.id}
            item={m}
            first={i === 0}
            last={i === media.length - 1}
            busy={busy}
            onMove={(dir) => move(i, dir)}
            onSave={(patch) => commit(media.map((x) => (x.id === m.id ? { ...x, ...patch } : x)))}
            onRemove={() =>
              confirm(`¿Quitar «${m.caption || TYPE_LABEL[m.type]}»?${m.storagePath ? ' El archivo se borra.' : ''}`) &&
              commit(
                media.filter((x) => x.id !== m.id),
                [m],
              )
            }
          />
        ))}
      </ul>
      {error && <p role="alert" className="font-bold text-red-900">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['image', '+ Foto'],
            ['video', '+ Video'],
            ['material', '+ Material'],
          ] as const
        ).map(([t, label]) => (
          <button key={t} type="button" onClick={() => onAdd(t)} className="rounded border-2 border-ink px-3 py-1 text-sm font-bold">
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function MediaRow({
  item,
  first,
  last,
  busy,
  onMove,
  onSave,
  onRemove,
}: {
  item: MediaItem;
  first: boolean;
  last: boolean;
  busy: boolean;
  onMove: (dir: -1 | 1) => void;
  onSave: (patch: Partial<MediaItem>) => void;
  onRemove: () => void;
}) {
  const [caption, setCaption] = useState(item.caption);
  const [credit, setCredit] = useState(item.credit);
  const [alt, setAlt] = useState(item.alt ?? '');
  const dirty = caption !== item.caption || credit !== item.credit || alt !== (item.alt ?? '');
  const thumb = item.type === 'image' ? item.url : posterUrl(item);
  const small = 'rounded border border-ink/60 bg-white px-2 py-1 text-sm';

  return (
    <li className="flex gap-3 rounded bg-white/70 p-2">
      <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden bg-kraft-100 text-xs font-bold">
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element -- miniatura del admin
          <img src={thumb} alt="" className="h-full w-full object-cover" />
        ) : (
          TYPE_LABEL[item.type]
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs underline">
          {TYPE_LABEL[item.type]} · {item.url}
        </a>
        <input aria-label="Pie" placeholder="Pie" value={caption} onChange={(e) => setCaption(e.target.value)} className={`${small} w-full`} />
        <div className="flex gap-1">
          <input aria-label="Crédito" placeholder="Crédito" value={credit} onChange={(e) => setCredit(e.target.value)} className={`${small} min-w-0 flex-1`} />
          {item.type === 'image' && (
            <input aria-label="Texto alternativo" placeholder="Texto alternativo" value={alt} onChange={(e) => setAlt(e.target.value)} className={`${small} min-w-0 flex-1`} />
          )}
        </div>
        <div className="flex flex-wrap gap-1 text-sm">
          {dirty && (
            <button
              type="button"
              disabled={busy || (item.type === 'image' && (!credit.trim() || !alt.trim()))}
              onClick={() => onSave({ caption, credit, ...(item.type === 'image' ? { alt } : {}) })}
              className="rounded bg-ink px-2 py-0.5 font-bold text-paper disabled:opacity-50"
            >
              Guardar
            </button>
          )}
          <button type="button" disabled={busy || first} onClick={() => onMove(-1)} className="rounded border border-ink px-2 disabled:opacity-30" aria-label="Subir">
            ↑
          </button>
          <button type="button" disabled={busy || last} onClick={() => onMove(1)} className="rounded border border-ink px-2 disabled:opacity-30" aria-label="Bajar">
            ↓
          </button>
          <button type="button" disabled={busy} onClick={onRemove} className="rounded px-2 font-bold text-red-900 underline">
            Quitar
          </button>
        </div>
      </div>
    </li>
  );
}
