'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useEditor } from '@/components/admin/EditorHost';
import { Link } from '@/i18n/navigation';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { useAuth } from '@/lib/auth/AuthProvider';
import type { Page } from '@/lib/schema';
import { ROOTS_BODY_CLASS } from './classes';
import { RootsScene } from './RootsScene';

type Section = Page['sections'][number];

// El público recibe el texto ya convertido en el servidor; el intérprete de Markdown
// sólo se descarga para ver en vivo lo que edita un admin.
const Markdown = dynamic(() => import('@/components/ui/Markdown').then((m) => m.Markdown));


/** Relato de Raíces: el texto avanza y la ilustración fija cambia con cada sección. */
export function RootsStory({
  page,
  rendered,
}: {
  page: Pick<Page, 'slug' | 'title' | 'sections'> | null;
  /** Texto de cada sección ya convertido en el servidor (por id de sección). */
  rendered: Record<string, ReactNode>;
}) {
  const { isAdmin } = useAuth();
  const { ready } = useAdminData();
  const livePages = useLive('pages');
  const editor = useEditor();
  const admin = isAdmin && ready;
  const live = admin ? livePages.find((p) => p.id === 'raices') : undefined;
  const sections: Section[] = useMemo(() => (live ?? page)?.sections ?? [], [live, page]);

  const [active, setActive] = useState(sections[0]?.id ?? 'muchos-pueblos');
  const refs = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (hit) setActive((hit.target as HTMLElement).dataset.section!);
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: [0, 0.25, 0.5] },
    );
    refs.current.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  const index = Math.max(
    0,
    sections.findIndex((s) => s.id === active),
  );

  return (
    <div>
      <header className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <h1 className="marker text-6xl sm:text-7xl">Raíces</h1>
        <p className="mt-4 max-w-[60ch] text-xl leading-relaxed">
          La danza jazz empieza a gestarse con la trata transatlántica de personas esclavizadas. Esta es la tesis del sitio, contada de a
          poco.
        </p>
        {admin && (
          <button type="button" className="btn-ink mt-5" onClick={() => editor.open({ kind: 'page', id: 'raices' })}>
            ✎ Editar el texto
          </button>
        )}
      </header>

      <div className="mx-auto mt-6 grid max-w-7xl gap-x-12 px-4 sm:px-6 lg:mt-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        {/* Ilustración fija: arriba en el celular, a la derecha en pantallas grandes */}
        <div className="sticky top-[60px] z-10 -mx-4 h-28 border-b-2 border-kraft-900/15 bg-kraft-300/95 px-4 py-2 backdrop-blur-sm sm:-mx-6 sm:h-48 lg:order-2 lg:mx-0 lg:h-[calc(100svh-6rem)] lg:border-0 lg:bg-transparent lg:px-0 lg:py-10 lg:backdrop-blur-none">
          <div className="flex h-full items-center gap-4 lg:flex-col lg:justify-center">
            <div className="aspect-square h-full lg:h-auto lg:w-full lg:max-w-[30rem]">
              <RootsScene active={active} />
            </div>
            <p className="marker min-w-0 text-lg leading-tight lg:text-center lg:text-2xl" aria-hidden>
              <span className="tabular text-thread">{String(index + 1).padStart(2, '0')}</span>
              <span className="text-kraft-700"> / {String(sections.length).padStart(2, '0')}</span>
              <span className="block text-ink lg:mt-1">{sections[index]?.title}</span>
            </p>
          </div>
        </div>

        <div className="lg:order-1">
          {sections.map((s, i) => (
            <section
              key={s.id}
              ref={(el) => {
                if (el) refs.current.set(s.id, el);
                else refs.current.delete(s.id);
              }}
              data-section={s.id}
              data-active={active === s.id || undefined}
              aria-labelledby={`raices-${s.id}`}
              className="roots-section flex min-h-[78svh] flex-col justify-center py-14 first-of-type:justify-start first-of-type:pt-8 lg:min-h-[92svh] lg:first-of-type:pt-16"
            >
              <p className="marker tabular text-2xl text-thread">{String(i + 1).padStart(2, '0')}</p>
              <h2 id={`raices-${s.id}`} className="marker mt-1 text-4xl leading-tight sm:text-5xl">
                {s.title}
              </h2>
              {!live && rendered[s.id] ? rendered[s.id] : <Markdown className={ROOTS_BODY_CLASS}>{s.body}</Markdown>}
            </section>
          ))}

          <section aria-labelledby="raices-seguir" className="pb-24">
            <h2 id="raices-seguir" className="marker text-3xl">
              Seguir el hilo
            </h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              <li>
                <Link href="/tablero" className="btn-ink">
                  Recorrer el tablero
                </Link>
              </li>
              <li>
                <Link href="/mapa" className="btn-ink">
                  Ver el mapa del viaje
                </Link>
              </li>
              <li>
                <Link href="/linaje" className="btn-ink">
                  Ver el linaje
                </Link>
              </li>
            </ul>
            <p className="mt-6 max-w-[60ch] text-[17px]">
              Fuente principal: Stearns, M. y Stearns, J., <cite>Jazz Dance: The Story of American Vernacular Dance</cite> (1968). Los
              recuadros punteados marcan citas que se completan con el libro.{' '}
              <Link href="/bibliografia" className="font-bold underline underline-offset-4">
                Bibliografía completa
              </Link>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
