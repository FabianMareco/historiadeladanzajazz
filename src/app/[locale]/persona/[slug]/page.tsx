import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { PersonSheet } from '@/components/lineage/PersonSheet';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getPersonBySlug, getPublicContent } from '@/lib/content';
import { lifeDates } from '@/lib/lineage';
import { alternates } from '@/lib/seo';

export async function generateStaticParams() {
  const { people } = await getPublicContent();
  return routing.locales.flatMap((locale) => people.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/persona/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params;
  const data = await getPersonBySlug(slug, locale);
  if (!data) return { title: (await getTranslations({ locale, namespace: 'Meta' }))('personNotFound'), robots: { index: false } };
  const { person } = data;
  const dates = lifeDates(person);
  return {
    title: person.name,
    description: [person.name, dates, person.bio].filter(Boolean).join(' · ').slice(0, 160),
    alternates: alternates(`/persona/${person.slug}`, locale),
  };
}

async function Content({ params }: { params: PageProps<'/[locale]/persona/[slug]'>['params'] }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const data = await getPersonBySlug(slug, locale);
  if (!data) notFound();
  const names = new Map(data.people.map((p) => [p.slug, p.name]));
  return (
    <>
      <p className="mb-6">
        <Link href={`/linaje?persona=${slug}`} className="font-bold underline underline-offset-4">
          ← Ver en el árbol del linaje
        </Link>
      </p>
      <div className="pinned p-6 sm:p-10 [--tilt:-0.3deg]">
        <PersonSheet
          as="h1"
          headingId="persona"
          person={{ ...data.person, photoUrl: data.person.photo?.url ?? null }}
          edges={data.lineage}
          names={names}
          events={data.events.map((e) => ({ slug: e.slug, title: e.title, dateLabel: e.dateLabel, category: e.category, isDance: e.isDance }))}
          notes={data.notes.map((n) => ({ id: n.id, body: n.body }))}
          personLink={(s, name) => (
            <Link href={`/persona/${s}`} className="font-bold underline decoration-2 underline-offset-4">
              {name}
            </Link>
          )}
          eventLink={(e) => (
            <Link href={`/evento/${e.slug}`} className="font-bold underline decoration-2 underline-offset-4">
              {e.title}
            </Link>
          )}
        />
      </div>
    </>
  );
}

export default function PersonaPage({ params }: PageProps<'/[locale]/persona/[slug]'>) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Suspense fallback={<p className="marker text-2xl">Cargando…</p>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}
