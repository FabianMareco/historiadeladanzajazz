'use client';

import dynamic from 'next/dynamic';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useEditor } from '@/components/admin/EditorHost';
import { Link } from '@/i18n/navigation';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useStateFromUrl } from '@/lib/hooks/useUrlParam';
import { ancestry, layoutLineage, lifeDates, LINEAGE_META, validEdges, type GraphEdge, type GraphPerson } from '@/lib/lineage';
import type { CameraTarget, Trace } from './LineageGraph';
import type { SheetEvent, SheetNote } from './PersonSheet';

// La ficha (con su intérprete de Markdown) se carga recién al elegir a alguien
const PersonSheet = dynamic(() => import('./PersonSheet').then((m) => m.PersonSheet));

function GraphLoading() {
  return (
    <div className="grid h-full place-items-center">
      <p className="marker animate-pulse text-xl text-kraft-700">Armando el árbol…</p>
    </div>
  );
}

const LineageGraph = dynamic(() => import('./LineageGraph'), { ssr: false, loading: GraphLoading });

/**
 * El árbol (React Flow) es lo más pesado de la página: se monta cuando su recuadro está
 * por entrar en pantalla (en el celular queda debajo del texto) y con prioridad baja
 * (useDeferredValue), para que la página responda mientras se dibuja.
 */
function useGraphReady() {
  // Ref con estado: el recuadro aparece y desaparece al cambiar entre árbol y lista
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el || near) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '300px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [el, near]);
  return [setEl, useDeferredValue(near)] as const;
}

export type LineageEvent = SheetEvent & { personIds: string[] };
export type LineageNote = SheetNote & { personId: string; private?: boolean };

type Props = {
  people: GraphPerson[];
  edges: GraphEdge[];
  events: LineageEvent[];
  notes: LineageNote[];
  /** Desde quién arranca "Ver mi linaje" por defecto. */
  defaultStart: string;
};

const STEP_MS = 1900;
const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function setParam(key: string, value: string | null) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  window.history.replaceState(window.history.state, '', url);
}

export function LineageView(props: Props) {
  const { isAdmin } = useAuth();
  const { ready } = useAdminData();
  const admin = isAdmin && ready;
  const livePeople = useLive('people');
  const liveEdges = useLive('lineage');
  const liveEvents = useLive('events');
  const liveNotes = useLive('notes');

  // El admin ve todo (también borradores); el público, lo publicado que llega del servidor.
  const people = useMemo<GraphPerson[]>(
    () =>
      admin
        ? livePeople
            .filter((p) => !p.deletedAt)
            .map((p) => ({
              ...p,
              slug: p.id,
              photoUrl: p.photo?.url ?? null,
              photoAlt: p.photo?.alt,
            }))
        : props.people,
    [admin, livePeople, props.people],
  );
  const edges = useMemo<GraphEdge[]>(
    () => validEdges(people, admin ? liveEdges.filter((e) => !e.deletedAt) : props.edges),
    [admin, liveEdges, props.edges, people],
  );
  const events = useMemo<LineageEvent[]>(
    () =>
      admin
        ? liveEvents
            .filter((e) => !e.deletedAt)
            .map((e) => ({
              slug: e.id,
              title: e.title,
              dateLabel: e.dateLabel,
              category: e.category,
              isDance: e.isDance,
              personIds: e.personIds,
            }))
        : props.events,
    [admin, liveEvents, props.events],
  );
  const notes = useMemo<LineageNote[]>(
    () =>
      admin
        ? liveNotes
            .filter((n) => n.personId && !n.deletedAt)
            .map((n) => ({
              id: n.id,
              body: n.body,
              personId: n.personId!,
              private: n.visibility === 'private',
            }))
        : props.notes,
    [admin, liveNotes, props.notes],
  );

  const names = useMemo(() => new Map(people.map((p) => [p.slug, p.name])), [people]);
  // Estado propio (la URL se actualiza para poder compartir el link, ej. ?persona=jack-cole).
  const [boardRef, graphReady] = useGraphReady();
  const [selected, setSelected] = useStateFromUrl<string | null>('persona', (v) => v, null);
  const [view, setView] = useStateFromUrl<'arbol' | 'lista'>('vista', (v) => (v === 'lista' ? 'lista' : 'arbol'), 'arbol');
  const selectedPerson = selected ? people.find((p) => p.slug === selected) : undefined;

  const [camera, setCamera] = useState<CameraTarget>(null);
  const cameraKey = useRef(0);
  const look = useCallback((ids: string[] | 'all', maxZoom?: number) => setCamera({ ids, key: ++cameraKey.current, maxZoom }), []);

  const select = useCallback(
    (slug: string | null, opts?: { focus?: boolean }) => {
      setSelected(slug);
      setParam('persona', slug);
      if (slug && opts?.focus) look([slug], 1.1);
    },
    [look, setSelected],
  );

  // ── Ver mi linaje ──────────────────────────────
  const connected = useMemo(() => {
    const ids = new Set(edges.flatMap((e) => [e.from, e.to]));
    return people.filter((p) => ids.has(p.slug) && p.kind === 'persona').sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [people, edges]);
  const [start, setStart] = useState(props.defaultStart);
  const [walk, setWalk] = useState<{
    steps: ReturnType<typeof ancestry>;
    index: number;
    playing: boolean;
  } | null>(null);

  const play = () => {
    const steps = ancestry(start, people, edges);
    if (!steps.length) return;
    select(null);
    if (prefersReduced()) {
      setWalk({ steps, index: steps.length - 1, playing: false });
      look(
        steps.flatMap((s) => s.ids),
        1,
      );
    } else {
      setWalk({ steps, index: 0, playing: true });
      look([start], 1.2);
    }
  };
  const stop = () => setWalk((w) => (w ? { ...w, playing: false } : w));
  const reset = () => {
    setWalk(null);
    look('all');
  };

  useEffect(() => {
    if (!walk?.playing) return;
    const t = window.setTimeout(() => {
      const next = walk.index + 1;
      if (next >= walk.steps.length) {
        setWalk({ ...walk, playing: false });
        look(
          walk.steps.flatMap((s) => s.ids),
          1,
        );
        return;
      }
      setWalk({ ...walk, index: next });
      look([...walk.steps[next].ids, ...walk.steps[next - 1].ids], 1.15);
    }, STEP_MS);
    return () => window.clearTimeout(t);
  }, [walk, look]);

  const trace = useMemo<Trace>(() => {
    if (!walk) return null;
    const shown = walk.steps.slice(0, walk.index + 1);
    return {
      ids: new Set(shown.flatMap((s) => s.ids)),
      edgeIds: new Set(shown.flatMap((s) => s.edgeIds)),
      current: walk.steps[walk.index].ids,
    };
  }, [walk]);
  const done = walk && !walk.playing && walk.index === walk.steps.length - 1;
  const caption = walk ? (done ? null : walk.steps[walk.index].sentences) : null;

  const initialIds = useMemo(() => people.filter((p) => p.branch === 'principal').map((p) => p.slug), [people]);

  // Cerrar la ficha con Escape
  useEffect(() => {
    if (!selectedPerson) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && select(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPerson, select]);

  const sheetHeading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selectedPerson) sheetHeading.current?.querySelector('h2')?.focus();
  }, [selectedPerson]);

  return (
    <div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 pt-8 sm:px-6">
        <div className="max-w-[62ch]">
          <h1 className="marker text-5xl sm:text-6xl">Linaje</h1>
          <p className="mt-3 text-lg leading-relaxed">
            De maestras y maestros a alumnas y alumnos: el hilo rojo une Denishawn con las aulas de Buenos Aires. Tocá una tarjeta para ver
            su ficha.
          </p>
        </div>
        <div role="group" aria-label="Forma de ver el linaje" className="flex overflow-hidden rounded border-2 border-ink">
          {(['arbol', 'lista'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => {
                setView(v);
                setParam('vista', v === 'lista' ? 'lista' : null);
              }}
              className="px-4 py-2 font-bold transition-colors duration-150 aria-pressed:bg-ink aria-pressed:text-paper hover:bg-kraft-100 aria-pressed:hover:bg-ink"
            >
              {v === 'arbol' ? 'Árbol' : 'Lista'}
            </button>
          ))}
        </div>
      </div>

      <Legend />

      {view === 'arbol' ? (
        <div className="relative mx-auto mt-4 max-w-[1600px] px-2 sm:px-4">
          {/* Ver mi linaje */}
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-2">
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <label htmlFor="linaje-desde" className="basis-full font-bold whitespace-nowrap sm:basis-auto">
                Ver el linaje de
              </label>
              <select
                id="linaje-desde"
                value={start}
                onChange={(e) => {
                  setStart(e.target.value);
                  setWalk(null);
                }}
                className="min-w-0 flex-1 rounded border-2 border-ink bg-paper px-2 py-1.5 sm:flex-none"
              >
                {connected.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
              {walk?.playing ? (
                <button type="button" onClick={stop} className="btn-ink">
                  Pausar
                </button>
              ) : (
                <button type="button" onClick={play} className="btn-ink">
                  {walk ? 'De nuevo' : 'Ver mi linaje'}
                </button>
              )}
              {walk && !walk.playing && (
                <button type="button" onClick={reset} className="px-2 font-bold underline underline-offset-4">
                  Ver todo
                </button>
              )}
            </div>
            <div aria-live="polite" className="min-w-0 flex-1 text-[17px] leading-snug">
              {caption?.map((s) => (
                <p key={s} className="lineage-caption">
                  <span className="highlight">{s}</span>
                </p>
              ))}
              {done && (
                <p className="lineage-caption">
                  <strong>{names.get(start)}</strong> llega hasta las raíces en {walk.steps.length - 1}{' '}
                  {walk.steps.length - 1 === 1 ? 'paso' : 'pasos'}.
                </p>
              )}
            </div>
          </div>
          <div ref={boardRef} className="lineage-board relative h-[72svh] min-h-[520px] overflow-hidden">
            {graphReady ? (
              <LineageGraph
                people={people}
                edges={edges}
                admin={admin}
                selected={selected}
                onSelect={(slug) => select(slug)}
                trace={trace}
                camera={camera}
                initialIds={initialIds}
              />
            ) : (
              <GraphLoading />
            )}

            {selectedPerson && (
              <aside
                aria-label={`Ficha de ${selectedPerson.name}`}
                className="lineage-sheet fixed inset-x-0 bottom-0 z-40 max-h-[78svh] overflow-y-auto bg-paper p-5 shadow-[0_-10px_30px_-10px_rgb(42_29_16/0.5)] lg:absolute lg:inset-x-auto lg:top-4 lg:right-4 lg:bottom-4 lg:z-10 lg:max-h-none lg:w-[26rem]"
              >
                <button
                  type="button"
                  onClick={() => select(null)}
                  className="float-right -mt-1 -mr-1 grid h-10 w-10 place-items-center rounded-full text-2xl leading-none hover:bg-kraft-100"
                  aria-label="Cerrar ficha"
                >
                  ×
                </button>
                <div ref={sheetHeading} className="[&_h2]:outline-none">
                  <Sheet
                    person={selectedPerson}
                    edges={edges}
                    names={names}
                    events={events}
                    notes={notes}
                    admin={admin}
                    onPerson={(slug) => select(slug, { focus: true })}
                  />
                </div>
              </aside>
            )}
          </div>
        </div>
      ) : (
        <LineageList people={people} edges={edges} names={names} />
      )}
    </div>
  );
}

function Sheet({
  person,
  edges,
  names,
  events,
  notes,
  admin,
  onPerson,
}: {
  person: GraphPerson;
  edges: GraphEdge[];
  names: Map<string, string>;
  events: LineageEvent[];
  notes: LineageNote[];
  admin: boolean;
  onPerson: (slug: string) => void;
}) {
  const editor = useEditor();
  const btn = 'rounded border-2 border-ink bg-paper px-2.5 py-1 text-sm font-bold hover:bg-kraft-100';
  return (
    <>
      <PersonSheet
        person={person}
        edges={edges.filter((e) => e.from === person.slug || e.to === person.slug)}
        names={names}
        events={events.filter((e) => e.personIds.includes(person.slug))}
        notes={notes
          .filter((n) => n.personId === person.slug)
          .map((n) => ({
            id: n.id,
            body: n.private ? `**Nota privada.** ${n.body}` : n.body,
          }))}
        headingId={`ficha-${person.slug}`}
        admin={admin}
        personLink={(slug, name) => (
          <button
            type="button"
            className="text-left font-bold underline decoration-2 underline-offset-4 hover:decoration-thread"
            onClick={() => onPerson(slug)}
          >
            {name}
          </button>
        )}
        eventLink={(e) => (
          <Link href={`/evento/${e.slug}`} className="font-bold underline decoration-2 underline-offset-4 hover:decoration-thread">
            {e.title}
          </Link>
        )}
        tools={
          <>
            {admin && (
              <div className="flex flex-wrap gap-2" aria-label="Herramientas de administración">
                <button type="button" className={btn} onClick={() => editor.open({ kind: 'person', id: person.slug })}>
                  ✎ Editar
                </button>
                <button type="button" className={btn} onClick={() => editor.open({ kind: 'relation', from: person.slug })}>
                  + Relación
                </button>
                <button type="button" className={btn} onClick={() => editor.open({ kind: 'note', personId: person.slug })}>
                  + Nota
                </button>
              </div>
            )}
          </>
        }
      />
      {person.status !== 'draft' && (
        <p className="mt-8 border-t border-kraft-500/40 pt-4">
          <Link href={`/persona/${person.slug}`} className="font-bold underline underline-offset-4">
            Abrir la ficha en una página
          </Link>
        </p>
      )}
    </>
  );
}

/** Referencias de los hilos, dibujadas igual que en el árbol. */
function Legend() {
  const item = 'flex items-center gap-2';
  const line = (props: { stroke: string; width: number; dash?: string; double?: boolean; arrow?: boolean }) => (
    <svg aria-hidden viewBox="0 0 44 12" className="h-3 w-11 shrink-0">
      {props.double && <path d="M2 6 H42" stroke={props.stroke} strokeWidth={props.width + 4} />}
      <path
        d="M2 6 H38"
        stroke={props.double ? 'var(--color-kraft-300)' : props.stroke}
        strokeWidth={props.double ? props.width - 0.5 : props.width}
        strokeDasharray={props.dash}
        strokeLinecap="round"
      />
      {props.arrow && <path d="M36 1.5 L43 6 L36 10.5 Z" fill={props.stroke} />}
    </svg>
  );
  return (
    <ul
      aria-label="Referencias"
      className="mx-auto mt-5 grid max-w-7xl grid-cols-2 gap-x-4 gap-y-1.5 px-4 text-sm sm:flex sm:flex-wrap sm:gap-x-6 sm:px-6 sm:text-[15px]"
    >
      <li className={item}>{line({ stroke: 'var(--color-thread)', width: 3, arrow: true })} Línea principal</li>
      <li className={item}>
        {line({ stroke: 'var(--color-graphite)', width: 2, arrow: true })} {LINEAGE_META.alumno_de.label}
      </li>
      <li className={item}>
        {line({
          stroke: 'var(--color-graphite)',
          width: 2,
          dash: '2 6',
          arrow: true,
        })}{' '}
        {LINEAGE_META.influencia.label}
      </li>
      <li className={item}>{line({ stroke: 'var(--color-graphite)', width: 2, double: true })} colegas / contemporáneos</li>
      <li className={item}>
        {line({ stroke: 'var(--color-graphite)', width: 1.5, dash: '1 4' })} {LINEAGE_META.institucion.label}
      </li>
    </ul>
  );
}

/** Vista accesible y liviana: el mismo linaje como lista, generación por generación. */
function LineageList({ people, edges, names }: { people: GraphPerson[]; edges: GraphEdge[]; names: Map<string, string> }) {
  const layout = useMemo(() => layoutLineage(people, edges), [people, edges]);
  const ordered = useMemo(
    () =>
      people
        .filter((p) => !layout.loose.includes(p.slug))
        .sort(
          (a, b) =>
            (layout.ranks.get(a.slug) ?? 0) - (layout.ranks.get(b.slug) ?? 0) ||
            (layout.positions.get(a.slug)?.x ?? 0) - (layout.positions.get(b.slug)?.x ?? 0),
        ),
    [people, layout],
  );
  const loose = people.filter((p) => layout.loose.includes(p.slug));
  const describe = (slug: string) => {
    const parts: string[] = [];
    for (const e of edges) {
      if (e.from === slug) parts.push(`${LINEAGE_META[e.type].label} ${names.get(e.to)}`);
      else if (e.to === slug && e.type === 'colega') parts.push(`${LINEAGE_META.colega.label} ${names.get(e.from)}`);
    }
    return parts.join('; ');
  };
  const row = (p: GraphPerson) => (
    <li key={p.slug} className="border-b border-kraft-500/40 py-3">
      <Link href={`/persona/${p.slug}`} className="text-lg font-bold underline decoration-2 underline-offset-4">
        {p.name}
      </Link>
      {lifeDates(p) && <span className="tabular ml-2 text-kraft-900">{lifeDates(p)}</span>}
      {describe(p.slug) && <p className="mt-0.5">{describe(p.slug)}.</p>}
    </li>
  );
  return (
    <div className="pinned mx-auto mt-6 max-w-3xl p-6 sm:p-8 [--tilt:0.3deg]">
      <h2 className="marker text-2xl">De las raíces al presente</h2>
      <ol className="mt-3">{ordered.map(row)}</ol>
      {loose.length > 0 && (
        <>
          <h2 className="marker mt-8 text-2xl">Relaciones a completar</h2>
          <ul className="mt-3">{loose.map(row)}</ul>
        </>
      )}
    </div>
  );
}
