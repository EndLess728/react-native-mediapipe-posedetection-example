// Unistyles config side-effect runs in `./index.ts` BEFORE expo-router scans
// any route — required because route modules transitively load components
// that call `StyleSheet.create` at import time.
//
// Route files under `src/app/` stay thin: screens live in `src/features/*`
// and are re-exported here, so the folder only describes URL structure.

import React from 'react';
import { Stack } from 'expo-router';

import { AppProviders, useAppBootstrap } from '@/providers';

// Re-export expo-router's built-in ErrorBoundary so render-phase exceptions in
// the route tree surface with full router-aware stack frames.
export { ErrorBoundary } from 'expo-router';

// Hint expo-router which screen to show at `/` when deep-linked into the root.
export const unstable_settings = {
  anchor: '(tabs)',
};

// The demo has no sign-in: the boilerplate's auth guard and login route are
// removed so the app opens straight on the live camera.
function RootNavigator(): React.JSX.Element {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout(): React.JSX.Element | null {
  const isReady = useAppBootstrap();

  if (!isReady) {
    return null;
  }

  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
