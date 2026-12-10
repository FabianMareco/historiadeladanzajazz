'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useEditor } from '@/components/admin/EditorHost';
import { Link } from '@/i18n/navigation';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { useAuth } from '@/lib/auth/AuthProvider';
import { matchesQuery } from '@/lib/search';
import type { Source } from '@/lib/schema';
import { SOURCE_TYPES } from '@/lib/schema/constants';

export type CitingEvent = { slug: string; title: string; dateLabel: string; sourceIds: string[] };

const TYPE_LABELS: Record<(typeof SOURCE_TYPES)[number], string> = {
  libro: 'Libros',
  articulo: 'Artículos',
  video: 'Videos',
  web: 'Web',
  programa: 'Programas de cátedra',
  entrevista: 'Entrevistas',
  otro: 'Otros',
};

/** Referencia APA: los *asteriscos* marcan la cursiva (título de la obra). */
export function Apa({ text }: { text: string }): ReactNode {
  return text
    .split(/(\*[^*]+\*)/g)
    .map((part, i) => (part.startsWith('*') && part.endsWith('*') ? <i key={i}>{part.slice(1, -1)}</i> : part));
}

/** Orden APA: por autor/a y luego por año. */
const byApa = (a: Source, b: Source) =>
  a.apa.replace(/\*/g, '').localeCompare(b.apa.replace(/\*/g, ''), 'es') || (a.year ?? 0) - (b.year ?? 0);

export function Bibliography(props: { sources: Source[]; events: CitingEvent[] }) {
  const { isAdmin } = useAuth();
  const { ready } = useAdminData();
  const admin = isAdmin && ready;
  const liveSources = useLive('sources');
  const liveEvents = useLive('events');
  const editor = useEditor();

  const sources = useMemo(
    () => (admin ? liveSources.map((s) => ({ ...s, slug: s.id })) : props.sources).slice().sort(byApa),
    [admin, liveSources, props.sources],
  );
  const events = useMemo(
    () => (admin ? liveEvents.map((e) => ({ slug: e.id, title: e.title, dateLabel: e.dateLabel, sourceIds: e.sourceIds })) : props.events),
    [admin, liveEvents, props.events],
  );

  const [q, setQ] = useState('');
  const [type, setType] = useState<Source['type'] | null>(null);
  const types = SOURCE_TYPES.filter((t) => sources.some((s) => s.type === t));
  const shown = sources.filter((s) => (!type || s.type === type) && matchesQuery(`${s.apa} ${s.authors} ${s.title} ${s.notes ?? ''}`, q));

  return (
    <div className="mx-auto max-w-4xl px-4 pt-10 pb-20 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="marker text-5xl sm:text-6xl">Bibliografía</h1>
          <p className="mt-3 max-w-[60ch] text-lg leading-relaxed">
            Las fuentes del sitio en formato APA, con las tarjetas del tablero que las citan.
          </p>
        </div>
        {admin && (
          <button type="button" className="btn-ink" onClick={() => editor.open({ kind: 'source' })}>
            + Fuente
          </button>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <label className="min-w-0 flex-1 basis-60">
          <span className="sr-only">Buscar en la bibliografía</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por autor/a, título…"
            className="w-full rounded border-2 border-ink bg-paper px-3 py-1.5 placeholder:text-kraft-700"
          />
        </label>
        <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-1.5">
          {[null, ...types].map((t) => (
            <button
              key={t ?? 'todas'}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}
              className="rounded-full border-2 border-ink/40 bg-paper/60 px-3 py-1 text-sm font-bold transition-colors duration-150 hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
            >
              {t ? TYPE_LABELS[t] : 'Todas'}
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="mt-3 text-sm text-kraft-900/80">
        {shown.length} {shown.length === 1 ? 'fuente' : 'fuentes'}
      </p>

      <ol
        className="pinned mt-4 divide-y-2 divide-dashed divide-kraft-300 px-5 sm:px-8"
        style={{ '--tilt': '0deg' } as React.CSSProperties}
      >
        {shown.map((s) => {
          const citing = events.filter((e) => e.sourceIds.includes(s.slug));
          return (
            <li key={s.slug} id={s.slug} className="scroll-mt-28 py-5 target:bg-highlight-pink/20">
              <p className="pl-8 -indent-8 text-[17px] leading-relaxed">
                <Apa text={s.apa} />
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 pl-8 text-sm">
                {s.url && (
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
                    Ver en línea ↗
                  </a>
                )}
                {s.notes && <span className="text-kraft-900/85">{s.notes}</span>}
                {admin && (
                  <>
                    {s.status === 'draft' && <span className="rounded bg-ink px-2 py-0.5 font-bold text-paper">Borrador</span>}
                    {!s.verified && <span className="rounded border-2 border-ink px-2 py-0.5 font-bold">⚠ A verificar</span>}
                    <button
                      type="button"
                      onClick={() => editor.open({ kind: 'source', id: s.slug })}
                      className="rounded border-2 border-ink px-2 py-0.5 font-bold hover:bg-kraft-100"
                    >
                      ✎ Editar
                    </button>
                  </>
                )}
              </div>
              {citing.length > 0 && (
                <details className="mt-2 pl-8">
                  <summary className="cursor-pointer text-sm font-bold">
                    Citada en {citing.length} {citing.length === 1 ? 'tarjeta' : 'tarjetas'}
                  </summary>
                  <ul className="mt-2 space-y-1">
                    {citing.map((e) => (
                      <li key={e.slug}>
                        <Link href={`/evento/${e.slug}`} className="underline decoration-1 underline-offset-4 hover:decoration-thread">
                          {e.title}
                        </Link>
                        {e.dateLabel && <span className="tabular text-sm text-kraft-900/80"> · {e.dateLabel}</span>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          );
        })}
        {!shown.length && <li className="py-6">No hay fuentes que coincidan.</li>}
      </ol>
    </div>
  );
}
