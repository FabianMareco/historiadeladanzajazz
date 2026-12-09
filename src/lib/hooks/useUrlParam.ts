'use client';

import { useState, useSyncExternalStore } from 'react';

const noSubscribe = () => () => {};

/**
 * Lee un parámetro de la URL sin `useSearchParams`, para que la página se genere completa
 * en el servidor (con `useSearchParams` todo lo que está debajo se dibuja recién en el navegador).
 * Devuelve `undefined` mientras se hidrata y el valor real justo después.
 */
export function useUrlParam(key: string): string | null | undefined {
  return useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get(key),
    () => undefined,
  );
}

/**
 * Estado que arranca con el valor por defecto y, al hidratar, toma una sola vez
 * el valor de la URL (ej. ?persona=jack-cole). Después es estado propio del componente.
 */
export function useStateFromUrl<T>(key: string, parse: (v: string | null) => T, fallback: T) {
  const fromUrl = useUrlParam(key);
  const [value, setValue] = useState<T>(fallback);
  const [synced, setSynced] = useState(false);
  if (!synced && fromUrl !== undefined) {
    setSynced(true);
    setValue(parse(fromUrl));
  }
  return [value, setValue] as const;
}
