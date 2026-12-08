'use client';

import { useId, useMemo, useState, type ReactNode } from 'react';
import { Markdown } from '@/components/ui/Markdown';
import { matchesQuery } from '@/lib/search';

const inputCls =
  'w-full rounded border-2 border-ink/70 bg-white px-3 py-2 text-base focus:border-ink disabled:bg-kraft-50 disabled:text-kraft-900';

export function Field({
  label,
  hint,
  error,
  required,
  children,
  id,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode;
  id?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  const hintId = hint ? `${fid}-hint` : undefined;
  const errId = error ? `${fid}-err` : undefined;
  return (
    <div className="space-y-1">
      <label htmlFor={fid} className="block font-bold">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children({ id: fid, 'aria-describedby': [hintId, errId].filter(Boolean).join(' ') || undefined, 'aria-invalid': !!error || undefined })}
      {hint && (
        <p id={hintId} className="text-sm text-kraft-900">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="text-sm font-bold text-red-900">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  hint,
  error,
  required,
  type = 'text',
  disabled,
  placeholder,
}: {
  label: string;
  value: string | number | null | undefined;
  onChange: (v: string) => void;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  type?: 'text' | 'number' | 'url' | 'email';
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {(p) => (
        <input
          {...p}
          type={type}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          inputMode={type === 'number' ? 'numeric' : undefined}
          className={inputCls}
        />
      )}
    </Field>
  );
}

export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
  hint,
  required,
  emptyLabel,
}: {
  label: string;
  value: T | '' | null | undefined;
  onChange: (v: T | '') => void;
  options: readonly { value: T; label: string }[];
  hint?: ReactNode;
  required?: boolean;
  emptyLabel?: string;
}) {
  return (
    <Field label={label} hint={hint} required={required}>
      {(p) => (
        <select {...p} value={value ?? ''} onChange={(e) => onChange(e.target.value as T | '')} className={inputCls}>
          {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function Checkbox({ label, checked, onChange, hint }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-ink" />
      <span>
        <span className="font-bold">{label}</span>
        {hint && <span className="block text-sm text-kraft-900">{hint}</span>}
      </span>
    </label>
  );
}

/** Lista de casillas con buscador, para elegir varias personas, fuentes, etc. */
export function MultiPick({
  label,
  options,
  value,
  onChange,
  hint,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  hint?: ReactNode;
}) {
  const [q, setQ] = useState('');
  const id = useId();
  const visible = useMemo(
    () => options.filter((o) => value.includes(o.value) || matchesQuery(o.label, q)).slice(0, 80),
    [options, q, value],
  );
  return (
    <fieldset className="space-y-1">
      <legend className="font-bold">{label}</legend>
      {hint && <p className="text-sm text-kraft-900">{hint}</p>}
      <input
        type="search"
        aria-label={`Buscar en ${label}`}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar…"
        className={`${inputCls} py-1.5 text-sm`}
      />
      <ul className="max-h-44 space-y-0.5 overflow-y-auto rounded border border-ink/30 bg-white p-2" id={id}>
        {visible.map((o) => (
          <li key={o.value}>
            <label className="flex cursor-pointer items-center gap-2 text-[15px]">
              <input
                type="checkbox"
                className="h-4 w-4 accent-ink"
                checked={value.includes(o.value)}
                onChange={(e) => onChange(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))}
              />
              {o.label}
            </label>
          </li>
        ))}
        {!visible.length && <li className="text-sm text-kraft-900">Sin resultados</li>}
      </ul>
    </fieldset>
  );
}

/** Texto en markdown con pestaña de vista previa. */
export function MarkdownField({
  label,
  value,
  onChange,
  rows = 10,
  hint,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  hint?: ReactNode;
  required?: boolean;
}) {
  const [preview, setPreview] = useState(false);
  return (
    <Field
      label={label}
      required={required}
      hint={
        hint ?? (
          <>
            Markdown: <code>**negrita**</code>, <code>*cursiva*</code>, <code>[link](https://…)</code>, <code>&gt; cita</code>,{' '}
            <code>- lista</code>.
          </>
        )
      }
    >
      {(p) => (
        <div>
          <div role="group" aria-label="Modo" className="mb-1 flex gap-1 text-sm">
            <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)} className="rounded px-2 py-0.5 font-bold aria-pressed:bg-ink aria-pressed:text-paper">
              Escribir
            </button>
            <button type="button" aria-pressed={preview} onClick={() => setPreview(true)} className="rounded px-2 py-0.5 font-bold aria-pressed:bg-ink aria-pressed:text-paper">
              Vista previa
            </button>
          </div>
          {preview ? (
            <div className="min-h-24 rounded border-2 border-dashed border-ink/40 bg-white p-3">
              {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-kraft-900">(vacío)</p>}
            </div>
          ) : (
            <textarea {...p} rows={rows} value={value} required={required} onChange={(e) => onChange(e.target.value)} className={`${inputCls} font-mono text-[15px]`} />
          )}
        </div>
      )}
    </Field>
  );
}

export function FileInput({
  label,
  accept,
  onChange,
  hint,
  progress,
  required,
}: {
  label: string;
  accept: string;
  onChange: (f: File | null) => void;
  hint?: ReactNode;
  progress?: number | null;
  required?: boolean;
}) {
  return (
    <Field label={label} hint={hint} required={required}>
      {(p) => (
        <div>
          <input
            {...p}
            type="file"
            accept={accept}
            required={required}
            onChange={(e) => onChange(e.target.files?.[0] ?? null)}
            className="block w-full text-sm file:mr-3 file:rounded file:border-2 file:border-ink file:bg-paper file:px-3 file:py-1.5 file:font-bold"
          />
          {progress != null && (
            <progress value={progress} max={100} className="mt-2 h-2 w-full accent-ink" aria-label="Progreso de subida">
              {progress}%
            </progress>
          )}
        </div>
      )}
    </Field>
  );
}

/** Estado y verificación, comunes a todo lo editable. */
export function StatusFields({
  status,
  verified,
  onStatus,
  onVerified,
}: {
  status: 'draft' | 'published';
  verified: boolean;
  onStatus: (s: 'draft' | 'published') => void;
  onVerified: (v: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-3 rounded border-2 border-dashed border-ink/40 p-3">
      <fieldset>
        <legend className="font-bold">Estado</legend>
        <div className="mt-1 flex gap-4">
          {(['draft', 'published'] as const).map((s) => (
            <label key={s} className="flex items-center gap-1.5">
              <input type="radio" checked={status === s} onChange={() => onStatus(s)} className="h-4 w-4 accent-ink" />
              {s === 'draft' ? 'Borrador' : 'Publicado'}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-bold">Verificación</legend>
        <div className="mt-1 flex gap-4">
          <label className="flex items-center gap-1.5">
            <input type="radio" checked={verified} onChange={() => onVerified(true)} className="h-4 w-4 accent-ink" />✔ Verificado
          </label>
          <label className="flex items-center gap-1.5">
            <input type="radio" checked={!verified} onChange={() => onVerified(false)} className="h-4 w-4 accent-ink" />⚠ A verificar
          </label>
        </div>
      </fieldset>
    </div>
  );
}

export function FormActions({
  saving,
  onCancel,
  submitLabel = 'Guardar',
  extra,
}: {
  saving: boolean;
  onCancel: () => void;
  submitLabel?: string;
  extra?: ReactNode;
}) {
  return (
    <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-3 border-t-2 border-kraft-200 bg-paper px-5 py-3 sm:-mx-8 sm:px-8">
      <button type="submit" disabled={saving} className="marker rounded bg-ink px-5 py-2 text-paper disabled:opacity-60">
        {saving ? 'Guardando…' : submitLabel}
      </button>
      <button type="button" onClick={onCancel} className="rounded border-2 border-ink px-4 py-2 font-bold">
        Cancelar
      </button>
      <span className="flex-1" />
      {extra}
    </div>
  );
}

export function FormError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded border-2 border-red-900 bg-red-50 p-3 font-bold text-red-900">
      {error}
    </p>
  );
}

/** Convierte el texto de un campo numérico en número o null. */
export function toInt(v: string): number | null {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}
