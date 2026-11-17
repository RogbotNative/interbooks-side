import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

// Root layout. BKZ-17 adds auth and role routing: (auth), (customer) and (delivery) groups.
export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
