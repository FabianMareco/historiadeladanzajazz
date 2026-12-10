import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('NotFound');
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <h1 className="marker text-4xl sm:text-5xl">{t('title')}</h1>
      <p className="mt-6">
        <Link href="/" className="font-bold underline underline-offset-4">
          ← {t('back')}
        </Link>
      </p>
    </div>
  );
}
