import { getEventBySlug, getPublicContent } from '@/lib/content';
import { ogCard, OG_SIZE } from '@/lib/og';

export const alt = 'Tarjeta del tablero de Historia de la Danza Jazz';
export const size = OG_SIZE;
export const contentType = 'image/png';

export async function generateStaticParams() {
  const { events } = await getPublicContent();
  return events.map((e) => ({ slug: e.slug }));
}

export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const data = await getEventBySlug(slug, locale);
  if (!data) return ogCard({ title: 'Historia de la danza jazz' });
  const { event } = data;
  return ogCard({ over: event.dateLabel || undefined, title: event.title, text: event.summary, highlight: event.isDance });
}
