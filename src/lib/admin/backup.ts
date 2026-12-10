import {
  eventSchema,
  lineageEdgeSchema,
  noteSchema,
  personSchema,
  placeSchema,
  sourceSchema,
  styleSchema,
  pageSchema,
} from '@/lib/schema';
import type { z } from 'zod';

export const BACKUP_COLLECTIONS = {
  events: eventSchema,
  people: personSchema,
  lineage: lineageEdgeSchema,
  places: placeSchema,
  sources: sourceSchema,
  notes: noteSchema,
  styles: styleSchema,
  pages: pageSchema,
} as const;

export type BackupCollection = keyof typeof BACKUP_COLLECTIONS;
export type BackupFile = {
  app: 'historia-danza-jazz';
  version: 1;
  exportedAt: string;
  collections: Partial<Record<BackupCollection, ({ id: string } & Record<string, unknown>)[]>>;
};

export function buildBackup(collections: BackupFile['collections'], now = new Date()): BackupFile {
  return { app: 'historia-danza-jazz', version: 1, exportedAt: now.toISOString(), collections };
}

export type ImportDoc = { name: BackupCollection; id: string; data: Record<string, unknown> };

/** Valida un backup. Devuelve los documentos válidos y la lista de problemas (no se importa lo inválido). */
export function parseBackup(json: unknown): { docs: ImportDoc[]; errors: string[] } {
  const errors: string[] = [];
  const docs: ImportDoc[] = [];
  const file = json as Partial<BackupFile>;
  if (!file || file.app !== 'historia-danza-jazz' || typeof file.collections !== 'object' || !file.collections) {
    return { docs, errors: ['El archivo no es un backup de Historia de la Danza Jazz.'] };
  }
  for (const [name, list] of Object.entries(file.collections)) {
    const schema = BACKUP_COLLECTIONS[name as BackupCollection] as z.ZodType | undefined;
    if (!schema) {
      errors.push(`Colección desconocida «${name}»: se ignora.`);
      continue;
    }
    if (!Array.isArray(list)) {
      errors.push(`«${name}» no es una lista.`);
      continue;
    }
    for (const raw of list) {
      const { id, ...rest } = (raw ?? {}) as { id?: unknown } & Record<string, unknown>;
      if (typeof id !== 'string' || !id || id.includes('/')) {
        errors.push(`${name}: un elemento no tiene id válido.`);
        continue;
      }
      const parsed = schema.safeParse(rest);
      if (!parsed.success) {
        const i = parsed.error.issues[0];
        errors.push(`${name}/${id}: ${i?.path.join('.')} ${i?.message}`);
        continue;
      }
      // Las fechas del servidor se regeneran; deletedAt se conserva (papelera)
      const data = { ...(parsed.data as Record<string, unknown>) };
      delete data.createdAt;
      delete data.updatedAt;
      docs.push({ name: name as BackupCollection, id, data });
    }
  }
  return { docs, errors };
}
