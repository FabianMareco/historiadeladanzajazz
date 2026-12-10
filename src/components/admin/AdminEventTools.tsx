'use client';

import { useMemo } from 'react';
import { Markdown } from '@/components/ui/Markdown';
import { useAdminData } from '@/lib/admin/AdminData';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useEditor } from './EditorHost';

/** Dentro de una tarjeta abierta: edición rápida y notas privadas (sólo admin). */
export function AdminEventTools({ slug }: { slug: string }) {
  const { isAdmin } = useAuth();
  const { events, notes } = useAdminData();
  const editor = useEditor();
  const event = events.find((e) => e.id === slug);
  const privateNotes = useMemo(
    () => notes.filter((n) => n.eventId === slug && n.visibility === 'private' && !n.deletedAt),
    [notes, slug],
  );
  if (!isAdmin) return null;

  const btn = 'rounded border-2 border-ink bg-paper px-3 py-1 text-sm font-bold hover:bg-kraft-100';
  return (
    <aside aria-label="Herramientas de administración" className="mb-6 space-y-3 rounded border-2 border-dashed border-ink/60 bg-kraft-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold">
          Admin{event ? ` · ${event.status === 'draft' ? 'Borrador' : 'Publicado'} · ${event.verified ? '✔ Verificado' : '⚠ A verificar'}` : ''}
        </span>
        <span className="flex-1" />
        <button type="button" className={btn} onClick={() => editor.open({ kind: 'event', id: slug })}>
          ✎ Editar
        </button>
        <button type="button" className={btn} onClick={() => editor.open({ kind: 'media', mediaType: 'image', eventId: slug })}>
          + Foto
        </button>
        <button type="button" className={btn} onClick={() => editor.open({ kind: 'media', mediaType: 'video', eventId: slug })}>
          + Video
        </button>
        <button type="button" className={btn} onClick={() => editor.open({ kind: 'media', mediaType: 'material', eventId: slug })}>
          + Material
        </button>
        <button type="button" className={btn} onClick={() => editor.open({ kind: 'note', eventId: slug })}>
          + Nota
        </button>
      </div>
      {privateNotes.length > 0 && (
        <div>
          <p className="text-sm font-bold">Notas privadas</p>
          <ul className="mt-1 space-y-2">
            {privateNotes.map((n) => (
              <li key={n.id} className="flex gap-2 border-l-4 border-ink/50 bg-white/70 p-2 text-[15px]">
                <Markdown className="flex-1">{n.body}</Markdown>
                <button type="button" className="self-start text-sm underline" onClick={() => editor.open({ kind: 'note', id: n.id })}>
                  Editar
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
