/**
 * InterBooks Café UI gallery (mobile, development builds only): tokens and components in the
 * Designer's cut look. Open the /gallery route in Expo Go while `pnpm dev` runs.
 * Production builds redirect to the home screen.
 *
 * To add a component: import it from '@bookz/ui' and add one <GallerySection> block below.
 */
import {
  BRAND_NAME,
  Button,
  colors,
  contrastRatio,
  nativeTextStyle,
  radii,
  space,
  statusTones,
  textStyles,
  useBookzFonts,
  type ColorToken,
  type TextStyleName,
} from '@bookz/ui';
import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function GalleryScreen() {
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  return <Gallery />;
}

function GallerySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function Gallery() {
  useBookzFonts();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>Dev only · BKZ-49</Text>
      <Text accessibilityRole="header" style={styles.title}>
        {BRAND_NAME} UI gallery
      </Text>

      <GallerySection title="Colours">
        <View style={styles.swatches}>
          {(Object.keys(colors) as ColorToken[]).map((name) => (
            <View key={name} style={styles.swatch}>
              <View style={[styles.swatchColour, { backgroundColor: colors[name] }]} />
              <Text style={styles.swatchName}>{name}</Text>
              <Text style={styles.swatchMeta}>
                ink {contrastRatio(colors.ink, colors[name]).toFixed(1)}:1
              </Text>
            </View>
          ))}
        </View>
      </GallerySection>

      <GallerySection title="Status tones">
        <View style={styles.row}>
          {Object.entries(statusTones).map(([tone, { fg, bg }]) => (
            <Text
              key={tone}
              style={[styles.tone, { color: colors[fg], backgroundColor: colors[bg] }]}
            >
              {tone}
            </Text>
          ))}
        </View>
      </GallerySection>

      <GallerySection title="Type">
        {(Object.keys(textStyles) as TextStyleName[]).map((name) => (
          <Text key={name} style={[nativeTextStyle(name), { color: colors.ink }]}>
            {name}: What are we reading?
          </Text>
        ))}
      </GallerySection>

      <GallerySection title="Button">
        <View style={styles.card}>
          <Button label="Get started" size="lg" />
          <Button label="Return" />
          <Button label="Extend 7 days" variant="secondary" />
          <Button label="Disabled" disabled />
          <Button label="Saving" loading />
          <Button label="Place order" size="lg" fullWidth />
        </View>
      </GallerySection>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space[5], gap: space[8] },
  eyebrow: { ...nativeTextStyle('label'), color: colors.muted },
  title: { ...nativeTextStyle('display'), color: colors.forest },
  section: { gap: space[3] },
  sectionTitle: { ...nativeTextStyle('heading'), color: colors.ink },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  swatch: { width: 96, gap: space[1] },
  swatchColour: {
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.sand,
  },
  swatchName: { ...nativeTextStyle('bodySmall', 700), color: colors.ink },
  swatchMeta: { ...nativeTextStyle('caption'), color: colors.muted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  tone: {
    ...nativeTextStyle('caption', 700),
    borderRadius: radii.md,
    paddingHorizontal: space[2.5],
    paddingVertical: space[1],
    overflow: 'hidden',
  },
  card: {
    gap: space[3],
    padding: space[4],
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
  },
});
