'use client';

import { MoreHorizontalIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';

import { useCurrentUser, useLogout } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { PreferencesMenuItems } from '@/features/preferences/components/preferences-menu-items';

const initials = (name = '') =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** The signed-in user at the foot of the sidebar, with what they can do with their account. */
export function UserMenu() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<SidebarMenuButton size="lg" aria-label={t('profile.account')} />}
          >
            <Avatar>
              <AvatarFallback>{initials(user?.fullName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <Text size="sm" weight="medium" isTruncated>
                {user?.fullName}
              </Text>
              <Text size="xs" tone="muted" isTruncated>
                {user?.email}
              </Text>
            </div>
            <HugeiconsIcon icon={MoreHorizontalIcon} />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" className="min-w-56">
            <PreferencesMenuItems />
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => logout.mutate()}>
              {t('common.signOut')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
