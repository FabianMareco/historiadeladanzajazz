'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useEditor } from '@/components/admin/EditorHost';
import { Link } from '@/i18n/navigation';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { useAuth } from '@/lib/auth/AuthProvider';
import { CATEGORY_META } from '@/lib/categories';
import { activeAt, byRoute, layoutStops, MAP_H, MAP_W, routeSegments, visibleAt, yearsLabel, type MapPlace } from '@/lib/map';
import type { Category } from '@/lib/schema';

export type MapEvent = { slug: string; title: string; dateLabel: string; category: Category; isDance: boolean; placeId: string };

type Props = {
  places: MapPlace[];
  events: MapEvent[];
  land: string;
  graticule: string;
  /** Año más reciente del deslizador. */
  maxYear: number;
};

const STEP_MS = 2200;
const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function setParam(value: string | null) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set('parada', value);
  else url.searchParams.delete('parada');
  window.history.replaceState(window.history.state, '', url);
}

export function JourneyMap(props: Props) {
  const { isAdmin } = useAuth();
  const { ready } = useAdminData();
  const admin = isAdmin && ready;
  const livePlaces = useLive('places');
  const liveEvents = useLive('events');
  const editor = useEditor();

  // El admin ve todo en vivo (borradores incluidos); el público, lo publicado.
  const places = useMemo<MapPlace[]>(
    () => (admin ? livePlaces.map((p) => ({ ...p, slug: p.id })) : props.places).slice().sort(byRoute),
    [admin, livePlaces, props.places],
  );
  const events = useMemo<MapEvent[]>(
    () =>
      admin
        ? liveEvents
            .filter((e) => e.placeId)
            .map((e) => ({
              slug: e.id,
              title: e.title,
              dateLabel: e.dateLabel,
              category: e.category,
              isDance: e.isDance,
              placeId: e.placeId!,
            }))
        : props.events,
    [admin, liveEvents, props.events],
  );

  const stops = useMemo(() => layoutStops(places), [places]);
  const segments = useMemo(() => routeSegments(places, stops), [places, stops]);
  const stopBy = useMemo(() => new Map(stops.map((s) => [s.slug, s])), [stops]);
  const placeBy = useMemo(() => new Map(places.map((p) => [p.slug, p])), [places]);

  const minYear = useMemo(() => Math.min(...places.map((p) => p.yearFrom ?? props.maxYear), props.maxYear), [places, props.maxYear]);
  const [year, setYear] = useState(props.maxYear);

  const search = useSearchParams();
  const [selected, setSelected] = useState<string | null>(() => search.get('parada'));
  const select = useCallback((slug: string | null) => {
    setSelected(slug);
    setParam(slug);
  }, []);
  const place = selected ? placeBy.get(selected) : undefined;

  // ── Recorrer el viaje: parada por parada, en el orden de la ruta ──
  const [walk, setWalk] = useState<{ index: number; playing: boolean } | null>(null);
  const walkYear = useMemo(() => {
    if (!walk) return null;
    return Math.max(...places.slice(0, walk.index + 1).map((p) => p.yearFrom ?? minYear));
  }, [walk, places, minYear]);
  const shownYear = walkYear ?? year;

  const play = () => {
    if (!places.length) return;
    if (prefersReduced()) {
      setWalk(null);
      setYear(props.maxYear);
      return;
    }
    setWalk({ index: 0, playing: true });
    select(places[0].slug);
  };
  const pause = () => setWalk((w) => (w ? { ...w, playing: false } : w));
  const reset = () => {
    setWalk(null);
    setYear(props.maxYear);
    select(null);
  };

  useEffect(() => {
    if (!walk?.playing) return;
    const t = window.setTimeout(() => {
      const next = walk.index + 1;
      if (next >= places.length) {
        setWalk(null);
        setYear(props.maxYear);
        return;
      }
      setWalk({ index: next, playing: true });
      select(places[next].slug);
    }, STEP_MS);
    return () => window.clearTimeout(t);
  }, [walk, places, props.maxYear, select]);

  const reached = useMemo(() => (walk ? new Set(places.slice(0, walk.index + 1).map((p) => p.slug)) : null), [walk, places]);
  const isVisible = useCallback(
    (slug: string) => {
      const p = placeBy.get(slug);
      if (!p) return false;
      return reached ? reached.has(slug) : visibleAt(p, shownYear);
    },
    [placeBy, reached, shownYear],
  );

  // Escape cierra la ficha
  useEffect(() => {
    if (!place) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && select(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [place, select]);

  // En pantallas chicas el mapa se desplaza: llevar la parada elegida a la vista
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    const s = selected ? stopBy.get(selected) : undefined;
    if (!el || !s || el.scrollWidth <= el.clientWidth) return;
    const x = (s.x / MAP_W) * el.scrollWidth - el.clientWidth / 2;
    el.scrollTo({ left: x, behavior: prefersReduced() ? 'auto' : 'smooth' });
  }, [selected, stopBy]);

  const visibleCount = places.filter((p) => isVisible(p.slug)).length;
  const sliderId = useId();
  const caption = walk && place ? place : null;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-[62ch]">
          <h1 className="marker text-5xl sm:text-6xl">Mapa del viaje</h1>
          <p className="mt-3 text-lg leading-relaxed">
            De los pueblos de África Occidental y Central a Buenos Aires: el hilo rojo sigue el relato del sitio, de parada en parada. Movés
            la época y aparecen los lugares de ese momento.
          </p>
        </div>
        {admin && (
          <button type="button" className="btn-ink" onClick={() => editor.open({ kind: 'place' })}>
            + Parada
          </button>
        )}
      </div>

      {/* Controles: recorrido animado y época */}
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          {walk?.playing ? (
            <button type="button" onClick={pause} className="btn-ink">
              Pausar
            </button>
          ) : (
            <button type="button" onClick={walk ? () => setWalk({ ...walk, playing: true }) : play} className="btn-ink">
              {walk ? 'Seguir' : 'Recorrer el viaje'}
            </button>
          )}
          {(walk || year !== props.maxYear) && (
            <button type="button" onClick={reset} className="px-2 font-bold underline underline-offset-4">
              Ver todo
            </button>
          )}
        </div>
        <div className="flex min-w-[16rem] flex-1 items-center gap-3">
          <label htmlFor={sliderId} className="font-bold whitespace-nowrap">
            Época
          </label>
          <input
            id={sliderId}
            type="range"
            min={minYear}
            max={props.maxYear}
            step={1}
            value={shownYear}
            onChange={(e) => {
              const y = Number(e.target.value);
              setWalk(null);
              setYear(y);
              // Si la parada elegida queda fuera de la época, se cierra la ficha
              if (place && !visibleAt(place, y)) select(null);
            }}
            aria-valuetext={`Hasta ${shownYear}: ${visibleCount} paradas`}
            className="map-range min-w-0 flex-1"
          />
          <output htmlFor={sliderId} className="marker tabular w-[4.5ch] text-right text-2xl">
            {shownYear}
          </output>
        </div>
      </div>
      <p aria-live="polite" className="mt-2 min-h-[1.6em] text-[17px] leading-snug">
        {caption ? (
          <span key={caption.slug} className="lineage-caption inline-block">
            <span className="highlight">
              {yearsLabel(caption)} · {caption.name}
            </span>{' '}
            {caption.description}
          </span>
        ) : (
          <span className="text-kraft-900/80">
            {visibleCount === places.length
              ? `${places.length} paradas.`
              : `Hasta ${shownYear}: ${visibleCount} de ${places.length} paradas.`}
          </span>
        )}
      </p>

      <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Mapa */}
        <figure className="lineage-board relative min-w-0 self-start overflow-hidden bg-[#c3a271]">
          <div ref={scroller} className="overflow-x-auto overscroll-x-contain" tabIndex={-1}>
            <svg
              viewBox={`0 0 ${MAP_W} ${MAP_H}`}
              className="block w-full min-w-[680px]"
              role="group"
              aria-label="Mapa del viaje: paradas numeradas unidas por la ruta"
            >
              <defs>
                <filter id="map-paper" x="0" y="0" width="100%" height="100%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
                  <feColorMatrix in="n" type="saturate" values="0" />
                  <feComponentTransfer>
                    <feFuncA type="table" tableValues="0 0.08" />
                  </feComponentTransfer>
                  <feComposite in2="SourceGraphic" operator="in" />
                  <feBlend in="SourceGraphic" mode="multiply" />
                </filter>
              </defs>
              <path
                d={props.graticule}
                fill="none"
                stroke="var(--color-kraft-700)"
                strokeOpacity={0.18}
                strokeWidth={0.8}
                strokeDasharray="2 5"
              />
              <path
                d={props.land}
                fill="var(--color-kraft-100)"
                stroke="var(--color-kraft-900)"
                strokeOpacity={0.7}
                strokeWidth={1.1}
                strokeLinejoin="round"
                filter="url(#map-paper)"
              />

              {/* Ruta */}
              <g fill="none" strokeLinecap="round">
                {segments.map((s) => {
                  const on = isVisible(s.from) && isVisible(s.to);
                  const draft = placeBy.get(s.to)?.status === 'draft';
                  return (
                    <g key={s.id}>
                      <path
                        d={s.d}
                        stroke="rgb(42 29 16 / 0.35)"
                        strokeWidth={4}
                        transform="translate(1.5 2.5)"
                        className="route-seg"
                        pathLength={1}
                        data-on={on || undefined}
                      />
                      <path
                        d={s.d}
                        stroke="var(--color-thread)"
                        strokeWidth={3}
                        strokeOpacity={draft ? 0.5 : 1}
                        className="route-seg"
                        pathLength={1}
                        data-on={on || undefined}
                      />
                    </g>
                  );
                })}
              </g>

              {/* Paradas */}
              {stops.map((s) => {
                const p = placeBy.get(s.slug)!;
                const on = isVisible(s.slug);
                const active = activeAt(p, shownYear);
                const isSel = selected === s.slug;
                const draft = p.status === 'draft';
                const label = `${s.n}. ${p.name}${yearsLabel(p) ? `, ${yearsLabel(p)}` : ''}`;
                const onKey = (e: ReactKeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    select(s.slug);
                  }
                };
                return (
                  <g
                    key={s.slug}
                    className="map-stop"
                    data-on={on || undefined}
                    data-active={active || undefined}
                    data-selected={isSel || undefined}
                    role="button"
                    tabIndex={on ? 0 : -1}
                    aria-hidden={!on || undefined}
                    aria-label={label}
                    aria-pressed={isSel}
                    onClick={() => on && select(s.slug)}
                    onKeyDown={onKey}
                  >
                    {(s.x !== s.ax || s.y !== s.ay) && (
                      <>
                        <line x1={s.ax} y1={s.ay} x2={s.x} y2={s.y} stroke="var(--color-ink)" strokeWidth={1.2} />
                        <circle cx={s.ax} cy={s.ay} r={3} fill="var(--color-ink)" />
                      </>
                    )}
                    <circle cx={s.x} cy={s.y} r={22} fill="transparent" />
                    <circle className="map-stop__ring" cx={s.x} cy={s.y} r={19} fill="none" stroke="var(--color-ink)" strokeWidth={2.5} />
                    <circle
                      className="map-stop__pin"
                      cx={s.x}
                      cy={s.y}
                      r={13}
                      stroke="var(--color-paper)"
                      strokeWidth={2}
                      strokeDasharray={draft ? '4 3' : undefined}
                    />
                    <text x={s.x} y={s.y + 5} textAnchor="middle" className="map-stop__n">
                      {s.n}
                    </text>
                    <text
                      x={s.side === 'right' ? s.x + 20 : s.x - 20}
                      y={s.y + 6}
                      textAnchor={s.side === 'right' ? 'start' : 'end'}
                      className="map-stop__label"
                    >
                      {shortName(p.name)}
                      {admin && !p.verified ? ' ⚠' : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="border-t border-kraft-900/20 bg-kraft-200/70 px-3 py-1.5 text-sm font-bold sm:hidden" aria-hidden>
            Deslizá el mapa hacia los costados →
          </p>
          <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-kraft-900/20 bg-kraft-200/70 px-3 py-2 text-sm">
            <span className="flex items-center gap-1.5">
              <Dot color="var(--color-thread)" /> Parada de esa época
            </span>
            <span className="flex items-center gap-1.5">
              <Dot color="var(--color-graphite)" /> Ya había pasado
            </span>
            <span className="text-kraft-900/80">Coordenadas aproximadas. Costas: Natural Earth.</span>
          </figcaption>
        </figure>

        {/* Ficha de la parada o lista de paradas */}
        <aside aria-label={place ? `Parada: ${place.name}` : 'Paradas'} className="min-w-0">
          {place ? (
            <StopSheet
              key={place.slug}
              place={place}
              n={stopBy.get(place.slug)?.n ?? 0}
              events={events.filter((e) => e.placeId === place.slug)}
              admin={admin}
              onBack={() => select(null)}
              onEdit={() => editor.open({ kind: 'place', id: place.slug })}
            />
          ) : (
            <StopList places={places} stops={stopBy} isVisible={isVisible} events={events} onSelect={select} />
          )}
        </aside>
      </div>
    </div>
  );
}

/** "Nueva Orleans (Congo Square)" → "Nueva Orleans" en el mapa (el nombre completo va en la ficha). */
function shortName(name: string) {
  return name.replace(/\s*\(.*\)\s*$/, '');
}

function Dot({ color }: { color: string }) {
  return <span aria-hidden className="inline-block h-3 w-3 rounded-full border-2 border-paper" style={{ background: color }} />;
}

function StopList({
  places,
  stops,
  isVisible,
  events,
  onSelect,
}: {
  places: MapPlace[];
  stops: Map<string, { n: number }>;
  isVisible: (slug: string) => boolean;
  events: MapEvent[];
  onSelect: (slug: string) => void;
}) {
  return (
    <div className="pinned p-4" style={{ '--tilt': '0.4deg' } as React.CSSProperties}>
      <h2 className="marker text-2xl">Paradas</h2>
      <ol className="mt-3 space-y-1">
        {places.map((p) => {
          const on = isVisible(p.slug);
          const count = events.filter((e) => e.placeId === p.slug).length;
          return (
            <li key={p.slug}>
              <button
                type="button"
                disabled={!on}
                onClick={() => onSelect(p.slug)}
                className="group flex w-full items-baseline gap-3 rounded px-2 py-1.5 text-left transition-colors duration-150 hover:bg-kraft-100 disabled:opacity-45 disabled:hover:bg-transparent"
              >
                <span className="marker tabular w-6 shrink-0 text-right text-lg text-thread">{stops.get(p.slug)?.n}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-bold group-enabled:group-hover:underline">{p.name}</span>
                  <span className="block text-sm text-kraft-900/80">
                    {[yearsLabel(p), count ? `${count} ${count === 1 ? 'tarjeta' : 'tarjetas'}` : null].filter(Boolean).join(' · ')}
                    {!on && ' · todavía no'}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function StopSheet({
  place,
  n,
  events,
  admin,
  onBack,
  onEdit,
}: {
  place: MapPlace;
  n: number;
  events: MapEvent[];
  admin: boolean;
  onBack: () => void;
  onEdit: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="pinned lineage-sheet p-5" style={{ '--tilt': '-0.4deg' } as React.CSSProperties}>
      <button type="button" onClick={onBack} className="font-bold underline underline-offset-4">
        ← Todas las paradas
      </button>
      <p className="marker mt-4 text-lg text-thread">Parada {n}</p>
      <h2 ref={heading} tabIndex={-1} className="marker text-3xl leading-tight outline-none">
        {place.name}
      </h2>
      {yearsLabel(place) && <p className="tabular mt-1 font-bold">{yearsLabel(place)}</p>}
      {admin && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {place.status === 'draft' && <span className="rounded bg-ink px-2 py-0.5 font-bold text-paper">Borrador</span>}
          {!place.verified && <span className="rounded border-2 border-ink px-2 py-0.5 font-bold">⚠ A verificar</span>}
          <button type="button" onClick={onEdit} className="rounded border-2 border-ink bg-paper px-2.5 py-1 font-bold hover:bg-kraft-100">
            ✎ Editar parada
          </button>
        </div>
      )}
      {place.description && <p className="mt-4 text-[17px] leading-relaxed">{place.description}</p>}

      <h3 className="marker mt-6 text-xl">En el tablero</h3>
      {events.length ? (
        <ul className="mt-2 space-y-2">
          {events.map((e) => (
            <li key={e.slug} className="flex items-baseline gap-2">
              <span aria-hidden className={`mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${CATEGORY_META[e.category].dot}`} />
              <span>
                <Link href={`/evento/${e.slug}`} className="font-bold underline decoration-2 underline-offset-4 hover:decoration-thread">
                  {e.title}
                </Link>
                {e.dateLabel && <span className="tabular block text-sm text-kraft-900/80">{e.dateLabel}</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-kraft-900/80">Todavía no hay tarjetas vinculadas a esta parada.</p>
      )}
    </div>
  );
}
