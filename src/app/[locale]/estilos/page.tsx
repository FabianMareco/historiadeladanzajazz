import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { StylesGrid } from '@/components/styles/StylesGrid';
import { getPublicContent } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: PageProps<'/[locale]/estilos'>): Promise<Metadata> {
  return pageMetadata('estilos', (await params).locale);
}

export default async function EstilosPage({ params }: PageProps<'/[locale]/estilos'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent(locale);
  return (
    <StylesGrid
      styles={content.styles}
      people={content.people.map((p) => ({ slug: p.slug, name: p.name }))}
      events={content.events.map((e) => ({ slug: e.slug, title: e.title, dateLabel: e.dateLabel }))}
    />
  );
}
