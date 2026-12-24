import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Bibliography } from '@/components/sources/Bibliography';
import { getPublicContent } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: PageProps<'/[locale]/bibliografia'>): Promise<Metadata> {
  return pageMetadata('bibliografia', (await params).locale);
}

export default async function BibliografiaPage({ params }: PageProps<'/[locale]/bibliografia'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent(locale);
  return (
    <Bibliography
      sources={content.sources}
      events={content.events
        .filter((e) => e.sourceIds.length)
        .map((e) => ({ slug: e.slug, title: e.title, dateLabel: e.dateLabel, sourceIds: e.sourceIds }))}
    />
  );
}
