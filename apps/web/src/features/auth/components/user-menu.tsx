'use client';
import { useCurrentUser, useLogout } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PreferencesMenuItems } from '@/features/preferences/components/preferences-menu-items';

const initials = (name = '') =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export function UserMenu() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={t('profile.account')} />}
      >
        <Avatar>
          <AvatarFallback>{initials(user?.fullName)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <Text size="sm" weight="medium">
              {user?.fullName}
            </Text>
            <Text size="xs" tone="muted">
              {user?.email}
            </Text>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <PreferencesMenuItems />
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logout.mutate()}>{t('common.signOut')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
