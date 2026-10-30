import { CenteredScreen } from '@/components/design-system/centered-screen';
import { SettingsButton } from '@/features/preferences/components/settings-button';

/** Centered shell shared by every auth screen (guest pages and the verify page). */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return <CenteredScreen corner={<SettingsButton />}>{children}</CenteredScreen>;
}
