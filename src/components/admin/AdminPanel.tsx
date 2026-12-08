'use client';

import { useTranslations } from 'next-intl';
import { useAuth } from '@/lib/auth/AuthProvider';
import { AdminsPanel } from './panels/AdminsPanel';
import { BackupPanel } from './panels/BackupPanel';
import { ContentPanel } from './panels/ContentPanel';
import { TrashPanel } from './panels/TrashPanel';

export function AdminPanel() {
  const t = useTranslations('Admin');
  const { enabled, loading, user, isAdmin, error, signIn, signOut } = useAuth();

  return (
    <>
    <div className="pinned mt-10 space-y-4 p-6" style={{ '--tilt': '-0.6deg' } as React.CSSProperties}>
      {!enabled ? (
        <p>{t('notConfigured')}</p>
      ) : loading ? (
        <p aria-live="polite">{t('loading')}</p>
      ) : user ? (
        <>
          <p>{t('signedInAs', { email: user.email ?? '' })}</p>
          <p className={isAdmin ? 'font-bold' : undefined} role="status">
            {isAdmin ? <span className="highlight">{t('isAdmin')}</span> : t('notAdmin')}
          </p>
          <button type="button" onClick={signOut} className="rounded border-2 border-ink px-4 py-2 font-bold hover:bg-kraft-100">
            {t('signOut')}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={signIn}
          className="marker rounded bg-ink px-5 py-3 text-lg text-paper hover:bg-kraft-900"
        >
          {t('signIn')}
        </button>
      )}
      {error && (
        <p role="alert" className="font-bold text-red-900">
          {error}
        </p>
      )}
    </div>
    {isAdmin && (
      <div className="mt-12 space-y-14">
        <ContentPanel />
        <TrashPanel />
        <BackupPanel />
        <AdminsPanel />
      </div>
    )}
    </>
  );
}
