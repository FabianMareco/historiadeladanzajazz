import { Suspense } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { LocaleSwitcher } from './LocaleSwitcher';

export async function SiteFooter() {
  const t = await getTranslations('Site');
  const f = await getTranslations('Footer');
  const nav = await getTranslations('Nav');
  const admin = await getTranslations('Admin');
  const locale = await getLocale();
  return (
    <footer className="mt-16 border-t-4 border-slat bg-kraft-200/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p>
          <span className="marker">{t('title')}</span> · {f('research', { author: t('author') })}
        </p>
        <nav aria-label={f('more')} className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/estudio" className="underline underline-offset-4">
            {nav('study')}
          </Link>
          <Link href="/presentar" className="underline underline-offset-4">
            {nav('present')}
          </Link>
          <Link href="/admin" className="underline underline-offset-4">
            {admin('title')}
          </Link>
        </nav>
        <Suspense>
          <LocaleSwitcher />
        </Suspense>
        {locale !== routing.defaultLocale && <p className="basis-full text-xs">{f('contentNote')}</p>}
      </div>
    </footer>
  );
}
