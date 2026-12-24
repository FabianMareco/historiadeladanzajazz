import Link from 'next/link';
import '@/app/globals.css';

/** 404 fuera de las rutas con idioma (no tiene layout propio). */
export default function GlobalNotFound() {
  return (
    <html lang="es">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: '4rem 1rem', textAlign: 'center' }}>
        <h1>Página no encontrada</h1>
        <p>
          <Link href="/">Volver al inicio</Link>
        </p>
      </body>
    </html>
  );
}
