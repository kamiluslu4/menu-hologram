import { NativeModules } from 'react-native';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { cleanDishName } from './wiki';

/**
 * Telefon üstünde, ücretsiz yazı tanıma (Android: Google ML Kit, iOS: ML Kit).
 * Bu yerel (native) modül Expo Go içinde yoktur; development build gerekir.
 */
export function isOcrAvailable() {
  return !!NativeModules.TextRecognition;
}

const NOISE =
  /^(menu|menü|carte|speisekarte|starters?|mains?|desserts?|drinks?|beverages?|soups?|salads?|tatlılar|içecekler|çorbalar|ana yemekler|başlangıçlar|ara sıcaklar|wifi|www\.|http|tel[:.]|kdv|vat|service|servis)\b/i;

/** Menü fotoğrafındaki satırlardan yemek adı olabilecekleri seçer. */
export async function extractDishNames(imageUri: string): Promise<string[]> {
  const result = await TextRecognition.recognize(imageUri);
  const seen = new Set<string>();
  const names: string[] = [];
  for (const block of result.blocks) {
    for (const line of block.lines) {
      const name = cleanDishName(line.text);
      const letters = name.replace(/[^\p{L}]/gu, '').length;
      if (letters < 3 || name.length > 45) continue; // çok kısa ya da açıklama cümlesi
      if (letters / name.length < 0.6) continue; // çoğu rakam/sembol
      if (NOISE.test(name)) continue;
      if (name.split(' ').length > 6) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      names.push(name);
    }
  }
  return names;
}
