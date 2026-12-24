'use client';

import { Link, usePathname } from '@/i18n/navigation';

/** Navegación principal: la sección actual queda marcada con resaltador. */
export function DesktopNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return <NavList items={items} current={(href) => pathname === href || pathname.startsWith(`${href}/`)} />;
}

export function NavList({ items, current }: { items: { href: string; label: string }[]; current?: (href: string) => boolean }) {
  return (
    <ul className="flex items-center gap-1">
      {items.map((i) => {
        const active = current?.(i.href) ?? false;
        return (
          <li key={i.href}>
            <Link href={i.href} aria-current={active ? 'page' : undefined} className="nav-link px-3 py-2 text-[15px] font-bold">
              <span>{i.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
