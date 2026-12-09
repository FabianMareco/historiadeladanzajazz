import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Historia de la Danza Jazz',
    short_name: 'Danza Jazz',
    description: 'Un tablero de investigación vivo: la historia de la danza jazz desde sus raíces africanas hasta la Argentina.',
    lang: 'es',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#cfad7c',
    theme_color: '#cfad7c',
    categories: ['education', 'books'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Tablero', url: '/tablero', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Presentar en clase', short_name: 'Presentar', url: '/presentar', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Linaje', url: '/linaje', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
