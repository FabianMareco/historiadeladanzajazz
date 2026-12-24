import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AdminPanel } from '@/components/admin/AdminPanel';

export const metadata: Metadata = { title: 'Administración', robots: { index: false } };

export default async function AdminPage({ params }: PageProps<'/[locale]/admin'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Admin');
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="marker text-5xl">{t('title')}</h1>
      <AdminPanel />
    </div>
  );
}
