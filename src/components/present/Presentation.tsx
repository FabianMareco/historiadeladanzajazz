'use client';

import { useUrlParam } from '@/lib/hooks/useUrlParam';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import dynamic from 'next/dynamic';

// El texto completo se ve sólo al abrir una tarjeta
const Markdown = dynamic(() => import('@/components/ui/Markdown').then((m) => m.Markdown));
import { Link } from '@/i18n/navigation';
import { CATEGORY_META } from '@/lib/categories';
import type { Category } from '@/lib/schema';
import { tiltFor } from '@/lib/tilt';

export type SlideEvent = {
  slug: string;
  title: string;
  dateLabel: string;
  summary: string;
  body: string;
  category: Category;
  isDance: boolean;
};

export type Slide = {
  key: string;
  /** "1920", "Siglo XVIII"… */
  label: string;
  /** Texto chico arriba del rótulo, ej. "Antes de 1900". */
  over?: string;
  events: SlideEvent[];
};

type Props = {
  slides: Slide[];
  /** Línea principal del linaje para la diapositiva final. */
  lineage: string[];
};

type Theme = 'papel' | 'contraste';

function setParam(key: string | null) {
  const url = new URL(window.location.href);
  if (key) url.searchParams.set('d', key);
  else url.searchParams.delete('d');
  window.history.replaceState(window.history.state, '', url);
}

/** Modo clase: el tablero en diapositivas a pantalla completa, década por década. */
export function Presentation({ slides: all, lineage }: Props) {
  const [onlyDance, setOnlyDance] = useState(false);
  const [theme, setTheme] = useState<Theme>('papel');
  const [open, setOpen] = useState<SlideEvent | null>(null);

  // Portada + décadas (filtradas) + cierre
  const slides = useMemo(() => {
    const decades = all
      .map((s) => ({ ...s, events: onlyDance ? s.events.filter((e) => e.isDance) : s.events }))
      .filter((s) => s.events.length);
    return [{ key: 'inicio', label: '', events: [] } as Slide, ...decades, { key: 'hoy', label: '', events: [] } as Slide];
  }, [all, onlyDance]);

  // Diapositiva inicial desde ?d= (se lee al hidratar; ver useUrlParam)
  const fromUrl = useUrlParam('d');
  const [index, setIndex] = useState(0);
  const [synced, setSynced] = useState(false);
  if (!synced && fromUrl !== undefined) {
    setSynced(true);
    setIndex(Math.max(0, slides.findIndex((s) => s.key === fromUrl)));
  }
  const current = slides[Math.min(index, slides.length - 1)];

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(slides.length - 1, to));
      setIndex(next);
      setOpen(null);
      setParam(next === 0 ? null : slides[next].key);
    },
    [slides],
  );

  const root = useRef<HTMLDivElement>(null);
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    else root.current?.requestFullscreen?.().catch(() => undefined);
  }, []);

  // Teclado: flechas, Av/Re Pág, espacio, Inicio/Fin, F (pantalla completa), Escape (cierra tarjeta)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (open) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setOpen(null);
        }
        return;
      }
      const map: Record<string, () => void> = {
        ArrowRight: () => go(index + 1),
        ArrowDown: () => go(index + 1),
        PageDown: () => go(index + 1),
        ' ': () => go(index + 1),
        ArrowLeft: () => go(index - 1),
        ArrowUp: () => go(index - 1),
        PageUp: () => go(index - 1),
        Home: () => go(0),
        End: () => go(slides.length - 1),
        f: toggleFullscreen,
        F: toggleFullscreen,
      };
      const fn = map[e.key];
      if (fn && !(e.key === ' ' && t.closest('button, a'))) {
        e.preventDefault();
        fn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, slides.length, toggleFullscreen, open]);

  // Deslizar con el dedo
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') touch.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = touch.current;
    touch.current = null;
    if (!s || open) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1));
  };

  // La página de atrás no se desplaza mientras se presenta
  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, []);

  const many = current.events.length > 6;

  return (
    <div
      ref={root}
      data-theme={theme}
      className="present fixed inset-0 z-[70] flex flex-col overflow-hidden select-none"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (touch.current = null)}
    >
      <h1 className="sr-only">Presentación: Historia de la Danza Jazz</h1>
      {/* Barra superior */}
      <div className="present-bar flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 text-sm sm:px-6">
        <Link href="/tablero" className="font-bold underline underline-offset-4">
          ← Salir
        </Link>
        <span className="flex-1" />
        <label className="flex cursor-pointer items-center gap-2 font-bold">
          <input
            type="checkbox"
            role="switch"
            checked={onlyDance}
            onChange={(e) => (setOnlyDance(e.target.checked), go(0))}
            className="h-4 w-4"
          />
          Solo danza
        </label>
        <button
          type="button"
          aria-pressed={theme === 'contraste'}
          onClick={() => setTheme((t) => (t === 'papel' ? 'contraste' : 'papel'))}
          className="present-chip"
        >
          Alto contraste
        </button>
        <button type="button" onClick={toggleFullscreen} className="present-chip hidden sm:inline-block" aria-keyshortcuts="F">
          Pantalla completa
        </button>
      </div>

      {/* Diapositiva */}
      <section
        key={current.key}
        aria-roledescription="diapositiva"
        aria-label={`${index + 1} de ${slides.length}`}
        className="present-slide relative min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-10"
      >
        {current.key === 'inicio' ? (
          <div className="flex h-full flex-col justify-center">
            <p className="present-over">Modo clase</p>
            <p className="marker present-display mt-2">Historia de la danza jazz</p>
            <p className="mt-6 max-w-[40ch] text-[clamp(1.1rem,2.2vw,1.8rem)] leading-snug">
              De las raíces africanas a Buenos Aires, década por década. {slides.length - 2} diapositivas.
            </p>
            <p className="present-hint mt-8">
              Avanzá con <kbd>→</kbd> o deslizando · <kbd>F</kbd> pantalla completa · tocá una tarjeta para ampliarla
            </p>
          </div>
        ) : current.key === 'hoy' ? (
          <div className="flex h-full flex-col justify-center">
            <p className="present-over">Hoy</p>
            <p className="marker present-display mt-2">El linaje sigue vivo</p>
            <ol className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-[clamp(1.1rem,2.4vw,2rem)] font-bold">
              {lineage.map((name, i) => (
                <li key={name} className="flex items-center gap-3">
                  {i > 0 && (
                    <span aria-hidden className="present-arrow">
                      →
                    </span>
                  )}
                  <span className={i === lineage.length - 1 ? 'highlight' : undefined}>{name}</span>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="flex min-h-full flex-col">
            <div className="flex items-end justify-between gap-4 pt-2">
              <div>
                {current.over && <p className="present-over">{current.over}</p>}
                <h2 className="marker present-decade">{current.label}</h2>
              </div>
              <p className="present-hint tabular pb-3">
                {current.events.length} {current.events.length === 1 ? 'tarjeta' : 'tarjetas'}
              </p>
            </div>
            <ul
              className={`mt-4 grid flex-1 content-start gap-4 sm:gap-6 ${many ? 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'sm:grid-cols-2 xl:grid-cols-3'}`}
            >
              {current.events.map((e, i) => (
                <li key={e.slug} className="present-card-in" style={{ animationDelay: `${Math.min(i, 10) * 60}ms` } as CSSProperties}>
                  <button
                    type="button"
                    onClick={() => setOpen(e)}
                    className="present-card pinned flex h-full w-full flex-col items-start justify-start p-4 text-left sm:p-5"
                    style={{ '--tilt': `${tiltFor(e.slug, 1.4)}deg` } as CSSProperties}
                  >
                    <span className="flex items-center gap-2">
                      <span aria-hidden className={`h-3 w-3 rounded-full ${CATEGORY_META[e.category].dot}`} />
                      <span className="tabular text-[clamp(0.9rem,1.3vw,1.15rem)] font-bold">{e.dateLabel}</span>
                    </span>
                    <span
                      className={`marker mt-2 block leading-tight ${many ? 'text-[clamp(1.2rem,1.9vw,1.9rem)]' : 'text-[clamp(1.4rem,2.4vw,2.4rem)]'}`}
                    >
                      {e.isDance ? <span className="highlight">{e.title}</span> : e.title}
                    </span>
                    {e.summary && !many && (
                      <span className="mt-2 line-clamp-3 block text-[clamp(1rem,1.4vw,1.3rem)] leading-snug">{e.summary}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Tarjeta ampliada */}
        {open && (
          <div
            className="present-open absolute inset-0 z-10 overflow-y-auto px-4 py-6 sm:px-10"
            role="dialog"
            aria-modal="true"
            aria-label={open.title}
          >
            <div className="pinned mx-auto max-w-4xl p-6 sm:p-10" style={{ '--tilt': '-0.4deg' } as CSSProperties}>
              <button type="button" onClick={() => setOpen(null)} className="float-right font-bold underline underline-offset-4" autoFocus>
                Cerrar ✕
              </button>
              <p className="tabular text-[clamp(1rem,1.6vw,1.4rem)] font-bold">{open.dateLabel}</p>
              <h2 className="marker mt-2 text-[clamp(2rem,4vw,3.6rem)] leading-tight">
                {open.isDance ? <span className="highlight">{open.title}</span> : open.title}
              </h2>
              {open.summary && <p className="mt-4 text-[clamp(1.15rem,1.9vw,1.7rem)] leading-snug font-bold">{open.summary}</p>}
              {open.body && <Markdown className="mt-5 text-[clamp(1.05rem,1.6vw,1.45rem)] leading-relaxed">{open.body}</Markdown>}
            </div>
          </div>
        )}
      </section>

      {/* Navegación */}
      <nav aria-label="Diapositivas" className="present-bar flex items-center gap-3 px-4 py-2 sm:px-6">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="present-nav" aria-label="Anterior">
          ←
        </button>
        <ol className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto py-1 [scrollbar-width:none]">
          {slides.map((s, i) => (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === index ? 'step' : undefined}
                aria-label={s.key === 'inicio' ? 'Portada' : s.key === 'hoy' ? 'Hoy' : `${s.over ? `${s.over}: ` : ''}${s.label}`}
                className="present-dot"
              >
                <span className="present-dot__label">{s.key === 'inicio' ? '·' : s.key === 'hoy' ? 'Hoy' : shortLabel(s)}</span>
              </button>
            </li>
          ))}
        </ol>
        <span className="present-hint tabular hidden sm:inline" aria-live="polite">
          {index + 1} / {slides.length}
        </span>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === slides.length - 1}
          className="present-nav"
          aria-label="Siguiente"
        >
          →
        </button>
      </nav>
    </div>
  );
}

function shortLabel(s: Slide) {
  if (/^\d{4}$/.test(s.label)) return `'${s.label.slice(2)}`;
  return s.label.replace(/^Siglos? /, 's. ');
}
