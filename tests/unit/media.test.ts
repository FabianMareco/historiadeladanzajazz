import { describe, expect, it } from 'vitest';
import { detectMediaType, driveId, embedUrl, vimeoId, youtubeId } from '@/lib/media';

describe('media', () => {
  it('reconoce URLs de YouTube', () => {
    for (const u of [
      'https://www.youtube.com/watch?v=abcDEF12345',
      'https://youtu.be/abcDEF12345',
      'https://m.youtube.com/watch?v=abcDEF12345&t=10',
      'https://www.youtube.com/shorts/abcDEF12345',
      'https://www.youtube.com/embed/abcDEF12345',
    ])
      expect(youtubeId(u)).toBe('abcDEF12345');
    expect(youtubeId('https://example.com/watch?v=x')).toBeNull();
  });

  it('reconoce Vimeo y Drive', () => {
    expect(vimeoId('https://vimeo.com/123456')).toBe('123456');
    expect(driveId('https://drive.google.com/file/d/1AbCdEfGhIjK/view?usp=sharing')).toBe('1AbCdEfGhIjK');
  });

  it('detecta el tipo y arma el embed', () => {
    expect(detectMediaType('https://youtu.be/abcDEF12345')).toBe('youtube');
    expect(detectMediaType('https://x.com/a.pdf')).toBe('pdf');
    expect(detectMediaType('https://x.com/a.mp4')).toBe('video');
    expect(embedUrl({ type: 'youtube', url: 'https://youtu.be/abcDEF12345' })).toContain('youtube-nocookie.com/embed/abcDEF12345');
    expect(embedUrl({ type: 'drive', url: 'https://drive.google.com/file/d/1AbCdEfGhIjK/view' })).toBe(
      'https://drive.google.com/file/d/1AbCdEfGhIjK/preview',
    );
  });
});
