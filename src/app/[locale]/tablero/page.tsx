import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Board, type BoardEvent } from '@/components/board/Board';
import { getPublicContent } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Tablero',
  description: 'La historia de la danza jazz, década por década: estilos, personas, contexto histórico y el linaje argentino.',
};

export default async function TableroPage({ params }: PageProps<'/[locale]/tablero'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { events } = await getPublicContent();

  // Sólo los campos que usa el tablero (menos datos al navegador)
  const boardEvents: BoardEvent[] = events.map((e) => ({
    slug: e.slug,
    title: e.title,
    dateLabel: e.dateLabel,
    year: e.year,
    era: e.era,
    subEra: e.subEra,
    category: e.category,
    extraCategories: e.extraCategories,
    summary: e.summary,
    body: e.body,
    tags: e.tags,
    isDance: e.isDance,
    verified: e.verified,
    status: e.status,
    order: e.order,
  }));

  return (
    <>
      <h1 className="sr-only">Tablero: la historia de la danza jazz década por década</h1>
      <Board events={boardEvents} />
    </>
  );
}
