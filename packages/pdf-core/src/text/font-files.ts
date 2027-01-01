import { fileURLToPath } from 'node:url';
import type { LineFontSet } from './line-font-set.ts';

/** The fonts for text written into documents. For Node; browsers get them from the tool frame. */
const at = (name: string) => fileURLToPath(import.meta.resolve(name));

export const fontFiles = {
  arabic: at('@expo-google-fonts/vazirmatn/400Regular/Vazirmatn_400Regular.ttf'),
  latin: at('@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf'),
  arabicBold: at('@expo-google-fonts/vazirmatn/700Bold/Vazirmatn_700Bold.ttf'),
  latinBold: at('@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf'),
} as const;

const cut = (name: string) => fileURLToPath(new URL(`../lines/fonts/${name}.ttf`, import.meta.url));

/** Those that a changed line can be set in, made by "scripts/fonts/line-fonts.ts". */
export const lineFontFiles: LineFontSet<string> = {
  sansRegular: cut('sans-regular'),
  sansBold: cut('sans-bold'),
  sansItalic: cut('sans-italic'),
  sansBoldItalic: cut('sans-bold-italic'),
  serifRegular: cut('serif-regular'),
  serifBold: cut('serif-bold'),
  serifItalic: cut('serif-italic'),
  serifBoldItalic: cut('serif-bold-italic'),
};
