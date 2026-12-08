import type { MediaItem } from './schema';

/** Extrae el ID de un video de YouTube de cualquier forma de URL habitual. */
export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') return u.searchParams.get('v');
      const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{6,})/);
      if (m) return m[2];
    }
  } catch {
    /* URL inválida */
  }
  return null;
}

export function vimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : null;
}

export function driveId(url: string): string | null {
  const m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]{10,})/);
  return m ? m[1] : null;
}

/** Detecta el tipo de un link pegado por el admin. */
export function detectMediaType(url: string): MediaItem['type'] {
  if (youtubeId(url)) return 'youtube';
  if (vimeoId(url)) return 'vimeo';
  if (driveId(url)) return 'drive';
  if (/\.(mp4|webm)(\?|$)/i.test(url)) return 'video';
  if (/\.pdf(\?|$)/i.test(url)) return 'pdf';
  if (/\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(url)) return 'image';
  return 'link';
}

/** URL para un <iframe>, o null si el medio no se embebe. */
export function embedUrl(item: Pick<MediaItem, 'type' | 'url'>): string | null {
  switch (item.type) {
    case 'youtube': {
      const id = youtubeId(item.url);
      return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : null;
    }
    case 'vimeo': {
      const id = vimeoId(item.url);
      return id ? `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1` : null;
    }
    case 'drive': {
      const id = driveId(item.url);
      return id ? `https://drive.google.com/file/d/${id}/preview` : null;
    }
    default:
      return null;
  }
}

export function posterUrl(item: Pick<MediaItem, 'type' | 'url'>): string | null {
  if (item.type === 'youtube') {
    const id = youtubeId(item.url);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
  }
  return null;
}
