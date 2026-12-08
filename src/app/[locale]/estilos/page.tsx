import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/ui/ComingSoon';

export const metadata: Metadata = { title: 'Estilos del jazz' };

export default async function Page({ params }: PageProps<'/[locale]/estilos'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon title="Estilos del jazz" phase={6} />;
}
