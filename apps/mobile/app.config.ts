import type { ExpoConfig } from 'expo/config';

// Minimal config for local development (Expo Go / dev builds).
// Bundle identifiers, Android package, EAS and signing are release config: BKZ-17 / BKZ-41.
const config: ExpoConfig = {
  name: 'InterBooks Café',
  slug: 'bookz',
  scheme: 'bookz',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  plugins: ['expo-router'],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
