'use server';

import { updateTag } from 'next/cache';
import { verifyAdminToken } from '@/lib/firebase/admin';
import { CONTENT_TAG } from '@/lib/content/tags';

/**
 * Se llama desde el admin después de guardar en Firestore, para que las páginas
 * públicas (cacheadas) muestren el cambio enseguida.
 */
export async function revalidateContent(idToken: string): Promise<{ ok: boolean }> {
  const email = await verifyAdminToken(idToken);
  if (!email) return { ok: false };
  updateTag(CONTENT_TAG);
  return { ok: true };
}
