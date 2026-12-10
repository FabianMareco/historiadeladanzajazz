'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useEditor, type EditorRequest } from './EditorHost';

/** Botón flotante "+ Agregar": sólo visible con sesión de admin. */
export function AddButton() {
  const { isAdmin } = useAuth();
  const editor = useEditor();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrap = useRef<HTMLDivElement>(null);

  // Si estás viendo una tarjeta, foto/video/nota/material se agregan a esa tarjeta
  const eventId = pathname.match(/\/evento\/([^/?#]+)/)?.[1];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!isAdmin) return null;

  const items: { label: string; glyph: string; request: EditorRequest }[] = [
    { label: 'Tarjeta / evento', glyph: '▭', request: { kind: 'event' } },
    { label: 'Foto', glyph: '◫', request: { kind: 'media', mediaType: 'image', eventId } },
    { label: 'Video', glyph: '▶', request: { kind: 'media', mediaType: 'video', eventId } },
    { label: 'Nota', glyph: '✎', request: { kind: 'note', eventId } },
    { label: 'Material', glyph: '📄', request: { kind: 'media', mediaType: 'material', eventId } },
    { label: 'Fuente', glyph: '❝', request: { kind: 'source' } },
    { label: 'Persona', glyph: '☺', request: { kind: 'person' } },
    { label: 'Relación (linaje)', glyph: '⇄', request: { kind: 'relation' } },
    { label: 'Parada del mapa', glyph: '⌖', request: { kind: 'place' } },
    { label: 'Estilo', glyph: '✦', request: { kind: 'style' } },
  ];

  return (
    <div ref={wrap} className="fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {open && (
        <ul id={menuId} role="menu" aria-label="Agregar" className="pinned w-60 py-2">
          {items.map((it) => (
            <li key={it.label} role="none">
              <button
                role="menuitem"
                type="button"
                onClick={() => {
                  setOpen(false);
                  editor.open(it.request);
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left font-bold hover:bg-kraft-100 focus-visible:bg-kraft-100"
              >
                <span aria-hidden="true" className="w-5 text-center">
                  {it.glyph}
                </span>
                {it.label}
                {eventId && ['Foto', 'Video', 'Nota', 'Material'].includes(it.label) && (
                  <span className="ml-auto text-xs font-normal">a esta tarjeta</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="marker rounded-full bg-ink px-5 py-3 text-lg text-paper shadow-lg ring-4 ring-paper/60 hover:scale-105"
      >
        {open ? '✕ Cerrar' : '+ Agregar'}
      </button>
    </div>
  );
}
