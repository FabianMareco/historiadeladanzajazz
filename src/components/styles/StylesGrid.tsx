'use client';

import type { CSSProperties } from 'react';
import { useMemo } from 'react';
import { useEditor } from '@/components/admin/EditorHost';
import { VideoEmbed } from '@/components/event/VideoEmbed';
import { Link } from '@/i18n/navigation';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { useAuth } from '@/lib/auth/AuthProvider';
import type { Style } from '@/lib/schema';
import { tiltFor } from '@/lib/tilt';

export type StyleRef = { slug: string; name: string };
export type StyleEventRef = { slug: string; title: string; dateLabel: string };

type Props = {
  styles: Style[];
  people: StyleRef[];
  events: StyleEventRef[];
};

/** Grilla de fichas de estilos. El admin ve todo en vivo (borradores incluidos). */
export function StylesGrid(props: Props) {
  const { isAdmin } = useAuth();
  const { ready } = useAdminData();
  const admin = isAdmin && ready;
  const liveStyles = useLive('styles');
  const livePeople = useLive('people');
  const liveEvents = useLive('events');
  const editor = useEditor();

  const styles = useMemo(
    () => (admin ? [...liveStyles].sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug)) : props.styles),
    [admin, liveStyles, props.styles],
  );
  const people = useMemo(
    () => new Map((admin ? livePeople.map((p) => ({ slug: p.id, name: p.name })) : props.people).map((p) => [p.slug, p.name])),
    [admin, livePeople, props.people],
  );
  const events = useMemo(
    () =>
      new Map(
        (admin ? liveEvents.map((e) => ({ slug: e.id, title: e.title, dateLabel: e.dateLabel })) : props.events).map((e) => [e.slug, e]),
      ),
    [admin, liveEvents, props.events],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 pb-20 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-[62ch]">
          <h1 className="marker text-5xl sm:text-6xl">Estilos del jazz</h1>
          <p className="mt-3 text-lg leading-relaxed">
            Del baile social de las comunidades afroamericanas al escenario, la clase y la mezcla con otras danzas. Cada ficha reúne sus
            rasgos, sus referentes y las tarjetas del tablero.
          </p>
        </div>
        {admin && (
          <button type="button" className="btn-ink" onClick={() => editor.open({ kind: 'style' })}>
            + Estilo
          </button>
        )}
      </div>

      <ol className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
        {styles.map((s, i) => {
          const refs = s.personIds.filter((id) => people.has(id));
          const evs = s.eventIds.map((id) => events.get(id)).filter((e): e is StyleEventRef => !!e);
          const videos = s.media.filter((m) => m.type !== 'image');
          return (
            <li key={s.slug} className="flex">
              <article
                aria-labelledby={`estilo-${s.slug}`}
                className={`pinned style-card flex w-full flex-col p-6 ${s.status === 'draft' ? 'lineage-card--draft' : ''}`}
                style={{ '--tilt': `${tiltFor(s.slug, 1.2)}deg` } as CSSProperties}
              >
                <p className="marker tabular text-lg text-kraft-700">{String(i + 1).padStart(2, '0')}</p>
                <h2 id={`estilo-${s.slug}`} className="marker text-3xl leading-tight">
                  <span className="highlight">{s.name}</span>
                </h2>
                {admin && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    {s.status === 'draft' && <span className="rounded bg-ink px-2 py-0.5 font-bold text-paper">Borrador</span>}
                    {!s.verified && <span className="rounded border-2 border-ink px-2 py-0.5 font-bold">⚠ A verificar</span>}
                    <button
                      type="button"
                      onClick={() => editor.open({ kind: 'style', id: s.slug })}
                      className="rounded border-2 border-ink bg-paper px-2.5 py-0.5 font-bold hover:bg-kraft-100"
                    >
                      ✎ Editar
                    </button>
                  </div>
                )}
                {s.summary && <p className="mt-3 text-[17px] leading-relaxed">{s.summary}</p>}

                {s.traits.length > 0 && (
                  <>
                    <h3 className="marker mt-5 text-lg">Características</h3>
                    <ul className="mt-1.5 space-y-1">
                      {s.traits.map((t) => (
                        <li key={t} className="flex gap-2">
                          <span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-thread" />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {refs.length > 0 && (
                  <>
                    <h3 className="marker mt-5 text-lg">Referentes</h3>
                    <p className="mt-1 leading-relaxed">
                      {refs.map((id, k) => (
                        <span key={id}>
                          <Link
                            href={`/persona/${id}`}
                            className="font-bold underline decoration-2 underline-offset-4 hover:decoration-thread"
                          >
                            {people.get(id)}
                          </Link>
                          {k < refs.length - 1 ? ', ' : ''}
                        </span>
                      ))}
                    </p>
                  </>
                )}

                {evs.length > 0 && (
                  <>
                    <h3 className="marker mt-5 text-lg">En el tablero</h3>
                    <ul className="mt-1 space-y-1">
                      {evs.map((e) => (
                        <li key={e.slug}>
                          <Link href={`/evento/${e.slug}`} className="underline decoration-1 underline-offset-4 hover:decoration-thread">
                            {e.title}
                          </Link>
                          {e.dateLabel && <span className="tabular text-sm text-kraft-900/80"> · {e.dateLabel}</span>}
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                <div className="mt-auto pt-5">
                  {videos.length > 0 ? (
                    <div className="space-y-3">
                      {videos.map((m) => (
                        <figure key={m.id}>
                          <VideoEmbed item={m} />
                          {m.caption && <figcaption className="mt-1 text-sm">{m.caption}</figcaption>}
                        </figure>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded border-2 border-dashed border-kraft-500/60 px-3 py-2 text-sm text-kraft-900/80">
                      Videos: próximamente.
                    </p>
                  )}
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
