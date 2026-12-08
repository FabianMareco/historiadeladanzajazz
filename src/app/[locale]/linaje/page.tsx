import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { LineageView, type LineageEvent, type LineageNote } from '@/components/lineage/LineageView';
import { getPublicContent } from '@/lib/content';
import type { GraphEdge, GraphPerson } from '@/lib/lineage';

export const metadata: Metadata = {
  title: 'Linaje',
  description: 'El árbol de maestras y maestros de la danza jazz: de Denishawn y Jack Cole a Matt Mattox, Paul Steffens, Noemí Coelho y Manuel Vallejos.',
};

export default async function LinajePage({ params }: PageProps<'/[locale]/linaje'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent();

  const people: GraphPerson[] = content.people.map((p) => ({
    slug: p.slug,
    name: p.name,
    kind: p.kind,
    branch: p.branch,
    born: p.born,
    died: p.died,
    bornLabel: p.bornLabel,
    diedLabel: p.diedLabel,
    roles: p.roles,
    bio: p.bio,
    country: p.country,
    photoUrl: p.photo?.url ?? null,
    photoAlt: p.photo?.alt,
    status: p.status,
    verified: p.verified,
  }));
  const edges: GraphEdge[] = content.lineage.map((l) => ({
    id: l.id,
    from: l.from,
    to: l.to,
    type: l.type,
    note: l.note,
    status: l.status,
    verified: l.verified,
  }));
  const events: LineageEvent[] = content.events
    .filter((e) => e.personIds.length > 0)
    .map((e) => ({ slug: e.slug, title: e.title, dateLabel: e.dateLabel, category: e.category, isDance: e.isDance, personIds: e.personIds }));
  const notes: LineageNote[] = content.notes.filter((n) => n.personId).map((n) => ({ id: n.id, body: n.body, personId: n.personId! }));
  const defaultStart = people.some((p) => p.slug === 'fabian-mareco') ? 'fabian-mareco' : (people.at(-1)?.slug ?? '');

  return (
    <Suspense>
      <LineageView people={people} edges={edges} events={events} notes={notes} defaultStart={defaultStart} />
    </Suspense>
  );
}
