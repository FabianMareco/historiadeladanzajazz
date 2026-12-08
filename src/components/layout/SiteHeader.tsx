import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { MobileNav } from './MobileNav';

export const NAV_ITEMS = [
  { href: '/tablero', key: 'board' },
  { href: '/mapa', key: 'map' },
  { href: '/linaje', key: 'lineage' },
  { href: '/raices', key: 'roots' },
  { href: '/estilos', key: 'styles' },
  { href: '/bibliografia', key: 'bibliography' },
] as const;

export async function SiteHeader() {
  const t = await getTranslations('Nav');
  const site = await getTranslations('Site');
  const items = NAV_ITEMS.map((i) => ({ href: i.href, label: t(i.key) }));

  return (
    <header className="sticky top-0 z-40 border-b-4 border-slat bg-kraft-200/95 backdrop-blur supports-[backdrop-filter]:bg-kraft-200/80">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-paper focus:px-3 focus:py-2"
      >
        {t('skip')}
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2">
        <Link href="/" className="marker text-lg leading-none sm:text-xl">
          {site('title')}
        </Link>
        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  className="rounded px-3 py-2 text-[15px] font-bold hover:bg-kraft-100 aria-[current=page]:underline"
                >
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* usePathname es dato de la URL: se resuelve en el cliente */}
        <Suspense
          fallback={
            <span className="marker rounded border-2 border-ink px-3 py-1 text-sm md:hidden">{t('menu')}</span>
          }
        >
          <MobileNav items={items} label={t('menu')} />
        </Suspense>
      </div>
    </header>
  );
}
