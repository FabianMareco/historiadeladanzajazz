'use client';

import { useCallback, useMemo } from 'react';
import { revalidateContent } from '@/lib/actions/revalidate';
import { useAuth } from '@/lib/auth/AuthProvider';
import { firebaseKit, type FirebaseKit } from '@/lib/firebase/lazy';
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

/** Firebase ya cargado: las acciones sólo se usan con sesión de admin. */
function kit(): FirebaseKit {
  const k = firebaseKit();
  if (!k) throw new Error('Firebase no está disponible. Iniciá sesión de nuevo.');
  return k;
}
const db = () => kit().clients.db;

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
      const r = kit().fs.doc(db(), name, id);
      if (isNew) {
        await kit().fs.runTransaction(db(), async (tx) => {
          const snap = await tx.get(r);
          if (snap.exists()) throw new Error(`Ya existe un elemento con el identificador «${id}». Cambiá el slug.`);
          tx.set(r, clean({ ...data, deletedAt: null, createdAt: kit().fs.serverTimestamp(), updatedAt: kit().fs.serverTimestamp() }));
        });
      } else {
        await kit().fs.setDoc(r, clean({ ...data, updatedAt: kit().fs.serverTimestamp() }), { merge: true });
      }
      await refresh();
    }

    async function patch(name: CollectionName, id: string, data: Record<string, unknown>) {
      await kit().fs.updateDoc(kit().fs.doc(db(), name, id), clean({ ...data, updatedAt: kit().fs.serverTimestamp() }));
      await refresh();
    }

    /** Borrado lógico: va a la papelera. */
    const trash = (name: CollectionName, id: string) => patch(name, id, { deletedAt: kit().fs.serverTimestamp() });
    const restore = (name: CollectionName, id: string) => patch(name, id, { deletedAt: null });

    /** Borrado definitivo (sólo desde la papelera). Borra también los archivos subidos. */
    async function destroy(name: CollectionName, id: string) {
      const r = kit().fs.doc(db(), name, id);
      const snap = await kit().fs.getDoc(r);
      const media = (snap.data()?.media ?? []) as MediaItem[];
      const photo = snap.data()?.photo as MediaItem | undefined;
      await kit().fs.deleteDoc(r);
      await Promise.all([...media, ...(photo ? [photo] : [])].map((m) => removeFile(m.storagePath)));
      await refresh();
    }

    async function removeFile(storagePath?: string) {
      const fb = firebaseKit()?.clients;
      if (!storagePath || !fb) return;
      await kit().st.deleteObject(kit().st.ref(fb.storage, storagePath)).catch(() => undefined);
    }

    /** Sube un archivo a Storage. Devuelve la URL pública y la ruta. */
    function upload(file: File, folder: UploadFolder, owner: string, onProgress?: (pct: number) => void) {
      return (async () => {
        const fb = kit().clients;
        const data = folder === 'images' ? await shrinkImage(file) : file;
        const ext = data.type === 'image/webp' && !file.name.endsWith('.webp') ? '.webp' : '';
        const safe = file.name.replace(/\.[^.]+$/, (m) => (ext ? '' : m)).replace(/[^\w.-]+/g, '_');
        const storagePath = `${folder}/${owner}/${newId()}-${safe}${ext}`;
        const task = kit().st.uploadBytesResumable(kit().st.ref(fb.storage, storagePath), data, {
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
              resolve({ url: await kit().st.getDownloadURL(task.snapshot.ref), storagePath });
            },
          );
        });
      })();
    }

    /** Agrega un medio (foto, video, material) a un evento o persona. */
    async function addMedia(name: 'events' | 'people', id: string, item: MediaItem) {
      if (name === 'people') await patch('people', id, { photo: item });
      else await patch('events', id, { media: kit().fs.arrayUnion(clean(item)) });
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
        const batch = kit().fs.writeBatch(db());
        for (const d of docs.slice(i, i + 400)) {
          const deletedAt = d.data.deletedAt ? kit().fs.Timestamp.fromDate(new Date(String(d.data.deletedAt))) : null;
          batch.set(kit().fs.doc(db(), d.name, d.id), clean({ ...d.data, deletedAt, updatedAt: kit().fs.serverTimestamp() }), { merge: true });
        }
        await batch.commit();
      }
      await refresh();
    }

    async function setAdmin(email: string, add: boolean, by: string) {
      const r = kit().fs.doc(db(), 'admins', email.trim().toLowerCase());
      if (add) await kit().fs.setDoc(r, { addedAt: kit().fs.serverTimestamp(), addedBy: by });
      else await kit().fs.deleteDoc(r);
    }

    return { save, patch, trash, restore, destroy, upload, addMedia, setMedia, removeFile, reorder, importDocs, setAdmin, refresh };
  }, [refresh]);
}

export type AdminActions = ReturnType<typeof useAdminActions>;
