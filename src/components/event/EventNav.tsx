'use client';

import { useEffect, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { BOARD_ORDER_KEY } from '@/components/board/Board';

/**
 * Flechas "anterior / siguiente". Si se viene del tablero, respeta el orden y los filtros
 * que estaban visibles; si no, usa el orden general.
 */
export function useEventNeighbors(slug: string, fallbackPrev: string | null, fallbackNext: string | null) {
  const [neighbors, setNeighbors] = useState({ prev: fallbackPrev, next: fallbackNext });
  useEffect(() => {
    try {
      const order = JSON.parse(sessionStorage.getItem(BOARD_ORDER_KEY) ?? '[]') as string[];
      const i = order.indexOf(slug);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lectura de sessionStorage, sólo en el cliente
      if (i !== -1) setNeighbors({ prev: order[i - 1] ?? null, next: order[i + 1] ?? null });
    } catch {
      /* sin storage */
    }
  }, [slug]);
  return neighbors;
}

export function EventNav({
  slug,
  prev,
  next,
  mode,
}: {
  slug: string;
  prev: string | null;
  next: string | null;
  /** 'modal': reemplaza la entrada del historial, así "atrás" cierra el modal. */
  mode: 'modal' | 'page';
}) {
  const router = useRouter();
  const n = useEventNeighbors(slug, prev, next);

  const go = (target: string | null) => {
    if (!target) return;
    const href = `/evento/${target}`;
    if (mode === 'modal') router.replace(href, { scroll: false });
    else router.push(href);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') go(n.prev);
      if (e.key === 'ArrowRight') go(n.next);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const btn =
    'flex items-center gap-1 rounded border-2 border-ink px-3 py-2 font-bold hover:bg-kraft-100 disabled:cursor-not-allowed disabled:opacity-35';

  return (
    <nav aria-label="Tarjetas vecinas" className="flex items-center justify-between gap-3">
      <button type="button" className={btn} onClick={() => go(n.prev)} disabled={!n.prev}>
        <span aria-hidden="true">←</span> Anterior
      </button>
      <span className="hidden text-sm sm:inline">Usá las flechas del teclado</span>
      <button type="button" className={btn} onClick={() => go(n.next)} disabled={!n.next}>
        Siguiente <span aria-hidden="true">→</span>
      </button>
    </nav>
  );
}
