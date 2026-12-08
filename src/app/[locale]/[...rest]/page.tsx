import { notFound } from 'next/navigation';

/** Cualquier ruta desconocida dentro del idioma → 404 con el diseño del sitio. */
export default function CatchAll() {
  notFound();
}
