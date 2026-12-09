import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AdminEventTools } from '@/components/admin/AdminEventTools';
import { DraftPreview } from '@/components/admin/DraftPreview';
import { EventDetail } from '@/components/event/EventDetail';
import { EventNav } from '@/components/event/EventNav';
import { Link } from '@/i18n/navigation';
import { getEventBySlug, getPublicContent } from '@/lib/content';
import { alternates } from '@/lib/seo';
import { getTranslations } from 'next-intl/server';

export async function generateStaticParams() {
  const { events } = await getPublicContent();
  return events.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/evento/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params;
  const data = await getEventBySlug(slug, locale);
  if (!data) return { title: (await getTranslations({ locale, namespace: 'Meta' }))('eventNotFound'), robots: { index: false } };
  const { event } = data;
  const description = event.summary || `${event.dateLabel} · Historia de la Danza Jazz`;
  return {
    title: event.title,
    description,
    alternates: alternates(`/evento/${event.slug}`, locale),
    openGraph: { type: 'article', title: event.title, description },
  };
}

async function EventPageContent({ params }: { params: PageProps<'/[locale]/evento/[slug]'>['params'] }) {
  const { locale, slug } = await params;
  const data = await getEventBySlug(slug, locale);
  if (!data) {
    // No publicada o inexistente. Un admin ve la vista previa del borrador.
    return (
      <div className="pinned px-5 pb-8 pt-10 sm:px-10">
        <DraftPreview
          slug={slug}
          titleId="evento-titulo"
          fallback={
            <>
              <h1 id="evento-titulo" className="marker text-3xl sm:text-4xl">
                Esta tarjeta no está en el tablero
              </h1>
              <p className="mt-6">
                <Link href="/tablero" className="font-bold underline underline-offset-4">
                  ← Ir al tablero
                </Link>
              </p>
            </>
          }
        />
      </div>
    );
  }
  return (
    <>
      <p className="mb-6">
        <Link href="/tablero" className="font-bold underline underline-offset-4">
          ← Volver al tablero
        </Link>
      </p>
      <div className="pinned px-5 pb-8 pt-10 sm:px-10" style={{ '--tilt': '-0.4deg' } as React.CSSProperties}>
        <AdminEventTools slug={slug} />
        <EventDetail data={data} titleId="evento-titulo" />
      </div>
      <div className="mt-8">
        <EventNav slug={slug} prev={data.prev} next={data.next} mode="page" />
      </div>
    </>
  );
}

export default function EventPage({ params }: PageProps<'/[locale]/evento/[slug]'>) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={<p className="pinned p-8">Cargando tarjeta…</p>}>
        <EventPageContent params={params} />
      </Suspense>
    </div>
  );
}
