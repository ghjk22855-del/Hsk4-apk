import { TranslationLang } from '../types/vocab';

interface BilingualText {
  tajik: string;
  russian: string;
}

export function getPrimaryTranslation(
  item: BilingualText,
  lang: TranslationLang
): string {
  if (lang === 'ru') return item.russian || item.tajik;
  return item.tajik;
}

export function getSecondaryTranslation(
  item: BilingualText,
  lang: TranslationLang
): string | null {
  if (lang === 'both' && item.russian) {
    return item.russian;
  }
  return null;
}

export function getInlineTranslation(
  item: BilingualText,
  lang: TranslationLang
): string {
  if (lang === 'ru') return item.russian || item.tajik;
  if (lang === 'tg') return item.tajik;
  return item.russian ? `${item.tajik} / ${item.russian}` : item.tajik;
}

export function splitSentenceByTarget(
  sentence: string,
  target: string
): { part: string; highlight: boolean }[] {
  if (!target || !sentence.includes(target)) {
    return [{ part: sentence, highlight: false }];
  }
  const idx = sentence.indexOf(target);
  const parts: { part: string; highlight: boolean }[] = [];
  if (idx > 0) parts.push({ part: sentence.slice(0, idx), highlight: false });
  parts.push({ part: target, highlight: true });
  if (idx + target.length < sentence.length) {
    parts.push({
      part: sentence.slice(idx + target.length),
      highlight: false,
    });
  }
  return parts;
}
