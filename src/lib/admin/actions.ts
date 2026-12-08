'use client';

import {
  arrayUnion,
  deleteDoc,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { useCallback, useMemo } from 'react';
import { revalidateContent } from '@/lib/actions/revalidate';
import { useAuth } from '@/lib/auth/AuthProvider';
import { getFirebase } from '@/lib/firebase/client';
import type { MediaItem } from '@/lib/schema';

export type CollectionName = 'events' | 'people' | 'places' | 'sources' | 'notes' | 'lineage' | 'styles' | 'pages';
export type UploadFolder = 'images' | 'videos' | 'materials';

/** Firestore no acepta `undefined`: se quitan esas claves (en profundidad). */
export function clean<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clean) as T;
  if (value && typeof value === 'object' && value.constructor === Object) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, clean(v)]),
    ) as T;
  }
  return value;
}

function db(): Firestore {
  const fb = getFirebase();
  if (!fb) throw new Error('Firebase no está configurado');
  return fb.db;
}

/** Reduce fotos grandes antes de subirlas (lado mayor ≤ 2000 px, WebP). */
async function shrinkImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.size < 400_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.85));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Operaciones de edición. Cada escritura refresca las páginas públicas. */
export function useAdminActions() {
  const { getIdToken } = useAuth();

  const refresh = useCallback(async () => {
    const token = await getIdToken();
    if (token) await revalidateContent(token).catch(() => undefined);
  }, [getIdToken]);

  return useMemo(() => {
    /** Crea o actualiza un documento. `isNew` falla si el id ya existe (evita pisar otro). */
    async function save(name: CollectionName, id: string, data: Record<string, unknown>, isNew: boolean) {
      const r = doc(db(), name, id);
      if (isNew) {
        await runTransaction(db(), async (tx) => {
          const snap = await tx.get(r);
          if (snap.exists()) throw new Error(`Ya existe un elemento con el identificador «${id}». Cambiá el slug.`);
          tx.set(r, clean({ ...data, deletedAt: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
        });
      } else {
        await setDoc(r, clean({ ...data, updatedAt: serverTimestamp() }), { merge: true });
      }
      await refresh();
    }

    async function patch(name: CollectionName, id: string, data: Record<string, unknown>) {
      await updateDoc(doc(db(), name, id), clean({ ...data, updatedAt: serverTimestamp() }));
      await refresh();
    }

    /** Borrado lógico: va a la papelera. */
    const trash = (name: CollectionName, id: string) => patch(name, id, { deletedAt: serverTimestamp() });
    const restore = (name: CollectionName, id: string) => patch(name, id, { deletedAt: null });

    /** Borrado definitivo (sólo desde la papelera). Borra también los archivos subidos. */
    async function destroy(name: CollectionName, id: string) {
      const r = doc(db(), name, id);
      const snap = await getDoc(r);
      const media = (snap.data()?.media ?? []) as MediaItem[];
      const photo = snap.data()?.photo as MediaItem | undefined;
      await deleteDoc(r);
      await Promise.all([...media, ...(photo ? [photo] : [])].map((m) => removeFile(m.storagePath)));
      await refresh();
    }

    async function removeFile(storagePath?: string) {
      const fb = getFirebase();
      if (!storagePath || !fb) return;
      await deleteObject(ref(fb.storage, storagePath)).catch(() => undefined);
    }

    /** Sube un archivo a Storage. Devuelve la URL pública y la ruta. */
    function upload(file: File, folder: UploadFolder, owner: string, onProgress?: (pct: number) => void) {
      return (async () => {
        const fb = getFirebase();
        if (!fb) throw new Error('Firebase no está configurado');
        const data = folder === 'images' ? await shrinkImage(file) : file;
        const ext = data.type === 'image/webp' && !file.name.endsWith('.webp') ? '.webp' : '';
        const safe = file.name.replace(/\.[^.]+$/, (m) => (ext ? '' : m)).replace(/[^\w.-]+/g, '_');
        const storagePath = `${folder}/${owner}/${newId()}-${safe}${ext}`;
        const task = uploadBytesResumable(ref(fb.storage, storagePath), data, {
          contentType: data.type || file.type,
          cacheControl: 'public, max-age=31536000, immutable',
        });
        return new Promise<{ url: string; storagePath: string }>((resolve, reject) => {
          task.on(
            'state_changed',
            (s) => onProgress?.(Math.round((s.bytesTransferred / s.totalBytes) * 100)),
            (err) =>
              reject(
                new Error(
                  err.code === 'storage/unauthorized'
                    ? 'Storage rechazó el archivo (tipo o tamaño no permitido).'
                    : `No se pudo subir: ${err.message}`,
                ),
              ),
            async () => {
              resolve({ url: await getDownloadURL(task.snapshot.ref), storagePath });
            },
          );
        });
      })();
    }

    /** Agrega un medio (foto, video, material) a un evento o persona. */
    async function addMedia(name: 'events' | 'people', id: string, item: MediaItem) {
      if (name === 'people') await patch('people', id, { photo: item });
      else await patch('events', id, { media: arrayUnion(clean(item)) });
    }

    /** Reemplaza la lista de medios (editar pie, reordenar o quitar). Borra archivos quitados. */
    async function setMedia(id: string, media: MediaItem[], removed: MediaItem[] = []) {
      await patch('events', id, { media });
      await Promise.all(removed.map((m) => removeFile(m.storagePath)));
    }

    async function reorder(id: string, order: number) {
      await patch('events', id, { order });
    }

    /** Importa un backup: escribe por lotes (merge, no borra lo que no viene en el archivo). */
    async function importDocs(docs: { name: CollectionName; id: string; data: Record<string, unknown> }[]) {
      for (let i = 0; i < docs.length; i += 400) {
        const batch = writeBatch(db());
        for (const d of docs.slice(i, i + 400)) {
          const deletedAt = d.data.deletedAt ? Timestamp.fromDate(new Date(String(d.data.deletedAt))) : null;
          batch.set(doc(db(), d.name, d.id), clean({ ...d.data, deletedAt, updatedAt: serverTimestamp() }), { merge: true });
        }
        await batch.commit();
      }
      await refresh();
    }

    async function setAdmin(email: string, add: boolean, by: string) {
      const r = doc(db(), 'admins', email.trim().toLowerCase());
      if (add) await setDoc(r, { addedAt: serverTimestamp(), addedBy: by });
      else await deleteDoc(r);
    }

    return { save, patch, trash, restore, destroy, upload, addMedia, setMedia, removeFile, reorder, importDocs, setAdmin, refresh };
  }, [refresh]);
}

export type AdminActions = ReturnType<typeof useAdminActions>;
