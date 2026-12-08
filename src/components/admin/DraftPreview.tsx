'use client';

import { useMemo, type ReactNode } from 'react';
import { EventDetail } from '@/components/event/EventDetail';
import { useAdminData } from '@/lib/admin/AdminData';
import { useAuth } from '@/lib/auth/AuthProvider';
import type { EventDetailData } from '@/lib/content';
import type { Person, Source } from '@/lib/schema';
import { AdminEventTools } from './AdminEventTools';

/**
 * Tarjeta que no está publicada: el público ve `fallback`; un admin ve la vista previa
 * armada con los datos en vivo (borradores incluidos).
 */
export function DraftPreview({ slug, titleId, fallback }: { slug: string; titleId: string; fallback: ReactNode }) {
  const { isAdmin, loading } = useAuth();
  const { events, people, places, sources, ready } = useAdminData();

  const data = useMemo<EventDetailData | null>(() => {
    const event = events.find((e) => e.id === slug && !e.deletedAt);
    if (!event) return null;
    return {
      event,
      prev: null,
      next: null,
      sources: event.sourceIds.map((id) => sources.find((s) => s.id === id)).filter((s): s is Source & { id: string } => !!s),
      people: event.personIds.map((id) => people.find((p) => p.id === id)).filter((p): p is Person & { id: string } => !!p),
      place: places.find((p) => p.id === event.placeId) ?? null,
      notes: [],
    };
  }, [events, people, places, sources, slug]);

  if (loading || (isAdmin && !ready)) return <p>Cargando…</p>;
  if (!isAdmin || !data) return <>{fallback}</>;
  return (
    <>
      <p className="mb-4 rounded bg-cat-tecnologia px-3 py-2 font-bold">Vista previa: esta tarjeta no está publicada.</p>
      <AdminEventTools slug={slug} />
      <EventDetail data={data} titleId={titleId} />
    </>
  );
}
