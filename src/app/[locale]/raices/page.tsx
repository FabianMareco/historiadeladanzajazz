import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { RootsStory } from '@/components/roots/RootsStory';
import { getPublicContent } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Raíces',
  description:
    'La tesis del sitio: la danza jazz empieza a gestarse con la trata transatlántica de personas esclavizadas. Culturas de movimiento, encuentro forzado y los rasgos que pasan al jazz.',
};

export default async function RaicesPage({ params }: PageProps<'/[locale]/raices'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent();
  const page = content.pages.find((p) => p.slug === 'raices') ?? null;
  return <RootsStory page={page && { slug: page.slug, title: page.title, sections: page.sections }} />;
}
