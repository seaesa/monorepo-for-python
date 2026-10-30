import { TopBar } from '@/components/design-system/top-bar';
import { AuthGate } from '@/features/auth/components/auth-gate';
import { UnverifiedBanner } from '@/features/auth/components/unverified-banner';
import { UserMenu } from '@/features/auth/components/user-menu';
import { TodosNavLink } from '@/features/todos/components/todos-nav-link';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate require="auth">
      <TopBar>
        <TodosNavLink />
        <UserMenu />
      </TopBar>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <UnverifiedBanner />
        {children}
      </main>
    </AuthGate>
  );
}
