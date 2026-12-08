'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { newId, useAdminActions, type UploadFolder } from '@/lib/admin/actions';
import { useLive } from '@/lib/admin/AdminData';
import { detectMediaType } from '@/lib/media';
import { mediaItemSchema, type MediaItem } from '@/lib/schema';
import { FileInput, FormActions, FormError, Select, TextInput } from '../fields';

type Props = { mediaType: 'image' | 'video' | 'material'; eventId?: string; onDone: () => void };

const ACCEPT = {
  image: 'image/jpeg,image/png,image/webp,image/avif,image/gif',
  video: 'video/mp4,video/webm',
  material: 'application/pdf,image/*,audio/*,text/plain',
};
const MAX_MB = { image: 10, video: 50, material: 25 };
const FOLDER: Record<Props['mediaType'], UploadFolder> = { image: 'images', video: 'videos', material: 'materials' };

export default function MediaForm({ mediaType, eventId, onDone }: Props) {
  const events = useLive('events');
  const actions = useAdminActions();
  const [target, setTarget] = useState(eventId ?? '');
  const [mode, setMode] = useState<'link' | 'file'>(mediaType === 'image' ? 'file' : 'link');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [credit, setCredit] = useState('');
  const [alt, setAlt] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eventOptions = useMemo(
    () => events.map((e) => ({ value: e.id, label: `${e.dateLabel || e.year || 's/f'} · ${e.title}${e.status === 'draft' ? ' (borrador)' : ''}` })),
    [events],
  );

  const detected = url ? detectMediaType(url) : null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!target) return setError('Elegí la tarjeta.');
    if (mode === 'file' && !file) return setError('Elegí un archivo.');
    if (file && file.size > MAX_MB[mediaType] * 1024 * 1024) return setError(`El archivo supera ${MAX_MB[mediaType]} MB.`);
    if (mediaType === 'video' && mode === 'link' && detected && !['youtube', 'vimeo', 'drive', 'video'].includes(detected)) {
      return setError('No reconozco ese link como video de YouTube, Vimeo o Google Drive.');
    }
    setSaving(true);
    try {
      let item: MediaItem;
      if (mode === 'file' && file) {
        const up = await actions.upload(file, FOLDER[mediaType], target, setProgress);
        item = {
          id: newId(),
          type: mediaType === 'image' ? 'image' : mediaType === 'video' ? 'video' : file.type === 'application/pdf' ? 'pdf' : 'link',
          url: up.url,
          storagePath: up.storagePath,
          caption,
          credit,
          ...(mediaType === 'image' ? { alt } : {}),
          ...(mediaType === 'material' ? { kind: 'material' as const } : {}),
        };
      } else {
        item = {
          id: newId(),
          type: mediaType === 'material' ? (detected === 'pdf' ? 'pdf' : 'link') : (detected ?? 'link'),
          url: url.trim(),
          caption,
          credit,
          ...(mediaType === 'image' ? { alt } : {}),
          ...(mediaType === 'material' ? { kind: 'material' as const } : {}),
        };
      }
      const parsed = mediaItemSchema.safeParse(item);
      if (!parsed.success) {
        // Si ya se subió el archivo y falla la validación, se borra
        if (item.storagePath) await actions.removeFile(item.storagePath);
        throw new Error(parsed.error.issues[0]?.message ?? 'Datos inválidos');
      }
      await actions.addMedia('events', target, parsed.data);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
      setProgress(null);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {!eventId && (
        <Select label="Tarjeta" value={target} onChange={setTarget} options={eventOptions} emptyLabel="Elegí una tarjeta…" required />
      )}

      {mediaType !== 'image' && (
        <div role="radiogroup" aria-label="Origen" className="flex gap-4">
          <label className="flex items-center gap-1.5 font-bold">
            <input type="radio" checked={mode === 'link'} onChange={() => setMode('link')} className="h-4 w-4 accent-ink" />
            {mediaType === 'video' ? 'Link (YouTube, Vimeo, Drive)' : 'Link'}
          </label>
          <label className="flex items-center gap-1.5 font-bold">
            <input type="radio" checked={mode === 'file'} onChange={() => setMode('file')} className="h-4 w-4 accent-ink" />
            Subir archivo
          </label>
        </div>
      )}

      {mode === 'link' ? (
        <TextInput
          label="URL"
          type="url"
          value={url}
          onChange={setUrl}
          required
          placeholder="https://"
          hint={detected ? `Detectado: ${detected}` : mediaType === 'video' ? 'Pegá el link tal cual lo copiás del navegador.' : undefined}
        />
      ) : (
        <FileInput
          label="Archivo"
          accept={ACCEPT[mediaType]}
          onChange={setFile}
          progress={progress}
          required
          hint={
            mediaType === 'image'
              ? `Hasta ${MAX_MB.image} MB. Las fotos grandes se achican automáticamente antes de subirlas.`
              : `Hasta ${MAX_MB[mediaType]} MB.${mediaType === 'video' ? ' Para videos largos, mejor un link de YouTube.' : ''}`
          }
        />
      )}

      <TextInput label={mediaType === 'material' ? 'Nombre del material' : 'Pie'} value={caption} onChange={setCaption} required={mediaType === 'material'} />
      <TextInput
        label="Crédito"
        value={credit}
        onChange={setCredit}
        required={mediaType === 'image'}
        hint={mediaType === 'image' ? 'Obligatorio: autor/a de la foto, archivo o colección, y derechos.' : undefined}
      />
      {mediaType === 'image' && (
        <TextInput
          label="Texto alternativo"
          value={alt}
          onChange={setAlt}
          required
          hint="Describí la foto para quien no la ve (lectores de pantalla). Ej.: «Jack Cole en un salto, con los brazos abiertos»."
        />
      )}

      <FormError error={error} />
      <FormActions saving={saving} onCancel={onDone} submitLabel={saving && progress != null ? `Subiendo ${progress}%` : 'Agregar'} />
    </form>
  );
}
