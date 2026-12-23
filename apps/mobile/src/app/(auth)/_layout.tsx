import { Stack } from 'expo-router';

// Where a signed-out session lands: the (app) guard in the root layout falls back to this group.
export const unstable_settings = { anchor: 'login' };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />;
}
