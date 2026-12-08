import type { CSSProperties } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { tiltFor } from '@/lib/tilt';

const WAYS = [
  { href: '/tablero', key: 'board', glyph: '▦' },
  { href: '/mapa', key: 'map', glyph: '⌖' },
  { href: '/linaje', key: 'lineage', glyph: '❦' },
  { href: '/raices', key: 'roots', glyph: '✺' },
] as const;

/** Papelitos decorativos que "caen" al tablero en el hero */
const SCRAPS = [
  { text: 'Congo Square', hl: true },
  { text: 'Cakewalk', hl: true },
  { text: 'Charleston', hl: true },
  { text: 'Lindy Hop', hl: true },
  { text: '★ Jack Cole', hl: false },
  { text: 'Modern Jazz', hl: true },
  { text: 'Buenos Aires', hl: false },
];

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Home');
  const site = await getTranslations('Site');

  return (
    <div className="mx-auto max-w-7xl px-4">
      <section aria-labelledby="hero-title" className="py-10 sm:py-16">
        <p className="mb-3 text-sm font-bold uppercase tracking-widest text-kraft-900">{t('kicker')}</p>
        <h1 id="hero-title" className="marker max-w-4xl text-5xl sm:text-7xl lg:text-8xl">
          {site('title')}
        </h1>
        <p className="mt-6 max-w-2xl text-lg sm:text-xl">{t('intro')}</p>

        <ul aria-hidden="true" className="mt-10 flex flex-wrap gap-x-5 gap-y-6">
          {SCRAPS.map((s, i) => (
            <li
              key={s.text}
              className="pinned drop-in px-4 py-3 text-lg font-bold"
              style={{ '--tilt': `${tiltFor(s.text, 4)}deg`, '--delay': `${150 + i * 110}ms` } as CSSProperties}
            >
              <span className={s.hl ? 'highlight' : undefined}>{s.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="slat" aria-hidden="true" />

      <section aria-labelledby="ways-title" className="py-10">
        <h2 id="ways-title" className="marker mb-8 text-2xl sm:text-3xl">
          {t('ways')}
        </h2>
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {WAYS.map((w) => (
            <li key={w.href}>
              <Link
                href={w.href}
                className="pinned block h-full p-6 transition-transform hover:-translate-y-1 hover:rotate-0 focus-visible:rotate-0"
                style={{ '--tilt': `${tiltFor(w.key, 2)}deg` } as CSSProperties}
              >
                <span aria-hidden="true" className="block text-4xl">
                  {w.glyph}
                </span>
                <span className="marker mt-3 block text-3xl">{t(`${w.key}Title`)}</span>
                <span className="mt-2 block text-base">{t(`${w.key}Text`)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
