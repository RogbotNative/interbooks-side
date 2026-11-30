/**
 * Mobile fonts: loads every Literata and Hanken Grotesk weight the tokens use (nativeFonts).
 * Call useBookzFonts() once near the root of the app. Until it returns true, text falls back to
 * the system font. Same signature as the web version in fonts.ts: [loaded, error].
 */
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
  HankenGrotesk_800ExtraBold,
} from '@expo-google-fonts/hanken-grotesk';
import {
  Literata_500Medium,
  Literata_600SemiBold,
  Literata_700Bold,
} from '@expo-google-fonts/literata';
import { useFonts } from 'expo-font';

export { GOOGLE_FONTS_URL } from './fonts';

export function useBookzFonts(): [boolean, Error | null] {
  return useFonts({
    Literata_500Medium,
    Literata_600SemiBold,
    Literata_700Bold,
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
    HankenGrotesk_800ExtraBold,
  });
}
