import { describe, expect, it } from 'vitest';
import { seedEvents, seedLineage, seedPeople } from '@/content/seed';
import { buildOrdering, buildQuiz, datable, isChronological, type StudyEvent } from '@/lib/study';

const live = <T extends { status: string }>(x: T) => x.status === 'published';
const events: StudyEvent[] = seedEvents.filter(live);
const persons = seedPeople.filter((p) => live(p) && p.kind === 'persona');
const ids = new Set(persons.map((p) => p.slug));
const edges = seedLineage.filter((l) => live(l) && l.verified && l.type === 'alumno_de' && ids.has(l.from) && ids.has(l.to));
const input = { events, people: persons.map((p) => ({ slug: p.slug, name: p.name })), edges };

describe('modo estudio', () => {
  it('arma un quiz con respuestas correctas entre las opciones y sin repetir', () => {
    const q = buildQuiz(input, 1);
    expect(q.length).toBeGreaterThanOrEqual(6);
    for (const x of q) {
      expect(x.options).toContain(x.answer);
      expect(new Set(x.options).size).toBe(x.options.length);
      expect(x.options.length).toBe(4);
    }
    expect(new Set(q.map((x) => x.subject)).size).toBe(q.length);
  });

  it('sólo pregunta años de fechas seguras (no aproximadas)', () => {
    for (const x of buildQuiz(input, 3).filter((x) => x.kind === 'anio')) {
      const e = events.find((e) => e.title === x.subject)!;
      expect(e.approx).toBe(false);
      expect(String(e.year)).toBe(x.answer);
    }
  });

  it('la misma semilla da la misma ronda; otra semilla, otra', () => {
    expect(buildQuiz(input, 5)).toEqual(buildQuiz(input, 5));
    expect(buildQuiz(input, 5).map((q) => q.id)).not.toEqual(buildQuiz(input, 6).map((q) => q.id));
  });

  it('las preguntas de linaje usan sólo relaciones verificadas', () => {
    const lin = [1, 2, 3, 4].flatMap((s) => buildQuiz(input, s, 30)).filter((q) => q.kind !== 'anio');
    expect(lin.length).toBeGreaterThan(0);
    const names = new Map(persons.map((p) => [p.name, p.slug]));
    for (const q of lin) {
      const [student, teacher] = q.kind === 'alumno' ? [names.get(q.answer), names.get(q.subject)] : [names.get(q.subject), names.get(q.answer)];
      expect(edges.some((e) => e.from === student && e.to === teacher)).toBe(true);
    }
  });

  it('ordenar: tarjetas con años distintos y que no arrancan ordenadas', () => {
    for (let s = 1; s < 20; s++) {
      const list = buildOrdering(events, s);
      expect(list.length).toBe(5);
      expect(new Set(list.map((e) => e.year)).size).toBe(5);
      expect(isChronological(list)).toBe(false);
      for (const e of list) expect(datable([e]).length).toBe(1);
    }
  });
});
