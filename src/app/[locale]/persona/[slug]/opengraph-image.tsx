import { getPersonBySlug, getPublicContent } from '@/lib/content';
import { lifeDates } from '@/lib/lineage';
import { ogCard, OG_SIZE } from '@/lib/og';

export const alt = 'Ficha del linaje de Historia de la Danza Jazz';
export const size = OG_SIZE;
export const contentType = 'image/png';

export async function generateStaticParams() {
  const { people } = await getPublicContent();
  return people.map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const data = await getPersonBySlug(slug, locale);
  if (!data) return ogCard({ title: 'Linaje de la danza jazz' });
  const { person } = data;
  return ogCard({ over: ['Linaje', lifeDates(person).replace('★', 'n.')].filter(Boolean).join(' · '), title: person.name, text: person.bio.replace(/[*_#>]/g, '') });
}
