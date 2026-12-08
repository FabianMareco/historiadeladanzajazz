import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/ui/ComingSoon';

export const metadata: Metadata = { title: 'Tablero' };

export default async function Page({ params }: PageProps<'/[locale]/tablero'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon title="Tablero" phase={2} />;
}
