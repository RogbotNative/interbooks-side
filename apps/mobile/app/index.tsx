import { BRAND_NAME } from '@bookz/ui';
import { StyleSheet, Text, View } from 'react-native';

// Placeholder start screen until the mobile shell (BKZ-17) routes users by role.
export default function Home() {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {BRAND_NAME}
      </Text>
      <Text style={styles.body}>Customer and Delivery screens arrive with BKZ-17.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#000000',
  },
  body: {
    marginTop: 12,
    fontSize: 16,
    color: '#000000',
    textAlign: 'center',
  },
});
