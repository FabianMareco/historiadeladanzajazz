import { Link } from '@/i18n/navigation';
import { CATEGORY_META } from '@/lib/categories';
import { lifeDates } from '@/lib/lineage';
import type { EventDetailData } from '@/lib/content';
import type { MediaItem } from '@/lib/schema';
import { Markdown } from '@/components/ui/Markdown';
import { VideoEmbed } from './VideoEmbed';

const isVideo = (m: MediaItem) => ['youtube', 'vimeo', 'drive', 'video'].includes(m.type);
const isMaterial = (m: MediaItem) => m.type === 'pdf' || m.kind === 'material';

export function EventDetail({ data, titleId }: { data: EventDetailData; titleId: string }) {
  const { event, sources, people, place, notes } = data;
  const images = event.media.filter((m) => m.type === 'image' && !isMaterial(m));
  const videos = event.media.filter(isVideo);
  const materials = event.media.filter(isMaterial);
  const links = event.media.filter((m) => m.type === 'link' && !isMaterial(m));
  const isStyle = event.category === 'estilo';

  return (
    <article>
      <p className="text-base font-bold text-kraft-900">{event.dateLabel || event.year}</p>
      <h1 id={titleId} className="marker mt-1 text-3xl sm:text-4xl">
        <span className={isStyle ? 'highlight' : undefined}>{event.title}</span>
      </h1>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Categorías">
        {[event.category, ...event.extraCategories].map((c) => (
          <li key={c} className={`rounded-sm px-2 py-0.5 text-sm font-bold ${CATEGORY_META[c].className}`}>
            {CATEGORY_META[c].label}
          </li>
        ))}
      </ul>

      {event.summary && <p className="mt-5 text-lg font-bold leading-snug">{event.summary}</p>}

      {images.length > 0 && (
        <section aria-label="Fotos" className="mt-6 grid gap-4 sm:grid-cols-2">
          {images.map((m) => (
            <figure key={m.id} className="pinned bg-paper p-2 pb-3" style={{ '--tilt': '0deg' } as React.CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element -- imágenes de Storage con tamaño desconocido */}
              <img src={m.url} alt={m.alt ?? ''} loading="lazy" className="w-full" />
              <figcaption className="mt-2 text-sm">
                {m.caption} {m.credit && <span className="text-kraft-900">· {m.credit}</span>}
              </figcaption>
            </figure>
          ))}
        </section>
      )}

      {event.body && <Markdown className="mt-6 text-[17px] leading-relaxed">{event.body}</Markdown>}

      {videos.length > 0 && (
        <section aria-labelledby={`${titleId}-videos`} className="mt-8">
          <h2 id={`${titleId}-videos`} className="marker mb-3 text-xl">
            Videos
          </h2>
          <div className="space-y-5">
            {videos.map((m) => (
              <figure key={m.id}>
                <VideoEmbed item={m} />
                {(m.caption || m.credit) && (
                  <figcaption className="mt-1.5 text-sm">
                    {m.caption} {m.credit && <span className="text-kraft-900">· {m.credit}</span>}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>
      )}

      {(people.length > 0 || place) && (
        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          {people.length > 0 && (
            <div>
              <h2 className="marker mb-2 text-xl">Personas</h2>
              <ul className="flex flex-wrap gap-2">
                {people.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/persona/${p.slug}`}
                      className="inline-block rounded border-2 border-ink/15 bg-paper px-2.5 py-1 text-sm font-bold transition-colors duration-150 hover:border-ink"
                    >
                      {p.name}
                      {lifeDates(p) && <span className="tabular font-normal"> {lifeDates(p)}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {place && (
            <div>
              <h2 className="marker mb-2 text-xl">Lugar</h2>
              <p>
                <Link href="/mapa" className="font-bold underline underline-offset-2">
                  {place.name}
                </Link>
              </p>
            </div>
          )}
        </section>
      )}

      {notes.length > 0 && (
        <section className="mt-8">
          <h2 className="marker mb-3 text-xl">Notas</h2>
          <ul className="space-y-3">
            {notes.map((n) => (
              <li key={n.id} className="border-l-4 border-highlight-lilac bg-paper/70 p-3">
                <Markdown>{n.body}</Markdown>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(materials.length > 0 || links.length > 0) && (
        <section className="mt-8">
          <h2 className="marker mb-3 text-xl">Materiales</h2>
          <ul className="space-y-2">
            {[...materials, ...links].map((m) => (
              <li key={m.id}>
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline underline-offset-2"
                  {...(m.type === 'pdf' ? { download: true } : {})}
                >
                  {m.type === 'pdf' ? '📄 ' : '🔗 '}
                  {m.caption || m.url}
                </a>
                {m.credit && <span className="text-sm"> · {m.credit}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {sources.length > 0 && (
        <section className="mt-8 border-t-2 border-dashed border-kraft-500 pt-4">
          <h2 className="marker mb-3 text-xl">Fuentes</h2>
          <ul className="space-y-2 text-[15px]">
            {sources.map((s) => (
              <li key={s.slug} className="pl-6 -indent-6">
                <Markdown>{s.apa}</Markdown>
                <span className="flex flex-wrap gap-x-4">
                  {s.url && (
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">
                      Ver fuente ↗
                    </a>
                  )}
                  <Link href={`/bibliografia#${s.slug}`} className="underline">
                    En la bibliografía
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
