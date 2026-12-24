import 'server-only';

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const OG_SIZE = { width: 1200, height: 630 };

/** Fuentes leídas del disco, cacheadas (así no cuentan como IO sin caché al generar la imagen). */
async function readFonts() {
  'use cache';
  const dir = join(process.cwd(), 'assets/fonts');
  const [marker, regular, bold] = await Promise.all([
    readFile(join(dir, 'permanent-marker-latin-400-normal.woff')),
    readFile(join(dir, 'atkinson-hyperlegible-latin-400-normal.woff')),
    readFile(join(dir, 'atkinson-hyperlegible-latin-700-normal.woff')),
  ]);
  return [new Uint8Array(marker), new Uint8Array(regular), new Uint8Array(bold)];
}

async function fonts() {
  const [marker, regular, bold] = await readFonts();
  return [
    { name: 'Marker', data: Buffer.from(marker), weight: 400 as const, style: 'normal' as const },
    { name: 'Atkinson', data: Buffer.from(regular), weight: 400 as const, style: 'normal' as const },
    { name: 'Atkinson', data: Buffer.from(bold), weight: 700 as const, style: 'normal' as const },
  ];
}

/** Tarjeta "clavada" sobre kraft, como en el tablero. */
export async function ogCard({ over, title, text, highlight }: { over?: string; title: string; text?: string; highlight?: boolean }) {
  const long = title.length > 46;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #d8b98a 0%, #cfad7c 45%, #b8935f 100%)',
          fontFamily: 'Atkinson',
          color: '#17120d',
        }}
      >
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            width: 1010,
            minHeight: 430,
            padding: '56px 64px',
            background: '#fbf7ee',
            transform: 'rotate(-1.2deg)',
            boxShadow: '0 2px 2px rgba(0,0,0,0.15), 0 24px 40px -12px rgba(42,29,16,0.55)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -16,
              left: 489,
              width: 32,
              height: 32,
              borderRadius: 32,
              background: 'radial-gradient(circle at 35% 35%, #ff6b5e, #b3261e 70%)',
              boxShadow: '0 4px 6px rgba(0,0,0,0.35)',
            }}
          />
          {over && <div style={{ fontSize: 30, fontWeight: 700, color: '#b3261e' }}>{over}</div>}
          <div
            style={{
              display: 'flex',
              marginTop: 14,
              fontFamily: 'Marker',
              fontSize: long ? 58 : 72,
              lineHeight: 1.08,
              textTransform: 'uppercase',
            }}
          >
            <span style={highlight ? { background: '#f49ac9', padding: '0 12px' } : {}}>{title}</span>
          </div>
          {text && (
            <div style={{ marginTop: 22, fontSize: 30, lineHeight: 1.35, color: '#2a1d10' }}>
              {text.length > 150 ? `${text.slice(0, 147).trimEnd()}…` : text}
            </div>
          )}
          <div style={{ display: 'flex', marginTop: 'auto', paddingTop: 30, fontFamily: 'Marker', fontSize: 28, color: '#4f3820' }}>
            Historia de la Danza Jazz
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}
