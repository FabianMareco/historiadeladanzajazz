import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/ui/ComingSoon';

export const metadata: Metadata = { title: 'Raíces' };

export default async function Page({ params }: PageProps<'/[locale]/raices'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon title="Raíces" phase={6} />;
}
