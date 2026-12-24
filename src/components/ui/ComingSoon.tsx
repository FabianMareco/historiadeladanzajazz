import type { CSSProperties } from 'react';
import { Link } from '@/i18n/navigation';
import { tiltFor } from '@/lib/tilt';

/** Marcador de sección aún no construida (se reemplaza en su fase). */
export function ComingSoon({ title, phase, children }: { title: string; phase: number; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="marker text-5xl sm:text-6xl">{title}</h1>
      <div className="pinned mt-10 p-6" style={{ '--tilt': `${tiltFor(title, 1.5)}deg` } as CSSProperties}>
        <p className="text-lg">
          <span className="highlight">En construcción</span> — llega en la fase {phase} del plan.
        </p>
        {children && <div className="mt-3">{children}</div>}
        <p className="mt-4">
          <Link href="/" className="font-bold underline underline-offset-4">
            ← Volver al inicio
          </Link>
        </p>
      </div>
    </div>
  );
}
