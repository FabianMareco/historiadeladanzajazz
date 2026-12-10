'use client';

import { useState } from 'react';
import { embedUrl, posterUrl } from '@/lib/media';
import type { MediaItem } from '@/lib/schema';

/** Video "liviano": muestra una portada y carga el reproductor recién al tocar (mejor para el celular). */
export function VideoEmbed({ item }: { item: MediaItem }) {
  const [playing, setPlaying] = useState(false);
  const label = item.caption || 'Video';

  if (item.type === 'video') {
    return (
      <video controls preload="none" className="aspect-video w-full bg-ink" aria-label={label}>
        <source src={item.url} />
      </video>
    );
  }

  const src = embedUrl(item);
  if (!src) {
    return (
      <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-bold underline">
        {label} ↗
      </a>
    );
  }

  if (playing) {
    return (
      <iframe
        src={src}
        title={label}
        className="aspect-video w-full bg-ink"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }

  const poster = posterUrl(item);
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group relative flex aspect-video w-full items-center justify-center overflow-hidden bg-ink text-paper"
    >
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element -- portada externa liviana, sin optimizador
        <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80" />
      )}
      <span className="relative flex items-center gap-2 rounded-full bg-paper px-5 py-3 font-bold text-ink shadow-lg group-hover:scale-105">
        <span aria-hidden="true">▶</span> Reproducir: {label}
      </span>
    </button>
  );
}
