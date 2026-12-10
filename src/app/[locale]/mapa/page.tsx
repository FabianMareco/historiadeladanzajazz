import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { JourneyMap, type MapEvent } from '@/components/map/JourneyMap';
import { getPublicContent } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';
import { mapBase } from '@/lib/geo.server';
import type { MapPlace } from '@/lib/map';

export async function generateMetadata({ params }: PageProps<'/[locale]/mapa'>): Promise<Metadata> {
  return pageMetadata('mapa', (await params).locale);
}

/** Año más reciente del deslizador (fijo para que la página se pueda generar estática). */
const MAX_YEAR = 2026;

export default async function MapaPage({ params }: PageProps<'/[locale]/mapa'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent(locale);
  const base = mapBase();

  const places: MapPlace[] = content.places.map((p) => ({
    slug: p.slug,
    name: p.name,
    lat: p.lat,
    lng: p.lng,
    description: p.description,
    yearFrom: p.yearFrom,
    yearTo: p.yearTo,
    routeOrder: p.routeOrder,
    ...(p.routeFrom !== undefined ? { routeFrom: p.routeFrom } : {}),
    status: p.status,
    verified: p.verified,
  }));
  const ids = new Set(places.map((p) => p.slug));
  const events: MapEvent[] = content.events
    .filter((e) => e.placeId && ids.has(e.placeId))
    .map((e) => ({ slug: e.slug, title: e.title, dateLabel: e.dateLabel, category: e.category, isDance: e.isDance, placeId: e.placeId! }));

  return <JourneyMap places={places} events={events} land={base.land} graticule={base.graticule} maxYear={MAX_YEAR} />;
}
