import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import type { Route } from 'next';
import Link from 'next/link';

import { SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

interface NavItemProps {
  href: Route;
  label: string;
  icon: IconSvgElement;
  isActive: boolean;
}

/** One page in the sidebar. The open page has a brand-coloured icon and a mark on the edge, which
 * still shows when the sidebar is folded to its icons. */
export function NavItem({ href, label, icon, isActive }: NavItemProps) {
  // On phones the sidebar is a sheet over the page: close it once a page is picked.
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenuItem
      className={cn(
        isActive &&
          'before:absolute before:inset-y-1.5 before:-left-2 before:w-1 before:rounded-r-full before:bg-primary',
      )}
    >
      <SidebarMenuButton
        isActive={isActive}
        tooltip={label}
        render={<Link href={href} onClick={() => setOpenMobile(false)} />}
      >
        <HugeiconsIcon icon={icon} className={cn(isActive && 'text-primary')} />
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
