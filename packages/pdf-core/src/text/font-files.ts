import { fileURLToPath } from 'node:url';

/** The fonts for text written into documents. For Node; browsers get them from the tool frame. */
const at = (name: string) => fileURLToPath(import.meta.resolve(name));

export const fontFiles = {
  arabic: at('@expo-google-fonts/vazirmatn/400Regular/Vazirmatn_400Regular.ttf'),
  latin: at('@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf'),
} as const;
