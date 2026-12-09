import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ROOTS_BODY_CLASS } from '@/components/roots/classes';
import { RootsStory } from '@/components/roots/RootsStory';
import { Markdown } from '@/components/ui/Markdown';
import { getPublicContent } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: PageProps<'/[locale]/raices'>): Promise<Metadata> {
  return pageMetadata('raices', (await params).locale);
}

export default async function RaicesPage({ params }: PageProps<'/[locale]/raices'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getPublicContent(locale);
  const page = content.pages.find((p) => p.slug === 'raices') ?? null;
  // El Markdown se convierte acá, en el servidor: menos JavaScript en el navegador
  const rendered = Object.fromEntries(
    (page?.sections ?? []).map((s) => [s.id, <Markdown key={s.id} className={ROOTS_BODY_CLASS}>{s.body}</Markdown>]),
  );
  return <RootsStory page={page && { slug: page.slug, title: page.title, sections: page.sections }} rendered={rendered} />;
}
