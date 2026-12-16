/**
 * Deterministic voice/command intent extraction — pure and unit-testable.
 * Supports digits and English number-words plus Hinglish phrasings
 * ("Discount ko 18 percent kar do"). Returns input patches; never executes.
 */
const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
};
const WORD_ALT = Object.keys(WORD_NUMBERS).sort((a, b) => b.length - a.length).join('|');

function parseNumber(raw: string): number {
  const w = raw.trim().toLowerCase().replace(/[\s-]+/g, ' ');
  if (WORD_NUMBERS[w] !== undefined) return WORD_NUMBERS[w];
  const twentyPlus = /^twenty(?: (nine|eight|seven|six|five|four|three|two|one))?$/.exec(w);
  if (twentyPlus) return 20 + (twentyPlus[1] ? WORD_NUMBERS[twentyPlus[1]] : 0);
  const n = Number(raw.replace(/[,\s%]/g, ''));
  return Number.isNaN(n) ? NaN : n;
}

export interface VoicePatch { key: string; value: number }

/** Extract input patches from a command transcript for the given plan-input keys. */
export function extractVoicePatches(text: string, availableKeys: string[]): { patches: VoicePatch[]; applied: string[] } {
  const patches: VoicePatch[] = [];
  const applied: string[] = [];
  const push = (key: string, raw: string, min: number, max: number, unit: string) => {
    const n = parseNumber(raw);
    if (Number.isNaN(n)) return;
    const v = Math.max(min, Math.min(max, n));
    patches.push({ key, value: v });
    applied.push(`${key} = ${v}${unit}`);
  };
  if (availableKeys.includes('discount')) {
    const digit = /discount\D{0,24}?(\d{1,2})(?!\d)/i.exec(text);
    const word = /discount\D{0,24}?((?:twenty[ -]?(?:one|two|three|four|five|six|seven|eight|nine)?)|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen))(?![\d\w])/i.exec(text);
    if (digit) push('discount', digit[1], 0, 30, '%');
    else if (word) push('discount', word[1], 0, 30, '%');
  }
  if (availableKeys.includes('marginTarget')) {
    const digit = /(?:margin\s*target|target\s*margin|minimum\s*margin)\D{0,24}?(\d{1,3})(?!\d)/i.exec(text);
    const word = /(?:margin\s*target|target\s*margin|minimum\s*margin)\D{0,24}?((?:twenty[ -]?(?:one|two|three|four|five|six|seven|eight|nine)?)|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen))(?![\d\w])/i.exec(text);
    if (digit) push('marginTarget', digit[1], 0, 60, '%');
    else if (word) push('marginTarget', word[1], 0, 60, '%');
  }
  return { patches, applied };
}
