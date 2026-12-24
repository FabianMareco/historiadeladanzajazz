import { Suspense } from 'react';
import { AdminEventTools } from '@/components/admin/AdminEventTools';
import { DraftPreview } from '@/components/admin/DraftPreview';
import { EventDetail } from '@/components/event/EventDetail';
import { EventModal } from '@/components/event/EventModal';
import { EventNav } from '@/components/event/EventNav';
import { getEventBySlug } from '@/lib/content';

async function ModalContent({ slug }: { slug: string }) {
  const data = await getEventBySlug(slug);
  if (!data) {
    return (
      <DraftPreview
        slug={slug}
        titleId={`modal-${slug}`}
        fallback={<p id={`modal-${slug}`}>Esta tarjeta no está publicada.</p>}
      />
    );
  }
  return (
    <>
      <AdminEventTools slug={slug} />
      <EventDetail data={data} titleId={`modal-${slug}`} />
      <div className="sticky -bottom-6 -mx-5 mt-8 border-t-2 border-kraft-200 bg-paper px-5 py-3 sm:-mx-10 sm:px-10">
        <EventNav slug={slug} prev={data.prev} next={data.next} mode="modal" />
      </div>
    </>
  );
}

/** La tarjeta abierta desde el tablero: se muestra como modal y la URL es /evento/[slug]. */
export default function EventModalPage({ params }: PageProps<'/[locale]/evento/[slug]'>) {
  return (
    <Suspense fallback={null}>
      <ModalShell params={params} />
    </Suspense>
  );
}

async function ModalShell({ params }: { params: PageProps<'/[locale]/evento/[slug]'>['params'] }) {
  const { slug } = await params;
  return (
    <EventModal titleId={`modal-${slug}`}>
      <ModalContent slug={slug} />
    </EventModal>
  );
}
