'use client';

import { collection, getDocs } from 'firebase/firestore';
import { useState } from 'react';
import { useAdminActions } from '@/lib/admin/actions';
import { BACKUP_COLLECTIONS, buildBackup, parseBackup, type BackupFile, type ImportDoc } from '@/lib/admin/backup';
import { getFirebase } from '@/lib/firebase/client';
import { plain } from '@/lib/plain';

export function BackupPanel() {
  const actions = useAdminActions();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<{ docs: ImportDoc[]; errors: string[]; fileName: string } | null>(null);

  async function exportAll() {
    setBusy(true);
    setMessage(null);
    try {
      const fb = getFirebase()!;
      const collections: BackupFile['collections'] = {};
      for (const name of Object.keys(BACKUP_COLLECTIONS) as (keyof typeof BACKUP_COLLECTIONS)[]) {
        const snap = await getDocs(collection(fb.db, name));
        collections[name] = snap.docs.map((d) => ({ ...(plain(d.data()) as Record<string, unknown>), id: d.id }));
      }
      const file = buildBackup(collections);
      const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `historia-danza-jazz-backup-${file.exportedAt.slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      const total = Object.values(collections).reduce((n, l) => n + (l?.length ?? 0), 0);
      setMessage(`Backup descargado: ${total} elementos. Los archivos (fotos, PDF) quedan en Storage; el backup guarda sus links.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'No se pudo exportar.');
    } finally {
      setBusy(false);
    }
  }

  async function readFile(file: File | undefined) {
    setMessage(null);
    setPending(null);
    if (!file) return;
    try {
      const { docs, errors } = parseBackup(JSON.parse(await file.text()));
      setPending({ docs, errors, fileName: file.name });
    } catch {
      setMessage('El archivo no es un JSON válido.');
    }
  }

  async function confirmImport() {
    if (!pending) return;
    setBusy(true);
    try {
      await actions.importDocs(pending.docs);
      setMessage(`Importados ${pending.docs.length} elementos.`);
      setPending(null);
    } catch (e) {
      setMessage(e instanceof Error ? `Error al importar: ${e.message}` : 'No se pudo importar.');
    } finally {
      setBusy(false);
    }
  }

  const counts = pending
    ? Object.entries(pending.docs.reduce<Record<string, number>>((acc, d) => ({ ...acc, [d.name]: (acc[d.name] ?? 0) + 1 }), {}))
    : [];

  return (
    <section aria-labelledby="backup" className="space-y-3">
      <h2 id="backup" className="marker text-3xl">
        Backup
      </h2>
      <p>Exportá todo el contenido en un archivo JSON. Guardalo en un lugar seguro (por ejemplo, tu Drive).</p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={exportAll} className="marker rounded bg-ink px-4 py-2 text-paper disabled:opacity-60">
          Exportar JSON
        </button>
        <label className="cursor-pointer rounded border-2 border-ink px-4 py-2 font-bold">
          Importar JSON…
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => readFile(e.target.files?.[0])} />
        </label>
      </div>
      {pending && (
        <div className="space-y-2 rounded border-2 border-dashed border-ink/60 bg-paper/80 p-3" role="region" aria-label="Confirmar importación">
          <p className="font-bold">«{pending.fileName}»: se van a importar {pending.docs.length} elementos.</p>
          <ul className="text-sm">
            {counts.map(([name, n]) => (
              <li key={name}>
                {name}: {n}
              </li>
            ))}
          </ul>
          <p className="text-sm">
            Los elementos con el mismo identificador se <strong>actualizan</strong>; nada se borra.
          </p>
          {pending.errors.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer font-bold text-red-900">{pending.errors.length} elementos con problemas (no se importan)</summary>
              <ul className="mt-1 list-disc pl-5">
                {pending.errors.slice(0, 50).map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="flex gap-2">
            <button type="button" disabled={busy || !pending.docs.length} onClick={confirmImport} className="marker rounded bg-ink px-4 py-2 text-paper disabled:opacity-60">
              {busy ? 'Importando…' : 'Importar'}
            </button>
            <button type="button" onClick={() => setPending(null)} className="rounded border-2 border-ink px-4 py-2 font-bold">
              Cancelar
            </button>
          </div>
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
