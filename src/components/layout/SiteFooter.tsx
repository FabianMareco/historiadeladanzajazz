import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

export async function SiteFooter() {
  const t = await getTranslations('Site');
  const admin = await getTranslations('Admin');
  return (
    <footer className="mt-16 border-t-4 border-slat bg-kraft-200/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="marker">{t('title')}</span> · Investigación de {t('author')}
        </p>
        <Link href="/admin" className="underline underline-offset-4">
          {admin('title')}
        </Link>
      </div>
    </footer>
  );
}
