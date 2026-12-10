'use client';

import { Link } from '@/i18n/navigation';
import { useEffect, useMemo, useState } from 'react';
import { CATEGORY_META } from '@/lib/categories';
import { ERA_LABELS, SUB_ERA_LABELS } from '@/lib/eras';
import { CATEGORIES, ERAS, SUB_ERAS, type Category, type Era } from '@/lib/schema/constants';
import { useLive, useAdminData } from '@/lib/admin/AdminData';
import { useAuth } from '@/lib/auth/AuthProvider';
import { matchesQuery } from '@/lib/search';
import type { CardEvent } from './BoardCard';
import { CardRow } from './CardRow';

export type BoardEvent = CardEvent & {
  era: Era | null;
  subEra?: (typeof SUB_ERAS)[number] | null;
  body: string;
  tags: string[];
  order: number;
};

type View = 'detallada' | 'compacta';

/** Clave en sessionStorage con el orden visible (para las flechas del modal). */
export const BOARD_ORDER_KEY = 'tablero:orden';

function readUrlState() {
  const p = new URLSearchParams(window.location.search);
  const cats = (p.get('cat') ?? '').split(',').filter((c): c is Category => (CATEGORIES as readonly string[]).includes(c));
  return {
    query: p.get('q') ?? '',
    categories: cats,
    onlyDance: p.get('danza') === '1',
    view: (p.get('vista') === 'compacta' ? 'compacta' : 'detallada') as View,
  };
}

export function Board({ events: publicEvents }: { events: BoardEvent[] }) {
  const { isAdmin } = useAuth();
  const { ready } = useAdminData();
  const liveEvents = useLive('events');
  // Admin: contenido en vivo, con borradores. Público: lo publicado (renderizado en el servidor).
  const admin = isAdmin && ready;
  const events: BoardEvent[] = admin ? liveEvents : publicEvents;
  const [onlyDrafts, setOnlyDrafts] = useState(false);
  const [onlyUnverified, setOnlyUnverified] = useState(false);
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [onlyDance, setOnlyDance] = useState(false);
  const [view, setView] = useState<View>('detallada');
  const [hydratedFromUrl, setHydratedFromUrl] = useState(false);

  // Estado inicial desde la URL (para compartir un tablero filtrado). Sólo en el cliente.
  useEffect(() => {
    const s = readUrlState();
    /* eslint-disable react-hooks/set-state-in-effect -- sincronización única con la URL al montar */
    setQuery(s.query);
    setCategories(s.categories);
    setOnlyDance(s.onlyDance);
    setView(s.view);
    setHydratedFromUrl(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Estado → URL (sin recargar ni agregar entradas al historial)
  useEffect(() => {
    if (!hydratedFromUrl) return;
    const p = new URLSearchParams();
    if (query) p.set('q', query);
    if (categories.length) p.set('cat', categories.join(','));
    if (onlyDance) p.set('danza', '1');
    if (view === 'compacta') p.set('vista', 'compacta');
    const qs = p.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, [query, categories, onlyDance, view, hydratedFromUrl]);

  const visible = useMemo(
    () =>
      events.filter((e) => {
        if (admin && onlyDrafts && e.status !== 'draft') return false;
        if (admin && onlyUnverified && e.verified) return false;
        if (onlyDance && !e.isDance) return false;
        if (categories.length && ![e.category, ...e.extraCategories].some((c) => categories.includes(c))) return false;
        return matchesQuery(
          [e.title, e.summary, e.body, e.dateLabel, e.year ?? '', e.tags.join(' '), CATEGORY_META[e.category].label].join(' '),
          query,
        );
      }),
    [events, onlyDance, categories, query, admin, onlyDrafts, onlyUnverified],
  );

  // Orden visible → sessionStorage (el modal lo usa para "anterior / siguiente")
  useEffect(() => {
    try {
      sessionStorage.setItem(BOARD_ORDER_KEY, JSON.stringify(visible.map((e) => e.slug)));
    } catch {
      /* modo privado sin storage */
    }
  }, [visible]);

  const rows = useMemo(() => {
    const byEra = new Map<Era | null, BoardEvent[]>();
    for (const e of visible) byEra.set(e.era, [...(byEra.get(e.era) ?? []), e]);
    return [...ERAS, null].map((era) => ({ era, events: byEra.get(era) ?? [] })).filter((r) => r.events.length);
  }, [visible]);

  const compact = view === 'compacta';
  const filtering = Boolean(query || categories.length || onlyDance || (admin && (onlyDrafts || onlyUnverified)));
  // Arrastrar para reordenar: sólo admin, sin filtros (el orden se ve completo)
  const sortable = admin && !filtering;

  const toggleCategory = (c: Category) => setCategories((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));

  const clear = () => {
    setQuery('');
    setCategories([]);
    setOnlyDance(false);
    setOnlyDrafts(false);
    setOnlyUnverified(false);
  };

  return (
    <div>
      {/* ───────── Controles ───────── */}
      <div className="z-30 border-b-2 border-slat/60 bg-kraft-200/95 md:sticky md:top-[52px] md:backdrop-blur md:supports-[backdrop-filter]:bg-kraft-200/85">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
          <label className="relative min-w-0 flex-1 basis-56 lg:max-w-[15rem]">
            <span className="sr-only">Buscar en el tablero</span>
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m15.5 15.5 5 5" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar: Charleston, Cole, Harlem…"
              className="w-full rounded border-2 border-ink bg-paper py-1.5 pr-3 pl-8 text-base placeholder:text-kraft-700"
            />
          </label>
          <div
            role="group"
            aria-label="Filtrar por categoría"
            className="chip-scroll order-last -mx-1 flex w-full gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] lg:order-none lg:w-auto lg:min-w-0 lg:flex-1"
          >
            {CATEGORIES.map((c) => {
              const on = categories.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleCategory(c)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-sm font-bold whitespace-nowrap transition-colors duration-150 ${
                    on ? `border-ink ${CATEGORY_META[c].className}` : 'border-ink/30 bg-paper/60 hover:border-ink/70'
                  }`}
                >
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${CATEGORY_META[c].dot}`} />
                  {CATEGORY_META[c].short}
                </button>
              );
            })}
          </div>
          <label className="flex cursor-pointer items-center gap-2 font-bold whitespace-nowrap">
            <input
              type="checkbox"
              role="switch"
              checked={onlyDance}
              onChange={(e) => setOnlyDance(e.target.checked)}
              className="h-5 w-5 accent-ink"
            />
            Solo danza
          </label>
          <div role="group" aria-label="Vista" className="flex overflow-hidden rounded border-2 border-ink">
            {(['detallada', 'compacta'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className="px-3 py-1 text-sm font-bold capitalize transition-colors duration-150 hover:bg-kraft-100 aria-pressed:bg-ink aria-pressed:text-paper"
              >
                {v}
              </button>
            ))}
          </div>

          {admin && (
            <div
              role="group"
              aria-label="Filtros de administración"
              className="order-last flex w-full flex-wrap items-center gap-x-5 gap-y-2 rounded border-2 border-dashed border-ink/50 px-3 py-1.5 text-sm"
            >
              <span className="font-bold">Admin:</span>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={onlyDrafts}
                  onChange={(e) => setOnlyDrafts(e.target.checked)}
                  className="h-4 w-4 accent-ink"
                />
                Sólo borradores
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={onlyUnverified}
                  onChange={(e) => setOnlyUnverified(e.target.checked)}
                  className="h-4 w-4 accent-ink"
                />
                Sólo ⚠ a verificar
              </label>
              <span className="text-kraft-900">
                {sortable ? 'Arrastrá ⠿ para reordenar dentro de una fila.' : 'Quitá los filtros para reordenar.'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ───────── Filas ───────── */}
      <div className={`mx-auto max-w-7xl px-2 sm:px-4 ${compact ? 'py-3' : 'py-5'}`}>
        <div className="mb-1 flex items-center justify-between gap-4 px-2">
          <Link href="/presentar" className="text-sm font-bold underline decoration-2 underline-offset-4 hover:decoration-thread">
            Presentar en clase →
          </Link>
          <p aria-live="polite" className="tabular text-right text-sm">
            {visible.length} {visible.length === 1 ? 'tarjeta' : 'tarjetas'}
            {filtering && (
              <>
                {' · '}
                <button type="button" onClick={clear} className="font-bold underline underline-offset-2">
                  Quitar filtros
                </button>
              </>
            )}
          </p>
        </div>
        {rows.length === 0 && <p className="pinned mx-auto mt-10 max-w-md p-6 text-center text-lg">No hay tarjetas que coincidan.</p>}
        {rows.map(({ era, events: rowEvents }) => (
          <section key={era ?? 'sin-fecha'} aria-label={era ? ERA_LABELS[era] : 'Fechas a completar'}>
            <div className={`flex ${compact ? 'gap-2 py-3' : 'gap-3 py-6'}`}>
              <h2
                className={`marker sticky top-24 shrink-0 select-none self-start text-kraft-700 [writing-mode:vertical-rl] rotate-180 md:top-40 lg:top-32 ${
                  compact ? 'w-6 text-lg' : 'w-8 text-2xl sm:w-12 sm:text-4xl'
                }`}
              >
                {era ? ERA_LABELS[era] : 'Sin fecha'}
              </h2>
              <div className="min-w-0 flex-1">
                {era === 'pre1900' ? (
                  SUB_ERAS.map((sub) => {
                    const subEvents = rowEvents.filter((e) => (e.subEra ?? 's19') === sub);
                    if (!subEvents.length) return null;
                    return (
                      <div key={sub} className="mb-4 last:mb-0">
                        <h3 className="mb-3 text-sm font-bold uppercase tracking-widest text-kraft-900">{SUB_ERA_LABELS[sub]}</h3>
                        <CardRow events={subEvents} compact={compact} admin={admin} sortable={sortable} />
                      </div>
                    );
                  })
                ) : (
                  <CardRow events={rowEvents} compact={compact} admin={admin} sortable={sortable} />
                )}
              </div>
            </div>
            <div className="slat" aria-hidden="true" />
          </section>
        ))}
      </div>
    </div>
  );
}
