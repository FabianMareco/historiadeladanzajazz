import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { StudyMode } from '@/components/study/StudyMode';
import { getPublicContent } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: PageProps<'/[locale]/estudio'>): Promise<Metadata> {
  return pageMetadata('estudio', (await params).locale);
}

export default async function EstudioPage({ params }: PageProps<'/[locale]/estudio'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent(locale);
  const persons = new Set(content.people.filter((p) => p.kind === 'persona').map((p) => p.slug));
  return (
    <StudyMode
      events={content.events.map((e) => ({ slug: e.slug, title: e.title, year: e.year, approx: e.approx, dateLabel: e.dateLabel, summary: e.summary }))}
      people={content.people.filter((p) => persons.has(p.slug)).map((p) => ({ slug: p.slug, name: p.name }))}
      // Sólo relaciones verificadas de maestro/a a alumno/a (no se pregunta lo que está a verificar)
      edges={content.lineage.filter((l) => l.type === 'alumno_de' && l.verified && persons.has(l.from) && persons.has(l.to)).map((l) => ({ from: l.from, to: l.to }))}
    />
  );
}
