import type { CSSProperties, ReactNode } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { tiltFor } from '@/lib/tilt';

/**
 * Papelitos del collage, en orden cronológico. El hilo rojo los une de las raíces
 * a Buenos Aires: la tesis del sitio en un gesto. Posiciones en % del collage (centro).
 */
const SCRAPS = [
  { text: 'Congo Square', hl: true, x: 24, y: 9 },
  { text: 'Cakewalk', hl: true, x: 72, y: 17 },
  { text: 'Charleston', hl: true, x: 30, y: 33 },
  { text: 'Lindy Hop', hl: true, x: 76, y: 44 },
  { text: '★ Jack Cole', hl: false, x: 27, y: 59 },
  { text: 'Modern Jazz', hl: true, x: 70, y: 71 },
  { text: 'Buenos Aires', hl: false, x: 38, y: 89 },
];
const PIN_OFFSET = 6; // la chinche queda arriba del centro del papel (en unidades del viewBox)
const H = 120; // el collage es 100 × 120 (proporción 5:6)

function threadPath() {
  const pts = SCRAPS.map((s) => [s.x, (s.y / 100) * H - PIN_OFFSET] as const);
  // Cada tramo cuelga un poco, como un hilo entre dos chinches.
  return pts
    .map(([x, y], i) => {
      if (i === 0) return `M${x},${y}`;
      const [px, py] = pts[i - 1];
      return `Q${(px + x) / 2},${Math.max(py, y) + 8} ${x},${y}`;
    })
    .join(' ');
}

const WAYS: {
  href: string;
  key: 'board' | 'map' | 'lineage' | 'roots';
  art: ReactNode;
}[] = [
  {
    href: '/tablero',
    key: 'board',
    art: (
      <>
        {[18, 44, 70].map((y) => (
          <path key={y} d={`M6 ${y + 14} H154`} strokeWidth="4" stroke="var(--color-slat)" />
        ))}
        {[
          [14, 4, -4],
          [44, 6, 3],
          [76, 3, -2],
          [24, 30, 2],
          [58, 31, -3],
          [96, 30, 4],
          [128, 29, -2],
          [16, 56, -2],
          [48, 57, 3],
        ].map(([x, y, r], i) => (
          <rect key={i} x={x} y={y} width="24" height="16" fill="var(--color-paper)" transform={`rotate(${r} ${x + 12} ${y + 8})`} />
        ))}
      </>
    ),
  },
  {
    href: '/mapa',
    key: 'map',
    art: (
      <>
        <path d="M10 60 q12 -6 24 0 t24 0" strokeWidth="2" />
        <path d="M96 66 q12 -6 24 0 t24 0" strokeWidth="2" />
        <path d="M18 40 C 52 -4, 108 -4, 142 40" strokeDasharray="2 7" strokeWidth="3" stroke="var(--color-thread)" />
        <circle cx="18" cy="42" r="5" fill="currentColor" />
        <circle cx="142" cy="42" r="5" fill="var(--color-thread)" stroke="none" />
      </>
    ),
  },
  {
    href: '/linaje',
    key: 'lineage',
    art: (
      <>
        <path d="M30 22 C 56 22, 56 46, 80 46 S 104 70, 130 70" stroke="var(--color-thread)" strokeWidth="3" />
        {[
          [14, 12],
          [64, 36],
          [114, 60],
        ].map(([x, y]) => (
          <rect key={x} x={x} y={y} width="32" height="20" fill="var(--color-paper)" strokeWidth="2" />
        ))}
      </>
    ),
  },
  {
    href: '/raices',
    key: 'roots',
    art: (
      <>
        <path d="M6 18 H154" strokeWidth="3" stroke="var(--color-slat)" />
        <path
          d="M80 18 V44 M80 30 C 70 40, 56 42, 44 56 M44 56 C 38 62, 30 64, 22 74 M80 36 C 92 46, 108 48, 118 62 M118 62 C 124 68, 134 70, 140 78 M80 44 C 78 56, 84 64, 80 80 M44 56 C 48 66, 46 72, 50 80 M118 62 C 112 70, 112 74, 106 80"
          strokeWidth="2.5"
        />
      </>
    ),
  },
];

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Home');
  const site = await getTranslations('Site');

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <section
        aria-labelledby="hero-title"
        className="grid items-center gap-x-10 gap-y-8 py-10 sm:py-14 lg:grid-cols-[1.05fr_1fr] lg:py-16"
      >
        <div>
          <h1 id="hero-title" className="marker text-[clamp(3rem,9vw,6rem)] [text-wrap:balance]">
            {site('title')}
          </h1>
          <p className="mt-6 max-w-[38ch] text-xl leading-relaxed sm:text-[22px]">{t('intro')}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/tablero" className="btn-ink px-6 py-3 text-lg">
              {t('cta')}
            </Link>
            <Link href="/linaje" className="text-lg font-bold underline decoration-2 underline-offset-4 hover:decoration-thread">
              {t('ctaLineage')}
            </Link>
          </div>
        </div>

        <div aria-hidden="true" className="hero-collage relative mx-auto aspect-[5/6] w-full max-w-[480px]">
          {SCRAPS.map((s, i) => (
            <div key={s.text} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
              <p
                className="pinned drop-in px-4 py-2.5 text-base font-bold whitespace-nowrap sm:text-lg"
                style={
                  {
                    '--tilt': `${tiltFor(s.text, 5)}deg`,
                    '--delay': `${120 + i * 120}ms`,
                  } as CSSProperties
                }
              >
                <span className={s.hl ? 'highlight' : undefined}>{s.text}</span>
              </p>
            </div>
          ))}
          <svg viewBox={`0 0 100 ${H}`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            <path
              d={threadPath()}
              pathLength={1}
              className="hero-thread"
              fill="none"
              stroke="var(--color-thread)"
              strokeWidth="0.55"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>

      <div className="slat" aria-hidden="true" />

      <section aria-labelledby="ways-title" className="py-12 sm:py-16">
        <h2 id="ways-title" className="marker text-3xl sm:text-4xl">
          {t('ways')}
        </h2>
        <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {WAYS.map((w, i) => (
            <li key={w.href}>
              <Link
                href={w.href}
                className="pinned way-card group block h-full p-6 pt-7"
                style={
                  {
                    '--tilt': `${tiltFor(w.key, 2.2)}deg`,
                    marginTop: i % 2 ? '1.25rem' : 0,
                  } as CSSProperties
                }
              >
                <svg
                  viewBox="0 0 160 90"
                  aria-hidden="true"
                  className="h-auto w-full text-ink"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {w.art}
                </svg>
                <span className="marker mt-5 block text-3xl">{t(`${w.key}Title`)}</span>
                <span className="mt-2 block text-[17px] leading-snug">{t(`${w.key}Text`)}</span>
                <span className="mt-4 inline-flex items-center gap-1 font-bold">
                  {t('enter')}
                  <span aria-hidden className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
