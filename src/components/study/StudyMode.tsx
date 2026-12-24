'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from '@/i18n/navigation';
import { buildOrdering, buildQuiz, rng, shuffle, type StudyEdge, type StudyEvent, type StudyPerson } from '@/lib/study';
import { tiltFor } from '@/lib/tilt';

type Props = { events: StudyEvent[]; people: StudyPerson[]; edges: StudyEdge[] };
type Tab = 'quiz' | 'tarjetas' | 'ordenar';

const TABS: [Tab, string][] = [
  ['quiz', 'Quiz'],
  ['tarjetas', 'Tarjetas de memoria'],
  ['ordenar', 'Ordenar en el tiempo'],
];

export function StudyMode(props: Props) {
  const [tab, setTab] = useState<Tab>('quiz');
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 pb-20 sm:px-6">
      <h1 className="marker text-5xl sm:text-6xl">Modo estudio</h1>
      <p className="mt-3 max-w-[60ch] text-lg leading-relaxed">
        Preguntas armadas a partir de las tarjetas del tablero y del linaje. Cada ronda es distinta.
      </p>
      <div role="tablist" aria-label="Formas de estudiar" className="mt-8 flex flex-wrap gap-2">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            role="tab"
            id={`tab-${t}`}
            aria-controls={`panel-${t}`}
            aria-selected={tab === t}
            type="button"
            onClick={() => setTab(t)}
            className="rounded border-2 border-ink px-4 py-1.5 font-bold transition-colors duration-150 hover:bg-kraft-100 aria-selected:bg-ink aria-selected:text-paper"
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="mt-6">
        {tab === 'quiz' && <Quiz {...props} />}
        {tab === 'tarjetas' && <Flashcards events={props.events} />}
        {tab === 'ordenar' && <Ordering events={props.events} />}
      </div>
    </div>
  );
}

/* ─────────── Quiz ─────────── */

function Quiz(props: Props) {
  const [seed, setSeed] = useState(1);
  const questions = useMemo(() => buildQuiz(props, seed), [props, seed]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  if (!questions.length) return <p>Todavía no hay suficientes tarjetas con fecha para armar preguntas.</p>;

  const done = i >= questions.length;
  const restart = () => {
    setSeed((s) => s + 1);
    setI(0);
    setPicked(null);
    setScore(0);
  };

  if (done)
    return (
      <div className="pinned p-6 text-center" style={{ '--tilt': '-0.5deg' } as CSSProperties}>
        <p className="marker text-2xl">Resultado</p>
        <p className="marker mt-2 text-6xl">
          {score} <span className="text-kraft-700">/ {questions.length}</span>
        </p>
        <p className="mt-3 text-lg">{score === questions.length ? '¡Perfecto!' : score >= questions.length / 2 ? 'Muy bien.' : 'A repasar el tablero.'}</p>
        <button type="button" onClick={restart} className="btn-ink mt-6">
          Otra ronda
        </button>
      </div>
    );

  const q = questions[i];
  const answered = picked !== null;
  const right = picked === q.answer;

  return (
    <div className="pinned p-5 sm:p-7" style={{ '--tilt': `${tiltFor(q.id, 0.6)}deg` } as CSSProperties}>
      <div className="flex items-center justify-between gap-3 text-sm font-bold">
        <span className="tabular">
          Pregunta {i + 1} de {questions.length}
        </span>
        <span className="tabular">Aciertos: {score}</span>
      </div>
      <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-kraft-200">
        <div className="h-full bg-thread transition-[width] duration-300" style={{ width: `${(i / questions.length) * 100}%` }} />
      </div>
      <p className="mt-5 text-lg font-bold">{q.prompt}</p>
      <p className="marker mt-1 text-3xl leading-tight sm:text-4xl">{q.subject}</p>
      <fieldset className="mt-5">
        <legend className="sr-only">Opciones</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => {
            const state = !answered ? '' : o === q.answer ? 'study-opt--right' : o === picked ? 'study-opt--wrong' : 'opacity-60';
            return (
              <button
                key={o}
                type="button"
                disabled={answered}
                onClick={() => {
                  setPicked(o);
                  if (o === q.answer) setScore((s) => s + 1);
                }}
                className={`study-opt tabular ${state}`}
              >
                {o}
                {answered && o === q.answer && <span className="sr-only"> (correcta)</span>}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div aria-live="polite" className="mt-4 min-h-[3.5rem]">
        {answered && (
          <p className="text-[17px]">
            <strong>{right ? '¡Correcto!' : `No: era ${q.answer}.`}</strong> {q.explain}{' '}
            <Link href={q.href} className="font-bold underline underline-offset-4">
              Ver más
            </Link>
          </p>
        )}
      </div>
      {answered && (
        <button
          type="button"
          autoFocus
          onClick={() => {
            setI((n) => n + 1);
            setPicked(null);
          }}
          className="btn-ink mt-2"
        >
          {i + 1 < questions.length ? 'Siguiente' : 'Ver resultado'}
        </button>
      )}
    </div>
  );
}

/* ─────────── Tarjetas de memoria ─────────── */

function Flashcards({ events }: { events: StudyEvent[] }) {
  const [seed, setSeed] = useState(1);
  const deck = useMemo(() => shuffle(events.filter((e) => e.dateLabel), rng(seed)), [events, seed]);
  const [known, setKnown] = useState<Set<string>>(() => new Set());
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const pending = deck.filter((e) => !known.has(e.slug));
  const card = pending.length ? pending[pos % pending.length] : null;

  const next = (markKnown: boolean) => {
    if (!card) return;
    setFlipped(false);
    if (markKnown) setKnown((k) => new Set(k).add(card.slug));
    else setPos((p) => p + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      if (e.key === ' ' && !(e.target as HTMLElement).closest('button, a')) {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!card)
    return (
      <div className="pinned p-6 text-center" style={{ '--tilt': '0.5deg' } as CSSProperties}>
        <p className="marker text-3xl">¡Mazo completo!</p>
        <p className="mt-2">Repasaste las {deck.length} tarjetas.</p>
        <button
          type="button"
          className="btn-ink mt-5"
          onClick={() => {
            setKnown(new Set());
            setPos(0);
            setSeed((s) => s + 1);
          }}
        >
          Mezclar de nuevo
        </button>
      </div>
    );

  return (
    <div>
      <p className="tabular text-sm font-bold">
        {known.size} de {deck.length} sabidas · quedan {pending.length}
      </p>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? 'Ver el frente' : 'Dar vuelta la tarjeta'}
        className="study-flip mt-3 block w-full text-left"
        data-flipped={flipped || undefined}
      >
        <span className="study-flip__inner">
          <span className="study-flip__face pinned p-6 sm:p-8" style={{ '--tilt': '0deg' } as CSSProperties}>
            <span className="text-sm font-bold text-kraft-700">¿Cuándo fue?</span>
            <span className="marker mt-2 block text-3xl leading-tight sm:text-4xl">{card.title}</span>
            <span className="mt-auto block pt-6 text-sm">Tocá o apretá espacio para dar vuelta</span>
          </span>
          <span className="study-flip__face study-flip__back pinned p-6 sm:p-8" style={{ '--tilt': '0deg' } as CSSProperties}>
            <span className="marker tabular block text-4xl text-thread">{card.dateLabel}</span>
            <span className="mt-1 block font-bold">{card.title}</span>
            {card.summary && <span className="mt-3 block text-[17px] leading-relaxed">{card.summary}</span>}
          </span>
        </span>
      </button>
      <div aria-live="polite" className="sr-only">
        {flipped ? `${card.dateLabel}. ${card.summary}` : ''}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => next(false)} className="rounded border-2 border-ink px-4 py-2 font-bold hover:bg-kraft-100">
          Repasar después
        </button>
        <button type="button" onClick={() => next(true)} className="btn-ink">
          La sabía
        </button>
      </div>
    </div>
  );
}

/* ─────────── Ordenar ─────────── */

function Ordering({ events }: { events: StudyEvent[] }) {
  const [seed, setSeed] = useState(1);
  const initial = useMemo(() => buildOrdering(events, seed), [events, seed]);
  const [list, setList] = useState(initial);
  const [checked, setChecked] = useState(false);
  const [round, setRound] = useState(seed);
  if (round !== seed) {
    // Nueva ronda: reiniciar la lista (sin efecto, durante el render)
    setRound(seed);
    setList(initial);
    setChecked(false);
  }
  const correct = [...list].sort((a, b) => a.year! - b.year!);
  const hits = list.filter((e, i) => correct[i].slug === e.slug).length;

  if (list.length < 2) return <p>Faltan tarjetas con fecha exacta para este juego.</p>;

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setList(next);
    setChecked(false);
  };

  return (
    <div>
      <p className="text-[17px]">Ordená de la más antigua (arriba) a la más reciente (abajo).</p>
      <ol className="mt-4 space-y-2">
        {list.map((e, i) => {
          const ok = checked && correct[i].slug === e.slug;
          return (
            <li
              key={e.slug}
              className={`pinned flex items-center gap-3 p-3 ${checked ? (ok ? 'study-row--right' : 'study-row--wrong') : ''}`}
              style={{ '--tilt': '0deg' } as CSSProperties}
            >
              <span className="marker tabular w-6 text-center text-xl text-kraft-700">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="font-bold">{e.title}</span>
                {checked && <span className="tabular block text-sm">{e.dateLabel || e.year}</span>}
              </span>
              <span className="flex shrink-0 gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir «${e.title}»`} className="study-move">
                  ↑
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label={`Bajar «${e.title}»`} className="study-move">
                  ↓
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <div aria-live="polite" className="mt-4 min-h-[1.5rem] font-bold">
        {checked && (hits === list.length ? '¡Perfecto! Todo en orden.' : `${hits} de ${list.length} en su lugar. Seguí moviendo.`)}
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" onClick={() => setChecked(true)} className="btn-ink">
          Comprobar
        </button>
        <button type="button" onClick={() => setSeed((s) => s + 1)} className="rounded border-2 border-ink px-4 py-2 font-bold hover:bg-kraft-100">
          Otra ronda
        </button>
      </div>
    </div>
  );
}
