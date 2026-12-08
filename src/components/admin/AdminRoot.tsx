'use client';

import { Suspense, type ReactNode } from 'react';
import { AdminDataProvider } from '@/lib/admin/AdminData';
import { AddButton } from './AddButton';
import { EditorHost } from './EditorHost';

/** Herramientas de edición, presentes en todo el sitio (invisibles sin sesión de admin). */
export function AdminRoot({ children }: { children: ReactNode }) {
  return (
    <AdminDataProvider>
      <EditorHost>
        {children}
        {/* usePathname: dato de la URL, se resuelve en el cliente */}
        <Suspense fallback={null}>
          <AddButton />
        </Suspense>
      </EditorHost>
    </AdminDataProvider>
  );
}
