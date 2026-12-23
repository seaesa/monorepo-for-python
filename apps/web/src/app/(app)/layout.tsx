import { cookies } from 'next/headers';

import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthGate } from '@/features/auth/components/auth-gate';
import { UnverifiedBanner } from '@/features/auth/components/unverified-banner';
import { UserMenu } from '@/features/auth/components/user-menu';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // The sidebar writes this cookie, so a folded menu stays folded after a reload.
  const isFolded = (await cookies()).get('sidebar_state')?.value === 'false';
  return (
    <AuthGate require="auth">
      <TooltipProvider>
        <SidebarProvider defaultOpen={!isFolded}>
          <AppSidebar footer={<UserMenu />} />
          <SidebarInset className="min-w-0">
            <UnverifiedBanner />
            {children}
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    </AuthGate>
  );
}
