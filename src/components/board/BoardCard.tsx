import type { CSSProperties } from 'react';
import { Link } from '@/i18n/navigation';
import { CATEGORY_META } from '@/lib/categories';
import type { DanceEvent } from '@/lib/schema';
import { tiltFor } from '@/lib/tilt';

export type CardEvent = Pick<
  DanceEvent,
  'slug' | 'title' | 'dateLabel' | 'year' | 'category' | 'extraCategories' | 'summary' | 'isDance' | 'verified' | 'status'
>;

export function BoardCard({ event, compact, admin = false }: { event: CardEvent; compact: boolean; admin?: boolean }) {
  const meta = CATEGORY_META[event.category];
  const isStyle = event.category === 'estilo';
  const style = { '--tilt': `${tiltFor(event.slug, compact ? 1.5 : 2.5)}deg` } as CSSProperties;

  return (
    <Link
      href={`/evento/${event.slug}`}
      scroll={false}
      style={style}
      className={`pinned group block shrink-0 ${admin && event.status === 'draft' ? 'opacity-75 [background-image:repeating-linear-gradient(135deg,transparent_0_10px,rgb(0_0_0/0.035)_10px_20px)]' : ''} snap-start transition-transform duration-150 hover:z-10 hover:-translate-y-0.5 hover:rotate-0 focus-visible:z-10 focus-visible:rotate-0 ${
        compact ? 'w-40 px-2.5 pb-2 pt-3 text-sm' : 'w-64 px-4 pb-4 pt-5 sm:w-72'
      }`}
    >
      {/* Cinta de color de la categoría */}
      <span
        aria-hidden="true"
        className={`absolute left-3 top-0 h-2.5 w-10 -translate-y-1/2 -rotate-3 opacity-90 ${meta.className}`}
      />
      <span className={`block font-bold text-kraft-900 ${compact ? 'text-xs' : 'text-sm'}`}>
        {event.dateLabel || event.year}
      </span>
      {admin && (
        <span className="mt-1 flex flex-wrap gap-1 text-xs font-bold">
          {event.status === 'draft' && <span className="rounded-sm border border-ink px-1">Borrador</span>}
          {event.verified ? (
            <span className="rounded-sm bg-cat-linaje px-1" title="Verificado">✔ Verificado</span>
          ) : (
            <span className="rounded-sm bg-cat-tecnologia px-1" title="A verificar">⚠ A verificar</span>
          )}
        </span>
      )}
      <span className={`mt-1 block font-bold leading-snug ${compact ? 'text-[15px]' : 'text-lg'}`}>
        <span className={isStyle ? 'highlight' : undefined}>{event.title}</span>
      </span>
      {!compact && event.summary && <span className="mt-2 block text-[15px] leading-snug">{event.summary}</span>}
      <span className={`${compact ? 'sr-only' : 'mt-3 flex flex-wrap gap-1.5'}`}>
        {[event.category, ...event.extraCategories].map((c) => (
          <span key={c} className={`rounded-sm px-1.5 py-0.5 text-xs font-bold ${CATEGORY_META[c].className}`}>
            {CATEGORY_META[c].short}
          </span>
        ))}
      </span>
    </Link>
  );
}
