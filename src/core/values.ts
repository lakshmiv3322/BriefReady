export interface DateValue {
  iso: string | null;
  partial: boolean;
  approximate: boolean;
}

export interface MoneyValue {
  amount: number | null;
  currency: '₹' | 'Rs' | 'INR' | 'USD' | '$' | '€' | '£' | null;
  approximate: boolean;
}

export interface CountValue {
  count: number | null;
  approximate: boolean;
}

export function parseCount(text: string): CountValue {
  const approximate = /\b(?:around|about|approx(?:imately)?|roughly|maybe)\b/iu.test(text);
  const numberWords: Record<string, number> = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
    eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  };
  const digit = text.match(/\b(\d{1,6})\b/u);
  if (digit) return { count: Number(digit[1]), approximate };
  const word = text.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/iu);
  if (word) return { count: numberWords[word[1]?.toLowerCase() ?? ''] ?? null, approximate };
  return { count: null, approximate };
}

export function parseMoney(text: string): MoneyValue {
  const approximate = /\b(?:around|about|approx(?:imately)?|roughly)\b/iu.test(text);
  const match = text.match(/(?:(₹|Rs\.?|INR|USD|[$€£])\s*)?(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lakhs|crore)?/iu);
  if (!match) return { amount: null, currency: null, approximate };
  let amount = Number(match[2]?.replace(/,/g, '') ?? 0);
  const suffix = match[3]?.toLowerCase();
  if (suffix === 'k') amount *= 1000;
  if (suffix?.startsWith('lakh')) amount *= 100000;
  if (suffix === 'crore') amount *= 10000000;
  const currency = (match[1] ?? null) as MoneyValue['currency'];
  return { amount, currency, approximate };
}

export function parseDateValue(text: string): DateValue {
  const approximate = /\b(?:around|about|approx(?:imately)?|roughly|maybe)\b/iu.test(text);
  const iso = text.match(/\b(\d{4}-\d{2}-\d{2})\b/u)?.[1] ?? null;
  const named = text.match(/\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})\b/iu);
  if (named) {
    const months: Record<string, string> = {
      january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
      july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
    };
    const day = named[1]?.padStart(2, '0') ?? '01';
    const month = months[named[2]?.toLowerCase() ?? ''] ?? '01';
    return { iso: `${named[3]}-${month}-${day}`, partial: false, approximate };
  }
  if (iso) return { iso, partial: false, approximate };
  const partial = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/iu.test(text) &&
    !/\b\d{4}\b/u.test(text);
  return { iso: null, partial, approximate };
}

export function parsePlatforms(text: string): string[] {
  const lower = text.toLowerCase();
  const platforms: string[] = [];
  if (/\b(?:android)\b/iu.test(lower)) platforms.push('android');
  if (/\b(?:ios|iphone)\b/iu.test(lower)) platforms.push('ios');
  if (/\b(?:flutter)\b/iu.test(lower)) platforms.push('flutter');
  if (/\b(?:react native|react-native)\b/iu.test(lower)) platforms.push('react-native');
  return [...new Set(platforms)].sort();
}
