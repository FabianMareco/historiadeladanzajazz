'use client';

import { Suspense, useEffect, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { AddButton } from '@/components/admin/AddButton';

/** Modal sobre el tablero con <dialog> nativo: atrapa el foco y cierra con Esc. */
export function EventModal({ children, titleId }: { children: ReactNode; titleId: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      // Next conserva las rutas visitadas ocultas (<Activity>): al ocultarse, el diálogo se cierra
      // y al volver a mostrarse este efecto lo reabre.
      if (d?.open) d.close();
      document.documentElement.style.overflow = '';
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        router.back();
      }}
      onClick={(e) => {
        // Clic en el fondo (fuera del papel) → cerrar
        if (e.target === ref.current) router.back();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-ink/60 backdrop:backdrop-blur-[2px] sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[min(52rem,94vw)] sm:py-6"
    >
      <div className="pinned relative h-full overflow-y-auto bg-paper px-5 pb-6 pt-14 sm:h-auto sm:max-h-[calc(92dvh-3rem)] sm:px-10 sm:pt-12">
        <button
          type="button"
          onClick={() => router.back()}
          className="marker absolute right-3 top-3 rounded border-2 border-ink px-3 py-1 text-sm hover:bg-kraft-100"
        >
          Cerrar <span aria-hidden="true">✕</span>
        </button>
        {children}
      </div>
      {/* El diálogo modal deja inactivo lo de afuera: el "+ Agregar" del admin se repite acá */}
      <Suspense fallback={null}>
        <AddButton />
      </Suspense>
    </dialog>
  );
}
