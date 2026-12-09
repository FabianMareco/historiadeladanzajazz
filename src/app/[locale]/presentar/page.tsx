import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { Presentation, type Slide, type SlideEvent } from '@/components/present/Presentation';
import { getPublicContent } from '@/lib/content';
import { ERA_LABELS, SUB_ERA_LABELS } from '@/lib/eras';
import { ERAS, SUB_ERAS, type DanceEvent } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Presentar',
  description: 'Modo clase: el tablero en diapositivas a pantalla completa, década por década. Con teclado o deslizando.',
  robots: { index: false },
};

/** Línea principal del linaje, en orden (para la diapositiva de cierre). */
const MAIN_LINE = [
  'denishawn',
  'jack-cole',
  'matt-mattox',
  'paul-steffens',
  'noemi-coelho',
  'manuel-vallejos',
  'cecilia-guterman',
  'fabian-mareco',
];

const toSlideEvent = (e: DanceEvent): SlideEvent => ({
  slug: e.slug,
  title: e.title,
  dateLabel: e.dateLabel,
  summary: e.summary,
  body: e.body,
  category: e.category,
  isDance: e.isDance,
});

export default async function PresentarPage({ params }: PageProps<'/[locale]/presentar'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent();

  const slides: Slide[] = [];
  // Antes de 1900: una diapositiva por siglo
  for (const sub of SUB_ERAS) {
    const events = content.events.filter((e) => e.era === 'pre1900' && e.subEra === sub);
    slides.push({ key: sub, label: SUB_ERA_LABELS[sub], over: ERA_LABELS.pre1900, events: events.map(toSlideEvent) });
  }
  for (const era of ERAS.filter((e) => e !== 'pre1900')) {
    slides.push({
      key: era,
      label: ERA_LABELS[era],
      over: 'Década de',
      events: content.events.filter((e) => e.era === era).map(toSlideEvent),
    });
  }

  const names = new Map(content.people.map((p) => [p.slug, p.name]));
  const lineage = MAIN_LINE.map((s) => names.get(s)).filter((n): n is string => !!n);

  return (
    <Suspense>
      <Presentation slides={slides.filter((s) => s.events.length)} lineage={lineage} />
    </Suspense>
  );
}
