import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/ui/ComingSoon';

export const metadata: Metadata = { title: 'Modo estudio' };

export default async function Page({ params }: PageProps<'/[locale]/estudio'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon title="Modo estudio" phase={8} />;
}
