'use client';

import { useId, useState } from 'react';
import { Link, usePathname } from '@/i18n/navigation';

export function MobileNav({ items, label }: { items: { href: string; label: string }[]; label: string }) {
  const pathname = usePathname();
  // El menú queda abierto sólo en la ruta donde se abrió: al navegar, se cierra solo.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const id = useId();

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpenAt(open ? null : pathname)}
        className="marker rounded border-2 border-ink px-3 py-1 text-sm"
      >
        {label}
      </button>
      {open && (
        <nav id={id} aria-label={label} className="absolute inset-x-0 top-full border-b-4 border-slat bg-kraft-200 shadow-lg">
          <ul className="mx-auto max-w-7xl px-4 py-2">
            {items.map((i) => {
              const active = pathname === i.href || pathname.startsWith(`${i.href}/`);
              return (
                <li key={i.href}>
                  <Link href={i.href} aria-current={active ? 'page' : undefined} className="block py-3 text-lg font-bold">
                    <span className={active ? 'highlight' : undefined}>{i.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
