import { describe, expect, it } from 'vitest';
import { seedEvents, seedPeople } from '@/content/seed';
import { buildBackup, parseBackup } from '@/lib/admin/backup';

describe('backup', () => {
  it('ida y vuelta: exportar e importar conserva los datos', () => {
    const file = buildBackup({
      events: seedEvents.map((e) => ({ ...e, id: e.slug })),
      people: seedPeople.map((p) => ({ ...p, id: p.slug })),
    });
    const { docs, errors } = parseBackup(JSON.parse(JSON.stringify(file)));
    expect(errors).toEqual([]);
    expect(docs).toHaveLength(seedEvents.length + seedPeople.length);
    const cakewalk = docs.find((d) => d.id === 'cakewalk')!;
    expect(cakewalk.name).toBe('events');
    expect(cakewalk.data.title).toBe('Cakewalk');
    expect(cakewalk.data.createdAt).toBeUndefined();
  });

  it('rechaza archivos ajenos y reporta elementos inválidos sin frenar el resto', () => {
    expect(parseBackup({ foo: 1 }).errors[0]).toMatch(/no es un backup/);
    const { docs, errors } = parseBackup({
      app: 'historia-danza-jazz',
      version: 1,
      collections: {
        events: [{ id: 'malo', title: '' }, { ...seedEvents[0], id: seedEvents[0].slug }],
        hackeo: [{ id: 'x' }],
        people: [{ id: 'a/b', name: 'X' }],
      },
    });
    expect(docs).toHaveLength(1);
    expect(errors).toHaveLength(3);
  });
});
