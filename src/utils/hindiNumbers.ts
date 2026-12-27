// Converts integers, decimals, and cricket overs into spoken Hindi words
// so browser text-to-speech voices pronounce every score in Hindi rather than English.

const UNITS: readonly string[] = [
  'शून्य',
  'एक',
  'दो',
  'तीन',
  'चार',
  'पांच',
  'छह',
  'सात',
  'आठ',
  'नौ',
];

const HINDI_0_TO_99: readonly string[] = [
  'शून्य', 'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ',
  'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस',
  'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस',
  'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस',
  'चालीस', 'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास',
  'पचास', 'इक्यावन', 'बावन', 'तिरेपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ',
  'साठ', 'इकसठ', 'बासठ', 'तिरेसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर',
  'सत्तर', 'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उनासी',
  'अस्सी', 'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी',
  'नब्बे', 'इक्यानबे', 'बानबे', 'तिरानबे', 'चौरानबे', 'पचानबे', 'छियानबे', 'सत्तानबे', 'अट्ठानबे', 'निन्यानबे',
];

export function numberToHindiWords(value: number): string {
  if (!Number.isFinite(value)) return 'शून्य';
  const rounded = Math.round(value);
  if (rounded < 0) return `माइनस ${numberToHindiWords(Math.abs(rounded))}`;
  if (rounded < 100) return HINDI_0_TO_99[rounded];

  if (rounded < 1000) {
    const hundreds = Math.floor(rounded / 100);
    const rem = rounded % 100;
    const prefix = `${HINDI_0_TO_99[hundreds]} सौ`;
    return rem === 0 ? prefix : `${prefix} ${HINDI_0_TO_99[rem]}`;
  }

  if (rounded < 100000) {
    const thousands = Math.floor(rounded / 1000);
    const rem = rounded % 1000;
    const prefix = `${numberToHindiWords(thousands)} हजार`;
    return rem === 0 ? prefix : `${prefix} ${numberToHindiWords(rem)}`;
  }

  const lakhs = Math.floor(rounded / 100000);
  const rem = rounded % 100000;
  const prefix = `${numberToHindiWords(lakhs)} लाख`;
  return rem === 0 ? prefix : `${prefix} ${numberToHindiWords(rem)}`;
}

export function decimalToHindiWords(raw: string | number): string {
  const str = String(raw).trim();
  const num = Number(str);
  if (!Number.isFinite(num)) return str;

  if (!str.includes('.')) {
    return numberToHindiWords(num);
  }

  const [intPartStr, fracPartStr] = str.split('.');
  const intWords = numberToHindiWords(Number(intPartStr) || 0);
  const trimmedFrac = fracPartStr.replace(/0+$/, '');
  if (!trimmedFrac) return intWords;

  const fracWords = trimmedFrac
    .split('')
    .map((ch) => {
      const d = Number(ch);
      return Number.isInteger(d) && d >= 0 && d <= 9 ? UNITS[d] : ch;
    })
    .join(' ');

  return `${intWords} दशमलव ${fracWords}`;
}

export function oversToHindiWords(legalBalls: number): string {
  const safeBalls = Math.max(0, Math.floor(legalBalls));
  const ov = Math.floor(safeBalls / 6);
  const rem = safeBalls % 6;
  if (rem === 0) {
    return `${numberToHindiWords(ov)} ओवर`;
  }
  return `${numberToHindiWords(ov)} ओवर ${numberToHindiWords(rem)} गेंद`;
}

export function phaseToHindiLabel(phase: string): string {
  const upper = phase.toUpperCase();
  if (upper.includes('POWERPLAY')) return 'पावरप्ले';
  if (upper.includes('DEATH')) return 'डेथ ओवर्स';
  if (upper.includes('MIDDLE')) return 'मिडिल ओवर्स';
  if (upper.includes('FINAL')) return 'आखिरी ओवर';
  return 'खेल का अहम दौर';
}

export function localizeTextToHindiSpeech(text: string): string {
  // Replace percentages first
  let out = text.replace(/(\d+(?:\.\d+)?)\s*%/g, (_, numStr: string) => {
    return `${decimalToHindiWords(numStr)} प्रतिशत`;
  });

  // Replace score patterns like 128/5 or 169-7 so TTS reads them naturally in Hindi
  out = out.replace(/\b(\d{1,3})\s*[/]\s*(\d{1,2})\b/g, (_, r: string, w: string) => {
    return `${numberToHindiWords(Number(r))} रन पर ${numberToHindiWords(Number(w))} विकेट`;
  });

  // Replace any remaining decimals or integers (e.g. 25, 165.40, 7.38)
  out = out.replace(/\d+(?:\.\d+)?/g, (match) => {
    return decimalToHindiWords(match);
  });

  return out;
}
