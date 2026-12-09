import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Bibliography } from '@/components/sources/Bibliography';
import { getPublicContent } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Bibliografía',
  description: 'Fuentes de la investigación en formato APA: Stearns & Stearns, Giordano, Casalla y más, con las tarjetas que las citan.',
};

export default async function BibliografiaPage({ params }: PageProps<'/[locale]/bibliografia'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent();
  return (
    <Bibliography
      sources={content.sources}
      events={content.events
        .filter((e) => e.sourceIds.length)
        .map((e) => ({ slug: e.slug, title: e.title, dateLabel: e.dateLabel, sourceIds: e.sourceIds }))}
    />
  );
}
