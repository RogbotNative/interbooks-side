import type { ExpoConfig } from 'expo/config';

// Minimal config for local development (Expo Go / dev builds).
// Bundle identifiers, Android package, EAS and signing are release config: BKZ-17 / BKZ-41.
// TODO(DECISION-17): `slug` and `scheme` keep the code name `bookz`. Should the store identity
// (slug, scheme, bundle id, package) be InterBooks-based? Decide before the first release; it
// can't change after publishing.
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
