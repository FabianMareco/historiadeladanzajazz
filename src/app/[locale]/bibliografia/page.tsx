import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/ui/ComingSoon';

export const metadata: Metadata = { title: 'Bibliografía' };

export default async function Page({ params }: PageProps<'/[locale]/bibliografia'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon title="Bibliografía" phase={7} />;
}
