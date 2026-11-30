/**
 * Button — mobile version (React Native). Styled only with tokens.
 * The web version is Button.tsx; both share ButtonProps. Metro picks this file on iOS and Android.
 */
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, nativeFonts, nativeTextStyle, radii, shadows, space } from '../tokens';
import { buttonHeights, type ButtonProps } from './Button.types';

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  accessibilityLabel,
  testID,
}: ButtonProps) {
  const blocked = disabled || loading;
  const textColor = variant === 'primary' ? colors.white : colors.ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={blocked ? undefined : onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        variant === 'primary' ? styles.primary : styles.secondary,
        variant === 'primary' && size === 'lg' ? styles.raised : null,
        fullWidth ? styles.fullWidth : null,
        blocked ? styles.blocked : null,
        pressed && !blocked ? styles.pressed : null,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" testID="button-spinner" />
      ) : null}
      <Text
        style={[
          size === 'lg' ? styles.labelLarge : styles.label,
          variant === 'secondary' ? styles.labelSecondary : null,
          { color: textColor },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    alignSelf: 'flex-start',
  },
  md: {
    minHeight: buttonHeights.md,
    paddingHorizontal: space[4],
    borderRadius: radii.md,
  },
  lg: {
    minHeight: buttonHeights.lg,
    paddingHorizontal: space[5],
    borderRadius: radii.lg,
  },
  primary: {
    backgroundColor: colors.forest,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.sand,
  },
  raised: {
    boxShadow: shadows.raised,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  blocked: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
  label: nativeTextStyle('button'),
  labelLarge: nativeTextStyle('buttonLarge'),
  // The design sets secondary labels one weight lighter.
  labelSecondary: {
    fontFamily: nativeFonts.sans[700],
  },
});
