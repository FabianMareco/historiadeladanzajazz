import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { EventDetail } from '@/components/event/EventDetail';
import { EventNav } from '@/components/event/EventNav';
import { Link } from '@/i18n/navigation';
import { getEventBySlug, getPublicContent } from '@/lib/content';

export async function generateStaticParams() {
  const { events } = await getPublicContent();
  return events.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/evento/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const data = await getEventBySlug(slug);
  if (!data) return { title: 'Tarjeta no encontrada' };
  const { event } = data;
  const description = event.summary || `${event.dateLabel} · Historia de la Danza Jazz`;
  return {
    title: event.title,
    description,
    alternates: { canonical: `/evento/${event.slug}` },
    openGraph: { type: 'article', title: event.title, description },
  };
}

async function EventPageContent({ params }: { params: PageProps<'/[locale]/evento/[slug]'>['params'] }) {
  const { slug } = await params;
  const data = await getEventBySlug(slug);
  if (!data) notFound();
  return (
    <>
      <p className="mb-6">
        <Link href="/tablero" className="font-bold underline underline-offset-4">
          ← Volver al tablero
        </Link>
      </p>
      <div className="pinned px-5 pb-8 pt-10 sm:px-10" style={{ '--tilt': '-0.4deg' } as React.CSSProperties}>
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
