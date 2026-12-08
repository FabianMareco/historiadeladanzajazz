import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/ui/ComingSoon';

export const metadata: Metadata = { title: 'Mapa del viaje' };

export default async function Page({ params }: PageProps<'/[locale]/mapa'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon title="Mapa del viaje" phase={5} />;
}
