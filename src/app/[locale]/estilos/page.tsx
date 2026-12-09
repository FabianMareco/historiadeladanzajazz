import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { StylesGrid } from '@/components/styles/StylesGrid';
import { getPublicContent } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Estilos del jazz',
  description: 'Jazz vernáculo, jazz teatral, Modern Jazz, jazz lírico, Contemporary Jazz y Jazz Fusion: rasgos, referentes y videos.',
};

export default async function EstilosPage({ params }: PageProps<'/[locale]/estilos'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent();
  return (
    <StylesGrid
      styles={content.styles}
      people={content.people.map((p) => ({ slug: p.slug, name: p.name }))}
      events={content.events.map((e) => ({ slug: e.slug, title: e.title, dateLabel: e.dateLabel }))}
    />
  );
}
