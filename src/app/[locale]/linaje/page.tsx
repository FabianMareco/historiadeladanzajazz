import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/ui/ComingSoon';

export const metadata: Metadata = { title: 'Linaje' };

export default async function Page({ params }: PageProps<'/[locale]/linaje'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon title="Linaje" phase={4} />;
}
