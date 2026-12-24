/**
 * Modo estudio: preguntas generadas automáticamente desde las tarjetas y el linaje.
 * Lógica pura y con semilla (mismo resultado en servidor y cliente para una misma ronda).
 */

export type StudyEvent = {
  slug: string;
  title: string;
  year: number | null;
  approx: boolean;
  dateLabel: string;
  summary: string;
};

export type StudyEdge = { from: string; to: string };
export type StudyPerson = { slug: string; name: string };

export type Question = {
  id: string;
  kind: 'anio' | 'alumno' | 'maestro';
  prompt: string;
  /** Texto destacado de la pregunta (título de la tarjeta o nombre). */
  subject: string;
  options: string[];
  answer: string;
  /** Para "ver más" después de responder. */
  href: string;
  explain: string;
};

/** Generador pseudoaleatorio con semilla (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: readonly T[], rand: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Tarjetas con año seguro (no aproximado): sirven para preguntar "¿en qué año?" y para ordenar. */
export const datable = (events: StudyEvent[]) => events.filter((e) => e.year != null && !e.approx);

function yearOptions(answer: number, pool: number[], rand: () => number): number[] {
  const out = new Set<number>([answer]);
  // Primero años reales de otras tarjetas cercanas; si faltan, años vecinos plausibles
  for (const y of shuffle(
    pool.filter((y) => y !== answer && Math.abs(y - answer) <= 60),
    rand,
  )) {
    if (out.size >= 4) break;
    out.add(y);
  }
  const deltas = shuffle([-12, -7, -4, -2, 3, 5, 8, 11, 15], rand);
  for (const d of deltas) {
    if (out.size >= 4) break;
    out.add(answer + d);
  }
  return shuffle([...out], rand);
}

export function buildQuiz(
  input: { events: StudyEvent[]; people: StudyPerson[]; edges: StudyEdge[] },
  seed: number,
  size = 8,
): Question[] {
  const rand = rng(seed);
  const name = new Map(input.people.map((p) => [p.slug, p.name]));
  const qs: Question[] = [];

  const dated = datable(input.events);
  const pool = [...new Set(dated.map((e) => e.year!))];
  for (const e of dated) {
    qs.push({
      id: `anio-${e.slug}`,
      kind: 'anio',
      prompt: '¿En qué año?',
      subject: e.title,
      options: yearOptions(e.year!, pool, rand).map(String),
      answer: String(e.year),
      href: `/evento/${e.slug}`,
      explain: `${e.title}: ${e.dateLabel || e.year}.`,
    });
  }

  // Linaje: sólo relaciones maestro/a → alumno/a entre personas conocidas
  const edges = input.edges.filter((e) => name.has(e.from) && name.has(e.to));
  const persons = [...name.keys()];
  const teachersOf = (s: string) => new Set(edges.filter((e) => e.from === s).map((e) => e.to));
  const studentsOf = (s: string) => new Set(edges.filter((e) => e.to === s).map((e) => e.from));
  for (const e of edges) {
    const wrongStudents = shuffle(
      persons.filter((p) => p !== e.to && !studentsOf(e.to).has(p)),
      rand,
    ).slice(0, 3);
    if (wrongStudents.length === 3)
      qs.push({
        id: `alumno-${e.from}-${e.to}`,
        kind: 'alumno',
        prompt: '¿Quién fue alumno/a de…?',
        subject: name.get(e.to)!,
        options: shuffle([e.from, ...wrongStudents], rand).map((s) => name.get(s)!),
        answer: name.get(e.from)!,
        href: `/linaje?persona=${e.from}`,
        explain: `${name.get(e.from)} fue alumno/a de ${name.get(e.to)}.`,
      });
    const wrongTeachers = shuffle(
      persons.filter((p) => p !== e.from && !teachersOf(e.from).has(p)),
      rand,
    ).slice(0, 3);
    if (wrongTeachers.length === 3)
      qs.push({
        id: `maestro-${e.from}-${e.to}`,
        kind: 'maestro',
        prompt: '¿De quién fue alumno/a…?',
        subject: name.get(e.from)!,
        options: shuffle([e.to, ...wrongTeachers], rand).map((s) => name.get(s)!),
        answer: name.get(e.to)!,
        href: `/linaje?persona=${e.from}`,
        explain: `${name.get(e.from)} fue alumno/a de ${name.get(e.to)}.`,
      });
  }

  // Mezcla equilibrada: alternar años y linaje mientras haya de los dos
  const years = shuffle(
    qs.filter((q) => q.kind === 'anio'),
    rand,
  );
  const lin = shuffle(
    qs.filter((q) => q.kind !== 'anio'),
    rand,
  );
  const out: Question[] = [];
  while (out.length < size && (years.length || lin.length)) {
    const next = (out.length % 2 === 0 ? years.shift() : lin.shift()) ?? years.shift() ?? lin.shift();
    if (next && !out.some((q) => q.subject === next.subject)) out.push(next);
  }
  return out;
}

/** Ronda de "ordenar cronológicamente": n tarjetas con años distintos, mezcladas. */
export function buildOrdering(events: StudyEvent[], seed: number, n = 5): StudyEvent[] {
  const rand = rng(seed * 7 + 3);
  const byYear = new Map<number, StudyEvent>();
  for (const e of shuffle(datable(events), rand)) if (!byYear.has(e.year!)) byYear.set(e.year!, e);
  const picked = shuffle([...byYear.values()], rand).slice(0, n);
  // Que no salga ya ordenado
  const mixed = shuffle(picked, rand);
  const sorted = isChronological(mixed);
  return sorted && mixed.length > 1 ? [mixed[1], mixed[0], ...mixed.slice(2)] : mixed;
}

export const isChronological = (list: StudyEvent[]) => list.every((e, i) => i === 0 || (list[i - 1].year ?? 0) <= (e.year ?? 0));
